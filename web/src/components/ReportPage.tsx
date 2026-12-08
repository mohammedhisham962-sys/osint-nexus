import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Layers,
  ShieldAlert,
  ShieldOff,
} from 'lucide-react';
import { api } from '../services/api';
import type { CatalogReport } from '../types';
import { Badge, Breadcrumbs, StatCard } from './ui/Primitives';

export function ReportPage() {
  const [report, setReport] = useState<CatalogReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getReport()
      .then(setReport)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !report) {
    return (
      <div className="mx-auto max-w-[1400px] p-8 text-center text-sm text-[#777184]">
        Generating live catalogue verification report...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-4 sm:p-6 lg:p-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Verification Report' }]} />

      <section className="aurora-header-banner rounded-3xl border border-[#EDE6FF] p-6 sm:p-7 shadow-porcelain flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#9670E8]">
            <ClipboardCheck className="w-3.5 h-3.5" /> Data Audit &amp; URL Health
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#242033]">
            Catalog Verification &amp; Audit Report
          </h1>
          <p className="text-sm text-[#777184]">
            Transparent audit of tool counts, verified HTTP 2xx links, WAF/challenge-blocked URLs,
            discontinued entries, and missing metadata.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => api.downloadExport('json')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EDE6FF] bg-white px-4 py-2 text-xs font-semibold text-[#6B45D1] hover:border-[#C7AEFF]"
          >
            <Download className="w-4 h-4" /> Export JSON
          </button>
          <button
            type="button"
            onClick={() => api.downloadExport('csv')}
            className="aurora-primary-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </section>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Canonical Tools"
          value={report.total_tools}
          sublabel={`Across ${report.total_categories} categories (${report.categories_with_zero_tools} empty)`}
          Icon={Layers}
          tone="lavender"
        />
        <StatCard
          label="Verified HTTP 2xx URLs"
          value={report.verified_url_count}
          sublabel="Direct 200 or valid 3xx -> 200"
          Icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Blocked / Unreachable"
          value={report.unverified_or_blocked_url_count}
          sublabel="WAF/bot-protected or non-2xx links"
          Icon={AlertTriangle}
          tone="amber"
        />
        <StatCard
          label="Discontinued / Missing Info"
          value={`${report.discontinued_tools.length} / ${report.missing_information_count}`}
          sublabel={`Runtime scan tested: ${report.runtime_tested_count} (metadata only)`}
          Icon={ShieldOff}
          tone="rose"
        />
      </div>

      {/* Pricing, Maintenance & URL Verification Breakdowns */}
      <div className="grid gap-6 md:grid-cols-3">
        <div className="porcelain-card rounded-2xl p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-[#242033]">Pricing Classification</h2>
          <div className="space-y-2 text-xs">
            {Object.entries(report.pricing_breakdown).map(([k, v]) => (
              <div
                key={k}
                className="flex justify-between border-b border-[#F1ECFA] pb-1.5 text-[#554F63]"
              >
                <span>{k}</span>
                <span className="font-mono font-semibold text-[#6B45D1]">{v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="porcelain-card rounded-2xl p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-[#242033]">Maintenance Status</h2>
          <div className="space-y-2 text-xs">
            {Object.entries(report.maintenance_status_breakdown).map(([k, v]) => (
              <div
                key={k}
                className="flex justify-between border-b border-[#F1ECFA] pb-1.5 text-[#554F63]"
              >
                <span>{k}</span>
                <span className="font-mono font-semibold text-[#6B45D1]">{v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="porcelain-card rounded-2xl p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-[#242033]">URL Verification States</h2>
          <div className="space-y-2 text-xs">
            {Object.entries(report.url_verification_breakdown).map(([k, v]) => (
              <div
                key={k}
                className="flex justify-between border-b border-[#F1ECFA] pb-1.5 text-[#554F63]"
              >
                <span className="font-mono">{k}</span>
                <span className="font-mono font-semibold text-[#6B45D1]">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Discontinued & Unverified/Blocked Lists */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="porcelain-card rounded-2xl p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-[#C93B66] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" /> Discontinued / Archived Tools (
            {report.discontinued_tools.length})
          </h2>
          <div className="space-y-2 text-xs">
            {report.discontinued_tools.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#F1ECFA] bg-[#FAF9FF] p-2.5"
              >
                <Link
                  to={`/tools/${t.slug}`}
                  className="font-semibold text-[#6B45D1] hover:underline"
                >
                  {t.name}
                </Link>
                <span className="truncate font-mono text-[#777184] max-w-[260px]">
                  {t.official_url}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="porcelain-card rounded-2xl p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-[#B86818] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> WAF-Blocked / Unreachable URLs (
            {report.unverified_urls.length})
          </h2>
          <div className="max-h-72 overflow-y-auto space-y-2 text-xs pr-1">
            {report.unverified_urls.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#F1ECFA] bg-[#FAF9FF] p-2.5"
              >
                <Link
                  to={`/tools/${t.slug}`}
                  className="font-semibold text-[#6B45D1] hover:underline shrink-0"
                >
                  {t.name}
                </Link>
                <span className="truncate font-mono text-[#777184]">{t.official_url}</span>
                <Badge tone="amber" className="font-mono shrink-0">
                  {t.status}
                </Badge>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Category Coverage Table */}
      <section className="porcelain-card rounded-2xl p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-[#242033]">
          {report.total_categories}-Category Distribution Matrix
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EDE6FF] text-[#777184] font-mono">
                <th className="py-2.5 pr-3">#</th>
                <th className="py-2.5 pr-3">Category</th>
                <th className="py-2.5 pr-3 text-right">Primary Tools</th>
                <th className="py-2.5 text-right">Total Tagged</th>
              </tr>
            </thead>
            <tbody>
              {report.category_distribution.map((c) => (
                <tr key={c.slug} className="border-b border-[#F1ECFA] hover:bg-[#FAF9FF]">
                  <td className="py-2.5 pr-3 font-mono text-[#777184]">{c.category_number}</td>
                  <td className="py-2.5 pr-3 font-medium">
                    <Link
                      to={`/directory?category=${encodeURIComponent(c.slug)}`}
                      className="text-[#242033] hover:text-[#6B45D1]"
                    >
                      {c.name}
                    </Link>
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono text-[#554F63]">
                    {c.primary_tool_count}
                  </td>
                  <td className="py-2.5 text-right font-mono font-semibold text-[#6B45D1]">
                    {c.total_tool_count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
