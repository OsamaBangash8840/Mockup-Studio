import { defineTemplate, escapeHtml, getStageBounds, laptopCss, laptopHtml, phoneCss, phoneHtml, renderDocument } from './shared';

export default defineTemplate({
  key: 'all-devices',
  name: 'All devices',
  description: 'Laptop, tablet and phone together.',
  viewportsUsed: ['desktop', 'tablet', 'mobile'],
  supportsPhoneStyle: true,
  supportsLaptopStyle: true,
  render({ images, pageTitle, settings: s }) {
    const { maxW, maxH } = getStageBounds(s);
    const screenWidth = Math.round(Math.min(maxW * 0.64, (maxH - 68) * 1.56));
    const tabletHeight = Math.round(screenWidth * 0.56);
    const phoneWidth = Math.round(screenWidth * 0.24);
    const light = s.theme === 'light';
    const css = `
      ${laptopCss(s, screenWidth)}
      ${phoneCss(s, { width: phoneWidth })}
      .trio { position: relative; display: flex; align-items: flex-end; justify-content: center; padding-left: ${Math.round(tabletHeight * 0.36)}px; padding-right: ${Math.round(phoneWidth * 0.45)}px; }
      .trio-tablet { position: absolute; left: 0; bottom: -6px; height: ${tabletHeight}px; aspect-ratio: 3 / 4; padding: 10px; border-radius: 20px; background: ${light ? '#f8fafc' : '#0f172a'}; border: 2px solid ${light ? 'rgba(15,23,42,.14)' : 'rgba(255,255,255,.14)'}; z-index: 2; }
      .trio-tablet-screen { width: 100%; height: 100%; border-radius: 12px; overflow: hidden; }
      .trio-tablet-screen img { width: 100%; height: 100%; object-fit: cover; object-position: top center; display: block; }
      .trio-phone { position: absolute; right: 0; bottom: -6px; z-index: 3; }
    `;
    const body = `
      <div class="trio">
        <div class="trio-tablet shot-shadow">
          <div class="trio-tablet-screen"><img src="${images.tablet}" alt="${escapeHtml(pageTitle)}" /></div>
        </div>
        ${laptopHtml(images.desktop, pageTitle, s)}
        ${phoneHtml(images.mobile, pageTitle, s, 'trio-phone')}
      </div>`;
    return renderDocument(s, body, css);
  },
});
