import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  Clock,
  Database,
  LayoutDashboard,
  Layers,
  Menu,
  PanelLeftOpen,
  Search,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type { CatalogReport } from '../../types';

interface TopBarProps {
  q: string;
  onQueryChange: (val: string) => void;
  onOpenMobileMenu: () => void;
  sidebarCollapsed: boolean;
  onExpandSidebar: () => void;
  bookmarkCount: number;
  report: CatalogReport | null;
}

export function TopBar({
  q,
  onQueryChange,
  onOpenMobileMenu,
  sidebarCollapsed,
  onExpandSidebar,
  bookmarkCount,
  report,
}: TopBarProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleGlobalSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = q.trim();
    navigate(trimmed ? `/directory?q=${encodeURIComponent(trimmed)}` : '/directory');
  };

  const alertCount = report ? report.discontinued_tools.length : 0;

  return (
    <header className="sticky top-0 z-30 border-b border-[#EDE6FF] bg-white/90 backdrop-blur-md">
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] p-2 text-[#6B45D1] hover:bg-[#F1ECFA]"
            aria-label="Open category sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          {sidebarCollapsed && (
            <button
              type="button"
              onClick={onExpandSidebar}
              className="hidden lg:inline-flex rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] p-2 text-[#777184] hover:text-[#6B45D1]"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}

          <form onSubmit={handleGlobalSearchSubmit} className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-[#8B839E] absolute left-3.5 top-3 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={q}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search tools, categories, features..."
              aria-label="Global OSINT tool search"
              className="w-full rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] pl-10 pr-16 py-2 text-sm text-[#242033] placeholder:text-[#9D96AD] focus:border-[#C7AEFF] focus:bg-white focus:outline-none transition-colors"
            />
            <div className="absolute right-2.5 top-2 flex items-center gap-1.5">
              {q && (
                <button
                  type="button"
                  onClick={() => onQueryChange('')}
                  aria-label="Clear global search"
                  className="rounded-md p-1 text-[#777184] hover:bg-[#F1ECFA] hover:text-[#242033]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <kbd className="hidden sm:inline-flex items-center rounded-md border border-[#EDE6FF] bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#777184]">
                ⌘ K
              </kbd>
            </div>
          </form>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/bookmarks"
            title="Saved Bookmarks"
            aria-label="Saved Bookmarks"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#EDE6FF] bg-white text-[#554F63] hover:bg-[#F5F2FC] hover:text-[#6B45D1] transition-colors"
          >
            <Bookmark className="w-4 h-4" />
            {bookmarkCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#9670E8] px-1 font-mono text-[9px] font-semibold text-white">
                {bookmarkCount}
              </span>
            )}
          </Link>

          {/* Verification Audit Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileOpen(false);
              }}
              aria-label="Verification alerts"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#EDE6FF] bg-white text-[#554F63] hover:bg-[#F5F2FC] hover:text-[#6B45D1] transition-colors"
            >
              <Bell className="w-4 h-4" />
              {alertCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#9670E8] px-1 font-mono text-[9px] font-semibold text-white">
                  {alertCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#EDE6FF] bg-white p-4 shadow-aurora space-y-3 z-40">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-bold text-[#242033]">
                    Catalogue Health &amp; Audit
                  </span>
                  <Link
                    to="/report"
                    onClick={() => setNotifOpen(false)}
                    className="text-[11px] font-semibold text-[#7C53D8] hover:underline"
                  >
                    Full Report
                  </Link>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2 rounded-xl bg-[#ECFBF6] border border-[#C9EFE2] px-3 py-2 text-[#17825E]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      <strong>{report?.verified_url_count ?? '—'}</strong> verified HTTP 2xx links
                    </span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-[#FFF7EB] border border-[#FDE2BA] px-3 py-2 text-[#B86818]">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      <strong>{report?.discontinued_tools.length ?? 0}</strong> discontinued tools
                      transparently flagged
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Analyst Profile Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl border border-[#EDE6FF] bg-white py-1 pl-1.5 pr-2.5 hover:bg-[#FAF9FF] transition-colors"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#8B60E6] to-[#C7AEFF] text-white text-xs font-bold">
                Z
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <div className="text-xs font-semibold text-[#242033]">Zyvera</div>
                <div className="text-[10px] text-[#777184]">Analyst</div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#777184]" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#EDE6FF] bg-white p-2 shadow-aurora z-40 space-y-0.5 text-xs">
                <Link
                  to="/dashboard"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#242033] hover:bg-[#F5F2FC]"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#7C53D8]" />
                  <span>Analyst Dashboard</span>
                </Link>
                <Link
                  to="/directory"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#242033] hover:bg-[#F5F2FC]"
                >
                  <Layers className="w-4 h-4 text-[#7C53D8]" />
                  <span>All OSINT Tools</span>
                </Link>
                <Link
                  to="/bookmarks"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#242033] hover:bg-[#F5F2FC]"
                >
                  <Bookmark className="w-4 h-4 text-[#7C53D8]" />
                  <span>Saved Bookmarks</span>
                </Link>
                <Link
                  to="/recent"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#242033] hover:bg-[#F5F2FC]"
                >
                  <Clock className="w-4 h-4 text-[#7C53D8]" />
                  <span>Recent Activity</span>
                </Link>
                <div className="my-1 border-t border-[#F1ECFA]" />
                <Link
                  to="/architecture"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#242033] hover:bg-[#F5F2FC]"
                >
                  <Sparkles className="w-4 h-4 text-[#7C53D8]" />
                  <span>Execution &amp; MCP Hub</span>
                </Link>
                <Link
                  to="/admin"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#242033] hover:bg-[#F5F2FC]"
                >
                  <Database className="w-4 h-4 text-[#7C53D8]" />
                  <span>Admin &amp; Bulk Import</span>
                </Link>
                <div className="px-3 pt-1.5 pb-1 text-[10px] text-[#777184] flex items-center gap-1">
                  <UserCheck className="w-3 h-3 text-[#17825E]" />
                  Authorised Research Workspace
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
