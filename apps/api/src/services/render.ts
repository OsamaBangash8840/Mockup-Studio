import { chromium, type Browser } from 'playwright';
import type { Capture } from '@prisma/client';
import { normalizeSettings, type MockupDTO, type MockupRequest, type MockupSettings, type ViewportKey } from '@mockup/shared';
import { prisma } from '../db';
import { badRequest, notFound } from '../errors';
import { getTemplate } from '../templates';
import type { TemplateImages } from '../templates/shared';
import { CHROMIUM_LAUNCH_ARGS } from './capture';
import { readImage, saveImage, deleteImages, type StoredImage } from './storage';
import { toMockupDTO } from './dto';

type ImageMode = 'url' | 'datauri';

let browserPromise: Promise<Browser> | null = null;

/** One shared headless browser for rendering mockups (much faster than launching per render). */
function getBrowser(): Promise<Browser> {
  if (!browserPromise) {
    browserPromise = chromium.launch({ headless: true, args: CHROMIUM_LAUNCH_ARGS }).then((browser) => {
      browser.on('disconnected', () => {
        browserPromise = null;
      });
      return browser;
    });
  }
  return browserPromise;
}

export async function closeRenderer(): Promise<void> {
  if (browserPromise) await (await browserPromise).close().catch(() => {});
}

function stored(c: Capture): StoredImage {
  return { provider: c.storageProvider, key: c.storageKey, url: c.url };
}

function pickCapture(captures: Capture[], viewport: ViewportKey, screenIndex: number): Capture | undefined {
  const list = captures.filter((c) => c.viewport === viewport).sort((a, b) => a.screenIndex - b.screenIndex);
  return list.find((c) => c.screenIndex === screenIndex) ?? list[0];
}

async function source(c: Capture | undefined, mode: ImageMode): Promise<string> {
  if (!c) return '';
  if (mode === 'url') return c.url;
  const buf = await readImage(stored(c));
  return `data:image/png;base64,${buf.toString('base64')}`;
}

async function resolveImages(captures: Capture[], s: MockupSettings, mode: ImageMode): Promise<TemplateImages> {
  const mobileList = captures.filter((c) => c.viewport === 'mobile').sort((a, b) => a.screenIndex - b.screenIndex);
  const desktopCap = pickCapture(captures, 'desktop', s.desktopScreen);
  const tabletCap = pickCapture(captures, 'tablet', s.tabletScreen);
  const mobileCap = pickCapture(captures, 'mobile', s.mobileScreen);
  const secondaryCap =
    mobileList.find((c) => c.screenIndex === s.mobileSecondaryScreen) ?? mobileList[1] ?? mobileCap;

  const [desktop, tablet, mobile, mobileSecondary] = await Promise.all([
    source(desktopCap, mode),
    source(tabletCap, mode),
    source(mobileCap, mode),
    source(secondaryCap, mode),
  ]);
  const fallback = desktop || tablet || mobile;
  return {
    desktop: desktop || fallback,
    tablet: tablet || fallback,
    mobile: mobile || fallback,
    mobileSecondary: mobileSecondary || mobile || fallback,
  };
}

async function buildHtml(req: MockupRequest, mode: ImageMode) {
  const template = getTemplate(req.templateKey);
  if (!template) throw badRequest(`Unknown template "${req.templateKey}".`);

  const project = await prisma.project.findUnique({
    where: { id: req.projectId },
    include: { pages: { orderBy: { createdAt: 'asc' }, include: { captures: true } } },
  });
  if (!project) throw notFound('Project not found.');

  const page = req.pageId ? project.pages.find((p) => p.id === req.pageId) : project.pages[0];
  if (!page || page.captures.length === 0) throw badRequest('This project has no captures yet.');

  const settings = normalizeSettings(req.settings);
  const images = await resolveImages(page.captures, settings, mode);
  const html = template.render({
    images,
    pageUrl: page.url || project.baseUrl,
    pageTitle: page.title || project.name,
    settings,
  });
  return { html, settings, template, project, page };
}

/** HTML for the live preview iframe (uses image URLs, no heavy data URIs). */
export async function previewMockup(req: MockupRequest): Promise<{ html: string; settings: MockupSettings }> {
  const { html, settings } = await buildHtml(req, 'url');
  return { html, settings };
}

/** Renders a crisp 2× PNG/JPG with Playwright, stores it, and saves a DB row. */
export async function renderMockup(req: MockupRequest): Promise<MockupDTO> {
  const { html, settings, template, project, page } = await buildHtml(req, 'datauri');

  const browser = await getBrowser();
  const context = await browser.newContext({
    viewport: { width: settings.width, height: settings.height },
    deviceScaleFactor: 2,
  });

  let buffer: Buffer;
  try {
    const tab = await context.newPage();
    await tab.setContent(html, { waitUntil: 'load' });
    await tab.evaluate(async () => {
      await Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => undefined)));
    });
    await tab.waitForTimeout(100);
    buffer = await tab.screenshot({
      type: settings.format,
      ...(settings.format === 'jpeg' ? { quality: 92 } : {}),
    });
  } finally {
    await context.close();
  }

  const image = await saveImage(buffer, {
    folder: `mockups/${project.id}`,
    name: `${Date.now()}-${template.key}`,
    format: settings.format,
  });

  const mockup = await prisma.mockup.create({
    data: {
      projectId: project.id,
      pageId: page.id,
      templateKey: template.key,
      settings: settings as unknown as object,
      width: settings.width * 2,
      height: settings.height * 2,
      format: settings.format === 'jpeg' ? 'jpg' : 'png',
      storageProvider: image.provider,
      storageKey: image.key,
      url: image.url,
    },
  });
  return toMockupDTO(mockup);
}

export type MockupDownloadResult =
  | { redirectUrl: string }
  | { buffer: Buffer; fileName: string; contentType: string };

export async function getMockupFile(id: string): Promise<MockupDownloadResult> {
  const mockup = await prisma.mockup.findUnique({ where: { id }, include: { project: true } });
  if (!mockup) throw notFound('Mockup not found.');

  const slug = mockup.project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mockup';
  const fileBase = `${slug}-${mockup.templateKey}`;

  if (mockup.storageProvider === 'cloudinary' && mockup.url.includes('/upload/')) {
    return {
      redirectUrl: mockup.url.replace('/upload/', `/upload/fl_attachment:${encodeURIComponent(fileBase)}/`),
    };
  }

  const buffer = await readImage({ provider: mockup.storageProvider, key: mockup.storageKey, url: mockup.url });
  return {
    buffer,
    fileName: `${fileBase}.${mockup.format}`,
    contentType: mockup.format === 'jpg' ? 'image/jpeg' : 'image/png',
  };
}

export async function deleteMockup(id: string): Promise<void> {
  const mockup = await prisma.mockup.findUnique({ where: { id } });
  if (!mockup) throw notFound('Mockup not found.');
  await prisma.mockup.delete({ where: { id } });
  await deleteImages([{ provider: mockup.storageProvider, key: mockup.storageKey, url: mockup.url }]);
}
