import { defineTemplate, getStageBounds, laptopCss, laptopHtml, phoneCss, phoneHtml, pickImage, renderDocument } from './shared';

export default defineTemplate({
  key: 'laptop-phone',
  name: 'Laptop + Phone',
  description: 'Laptop frame with a floating phone.',
  viewportsUsed: ['desktop', 'mobile'],
  supportsPhoneStyle: true,
  supportsLaptopStyle: true,
  render({ images, pageTitle, settings: s }) {
    const { maxW, maxH } = getStageBounds(s);
    const screenWidth = Math.round(Math.min(maxW * 0.72, (maxH - 68) * 1.6));
    const phoneWidth = Math.round(screenWidth * 0.27);
    const css = `
      ${laptopCss(s, screenWidth)}
      ${phoneCss(s, { width: phoneWidth })}
      .duo { position: relative; display: flex; align-items: flex-end; justify-content: center; padding-right: ${Math.round(phoneWidth * 0.38)}px; }
      .duo-phone { position: absolute; right: 0; bottom: -6px; }
    `;
    const body = `
      <div class="duo">
        ${laptopHtml(pickImage(images, 'desktop', s), pageTitle, s)}
        ${phoneHtml(images.mobile, pageTitle, s, 'duo-phone')}
      </div>`;
    return renderDocument(s, body, css);
  },
});
