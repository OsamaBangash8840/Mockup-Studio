import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { chromium, type Page } from 'playwright';
import {
  DEFAULT_MAX_SCREENS,
  DESKTOP_PRESETS,
  MAX_SCREENS_LIMIT,
  MOBILE_PRESETS,
  TABLET_PRESET,
  type ViewportKey,
} from '@mockup/shared';
import { config } from '../config';
import { HttpError, badRequest } from '../errors';

export const CHROMIUM_LAUNCH_ARGS = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'];

const PAGE_TIMEOUT_MS = 30_000;
const NETWORK_IDLE_WAIT_MS = 3_000;

interface ViewportSpec {
  key: ViewportKey;
  presetId: string;
  width: number;
  height: number;
  deviceScaleFactor: number;
  isMobile: boolean;
  hasTouch: boolean;
}

export interface CapturedScreen {
  viewport: ViewportKey;
  presetId: string;
  screenIndex: number;
  scrollY: number;
  viewportWidth: number;
  viewportHeight: number;
  deviceScaleFactor: number;
  width: number;
  height: number;
  buffer: Buffer;
}

export interface CaptureOptions {
  desktopPreset?: string;
  mobilePreset?: string;
  maxScreens?: number;
  onProgress?: (progress: number, message: string) => void | Promise<void>;
  onScreen?: (screen: CapturedScreen) => Promise<void>;
}

/** Validates and normalizes an HTTP(S) URL. */
export function validateUrl(rawUrl: unknown): string {
  if (!rawUrl || typeof rawUrl !== 'string') throw badRequest('A URL is required.');

  let candidate = rawUrl.trim();
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) candidate = `https://${candidate}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw badRequest(`Invalid URL: "${rawUrl}"`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw badRequest('Only http:// and https:// URLs are supported.');
  }
  const host = parsed.hostname;
  if (!host || (!host.includes('.') && host !== 'localhost' && host !== '[::1]')) {
    throw badRequest(`Invalid hostname in URL: "${rawUrl}"`);
  }
  return parsed.toString();
}

function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  const version = isIP(clean);
  if (version === 4) {
    const parts = clean.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / AWS EC2 IMDS
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return false;
  }
  if (version === 6) {
    const lower = clean.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // unique local
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true; // link-local
    }
    return false;
  }
  return true;
}

/** Rejects localhost, private networks, and cloud metadata IPs when ALLOW_PRIVATE_URLS is false. */
export async function assertSafeTargetUrl(rawUrl: string): Promise<void> {
  if (config.allowPrivateUrls) return;

  const { hostname } = new URL(rawUrl);
  const host = hostname.replace(/^\[|\]$/g, '').toLowerCase();

  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw badRequest('Private or local URLs are not allowed.');
  }

  if (isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw badRequest('Private or reserved IP addresses are not allowed.');
    }
    return;
  }

  let records: { address: string }[];
  try {
    records = await lookup(host, { all: true });
  } catch {
    throw badRequest(`Could not resolve hostname "${host}".`);
  }

  if (records.length === 0 || records.some((r) => isPrivateOrReservedIp(r.address))) {
    throw badRequest('Target URL resolves to a private or reserved network.');
  }
}

function buildViewports(opts: CaptureOptions): ViewportSpec[] {
  const desktop = DESKTOP_PRESETS.find((p) => p.id === opts.desktopPreset) ?? DESKTOP_PRESETS[0];
  const mobile = MOBILE_PRESETS.find((p) => p.id === opts.mobilePreset) ?? MOBILE_PRESETS[0];
  return [
    { key: 'desktop', presetId: desktop.id, ...pick(desktop), isMobile: false, hasTouch: false },
    { key: 'tablet', presetId: TABLET_PRESET.id, ...pick(TABLET_PRESET), isMobile: false, hasTouch: true },
    { key: 'mobile', presetId: mobile.id, ...pick(mobile), isMobile: true, hasTouch: true },
  ];
}

function pick(p: { width: number; height: number; deviceScaleFactor: number }) {
  return { width: p.width, height: p.height, deviceScaleFactor: p.deviceScaleFactor };
}

async function navigateGracefully(page: Page, url: string): Promise<void> {
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: PAGE_TIMEOUT_MS });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const isTimeout = message.includes('Timeout');
    throw new HttpError(
      isTimeout ? 504 : 502,
      isTimeout
        ? `Timed out after ${PAGE_TIMEOUT_MS / 1000}s loading ${url}`
        : `Failed to reach ${url}: ${message.split('\n')[0]}`,
    );
  }
  await page.waitForLoadState('load', { timeout: 10_000 }).catch(() => {});
  await page.waitForLoadState('networkidle', { timeout: NETWORK_IDLE_WAIT_MS }).catch(() => {});
  await page.waitForTimeout(500);
}

const POPUP_BUTTON_LABELS = [
  'Accept all',
  'Accept cookies',
  'Allow all',
  'I agree',
  'Agree',
  'Got it',
  'OK',
  'Close',
  'Reject all',
];

async function dismissCommonPopups(page: Page): Promise<void> {
  for (const label of POPUP_BUTTON_LABELS) {
    try {
      const btn = page.getByRole('button', { name: label, exact: false }).first();
      if (await btn.isVisible({ timeout: 250 })) {
        await btn.click({ timeout: 1000 }).catch(() => {});
        await page.waitForTimeout(200);
      }
    } catch {
      // not present
    }
  }

  await page
    .evaluate(() => {
      const selectors = [
        '[id*="cookie" i]',
        '[class*="cookie" i]',
        '[id*="consent" i]',
        '[class*="consent" i]',
        '[aria-label*="cookie" i]',
      ];
      for (const selector of selectors) {
        document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
          const style = window.getComputedStyle(el);
          const z = parseInt(style.zIndex, 10) || 0;
          if ((style.position === 'fixed' || style.position === 'sticky') && z >= 10) {
            el.style.setProperty('display', 'none', 'important');
          }
        });
      }
    })
    .catch(() => {});
}

async function triggerLazyLoadAndScrollTop(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const height = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
    const step = Math.max(window.innerHeight * 0.8, 400);
    for (let y = 0; y <= height; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 150));
    }
    window.scrollTo(0, height);
    await new Promise((r) => setTimeout(r, 250));
    window.scrollTo(0, 0);
  });

  await page
    .evaluate(async () => {
      const pending = Array.from(document.images)
        .filter((img) => !img.complete)
        .map(
          (img) =>
            new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
            }),
        );
      await Promise.race([Promise.all(pending), new Promise((r) => setTimeout(r, 3000))]);
    })
    .catch(() => {});

  await page.waitForTimeout(300);
}

/** Evenly spaced scroll positions from top to bottom, at most `maxScreens`. */
export function computeScrollStops(scrollHeight: number, viewportHeight: number, maxScreens: number): number[] {
  const limit = Math.min(MAX_SCREENS_LIMIT, Math.max(1, Math.round(maxScreens) || DEFAULT_MAX_SCREENS));
  const maxScroll = Math.max(0, scrollHeight - viewportHeight);
  if (maxScroll < 80 || limit === 1) return [0];

  const count = Math.min(limit, Math.max(2, Math.round(scrollHeight / (viewportHeight * 0.85))));
  const stops: number[] = [];
  for (let i = 0; i < count; i++) {
    const y = Math.round((maxScroll * i) / (count - 1));
    if (stops.length === 0 || y - stops[stops.length - 1] >= 60) stops.push(y);
  }
  return stops;
}

function readPngDimensions(buffer: Buffer): { width: number; height: number } {
  if (buffer.length < 24 || buffer.toString('ascii', 12, 16) !== 'IHDR') return { width: 0, height: 0 };
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

/**
 * Captures a URL at desktop, tablet and mobile viewports. Tall pages produce up to
 * `maxScreens` viewport-sized screens per device. Each screen is handed to `onScreen`.
 */
export async function captureUrl(rawUrl: string, opts: CaptureOptions = {}): Promise<{ url: string; title: string }> {
  const url = validateUrl(rawUrl);
  await assertSafeTargetUrl(url);
  const viewports = buildViewports(opts);
  const maxScreens = opts.maxScreens ?? DEFAULT_MAX_SCREENS;
  const report = async (p: number, msg: string) => opts.onProgress?.(Math.round(Math.min(99, p)), msg);

  const browser = await chromium.launch({ headless: true, args: CHROMIUM_LAUNCH_ARGS });
  let title = '';

  try {
    for (let v = 0; v < viewports.length; v++) {
      const vp = viewports[v];
      const base = (v / viewports.length) * 100;
      const span = 100 / viewports.length;

      await report(base, `Loading ${vp.key} (${vp.width}×${vp.height})`);
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: vp.deviceScaleFactor,
        isMobile: vp.isMobile,
        hasTouch: vp.hasTouch,
      });
      const page = await context.newPage();
      page.setDefaultTimeout(PAGE_TIMEOUT_MS);

      try {
        await navigateGracefully(page, url);
        if (!title) title = await page.title().catch(() => '');
        await dismissCommonPopups(page);
        await report(base + span * 0.25, `Preparing ${vp.key} screens`);
        await triggerLazyLoadAndScrollTop(page);

        const scrollHeight = await page.evaluate(() =>
          Math.max(document.body?.scrollHeight ?? 0, document.documentElement?.scrollHeight ?? 0),
        );
        const stops = computeScrollStops(scrollHeight, vp.height, maxScreens);

        for (let i = 0; i < stops.length; i++) {
          await page.evaluate((y) => window.scrollTo(0, y), stops[i]);
          await page.waitForTimeout(220);
          const buffer = await page.screenshot({ fullPage: false, type: 'png' });
          const dims = readPngDimensions(buffer);

          await opts.onScreen?.({
            viewport: vp.key,
            presetId: vp.presetId,
            screenIndex: i + 1,
            scrollY: stops[i],
            viewportWidth: vp.width,
            viewportHeight: vp.height,
            deviceScaleFactor: vp.deviceScaleFactor,
            width: dims.width,
            height: dims.height,
            buffer,
          });
          await report(base + span * (0.3 + (0.7 * (i + 1)) / stops.length), `Captured ${vp.key} screen ${i + 1}/${stops.length}`);
        }
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }

  return { url, title };
}
