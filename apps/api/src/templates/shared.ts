import { BACKGROUND_PRESETS, type MockupSettings, type TemplateInfo, type ViewportKey } from '@mockup/shared';

export interface TemplateImages {
  desktop: string;
  tablet: string;
  mobile: string;
  mobileSecondary: string;
}

export interface TemplateContext {
  images: TemplateImages;
  pageUrl: string;
  pageTitle: string;
  settings: MockupSettings;
}

export interface MockupTemplate extends TemplateInfo {
  render(ctx: TemplateContext): string;
}

/** Small helper so each template file stays a plain typed object. */
export const defineTemplate = (t: MockupTemplate): MockupTemplate => t;

const SHADOWS: Record<MockupSettings['shadow'], string> = {
  none: 'none',
  soft: '0 24px 60px -16px rgba(2, 6, 23, 0.28), 0 8px 20px -8px rgba(2, 6, 23, 0.16)',
  deep: '0 40px 90px -20px rgba(2, 6, 23, 0.6), 0 18px 36px -14px rgba(2, 6, 23, 0.38)',
  glow: '0 32px 80px -16px rgba(99, 102, 241, 0.45), 0 14px 32px -12px rgba(2, 6, 23, 0.4)',
};

export function escapeHtml(value = ''): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isHexDark(hex: string): boolean {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? [...clean].map((c) => c + c).join('') : clean.slice(0, 6);
  if (full.length !== 6) return true;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.55;
}

function resolveBackground(s: MockupSettings): { css: string; isDark: boolean } {
  if (s.backgroundType === 'solid') return { css: s.backgroundColor, isDark: isHexDark(s.backgroundColor) };
  const preset = BACKGROUND_PRESETS.find((p) => p.id === s.backgroundPreset) ?? BACKGROUND_PRESETS[0];
  return { css: preset.css, isDark: preset.isDark };
}

export function formatDisplayHost(url = ''): string {
  try {
    const u = new URL(url);
    return u.hostname + (u.pathname !== '/' ? u.pathname : '');
  } catch {
    return url || 'example.com';
  }
}

/** Space available for the device after padding and optional caption. */
export function getStageBounds(s: MockupSettings): { maxW: number; maxH: number } {
  const hasCaption = Boolean(s.title || s.subtitle);
  const gap = Math.max(18, Math.round(s.padding * 0.45));
  const captionReserve = hasCaption ? Math.round(Math.min(s.width, s.height) * 0.095) + gap : 0;
  return {
    maxW: Math.max(240, s.width - s.padding * 2),
    maxH: Math.max(200, s.height - s.padding * 2 - captionReserve),
  };
}

/** Returns the image for the template's default viewport unless the user overrides it. */
export function pickImage(images: TemplateImages, fallback: ViewportKey, s: MockupSettings): string {
  const key = s.viewportOverride !== 'auto' ? s.viewportOverride : fallback;
  return images[key] || images[fallback] || images.desktop;
}

// ---------------------------------------------------------------------------
// Phone frame. Camera / island / status bar always sit ABOVE the screenshot,
// so they never cover the top of the website.
// ---------------------------------------------------------------------------

export function phoneCss(s: MockupSettings, size: { width?: number; height?: number }, selector = '.phone-device'): string {
  const light = s.theme === 'light';
  const bezel = light ? '#f8fafc' : '#0f172a';
  const border = light ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.16)';
  const statusBg = light ? '#ffffff' : '#0b1120';
  const statusText = light ? '#0f172a' : '#e2e8f0';
  const base = size.width ?? (size.height ?? 600) * 0.46;
  const pad = Math.max(7, Math.round(base * 0.032));
  const outer = Math.max(24, Math.round(base * 0.14));
  const inner = Math.max(16, outer - pad);
  const sizeRule = size.width ? `width: ${size.width}px;` : `height: ${size.height}px;`;

  return `
    ${selector} {
      ${sizeRule}
      aspect-ratio: 390 / 844;
      padding: ${pad}px;
      border-radius: ${outer}px;
      background: ${bezel};
      border: 2px solid ${border};
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
    }
    .phone-top-bezel {
      height: ${Math.max(14, Math.round(pad * 1.9))}px;
      display: flex; align-items: center; justify-content: center; gap: 6px;
      flex-shrink: 0;
      padding-bottom: ${Math.max(4, Math.round(pad * 0.45))}px;
    }
    .phone-speaker { width: 24%; height: 4px; border-radius: 999px; background: ${light ? 'rgba(15,23,42,.2)' : 'rgba(255,255,255,.2)'}; }
    .phone-cam-dot { width: 6px; height: 6px; border-radius: 999px; background: ${light ? 'rgba(15,23,42,.35)' : 'rgba(148,163,184,.45)'}; }
    .phone-screen-frame { flex: 1; min-height: 0; border-radius: ${inner}px; overflow: hidden; background: ${statusBg}; display: flex; flex-direction: column; }
    .phone-status-strip {
      height: ${Math.max(20, Math.round(base * 0.09))}px;
      padding: 0 12px; background: ${statusBg}; color: ${statusText};
      display: flex; align-items: center; justify-content: space-between;
      font-size: ${Math.max(9, Math.round(base * 0.036))}px; font-weight: 600; flex-shrink: 0;
    }
    .phone-island-pill { width: 30%; height: 55%; border-radius: 999px; background: #020617; }
    .phone-screen-body { flex: 1; min-height: 0; overflow: hidden; }
    .phone-screen-body img { width: 100%; height: 100%; object-fit: cover; object-position: top center; display: block; }
  `;
}

export function phoneHtml(src: string, alt: string, s: MockupSettings, className = ''): string {
  const topBezel =
    s.phoneStyle === 'bezel-camera'
      ? '<div class="phone-top-bezel"><span class="phone-speaker"></span><span class="phone-cam-dot"></span></div>'
      : '';
  const status =
    s.phoneStyle === 'status-island'
      ? '<div class="phone-status-strip"><span>9:41</span><span class="phone-island-pill"></span><span>5G</span></div>'
      : '';
  return `
    <div class="phone-device shot-shadow ${className}">
      ${topBezel}
      <div class="phone-screen-frame">
        ${status}
        <div class="phone-screen-body"><img src="${src}" alt="${escapeHtml(alt)}" /></div>
      </div>
    </div>`;
}

// ---------------------------------------------------------------------------
// Laptop / display frame
// ---------------------------------------------------------------------------

export function laptopCss(s: MockupSettings, screenWidth: number): string {
  const light = s.theme === 'light';
  const bezel = light ? '#f1f5f9' : '#111827';
  const border = light ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.14)';
  const baseGrad = light
    ? 'linear-gradient(180deg, #e2e8f0 0%, #cbd5e1 100%)'
    : 'linear-gradient(180deg, #334155 0%, #1e293b 100%)';
  const minimal = s.laptopStyle === 'minimal';
  const r = Math.max(14, s.borderRadius);

  return `
    .laptop-device { display: flex; flex-direction: column; align-items: center; flex-shrink: 0; }
    .laptop-lid {
      padding: ${minimal ? '10px' : '15px 15px 12px'};
      border-radius: ${r}px ${r}px ${minimal ? r : 4}px ${minimal ? r : 4}px;
      background: ${bezel};
      border: 1.5px solid ${border};
    }
    .laptop-camera { width: 7px; height: 7px; border-radius: 999px; background: rgba(148,163,184,.45); margin: 0 auto 9px; }
    .laptop-screen {
      border-radius: ${minimal ? Math.max(8, s.borderRadius - 4) : 6}px;
      overflow: hidden; aspect-ratio: 16 / 10; width: ${screenWidth}px; background: #0f172a;
    }
    .laptop-screen img { width: 100%; height: 100%; object-fit: cover; object-position: top center; display: block; }
    .laptop-base { width: 111%; height: 15px; border-radius: 2px 2px 14px 14px; background: ${baseGrad}; border-top: 1px solid rgba(255,255,255,.25); }
    .laptop-notch { width: 96px; height: 5px; border-radius: 0 0 6px 6px; background: rgba(15,23,42,.25); margin: 0 auto; }
    .display-neck { width: ${Math.round(screenWidth * 0.14)}px; height: ${Math.round(screenWidth * 0.07)}px; background: ${baseGrad}; }
    .display-foot { width: ${Math.round(screenWidth * 0.34)}px; height: 8px; border-radius: 999px; background: ${baseGrad}; }
  `;
}

export function laptopHtml(src: string, alt: string, s: MockupSettings, className = ''): string {
  const footer =
    s.laptopStyle === 'macbook'
      ? '<div class="laptop-base"><div class="laptop-notch"></div></div>'
      : s.laptopStyle === 'studio-display'
        ? '<div class="display-neck"></div><div class="display-foot"></div>'
        : '';
  return `
    <div class="laptop-device ${className}">
      <div class="laptop-lid shot-shadow">
        ${s.laptopStyle !== 'minimal' ? '<div class="laptop-camera"></div>' : ''}
        <div class="laptop-screen"><img src="${src}" alt="${escapeHtml(alt)}" /></div>
      </div>
      ${footer}
    </div>`;
}

// ---------------------------------------------------------------------------
// Document wrapper (background, caption, stage)
// ---------------------------------------------------------------------------

export function renderDocument(s: MockupSettings, bodyHtml: string, extraCss = ''): string {
  const bg = resolveBackground(s);
  const text = bg.isDark ? '#fafafa' : '#18181b';
  const subText = bg.isDark ? 'rgba(228, 228, 231, 0.75)' : 'rgba(24, 24, 27, 0.6)';
  const minSide = Math.min(s.width, s.height);
  const caption =
    s.title || s.subtitle
      ? `<header class="caption">
          ${s.title ? `<h1>${escapeHtml(s.title)}</h1>` : ''}
          ${s.subtitle ? `<p>${escapeHtml(s.subtitle)}</p>` : ''}
        </header>`
      : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${s.width}px; height: ${s.height}px; overflow: hidden;
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  .canvas {
    width: 100%; height: 100%;
    background: ${bg.css};
    padding: ${s.padding}px;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: ${Math.max(18, Math.round(s.padding * 0.45))}px;
  }
  .caption { text-align: center; max-width: 82%; }
  .caption h1 { font-size: ${Math.round(minSide * 0.036)}px; font-weight: 600; letter-spacing: -0.03em; line-height: 1.15; color: ${text}; }
  .caption p { margin-top: 8px; font-size: ${Math.round(minSide * 0.019)}px; font-weight: 400; line-height: 1.4; color: ${subText}; }
  .stage {
    flex: 1; min-height: 0; width: 100%;
    display: flex; align-items: center; justify-content: center;
    transform: scale(${s.scale}); transform-origin: center center;
  }
  .shot-shadow { box-shadow: ${SHADOWS[s.shadow]}; }
  ${extraCss}
</style>
</head>
<body>
  <div class="canvas">
    ${caption}
    <div class="stage">${bodyHtml}</div>
  </div>
</body>
</html>`;
}
