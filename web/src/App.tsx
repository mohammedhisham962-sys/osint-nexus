import { useCallback, useEffect, useState } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { api } from './services/api';
import type { CatalogReport, Category, FilterFacets, Tool } from './types';
import { getRecentTools } from './utils/activity';
import { Sidebar, type ActiveNavKey } from './components/Sidebar';
import { LandingPage } from './components/LandingPage';
import { DirectoryPage, type DiscoveryTab, type SortOption } from './components/DirectoryPage';
import { DashboardPage } from './components/DashboardPage';
import { BookmarksPage } from './components/BookmarksPage';
import { RecentActivityPage } from './components/RecentActivityPage';
import { ToolDetailPage } from './components/ToolDetailPage';
import { ReportPage } from './components/ReportPage';
import { ArchitecturePage } from './components/ArchitecturePage';
import { AdminPage } from './components/AdminPage';
import { TopBar } from './components/ui/TopBar';
import { SuggestToolModal } from './components/ui/SuggestToolModal';

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [facets, setFacets] = useState<FilterFacets>({
    operating_systems: [],
    execution_environments: [],
    pricing: [],
    licences: [],
    statuses: [],
    api_availabilities: [],
  });
  const [report, setReport] = useState<CatalogReport | null>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [recentCount, setRecentCount] = useState<number>(() => getRecentTools().length);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState<string>(
    searchParams.get('category') || 'all'
  );
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('all');
  const [osFilter, setOsFilter] = useState<string>('all');
  const [pricingFilter, setPricingFilter] = useState<string>('all');
  const [licenceFilter, setLicenceFilter] = useState<string>('all');
  const [execFilter, setExecFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [apiFilter, setApiFilter] = useState<string>('all');
  const [tab, setTab] = useState<DiscoveryTab>('all');
  const [sort, setSort] = useState<SortOption>('popular');
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(24);

  const [tools, setTools] = useState<Tool[]>([]);
  const [totalToolsCount, setTotalToolsCount] = useState<number>(0);
  const [totalFiltered, setTotalFiltered] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);

  const loadMetadata = useCallback(async () => {
    try {
      const [catRes, facetRes, bmRes, healthTools, repRes] = await Promise.all([
        api.getCategories(),
        api.getFacets(),
        api.getBookmarks(),
        api.queryTools({ limit: 1 }),
        api.getReport(),
      ]);
      setCategories(catRes.categories);
      setFacets(facetRes);
      setBookmarkedIds(new Set(bmRes.toolIds));
      setTotalToolsCount(healthTools.total);
      setReport(repRes);
    } catch {
      // handled gracefully
    }
  }, []);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    const syncRecent = () => setRecentCount(getRecentTools().length);
    window.addEventListener('zyvera:recent-updated', syncRecent);
    return () => window.removeEventListener('zyvera:recent-updated', syncRecent);
  }, []);

  useEffect(() => {
    if (location.pathname !== '/directory') return;
    const paramCat = searchParams.get('category') || 'all';
    const paramQ = searchParams.get('q');
    if (paramCat !== selectedCategory) {
      setSelectedCategory(paramCat);
      setSelectedSubcategory('all');
      setPage(1);
    }
    if (paramQ !== null && paramQ !== q) {
      setQ(paramQ);
      setPage(1);
    }
  }, [location.pathname, searchParams]);

  const isLandingRoute =
    location.pathname === '/' && !searchParams.get('category') && !searchParams.get('q');

  useEffect(() => {
    if (isLandingRoute) {
      setQ('');
      setSelectedCategory('all');
      setSelectedSubcategory('all');
      setOsFilter('all');
      setPricingFilter('all');
      setLicenceFilter('all');
      setExecFilter('all');
      setStatusFilter('all');
      setApiFilter('all');
      setTab('all');
      setSort('popular');
      setPage(1);
    }
  }, [isLandingRoute]);

  const fetchTools = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.queryTools({
        q,
        category: selectedCategory,
        subcategory: selectedSubcategory,
        os: osFilter,
        pricing: pricingFilter,
        licence: licenceFilter,
        execution: execFilter,
        status: statusFilter,
        api: apiFilter,
        tab,
        sort,
        page,
        limit,
      });
      setTools(res.items);
      setTotalFiltered(res.total);
      setTotalPages(res.totalPages);
    } finally {
      setLoading(false);
    }
  }, [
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
    page,
    limit,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTools();
    }, 80);
    return () => clearTimeout(timer);
  }, [fetchTools]);

  const handleToggleBookmark = async (toolId: string) => {
    try {
      const res = await api.toggleBookmark(toolId);
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (res.bookmarked) next.add(toolId);
        else next.delete(toolId);
        return next;
      });
      if (tab === 'bookmarks') {
        fetchTools();
      }
    } catch {
      // ignore
    }
  };

  const handleSelectCategory = (slug: string, subcategory?: string) => {
    setQ('');
    setSelectedCategory(slug);
    setSelectedSubcategory(subcategory || 'all');
    setPage(1);
    if (location.pathname !== '/directory') {
      navigate(slug === 'all' ? '/directory' : `/directory?category=${encodeURIComponent(slug)}`);
    } else if (slug === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ category: slug });
    }
  };

  const resetAllFilters = () => {
    setQ('');
    setSelectedCategory('all');
    setSelectedSubcategory('all');
    setOsFilter('all');
    setPricingFilter('all');
    setLicenceFilter('all');
    setExecFilter('all');
    setStatusFilter('all');
    setApiFilter('all');
    setTab('all');
    setSort('popular');
    setPage(1);
    setSearchParams({});
  };

  const handleGlobalQueryChange = (val: string) => {
    setQ(val);
    setPage(1);
    if (location.pathname !== '/directory' && val.trim()) {
      navigate(`/directory?q=${encodeURIComponent(val)}`);
    } else if (location.pathname === '/directory' && !val && searchParams.has('q')) {
      const next = new URLSearchParams(searchParams);
      next.delete('q');
      setSearchParams(next);
    }
  };

  const activeNav: ActiveNavKey = isLandingRoute
    ? 'home'
    : location.pathname.startsWith('/dashboard')
      ? 'dashboard'
      : location.pathname.startsWith('/recent')
        ? 'recent'
        : location.pathname.startsWith('/bookmarks')
          ? 'bookmarks'
          : location.pathname.startsWith('/report')
            ? 'report'
            : location.pathname.startsWith('/admin') || location.pathname.startsWith('/settings')
              ? 'admin'
              : location.pathname.startsWith('/architecture')
                ? 'architecture'
                : 'directory';

  const handleSelectNav = (nav: ActiveNavKey) => {
    if (nav === 'home') navigate('/');
    if (nav === 'dashboard') navigate('/dashboard');
    if (nav === 'recent') navigate('/recent');
    if (nav === 'bookmarks') navigate('/bookmarks');
    if (nav === 'directory') navigate('/directory');
    if (nav === 'report') navigate('/report');
    if (nav === 'architecture') navigate('/architecture');
    if (nav === 'admin') navigate('/admin');
  };

  if (isLandingRoute) {
    return (
      <LandingPage
        categories={categories}
        totalTools={totalToolsCount}
        onSelectCategory={(slug) => {
          setQ('');
          setSelectedCategory(slug);
          setSelectedSubcategory('all');
          setPage(1);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden flex bg-[#FAF9FF] text-[#242033]">
      <Sidebar
        categories={categories}
        selectedCategory={selectedCategory}
        selectedSubcategory={selectedSubcategory}
        onSelectCategory={handleSelectCategory}
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        totalTools={totalToolsCount}
        bookmarkCount={bookmarkedIds.size}
        recentCount={recentCount}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          q={q}
          onQueryChange={handleGlobalQueryChange}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          sidebarCollapsed={sidebarCollapsed}
          onExpandSidebar={() => setSidebarCollapsed(false)}
          bookmarkCount={bookmarkedIds.size}
          report={report}
        />

        <main className="flex-1 min-w-0">
          <Routes>
            <Route path="/" element={<Navigate to={`/directory${location.search}`} replace />} />
            <Route
              path="/dashboard"
              element={
                <DashboardPage
                  categories={categories}
                  totalTools={totalToolsCount}
                  bookmarkedIds={bookmarkedIds}
                  onToggleBookmark={handleToggleBookmark}
                  report={report}
                />
              }
            />
            <Route
              path="/bookmarks"
              element={
                <BookmarksPage
                  bookmarkedIds={bookmarkedIds}
                  onToggleBookmark={handleToggleBookmark}
                />
              }
            />
            <Route path="/recent" element={<RecentActivityPage />} />
            <Route
              path="/directory"
              element={
                <DirectoryPage
                  categories={categories}
                  facets={facets}
                  tools={tools}
                  loading={loading}
                  totalToolsCount={totalToolsCount}
                  totalFiltered={totalFiltered}
                  page={page}
                  limit={limit}
                  totalPages={totalPages}
                  q={q}
                  selectedCategory={selectedCategory}
                  selectedSubcategory={selectedSubcategory}
                  osFilter={osFilter}
                  pricingFilter={pricingFilter}
                  licenceFilter={licenceFilter}
                  execFilter={execFilter}
                  statusFilter={statusFilter}
                  apiFilter={apiFilter}
                  tab={tab}
                  sort={sort}
                  bookmarkedIds={bookmarkedIds}
                  onQueryChange={(val) => {
                    handleGlobalQueryChange(val);
                  }}
                  onSelectCategory={handleSelectCategory}
                  onOsFilterChange={(val) => {
                    setOsFilter(val);
                    setPage(1);
                  }}
                  onPricingFilterChange={(val) => {
                    setPricingFilter(val);
                    setPage(1);
                  }}
                  onLicenceFilterChange={(val) => {
                    setLicenceFilter(val);
                    setPage(1);
                  }}
                  onExecFilterChange={(val) => {
                    setExecFilter(val);
                    setPage(1);
                  }}
                  onStatusFilterChange={(val) => {
                    setStatusFilter(val);
                    setPage(1);
                  }}
                  onApiFilterChange={(val) => {
                    setApiFilter(val);
                    setPage(1);
                  }}
                  onTabChange={(nextTab) => {
                    setTab(nextTab);
                    setPage(1);
                    if (nextTab === 'popular') setSort('popular');
                    if (nextTab === 'recent') setSort('recent_added');
                    if (nextTab === 'verified') setSort('recent_verified');
                    if (nextTab === 'all') setSort('popular');
                  }}
                  onSortChange={(nextSort) => {
                    setSort(nextSort);
                    setPage(1);
                  }}
                  onPageChange={(nextPage) => setPage(nextPage)}
                  onLimitChange={(nextLimit) => {
                    setLimit(nextLimit);
                    setPage(1);
                  }}
                  onResetFilters={resetAllFilters}
                  onToggleBookmark={handleToggleBookmark}
                  onOpenSuggestModal={() => setSuggestOpen(true)}
                />
              }
            />
            <Route
              path="/tools/:slug"
              element={
                <ToolDetailPage
                  bookmarkedIds={bookmarkedIds}
                  onToggleBookmark={handleToggleBookmark}
                />
              }
            />
            <Route path="/report" element={<ReportPage />} />
            <Route path="/architecture" element={<ArchitecturePage />} />
            <Route
              path="/admin"
              element={
                <AdminPage
                  categories={categories}
                  onCatalogChanged={() => {
                    loadMetadata();
                    fetchTools();
                  }}
                />
              }
            />
            <Route
              path="/settings"
              element={
                <AdminPage
                  categories={categories}
                  onCatalogChanged={() => {
                    loadMetadata();
                    fetchTools();
                  }}
                />
              }
            />
          </Routes>
        </main>
      </div>

      <SuggestToolModal
        open={suggestOpen}
        onClose={() => setSuggestOpen(false)}
        categories={categories}
        onToolCreated={() => {
          loadMetadata();
          fetchTools();
        }}
      />
    </div>
  );
}
