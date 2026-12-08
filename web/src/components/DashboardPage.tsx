import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api } from '../services/api';
import type { CatalogReport, Category, Tool } from '../types';
import { getRecentTools, type RecentToolEntry } from '../utils/activity';
import { CategoryIcon } from './IconMapper';
import { ToolCard } from './ToolCard';
import { AuroraDirectoryWatermark } from './ui/AuroraDecorations';
import { Breadcrumbs, EmptyState, StatCard } from './ui/Primitives';
import { ToolEmblem } from './ui/ToolEmblem';

interface DashboardPageProps {
  categories: Category[];
  totalTools: number;
  bookmarkedIds: Set<string>;
  onToggleBookmark: (toolId: string) => void;
  report: CatalogReport | null;
}

export function DashboardPage({
  categories,
  totalTools,
  bookmarkedIds,
  onToggleBookmark,
  report,
}: DashboardPageProps) {
  const navigate = useNavigate();
  const [heroSearch, setHeroSearch] = useState('');
  const [popularTools, setPopularTools] = useState<Tool[]>([]);
  const [bookmarkedTools, setBookmarkedTools] = useState<Tool[]>([]);
  const [recentTools, setRecentTools] = useState<RecentToolEntry[]>(() => getRecentTools());
  const [loadingPopular, setLoadingPopular] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .queryTools({ tab: 'popular', sort: 'popular', limit: 8, page: 1 })
      .then((res) => {
        if (active) setPopularTools(res.items);
      })
      .finally(() => {
        if (active) setLoadingPopular(false);
      });

    api
      .queryTools({ tab: 'bookmarks', limit: 4, page: 1 })
      .then((res) => {
        if (active) setBookmarkedTools(res.items);
      })
      .catch(() => null);

    const onRecentUpdate = () => setRecentTools(getRecentTools());
    window.addEventListener('zyvera:recent-updated', onRecentUpdate);
    return () => {
      active = false;
      window.removeEventListener('zyvera:recent-updated', onRecentUpdate);
    };
  }, [bookmarkedIds]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = heroSearch.trim();
    navigate(trimmed ? `/directory?q=${encodeURIComponent(trimmed)}` : '/directory');
  };

  const highlightCats = categories.slice(0, 8);

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-4 sm:p-6 lg:p-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Dashboard' }]} />

      {/* Welcome Soft Aurora Panel */}
      <section className="aurora-header-banner relative overflow-hidden rounded-3xl border border-[#EDE6FF] p-6 sm:p-8 shadow-porcelain">
        <AuroraDirectoryWatermark className="hidden md:block absolute right-0 top-0 h-full w-80 opacity-65" />

        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E3D8FD] bg-[#F5F2FC] px-3 py-1 text-[11px] font-medium text-[#6B45D1]">
            <Sparkles className="w-3.5 h-3.5" />
            Soft Aurora Research Workspace
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#242033]">
            Zyvera Intelligence Dashboard
          </h1>
          <p className="text-sm text-[#777184] leading-relaxed">
            Jump directly into your bookmarked resources, resume recently inspected tools, or search
            across all <strong className="text-[#242033]">{totalTools}+</strong> audited OSINT
            tools across <strong className="text-[#242033]">{categories.length}</strong>{' '}
            disciplines.
          </p>

          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8B839E] absolute left-3.5 top-3" />
              <input
                type="text"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="Search tools, domains, APIs, open-source licences..."
                className="w-full rounded-xl border border-[#EDE6FF] bg-white pl-10 pr-4 py-2.5 text-sm text-[#242033] placeholder:text-[#9D96AD] focus:border-[#9670E8] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="aurora-primary-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shrink-0"
            >
              <span>Search Tools</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </section>

      {/* Live Resource Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Canonical Tools"
          value={report?.total_tools ?? totalTools}
          sublabel="Deduplicated SQLite records"
          Icon={Layers}
          tone="lavender"
        />
        <StatCard
          label="OSINT Categories"
          value={report?.total_categories ?? categories.length}
          sublabel="Full 44-domain coverage"
          Icon={ShieldCheck}
          tone="icy"
        />
        <StatCard
          label="Verified Live URLs"
          value={report?.verified_url_count ?? '—'}
          sublabel="HTTP 2xx confirmed endpoints"
          Icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Saved Bookmarks"
          value={bookmarkedIds.size}
          sublabel="Pinned to analyst workspace"
          Icon={Bookmark}
          tone="lavender"
        />
      </section>

      {/* Browse by Category Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#242033]">Browse by Category</h2>
          <Link to="/directory" className="text-xs font-semibold text-[#6B45D1] hover:underline">
            View all {categories.length} categories &rarr;
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {highlightCats.map((cat) => (
            <Link
              key={cat.id}
              to={`/directory?category=${encodeURIComponent(cat.slug)}`}
              className="porcelain-card rounded-2xl p-4 flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5F2FC] border border-[#EDE6FF] text-[#7C53D8]">
                  <CategoryIcon name={cat.icon} className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[#242033] group-hover:text-[#7C53D8]">
                    {cat.name}
                  </div>
                  <div className="font-mono text-[11px] text-[#777184]">
                    {cat.total_tool_count ?? 0} tools
                  </div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#B4ABC9] group-hover:text-[#7C53D8] shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* Recently Accessed & Bookmarks Split */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Recently Accessed Tools */}
        <div className="porcelain-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#7C53D8]" />
              <h2 className="font-display text-base font-bold text-[#242033]">
                Recently Accessed Tools
              </h2>
            </div>
            <Link to="/recent" className="text-xs font-semibold text-[#6B45D1] hover:underline">
              View All
            </Link>
          </div>

          {recentTools.length === 0 ? (
            <EmptyState
              title="No recent activity yet"
              description="Inspect any tool profile or launch an external tool link from the directory to populate your quick history."
              actionLabel="Browse Tools Directory"
              onAction={() => navigate('/directory')}
            />
          ) : (
            <div className="space-y-2.5">
              {recentTools.slice(0, 4).map((item) => (
                <div
                  key={item.slug}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#F1ECFA] bg-[#FAF9FF] px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ToolEmblem
                      name={item.name}
                      slug={item.slug}
                      logoUrl={item.logo_url}
                      categoryIcon={item.main_category_icon}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <Link
                        to={`/tools/${item.slug}`}
                        className="block truncate text-xs font-semibold text-[#242033] hover:text-[#7C53D8]"
                      >
                        {item.name}
                      </Link>
                      <div className="truncate text-[11px] text-[#777184]">
                        {item.main_category_name}
                      </div>
                    </div>
                  </div>
                  <a
                    href={item.official_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B45D1] hover:underline shrink-0"
                  >
                    Launch <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Saved Bookmarks */}
        <div className="porcelain-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-[#7C53D8]" />
              <h2 className="font-display text-base font-bold text-[#242033]">
                Pinned Bookmarks ({bookmarkedIds.size})
              </h2>
            </div>
            <Link to="/bookmarks" className="text-xs font-semibold text-[#6B45D1] hover:underline">
              Open Bookmarks
            </Link>
          </div>

          {bookmarkedTools.length === 0 ? (
            <EmptyState
              title="No tools bookmarked yet"
              description="Click the bookmark icon on any card in the directory to build your personal OSINT investigation toolkit."
              actionLabel="Explore Directory"
              onAction={() => navigate('/directory')}
            />
          ) : (
            <div className="space-y-2.5">
              {bookmarkedTools.map((tool) => (
                <div
                  key={tool.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#F1ECFA] bg-[#FAF9FF] px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ToolEmblem
                      name={tool.name}
                      slug={tool.slug}
                      logoUrl={tool.logo_url}
                      categoryIcon={tool.main_category_icon}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <Link
                        to={`/tools/${tool.slug}`}
                        className="block truncate text-xs font-semibold text-[#242033] hover:text-[#7C53D8]"
                      >
                        {tool.name}
                      </Link>
                      <div className="truncate text-[11px] text-[#777184]">
                        {tool.main_category_name} • {tool.pricing}
                      </div>
                    </div>
                  </div>
                  <a
                    href={tool.official_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B45D1] hover:underline shrink-0"
                  >
                    Visit <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Popular Cybersecurity & OSINT Resources */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#9670E8]" />
            <h2 className="font-display text-lg font-bold text-[#242033]">
              Popular OSINT Resources
            </h2>
          </div>
          <Link to="/directory" className="text-xs font-semibold text-[#6B45D1] hover:underline">
            Browse All Tools &rarr;
          </Link>
        </div>

        {loadingPopular ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-52 animate-pulse rounded-2xl border border-[#EDE6FF] bg-white"
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {popularTools.map((tool) => (
              <ToolCard
                key={tool.id}
                tool={tool}
                isBookmarked={bookmarkedIds.has(tool.id)}
                onToggleBookmark={onToggleBookmark}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
