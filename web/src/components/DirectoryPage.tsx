import { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { Category, FilterFacets, Tool } from '../types';
import { CategoryIcon } from './IconMapper';
import { ToolCard } from './ToolCard';
import { AuroraDirectoryWatermark } from './ui/AuroraDecorations';
import { Breadcrumbs, EmptyState } from './ui/Primitives';

export type DiscoveryTab = 'all' | 'popular' | 'recent' | 'verified' | 'bookmarks';
export type SortOption = 'alpha_asc' | 'alpha_desc' | 'popular' | 'recent_added' | 'recent_verified';

interface DirectoryPageProps {
  categories: Category[];
  facets: FilterFacets;
  tools: Tool[];
  loading: boolean;
  totalToolsCount: number;
  totalFiltered: number;
  page: number;
  limit: number;
  totalPages: number;
  q: string;
  selectedCategory: string;
  selectedSubcategory: string;
  osFilter: string;
  pricingFilter: string;
  licenceFilter: string;
  execFilter: string;
  statusFilter: string;
  apiFilter: string;
  tab: DiscoveryTab;
  sort: SortOption;
  bookmarkedIds: Set<string>;
  onQueryChange: (val: string) => void;
  onSelectCategory: (slug: string, sub?: string) => void;
  onOsFilterChange: (val: string) => void;
  onPricingFilterChange: (val: string) => void;
  onLicenceFilterChange: (val: string) => void;
  onExecFilterChange: (val: string) => void;
  onStatusFilterChange: (val: string) => void;
  onApiFilterChange: (val: string) => void;
  onTabChange: (val: DiscoveryTab) => void;
  onSortChange: (val: SortOption) => void;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
  onResetFilters: () => void;
  onToggleBookmark: (toolId: string) => void;
  onOpenSuggestModal: () => void;
}

function buildPageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  if (current > 3) pages.push('ellipsis');

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < total - 2) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function DirectoryPage({
  categories,
  facets,
  tools,
  loading,
  totalToolsCount,
  totalFiltered,
  page,
  limit,
  totalPages,
  q,
  selectedCategory,
  selectedSubcategory,
  osFilter,
  pricingFilter,
  licenceFilter,
  execFilter,
  statusFilter,
  apiFilter,
  tab,
  sort,
  bookmarkedIds,
  onQueryChange,
  onSelectCategory,
  onOsFilterChange,
  onPricingFilterChange,
  onLicenceFilterChange,
  onExecFilterChange,
  onStatusFilterChange,
  onApiFilterChange,
  onTabChange,
  onSortChange,
  onPageChange,
  onLimitChange,
  onResetFilters,
  onToggleBookmark,
  onOpenSuggestModal,
}: DirectoryPageProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const chipStripRef = useRef<HTMLDivElement>(null);

  const currentCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const hasActiveFilters =
    Boolean(q) ||
    selectedCategory !== 'all' ||
    selectedSubcategory !== 'all' ||
    osFilter !== 'all' ||
    pricingFilter !== 'all' ||
    licenceFilter !== 'all' ||
    execFilter !== 'all' ||
    statusFilter !== 'all' ||
    apiFilter !== 'all' ||
    tab !== 'all';

  const scrollChips = (dir: 'left' | 'right') => {
    chipStripRef.current?.scrollBy({ left: dir === 'right' ? 320 : -320, behavior: 'smooth' });
  };

  const rangeStart = totalFiltered === 0 ? 0 : (page - 1) * limit + 1;
  const rangeEnd = Math.min(totalFiltered, (page - 1) * limit + tools.length);
  const pageNumbers = buildPageNumbers(page, totalPages);

  const toolbarSelectCls =
    'rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] px-3 py-2 text-xs font-medium text-[#242033] focus:border-[#C7AEFF] focus:bg-white focus:outline-none transition-colors';

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6 lg:p-8">
      {/* Breadcrumb */}
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Tools Directory', to: selectedCategory !== 'all' ? '/directory' : undefined },
          ...(currentCategoryObj ? [{ label: currentCategoryObj.name }] : []),
        ]}
      />

      {/* Image-2 Inspired Hero Header Strip with Soft Frosted Watermark */}
      <section className="aurora-header-banner relative overflow-hidden rounded-3xl border border-[#EDE6FF] px-5 py-6 sm:px-8 sm:py-7 shadow-porcelain">
        <AuroraDirectoryWatermark className="hidden md:block absolute right-14 -top-2 h-44 w-auto opacity-80" />

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl sm:text-[34px] font-bold tracking-tight text-[#242033]">
                {currentCategoryObj ? currentCategoryObj.name : 'All Tools'}
              </h1>
              <span className="rounded-full border border-[#E3D8FD] bg-[#EDE6FF] px-3 py-0.5 font-mono text-xs font-semibold text-[#6B45D1]">
                {currentCategoryObj ? currentCategoryObj.total_tool_count : `${totalToolsCount}+`}
              </span>
            </div>
            <p className="text-sm text-[#777184] leading-relaxed">
              {currentCategoryObj
                ? currentCategoryObj.description
                : 'Explore our comprehensive collection of verified cybersecurity and OSINT tools to enhance your research and investigations.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenSuggestModal}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E3D8FD] bg-white/95 px-4 py-2.5 text-xs font-semibold text-[#6B45D1] shadow-porcelain hover:border-[#9670E8] hover:bg-[#FAF9FF] transition-all shrink-0"
          >
            <Plus className="w-4 h-4 rounded-full bg-[#EDE6FF] p-0.5 text-[#6B45D1]" />
            <span>Suggest a Tool</span>
          </button>
        </div>
      </section>

      {/* Main Filter & Toolbar Card (Image 2 Single-Row Toolbar + Expandable Advanced Facets) */}
      <section className="rounded-2xl border border-[#EDE6FF] bg-white p-3.5 shadow-porcelain space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search input */}
          <div className="relative flex-1 min-w-[210px]">
            <Search className="w-4 h-4 text-[#8B839E] absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                onQueryChange(e.target.value);
              }}
              placeholder="Search tools..."
              aria-label="Filter tools in directory"
              className="w-full rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] pl-9 pr-8 py-2 text-xs text-[#242033] placeholder:text-[#9D96AD] focus:border-[#C7AEFF] focus:bg-white focus:outline-none"
            />
            {q && (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                aria-label="Clear filter query"
                className="absolute right-2.5 top-2 text-[#8B839E] hover:text-[#242033]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* All Categories Select */}
          <select
            aria-label="All Categories"
            value={selectedCategory}
            onChange={(e) => onSelectCategory(e.target.value)}
            className={`${toolbarSelectCls} max-w-[210px]`}
          >
            <option value="all">All Categories ({categories.length})</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name} ({c.total_tool_count ?? 0})
              </option>
            ))}
          </select>

          {/* All Platforms Select */}
          <select
            aria-label="All Platforms"
            value={osFilter}
            onChange={(e) => {
              onOsFilterChange(e.target.value);
            }}
            className={toolbarSelectCls}
          >
            <option value="all">All Platforms</option>
            {facets.operating_systems.map((os) => (
              <option key={os} value={os}>
                {os}
              </option>
            ))}
          </select>

          {/* All Types / Pricing Select */}
          <select
            aria-label="All Types"
            value={pricingFilter}
            onChange={(e) => {
              onPricingFilterChange(e.target.value);
            }}
            className={toolbarSelectCls}
          >
            <option value="all">All Types</option>
            {facets.pricing.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {/* Sort Dropdown */}
          <select
            aria-label="Sort by"
            value={sort}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            className={toolbarSelectCls}
          >
            <option value="popular">Sort by: Popular</option>
            <option value="alpha_asc">Sort by: Name (A → Z)</option>
            <option value="alpha_desc">Sort by: Name (Z → A)</option>
            <option value="recent_added">Sort by: Recently Added</option>
            <option value="recent_verified">Sort by: Verified</option>
          </select>

          {/* More Facets Toggle */}
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
              showAdvanced
                ? 'border-[#C7AEFF] bg-[#EDE6FF] text-[#5B3BB8]'
                : 'border-[#EDE6FF] bg-[#FAF9FF] text-[#554F63] hover:border-[#C7AEFF]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>

          {/* Grid / List View Switcher */}
          <div className="inline-flex items-center rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              title="Grid view"
              className={`rounded-lg p-1.5 transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#EDE6FF] text-[#5B3BB8]'
                  : 'text-[#777184] hover:text-[#242033]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              title="List view"
              className={`rounded-lg p-1.5 transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#EDE6FF] text-[#5B3BB8]'
                  : 'text-[#777184] hover:text-[#242033]'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Expanded Facets Bar (Preserves Execution, Licence, Status, API, and Discovery Tabs) */}
        {showAdvanced && (
          <div className="border-t border-[#F1ECFA] pt-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All Resources' },
                    { id: 'popular', label: 'Popular' },
                    { id: 'recent', label: 'Recently Added' },
                    { id: 'verified', label: 'Verified Date' },
                    { id: 'bookmarks', label: `Bookmarks (${bookmarkedIds.size})` },
                  ] as const
                ).map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onTabChange(item.id)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#C7AEFF] bg-[#EDE6FF] text-[#5B3BB8] font-semibold'
                          : 'border-[#EDE6FF] bg-[#FAF9FF] text-[#777184] hover:text-[#242033]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#EDE6FF] bg-white px-3 py-1.5 text-xs font-medium text-[#777184] hover:text-[#6B45D1]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset All Filters
                </button>
              )}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-[10px] font-mono uppercase text-[#777184] mb-1">
                  Execution Mode
                </label>
                <select
                  aria-label="Filter by execution type"
                  value={execFilter}
                  onChange={(e) => onExecFilterChange(e.target.value)}
                  className={`w-full ${toolbarSelectCls}`}
                >
                  <option value="all">All Execution Modes</option>
                  {facets.execution_environments.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[#777184] mb-1">
                  Open-Source Licence
                </label>
                <select
                  aria-label="Filter by licence"
                  value={licenceFilter}
                  onChange={(e) => onLicenceFilterChange(e.target.value)}
                  className={`w-full ${toolbarSelectCls}`}
                >
                  <option value="all">All Licences</option>
                  {facets.licences.map((lic) => (
                    <option key={lic} value={lic}>
                      {lic}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[#777184] mb-1">
                  Maintenance Status
                </label>
                <select
                  aria-label="Filter by tool status"
                  value={statusFilter}
                  onChange={(e) => onStatusFilterChange(e.target.value)}
                  className={`w-full ${toolbarSelectCls}`}
                >
                  <option value="all">All Statuses</option>
                  {facets.statuses.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[#777184] mb-1">
                  API Availability
                </label>
                <select
                  aria-label="Filter by API availability"
                  value={apiFilter}
                  onChange={(e) => onApiFilterChange(e.target.value)}
                  className={`w-full ${toolbarSelectCls}`}
                >
                  <option value="all">All API Modes</option>
                  {facets.api_availabilities.map((ap) => (
                    <option key={ap} value={ap}>
                      {ap}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Horizontal Category Quick-Navigation Strip (Image 2 Strip) */}
      <div className="relative flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => scrollChips('left')}
          aria-label="Scroll categories left"
          className="hidden sm:inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#EDE6FF] bg-white text-[#554F63] shadow-porcelain hover:border-[#C7AEFF] hover:text-[#6B45D1]"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={chipStripRef}
          className="flex-1 min-w-0 flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1"
        >
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className={`shrink-0 flex items-center gap-2.5 rounded-2xl border px-3.5 py-2 text-left transition-all ${
              selectedCategory === 'all'
                ? 'border-[#C7AEFF] bg-[#EDE6FF] text-[#5B3BB8] shadow-porcelain'
                : 'border-[#EDE6FF] bg-white text-[#242033] hover:border-[#C7AEFF] hover:bg-[#FAF9FF]'
            }`}
          >
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-xl ${
                selectedCategory === 'all' ? 'bg-[#9670E8] text-white' : 'bg-[#F5F2FC] text-[#7C53D8]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="text-xs font-semibold leading-tight">All Categories</div>
              <div className="font-mono text-[10px] text-[#777184]">{totalToolsCount}+</div>
            </div>
          </button>

          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                className={`shrink-0 flex items-center gap-2.5 rounded-2xl border px-3.5 py-2 text-left transition-all ${
                  active
                    ? 'border-[#C7AEFF] bg-[#EDE6FF] text-[#5B3BB8] shadow-porcelain'
                    : 'border-[#EDE6FF] bg-white text-[#242033] hover:border-[#C7AEFF] hover:bg-[#FAF9FF]'
                }`}
              >
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-xl ${
                    active ? 'bg-[#9670E8] text-white' : 'bg-[#F5F2FC] text-[#7C53D8]'
                  }`}
                >
                  <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-xs font-semibold leading-tight whitespace-nowrap">
                    {cat.name}
                  </div>
                  <div className="font-mono text-[10px] text-[#777184]">
                    {cat.total_tool_count ?? 0}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollChips('right')}
          aria-label="Scroll categories right"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#EDE6FF] bg-white text-[#554F63] shadow-porcelain hover:border-[#C7AEFF] hover:text-[#6B45D1]"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Active Filter Chips Row */}
      {(selectedCategory !== 'all' || selectedSubcategory !== 'all' || q || osFilter !== 'all' || pricingFilter !== 'all') && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#777184]">Active filters:</span>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className="inline-flex items-center gap-1 rounded-full border border-[#C7AEFF] bg-[#EDE6FF] px-3 py-1 text-[11px] font-medium text-[#5B3BB8]"
            >
              {currentCategoryObj?.name || selectedCategory} <X className="w-3 h-3" />
            </button>
          )}
          {selectedSubcategory !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectCategory(selectedCategory, 'all')}
              className="inline-flex items-center gap-1 rounded-full border border-[#C7AEFF] bg-[#F5F2FC] px-3 py-1 text-[11px] font-medium text-[#6B45D1]"
            >
              {selectedSubcategory} <X className="w-3 h-3" />
            </button>
          )}
          {q && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              className="inline-flex items-center gap-1 rounded-full border border-[#EDE6FF] bg-white px-3 py-1 text-[11px] text-[#242033]"
            >
              Search: &ldquo;{q}&rdquo; <X className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={onResetFilters}
            className="text-[11px] font-medium text-[#6B45D1] hover:underline ml-1"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Multi-Column Card Grid or List */}
      {loading ? (
        <div
          className={
            viewMode === 'grid'
              ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
              : 'space-y-3'
          }
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className={`${viewMode === 'grid' ? 'h-52' : 'h-24'} animate-pulse rounded-2xl border border-[#EDE6FF] bg-white`}
            />
          ))}
        </div>
      ) : tools.length === 0 ? (
        <EmptyState
          title={
            tab === 'bookmarks'
              ? 'No bookmarked OSINT tools yet'
              : 'No matching OSINT tools found'
          }
          description={
            tab === 'bookmarks'
              ? 'Click the bookmark icon on any OSINT tool card to pin it to your workspace.'
              : 'Try broadening your search terms or clearing active category/platform filters.'
          }
          actionLabel="Reset Directory Filters"
          onAction={onResetFilters}
        />
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {tools.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              isBookmarked={bookmarkedIds.has(tool.id)}
              onToggleBookmark={onToggleBookmark}
              viewMode="grid"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {tools.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              isBookmarked={bookmarkedIds.has(tool.id)}
              onToggleBookmark={onToggleBookmark}
              viewMode="list"
            />
          ))}
        </div>
      )}

      {/* Bottom Pagination & Per-Page Bar (Image 2 Footer) */}
      <footer className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-[#EDE6FF] pt-4 text-xs text-[#777184]">
        <div className="font-mono">
          Showing <strong className="text-[#242033]">{rangeStart}</strong> to{' '}
          <strong className="text-[#242033]">{rangeEnd}</strong> of{' '}
          <strong className="text-[#242033]">{totalFiltered}</strong> results
        </div>

        {totalPages > 1 && (
          <nav aria-label="Directory pagination" className="flex items-center gap-1.5 font-mono">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(Math.max(1, page - 1))}
              aria-label="Previous page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#EDE6FF] bg-white text-[#554F63] hover:border-[#C7AEFF] disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {pageNumbers.map((num, idx) =>
              num === 'ellipsis' ? (
                <span key={`e-${idx}`} className="px-1.5 text-[#777184]">
                  …
                </span>
              ) : (
                <button
                  key={num}
                  type="button"
                  onClick={() => onPageChange(num)}
                  className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-xl px-2 text-xs font-medium transition-colors ${
                    page === num
                      ? 'bg-[#EDE6FF] border border-[#C7AEFF] text-[#5B3BB8] font-semibold'
                      : 'border border-transparent hover:bg-white hover:border-[#EDE6FF] text-[#554F63]'
                  }`}
                >
                  {num}
                </button>
              )
            )}

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              aria-label="Next page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#EDE6FF] bg-white text-[#554F63] hover:border-[#C7AEFF] disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </nav>
        )}

        <div className="flex items-center gap-2">
          <span>Show</span>
          <select
            aria-label="Results per page"
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="rounded-xl border border-[#EDE6FF] bg-white px-2.5 py-1.5 font-mono text-xs text-[#242033] focus:border-[#C7AEFF] focus:outline-none"
          >
            <option value={12}>12</option>
            <option value={24}>24</option>
            <option value={36}>36</option>
            <option value={48}>48</option>
          </select>
          <span>per page</span>
        </div>
      </footer>
    </div>
  );
}
