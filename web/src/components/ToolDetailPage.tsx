import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  GitBranch,
  KeyRound,
  Lock,
  Plug,
  Server,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { api } from '../services/api';
import type { Tool, VerificationLog } from '../types';
import { recordToolAccess } from '../utils/activity';
import { ToolCard } from './ToolCard';
import { Badge, Breadcrumbs } from './ui/Primitives';
import { ToolEmblem } from './ui/ToolEmblem';

interface ToolDetailPageProps {
  bookmarkedIds: Set<string>;
  onToggleBookmark: (toolId: string) => void;
}

export function ToolDetailPage({ bookmarkedIds, onToggleBookmark }: ToolDetailPageProps) {
  const { slug } = useParams<{ slug: string }>();
  const [tool, setTool] = useState<Tool | null>(null);
  const [logs, setLogs] = useState<VerificationLog[]>([]);
  const [relatedTools, setRelatedTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    setRelatedTools([]);

    api
      .getTool(slug)
      .then((res) => {
        setTool(res.tool);
        setLogs(res.verification_logs);
        recordToolAccess(res.tool);

        if (res.tool.main_category_slug) {
          api
            .queryTools({ category: res.tool.main_category_slug, limit: 6, sort: 'popular' })
            .then((rel) => {
              setRelatedTools(rel.items.filter((t) => t.id !== res.tool.id).slice(0, 4));
            })
            .catch(() => null);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load tool'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl p-6 space-y-4">
        <div className="h-6 w-64 animate-pulse rounded-lg bg-[#EDE6FF]" />
        <div className="h-52 animate-pulse rounded-3xl bg-white border border-[#EDE6FF]" />
        <div className="grid gap-6 md:grid-cols-2">
          <div className="h-72 animate-pulse rounded-2xl bg-white border border-[#EDE6FF]" />
          <div className="h-72 animate-pulse rounded-2xl bg-white border border-[#EDE6FF]" />
        </div>
      </div>
    );
  }

  if (error || !tool) {
    return (
      <div className="mx-auto max-w-3xl p-8 text-center space-y-4">
        <div className="porcelain-card rounded-3xl p-10 space-y-3">
          <ShieldAlert className="mx-auto h-12 w-12 text-[#C93B66]" />
          <h2 className="font-display text-xl font-bold text-[#242033]">
            {error || 'Tool not found'}
          </h2>
          <Link
            to="/directory"
            className="aurora-primary-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Directory
          </Link>
        </div>
      </div>
    );
  }

  const isBookmarked = bookmarkedIds.has(tool.id);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(tool.official_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const integrationLabels: Record<
    string,
    { title: string; Icon: typeof ExternalLink; desc: string }
  > = {
    website_launch: {
      title: '1. Website Launch Integration',
      Icon: ExternalLink,
      desc: 'Verified outbound launch to official platform or repository.',
    },
    api_lookup: {
      title: '2. API-Based Lookup Readiness',
      Icon: KeyRound,
      desc: 'Programmatic REST/GraphQL lookup readiness and key requirements.',
    },
    local_cli: {
      title: '3. Local CLI Agent Blueprint',
      Icon: Terminal,
      desc: 'Requires an authorised local CLI runner — never executes inside the browser.',
    },
    self_hosted: {
      title: '4. Self-Hosted Integration',
      Icon: Server,
      desc: 'Connects to user-operated Docker/on-prem instances.',
    },
    mcp_server: {
      title: '5. MCP Server Integration',
      Icon: Plug,
      desc: 'Model Context Protocol tool-calling capability for AI agents.',
    },
  };

  const statusTone =
    tool.maintenance_status === 'Active'
      ? 'emerald'
      : tool.maintenance_status === 'Discontinued'
        ? 'rose'
        : 'amber';

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: 'Home', to: '/' },
            { label: 'Tools Directory', to: '/directory' },
            ...(tool.main_category_slug
              ? [
                  {
                    label: tool.main_category_name || 'Category',
                    to: `/directory?category=${encodeURIComponent(tool.main_category_slug)}`,
                  },
                ]
              : []),
            { label: tool.name },
          ]}
        />
        <span className="font-mono text-xs text-[#777184]">ID: {tool.slug}</span>
      </div>

      {/* Hero Overview Card */}
      <section className="aurora-header-banner rounded-3xl border border-[#EDE6FF] p-6 sm:p-8 shadow-porcelain">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-4 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="lavender">
                #{tool.main_category_number} {tool.main_category_name}
              </Badge>
              <Badge tone={statusTone}>
                {tool.maintenance_status === 'Active' ? (
                  <ShieldCheck className="w-3.5 h-3.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5" />
                )}
                Status: {tool.maintenance_status}
              </Badge>
              <Badge tone="neutral" className="font-mono">
                URL: {tool.url_verification_status}
              </Badge>
            </div>

            <div className="flex items-center gap-4">
              <ToolEmblem
                name={tool.name}
                slug={tool.slug}
                logoUrl={tool.logo_url}
                categoryIcon={tool.main_category_icon}
                size="lg"
              />
              <div className="min-w-0">
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#242033]">
                  {tool.name}
                </h1>
                <a
                  href={tool.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs text-[#6B45D1] hover:underline break-all"
                >
                  {tool.official_url}
                </a>
              </div>
            </div>

            <p className="text-sm sm:text-base leading-relaxed text-[#554F63] max-w-3xl">
              {tool.description}
            </p>

            {/* Category & Subcategory Tags */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {tool.categories.map((c) => (
                <Link
                  key={c.id}
                  to={`/directory?category=${encodeURIComponent(c.slug)}`}
                  className={`rounded-xl border px-2.5 py-1 text-xs font-medium transition-colors ${
                    c.is_primary
                      ? 'border-[#C7AEFF] bg-[#EDE6FF] text-[#5B3BB8]'
                      : 'border-[#EDE6FF] bg-white text-[#554F63] hover:border-[#C7AEFF]'
                  }`}
                >
                  {c.is_primary ? 'Primary: ' : 'Tag: '}
                  {c.name}
                </Link>
              ))}
              {tool.subcategories.map((sub) => (
                <span
                  key={sub}
                  className="rounded-xl border border-[#F1ECFA] bg-[#FAF9FF] px-2.5 py-1 text-xs text-[#777184]"
                >
                  {sub}
                </span>
              ))}
            </div>
          </div>

          {/* Primary Action Column */}
          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col lg:w-64 shrink-0">
            <a
              href={tool.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="aurora-primary-btn inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white"
            >
              <span>Visit Website</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>

            {tool.github_url && (
              <a
                href={tool.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#EDE6FF] bg-white px-4 py-2.5 text-sm font-semibold text-[#242033] hover:border-[#C7AEFF] hover:text-[#6B45D1] transition-colors"
              >
                <GitBranch className="w-4 h-4 text-[#7C53D8]" />
                <span>Official GitHub</span>
              </a>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#EDE6FF] bg-white px-3 py-2 text-xs font-semibold text-[#242033] hover:bg-[#FAF9FF]"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#17825E]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#777184]" />
                )}
                {copied ? 'Copied' : 'Copy Link'}
              </button>

              <button
                type="button"
                onClick={() => onToggleBookmark(tool.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  isBookmarked
                    ? 'border-[#C7AEFF] bg-[#EDE6FF] text-[#5B3BB8]'
                    : 'border-[#EDE6FF] bg-white text-[#242033] hover:bg-[#FAF9FF]'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                {isBookmarked ? 'Saved' : 'Bookmark'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Complete Specification Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="porcelain-card rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#242033]">
            Environment, Licensing &amp; Access
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4 border-b border-[#F1ECFA] pb-2">
              <dt className="text-[#777184]">Operating Systems</dt>
              <dd className="text-right font-medium text-[#242033]">
                {tool.operating_systems.join(', ') || 'Unverified'}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[#F1ECFA] pb-2">
              <dt className="text-[#777184]">Execution Environment</dt>
              <dd className="text-right font-medium text-[#242033]">
                {tool.execution_environments.join(', ')}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[#F1ECFA] pb-2">
              <dt className="text-[#777184]">Installation Required</dt>
              <dd className="text-right font-medium text-[#242033]">
                {tool.installation_required ? 'Yes' : 'No (Web / Hosted)'}
              </dd>
            </div>
            <div className="border-b border-[#F1ECFA] pb-2">
              <dt className="text-[#777184] mb-1.5">Installation &amp; Usage Notes</dt>
              <dd className="rounded-xl border border-[#F1ECFA] bg-[#FAF9FF] p-3 text-xs leading-relaxed text-[#554F63]">
                {tool.installation_requirements ||
                  'No special local installation requirements specified.'}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[#F1ECFA] pb-2">
              <dt className="text-[#777184]">Pricing Model</dt>
              <dd className="text-right font-semibold text-[#242033]">{tool.pricing}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[#F1ECFA] pb-2">
              <dt className="text-[#777184]">Free Access Available</dt>
              <dd className="text-right font-medium text-[#242033]">
                {tool.free_access ? 'Yes' : 'No (Paid)'}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[#F1ECFA] pb-2">
              <dt className="text-[#777184]">Open-Source Licence</dt>
              <dd className="text-right font-mono text-xs font-semibold text-[#242033]">
                {tool.licence}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[#F1ECFA] pb-2">
              <dt className="text-[#777184]">API Availability</dt>
              <dd className="text-right font-semibold text-[#6B45D1]">{tool.api_availability}</dd>
            </div>
            <div>
              <dt className="text-[#777184] mb-1.5">API vs Free Access Notes</dt>
              <dd className="rounded-xl border border-[#F1ECFA] bg-[#FAF9FF] p-3 text-xs leading-relaxed text-[#554F63]">
                {tool.api_details || 'See official documentation for API terms.'}
              </dd>
            </div>
          </dl>
        </section>

        <section className="porcelain-card rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-[#242033]">
            Inputs, Outputs &amp; Provenance
          </h2>

          <div>
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-[#777184] mb-2">
              Accepted Inputs
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {tool.input_types.map((inp) => (
                <Badge key={inp} tone="lavender" className="rounded-lg">
                  {inp}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-[#777184] mb-2">
              Generated Outputs
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {tool.output_types.map((out) => (
                <Badge key={out} tone="emerald" className="rounded-lg">
                  {out}
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-[#F1ECFA] pt-4 text-xs">
            <div className="flex justify-between">
              <span className="text-[#777184]">Last Verified Date</span>
              <span className="font-mono font-semibold text-[#242033]">
                {tool.last_verified_date || 'Not yet verified'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#777184]">Active Runtime Scan Tested</span>
              <span className="font-mono text-[#242033]">
                {tool.tested_in_runtime ? 'Yes' : 'No (metadata & official link verified)'}
              </span>
            </div>
            <div className="rounded-xl border border-[#F1ECFA] bg-[#FAF9FF] p-3 text-[#554F63] leading-relaxed">
              <span className="font-semibold text-[#6B45D1]">Verification Notes: </span>
              {tool.verification_notes || 'Catalogued from official repository/website.'}
            </div>
          </div>

          <div>
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-[#777184] mb-2">
              Source References
            </h3>
            <ul className="space-y-1.5">
              {tool.source_references.map((ref, idx) => (
                <li
                  key={`${ref.url}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] px-3 py-2 text-xs"
                >
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="truncate text-[#6B45D1] hover:underline font-mono"
                  >
                    {ref.label}: {ref.url}
                  </a>
                  {ref.http_status && (
                    <span className="shrink-0 rounded-md bg-white border border-[#EDE6FF] px-1.5 py-0.5 font-mono text-[10px] text-[#242033]">
                      HTTP {ref.http_status}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Future Execution & Integration Architecture Panel */}
      <section className="porcelain-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#242033]">
              Future Execution &amp; Integration Architecture
            </h2>
            <p className="text-xs text-[#777184]">
              Clear separation between browser links, keyed APIs, authorised local CLI agents,
              self-hosted services, and MCP integrations.
            </p>
          </div>
          <Badge tone="amber">
            <Lock className="w-3.5 h-3.5" />
            Authorised Targets Only — No Passive Bypassing
          </Badge>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {(tool.integrations || []).map((bp) => {
            const meta = integrationLabels[bp.integration_type];
            const Icon = meta?.Icon || CheckCircle2;
            return (
              <div
                key={bp.id}
                className="rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#242033]">
                    <Icon className="w-4 h-4 text-[#7C53D8]" />
                    {meta?.title || bp.integration_type}
                  </span>
                  <span className="rounded-md bg-[#EDE6FF] px-2 py-0.5 font-mono text-[10px] font-medium text-[#5B3BB8]">
                    {bp.status}
                  </span>
                </div>
                <p className="text-xs text-[#777184] leading-relaxed">{bp.notes}</p>
                {bp.endpoint_or_command && (
                  <div className="rounded-lg border border-[#EDE6FF] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#242033] truncate">
                    {bp.endpoint_or_command}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Related Resources in Same Discipline */}
      {relatedTools.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#242033]">
              Related Resources in {tool.main_category_name}
            </h2>
            {tool.main_category_slug && (
              <Link
                to={`/directory?category=${encodeURIComponent(tool.main_category_slug)}`}
                className="text-xs font-semibold text-[#6B45D1] hover:underline"
              >
                View All in Category &rarr;
              </Link>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {relatedTools.map((rel) => (
              <ToolCard
                key={rel.id}
                tool={rel}
                isBookmarked={bookmarkedIds.has(rel.id)}
                onToggleBookmark={onToggleBookmark}
              />
            ))}
          </div>
        </section>
      )}

      {logs.length > 0 && (
        <section className="porcelain-card rounded-2xl p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-[#242033]">
            Live Verification History
          </h2>
          <div className="space-y-2 text-xs">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F1ECFA] bg-[#FAF9FF] px-3 py-2"
              >
                <span className="font-mono text-[#6B45D1]">{log.checked_url}</span>
                <span className="text-[#554F63]">
                  {log.status} {log.http_status ? `(HTTP ${log.http_status})` : ''} — {log.notes}
                </span>
                <span className="font-mono text-[#777184]">{log.checked_at.slice(0, 19)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
