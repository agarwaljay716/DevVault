import { useMemo, useState } from 'react';
import { ArrowUpRight, Bookmark, Compass, Search, X } from 'lucide-react';
import { ROADMAPS } from '../data/roadmaps';
import { DevResource } from '../types/devvault';
import { matchesForgivingQuery } from '../utils/fuzzySearch';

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
      className="fixed inset-0 z-50 flex min-h-[100svh] items-start justify-center bg-[#03050d]/70 p-4 pt-16 backdrop-blur-md sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="modal-pop relative z-10 w-full max-w-2xl overflow-hidden rounded-[28px] border border-[#D1D5DB] dark:border-[#2A2F36] bg-[#12151A] shadow-[0_30px_100px_-35px_rgba(0,0,0,0.9)]">
        {/* Search Header */}
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 dark:border-[#0F1115]/10 dark:border-white/10">
          <Search className="h-5 w-5 text-[#2A2F36] dark:text-[#2A2F36] dark:text-[#D1D5DB]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Forgiving search: ts, k8s, handbook, regex, rust..."
            className="w-full bg-transparent text-sm font-medium text-ink-950 placeholder:text-ink-400 focus:outline-none dark:text-white sm:text-base"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-ink-400 hover:bg-slate-100 hover:text-ink-700 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close quick search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[65svh] overflow-y-auto p-4">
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
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[#0F1115] dark:bg-[#F3F4F6] dark:hover:bg-slate-800"
                  >
                    <div className="flex items-center gap-2.5">
                      <Compass className="h-4 w-4 text-[#2A2F36] dark:text-[#2A2F36] dark:text-[#D1D5DB]" />
                      <div>
                        <p className="text-sm font-bold text-ink-950 dark:text-white">
                          {rm.name}
                        </p>
                        <p className="text-xs font-medium text-ink-500 dark:text-slate-400">
                          {rm.tagline}
                        </p>
                      </div>
                    </div>
                    <span className="whitespace-nowrap text-xs font-semibold text-[#2A2F36] dark:text-[#2A2F36] dark:text-[#D1D5DB]">
                      View track
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="px-2 text-xs font-bold uppercase tracking-wider text-ink-400">
              Resources ({matchedResources.length})
            </p>
            {matchedResources.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm font-medium text-ink-500 dark:text-slate-400">
                No resources matched &ldquo;{query}&rdquo;.
              </p>
            ) : (
              <div className="mt-1.5 space-y-1">
                {matchedResources.map((item) => {
                  const isSaved = savedIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/80"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectResource(item);
                          onClose();
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-sm font-bold text-ink-950 dark:text-white">
                          {item.title}
                        </p>
                        <p className="truncate text-xs font-medium text-ink-500 dark:text-slate-400">
                          {item.language} â€¢ {item.subtitle}
                        </p>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleSave(item.id)}
                          className={`rounded-full p-1.5 ${
                            isSaved
                              ? 'bg-[#0F1115] dark:bg-[#F3F4F6] text-white'
                              : 'text-ink-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                          aria-label="Toggle bookmark"
                        >
                          <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-white' : ''}`} />
                        </button>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onVisitResource(item)}
                          className="rounded-full p-1.5 text-ink-500 hover:bg-slate-200 hover:text-ink-950 dark:text-slate-300 dark:hover:bg-slate-700"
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

