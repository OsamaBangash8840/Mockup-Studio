import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const API_ROOT = path.resolve(here, '..');

const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
const cloudinaryUrl = process.env.CLOUDINARY_URL?.trim();

export const config = {
  host: process.env.HOST?.trim() || '0.0.0.0',
  port: Number(process.env.PORT ?? 4000),
  corsOrigin: (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(',').map((s) => s.trim()),
  storageDir: path.resolve(API_ROOT, process.env.STORAGE_DIR ?? './storage'),
  allowPrivateUrls: process.env.ALLOW_PRIVATE_URLS === 'true' || process.env.NODE_ENV !== 'production',
  maxConcurrentCaptures: Math.max(1, Number(process.env.MAX_CONCURRENT_CAPTURES ?? 2)),
  rateLimitMax: Math.max(1, Number(process.env.CAPTURE_RATE_LIMIT ?? 15)),
  cloudinary: {
    enabled: Boolean((cloudName && apiKey && apiSecret) || cloudinaryUrl),
    cloudName,
    apiKey,
    apiSecret,
    folder: process.env.CLOUDINARY_FOLDER?.trim() || 'mockup-studio',
  },
} as const;
