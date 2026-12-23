'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { ProjectSummaryDTO } from '@mockup/shared';
import { api } from '@/lib/api';
import { formatDate, hostOf } from '@/lib/hooks';
import { StatusDot } from './ui';

export function ProjectGrid() {
  const [projects, setProjects] = useState<ProjectSummaryDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setProjects(await api.listProjects());
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Keep refreshing while any capture is still running.
  const busy = projects?.some((p) => p.status === 'capturing' || p.status === 'pending');
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => void load(), 2000);
    return () => clearInterval(t);
  }, [busy, load]);

  return (
    <div>
      <div className="mb-6 flex items-baseline justify-between">
        <h2 className="text-sm font-medium text-zinc-900">Projects</h2>
        {projects && <span className="text-xs text-zinc-400">{projects.length} total</span>}
      </div>

      {error && (
        <p className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      {!projects && !error && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-[16/10] animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
      )}

      {projects && projects.length === 0 && (
        <p className="py-16 text-center text-sm text-zinc-400">No projects yet. Capture your first site above.</p>
      )}

      {projects && projects.length > 0 && (
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {projects.map((p) => (
            <Link key={p.id} href={`/projects/${p.id}`} className="group block">
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-zinc-100 bg-zinc-50">
                {p.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.thumbnailUrl}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-zinc-400">
                    {p.status === 'failed' ? 'Capture failed' : `${p.progress}%`}
                  </div>
                )}
              </div>
              <div className="mt-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-900">{p.name}</p>
                  <p className="truncate text-xs text-zinc-500">{hostOf(p.baseUrl)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 pt-1 text-[11px] text-zinc-400">
                  <StatusDot status={p.status} />
                  {p.status === 'ready' ? formatDate(p.createdAt) : p.status}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
