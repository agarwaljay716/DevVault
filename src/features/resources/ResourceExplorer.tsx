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
  GitFork,
  History,
  RotateCcw,
  Search,
  Sparkles,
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
import { TiltCard } from '@/components/motion/TiltCard';
import { Reveal } from '@/components/motion/Reveal';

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

const CATEGORY_TABS: {
  id: 'all' | ResourceCategory;
  label: string;
  icon: typeof Compass;
}[] = [
  { id: 'all', label: 'All Resources', icon: Sparkles },
  { id: 'roadmap', label: 'Roadmaps', icon: Compass },
  { id: 'course-docs', label: 'Courses & Docs', icon: BookOpen },
  { id: 'handbook', label: 'Books & Notes', icon: BookMarked },
  { id: 'github-repo', label: 'GitHub Repos', icon: GitFork },
  { id: 'dev-tool', label: 'Dev Tools', icon: Wrench },
  { id: 'dsa', label: 'DSA & Algorithms', icon: Binary },
  { id: 'web-dev', label: 'Web Development', icon: ArrowUpRight },
  { id: 'ai-ml', label: 'AI & ML', icon: BrainCircuit },
  { id: 'iot-embedded', label: 'IoT & Embedded', icon: Cpu },
];

const LANGUAGES: LanguageFilter[] = ['All', ...LANGUAGE_OPTIONS];
const LEVELS: LevelFilter[] = ['All Levels', 'Beginner', 'Intermediate', 'Advanced'];
const RESOURCE_PAGE_SIZE = 12;
const QUICK_LANGUAGES: LanguageFilter[] = [
  'JavaScript / TS',
  'Python',
  'Java',
  'C++',
  'C#',
  'Go',
  'Rust',
  'Kotlin',
  'Swift',
  'PHP',
  'Ruby',
];

const CATEGORY_META: Record<ResourceCategory, { label: string; icon: typeof Compass }> = {
  roadmap: { label: 'Roadmap', icon: Compass },
  'course-docs': { label: 'Course & Docs', icon: BookOpen },
  handbook: { label: 'Book & Notes', icon: BookMarked },
  'github-repo': { label: 'GitHub Repo', icon: GitFork },
  'dev-tool': { label: 'Dev Tool', icon: Wrench },
  'ai-ml': { label: 'AI & ML', icon: BrainCircuit },
  'web-dev': { label: 'Web Dev', icon: ArrowUpRight },
  'iot-embedded': { label: 'IoT & Embedded', icon: Cpu },
  dsa: { label: 'DSA', icon: Binary },
};

function levelIndicatorClass(level: LevelFilter): string {
  if (level === 'Beginner') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300';
  }
  if (level === 'Intermediate') {
    return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300';
  }
  if (level === 'Advanced') {
    return 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-950/40 dark:text-violet-300';
  }
  return 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-secondary)]';
}

const SKELETON_CARDS = Array.from({ length: 6 });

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
    const order: Record<LevelFilter, number> = {
      Beginner: 0,
      Intermediate: 1,
      Advanced: 2,
      'All Levels': 3,
    };
    return (
      order[a.level] - order[b.level] ||
      Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
      a.title.localeCompare(b.title)
    );
  });

  const hasActiveFilters =
    activeCategory !== 'all' ||
    searchQuery.trim() !== '' ||
    languageFilter !== 'All' ||
    levelFilter !== 'All Levels' ||
    savedOnly;

  return (
    <section id="explorer" className="relative bg-[var(--bg)] px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Reveal className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
            <Sparkles className="h-3.5 w-3.5" />
            Resource explorer
          </div>
          <h2 className="mt-4 text-balance font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text)] sm:text-4xl">
            Discover curated resources
          </h2>
          <p className="mt-3 text-sm text-[var(--text-muted)] sm:text-base">
            Forgiving search across roadmaps, free courses, technical handbooks, GitHub repositories, and developer tools.
          </p>
        </Reveal>

        {/* Category Pill Tabs */}
        <div className="mt-8">
          <div className="mask-scroll-x scrollbar-none flex justify-start gap-1.5 overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-sm">
            {CATEGORY_TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onCategoryChange(tab.id as 'all' | ResourceCategory)}
                  aria-pressed={isActive}
                  className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-[13px] ${
                    isActive
                      ? 'bg-[var(--primary)] text-[var(--primary-fg)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-card sm:p-5">
          <div className="grid gap-3 md:grid-cols-12 md:items-center">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search (e.g. ts, k8s, handbook, api, rust)..."
                aria-label="Search resources"
                className="input-shell pl-10 pr-9"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)]"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="md:col-span-3">
              <div className="relative flex items-center">
                <Filter className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--text-muted)]" />
                <select
                  value={languageFilter}
                  onChange={(e) => onLanguageChange(e.target.value as LanguageFilter)}
                  aria-label="Filter by language or stack"
                  className="input-shell appearance-none pl-8 pr-8 font-medium"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang === 'All' ? 'All Stacks' : lang}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="md:col-span-2">
              <select
                value={levelFilter}
                onChange={(e) => onLevelChange(e.target.value as LevelFilter)}
                aria-label="Filter by difficulty level"
                className="input-shell font-medium"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
                aria-label="Sort resources"
                className="input-shell font-medium"
              >
                <option value="popular">Featured First</option>
                <option value="az">Name (A–Z)</option>
                <option value="newest">Custom Added</option>
              </select>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSavedOnlyChange(!savedOnly)}
                className={`tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  savedOnly
                    ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                    : 'border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : ''}`} />
                <span className="tabular-nums">Saved Only ({savedIds.length})</span>
              </button>

              <span className="px-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Stack
              </span>
              {QUICK_LANGUAGES.map((quickLang) => (
                <button
                  key={quickLang}
                  type="button"
                  aria-pressed={languageFilter === quickLang}
                  onClick={() =>
                    onLanguageChange(languageFilter === quickLang ? 'All' : quickLang)
                  }
                  className={`tactile-btn inline-flex whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium ${
                    languageFilter === quickLang
                      ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                      : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                  }`}
                >
                  {quickLang}
                </button>
              ))}

              <span className="px-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Level
              </span>
              {LEVELS.map((level) => (
                <button
                  key={level}
                  type="button"
                  aria-pressed={levelFilter === level}
                  onClick={() =>
                    onLevelChange(levelFilter === level && level !== 'All Levels' ? 'All Levels' : level)
                  }
                  className={`tactile-btn inline-flex whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium ${
                    levelFilter === level
                      ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                      : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                  }`}
                >
                  {level}
                </button>
              ))}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <p className="text-xs font-medium tabular-nums text-[var(--text-muted)]">
              Showing <span className="font-semibold text-[var(--text)]">{visibleResources.length}</span> of{' '}
              {resources.length} {resources.length === 1 ? 'resource' : 'resources'}
            </p>
          </div>
        </div>

        {/* Recently Viewed Strip */}
        {recentlyViewed.length > 0 && (
          <div className="mt-4 flex items-center gap-3 overflow-x-auto pb-1">
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
              <History className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Recently viewed:</span>
            </span>
            <div className="mask-scroll-x flex items-center gap-2 overflow-x-auto px-1">
              {recentlyViewed.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectResource(item)}
                  className="tactile-btn shrink-0 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                >
                  {String(item.title ?? '').trim() || 'Untitled resource'}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Resource Cards */}
        {isLoading ? (
          <div
            className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
            aria-label="Loading resources"
            aria-busy="true"
          >
            {SKELETON_CARDS.map((_, index) => (
              <div
                key={index}
                className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex gap-2">
                    <div className="skeleton h-6 w-24 rounded-md" />
                    <div className="skeleton h-6 w-16 rounded-md" />
                  </div>
                  <div className="skeleton h-8 w-8 rounded-lg" />
                </div>
                <div className="skeleton mt-4 h-5 w-4/5 rounded-lg" />
                <div className="skeleton mt-2 h-4 w-full rounded-lg" />
                <div className="skeleton mt-2 h-4 w-2/3 rounded-lg" />
                <div className="mt-4 flex gap-2">
                  <div className="skeleton h-6 w-16 rounded-md" />
                  <div className="skeleton h-6 w-20 rounded-md" />
                  <div className="skeleton h-6 w-14 rounded-md" />
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-4">
                  <div className="skeleton h-4 w-28 rounded-lg" />
                  <div className="flex gap-2">
                    <div className="skeleton h-7 w-16 rounded-lg" />
                    <div className="skeleton h-7 w-16 rounded-lg" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : resources.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-14 text-center">
            <p className="text-base font-bold text-[var(--text)]">No matching resources found</p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--text-muted)]">
              Try clearing a filter, searching a stack alias (like &ldquo;ts&rdquo; or &ldquo;k8s&rdquo;), or resetting all filters.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="tactile-btn mt-5 inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-fg)] hover:opacity-90"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset All Filters</span>
            </button>
          </div>
        ) : (
          <div className="spatial-stage mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {sectionedResources.map((item, index) => {
              const isSaved = savedIds.includes(item.id);
              const meta = CATEGORY_META[item.category];
              const CategoryIcon = meta.icon;
              const showLevelHeading = sectionedResources[index - 1]?.level !== item.level;
              return (
                <Fragment key={item.id}>
                  {showLevelHeading && (
                    <div className="col-span-full flex items-end justify-between border-b border-[var(--border)] pb-2 pt-4">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                          Learning level
                        </p>
                        <h3 className="mt-1 font-display text-lg font-bold text-[var(--text)]">
                          {item.level === 'All Levels' ? 'All-level resources' : `${item.level} resources`}
                        </h3>
                      </div>
                      <span className="text-xs font-medium tabular-nums text-[var(--text-muted)]">
                        {sectionedResources.filter((resource) => resource.level === item.level).length} items
                      </span>
                    </div>
                  )}
                  <div className="card-enter" style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}>
                    <TiltCard className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-card transition hover:border-[var(--border-strong)]">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                              <CategoryIcon className="h-3 w-3 text-[var(--accent)]" />
                              {meta.label}
                            </span>
                            <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                              {item.badge}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => onToggleSave(item.id)}
                            aria-label={isSaved ? `Remove ${item.title} from saved` : `Save ${item.title}`}
                            className={`tactile-btn inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                              isSaved
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
                            }`}
                          >
                            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                          </button>
                        </div>

                        <h3
                          onClick={() => onSelectResource(item)}
                          className="mt-4 cursor-pointer font-display text-base font-bold leading-snug text-[var(--text)] transition-colors group-hover:text-[var(--accent)]"
                        >
                          {String(item.title ?? '').trim() || String(item.subtitle ?? '').trim() || 'Untitled resource'}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--text-muted)]">
                          {item.subtitle}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-1.5">
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${levelIndicatorClass(item.level)}`}
                          >
                            {item.level}
                          </span>
                          {item.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-3.5">
                        <div className="flex items-center gap-2 text-xs font-medium tabular-nums text-[var(--text-muted)]">
                          <span className="font-semibold text-[var(--text-secondary)]">{item.language}</span>
                          <span>·</span>
                          <span className="font-mono">{item.metric}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectResource(item)}
                            className="whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                          >
                            Details
                          </button>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onVisitResource(item)}
                            className="tactile-btn inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-[var(--primary-fg)] transition hover:opacity-90"
                          >
                            <span>Visit</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    </TiltCard>
                  </div>
                </Fragment>
              );
            })}
          </div>
        )}

        {!isLoading && visibleResources.length < resources.length && (
          <div className="mt-8 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + RESOURCE_PAGE_SIZE)}
              className="tactile-btn rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 py-2.5 text-sm font-semibold text-[var(--text)] shadow-sm transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
            >
              Show more resources
            </button>
            <span className="text-xs text-[var(--text-muted)]">
              {resources.length - visibleResources.length} more to explore
            </span>
          </div>
        )}

        {hasActiveFilters && (
          <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 mx-auto mt-8 flex w-fit max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)]/95 px-4 py-2 shadow-float backdrop-blur-xl md:bottom-4">
            <span className="whitespace-nowrap text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
              {resources.length} matches
            </span>
            <span className="h-4 w-px bg-[var(--border)]" />
            <button
              type="button"
              onClick={onOpenSavedDrawer}
              className="whitespace-nowrap rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-semibold text-[var(--primary-fg)] hover:opacity-90"
            >
              Open Saved ({savedIds.length})
            </button>
            <button
              type="button"
              onClick={onResetFilters}
              className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              Clear
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
