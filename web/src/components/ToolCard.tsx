import { ArrowUpRight, Bookmark, Check, Copy, GitBranch, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Tool } from '../types';
import { recordToolAccess } from '../utils/activity';
import { Badge, PlatformGlyphRow } from './ui/Primitives';
import { ToolEmblem } from './ui/ToolEmblem';

interface ToolCardProps {
  tool: Tool;
  isBookmarked: boolean;
  onToggleBookmark: (toolId: string) => void;
  viewMode?: 'grid' | 'list';
}

function getHighlightBadge(tool: Tool) {
  if (tool.maintenance_status === 'Discontinued') {
    return <Badge tone="rose">Discontinued</Badge>;
  }
  if (tool.maintenance_status === 'Limited') {
    return <Badge tone="amber">Limited</Badge>;
  }
  if (tool.is_popular) {
    return <Badge tone="lavender">Popular</Badge>;
  }
  if (tool.pricing === 'Free & Open Source' || tool.pricing === 'Open Source') {
    return <Badge tone="emerald">Open Source</Badge>;
  }
  if (tool.pricing === 'Free') {
    return <Badge tone="icy">Free</Badge>;
  }
  if (tool.pricing === 'Freemium') {
    return <Badge tone="neutral">Freemium</Badge>;
  }
  return <Badge tone="amber">Paid</Badge>;
}

export function ToolCard({
  tool,
  isBookmarked,
  onToggleBookmark,
  viewMode = 'grid',
}: ToolCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(tool.official_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  if (viewMode === 'list') {
    return (
      <article className="porcelain-card rounded-2xl p-4 sm:px-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between min-w-0">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <ToolEmblem
            name={tool.name}
            slug={tool.slug}
            logoUrl={tool.logo_url}
            categoryIcon={tool.main_category_icon}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/tools/${tool.slug}`}
                onClick={() => recordToolAccess(tool)}
                className="font-display text-[15px] font-bold text-[#242033] hover:text-[#7C53D8] transition-colors truncate"
              >
                {tool.name}
              </Link>
              {getHighlightBadge(tool)}
              {tool.main_category_slug && (
                <Link
                  to={`/directory?category=${encodeURIComponent(tool.main_category_slug)}`}
                  className="rounded-lg border border-[#EDE6FF] bg-[#F5F2FC] px-2 py-0.5 text-[11px] font-medium text-[#6B45D1] hover:border-[#C7AEFF]"
                >
                  {tool.main_category_name}
                </Link>
              )}
            </div>
            <p className="text-xs text-[#777184] line-clamp-1">{tool.description}</p>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#777184]">
              <span>Pricing: {tool.pricing}</span>
              <span>Licence: {tool.licence}</span>
              <span>API: {tool.api_availability}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-2.5 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[#F1ECFA]">
          <PlatformGlyphRow
            environments={tool.execution_environments}
            operatingSystems={tool.operating_systems}
          />
          <button
            type="button"
            onClick={() => onToggleBookmark(tool.id)}
            aria-label={isBookmarked ? `Remove ${tool.name} bookmark` : `Bookmark ${tool.name}`}
            title={isBookmarked ? 'Remove bookmark' : 'Bookmark tool'}
            className={`rounded-xl border p-2 transition-colors ${
              isBookmarked
                ? 'border-[#C7AEFF] bg-[#EDE6FF] text-[#6B45D1]'
                : 'border-[#EDE6FF] bg-white text-[#777184] hover:bg-[#FAF9FF] hover:text-[#6B45D1]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
          <Link
            to={`/tools/${tool.slug}`}
            onClick={() => recordToolAccess(tool)}
            className="rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] px-3 py-1.5 text-xs font-medium text-[#242033] hover:border-[#C7AEFF] hover:text-[#6B45D1]"
          >
            Details
          </Link>
          <a
            href={tool.official_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => recordToolAccess(tool)}
            className="inline-flex items-center gap-1 rounded-xl bg-[#F5F2FC] border border-[#EDE6FF] px-3 py-1.5 text-xs font-semibold text-[#6B45D1] hover:bg-[#EDE6FF]"
          >
            Visit Website
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </article>
    );
  }

  return (
    <article className="porcelain-card group rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-w-0">
      <div>
        {/* Card Header: Emblem + Tool Name + Status Badge */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <ToolEmblem
              name={tool.name}
              slug={tool.slug}
              logoUrl={tool.logo_url}
              categoryIcon={tool.main_category_icon}
            />
            <div className="min-w-0">
              <Link
                to={`/tools/${tool.slug}`}
                onClick={() => recordToolAccess(tool)}
                className="block truncate font-display text-[15px] font-bold tracking-tight text-[#242033] group-hover:text-[#7C53D8] transition-colors"
                title={tool.name}
              >
                {tool.name}
              </Link>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-mono text-[#777184] truncate">
                <span className="truncate">{tool.pricing}</span>
                {tool.maintenance_status === 'Discontinued' && (
                  <ShieldAlert className="w-3 h-3 text-[#C93B66] shrink-0" />
                )}
              </div>
            </div>
          </div>

          <div className="shrink-0">{getHighlightBadge(tool)}</div>
        </div>

        {/* Short Description */}
        <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-[#777184] min-h-[2.65rem]">
          {tool.description}
        </p>

        {/* Category Chip + Platform Glyphs */}
        <div className="mt-3.5 flex items-center justify-between gap-2 min-w-0">
          {tool.main_category_slug ? (
            <Link
              to={`/directory?category=${encodeURIComponent(tool.main_category_slug)}`}
              className="truncate rounded-lg border border-[#EDE6FF] bg-[#F5F2FC] px-2.5 py-1 text-[11px] font-medium text-[#6B45D1] hover:border-[#C7AEFF] transition-colors min-w-0"
              title={tool.main_category_name}
            >
              {tool.main_category_name}
            </Link>
          ) : (
            <span className="truncate rounded-lg border border-[#EDE6FF] bg-[#F5F2FC] px-2.5 py-1 text-[11px] font-medium text-[#6B45D1] min-w-0">
              {tool.main_category_name}
            </span>
          )}

          <div className="flex items-center gap-1 shrink-0">
            <PlatformGlyphRow
              environments={tool.execution_environments}
              operatingSystems={tool.operating_systems}
            />
          </div>
        </div>
      </div>

      {/* Footer Divider + Bookmark / Inspect / Visit Website */}
      <div className="mt-4 pt-3 border-t border-[#F1ECFA] flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onToggleBookmark(tool.id)}
            aria-label={isBookmarked ? `Remove ${tool.name} bookmark` : `Bookmark ${tool.name}`}
            title={isBookmarked ? 'Remove bookmark' : 'Save bookmark'}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors ${
              isBookmarked
                ? 'border-[#C7AEFF] bg-[#EDE6FF] text-[#6B45D1]'
                : 'border-[#EDE6FF] bg-[#FAF9FF] text-[#777184] hover:bg-[#F1ECFA] hover:text-[#6B45D1]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title="Copy official link"
            aria-label={`Copy official URL for ${tool.name}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#EDE6FF] bg-[#FAF9FF] text-[#777184] hover:bg-[#F1ECFA] hover:text-[#6B45D1] transition-colors"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#17825E]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>

          {tool.github_url && tool.github_url !== tool.official_url && (
            <a
              href={tool.github_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => recordToolAccess(tool)}
              title="Open GitHub repository"
              aria-label={`GitHub repository for ${tool.name}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#EDE6FF] bg-[#FAF9FF] text-[#777184] hover:bg-[#F1ECFA] hover:text-[#6B45D1] transition-colors"
            >
              <GitBranch className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
          <Link
            to={`/tools/${tool.slug}`}
            onClick={() => recordToolAccess(tool)}
            className="text-[11px] font-medium text-[#777184] hover:text-[#242033] transition-colors"
          >
            Details
          </Link>
          <a
            href={tool.official_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => recordToolAccess(tool)}
            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#6B45D1] hover:text-[#242033] transition-colors"
          >
            <span>Visit Website</span>
            <ArrowUpRight className="w-3 h-3 shrink-0" />
          </a>
        </div>
      </div>
    </article>
  );
}
