export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export const badRequest = (msg: string) => new HttpError(400, msg);
export const notFound = (msg: string) => new HttpError(404, msg);

/** Extracts a readable message from Errors and plain objects (e.g. Cloudinary SDK rejections). */
export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === 'object') {
    const obj = err as { message?: unknown; http_code?: unknown; error?: { message?: unknown } };
    const msg = obj.message ?? obj.error?.message;
    if (typeof msg === 'string' && msg) {
      return typeof obj.http_code === 'number' ? `${msg} (HTTP ${obj.http_code})` : msg;
    }
    try {
      return JSON.stringify(err);
    } catch {
      return String(err);
    }
  }
  return String(err);
}
