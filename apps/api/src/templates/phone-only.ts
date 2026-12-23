import { defineTemplate, getStageBounds, phoneCss, phoneHtml, pickImage, renderDocument } from './shared';

export default defineTemplate({
  key: 'phone-only',
  name: 'Phone',
  description: 'Centered phone with unobstructed screen.',
  viewportsUsed: ['mobile'],
  supportsPhoneStyle: true,
  supportsLaptopStyle: false,
  render({ images, pageTitle, settings: s }) {
    const { maxW, maxH } = getStageBounds(s);
    const height = Math.round(Math.min(maxH * 0.94, maxW * 2));
    return renderDocument(s, phoneHtml(pickImage(images, 'mobile', s), pageTitle, s), phoneCss(s, { height }));
  },
});
