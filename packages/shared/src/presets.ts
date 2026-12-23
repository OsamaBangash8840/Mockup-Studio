export type ViewportKey = 'desktop' | 'tablet' | 'mobile';

export const VIEWPORT_KEYS: readonly ViewportKey[] = ['desktop', 'tablet', 'mobile'];

export interface DevicePreset {
  id: string;
  label: string;
  width: number;
  height: number;
  deviceScaleFactor: number;
}

export const DESKTOP_PRESETS: readonly DevicePreset[] = [
  { id: 'macbook-15', label: 'MacBook 15" · 1440×900', width: 1440, height: 900, deviceScaleFactor: 2 },
  { id: 'macbook-13', label: 'MacBook Air 13" · 1280×800', width: 1280, height: 800, deviceScaleFactor: 2 },
  { id: 'laptop-fhd', label: 'Full HD · 1920×1080', width: 1920, height: 1080, deviceScaleFactor: 1 },
  { id: 'studio-display', label: 'Studio Display · 1680×1050', width: 1680, height: 1050, deviceScaleFactor: 2 },
];

export const TABLET_PRESET: DevicePreset = {
  id: 'ipad',
  label: 'iPad · 768×1024',
  width: 768,
  height: 1024,
  deviceScaleFactor: 2,
};

export const MOBILE_PRESETS: readonly DevicePreset[] = [
  { id: 'iphone-15', label: 'iPhone 15 · 390×844', width: 390, height: 844, deviceScaleFactor: 3 },
  { id: 'iphone-pro-max', label: 'iPhone Pro Max · 430×932', width: 430, height: 932, deviceScaleFactor: 3 },
  { id: 'iphone-se', label: 'Compact · 375×667', width: 375, height: 667, deviceScaleFactor: 2 },
  { id: 'android-pixel', label: 'Pixel · 412×915', width: 412, height: 915, deviceScaleFactor: 2.5 },
];

export const DEFAULT_DESKTOP_PRESET = DESKTOP_PRESETS[0].id;
export const DEFAULT_MOBILE_PRESET = MOBILE_PRESETS[0].id;
export const DEFAULT_MAX_SCREENS = 6;
export const MAX_SCREENS_LIMIT = 8;

export interface BackgroundPreset {
  id: string;
  name: string;
  css: string;
  swatch: string;
  isDark: boolean;
}

export const BACKGROUND_PRESETS: readonly BackgroundPreset[] = [
  {
    id: 'paper',
    name: 'Paper',
    css: 'linear-gradient(180deg, #fafafa 0%, #f1f1f1 100%)',
    swatch: '#f4f4f5',
    isDark: false,
  },
  {
    id: 'stone',
    name: 'Stone',
    css: 'radial-gradient(circle at 80% 15%, #fde68a55 0%, transparent 50%), linear-gradient(135deg, #fafaf9 0%, #e7e5e4 100%)',
    swatch: 'linear-gradient(135deg, #fafaf9, #e7e5e4)',
    isDark: false,
  },
  {
    id: 'mist',
    name: 'Mist',
    css: 'radial-gradient(circle at 15% 15%, #ddd6fe 0%, transparent 55%), radial-gradient(circle at 85% 80%, #bae6fd 0%, transparent 55%), linear-gradient(135deg, #f5f3ff 0%, #eff6ff 100%)',
    swatch: 'linear-gradient(135deg, #ddd6fe, #bae6fd)',
    isDark: false,
  },
  {
    id: 'aurora',
    name: 'Aurora',
    css: 'radial-gradient(circle at 18% 20%, #6366f1 0%, transparent 52%), radial-gradient(circle at 84% 25%, #06b6d4 0%, transparent 48%), radial-gradient(circle at 50% 90%, #ec4899 0%, transparent 55%), linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
    swatch: 'linear-gradient(135deg, #6366f1, #06b6d4, #ec4899)',
    isDark: true,
  },
  {
    id: 'sunset',
    name: 'Sunset',
    css: 'radial-gradient(circle at 20% 20%, #fb7185 0%, transparent 50%), radial-gradient(circle at 80% 75%, #f59e0b 0%, transparent 55%), linear-gradient(135deg, #f97316 0%, #db2777 100%)',
    swatch: 'linear-gradient(135deg, #fb7185, #f59e0b, #db2777)',
    isDark: true,
  },
  {
    id: 'ocean',
    name: 'Ocean',
    css: 'radial-gradient(circle at 15% 80%, #10b981 0%, transparent 50%), radial-gradient(circle at 85% 20%, #38bdf8 0%, transparent 55%), linear-gradient(135deg, #0f172a 0%, #064e3b 100%)',
    swatch: 'linear-gradient(135deg, #10b981, #38bdf8, #064e3b)',
    isDark: true,
  },
  {
    id: 'noir',
    name: 'Noir',
    css: 'radial-gradient(circle at 50% 0%, rgba(161, 161, 170, 0.22) 0%, transparent 60%), linear-gradient(160deg, #09090b 0%, #18181b 55%, #09090b 100%)',
    swatch: 'linear-gradient(160deg, #18181b, #3f3f46)',
    isDark: true,
  },
];

export interface SizePreset {
  id: string;
  name: string;
  width: number;
  height: number;
}

export const SIZE_PRESETS: readonly SizePreset[] = [
  { id: 'shot-4-3', name: '4:3', width: 1600, height: 1200 },
  { id: 'linkedin-post', name: 'LinkedIn', width: 1200, height: 627 },
  { id: 'square', name: '1:1', width: 1080, height: 1080 },
  { id: 'full-hd', name: '16:9', width: 1920, height: 1080 },
  { id: 'portfolio-wide', name: 'Wide', width: 2400, height: 1350 },
];

export type PhoneStyle = 'clean' | 'bezel-camera' | 'status-island';
export type LaptopStyle = 'macbook' | 'minimal' | 'studio-display';
export type ShadowStyle = 'none' | 'soft' | 'deep' | 'glow';

export const PHONE_STYLES: readonly { id: PhoneStyle; name: string }[] = [
  { id: 'clean', name: 'Clean' },
  { id: 'bezel-camera', name: 'Top bezel' },
  { id: 'status-island', name: 'Status bar' },
];

export const LAPTOP_STYLES: readonly { id: LaptopStyle; name: string }[] = [
  { id: 'macbook', name: 'MacBook' },
  { id: 'minimal', name: 'Minimal' },
  { id: 'studio-display', name: 'Display' },
];

export const SHADOW_STYLES: readonly ShadowStyle[] = ['none', 'soft', 'deep', 'glow'];
