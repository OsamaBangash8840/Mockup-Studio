import type { Capture, Mockup, Page, Project } from '@prisma/client';
import {
  normalizeSettings,
  type CaptureDTO,
  type MockupDTO,
  type MockupSettings,
  type PageDTO,
  type ProjectDetailDTO,
  type ProjectSummaryDTO,
} from '@mockup/shared';

export function toCaptureDTO(c: Capture): CaptureDTO {
  return {
    id: c.id,
    viewport: c.viewport,
    presetId: c.presetId,
    screenIndex: c.screenIndex,
    scrollY: c.scrollY,
    width: c.width,
    height: c.height,
    viewportWidth: c.viewportWidth,
    viewportHeight: c.viewportHeight,
    deviceScaleFactor: c.deviceScaleFactor,
    url: c.url,
    createdAt: c.createdAt.toISOString(),
  };
}

export function toMockupDTO(m: Mockup): MockupDTO {
  return {
    id: m.id,
    projectId: m.projectId,
    pageId: m.pageId,
    templateKey: m.templateKey,
    settings: normalizeSettings(m.settings as Partial<MockupSettings>),
    width: m.width,
    height: m.height,
    format: m.format,
    url: m.url,
    downloadUrl: `/api/mockups/${m.id}/download`,
    createdAt: m.createdAt.toISOString(),
  };
}

export function toPageDTO(p: Page & { captures: Capture[] }): PageDTO {
  return {
    id: p.id,
    url: p.url,
    title: p.title,
    createdAt: p.createdAt.toISOString(),
    captures: p.captures.map(toCaptureDTO),
  };
}

type SummarySource = Project & {
  _count: { mockups: number };
  pages: { captures: Pick<Capture, 'url'>[]; _count: { captures: number } }[];
};

export function toProjectSummaryDTO(p: SummarySource): ProjectSummaryDTO {
  return {
    id: p.id,
    name: p.name,
    baseUrl: p.baseUrl,
    status: p.status,
    progress: p.progress,
    statusMessage: p.statusMessage,
    createdAt: p.createdAt.toISOString(),
    thumbnailUrl: p.pages[0]?.captures[0]?.url ?? null,
    captureCount: p.pages.reduce((n, pg) => n + pg._count.captures, 0),
    mockupCount: p._count.mockups,
  };
}

type DetailSource = Project & {
  pages: (Page & { captures: Capture[] })[];
  mockups: Mockup[];
};

export function toProjectDetailDTO(p: DetailSource): ProjectDetailDTO {
  const captures = p.pages.flatMap((pg) => pg.captures);
  const thumb = captures.find((c) => c.viewport === 'desktop' && c.screenIndex === 1) ?? captures[0];
  return {
    id: p.id,
    name: p.name,
    baseUrl: p.baseUrl,
    status: p.status,
    progress: p.progress,
    statusMessage: p.statusMessage,
    error: p.error,
    desktopPreset: p.desktopPreset,
    mobilePreset: p.mobilePreset,
    createdAt: p.createdAt.toISOString(),
    thumbnailUrl: thumb?.url ?? null,
    captureCount: captures.length,
    mockupCount: p.mockups.length,
    pages: p.pages.map(toPageDTO),
    mockups: p.mockups.map(toMockupDTO),
  };
}
