import type {
  BackgroundPreset,
  DevicePreset,
  LaptopStyle,
  PhoneStyle,
  ShadowStyle,
  SizePreset,
  ViewportKey,
} from './presets';
import type { MockupSettings } from './settings';

export type ProjectStatus = 'pending' | 'capturing' | 'ready' | 'failed';
export type StorageProvider = 'local' | 'cloudinary';

export interface TemplateInfo {
  key: string;
  name: string;
  description: string;
  viewportsUsed: ViewportKey[];
  supportsPhoneStyle: boolean;
  supportsLaptopStyle: boolean;
}

export interface CatalogResponse {
  templates: TemplateInfo[];
  backgroundPresets: readonly BackgroundPreset[];
  sizePresets: readonly SizePreset[];
  phoneStyles: readonly { id: PhoneStyle; name: string }[];
  laptopStyles: readonly { id: LaptopStyle; name: string }[];
  shadowPresets: readonly ShadowStyle[];
  desktopPresets: readonly DevicePreset[];
  mobilePresets: readonly DevicePreset[];
  storageProvider: StorageProvider;
}

export interface CaptureDTO {
  id: string;
  viewport: ViewportKey;
  presetId: string | null;
  screenIndex: number;
  scrollY: number;
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
  deviceScaleFactor: number;
  url: string;
  createdAt: string;
}

export interface PageDTO {
  id: string;
  url: string;
  title: string;
  createdAt: string;
  captures: CaptureDTO[];
}

export interface MockupDTO {
  id: string;
  projectId: string;
  pageId: string;
  templateKey: string;
  settings: MockupSettings;
  width: number;
  height: number;
  format: string;
  url: string;
  downloadUrl: string;
  createdAt: string;
}

export interface ProjectSummaryDTO {
  id: string;
  name: string;
  baseUrl: string;
  status: ProjectStatus;
  progress: number;
  statusMessage: string | null;
  createdAt: string;
  thumbnailUrl: string | null;
  captureCount: number;
  mockupCount: number;
}

export interface ProjectDetailDTO extends ProjectSummaryDTO {
  error: string | null;
  desktopPreset: string;
  mobilePreset: string;
  pages: PageDTO[];
  mockups: MockupDTO[];
}

export interface CreateProjectInput {
  url: string;
  name?: string;
  desktopPreset?: string;
  mobilePreset?: string;
  maxScreens?: number;
}

export interface MockupRequest {
  projectId: string;
  pageId?: string;
  templateKey: string;
  settings: Partial<MockupSettings>;
}
