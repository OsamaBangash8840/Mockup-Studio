'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { DEFAULT_DESKTOP_PRESET, DEFAULT_MAX_SCREENS, DEFAULT_MOBILE_PRESET, DESKTOP_PRESETS, MOBILE_PRESETS } from '@mockup/shared';
import { api } from '@/lib/api';
import { Button, Icon, Label, Select, Spinner } from './ui';

export function NewCaptureForm() {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [desktopPreset, setDesktopPreset] = useState(DEFAULT_DESKTOP_PRESET);
  const [mobilePreset, setMobilePreset] = useState(DEFAULT_MOBILE_PRESET);
  const [maxScreens, setMaxScreens] = useState(DEFAULT_MAX_SCREENS);
  const [showOptions, setShowOptions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!url.trim()) {
      setError('Paste a website URL first.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const project = await api.createProject({
        url: url.trim(),
        name: name.trim() || undefined,
        desktopPreset,
        mobilePreset,
        maxScreens,
      });
      router.push(`/projects/${project.id}`);
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition focus-within:border-zinc-400">
        <input
          type="text"
          inputMode="url"
          autoFocus
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://your-site.com"
          disabled={submitting}
          className="h-10 min-w-0 flex-1 bg-transparent px-3 text-[15px] outline-none placeholder:text-zinc-400"
        />
        <Button type="submit" variant="primary" disabled={submitting} className="h-10 px-4">
          {submitting ? <Spinner /> : null}
          {submitting ? 'Starting' : 'Capture'}
          {!submitting ? <Icon.ArrowRight /> : null}
        </Button>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={() => setShowOptions((v) => !v)}
          className="cursor-pointer text-zinc-500 transition hover:text-zinc-900"
        >
          {showOptions ? 'Hide options' : 'Options'}
        </button>
        <span className="text-zinc-400">
          Up to {maxScreens} screens per device
        </span>
      </div>

      {showOptions && (
        <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-zinc-100 bg-zinc-50/60 p-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label>Project name</Label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Defaults to the page title"
              className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm outline-none transition placeholder:text-zinc-400 focus:border-zinc-400"
            />
          </div>
          <div>
            <Label>Laptop viewport</Label>
            <Select value={desktopPreset} onChange={(e) => setDesktopPreset(e.target.value)}>
              {DESKTOP_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Phone viewport</Label>
            <Select value={mobilePreset} onChange={(e) => setMobilePreset(e.target.value)}>
              {MOBILE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label hint={`${maxScreens}`}>Screens per device</Label>
            <input
              type="range"
              min={1}
              max={8}
              value={maxScreens}
              onChange={(e) => setMaxScreens(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
          </div>
        </div>
      )}

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </form>
  );
}
