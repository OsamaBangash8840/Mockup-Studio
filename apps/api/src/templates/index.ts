import type { TemplateInfo } from '@mockup/shared';
import type { MockupTemplate } from './shared';
import framedCard from './framed-card';
import browserWindow from './browser-window';
import laptopPhone from './laptop-phone';
import allDevices from './all-devices';
import laptopOnly from './laptop-only';
import laptopTilt from './laptop-tilt';
import tabletOnly from './tablet-only';
import phoneOnly from './phone-only';
import phoneTilt from './phone-tilt';
import dualPhones from './dual-phones';
import floatingTilt from './floating-tilt';

/** Register new templates here: create one file in this folder and add it to the list. */
export const TEMPLATES: MockupTemplate[] = [
  framedCard,
  browserWindow,
  laptopPhone,
  allDevices,
  laptopOnly,
  laptopTilt,
  tabletOnly,
  phoneOnly,
  phoneTilt,
  dualPhones,
  floatingTilt,
];

export function getTemplate(key: string): MockupTemplate | undefined {
  return TEMPLATES.find((t) => t.key === key);
}

export function listTemplates(): TemplateInfo[] {
  return TEMPLATES.map(({ render: _render, ...info }) => info);
}
