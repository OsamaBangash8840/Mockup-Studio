import { defineTemplate, escapeHtml, getStageBounds, pickImage, renderDocument } from './shared';

export default defineTemplate({
  key: 'framed-card',
  name: 'Framed',
  description: 'Rounded screenshot inside a soft glass frame.',
  viewportsUsed: ['desktop'],
  supportsPhoneStyle: false,
  supportsLaptopStyle: false,
  render({ images, pageTitle, settings: s }) {
    const light = s.theme === 'light';
    const { maxW, maxH } = getStageBounds(s);
    const css = `
      .card-shell {
        max-width: ${maxW}px; max-height: ${maxH}px; padding: 10px;
        border-radius: ${s.borderRadius + 8}px;
        background: ${light ? 'rgba(255,255,255,.72)' : 'rgba(15,23,42,.55)'};
        border: 1px solid ${light ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.16)'};
        backdrop-filter: blur(18px);
        display: inline-flex;
      }
      .card-inner { overflow: hidden; border-radius: ${s.borderRadius}px; display: flex; }
      .card-inner img { display: block; max-width: ${maxW - 22}px; max-height: ${maxH - 22}px; width: auto; height: auto; }
    `;
    const body = `
      <div class="card-shell shot-shadow">
        <div class="card-inner"><img src="${pickImage(images, 'desktop', s)}" alt="${escapeHtml(pageTitle)}" /></div>
      </div>`;
    return renderDocument(s, body, css);
  },
});
