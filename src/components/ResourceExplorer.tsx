import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookMarked,
  BookOpen,
  Binary,
  Bookmark,
  Compass,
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
} from '../types/devvault';

interface ResourceExplorerProps {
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

const CATEGORY_LABEL: Record<ResourceCategory, string> = {
  roadmap: 'Roadmap',
  'course-docs': 'Course & Docs',
  handbook: 'Book & Notes',
  'github-repo': 'GitHub Repo',
  'dev-tool': 'Dev Tool',
  dsa: 'DSA & Algorithms',
};

export function ResourceExplorer({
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
  const hasActiveFilters =
    activeCategory !== 'all' ||
    searchQuery.trim() !== '' ||
    languageFilter !== 'All' ||
    levelFilter !== 'All Levels' ||
    savedOnly;

  return (
    <section id="explorer" className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Section Heading */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-balance text-3xl font-extrabold tracking-[-0.03em] text-ink-950 dark:text-white sm:text-4xl">
            Discover <span className="text-vault-blue dark:text-sky-400">Curated</span>{' '}
            Resources
          </h2>
          <p className="mt-2.5 text-sm font-medium text-ink-600 dark:text-slate-300 sm:text-base">
            Forgiving search across roadmaps, free university courses, handbooks, GitHub
            repositories, and dev tools.
          </p>
        </div>

        {/* Underline Category Tabs with Masked Scroll Edges */}
        <div className="mt-8 border-b border-slate-200 dark:border-white/10">
          <div className="mask-scroll-x -mb-px flex gap-2 overflow-x-auto px-2 sm:justify-center sm:gap-6">
            {CATEGORY_TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onCategoryChange(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-3.5 text-sm font-semibold transition-all ${
                    isActive
                      ? 'border-vault-blue text-ink-950 dark:text-white'
                      : 'border-transparent text-ink-500 hover:border-slate-300 hover:text-ink-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? 'text-vault-blue dark:text-sky-400' : 'text-ink-400'
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter & Forgiving Search Bar */}
        <div className="spatial-panel mt-6 rounded-[24px] p-4">
          <div className="grid gap-3 md:grid-cols-12 md:items-center">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search (e.g. ts, k8s, handbook, api, rust)..."
                className="w-full rounded-xl border border-slate-900/10 bg-white py-2.5 pl-10 pr-9 text-sm font-medium text-ink-900 placeholder:text-ink-400 focus:border-vault-blue focus:outline-none dark:border-white/15 dark:bg-slate-900 dark:text-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700 dark:hover:text-white"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="md:col-span-3">
              <div className="relative flex items-center">
                <Filter className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-ink-400" />
                <select
                  value={languageFilter}
                  onChange={(e) => onLanguageChange(e.target.value as LanguageFilter)}
                  aria-label="Filter by language or stack"
                  className="w-full appearance-none rounded-xl border border-slate-900/10 bg-white py-2.5 pl-8 pr-8 text-sm font-semibold text-ink-700 focus:border-vault-blue focus:outline-none dark:border-white/15 dark:bg-slate-900 dark:text-slate-200"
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
                className="w-full rounded-xl border border-slate-900/10 bg-white px-3 py-2.5 text-sm font-semibold text-ink-700 focus:border-vault-blue focus:outline-none dark:border-white/15 dark:bg-slate-900 dark:text-slate-200"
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
                className="w-full rounded-xl border border-slate-900/10 bg-white px-3 py-2.5 text-sm font-semibold text-ink-700 focus:border-vault-blue focus:outline-none dark:border-white/15 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="popular">Featured First</option>
                <option value="az">Name (A–Z)</option>
                <option value="newest">Custom Added</option>
              </select>
            </div>
          </div>

          {/* Quick Stack Pills + Saved Only Toggle */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSavedOnlyChange(!savedOnly)}
                className={`tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  savedOnly
                    ? 'bg-vault-blue text-white shadow-sm'
                    : 'border border-slate-900/10 bg-white text-ink-700 hover:border-vault-blue/40 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? 'fill-white' : ''}`} />
                <span className="tabular-nums">Saved Only ({savedIds.length})</span>
              </button>

              <span className="px-1 text-[11px] font-bold uppercase tracking-wide text-ink-400">
                Languages
              </span>
              {QUICK_LANGUAGES.map((quickLang) => (
                  <button
                    key={quickLang}
                    type="button"
                    aria-pressed={languageFilter === quickLang}
                    onClick={() =>
                      onLanguageChange(languageFilter === quickLang ? 'All' : quickLang)
                    }
                    className={`tactile-btn inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
                      languageFilter === quickLang
                        ? 'bg-ink-950 text-white dark:bg-vault-blue'
                        : 'border border-slate-900/10 bg-white text-ink-600 hover:bg-slate-100 dark:border-white/15 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {quickLang}
                  </button>
              ))}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold text-vault-blue hover:bg-vault-ice dark:text-sky-300 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <p className="text-xs font-semibold text-ink-500 tabular-nums dark:text-slate-400">
              Showing <span className="font-bold text-ink-950 dark:text-white">{visibleResources.length}</span>{' '}
              of {resources.length} {resources.length === 1 ? 'resource' : 'resources'}
            </p>
          </div>
        </div>

        {/* Recently Viewed Strip */}
        {recentlyViewed.length > 0 && (
          <div className="mt-5 flex items-center gap-3 overflow-x-auto pb-1">
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-ink-500 dark:text-slate-400">
              <History className="h-3.5 w-3.5 text-vault-blue" />
              <span>Recently viewed:</span>
            </span>
            <div className="mask-scroll-x flex items-center gap-2 overflow-x-auto px-1">
              {recentlyViewed.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectResource(item)}
                  className="tactile-btn shrink-0 whitespace-nowrap rounded-full border border-slate-900/10 bg-white px-3 py-1 text-xs font-semibold text-ink-700 hover:border-vault-blue/40 hover:text-vault-blue dark:border-white/15 dark:bg-slate-900 dark:text-slate-200"
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Resource Cards Grid (Spatial 3D Tilt + Concentric Radius) */}
        {resources.length === 0 ? (
          <div className="spatial-panel mt-8 rounded-[28px] px-6 py-14 text-center">
            <p className="text-base font-bold text-ink-950 dark:text-white">
              No matching resources found
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-sm font-medium text-ink-500 dark:text-slate-400">
              Try clearing a filter, searching a stack alias (like &ldquo;ts&rdquo; or
              &ldquo;k8s&rdquo;), or resetting all filters.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="tactile-btn mt-5 inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-vault-blue px-5 py-2.5 text-sm font-semibold text-white shadow-pill hover:bg-vault-indigo"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset All Filters</span>
            </button>
          </div>
        ) : (
          <div className="spatial-stage mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visibleResources.map((item) => {
              const isSaved = savedIds.includes(item.id);
              return (
                <article
                  key={item.id}
                  className="spatial-tilt glass-card group flex flex-col justify-between rounded-[24px] p-5"
                >
                  <div>
                    {/* Top Row: Category Badge + Save Button */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.accentBg} ${item.accentText} dark:bg-vault-blue/20 dark:text-sky-300`}
                        >
                          {CATEGORY_LABEL[item.category]}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-ink-700 dark:bg-slate-800 dark:text-slate-300">
                          {item.badge}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleSave(item.id)}
                        aria-label={isSaved ? `Remove ${item.title} from saved` : `Save ${item.title}`}
                        className={`tactile-btn inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                          isSaved
                            ? 'border-vault-blue bg-vault-blue text-white shadow-sm'
                            : 'border-slate-900/10 bg-white text-ink-500 hover:border-vault-blue/40 hover:text-vault-blue dark:border-white/15 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-white' : ''}`} />
                      </button>
                    </div>

                    {/* Title & Subtitle */}
                    <h3
                      onClick={() => onSelectResource(item)}
                      className="mt-4 cursor-pointer text-base font-bold leading-snug text-ink-950 transition-colors group-hover:text-vault-blue dark:text-white dark:group-hover:text-sky-300"
                    >
                      {item.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm font-medium leading-relaxed text-ink-600 dark:text-slate-300">
                      {item.subtitle}
                    </p>

                    {/* Tags */}
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {item.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-lg bg-slate-50 px-2 py-1 text-xs font-semibold text-ink-600 ring-1 ring-slate-900/[0.06] dark:bg-slate-800/80 dark:text-slate-300 dark:ring-white/10"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="mt-5 flex items-center justify-between border-t border-slate-900/[0.06] pt-3.5 dark:border-white/10">
                    <div className="flex items-center gap-2 text-xs font-semibold text-ink-500 tabular-nums dark:text-slate-400">
                      <span className="font-bold text-ink-800 dark:text-slate-200">
                        {item.language}
                      </span>
                      <span>•</span>
                      <span className="font-mono">{item.metric}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectResource(item)}
                        className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold text-ink-600 transition-colors hover:bg-slate-100 hover:text-ink-950 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Details
                      </button>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onVisitResource(item)}
                        className="tactile-btn inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-vault-blue px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-vault-indigo"
                      >
                        <span>Visit</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {visibleResources.length < resources.length && (
          <div className="mt-8 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + RESOURCE_PAGE_SIZE)}
              className="tactile-btn rounded-full border border-vault-blue/20 bg-white px-6 py-3 text-sm font-bold text-vault-blue shadow-sm transition hover:border-vault-blue/50 hover:bg-vault-soft dark:border-sky-400/25 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-800"
            >
              Show more resources
            </button>
            <span className="text-xs font-medium text-ink-500 dark:text-slate-400">
              {resources.length - visibleResources.length} more to explore
            </span>
          </div>
        )}

        {/* Sticky Contextual Action Bar when filters or saved view active */}
        {hasActiveFilters && (
          <div className="sticky bottom-4 z-30 mx-auto mt-8 flex w-fit max-w-full items-center gap-2 rounded-full border border-white/80 bg-white/90 px-4 py-2 shadow-float backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/90">
            <span className="whitespace-nowrap text-xs font-bold text-ink-700 tabular-nums dark:text-slate-200">
              {resources.length} matches
            </span>
            <span className="h-4 w-px bg-slate-200 dark:bg-white/15" />
            <button
              type="button"
              onClick={onOpenSavedDrawer}
              className="whitespace-nowrap rounded-full bg-vault-soft px-3 py-1 text-xs font-bold text-vault-blue hover:bg-vault-ice dark:bg-vault-blue/20 dark:text-sky-300"
            >
              Open Saved ({savedIds.length})
            </button>
            <button
              type="button"
              onClick={onResetFilters}
              className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold text-ink-600 hover:text-ink-950 dark:text-slate-300 dark:hover:text-white"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
