import {
  DEFAULT_DESKTOP_PRESET,
  DEFAULT_MAX_SCREENS,
  DEFAULT_MOBILE_PRESET,
  DESKTOP_PRESETS,
  MAX_SCREENS_LIMIT,
  MOBILE_PRESETS,
  type CreateProjectInput,
  type ProjectDetailDTO,
  type ProjectSummaryDTO,
} from '@mockup/shared';
import { config } from '../config';
import { prisma } from '../db';
import { notFound } from '../errors';
import { assertSafeTargetUrl, captureUrl, validateUrl } from './capture';
import { deleteImages, saveImage } from './storage';
import { toProjectDetailDTO, toProjectSummaryDTO } from './dto';

let activeCaptures = 0;
const captureQueue: Array<() => void> = [];

function runWithConcurrencyLimit(task: () => Promise<void>): void {
  const start = () => {
    activeCaptures++;
    void task().finally(() => {
      activeCaptures--;
      const next = captureQueue.shift();
      if (next) next();
    });
  };

  if (activeCaptures < config.maxConcurrentCaptures) {
    start();
  } else {
    captureQueue.push(start);
  }
}

const detailInclude = {
  pages: {
    orderBy: { createdAt: 'asc' as const },
    include: { captures: { orderBy: [{ viewport: 'asc' as const }, { screenIndex: 'asc' as const }] } },
  },
  mockups: { orderBy: { createdAt: 'desc' as const } },
};

export async function listProjects(): Promise<ProjectSummaryDTO[]> {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { mockups: true } },
      pages: {
        take: 1,
        orderBy: { createdAt: 'asc' },
        include: {
          _count: { select: { captures: true } },
          captures: {
            where: { viewport: 'desktop', screenIndex: 1 },
            select: { url: true },
            take: 1,
          },
        },
      },
    },
  });
  return projects.map(toProjectSummaryDTO);
}

export async function getProject(id: string): Promise<ProjectDetailDTO> {
  const project = await prisma.project.findUnique({ where: { id }, include: detailInclude });
  if (!project) throw notFound('Project not found.');
  return toProjectDetailDTO(project);
}

/** Creates the project row and starts capturing in the background. */
export async function createProject(input: CreateProjectInput): Promise<ProjectDetailDTO> {
  const url = validateUrl(input.url);
  await assertSafeTargetUrl(url);
  const desktopPreset = DESKTOP_PRESETS.some((p) => p.id === input.desktopPreset)
    ? input.desktopPreset!
    : DEFAULT_DESKTOP_PRESET;
  const mobilePreset = MOBILE_PRESETS.some((p) => p.id === input.mobilePreset)
    ? input.mobilePreset!
    : DEFAULT_MOBILE_PRESET;
  const maxScreens = Math.min(MAX_SCREENS_LIMIT, Math.max(1, Math.round(input.maxScreens ?? DEFAULT_MAX_SCREENS)));

  const project = await prisma.project.create({
    data: {
      name: input.name?.trim() || new URL(url).hostname,
      baseUrl: url,
      status: 'pending',
      statusMessage: 'Queued',
      desktopPreset,
      mobilePreset,
      maxScreens,
    },
    include: detailInclude,
  });

  runWithConcurrencyLimit(() =>
    runCaptureJob(project.id, url, { desktopPreset, mobilePreset, maxScreens, customName: Boolean(input.name?.trim()) }),
  );
  return toProjectDetailDTO(project);
}

async function runCaptureJob(
  projectId: string,
  url: string,
  opts: { desktopPreset: string; mobilePreset: string; maxScreens: number; customName: boolean },
): Promise<void> {
  await prisma.project.update({
    where: { id: projectId },
    data: { status: 'capturing', statusMessage: 'Starting browser' },
  });
  const page = await prisma.page.create({ data: { projectId, url } });
  let lastWrite = 0;

  try {
    const result = await captureUrl(url, {
      ...opts,
      onProgress: async (progress, message) => {
        const now = Date.now();
        if (now - lastWrite < 400) return;
        lastWrite = now;
        await prisma.project.update({ where: { id: projectId }, data: { progress, statusMessage: message } });
      },
      onScreen: async (screen) => {
        const stored = await saveImage(screen.buffer, {
          folder: `captures/${projectId}`,
          name: `${screen.viewport}-${screen.screenIndex}`,
          format: 'png',
        });
        await prisma.capture.create({
          data: {
            pageId: page.id,
            viewport: screen.viewport,
            presetId: screen.presetId,
            screenIndex: screen.screenIndex,
            scrollY: screen.scrollY,
            width: screen.width,
            height: screen.height,
            viewportWidth: screen.viewportWidth,
            viewportHeight: screen.viewportHeight,
            deviceScaleFactor: screen.deviceScaleFactor,
            storageProvider: stored.provider,
            storageKey: stored.key,
            url: stored.url,
          },
        });
      },
    });

    await prisma.page.update({ where: { id: page.id }, data: { title: result.title } });
    await prisma.project.update({
      where: { id: projectId },
      data: {
        status: 'ready',
        progress: 100,
        statusMessage: 'Done',
        ...(opts.customName || !result.title ? {} : { name: result.title.slice(0, 120) }),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[capture] ${projectId} failed:`, message);
    await prisma.project
      .update({ where: { id: projectId }, data: { status: 'failed', error: message, statusMessage: 'Failed' } })
      .catch(() => {});
  }
}

export async function deleteProject(id: string): Promise<void> {
  const project = await prisma.project.findUnique({
    where: { id },
    include: { pages: { include: { captures: true } }, mockups: true },
  });
  if (!project) throw notFound('Project not found.');

  const images = [
    ...project.pages.flatMap((p) => p.captures),
    ...project.mockups,
  ].map((r) => ({ provider: r.storageProvider, key: r.storageKey, url: r.url }));

  await prisma.project.delete({ where: { id } });
  await deleteImages(images);
}

/** Captures that were running when the server stopped can never finish. */
export async function failInterruptedJobs(): Promise<void> {
  const { count } = await prisma.project.updateMany({
    where: { status: { in: ['capturing', 'pending'] } },
    data: { status: 'failed', error: 'Interrupted by a server restart. Please capture again.', statusMessage: 'Failed' },
  });
  if (count > 0) console.warn(`[capture] Marked ${count} interrupted capture(s) as failed.`);
}
