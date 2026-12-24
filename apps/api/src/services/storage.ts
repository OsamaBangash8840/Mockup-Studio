import fs from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import type { StorageProvider } from '@mockup/shared';
import { config } from '../config';
import { errorMessage } from '../errors';

/**
 * Image storage adapter.
 * - Cloudinary when CLOUDINARY_* env vars are set
 * - Local disk (apps/api/storage, served at /storage) otherwise
 */

if (config.cloudinary.enabled && config.cloudinary.cloudName) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
  });
} else if (config.cloudinary.enabled) {
  cloudinary.config({ secure: true }); // reads CLOUDINARY_URL
}

export const activeProvider: StorageProvider = config.cloudinary.enabled ? 'cloudinary' : 'local';

export interface StoredImage {
  provider: StorageProvider;
  key: string;
  url: string;
}

export interface SaveImageOptions {
  folder: string; // e.g. "captures/<projectId>"
  name: string; // file name without extension
  format: 'png' | 'jpeg';
}

export async function saveImage(buffer: Buffer, opts: SaveImageOptions): Promise<StoredImage> {
  if (activeProvider === 'cloudinary') {
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `${config.cloudinary.folder}/${opts.folder}`,
          public_id: opts.name,
          resource_type: 'image',
          overwrite: true,
          format: opts.format === 'jpeg' ? 'jpg' : 'png',
        },
        (err, res) => {
          if (err || !res) {
            reject(err instanceof Error ? err : new Error(err ? errorMessage(err) : 'Cloudinary upload failed'));
            return;
          }
          resolve(res);
        },
      );
      stream.end(buffer);
    });
    return { provider: 'cloudinary', key: result.public_id, url: result.secure_url };
  }

  const ext = opts.format === 'jpeg' ? 'jpg' : 'png';
  const relative = path.posix.join(opts.folder, `${opts.name}.${ext}`);
  const absolute = path.join(config.storageDir, relative);
  await fs.mkdir(path.dirname(absolute), { recursive: true });
  await fs.writeFile(absolute, buffer);
  return { provider: 'local', key: relative, url: `/storage/${relative}` };
}

export async function readImage(img: StoredImage): Promise<Buffer> {
  if (img.provider === 'cloudinary') {
    const res = await fetch(img.url);
    if (!res.ok) throw new Error(`Failed to fetch image from Cloudinary (${res.status})`);
    return Buffer.from(await res.arrayBuffer());
  }
  return fs.readFile(path.join(config.storageDir, img.key));
}

export async function deleteImages(images: StoredImage[]): Promise<void> {
  const cloudKeys = images.filter((i) => i.provider === 'cloudinary').map((i) => i.key);
  const localKeys = images.filter((i) => i.provider === 'local').map((i) => i.key);

  await Promise.allSettled([
    ...localKeys.map((key) => fs.rm(path.join(config.storageDir, key), { force: true })),
    ...(cloudKeys.length > 0 && config.cloudinary.enabled
      ? chunk(cloudKeys, 100).map((keys) => cloudinary.api.delete_resources(keys))
      : []),
  ]);
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}
