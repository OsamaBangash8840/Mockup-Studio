import type {
  CatalogResponse,
  CreateProjectInput,
  MockupDTO,
  MockupRequest,
  MockupSettings,
  ProjectDetailDTO,
  ProjectSummaryDTO,
} from '@mockup/shared';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    cache: 'no-store',
  });
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

export const api = {
  catalog: () => request<CatalogResponse>('/api/catalog'),

  listProjects: () => request<{ projects: ProjectSummaryDTO[] }>('/api/projects').then((r) => r.projects),

  getProject: (id: string) =>
    request<{ project: ProjectDetailDTO }>(`/api/projects/${encodeURIComponent(id)}`).then((r) => r.project),

  createProject: (input: CreateProjectInput) =>
    request<{ project: ProjectDetailDTO }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(input),
    }).then((r) => r.project),

  deleteProject: (id: string) => request<void>(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  preview: (req: MockupRequest) =>
    request<{ html: string; settings: MockupSettings }>('/api/mockups/preview', {
      method: 'POST',
      body: JSON.stringify(req),
    }),

  render: (req: MockupRequest) =>
    request<{ mockup: MockupDTO }>('/api/mockups', {
      method: 'POST',
      body: JSON.stringify(req),
    }).then((r) => r.mockup),

  deleteMockup: (id: string) => request<void>(`/api/mockups/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
