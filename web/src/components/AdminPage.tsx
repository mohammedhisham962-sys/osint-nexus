import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  FileUp,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { api, getAdminToken, setAdminToken } from '../services/api';
import type {
  Category,
  ImportBatchRecord,
  ImportPreviewResponse,
  MaintenanceStatus,
  PricingType,
  Tool,
} from '../types';
import { Breadcrumbs } from './ui/Primitives';

interface AdminPageProps {
  categories: Category[];
  onCatalogChanged: () => void;
}

const SAMPLE_CSV = `name,description,main_category,additional_categories,subcategories,official_url,github_url,operating_systems,execution_environments,installation_required,installation_requirements,pricing,free_access,licence,api_availability,api_details,input_types,output_types,maintenance_status
Bellingcat Auto Archiver,Automated open-source archival pipeline preserving social media posts and videos into cloud storage.,Document and Metadata Intelligence,Disinformation and Fact-Checking Intelligence,Web Evidence Preservation,https://github.com/bellingcat/auto-archiver,https://github.com/bellingcat/auto-archiver,Linux; macOS,CLI; Self-hosted,true,Python 3.10+ or Docker,Free & Open Source,true,MIT,No Official API,CLI / Google Sheets integration,URL List,Archived Media; WACZ; Metadata JSON,Active`;

const SAMPLE_JSON = JSON.stringify(
  [
    {
      name: 'Bellingcat Auto Archiver',
      description:
        'Automated open-source archival pipeline preserving social media posts and videos into cloud storage.',
      main_category: 'Document and Metadata Intelligence',
      additional_categories: ['Disinformation and Fact-Checking Intelligence'],
      subcategories: ['Web Evidence Preservation'],
      official_url: 'https://github.com/bellingcat/auto-archiver',
      github_url: 'https://github.com/bellingcat/auto-archiver',
      operating_systems: ['Linux', 'macOS'],
      execution_environments: ['CLI', 'Self-hosted'],
      installation_required: true,
      installation_requirements: 'Python 3.10+ or Docker.',
      pricing: 'Free & Open Source',
      free_access: true,
      licence: 'MIT',
      api_availability: 'No Official API',
      api_details: 'CLI pipeline driven by spreadsheet or local config.',
      input_types: ['URL List'],
      output_types: ['Archived Media', 'WACZ', 'Metadata JSON'],
      maintenance_status: 'Active',
    },
  ],
  null,
  2
);

interface ToolFormState {
  id?: string;
  name: string;
  description: string;
  main_category: string;
  additional_categories: string[];
  subcategories: string;
  official_url: string;
  github_url: string;
  operating_systems: string;
  execution_environments: string;
  installation_required: boolean;
  installation_requirements: string;
  pricing: PricingType;
  free_access: boolean;
  licence: string;
  api_availability: string;
  api_details: string;
  input_types: string;
  output_types: string;
  maintenance_status: MaintenanceStatus;
  verification_notes: string;
  is_popular: boolean;
}

const EMPTY_FORM: ToolFormState = {
  name: '',
  description: '',
  main_category: 'General Search Engine Intelligence',
  additional_categories: [],
  subcategories: '',
  official_url: '',
  github_url: '',
  operating_systems: 'Browser',
  execution_environments: 'Browser',
  installation_required: false,
  installation_requirements: '',
  pricing: 'Free & Open Source',
  free_access: true,
  licence: 'MIT',
  api_availability: 'No Official API',
  api_details: '',
  input_types: 'Domain',
  output_types: 'JSON',
  maintenance_status: 'Active',
  verification_notes: '',
  is_popular: false,
};

export function AdminPage({ categories, onCatalogChanged }: AdminPageProps) {
  const [authenticated, setAuthenticated] = useState(Boolean(getAdminToken()));
  const [adminUser, setAdminUser] = useState<string>('admin');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<'manage' | 'duplicates' | 'import'>('manage');
  const [tools, setTools] = useState<Tool[]>([]);
  const [search, setSearch] = useState('');
  const [loadingTools, setLoadingTools] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ToolFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const [duplicates, setDuplicates] = useState<
    {
      reason: string;
      key: string;
      tools: { id: string; name: string; slug: string; official_url: string; maintenance_status: string }[];
    }[]
  >([]);

  const [importFormat, setImportFormat] = useState<'json' | 'csv'>('csv');
  const [importContent, setImportContent] = useState('');
  const [importFilename, setImportFilename] = useState('custom-import.csv');
  const [importMode, setImportMode] = useState<'skip_duplicates' | 'update_existing'>(
    'skip_duplicates'
  );
  const [preview, setPreview] = useState<ImportPreviewResponse | null>(null);
  const [batches, setBatches] = useState<ImportBatchRecord[]>([]);

  useEffect(() => {
    api
      .checkAdminSession()
      .then((res) => {
        setAuthenticated(res.authenticated);
        if (res.user) setAdminUser(res.user.username);
      })
      .catch(() => setAuthenticated(false));
  }, []);

  const loadAdminTools = async () => {
    setLoadingTools(true);
    try {
      const res = await api.queryTools({ q: search, limit: 300, sort: 'alpha_asc' });
      setTools(res.items);
    } catch (err) {
      setBanner({ type: 'err', text: err instanceof Error ? err.message : 'Failed to load tools' });
    } finally {
      setLoadingTools(false);
    }
  };

  const loadDuplicates = async () => {
    try {
      const res = await api.getDuplicates();
      setDuplicates(res.duplicates);
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed duplicate scan',
      });
    }
  };

  const loadBatches = async () => {
    try {
      const res = await api.getImportBatches();
      setBatches(res.batches);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!authenticated) return;
    loadAdminTools();
    if (tab === 'duplicates') loadDuplicates();
    if (tab === 'import') loadBatches();
  }, [authenticated, tab, search]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await api.adminLogin(username, password);
      setAdminToken(res.token);
      setAdminUser(res.user.username);
      setAuthenticated(true);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  const handleLogout = () => {
    setAdminToken(null);
    setAuthenticated(false);
  };

  const openEdit = (tool: Tool) => {
    setForm({
      id: tool.id,
      name: tool.name,
      description: tool.description,
      main_category: tool.main_category_name || categories[0]?.name || '',
      additional_categories: tool.categories.filter((c) => !c.is_primary).map((c) => c.name),
      subcategories: tool.subcategories.join('; '),
      official_url: tool.official_url,
      github_url: tool.github_url || '',
      operating_systems: tool.operating_systems.join('; '),
      execution_environments: tool.execution_environments.join('; '),
      installation_required: tool.installation_required,
      installation_requirements: tool.installation_requirements,
      pricing: tool.pricing,
      free_access: tool.free_access,
      licence: tool.licence,
      api_availability: tool.api_availability,
      api_details: tool.api_details,
      input_types: tool.input_types.join('; '),
      output_types: tool.output_types.join('; '),
      maintenance_status: tool.maintenance_status,
      verification_notes: tool.verification_notes,
      is_popular: tool.is_popular,
    });
    setShowForm(true);
  };

  const handleSaveTool = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const splitList = (s: string) =>
        s
          .split(/[;,]/)
          .map((x) => x.trim())
          .filter(Boolean);
      const payload = {
        name: form.name,
        description: form.description,
        main_category: form.main_category,
        additional_categories: form.additional_categories,
        subcategories: splitList(form.subcategories),
        official_url: form.official_url,
        github_url: form.github_url.trim() || null,
        operating_systems: splitList(form.operating_systems),
        execution_environments: splitList(form.execution_environments),
        installation_required: form.installation_required,
        installation_requirements: form.installation_requirements,
        pricing: form.pricing,
        free_access: form.free_access,
        licence: form.licence,
        api_availability: form.api_availability,
        api_details: form.api_details,
        input_types: splitList(form.input_types),
        output_types: splitList(form.output_types),
        maintenance_status: form.maintenance_status,
        verification_notes: form.verification_notes,
        is_popular: form.is_popular,
      };

      if (form.id) {
        await api.updateTool(form.id, payload);
        setBanner({ type: 'ok', text: `Updated "${form.name}" successfully.` });
      } else {
        await api.createTool(payload);
        setBanner({ type: 'ok', text: `Added "${form.name}" to the catalogue.` });
      }
      setShowForm(false);
      setForm(EMPTY_FORM);
      await loadAdminTools();
      onCatalogChanged();
    } catch (err) {
      setBanner({ type: 'err', text: err instanceof Error ? err.message : 'Save failed' });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (tool: Tool, status: MaintenanceStatus) => {
    try {
      await api.updateTool(tool.id, { maintenance_status: status });
      setBanner({ type: 'ok', text: `Updated ${tool.name} status to ${status}.` });
      await loadAdminTools();
      onCatalogChanged();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update status',
      });
    }
  };

  const handleVerifyLive = async (tool: Tool) => {
    setVerifyingId(tool.id);
    try {
      const res = await api.verifyTool(tool.id);
      const summary = res.checks.map((c) => `${c.target}: ${c.status}`).join(' | ');
      setBanner({ type: 'ok', text: `Verified ${tool.name} — ${summary}` });
      await loadAdminTools();
      onCatalogChanged();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Live verification failed',
      });
    } finally {
      setVerifyingId(null);
    }
  };

  const handleDelete = async (tool: { id: string; name: string }) => {
    if (!window.confirm(`Delete "${tool.name}" from Zyvera OSINT Nexus?`)) return;
    try {
      await api.deleteTool(tool.id);
      setBanner({ type: 'ok', text: `Removed "${tool.name}".` });
      await loadAdminTools();
      if (tab === 'duplicates') await loadDuplicates();
      onCatalogChanged();
    } catch (err) {
      setBanner({ type: 'err', text: err instanceof Error ? err.message : 'Delete failed' });
    }
  };

  const handlePreviewImport = async () => {
    setBanner(null);
    try {
      const res = await api.previewImport(importFormat, importContent);
      setPreview(res);
    } catch (err) {
      setBanner({ type: 'err', text: err instanceof Error ? err.message : 'Preview failed' });
    }
  };

  const handleCommitImport = async () => {
    setBanner(null);
    try {
      const res = await api.commitImport(importFormat, importContent, importFilename, importMode);
      setBanner({
        type: 'ok',
        text: `Import committed: ${res.insertedCount} inserted, ${res.updatedCount} updated, ${res.skippedDuplicates} duplicates skipped, ${res.errorCount} errors.`,
      });
      setPreview(null);
      await loadAdminTools();
      await loadBatches();
      onCatalogChanged();
    } catch (err) {
      setBanner({ type: 'err', text: err instanceof Error ? err.message : 'Import failed' });
    }
  };

  const inputCls =
    'w-full rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] px-3 py-2 text-xs text-[#242033] placeholder:text-[#9D96AD] focus:border-[#9670E8] focus:bg-white focus:outline-none transition-colors';

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md p-6 sm:p-10 space-y-5">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Admin Console' }]} />

        <form
          onSubmit={handleLogin}
          className="porcelain-card rounded-3xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F1ECFA] text-[#7C53D8]">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[#242033]">
                Admin Console Sign-In
              </h1>
              <p className="text-xs text-[#777184]">
                Authorised catalogue administration &amp; JSON/CSV ingestion
              </p>
            </div>
          </div>

          {authError && (
            <div className="rounded-xl border border-[#FFD5E2] bg-[#FFF1F5] px-3 py-2 text-xs text-[#C93B66]">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#777184] mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#777184] mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                className={inputCls}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="aurora-primary-btn w-full rounded-xl py-2.5 text-sm font-semibold text-white"
          >
            Sign In to Admin Panel
          </button>

          <div className="rounded-xl border border-[#EDE6FF] bg-[#F5F2FC] p-3 text-[11px] text-[#554F63]">
            Default local dev admin: <code className="font-mono text-[#6B45D1]">admin</code> /{' '}
            <code className="font-mono text-[#6B45D1]">ZyveraOsintAdmin2026!</code> (override via{' '}
            <code className="font-mono">.env</code>).
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-4 sm:p-6 lg:p-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Admin Console' }]} />

      <section className="aurora-header-banner rounded-3xl border border-[#EDE6FF] p-6 sm:p-7 shadow-porcelain flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#242033] flex items-center gap-2.5">
            <Database className="w-6 h-6 text-[#7C53D8]" />
            Catalogue Administration &amp; Ingestion
          </h1>
          <p className="mt-1 text-xs text-[#777184]">
            Signed in as <span className="font-mono font-semibold text-[#6B45D1]">{adminUser}</span>{' '}
            — Manage tools, multi-categories, live URL verification, duplicates, and JSON/CSV
            imports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_FORM);
              setShowForm(true);
              setTab('manage');
            }}
            className="aurora-primary-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="w-4 h-4" /> Add Tool
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EDE6FF] bg-white px-3.5 py-2 text-xs font-medium text-[#554F63] hover:bg-[#FAF9FF]"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </section>

      {banner && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center justify-between ${
            banner.type === 'ok'
              ? 'border-[#C9EFE2] bg-[#ECFBF6] text-[#17825E]'
              : 'border-[#FFD5E2] bg-[#FFF1F5] text-[#C93B66]'
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="opacity-70 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('manage')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold border transition-colors ${
            tab === 'manage'
              ? 'border-[#C7AEFF] bg-[#EDE6FF] text-[#5B3BB8]'
              : 'border-[#EDE6FF] bg-white text-[#777184] hover:text-[#242033]'
          }`}
        >
          Tools Manager ({tools.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('duplicates')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold border transition-colors ${
            tab === 'duplicates'
              ? 'border-[#C7AEFF] bg-[#EDE6FF] text-[#5B3BB8]'
              : 'border-[#EDE6FF] bg-white text-[#777184] hover:text-[#242033]'
          }`}
        >
          Duplicate Scanner
        </button>
        <button
          type="button"
          onClick={() => setTab('import')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold border transition-colors ${
            tab === 'import'
              ? 'border-[#C7AEFF] bg-[#EDE6FF] text-[#5B3BB8]'
              : 'border-[#EDE6FF] bg-white text-[#777184] hover:text-[#242033]'
          }`}
        >
          JSON / CSV Import &amp; Export
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSaveTool} className="porcelain-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#242033]">
              {form.id ? `Edit Tool: ${form.name}` : 'Add New OSINT Tool'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-medium text-[#777184] hover:text-[#242033]"
            >
              Cancel
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-[#777184] mb-1">Tool Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs text-[#777184] mb-1">Main Category *</label>
              <select
                value={form.main_category}
                onChange={(e) => setForm({ ...form, main_category: e.target.value })}
                className={inputCls}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.category_number}. {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs text-[#777184] mb-1">Description (Purpose) *</label>
              <textarea
                rows={2}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs text-[#777184] mb-1">Official URL *</label>
              <input
                type="url"
                required
                value={form.official_url}
                onChange={(e) => setForm({ ...form, official_url: e.target.value })}
                placeholder="https://..."
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs text-[#777184] mb-1">GitHub URL (Optional)</label>
              <input
                type="url"
                value={form.github_url}
                onChange={(e) => setForm({ ...form, github_url: e.target.value })}
                placeholder="https://github.com/..."
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs text-[#777184] mb-1">
                Operating Systems (semicolon-separated)
              </label>
              <input
                type="text"
                value={form.operating_systems}
                onChange={(e) => setForm({ ...form, operating_systems: e.target.value })}
                placeholder="Kali Linux; Linux; Windows; macOS"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs text-[#777184] mb-1">
                Execution Environments (semicolon-separated)
              </label>
              <input
                type="text"
                value={form.execution_environments}
                onChange={(e) => setForm({ ...form, execution_environments: e.target.value })}
                placeholder="CLI; Browser; API; Self-hosted"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs text-[#777184] mb-1">Pricing</label>
              <select
                value={form.pricing}
                onChange={(e) => setForm({ ...form, pricing: e.target.value as PricingType })}
                className={inputCls}
              >
                <option value="Free & Open Source">Free &amp; Open Source</option>
                <option value="Free">Free</option>
                <option value="Open Source">Open Source</option>
                <option value="Freemium">Freemium</option>
                <option value="Paid">Paid</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#777184] mb-1">Open-Source Licence</label>
              <input
                type="text"
                value={form.licence}
                onChange={(e) => setForm({ ...form, licence: e.target.value })}
                placeholder="MIT, GPL-3.0, Apache-2.0, Proprietary"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs text-[#777184] mb-1">API Availability</label>
              <input
                type="text"
                value={form.api_availability}
                onChange={(e) => setForm({ ...form, api_availability: e.target.value })}
                placeholder="Free Public API / Freemium / Keyed API / Paid API / No Official API"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs text-[#777184] mb-1">Maintenance Status</label>
              <select
                value={form.maintenance_status}
                onChange={(e) =>
                  setForm({ ...form, maintenance_status: e.target.value as MaintenanceStatus })
                }
                className={inputCls}
              >
                <option value="Active">Active</option>
                <option value="Limited">Limited</option>
                <option value="Discontinued">Discontinued</option>
                <option value="Unverified">Unverified</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#777184] mb-1">
                Input Types (semicolon-separated)
              </label>
              <input
                type="text"
                value={form.input_types}
                onChange={(e) => setForm({ ...form, input_types: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs text-[#777184] mb-1">
                Output Types (semicolon-separated)
              </label>
              <input
                type="text"
                value={form.output_types}
                onChange={(e) => setForm({ ...form, output_types: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs text-[#777184] mb-1">
                Subcategories (semicolon-separated)
              </label>
              <input
                type="text"
                value={form.subcategories}
                onChange={(e) => setForm({ ...form, subcategories: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs text-[#777184] mb-1">Installation Requirements</label>
              <input
                type="text"
                value={form.installation_requirements}
                onChange={(e) => setForm({ ...form, installation_requirements: e.target.value })}
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs text-[#777184] mb-1">
                Additional Category Tags (multi-select)
              </label>
              <div className="max-h-36 overflow-y-auto rounded-xl border border-[#EDE6FF] p-2.5 grid gap-1.5 sm:grid-cols-2 md:grid-cols-3 bg-[#FAF9FF]">
                {categories
                  .filter((c) => c.name !== form.main_category)
                  .map((c) => {
                    const checked = form.additional_categories.includes(c.name);
                    return (
                      <label key={c.id} className="flex items-center gap-2 text-[11px] cursor-pointer text-[#242033]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setForm({
                                ...form,
                                additional_categories: [...form.additional_categories, c.name],
                              });
                            } else {
                              setForm({
                                ...form,
                                additional_categories: form.additional_categories.filter(
                                  (x) => x !== c.name
                                ),
                              });
                            }
                          }}
                        />
                        <span className="truncate">{c.name}</span>
                      </label>
                    );
                  })}
              </div>
            </div>

            <div className="flex flex-wrap gap-6 sm:col-span-2 text-xs text-[#242033]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.installation_required}
                  onChange={(e) => setForm({ ...form, installation_required: e.target.checked })}
                />
                Installation Required
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.free_access}
                  onChange={(e) => setForm({ ...form, free_access: e.target.checked })}
                />
                Free Access Available
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_popular}
                  onChange={(e) => setForm({ ...form, is_popular: e.target.checked })}
                />
                Mark as Popular
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={saving}
              className="aurora-primary-btn rounded-xl px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : form.id ? 'Save Changes' : 'Create Tool'}
            </button>
          </div>
        </form>
      )}

      {tab === 'manage' && (
        <section className="porcelain-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#8B839E] absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter tools by name, URL, or category..."
                className={`${inputCls} pl-9`}
              />
            </div>
            <span className="text-xs text-[#777184] font-mono">
              {loadingTools ? 'Loading...' : `${tools.length} tools`}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EDE6FF] text-[#777184] font-mono">
                  <th className="py-2.5 pr-3">Tool</th>
                  <th className="py-2.5 pr-3">Main Category</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 pr-3">URL Check</th>
                  <th className="py-2.5 pr-3">Verified</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tools.map((t) => (
                  <tr key={t.id} className="border-b border-[#F1ECFA] hover:bg-[#FAF9FF]">
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-[#242033]">{t.name}</div>
                      <div className="font-mono text-[10px] text-[#777184] truncate max-w-[220px]">
                        {t.official_url}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-[#554F63]">{t.main_category_name}</td>
                    <td className="py-2.5 pr-3">
                      <select
                        value={t.maintenance_status}
                        onChange={(e) => handleQuickStatus(t, e.target.value as MaintenanceStatus)}
                        className="rounded-lg border border-[#EDE6FF] bg-[#FAF9FF] px-2 py-1 text-[11px] text-[#242033]"
                      >
                        <option value="Active">Active</option>
                        <option value="Limited">Limited</option>
                        <option value="Discontinued">Discontinued</option>
                        <option value="Unverified">Unverified</option>
                      </select>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-[#554F63]">
                      {t.url_verification_status}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-[#777184]">
                      {t.last_verified_date || '—'}
                    </td>
                    <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleVerifyLive(t)}
                        disabled={verifyingId === t.id}
                        title="Verify official URL live"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E3D8FD] bg-[#F5F2FC] px-2.5 py-1 text-[11px] font-medium text-[#6B45D1] hover:bg-[#EDE6FF] disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${verifyingId === t.id ? 'animate-spin' : ''}`}
                        />
                        Verify
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(t)}
                        title="Edit tool"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#EDE6FF] bg-white px-2.5 py-1 text-[11px] text-[#242033] hover:border-[#C7AEFF]"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(t)}
                        title="Delete tool"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#FFD5E2] bg-[#FFF1F5] px-2 py-1 text-[11px] text-[#C93B66] hover:bg-[#FFE3EB]"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'duplicates' && (
        <section className="porcelain-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#242033]">
                Database Deduplication Audit
              </h2>
              <p className="text-xs text-[#777184]">
                Scans canonical records for matching names, official URLs, or GitHub repositories.
              </p>
            </div>
            <button
              type="button"
              onClick={loadDuplicates}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#EDE6FF] bg-white px-3 py-1.5 text-xs font-medium text-[#6B45D1] hover:border-[#C7AEFF]"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Re-Scan
            </button>
          </div>

          {duplicates.length === 0 ? (
            <div className="rounded-xl border border-[#C9EFE2] bg-[#ECFBF6] p-4 text-xs text-[#17825E] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Zero duplicate entries detected across tool names, official URLs, or GitHub
              repositories.
            </div>
          ) : (
            <div className="space-y-3">
              {duplicates.map((grp, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#FDE2BA] bg-[#FFF7EB] p-4 space-y-2"
                >
                  <div className="text-xs font-semibold text-[#B86818] flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" /> {grp.reason}: {grp.key}
                  </div>
                  {grp.tools.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between text-xs bg-white rounded-lg border border-[#F1ECFA] p-2.5"
                    >
                      <span className="text-[#242033]">
                        <strong>{t.name}</strong> ({t.official_url})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(t)}
                        className="rounded-lg bg-[#FFF1F5] border border-[#FFD5E2] px-2.5 py-1 text-[#C93B66] hover:bg-[#FFE3EB]"
                      >
                        Remove Duplicate
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'import' && (
        <div className="space-y-6">
          <section className="porcelain-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-[#242033] flex items-center gap-2">
                  <FileUp className="w-4 h-4 text-[#7C53D8]" /> Structured JSON / CSV Bulk Importer
                </h2>
                <p className="text-xs text-[#777184]">
                  Add or update OSINT tools in bulk with schema validation and automatic
                  deduplication without editing frontend code.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => api.downloadExport('json')}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#EDE6FF] bg-white px-3 py-1.5 text-xs font-medium text-[#6B45D1]"
                >
                  <Download className="w-3.5 h-3.5" /> Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => api.downloadExport('csv')}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#EDE6FF] bg-white px-3 py-1.5 text-xs font-medium text-[#6B45D1]"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={importFormat}
                onChange={(e) => {
                  const fmt = e.target.value as 'json' | 'csv';
                  setImportFormat(fmt);
                  setPreview(null);
                }}
                className="rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] px-3 py-2 text-xs text-[#242033]"
              >
                <option value="csv">CSV Format</option>
                <option value="json">JSON Format</option>
              </select>

              <select
                value={importMode}
                onChange={(e) =>
                  setImportMode(e.target.value as 'skip_duplicates' | 'update_existing')
                }
                className="rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] px-3 py-2 text-xs text-[#242033]"
              >
                <option value="skip_duplicates">Skip Existing Duplicates</option>
                <option value="update_existing">Update Matching Existing Tools</option>
              </select>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E3D8FD] bg-[#F5F2FC] px-3 py-2 text-xs font-medium text-[#6B45D1] hover:bg-[#EDE6FF]">
                <Upload className="w-3.5 h-3.5" />
                Upload File
                <input
                  type="file"
                  accept=".json,.csv"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const text = await file.text();
                    setImportFilename(file.name);
                    setImportFormat(file.name.toLowerCase().endsWith('.json') ? 'json' : 'csv');
                    setImportContent(text);
                    setPreview(null);
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  setImportContent(importFormat === 'csv' ? SAMPLE_CSV : SAMPLE_JSON);
                  setImportFilename(importFormat === 'csv' ? 'sample.csv' : 'sample.json');
                  setPreview(null);
                }}
                className="rounded-xl border border-[#EDE6FF] bg-white px-3 py-2 text-xs text-[#554F63] hover:bg-[#FAF9FF]"
              >
                Load Sample {importFormat.toUpperCase()}
              </button>
            </div>

            <textarea
              rows={9}
              value={importContent}
              onChange={(e) => {
                setImportContent(e.target.value);
                setPreview(null);
              }}
              placeholder={`Paste ${importFormat.toUpperCase()} payload here or upload a file...`}
              className={`${inputCls} font-mono text-[11px]`}
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handlePreviewImport}
                disabled={!importContent.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3D8FD] bg-[#F5F2FC] px-4 py-2 text-xs font-semibold text-[#6B45D1] disabled:opacity-40"
              >
                <ShieldCheck className="w-4 h-4" /> Validate &amp; Preview
              </button>
              <button
                type="button"
                onClick={handleCommitImport}
                disabled={!importContent.trim()}
                className="aurora-primary-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                Commit Import to Database
              </button>
            </div>

            {preview && (
              <div className="rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] p-4 space-y-3 text-xs">
                <div className="flex flex-wrap gap-4 font-mono">
                  <span className="text-[#242033]">Total: {preview.totalRows}</span>
                  <span className="text-[#17825E]">Valid New: {preview.validCount}</span>
                  <span className="text-[#B86818]">Duplicates: {preview.duplicateCount}</span>
                  <span className="text-[#C93B66]">Errors: {preview.errorCount}</span>
                </div>
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {preview.rows.map((r) => (
                    <div
                      key={r.rowIndex}
                      className="flex items-center justify-between rounded-lg bg-white border border-[#F1ECFA] px-2.5 py-1.5"
                    >
                      <span className="text-[#242033]">
                        #{r.rowIndex} <strong>{r.name}</strong>
                      </span>
                      <span
                        className={`font-mono ${
                          r.status === 'valid'
                            ? 'text-[#17825E]'
                            : r.status === 'duplicate'
                              ? 'text-[#B86818]'
                              : 'text-[#C93B66]'
                        }`}
                      >
                        {r.status}
                        {r.duplicateReason ? ` (${r.duplicateReason})` : ''}
                        {r.error ? ` — ${r.error}` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {batches.length > 0 && (
            <section className="porcelain-card rounded-2xl p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#242033]">
                Import Batch History
              </h3>
              <div className="space-y-2 text-xs">
                {batches.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F1ECFA] bg-[#FAF9FF] px-3 py-2 font-mono"
                  >
                    <span className="text-[#242033]">
                      {b.filename} ({b.format.toUpperCase()})
                    </span>
                    <span className="text-[#554F63]">
                      +{b.inserted_count} inserted | ~{b.updated_count} updated |{' '}
                      {b.skipped_duplicates} skipped | {b.error_count} errors
                    </span>
                    <span className="text-[#777184]">{b.created_at.slice(0, 19)}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
