import { defineTemplate, getStageBounds, phoneCss, phoneHtml, pickImage, renderDocument } from './shared';

export default defineTemplate({
  key: 'phone-tilt',
  name: '3D Phone',
  description: 'Perspective-tilted floating phone.',
  viewportsUsed: ['mobile'],
  supportsPhoneStyle: true,
  supportsLaptopStyle: false,
  render({ images, pageTitle, settings: s }) {
    const { maxW, maxH } = getStageBounds(s);
    const height = Math.round(Math.min(maxH * 0.9, maxW * 1.8));
    const css = `
      ${phoneCss(s, { height })}
      .tilt-stage { perspective: 1400px; display: flex; align-items: center; justify-content: center; }
      .tilted { transform: rotateY(-16deg) rotateX(6deg) rotateZ(-4deg); transform-style: preserve-3d; }
    `;
    const body = `<div class="tilt-stage">${phoneHtml(pickImage(images, 'mobile', s), pageTitle, s, 'tilted')}</div>`;
    return renderDocument(s, body, css);
  },
});
