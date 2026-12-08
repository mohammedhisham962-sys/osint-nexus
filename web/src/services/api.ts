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

const CLIENT_ID_KEY = 'zyvera_osint_client_id';
const ADMIN_TOKEN_KEY = 'zyvera_osint_admin_token';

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

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const api = {
  getCategories: () => requestJson<{ categories: Category[] }>('/api/categories'),
  getFacets: () => requestJson<FilterFacets>('/api/facets'),
  queryTools: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '' && v !== 'all') {
        qs.set(k, String(v));
      }
    }
    return requestJson<ToolsResponse>(`/api/tools?${qs.toString()}`);
  },
  getTool: (slugOrId: string) =>
    requestJson<{ tool: Tool; verification_logs: VerificationLog[] }>(
      `/api/tools/${encodeURIComponent(slugOrId)}`
    ),
  getBookmarks: () => requestJson<{ toolIds: string[] }>('/api/bookmarks'),
  toggleBookmark: (toolId: string) =>
    requestJson<{ bookmarked: boolean; toolId: string }>(
      `/api/bookmarks/${encodeURIComponent(toolId)}`,
      { method: 'POST', body: JSON.stringify({}) }
    ),
  getReport: () => requestJson<CatalogReport>('/api/report'),
  getIntegrationsSummary: () =>
    requestJson<{
      policy: {
        browser_direct_cli_execution: boolean;
        requires_explicit_target_authorization: boolean;
        disclaimer: string;
      };
      summary: { integration_type: string; status: string; count: number }[];
    }>('/api/integrations/summary'),
  adminLogin: (username: string, password: string) =>
    requestJson<{ token: string; user: { id: string; username: string; role: string } }>(
      '/api/admin/login',
      { method: 'POST', body: JSON.stringify({ username, password }) }
    ),
  checkAdminSession: () =>
    requestJson<{ authenticated: boolean; user?: { username: string; role: string } }>(
      '/api/admin/session'
    ),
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
