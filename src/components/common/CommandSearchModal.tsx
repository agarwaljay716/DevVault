import { useMemo, useState } from 'react';
import { ArrowUpRight, Bookmark, Compass, Search, X } from 'lucide-react';
import { ROADMAPS } from '@/data/roadmaps';
import { DevResource } from '@/types/devvault';
import { matchesForgivingQuery } from '@/utils/fuzzySearch';

interface CommandSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  resources: DevResource[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onSelectResource: (res: DevResource) => void;
  onVisitResource: (res: DevResource) => void;
  onSelectRoadmap: (roadmapId: string) => void;
}

export function CommandSearchModal({
  isOpen,
  onClose,
  resources,
  savedIds,
  onToggleSave,
  onSelectResource,
  onVisitResource,
  onSelectRoadmap,
}: CommandSearchModalProps) {
  const [query, setQuery] = useState('');

  const matchedResources = useMemo(() => {
    if (!query.trim()) return resources.slice(0, 7);
    return resources.filter((r) => matchesForgivingQuery(r, query)).slice(0, 10);
  }, [query, resources]);

  const matchedRoadmaps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ROADMAPS.slice(0, 3);
    return ROADMAPS.filter(
      (rm) =>
        rm.name.toLowerCase().includes(q) ||
        rm.tagline.toLowerCase().includes(q)
    );
  }, [query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex min-h-[100svh] items-start justify-center overflow-x-hidden bg-[#03050d]/70 p-2 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-md sm:p-4 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
      data-command-search="true"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="command-search-modal modal-pop relative z-10 box-border min-w-0 w-full max-w-2xl max-h-[calc(100svh-2rem)] overflow-hidden rounded-[28px] border shadow-[0_30px_100px_-35px_rgba(0,0,0,0.9)] sm:max-h-[calc(100svh-8rem)]">
        {/* Search Header */}
        <div className="flex min-w-0 items-center gap-2 border-b border-[#DDDDDD] px-3 py-3 dark:border-[#333333] sm:gap-3 sm:px-5 sm:py-4">
          <Search className="h-5 w-5 text-[#333333] dark:text-[#D0D0D0]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Forgiving search: ts, k8s, handbook, regex, rust..."
            className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[#000000] placeholder:text-[#777777] focus:outline-none dark:text-[#FFFFFF] dark:placeholder:text-[#A0A0A0] sm:text-base"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-[#555555] hover:bg-[#F0F0F0] hover:text-[#000000] dark:text-[#A0A0A0] dark:hover:bg-[#222222] dark:hover:text-[#FFFFFF]"
            aria-label="Close quick search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="command-search-results min-w-0 overflow-y-auto overflow-x-hidden p-3 sm:p-4">
          {matchedRoadmaps.length > 0 && (
            <div className="mb-4">
              <p className="px-2 text-xs font-bold uppercase tracking-wider text-ink-400">
                Roadmaps
              </p>
              <div className="mt-1.5 space-y-1">
                {matchedRoadmaps.map((rm) => (
                  <button
                    key={rm.id}
                    type="button"
                    onClick={() => {
                      onSelectRoadmap(rm.id);
                      onClose();
                    }}
                    className="command-roadmap-result flex min-w-0 w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Compass className="h-4 w-4 text-[#333333] dark:text-[#D0D0D0]" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#000000] dark:text-[#FFFFFF]">
                          {rm.name}
                        </p>
                        <p className="text-xs font-medium text-[#555555] dark:text-[#A0A0A0]">
                          {rm.tagline}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-[#333333] dark:text-[#D0D0D0]">
                      View track
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="px-2 text-xs font-bold uppercase tracking-wider text-[#555555] dark:text-[#A0A0A0]">
              Resources ({matchedResources.length})
            </p>
            {matchedResources.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm font-medium text-[#555555] dark:text-[#A0A0A0]">
                No resources matched &ldquo;{query}&rdquo;.
              </p>
            ) : (
              <div className="mt-1.5 space-y-1">
                {matchedResources.map((item) => {
                  const isSaved = savedIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="command-resource-result flex min-w-0 items-center justify-between gap-2 rounded-xl px-3 py-2.5 transition-colors sm:gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectResource(item);
                          onClose();
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-sm font-bold text-[#000000] dark:text-[#FFFFFF]">
                          {String(item.title ?? '').trim() || 'Untitled resource'}
                        </p>
                        <p className="truncate text-xs font-medium text-[#555555] dark:text-[#A0A0A0]">
                          {item.language} • {item.subtitle}
                        </p>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleSave(item.id)}
                          className={`rounded-full p-1.5 ${
                            isSaved
                              ? 'bg-[#000000] text-[#FFFFFF] dark:bg-[#FFFFFF] dark:text-[#000000]'
                              : 'text-[#555555] hover:bg-[#F0F0F0] dark:text-[#A0A0A0] dark:hover:bg-[#222222]'
                          }`}
                          aria-label="Toggle bookmark"
                        >
                          <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                        </button>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onVisitResource(item)}
                          className="rounded-full p-1.5 text-[#555555] hover:bg-[#F0F0F0] hover:text-[#000000] dark:text-[#A0A0A0] dark:hover:bg-[#222222] dark:hover:text-[#FFFFFF]"
                          aria-label={`Open ${item.title}`}
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

