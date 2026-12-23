import { defineTemplate, escapeHtml, getStageBounds, pickImage, renderDocument } from './shared';

export default defineTemplate({
  key: 'floating-tilt',
  name: '3D Card',
  description: 'Angled floating screenshot with glass highlight.',
  viewportsUsed: ['desktop'],
  supportsPhoneStyle: false,
  supportsLaptopStyle: false,
  render({ images, pageTitle, settings: s }) {
    const light = s.theme === 'light';
    const { maxW, maxH } = getStageBounds(s);
    const css = `
      .wrap { perspective: 1600px; display: flex; align-items: center; justify-content: center; max-width: ${maxW}px; max-height: ${maxH}px; }
      .card { border-radius: ${s.borderRadius}px; overflow: hidden; border: 1.5px solid ${light ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.16)'}; transform: rotateY(-10deg) rotateX(6deg) rotateZ(-1.5deg); position: relative; }
      .card::after { content: ''; position: absolute; inset: 0; background: linear-gradient(125deg, rgba(255,255,255,.16) 0%, transparent 40%); }
      .card img { display: block; max-width: ${Math.round(maxW * 0.84)}px; max-height: ${Math.round(maxH * 0.86)}px; width: auto; height: auto; }
    `;
    const body = `
      <div class="wrap">
        <div class="card shot-shadow"><img src="${pickImage(images, 'desktop', s)}" alt="${escapeHtml(pageTitle)}" /></div>
      </div>`;
    return renderDocument(s, body, css);
  },
});
