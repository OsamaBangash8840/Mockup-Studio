import {
  BACKGROUND_PRESETS,
  LAPTOP_STYLES,
  PHONE_STYLES,
  SHADOW_STYLES,
  type LaptopStyle,
  type PhoneStyle,
  type ShadowStyle,
  type ViewportKey,
} from './presets';

export type ViewportOverride = 'auto' | ViewportKey;
export type OutputFormat = 'png' | 'jpeg';

export interface MockupSettings {
  theme: 'light' | 'dark';
  backgroundType: 'preset' | 'solid';
  backgroundPreset: string;
  backgroundColor: string;
  padding: number;
  borderRadius: number;
  shadow: ShadowStyle;
  scale: number;
  width: number;
  height: number;
  phoneStyle: PhoneStyle;
  laptopStyle: LaptopStyle;
  viewportOverride: ViewportOverride;
  desktopScreen: number;
  tabletScreen: number;
  mobileScreen: number;
  mobileSecondaryScreen: number;
  title: string;
  subtitle: string;
  format: OutputFormat;
}

export const DEFAULT_SETTINGS: MockupSettings = {
  theme: 'dark',
  backgroundType: 'preset',
  backgroundPreset: 'mist',
  backgroundColor: '#f4f4f5',
  padding: 72,
  borderRadius: 16,
  shadow: 'soft',
  scale: 1,
  width: 1600,
  height: 1200,
  phoneStyle: 'clean',
  laptopStyle: 'macbook',
  viewportOverride: 'auto',
  desktopScreen: 1,
  tabletScreen: 1,
  mobileScreen: 1,
  mobileSecondaryScreen: 2,
  title: '',
  subtitle: '',
  format: 'png',
};

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

/** Validates untrusted input and fills defaults. Shared by API (rendering) and web (forms). */
export function normalizeSettings(raw: Partial<MockupSettings> | null | undefined = {}): MockupSettings {
  const input = raw ?? {};
  const d = DEFAULT_SETTINGS;
  return {
    theme: input.theme === 'light' ? 'light' : 'dark',
    backgroundType: input.backgroundType === 'solid' ? 'solid' : 'preset',
    backgroundPreset: BACKGROUND_PRESETS.some((p) => p.id === input.backgroundPreset)
      ? (input.backgroundPreset as string)
      : d.backgroundPreset,
    backgroundColor:
      typeof input.backgroundColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(input.backgroundColor)
        ? input.backgroundColor
        : d.backgroundColor,
    padding: clamp(input.padding, 16, 160, d.padding),
    borderRadius: clamp(input.borderRadius, 0, 40, d.borderRadius),
    shadow: oneOf(input.shadow, SHADOW_STYLES, d.shadow),
    scale: clamp(input.scale, 0.7, 1.15, d.scale),
    width: Math.round(clamp(input.width, 400, 3840, d.width)),
    height: Math.round(clamp(input.height, 400, 2400, d.height)),
    phoneStyle: oneOf(input.phoneStyle, PHONE_STYLES.map((s) => s.id), d.phoneStyle),
    laptopStyle: oneOf(input.laptopStyle, LAPTOP_STYLES.map((s) => s.id), d.laptopStyle),
    viewportOverride: oneOf(input.viewportOverride, ['auto', 'desktop', 'tablet', 'mobile'] as const, 'auto'),
    desktopScreen: Math.round(clamp(input.desktopScreen, 1, 12, 1)),
    tabletScreen: Math.round(clamp(input.tabletScreen, 1, 12, 1)),
    mobileScreen: Math.round(clamp(input.mobileScreen, 1, 12, 1)),
    mobileSecondaryScreen: Math.round(clamp(input.mobileSecondaryScreen, 1, 12, 2)),
    title: typeof input.title === 'string' ? input.title.trim().slice(0, 120) : '',
    subtitle: typeof input.subtitle === 'string' ? input.subtitle.trim().slice(0, 200) : '',
    format: input.format === 'jpeg' ? 'jpeg' : 'png',
  };
}
