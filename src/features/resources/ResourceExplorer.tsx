import { Fragment, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Binary,
  Bookmark,
  BookMarked,
  BookOpen,
  BrainCircuit,
  Compass,
  Cpu,
  Filter,
  FolderGit2,
  History,
  RotateCcw,
  Search,
  Wrench,
  X,
} from 'lucide-react';
import {
  DevResource,
  LANGUAGE_OPTIONS,
  LanguageFilter,
  LevelFilter,
  ResourceCategory,
  SortOption,
} from '@/types/devvault';

interface ResourceExplorerProps {
  isLoading?: boolean;
  resources: DevResource[];
  recentlyViewed: DevResource[];
  activeCategory: 'all' | ResourceCategory;
  onCategoryChange: (cat: 'all' | ResourceCategory) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  languageFilter: LanguageFilter;
  onLanguageChange: (lang: LanguageFilter) => void;
  levelFilter: LevelFilter;
  onLevelChange: (lvl: LevelFilter) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  savedOnly: boolean;
  onSavedOnlyChange: (val: boolean) => void;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onSelectResource: (resource: DevResource) => void;
  onVisitResource: (resource: DevResource) => void;
  onOpenSavedDrawer: () => void;
  onResetFilters: () => void;
}

const CATEGORY_TABS: { id: 'all' | ResourceCategory; label: string; icon: typeof Compass }[] = [
  { id: 'all', label: 'All resources', icon: Compass },
  { id: 'roadmap', label: 'Roadmaps', icon: Compass },
  { id: 'course-docs', label: 'Courses and docs', icon: BookOpen },
  { id: 'handbook', label: 'Books and notes', icon: BookMarked },
  { id: 'github-repo', label: 'GitHub repos', icon: FolderGit2 },
  { id: 'dev-tool', label: 'Developer tools', icon: Wrench },
  { id: 'dsa', label: 'DSA and algorithms', icon: Binary },
  { id: 'web-dev', label: 'Web development', icon: ArrowUpRight },
  { id: 'ai-ml', label: 'AI and ML', icon: BrainCircuit },
  { id: 'iot-embedded', label: 'IoT and embedded', icon: Cpu },
];

const LANGUAGES: LanguageFilter[] = ['All', ...LANGUAGE_OPTIONS];
const LEVELS: LevelFilter[] = ['All Levels', 'Beginner', 'Intermediate', 'Advanced'];
const RESOURCE_PAGE_SIZE = 12;
const QUICK_LANGUAGES: LanguageFilter[] = ['JavaScript / TS', 'Python', 'Java', 'C++', 'Go', 'Rust'];

const CATEGORY_META: Record<ResourceCategory, { label: string; icon: typeof Compass }> = {
  roadmap: { label: 'Roadmap', icon: Compass },
  'course-docs': { label: 'Course or doc', icon: BookOpen },
  handbook: { label: 'Book or notes', icon: BookMarked },
  'github-repo': { label: 'GitHub repo', icon: FolderGit2 },
  'dev-tool': { label: 'Developer tool', icon: Wrench },
  'ai-ml': { label: 'AI and ML', icon: BrainCircuit },
  'web-dev': { label: 'Web development', icon: ArrowUpRight },
  'iot-embedded': { label: 'IoT and embedded', icon: Cpu },
  dsa: { label: 'DSA', icon: Binary },
};

const SKELETON_CARDS = Array.from({ length: 6 });

function levelClass(_level: LevelFilter): string {
  return 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-secondary)]';
}

export function ResourceExplorer({
  isLoading = false,
  resources,
  recentlyViewed,
  activeCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  languageFilter,
  onLanguageChange,
  levelFilter,
  onLevelChange,
  sortBy,
  onSortChange,
  savedOnly,
  onSavedOnlyChange,
  savedIds,
  onToggleSave,
  onSelectResource,
  onVisitResource,
  onOpenSavedDrawer,
  onResetFilters,
}: ResourceExplorerProps) {
  const [visibleCount, setVisibleCount] = useState(RESOURCE_PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(RESOURCE_PAGE_SIZE);
  }, [activeCategory, searchQuery, languageFilter, levelFilter, sortBy, savedOnly]);

  const visibleResources = resources.slice(0, visibleCount);
  const sectionedResources = [...visibleResources].sort((a, b) => {
    const order: Record<LevelFilter, number> = { Beginner: 0, Intermediate: 1, Advanced: 2, 'All Levels': 3 };
    return order[a.level] - order[b.level] || Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || a.title.localeCompare(b.title);
  });

  const hasActiveFilters = activeCategory !== 'all' || searchQuery.trim() !== '' || languageFilter !== 'All' || levelFilter !== 'All Levels' || savedOnly;

  return (
    <section id="explorer" className="bg-[var(--bg)] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[var(--accent)]">Library</p>
          <h2 className="mt-2 text-balance font-display text-3xl font-semibold tracking-[-0.02em] text-[var(--text)] sm:text-4xl">
            Browse resources
          </h2>
          <p className="mt-3 text-sm leading-6 text-[var(--text-muted)] sm:text-base">
            Search by topic, stack, or format. Filters stay simple so you can get to the right resource quickly.
          </p>
        </div>

        <div className="mt-8">
          <div className="scrollbar-none flex gap-2 overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2">
            {CATEGORY_TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onCategoryChange(tab.id as 'all' | ResourceCategory)}
                  aria-pressed={isActive}
                  className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                    isActive ? 'bg-[var(--primary)] text-[var(--primary-fg)]' : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="grid gap-3 md:grid-cols-12 md:items-center">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" strokeWidth={1.75} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search by title, topic, or stack"
                aria-label="Search resources"
                className="input-shell pl-10 pr-10"
              />
              {searchQuery && (
                <button type="button" onClick={() => onSearchChange('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)]" aria-label="Clear search">
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              )}
            </div>

            <div className="md:col-span-3">
              <div className="relative flex items-center">
                <Filter className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.75} />
                <select value={languageFilter} onChange={(e) => onLanguageChange(e.target.value as LanguageFilter)} aria-label="Filter by language or stack" className="input-shell appearance-none pl-10 pr-8">
                  {LANGUAGES.map((lang) => <option key={lang} value={lang}>{lang === 'All' ? 'All stacks' : lang}</option>)}
                </select>
              </div>
            </div>

            <div className="md:col-span-2">
              <select value={levelFilter} onChange={(e) => onLevelChange(e.target.value as LevelFilter)} aria-label="Filter by difficulty level" className="input-shell">
                {LEVELS.map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
              </select>
            </div>

            <div className="md:col-span-2">
              <select value={sortBy} onChange={(e) => onSortChange(e.target.value as SortOption)} aria-label="Sort resources" className="input-shell">
                <option value="popular">Featured first</option>
                <option value="az">Name (A-Z)</option>
                <option value="newest">Recently added</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSavedOnlyChange(!savedOnly)}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${savedOnly ? 'bg-[var(--primary)] text-[var(--primary-fg)]' : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'}`}
              >
                <Bookmark className={`h-4 w-4 ${savedOnly ? 'fill-current' : ''}`} strokeWidth={1.75} />
                <span className="tabular-nums">Saved ({savedIds.length})</span>
              </button>

              <span className="px-2 text-sm text-[var(--text-muted)]">Stack</span>
              {QUICK_LANGUAGES.map((quickLang) => (
                <button key={quickLang} type="button" aria-pressed={languageFilter === quickLang} onClick={() => onLanguageChange(languageFilter === quickLang ? 'All' : quickLang)} className={`inline-flex whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${languageFilter === quickLang ? 'bg-[var(--primary)] text-[var(--primary-fg)]' : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'}`}>
                  {quickLang}
                </button>
              ))}

              <span className="px-2 text-sm text-[var(--text-muted)]">Level</span>
              {LEVELS.map((lvl) => (
                <button key={lvl} type="button" aria-pressed={levelFilter === lvl} onClick={() => onLevelChange(levelFilter === lvl && lvl !== 'All Levels' ? 'All Levels' : lvl)} className={`inline-flex whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${levelFilter === lvl ? 'bg-[var(--primary)] text-[var(--primary-fg)]' : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'}`}>
                  {lvl}
                </button>
              ))}

              {hasActiveFilters && (
                <button type="button" onClick={onResetFilters} className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]">
                  <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
                  <span>Reset filters</span>
                </button>
              )}
            </div>

            <p className="text-sm tabular-nums text-[var(--text-muted)]">
              Showing <span className="font-medium text-[var(--text)]">{visibleResources.length}</span> of {resources.length}
            </p>
          </div>
        </div>

        {recentlyViewed.length > 0 && (
          <div className="mt-4 flex items-center gap-3 overflow-x-auto pb-1">
            <span className="inline-flex shrink-0 items-center gap-2 text-sm text-[var(--text-muted)]">
              <History className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.75} />
              <span>Recently viewed</span>
            </span>
            <div className="flex items-center gap-2 overflow-x-auto">
              {recentlyViewed.map((item) => (
                <button key={item.id} type="button" onClick={() => onSelectResource(item)} className="shrink-0 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text)]">
                  {String(item.title ?? '').trim() || 'Untitled resource'}
                </button>
              ))}
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading resources" aria-busy="true">
            {SKELETON_CARDS.map((_, index) => (
              <div key={index} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
                <div className="skeleton h-6 w-24 rounded-md" />
                <div className="skeleton mt-4 h-5 w-4/5 rounded-md" />
                <div className="skeleton mt-2 h-4 w-full rounded-md" />
                <div className="skeleton mt-2 h-4 w-2/3 rounded-md" />
                <div className="mt-6 flex gap-2">
                  <div className="skeleton h-8 w-20 rounded-md" />
                  <div className="skeleton h-8 w-16 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        ) : resources.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-12 text-center">
            <p className="text-base font-medium text-[var(--text)]">No matching resources</p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--text-muted)]">Try a different search, clear a filter, or broaden the category.</p>
            <button type="button" onClick={onResetFilters} className="mt-6 inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-fg)] transition-colors duration-150 hover:opacity-90">
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
              <span>Reset filters</span>
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {sectionedResources.map((item, index) => {
              const isSaved = savedIds.includes(item.id);
              const meta = CATEGORY_META[item.category];
              const CategoryIcon = meta.icon;
              const showLevelHeading = sectionedResources[index - 1]?.level !== item.level;
              return (
                <Fragment key={item.id}>
                  {showLevelHeading && (
                    <div className="col-span-full flex items-end justify-between border-b border-[var(--border)] pb-3 pt-4">
                      <div>
                        <p className="text-sm text-[var(--text-muted)]">Level</p>
                        <h3 className="mt-1 font-display text-lg font-semibold text-[var(--text)]">
                          {item.level === 'All Levels' ? 'All levels' : item.level}
                        </h3>
                      </div>
                      <span className="text-sm tabular-nums text-[var(--text-muted)]">
                        {sectionedResources.filter((resource) => resource.level === item.level).length} items
                      </span>
                    </div>
                  )}
                  <article className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors duration-150 hover:border-[var(--border-strong)]">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)]">
                            <CategoryIcon className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.75} />
                            {meta.label}
                          </span>
                          <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs text-[var(--text-muted)]">{item.badge}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleSave(item.id)}
                          aria-label={isSaved ? `Remove ${item.title} from saved` : `Save ${item.title}`}
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150 ${isSaved ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'}`}
                        >
                          <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} strokeWidth={1.75} />
                        </button>
                      </div>

                      <button type="button" onClick={() => onSelectResource(item)} className="mt-4 text-left">
                        <h3 className="font-display text-base font-semibold leading-6 text-[var(--text)] transition-colors duration-150 group-hover:text-[var(--accent)]">
                          {String(item.title ?? '').trim() || String(item.subtitle ?? '').trim() || 'Untitled resource'}
                        </h3>
                      </button>
                      <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--text-muted)]">{item.subtitle}</p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className={`rounded-md border px-2 py-1 text-xs font-medium ${levelClass(item.level)}`}>{item.level}</span>
                        {item.tags.slice(0, 3).map((tag) => (
                          <span key={tag} className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1 text-xs text-[var(--text-secondary)]">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-4">
                      <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
                        <span className="font-medium text-[var(--text-secondary)]">{item.language}</span>
                        <span aria-hidden="true">/</span>
                        <span className="font-mono text-xs">{item.metric}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => onSelectResource(item)} className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-2)] hover:text-[var(--text)]">
                          Details
                        </button>
                        <a href={item.url} target="_blank" rel="noopener noreferrer" onClick={() => onVisitResource(item)} className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-3 py-2 text-sm font-medium text-[var(--primary-fg)] transition-colors duration-150 hover:opacity-90">
                          <span>Visit</span>
                          <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                        </a>
                      </div>
                    </div>
                  </article>
                </Fragment>
              );
            })}
          </div>
        )}

        {!isLoading && visibleResources.length < resources.length && (
          <div className="mt-8 flex flex-col items-center gap-2">
            <button type="button" onClick={() => setVisibleCount((count) => count + RESOURCE_PAGE_SIZE)} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-medium text-[var(--text)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]">
              Show more resources
            </button>
            <span className="text-sm text-[var(--text-muted)]">{resources.length - visibleResources.length} more</span>
          </div>
        )}

        {hasActiveFilters && (
          <div className="sticky bottom-4 z-30 mx-auto mt-8 flex w-fit max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 shadow-card">
            <span className="whitespace-nowrap text-sm tabular-nums text-[var(--text-secondary)]">{resources.length} matches</span>
            <span className="h-4 w-px bg-[var(--border)]" />
            <button type="button" onClick={onOpenSavedDrawer} className="whitespace-nowrap rounded-lg bg-[var(--primary)] px-3 py-2 text-sm font-medium text-[var(--primary-fg)] hover:opacity-90">
              Open saved ({savedIds.length})
            </button>
            <button type="button" onClick={onResetFilters} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
              Clear
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
