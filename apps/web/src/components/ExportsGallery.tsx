'use client';

import { useState } from 'react';
import type { MockupDTO } from '@mockup/shared';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/hooks';
import { Icon } from './ui';

export function ExportsGallery({ mockups, onDeleted }: { mockups: MockupDTO[]; onDeleted: (id: string) => void }) {
  const [deleting, setDeleting] = useState<string | null>(null);

  if (mockups.length === 0) return null;

  async function remove(id: string) {
    setDeleting(id);
    try {
      await api.deleteMockup(id);
      onDeleted(id);
    } finally {
      setDeleting(null);
    }
  }

  return (
    <section className="mt-16 border-t border-zinc-100 pt-10">
      <div className="mb-6 flex items-baseline justify-between">
        <h2 className="text-sm font-medium">Exports</h2>
        <span className="text-xs text-zinc-400">{mockups.length}</span>
      </div>
      <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
        {mockups.map((m) => (
          <div key={m.id} className="group">
            <a
              href={m.url}
              target="_blank"
              rel="noreferrer"
              className="block overflow-hidden rounded-xl border border-zinc-100 bg-zinc-50"
              style={{ aspectRatio: `${m.width} / ${m.height}` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.url} alt={m.templateKey} loading="lazy" className="h-full w-full object-cover" />
            </a>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-zinc-900">{m.templateKey}</p>
                <p className="text-[11px] text-zinc-400">
                  {m.width}×{m.height} · {formatDate(m.createdAt)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-0.5 text-zinc-400">
                <a
                  href={m.downloadUrl}
                  className="flex h-7 w-7 items-center justify-center rounded-md transition hover:bg-zinc-100 hover:text-zinc-900"
                  aria-label="Download"
                >
                  <Icon.Download />
                </a>
                <button
                  type="button"
                  onClick={() => remove(m.id)}
                  disabled={deleting === m.id}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition hover:bg-zinc-100 hover:text-red-600 disabled:opacity-40"
                  aria-label="Delete"
                >
                  <Icon.Trash />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
