import { defineTemplate, escapeHtml, getStageBounds, pickImage, renderDocument } from './shared';

export default defineTemplate({
  key: 'tablet-only',
  name: 'Tablet',
  description: 'Centered tablet frame.',
  viewportsUsed: ['tablet'],
  supportsPhoneStyle: false,
  supportsLaptopStyle: false,
  render({ images, pageTitle, settings: s }) {
    const light = s.theme === 'light';
    const { maxW, maxH } = getStageBounds(s);
    const h = Math.round(Math.min(maxH * 0.94, maxW * 1.25));
    const css = `
      .tablet { height: ${h}px; aspect-ratio: 3 / 4; padding: 16px; border-radius: 28px; background: ${light ? '#f8fafc' : '#0f172a'}; border: 2px solid ${light ? 'rgba(15,23,42,.14)' : 'rgba(255,255,255,.14)'}; display: flex; }
      .tablet-screen { flex: 1; border-radius: 14px; overflow: hidden; }
      .tablet-screen img { width: 100%; height: 100%; object-fit: cover; object-position: top center; display: block; }
    `;
    const body = `
      <div class="tablet shot-shadow">
        <div class="tablet-screen"><img src="${pickImage(images, 'tablet', s)}" alt="${escapeHtml(pageTitle)}" /></div>
      </div>`;
    return renderDocument(s, body, css);
  },
});
