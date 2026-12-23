import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import {
  BACKGROUND_PRESETS,
  DESKTOP_PRESETS,
  LAPTOP_STYLES,
  MOBILE_PRESETS,
  PHONE_STYLES,
  SHADOW_STYLES,
  SIZE_PRESETS,
  type CatalogResponse,
} from '@mockup/shared';
import { config } from './config';
import { HttpError } from './errors';
import { listTemplates } from './templates';
import { activeProvider } from './services/storage';
import { createProject, deleteProject, getProject, listProjects } from './services/projects';
import { deleteMockup, getMockupFile, previewMockup, renderMockup } from './services/render';

export const router = Router();

const RATE_WINDOW_MS = 15 * 60 * 1000;
const captureHits = new Map<string, number[]>();

const captureRateLimit: RequestHandler = (req, _res, next) => {
  if (process.env.NODE_ENV !== 'production') return next();
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const recent = (captureHits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= config.rateLimitMax) {
    return next(new HttpError(429, 'Too many capture requests. Please wait a few minutes and try again.'));
  }
  recent.push(now);
  captureHits.set(ip, recent);
  next();
};

const createProjectSchema = z.object({
  url: z.string().min(1, 'A URL is required.'),
  name: z.string().max(120).optional(),
  desktopPreset: z.string().optional(),
  mobilePreset: z.string().optional(),
  maxScreens: z.number().int().min(1).max(8).optional(),
});

const mockupSchema = z.object({
  projectId: z.string().min(1),
  pageId: z.string().optional(),
  templateKey: z.string().min(1),
  settings: z.record(z.unknown()).default({}),
});

router.get('/health', (_req, res) => {
  res.json({ ok: true, storage: activeProvider });
});

router.get('/catalog', (_req, res) => {
  const body: CatalogResponse = {
    templates: listTemplates(),
    backgroundPresets: BACKGROUND_PRESETS,
    sizePresets: SIZE_PRESETS,
    phoneStyles: PHONE_STYLES,
    laptopStyles: LAPTOP_STYLES,
    shadowPresets: SHADOW_STYLES,
    desktopPresets: DESKTOP_PRESETS,
    mobilePresets: MOBILE_PRESETS,
    storageProvider: activeProvider,
  };
  res.json(body);
});

router.get('/projects', async (_req, res) => {
  res.json({ projects: await listProjects() });
});

router.post('/projects', captureRateLimit, async (req, res) => {
  const input = createProjectSchema.parse(req.body ?? {});
  res.status(202).json({ project: await createProject(input) });
});

router.get('/projects/:id', async (req, res) => {
  res.json({ project: await getProject(req.params.id) });
});

router.delete('/projects/:id', async (req, res) => {
  await deleteProject(req.params.id);
  res.status(204).end();
});

router.post('/mockups/preview', async (req, res) => {
  res.json(await previewMockup(mockupSchema.parse(req.body ?? {})));
});

router.post('/mockups', async (req, res) => {
  res.status(201).json({ mockup: await renderMockup(mockupSchema.parse(req.body ?? {})) });
});

router.get('/mockups/:id/download', async (req, res) => {
  const file = await getMockupFile(req.params.id);
  if ('redirectUrl' in file) {
    res.redirect(302, file.redirectUrl);
    return;
  }
  res.setHeader('Content-Type', file.contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${file.fileName}"`);
  res.send(file.buffer);
});

router.delete('/mockups/:id', async (req, res) => {
  await deleteMockup(req.params.id);
  res.status(204).end();
});
