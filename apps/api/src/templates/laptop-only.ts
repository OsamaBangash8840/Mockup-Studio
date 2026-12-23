import { defineTemplate, getStageBounds, laptopCss, laptopHtml, pickImage, renderDocument } from './shared';

export default defineTemplate({
  key: 'laptop-only',
  name: 'Laptop',
  description: 'Centered laptop or display frame.',
  viewportsUsed: ['desktop'],
  supportsPhoneStyle: false,
  supportsLaptopStyle: true,
  render({ images, pageTitle, settings: s }) {
    const { maxW, maxH } = getStageBounds(s);
    const extra = s.laptopStyle === 'studio-display' ? 96 : 64;
    const screenWidth = Math.round(Math.min(maxW * 0.84, (maxH - extra) * 1.6));
    return renderDocument(s, laptopHtml(pickImage(images, 'desktop', s), pageTitle, s), laptopCss(s, screenWidth));
  },
});
