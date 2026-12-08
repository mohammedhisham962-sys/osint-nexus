import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { api } from '../services/api';
import type { Tool } from '../types';
import { ToolCard } from './ToolCard';
import { Breadcrumbs, EmptyState } from './ui/Primitives';

interface BookmarksPageProps {
  bookmarkedIds: Set<string>;
  onToggleBookmark: (toolId: string) => void;
}

export function BookmarksPage({ bookmarkedIds, onToggleBookmark }: BookmarksPageProps) {
  const navigate = useNavigate();
  const [tools, setTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .queryTools({ tab: 'bookmarks', limit: 200, sort: 'alpha_asc' })
      .then((res) => setTools(res.items))
      .finally(() => setLoading(false));
  }, [bookmarkedIds]);

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-4 sm:p-6 lg:p-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Bookmarks' }]} />

      <section className="aurora-header-banner rounded-3xl border border-[#EDE6FF] p-6 sm:p-7 shadow-porcelain flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#9670E8]">
            <Bookmark className="w-3.5 h-3.5" /> Analyst Workspace
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#242033]">
            Bookmarked OSINT Tools ({tools.length})
          </h1>
          <p className="text-sm text-[#777184]">
            Your persisted collection of intelligence resources saved directly in SQLite for fast
            case triage.
          </p>
        </div>
      </section>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-48 animate-pulse rounded-2xl border border-[#EDE6FF] bg-white"
            />
          ))}
        </div>
      ) : tools.length === 0 ? (
        <EmptyState
          title="No saved bookmarks yet"
          description="Bookmark any tool across the 44 OSINT disciplines to keep your preferred research utilities one click away."
          actionLabel="Explore Tools Directory"
          onAction={() => navigate('/directory')}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {tools.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              isBookmarked={bookmarkedIds.has(tool.id)}
              onToggleBookmark={onToggleBookmark}
            />
          ))}
        </div>
      )}
    </div>
  );
}
