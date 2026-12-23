import { defineTemplate, getStageBounds, laptopCss, laptopHtml, pickImage, renderDocument } from './shared';

export default defineTemplate({
  key: 'laptop-tilt',
  name: '3D Laptop',
  description: 'Perspective-angled laptop for hero shots.',
  viewportsUsed: ['desktop'],
  supportsPhoneStyle: false,
  supportsLaptopStyle: true,
  render({ images, pageTitle, settings: s }) {
    const { maxW, maxH } = getStageBounds(s);
    const screenWidth = Math.round(Math.min(maxW * 0.78, (maxH - 80) * 1.52));
    const css = `
      ${laptopCss(s, screenWidth)}
      .tilt-stage { perspective: 1800px; display: flex; align-items: center; justify-content: center; }
      .tilted { transform: rotateY(-11deg) rotateX(6deg) rotateZ(-1.5deg); transform-style: preserve-3d; }
    `;
    const body = `<div class="tilt-stage">${laptopHtml(pickImage(images, 'desktop', s), pageTitle, s, 'tilted')}</div>`;
    return renderDocument(s, body, css);
  },
});
