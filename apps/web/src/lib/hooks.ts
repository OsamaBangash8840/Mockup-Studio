'use client';

import { useEffect, useState } from 'react';
import type { CatalogResponse } from '@mockup/shared';
import { api } from './api';

let cached: CatalogResponse | null = null;
let inflight: Promise<CatalogResponse> | null = null;

/** Loads the template/preset catalog once per session. */
export function useCatalog() {
  const [catalog, setCatalog] = useState<CatalogResponse | null>(cached);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cached) return;
    inflight ??= api.catalog();
    inflight
      .then((c) => {
        cached = c;
        setCatalog(c);
      })
      .catch((e: Error) => {
        inflight = null;
        setError(e.message);
      });
  }, []);

  return { catalog, error };
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(
    new Date(iso),
  );
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}
