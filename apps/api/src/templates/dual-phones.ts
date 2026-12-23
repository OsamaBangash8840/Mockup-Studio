import { defineTemplate, getStageBounds, phoneCss, phoneHtml, pickImage, renderDocument } from './shared';

export default defineTemplate({
  key: 'dual-phones',
  name: 'Two phones',
  description: 'Two staggered phones showing different screens.',
  viewportsUsed: ['mobile'],
  supportsPhoneStyle: true,
  supportsLaptopStyle: false,
  render({ images, pageTitle, settings: s }) {
    const { maxW, maxH } = getStageBounds(s);
    const height = Math.round(Math.min(maxH * 0.88, maxW * 0.9));
    const css = `
      ${phoneCss(s, { height })}
      .pair { display: flex; align-items: center; justify-content: center; gap: ${Math.round(height * 0.1)}px; }
      .left { transform: translateY(-10px) rotate(-3deg); }
      .right { transform: translateY(14px) rotate(3deg); }
    `;
    const primary = pickImage(images, 'mobile', s);
    const secondary = s.viewportOverride === 'auto' || s.viewportOverride === 'mobile' ? images.mobileSecondary : primary;
    const body = `
      <div class="pair">
        ${phoneHtml(primary, pageTitle, s, 'left')}
        ${phoneHtml(secondary, pageTitle, s, 'right')}
      </div>`;
    return renderDocument(s, body, css);
  },
});
