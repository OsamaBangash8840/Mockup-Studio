import { defineTemplate, escapeHtml, formatDisplayHost, getStageBounds, pickImage, renderDocument } from './shared';

export default defineTemplate({
  key: 'browser-window',
  name: 'Browser',
  description: 'macOS-style browser window with traffic lights and URL bar.',
  viewportsUsed: ['desktop'],
  supportsPhoneStyle: false,
  supportsLaptopStyle: false,
  render({ images, pageUrl, pageTitle, settings: s }) {
    const light = s.theme === 'light';
    const chrome = light ? '#fafafa' : '#18181b';
    const border = light ? 'rgba(15,23,42,.1)' : 'rgba(255,255,255,.1)';
    const { maxW, maxH } = getStageBounds(s);
    const css = `
      .browser { max-width: ${maxW}px; max-height: ${maxH}px; border-radius: ${s.borderRadius}px; overflow: hidden; border: 1px solid ${border}; background: ${chrome}; display: flex; flex-direction: column; }
      .bar { height: 42px; flex-shrink: 0; padding: 0 18px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid ${border}; }
      .dots { display: flex; gap: 8px; width: 72px; }
      .dot { width: 12px; height: 12px; border-radius: 999px; }
      .r { background: #ff5f57; } .y { background: #febc2e; } .g { background: #28c840; }
      .url { height: 26px; min-width: 220px; max-width: 54%; padding: 0 16px; border-radius: 8px; background: ${light ? '#e4e4e7' : '#27272a'}; color: ${light ? '#52525b' : '#a1a1aa'}; font-size: 12px; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .spacer { width: 72px; }
      .viewport { overflow: hidden; display: flex; background: #fff; }
      .viewport img { display: block; max-width: ${maxW - 2}px; max-height: ${maxH - 44}px; width: auto; height: auto; object-fit: cover; object-position: top center; }
    `;
    const body = `
      <div class="browser shot-shadow">
        <div class="bar">
          <div class="dots"><span class="dot r"></span><span class="dot y"></span><span class="dot g"></span></div>
          <div class="url">${escapeHtml(formatDisplayHost(pageUrl))}</div>
          <div class="spacer"></div>
        </div>
        <div class="viewport"><img src="${pickImage(images, 'desktop', s)}" alt="${escapeHtml(pageTitle)}" /></div>
      </div>`;
    return renderDocument(s, body, css);
  },
});
