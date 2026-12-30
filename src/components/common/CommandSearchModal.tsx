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
      (rm) => rm.name.toLowerCase().includes(q) || rm.tagline.toLowerCase().includes(q)
    );
  }, [query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex min-h-[100svh] items-start justify-center overflow-x-hidden bg-[var(--overlay)] p-2 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-sm sm:p-4 sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
      data-command-search="true"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="command-search-modal modal-pop relative z-10 box-border w-full max-w-2xl min-w-0 max-h-[calc(100svh-2rem)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-float sm:max-h-[calc(100svh-8rem)]">
        <div className="flex min-w-0 items-center gap-2.5 border-b border-[var(--border)] px-4 py-3.5 sm:px-5">
          <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search resources, repos, handbooks, or roadmaps (e.g. ts, k8s, rust)..."
            className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[var(--text)] placeholder:text-[var(--placeholder)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            aria-label="Close quick search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="command-search-results min-w-0 overflow-y-auto overflow-x-hidden p-3 sm:p-4">
          {matchedRoadmaps.length > 0 && (
            <div className="mb-4">
              <p className="px-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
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
                    className="flex w-full min-w-0 items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-[var(--surface-2)]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Compass className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text)]">{rm.name}</p>
                        <p className="truncate text-xs text-[var(--text-muted)]">{rm.tagline}</p>
                      </div>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-xs font-medium text-[var(--accent)]">
                      View track
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="px-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Resources ({matchedResources.length})
            </p>
            {matchedResources.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-[var(--text-muted)]">
                No resources matched &ldquo;{query}&rdquo;.
              </p>
            ) : (
              <div className="mt-1.5 space-y-1">
                {matchedResources.map((item) => {
                  const isSaved = savedIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="flex min-w-0 items-center justify-between gap-2 rounded-xl px-3 py-2 transition hover:bg-[var(--surface-2)] sm:gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectResource(item);
                          onClose();
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-sm font-semibold text-[var(--text)]">
                          {String(item.title ?? '').trim() || 'Untitled resource'}
                        </p>
                        <p className="truncate text-xs text-[var(--text-muted)]">
                          {item.language} · {item.subtitle}
                        </p>
                      </button>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onToggleSave(item.id)}
                          className={`rounded-lg p-1.5 transition ${
                            isSaved
                              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]'
                          }`}
                          aria-label={isSaved ? 'Remove bookmark' : 'Bookmark resource'}
                        >
                          <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                        </button>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onVisitResource(item)}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--surface)] hover:text-[var(--text)]"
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
