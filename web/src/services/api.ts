import type {
  CatalogReport,
  Category,
  FilterFacets,
  ImportBatchRecord,
  ImportPreviewResponse,
  Tool,
  ToolsResponse,
  VerificationLog,
} from '../types';
import { staticCatalog } from './staticCatalog';

const CLIENT_ID_KEY = 'zyvera_osint_client_id';
const ADMIN_TOKEN_KEY = 'zyvera_osint_admin_token';

let backendUnavailable = false;

export function isStaticCatalogMode(): boolean {
  return backendUnavailable;
}

export function getClientId(): string {
  let id = localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id = `analyst_${crypto.randomUUID()}`;
    localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

export function getAdminToken(): string | null {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminToken(token: string | null) {
  if (token) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }
}

class BackendUnavailableError extends Error {
  constructor() {
    super('Backend API unavailable; switched to bundled static OSINT catalog.');
  }
}

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('x-client-id', getClientId());
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const token = getAdminToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(url, { ...options, headers });
  } catch {
    backendUnavailable = true;
    throw new BackendUnavailableError();
  }

  const ct = (res.headers.get('content-type') || '').toLowerCase();
  // On static hosts (like Vercel without a Node backend), /api/* returns non-JSON 404 or SPA HTML
  if (!ct.includes('application/json')) {
    backendUnavailable = true;
    throw new BackendUnavailableError();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  backendUnavailable = false;
  return data as T;
}

async function withStaticFallback<T>(apiCall: () => Promise<T>, fallbackCall: () => Promise<T>): Promise<T> {
  if (backendUnavailable) {
    return fallbackCall();
  }
  try {
    return await apiCall();
  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      return fallbackCall();
    }
    throw err;
  }
}

export const api = {
  getCategories: () =>
    withStaticFallback(
      () => requestJson<{ categories: Category[] }>('/api/categories'),
      () => staticCatalog.getCategories()
    ),

  getFacets: () =>
    withStaticFallback(
      () => requestJson<FilterFacets>('/api/facets'),
      () => staticCatalog.getFacets()
    ),

  queryTools: (params: Record<string, string | number | undefined>) =>
    withStaticFallback(
      () => {
        const qs = new URLSearchParams();
        for (const [k, v] of Object.entries(params)) {
          if (v !== undefined && v !== '' && v !== 'all') {
            qs.set(k, String(v));
          }
        }
        return requestJson<ToolsResponse>(`/api/tools?${qs.toString()}`);
      },
      () => staticCatalog.queryTools(params)
    ),

  getTool: (slugOrId: string) =>
    withStaticFallback(
      () =>
        requestJson<{ tool: Tool; verification_logs: VerificationLog[] }>(
          `/api/tools/${encodeURIComponent(slugOrId)}`
        ),
      () => staticCatalog.getTool(slugOrId)
    ),

  getBookmarks: () =>
    withStaticFallback(
      () => requestJson<{ toolIds: string[] }>('/api/bookmarks'),
      () => staticCatalog.getBookmarks()
    ),

  toggleBookmark: (toolId: string) =>
    withStaticFallback(
      () =>
        requestJson<{ bookmarked: boolean; toolId: string }>(
          `/api/bookmarks/${encodeURIComponent(toolId)}`,
          { method: 'POST', body: JSON.stringify({}) }
        ),
      () => staticCatalog.toggleBookmark(toolId)
    ),

  getReport: () =>
    withStaticFallback(
      () => requestJson<CatalogReport>('/api/report'),
      () => staticCatalog.getReport()
    ),

  getIntegrationsSummary: () =>
    withStaticFallback(
      () =>
        requestJson<{
          policy: {
            browser_direct_cli_execution: boolean;
            requires_explicit_target_authorization: boolean;
            disclaimer: string;
          };
          summary: { integration_type: string; status: string; count: number }[];
        }>('/api/integrations/summary'),
      () => staticCatalog.getIntegrationsSummary()
    ),

  downloadExport: async (format: 'json' | 'csv') => {
    let text = '';
    if (!backendUnavailable) {
      try {
        const res = await fetch(`/api/export?format=${format}`);
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && !ct.includes('text/html')) {
          text = await res.text();
        }
      } catch {
        // fall through to static export
      }
    }
    if (!text) {
      text = await staticCatalog.exportAsString(format);
    }
    const blob = new Blob([text], {
      type: format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zyvera-osint-catalogue.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  adminLogin: async (username: string, password: string) => {
    try {
      return await requestJson<{ token: string; user: { id: string; username: string; role: string } }>(
        '/api/admin/login',
        { method: 'POST', body: JSON.stringify({ username, password }) }
      );
    } catch (err) {
      if (err instanceof BackendUnavailableError) {
        throw new Error(
          'Admin write operations require the Node.js + SQLite server (`npm run server`). Static Vercel deployments run the full read/search catalogue cleanly in read-only mode.'
        );
      }
      throw err;
    }
  },

  checkAdminSession: async () => {
    try {
      return await requestJson<{ authenticated: boolean; user?: { username: string; role: string } }>(
        '/api/admin/session'
      );
    } catch {
      return { authenticated: false };
    }
  },

  createTool: (payload: Record<string, unknown>) =>
    requestJson<{ tool: Tool }>('/api/admin/tools', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateTool: (id: string, payload: Record<string, unknown>) =>
    requestJson<{ tool: Tool }>(`/api/admin/tools/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteTool: (id: string) =>
    requestJson<{ deleted: boolean }>(`/api/admin/tools/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  verifyTool: (id: string) =>
    requestJson<{
      tool: Tool;
      checks: { target: string; url: string; http_status: number | null; status: string; notes: string }[];
    }>(`/api/admin/tools/${encodeURIComponent(id)}/verify`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  getDuplicates: () =>
    requestJson<{
      duplicates: {
        reason: string;
        key: string;
        tools: { id: string; name: string; slug: string; official_url: string; maintenance_status: string }[];
      }[];
    }>('/api/admin/duplicates'),
  previewImport: (format: 'json' | 'csv', content: string) =>
    requestJson<ImportPreviewResponse>('/api/admin/import/preview', {
      method: 'POST',
      body: JSON.stringify({ format, content }),
    }),
  commitImport: (
    format: 'json' | 'csv',
    content: string,
    filename: string,
    mode: 'skip_duplicates' | 'update_existing'
  ) =>
    requestJson<{
      batchId: string;
      totalRows: number;
      insertedCount: number;
      updatedCount: number;
      skippedDuplicates: number;
      errorCount: number;
    }>('/api/admin/import/commit', {
      method: 'POST',
      body: JSON.stringify({ format, content, filename, mode }),
    }),
  getImportBatches: () =>
    requestJson<{ batches: ImportBatchRecord[] }>('/api/admin/import/batches'),
};
