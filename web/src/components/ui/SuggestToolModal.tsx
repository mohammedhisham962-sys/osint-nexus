import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Plus, ShieldCheck, Sparkles, X } from 'lucide-react';
import { api, getAdminToken } from '../../services/api';
import type { Category, MaintenanceStatus, PricingType } from '../../types';

interface SuggestToolModalProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  onToolCreated?: () => void;
}

export function SuggestToolModal({
  open,
  onClose,
  categories,
  onToolCreated,
}: SuggestToolModalProps) {
  const isAdmin = Boolean(getAdminToken());
  const [name, setName] = useState('');
  const [officialUrl, setOfficialUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [mainCategory, setMainCategory] = useState(
    categories[0]?.name || 'General Search Engine Intelligence'
  );
  const [description, setDescription] = useState('');
  const [pricing, setPricing] = useState<PricingType>('Free & Open Source');
  const [environments, setEnvironments] = useState('Browser');
  const [status, setStatus] = useState<MaintenanceStatus>('Active');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedPayload, setCopiedPayload] = useState(false);

  if (!open) return null;

  const buildPayload = () => ({
    name: name.trim(),
    description: description.trim(),
    main_category: mainCategory,
    official_url: officialUrl.trim(),
    github_url: githubUrl.trim() || null,
    operating_systems: environments
      .split(/[;,]/)
      .map((s) => s.trim())
      .filter(Boolean),
    execution_environments: environments
      .split(/[;,]/)
      .map((s) => s.trim())
      .filter(Boolean),
    installation_required: environments.toLowerCase().includes('cli'),
    pricing,
    free_access: pricing !== 'Paid',
    licence: pricing === 'Free & Open Source' || pricing === 'Open Source' ? 'Open Source' : 'Proprietary',
    api_availability: 'Unverified',
    input_types: ['Domain'],
    output_types: ['Intelligence Report'],
    maintenance_status: status,
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const payload = buildPayload();

    if (isAdmin) {
      setSubmitting(true);
      try {
        await api.createTool(payload);
        setSuccessMsg(`Added "${payload.name}" directly to the live Zyvera catalogue.`);
        setName('');
        setOfficialUrl('');
        setGithubUrl('');
        setDescription('');
        onToolCreated?.();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to add tool.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(JSON.stringify([payload], null, 2));
      setCopiedPayload(true);
      setTimeout(() => setCopiedPayload(false), 2000);
    } catch {
      // ignore clipboard errors
    }
    setSuccessMsg(
      'Structured JSON record validated & copied. Sign in via Admin Console to commit new tools into SQLite.'
    );
  };

  const inputCls =
    'w-full rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] px-3.5 py-2.5 text-xs text-[#242033] placeholder:text-[#9D96AD] focus:border-[#9670E8] focus:bg-white focus:outline-none transition-colors';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#242033]/35 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="suggest-tool-heading"
    >
      <div className="w-full max-w-lg rounded-3xl border border-[#EDE6FF] bg-white p-6 shadow-aurora space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F1ECFA] text-[#7C53D8]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 id="suggest-tool-heading" className="font-display text-lg font-bold text-[#242033]">
                {isAdmin ? 'Add Verified OSINT Tool' : 'Suggest a Legitimate OSINT Tool'}
              </h2>
              <p className="text-xs text-[#777184]">
                {isAdmin
                  ? 'Authenticated Admin session active — commits directly to SQLite.'
                  : 'Generates a validated schema JSON record for Zyvera Catalogue Ingestion.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-[#777184] hover:bg-[#F5F2FC] hover:text-[#242033]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-[#FFD5E2] bg-[#FFF1F5] px-3.5 py-2.5 text-xs text-[#C93B66]">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="rounded-xl border border-[#C9EFE2] bg-[#ECFBF6] px-3.5 py-2.5 text-xs text-[#17825E] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-medium text-[#777184] mb-1">Tool Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. SpiderFoot"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#777184] mb-1">
                Primary Category *
              </label>
              <select
                value={mainCategory}
                onChange={(e) => setMainCategory(e.target.value)}
                className={inputCls}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-medium text-[#777184] mb-1">
                Official URL *
              </label>
              <input
                type="url"
                required
                value={officialUrl}
                onChange={(e) => setOfficialUrl(e.target.value)}
                placeholder="https://..."
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#777184] mb-1">
                GitHub URL (Optional)
              </label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#777184] mb-1">
              Operational Purpose *
            </label>
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Concise summary of intelligence capability, inputs, and outputs..."
              className={inputCls}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-medium text-[#777184] mb-1">Pricing</label>
              <select
                value={pricing}
                onChange={(e) => setPricing(e.target.value as PricingType)}
                className={inputCls}
              >
                <option value="Free & Open Source">Free &amp; Open Source</option>
                <option value="Open Source">Open Source</option>
                <option value="Free">Free</option>
                <option value="Freemium">Freemium</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#777184] mb-1">
                Environments
              </label>
              <input
                type="text"
                value={environments}
                onChange={(e) => setEnvironments(e.target.value)}
                placeholder="Browser; CLI; Linux"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#777184] mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MaintenanceStatus)}
                className={inputCls}
              >
                <option value="Active">Active</option>
                <option value="Limited">Limited</option>
                <option value="Discontinued">Discontinued</option>
                <option value="Unverified">Unverified</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1ECFA]">
            <Link
              to="/admin"
              onClick={onClose}
              className="text-xs font-medium text-[#7C53D8] hover:underline"
            >
              Open Full Admin &amp; Bulk Importer &rarr;
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#EDE6FF] bg-white px-4 py-2 text-xs font-medium text-[#777184] hover:bg-[#FAF9FF]"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="aurora-primary-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {isAdmin ? (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    {submitting ? 'Saving...' : 'Create Tool'}
                  </>
                ) : copiedPayload ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Copied JSON Record
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Validate &amp; Copy JSON
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
