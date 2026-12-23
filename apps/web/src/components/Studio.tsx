'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  type CaptureDTO,
  type MockupDTO,
  type MockupSettings,
  type PageDTO,
  type ProjectDetailDTO,
  type ViewportKey,
} from '@mockup/shared';
import { api } from '@/lib/api';
import { cx, useCatalog } from '@/lib/hooks';
import { Button, Icon, Label, Segmented, Slider, Spinner } from './ui';

type ScreenKey = 'desktopScreen' | 'tabletScreen' | 'mobileScreen' | 'mobileSecondaryScreen';
interface ScreenPicker {
  label: string;
  viewport: ViewportKey;
  key: ScreenKey;
}

const VIEWPORT_LABEL: Record<ViewportKey, string> = { desktop: 'Desktop', tablet: 'Tablet', mobile: 'Mobile' };

export function Studio({
  project,
  page,
  onMockupCreated,
}: {
  project: ProjectDetailDTO;
  page: PageDTO;
  onMockupCreated: (m: MockupDTO) => void;
}) {
  const { catalog, error: catalogError } = useCatalog();
  const [templateKey, setTemplateKey] = useState('framed-card');
  const [settings, setSettings] = useState<MockupSettings>(DEFAULT_SETTINGS);
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewing, setPreviewing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [lastExport, setLastExport] = useState<MockupDTO | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState({ width: 800, height: 560 });

  const set = <K extends keyof MockupSettings>(key: K, value: MockupSettings[K]) =>
    setSettings((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setStage({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Debounced live preview. The API returns the exact HTML that gets rendered on export.
  useEffect(() => {
    let cancelled = false;
    setPreviewing(true);
    const t = setTimeout(() => {
      api
        .preview({ projectId: project.id, pageId: page.id, templateKey, settings })
        .then((r) => !cancelled && (setPreviewHtml(r.html), setError(null)))
        .catch((e: Error) => !cancelled && setError(e.message))
        .finally(() => !cancelled && setPreviewing(false));
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [project.id, page.id, templateKey, settings]);

  async function handleExport() {
    setExporting(true);
    setError(null);
    try {
      const mockup = await api.render({ projectId: project.id, pageId: page.id, templateKey, settings });
      setLastExport(mockup);
      onMockupCreated(mockup);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setExporting(false);
    }
  }

  const template = catalog?.templates.find((t) => t.key === templateKey);

  const screens = useMemo(() => {
    const by: Record<ViewportKey, CaptureDTO[]> = { desktop: [], tablet: [], mobile: [] };
    for (const c of page.captures) by[c.viewport].push(c);
    for (const k of Object.keys(by) as ViewportKey[]) by[k].sort((a, b) => a.screenIndex - b.screenIndex);
    return by;
  }, [page.captures]);

  const pickers: ScreenPicker[] = useMemo(() => {
    const override = settings.viewportOverride;
    if (templateKey === 'all-devices') {
      return [
        { label: 'Laptop', viewport: 'desktop', key: 'desktopScreen' },
        { label: 'Tablet', viewport: 'tablet', key: 'tabletScreen' },
        { label: 'Phone', viewport: 'mobile', key: 'mobileScreen' },
      ];
    }
    if (templateKey === 'laptop-phone') {
      return [
        { label: 'Laptop', viewport: override === 'auto' ? 'desktop' : override, key: `${override === 'auto' ? 'desktop' : override}Screen` as ScreenKey },
        { label: 'Phone', viewport: 'mobile', key: 'mobileScreen' },
      ];
    }
    if (templateKey === 'dual-phones' && (override === 'auto' || override === 'mobile')) {
      return [
        { label: 'Left phone', viewport: 'mobile', key: 'mobileScreen' },
        { label: 'Right phone', viewport: 'mobile', key: 'mobileSecondaryScreen' },
      ];
    }
    const vp: ViewportKey = override !== 'auto' ? override : (template?.viewportsUsed[0] ?? 'desktop');
    return [{ label: VIEWPORT_LABEL[vp], viewport: vp, key: `${vp}Screen` as ScreenKey }];
  }, [templateKey, settings.viewportOverride, template]);

  const scale = Math.min((stage.width - 48) / settings.width, (stage.height - 48) / settings.height, 1);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[168px_minmax(0,1fr)_264px]">
      {/* Templates */}
      <nav className="lg:sticky lg:top-6 lg:self-start">
        <Label>Template</Label>
        <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible scrollbar-thin">
          {(catalog?.templates ?? []).map((t) => (
            <li key={t.key} className="shrink-0">
              <button
                type="button"
                title={t.description}
                onClick={() => setTemplateKey(t.key)}
                className={cx(
                  'w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm transition',
                  t.key === templateKey ? 'bg-zinc-100 font-medium text-zinc-900' : 'text-zinc-500 hover:text-zinc-900',
                )}
              >
                {t.name}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* Canvas + screens */}
      <div className="min-w-0 space-y-6">
        <div ref={stageRef} className="relative flex h-[560px] items-center justify-center overflow-hidden rounded-2xl bg-zinc-50">
          {previewHtml ? (
            <div
              className="overflow-hidden rounded-md shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_24px_-8px_rgba(0,0,0,0.12)]"
              style={{ width: settings.width * scale, height: settings.height * scale }}
            >
              <iframe
                title="Mockup preview"
                srcDoc={previewHtml}
                sandbox="allow-same-origin"
                className="pointer-events-none block origin-top-left border-0"
                style={{ width: settings.width, height: settings.height, transform: `scale(${scale})` }}
              />
            </div>
          ) : (
            <Spinner className="text-zinc-400" />
          )}
          <div className="absolute bottom-3 left-4 font-mono text-[11px] text-zinc-400">
            {settings.width}×{settings.height} · exports {settings.width * 2}×{settings.height * 2}
          </div>
          {previewing && previewHtml && (
            <div className="absolute right-4 top-3 text-zinc-400">
              <Spinner />
            </div>
          )}
        </div>

        {(error || catalogError) && <p className="text-sm text-red-600">{error ?? catalogError}</p>}

        {lastExport && (
          <div className="flex items-center justify-between gap-4 rounded-xl border border-zinc-200 px-4 py-3">
            <p className="text-sm text-zinc-600">
              Exported <span className="font-mono text-xs text-zinc-400">{lastExport.width}×{lastExport.height}</span>
            </p>
            <a href={lastExport.downloadUrl} className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-900 hover:underline">
              <Icon.Download /> Download
            </a>
          </div>
        )}

        <div className="space-y-6">
          {pickers.map((picker) => {
            const list = screens[picker.viewport];
            if (list.length === 0) return null;
            const selected = settings[picker.key];
            return (
              <div key={picker.key}>
                <Label hint={`${list.length} screens`}>{picker.label} screen</Label>
                <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
                  {list.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => set(picker.key, c.screenIndex)}
                      className={cx(
                        'group relative h-28 shrink-0 cursor-pointer overflow-hidden rounded-lg border bg-zinc-50 transition',
                        c.screenIndex === selected ? 'border-zinc-900 ring-1 ring-zinc-900' : 'border-zinc-200 hover:border-zinc-400',
                      )}
                      style={{ aspectRatio: `${c.width} / ${c.height}` }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.url} alt={`${picker.label} ${c.screenIndex}`} loading="lazy" className="h-full w-full object-cover object-top" />
                      <span className="absolute bottom-1 left-1 rounded bg-white/90 px-1.5 font-mono text-[10px] text-zinc-600">
                        {c.screenIndex}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Controls */}
      <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <div>
          <Label>Background</Label>
          <div className="grid grid-cols-7 gap-1.5">
            {(catalog?.backgroundPresets ?? []).map((b) => (
              <button
                key={b.id}
                type="button"
                title={b.name}
                onClick={() => setSettings((s) => ({ ...s, backgroundType: 'preset', backgroundPreset: b.id }))}
                className={cx(
                  'aspect-square cursor-pointer rounded-md border transition',
                  settings.backgroundType === 'preset' && settings.backgroundPreset === b.id
                    ? 'border-zinc-900 ring-1 ring-zinc-900 ring-offset-1'
                    : 'border-zinc-200 hover:border-zinc-400',
                )}
                style={{ background: b.swatch }}
              />
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <input
              type="color"
              value={settings.backgroundColor}
              onChange={(e) => setSettings((s) => ({ ...s, backgroundType: 'solid', backgroundColor: e.target.value }))}
              className={cx(
                'h-7 w-7 cursor-pointer rounded-md border bg-transparent p-0.5',
                settings.backgroundType === 'solid' ? 'border-zinc-900' : 'border-zinc-200',
              )}
            />
            <span className="font-mono text-[11px] text-zinc-400">
              {settings.backgroundType === 'solid' ? settings.backgroundColor : 'Custom color'}
            </span>
          </div>
        </div>

        <div>
          <Label>Size</Label>
          <div className="flex flex-wrap gap-1.5">
            {(catalog?.sizePresets ?? []).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSettings((s) => ({ ...s, width: p.width, height: p.height }))}
                className={cx(
                  'h-7 cursor-pointer rounded-md border px-2.5 text-xs transition',
                  settings.width === p.width && settings.height === p.height
                    ? 'border-zinc-900 text-zinc-900'
                    : 'border-zinc-200 text-zinc-500 hover:text-zinc-900',
                )}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Frame</Label>
            <Segmented
              options={[
                { value: 'dark', label: 'Dark' },
                { value: 'light', label: 'Light' },
              ]}
              value={settings.theme}
              onChange={(v) => set('theme', v)}
            />
          </div>
          <div>
            <Label>Format</Label>
            <Segmented
              options={[
                { value: 'png', label: 'PNG' },
                { value: 'jpeg', label: 'JPG' },
              ]}
              value={settings.format}
              onChange={(v) => set('format', v)}
            />
          </div>
        </div>

        {template?.supportsPhoneStyle && (
          <div>
            <Label>Phone top</Label>
            <Segmented
              options={(catalog?.phoneStyles ?? []).map((s) => ({ value: s.id, label: s.name }))}
              value={settings.phoneStyle}
              onChange={(v) => set('phoneStyle', v)}
            />
          </div>
        )}

        {template?.supportsLaptopStyle && (
          <div>
            <Label>Laptop</Label>
            <Segmented
              options={(catalog?.laptopStyles ?? []).map((s) => ({ value: s.id, label: s.name }))}
              value={settings.laptopStyle}
              onChange={(v) => set('laptopStyle', v)}
            />
          </div>
        )}

        {templateKey !== 'all-devices' && (
          <div>
            <Label>Screenshot</Label>
            <Segmented
              options={[
                { value: 'auto', label: 'Auto' },
                { value: 'desktop', label: 'Desk' },
                { value: 'tablet', label: 'Tab' },
                { value: 'mobile', label: 'Mob' },
              ]}
              value={settings.viewportOverride}
              onChange={(v) => set('viewportOverride', v)}
            />
          </div>
        )}

        <div className="space-y-4">
          <Slider label="Padding" value={settings.padding} min={16} max={160} step={4} onChange={(v) => set('padding', v)} format={(v) => `${v}px`} />
          <Slider label="Radius" value={settings.borderRadius} min={0} max={40} step={2} onChange={(v) => set('borderRadius', v)} format={(v) => `${v}px`} />
          <Slider label="Scale" value={settings.scale} min={0.75} max={1.15} step={0.01} onChange={(v) => set('scale', v)} format={(v) => `${Math.round(v * 100)}%`} />
        </div>

        <div>
          <Label>Shadow</Label>
          <Segmented
            options={(catalog?.shadowPresets ?? ['none', 'soft', 'deep', 'glow']).map((s) => ({ value: s, label: s }))}
            value={settings.shadow}
            onChange={(v) => set('shadow', v)}
          />
        </div>

        <div className="space-y-2">
          <Label>Caption</Label>
          <input
            value={settings.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="Title"
            className="h-9 w-full rounded-lg border border-zinc-200 px-3 text-sm outline-none transition placeholder:text-zinc-400 focus:border-zinc-400"
          />
          <input
            value={settings.subtitle}
            onChange={(e) => set('subtitle', e.target.value)}
            placeholder="Subtitle"
            className="h-9 w-full rounded-lg border border-zinc-200 px-3 text-sm outline-none transition placeholder:text-zinc-400 focus:border-zinc-400"
          />
        </div>

        <Button variant="primary" className="h-10 w-full" onClick={handleExport} disabled={exporting || !previewHtml}>
          {exporting ? <Spinner /> : <Icon.Download />}
          {exporting ? 'Rendering…' : `Export ${settings.format === 'jpeg' ? 'JPG' : 'PNG'}`}
        </Button>
      </aside>
    </div>
  );
}
