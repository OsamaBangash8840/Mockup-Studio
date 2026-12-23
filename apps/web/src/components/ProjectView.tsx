'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { MockupDTO, ProjectDetailDTO } from '@mockup/shared';
import { api } from '@/lib/api';
import { hostOf } from '@/lib/hooks';
import { Button, Icon, Spinner, StatusDot } from './ui';
import { Studio } from './Studio';
import { ExportsGallery } from './ExportsGallery';

export function ProjectView({ id }: { id: string }) {
  const router = useRouter();
  const [project, setProject] = useState<ProjectDetailDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  const load = useCallback(async () => {
    try {
      setProject(await api.getProject(id));
    } catch (err) {
      setError((err as Error).message);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const capturing = project?.status === 'capturing' || project?.status === 'pending';
  useEffect(() => {
    if (!capturing) return;
    const t = setInterval(() => void load(), 1200);
    return () => clearInterval(t);
  }, [capturing, load]);

  async function handleDelete() {
    if (!project || !confirm(`Delete "${project.name}" and all its images?`)) return;
    await api.deleteProject(project.id);
    router.push('/');
  }

  async function handleRetry() {
    if (!project) return;
    setRetrying(true);
    try {
      const next = await api.createProject({
        url: project.baseUrl,
        name: project.name,
        desktopPreset: project.desktopPreset,
        mobilePreset: project.mobilePreset,
      });
      router.push(`/projects/${next.id}`);
    } catch (err) {
      setError((err as Error).message);
      setRetrying(false);
    }
  }

  function onMockupCreated(m: MockupDTO) {
    setProject((p) => (p ? { ...p, mockups: [m, ...p.mockups], mockupCount: p.mockupCount + 1 } : p));
  }

  function onMockupDeleted(mockupId: string) {
    setProject((p) =>
      p ? { ...p, mockups: p.mockups.filter((m) => m.id !== mockupId), mockupCount: p.mockupCount - 1 } : p,
    );
  }

  if (error && !project) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <p className="text-sm text-zinc-500">{error}</p>
        <Link href="/" className="mt-4 inline-block text-sm font-medium underline underline-offset-4">
          Back to projects
        </Link>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex justify-center py-32 text-zinc-400">
        <Spinner />
      </div>
    );
  }

  const page = project.pages[0];

  return (
    <div className="mx-auto max-w-[1400px] px-6 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-4 py-6">
        <div className="flex min-w-0 items-center gap-4">
          <Link
            href="/"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
            aria-label="Back"
          >
            <Icon.ArrowLeft />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold tracking-tight">{project.name}</h1>
            <a
              href={project.baseUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-zinc-500 transition hover:text-zinc-900"
            >
              {hostOf(project.baseUrl)}
              <Icon.External />
            </a>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-xs text-zinc-500">
            <StatusDot status={project.status} />
            {project.status === 'ready' ? `${project.captureCount} screens` : project.status}
          </span>
          <Button variant="ghost" onClick={handleDelete} aria-label="Delete project" className="w-9 px-0">
            <Icon.Trash />
          </Button>
        </div>
      </div>

      {capturing && (
        <div className="mx-auto max-w-md py-24 text-center">
          <p className="text-sm font-medium text-zinc-900">Capturing screens</p>
          <p className="mt-1 text-xs text-zinc-500">{project.statusMessage ?? 'Starting…'}</p>
          <div className="mt-6 h-1 overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-zinc-900 transition-all duration-500"
              style={{ width: `${Math.max(4, project.progress)}%` }}
            />
          </div>
          <p className="mt-3 font-mono text-[11px] text-zinc-400">
            {project.progress}% · {project.captureCount} saved
          </p>
        </div>
      )}

      {project.status === 'failed' && (
        <div className="mx-auto max-w-md py-24 text-center">
          <p className="text-sm font-medium text-zinc-900">Capture failed</p>
          <p className="mt-2 text-sm text-zinc-500">{project.error}</p>
          <Button variant="primary" className="mt-6" onClick={handleRetry} disabled={retrying}>
            {retrying ? <Spinner /> : null}
            Try again
          </Button>
        </div>
      )}

      {project.status === 'ready' && page && (
        <>
          <Studio project={project} page={page} onMockupCreated={onMockupCreated} />
          <ExportsGallery mockups={project.mockups} onDeleted={onMockupDeleted} />
        </>
      )}
    </div>
  );
}
