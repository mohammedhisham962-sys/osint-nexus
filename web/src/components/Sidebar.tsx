import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Database,
  Home,
  LayoutDashboard,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { Category } from '../types';
import { CategoryIcon } from './IconMapper';
import { ZyveraLogo } from './ui/AuroraDecorations';

export type ActiveNavKey =
  | 'home'
  | 'dashboard'
  | 'recent'
  | 'bookmarks'
  | 'directory'
  | 'report'
  | 'architecture'
  | 'admin';

interface SidebarProps {
  categories: Category[];
  selectedCategory: string;
  selectedSubcategory: string;
  onSelectCategory: (categorySlug: string, subcategory?: string) => void;
  activeNav: ActiveNavKey;
  onSelectNav: (nav: ActiveNavKey) => void;
  totalTools: number;
  bookmarkCount: number;
  recentCount: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({
  categories,
  selectedCategory,
  selectedSubcategory,
  onSelectCategory,
  activeNav,
  onSelectNav,
  totalTools,
  bookmarkCount,
  recentCount,
  isOpenMobile,
  onCloseMobile,
  collapsed,
  onToggleCollapse,
}: SidebarProps) {
  const [catFilter, setCatFilter] = useState('');
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [closedGroups, setClosedGroups] = useState<Record<string, boolean>>({});

  const groups = useMemo(
    () => Array.from(new Set(categories.map((c) => c.group_name))),
    [categories]
  );

  const filteredCategories = useMemo(() => {
    const q = catFilter.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.group_name.toLowerCase().includes(q) ||
        c.subcategories.some((s) => s.toLowerCase().includes(q))
    );
  }, [categories, catFilter]);

  const toggleGroup = (g: string) => {
    setClosedGroups((prev) => ({ ...prev, [g]: !prev[g] }));
  };

  const navButtonCls = (active: boolean) =>
    `w-full flex items-center ${collapsed ? 'justify-center px-2' : 'justify-between px-3'} rounded-xl py-2 text-[13px] font-medium transition-all duration-150 ${
      active
        ? 'bg-[#EDE6FF] text-[#5B3BB8] font-semibold shadow-[inset_0_0_0_1px_rgba(199,174,255,0.6)]'
        : 'text-[#554F63] hover:bg-[#F5F2FC] hover:text-[#242033]'
    }`;

  const renderSidebarBody = (isMobileDrawer: boolean) => {
    const isCollapsed = collapsed && !isMobileDrawer;

    return (
      <div className="flex h-full flex-col bg-white border-r border-[#EDE6FF] text-[#242033]">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-4 border-b border-[#F1ECFA]">
          <Link
            to="/"
            onClick={onCloseMobile}
            className={`flex items-center gap-2.5 min-w-0 ${isCollapsed ? 'mx-auto' : ''}`}
            title="Zyvera OSINT Nexus"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white border border-[#EDE6FF] p-1.5 shadow-sm">
              <ZyveraLogo className="w-full h-full" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="font-display text-[15px] font-bold tracking-tight text-[#242033] leading-none">
                  Zyvera
                </div>
                <div className="mt-0.5 text-[10px] font-mono uppercase tracking-wider text-[#9670E8]">
                  OSINT Nexus
                </div>
              </div>
            )}
          </Link>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-[#777184] hover:bg-[#F5F2FC] hover:text-[#242033]"
              aria-label="Close navigation drawer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            !isCollapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="rounded-lg p-1.5 text-[#777184] hover:bg-[#F5F2FC] hover:text-[#242033] transition-colors"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {isCollapsed && !isMobileDrawer && (
          <div className="px-2 pt-2 flex justify-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="rounded-lg p-2 text-[#777184] hover:bg-[#F5F2FC] hover:text-[#9670E8] transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Primary Navigation */}
        <div className="px-3 pt-3 pb-2 space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectNav('home');
              onCloseMobile();
            }}
            title="Overview Landing Page"
            className={navButtonCls(activeNav === 'home')}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Home className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">Overview</span>}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectNav('dashboard');
              onCloseMobile();
            }}
            title="Soft Aurora Dashboard"
            className={navButtonCls(activeNav === 'dashboard')}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">Dashboard</span>}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectNav('recent');
              onCloseMobile();
            }}
            title="Recent Activity"
            className={navButtonCls(activeNav === 'recent')}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Clock className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">Recent Activity</span>}
            </span>
            {!isCollapsed && recentCount > 0 && (
              <span className="rounded-full bg-[#F5F2FC] px-2 py-0.5 font-mono text-[10px] text-[#777184]">
                {recentCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectNav('bookmarks');
              onCloseMobile();
            }}
            title="Saved Bookmarks"
            className={navButtonCls(activeNav === 'bookmarks')}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Bookmark className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">Bookmarks</span>}
            </span>
            {!isCollapsed && bookmarkCount > 0 && (
              <span className="rounded-full bg-[#EDE6FF] px-2 py-0.5 font-mono text-[10px] font-medium text-[#6B45D1]">
                {bookmarkCount}
              </span>
            )}
          </button>
        </div>

        {/* Tools Directory & Categories */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2 border-t border-[#F5F2FC]">
          {!isCollapsed ? (
            <>
              <div className="flex items-center justify-between px-2 pt-1">
                <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#777184]">
                  Tools Directory ({categories.length})
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSelectNav('directory');
                  onSelectCategory('all');
                  onCloseMobile();
                }}
                className={navButtonCls(activeNav === 'directory' && selectedCategory === 'all')}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Layers className="w-4 h-4 shrink-0" />
                  <span className="truncate">All Tools</span>
                </span>
                <span className="rounded-full bg-white/90 border border-[#E3D8FD] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#6B45D1]">
                  {totalTools}
                </span>
              </button>

              {/* Quick filter inside sidebar categories */}
              <div className="relative px-0.5 pt-0.5">
                <Search className="w-3.5 h-3.5 text-[#9D96AD] absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  placeholder="Filter 44 categories..."
                  aria-label="Filter OSINT categories"
                  className="w-full rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] pl-8 pr-7 py-1.5 text-[11px] text-[#242033] placeholder:text-[#9D96AD] focus:border-[#C7AEFF] focus:bg-white focus:outline-none"
                />
                {catFilter && (
                  <button
                    type="button"
                    onClick={() => setCatFilter('')}
                    aria-label="Clear category filter"
                    className="absolute right-2.5 top-2 text-[#9D96AD] hover:text-[#242033]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="space-y-2 pt-1">
                {groups.map((group) => {
                  const groupCats = filteredCategories.filter((c) => c.group_name === group);
                  if (groupCats.length === 0) return null;
                  const isClosed = !catFilter && Boolean(closedGroups[group]);

                  return (
                    <div key={group} className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => toggleGroup(group)}
                        className="w-full flex items-center justify-between rounded-lg px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#777184] hover:bg-[#FAF9FF] hover:text-[#242033] transition-colors"
                      >
                        <span className="truncate">{group}</span>
                        {isClosed ? (
                          <ChevronRight className="w-3 h-3 shrink-0" />
                        ) : (
                          <ChevronDown className="w-3 h-3 shrink-0" />
                        )}
                      </button>

                      {!isClosed && (
                        <div className="space-y-0.5">
                          {groupCats.map((cat) => {
                            const isSelected =
                              activeNav === 'directory' && selectedCategory === cat.slug;
                            const isSubOpen = expandedCategory === cat.slug || isSelected;

                            return (
                              <div key={cat.id}>
                                <div className="flex items-center gap-0.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onSelectNav('directory');
                                      onSelectCategory(cat.slug);
                                      setExpandedCategory(cat.slug);
                                      onCloseMobile();
                                    }}
                                    className={`flex-1 flex items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-[12px] transition-colors min-w-0 ${
                                      isSelected
                                        ? 'bg-[#EDE6FF] text-[#5B3BB8] font-semibold'
                                        : 'text-[#4B4559] hover:bg-[#F5F2FC] hover:text-[#242033]'
                                    }`}
                                  >
                                    <span className="flex items-center gap-2 min-w-0">
                                      <CategoryIcon
                                        name={cat.icon}
                                        className={`w-3.5 h-3.5 shrink-0 ${
                                          isSelected ? 'text-[#7C53D8]' : 'text-[#8B839E]'
                                        }`}
                                      />
                                      <span className="truncate">{cat.name}</span>
                                    </span>
                                    <span
                                      className={`ml-1.5 shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                                        isSelected
                                          ? 'bg-white text-[#6B45D1] font-semibold'
                                          : 'bg-[#F5F2FC] text-[#777184]'
                                      }`}
                                    >
                                      {cat.total_tool_count ?? 0}
                                    </span>
                                  </button>

                                  {cat.subcategories.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedCategory((prev) =>
                                          prev === cat.slug ? null : cat.slug
                                        )
                                      }
                                      aria-label={`Toggle subcategories for ${cat.name}`}
                                      className="p-1 text-[#9D96AD] hover:text-[#6B45D1]"
                                    >
                                      {isSubOpen ? (
                                        <ChevronDown className="w-3 h-3" />
                                      ) : (
                                        <ChevronRight className="w-3 h-3" />
                                      )}
                                    </button>
                                  )}
                                </div>

                                {isSubOpen && cat.subcategories.length > 0 && (
                                  <div className="ml-5 mt-0.5 space-y-0.5 border-l border-[#EDE6FF] pl-2.5">
                                    {cat.subcategories.map((sub) => {
                                      const subActive = isSelected && selectedSubcategory === sub;
                                      return (
                                        <button
                                          key={sub}
                                          type="button"
                                          onClick={() => {
                                            onSelectNav('directory');
                                            onSelectCategory(cat.slug, sub);
                                            onCloseMobile();
                                          }}
                                          className={`block w-full truncate rounded-lg px-2 py-1 text-left text-[11px] transition-colors ${
                                            subActive
                                              ? 'bg-[#F5F2FC] text-[#6B45D1] font-semibold'
                                              : 'text-[#777184] hover:text-[#242033] hover:bg-[#FAF9FF]'
                                          }`}
                                        >
                                          {sub}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-1.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  onSelectNav('directory');
                  onSelectCategory('all');
                }}
                title={`All Tools (${totalTools})`}
                className={navButtonCls(activeNav === 'directory' && selectedCategory === 'all')}
              >
                <Layers className="w-4 h-4" />
              </button>
              {categories.slice(0, 12).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    onSelectNav('directory');
                    onSelectCategory(cat.slug);
                  }}
                  title={`${cat.name} (${cat.total_tool_count ?? 0})`}
                  className={navButtonCls(activeNav === 'directory' && selectedCategory === cat.slug)}
                >
                  <CategoryIcon name={cat.icon} className="w-4 h-4" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Workspace Utilities & Bottom Catalogue Card */}
        <div className="border-t border-[#F1ECFA] p-3 space-y-2">
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                onSelectNav('report');
                onCloseMobile();
              }}
              title="Verification Report"
              className={navButtonCls(activeNav === 'report')}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <ClipboardCheck className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span className="truncate">Verification Report</span>}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectNav('architecture');
                onCloseMobile();
              }}
              title="Execution & MCP Hub"
              className={navButtonCls(activeNav === 'architecture')}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Sparkles className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span className="truncate">Execution &amp; MCP Hub</span>}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectNav('admin');
                onCloseMobile();
              }}
              title="Admin & Settings"
              className={navButtonCls(activeNav === 'admin')}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Database className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span className="truncate">Admin &amp; Import</span>}
              </span>
            </button>
          </div>

          {!isCollapsed && (
            <div className="rounded-2xl border border-[#EDE6FF] bg-gradient-to-br from-[#F5F2FC] to-[#EDE6FF]/75 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#242033]">
                <ShieldCheck className="w-4 h-4 text-[#7C53D8] shrink-0" />
                <span>Verified Catalogue</span>
              </div>
              <p className="text-[11px] text-[#777184] leading-snug">
                Full access to <strong className="text-[#242033]">{totalTools}+</strong> audited
                OSINT tools across {categories.length} disciplines.
              </p>
              <Link
                to="/report"
                onClick={onCloseMobile}
                className="flex w-full items-center justify-between rounded-xl bg-white border border-[#E3D8FD] px-3 py-1.5 text-[11px] font-semibold text-[#6B45D1] hover:border-[#9670E8] transition-colors"
              >
                <span>View Audit Report</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden lg:block shrink-0 h-screen sticky top-0 transition-[width] duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[272px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[288px] max-w-[85vw] h-full shadow-2xl">
            {renderSidebarBody(true)}
          </div>
          <div
            className="flex-1 bg-[#242033]/35 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
        </div>
      )}
    </>
  );
}
