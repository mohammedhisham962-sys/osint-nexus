import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Clock, Trash2 } from 'lucide-react';
import { clearRecentTools, getRecentTools, type RecentToolEntry } from '../utils/activity';
import { Badge, Breadcrumbs, EmptyState } from './ui/Primitives';
import { ToolEmblem } from './ui/ToolEmblem';

export function RecentActivityPage() {
  const navigate = useNavigate();
  const [recent, setRecent] = useState<RecentToolEntry[]>(() => getRecentTools());

  useEffect(() => {
    const sync = () => setRecent(getRecentTools());
    window.addEventListener('zyvera:recent-updated', sync);
    return () => window.removeEventListener('zyvera:recent-updated', sync);
  }, []);

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-4 sm:p-6 lg:p-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Recent Activity' }]} />

      <section className="aurora-header-banner rounded-3xl border border-[#EDE6FF] p-6 sm:p-7 shadow-porcelain flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#9670E8]">
            <Clock className="w-3.5 h-3.5" /> Investigation Trail
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#242033]">
            Recently Accessed Tools ({recent.length})
          </h1>
          <p className="text-sm text-[#777184]">
            Automatically records tool profiles inspected and external websites launched in this
            browser session.
          </p>
        </div>

        {recent.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearRecentTools();
              setRecent([]);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EDE6FF] bg-white px-4 py-2 text-xs font-medium text-[#777184] hover:border-[#FFD5E2] hover:text-[#C93B66] shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear History
          </button>
        )}
      </section>

      {recent.length === 0 ? (
        <EmptyState
          title="No recent tool activity recorded"
          description="Open any tool profile or launch a resource website from the directory to track it here."
          actionLabel="Browse Tools Directory"
          onAction={() => navigate('/directory')}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {recent.map((item) => (
            <article
              key={`${item.slug}-${item.accessed_at}`}
              className="porcelain-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-w-0"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <ToolEmblem
                      name={item.name}
                      slug={item.slug}
                      logoUrl={item.logo_url}
                      categoryIcon={item.main_category_icon}
                    />
                    <div className="min-w-0">
                      <Link
                        to={`/tools/${item.slug}`}
                        className="block truncate font-display text-[15px] font-bold text-[#242033] hover:text-[#7C53D8]"
                      >
                        {item.name}
                      </Link>
                      <div className="font-mono text-[10px] text-[#777184]">
                        {new Date(item.accessed_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <Badge tone="lavender">{item.pricing}</Badge>
                </div>

                <p className="mt-3 line-clamp-2 text-[13px] text-[#777184] leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#F1ECFA] flex items-center justify-between gap-2 text-xs">
                <Link
                  to={`/tools/${item.slug}`}
                  className="font-medium text-[#777184] hover:text-[#242033]"
                >
                  Inspect Record
                </Link>
                <a
                  href={item.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#6B45D1] hover:text-[#242033]"
                >
                  <span>Visit Website</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
