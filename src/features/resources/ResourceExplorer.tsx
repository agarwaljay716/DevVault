import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookMarked,
  BookOpen,
  Binary,
  Bookmark,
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
import { Fragment } from 'react';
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
  { id: 'ai-ml', label: 'AI & Machine Learning', icon: BrainCircuit },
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

const CATEGORY_META: Record<
  ResourceCategory,
  { label: string; icon: typeof Compass; accent: string; chip: string; bar: string }
> = {
  roadmap: {
    label: 'Roadmap',
    icon: Compass,
    accent: 'text-[#4B5563] dark:text-[#2A2F36] dark:text-[#D1D5DB]',
    chip: 'bg-[#0F1115] dark:bg-[#F3F4F6] text-[#2A2F36] dark:bg-[#D1D5DB]/10 dark:text-[#F3F4F6]',
    bar: 'from-[#4B5563] to-[#2A2F36]',
  },
  'course-docs': {
    label: 'Course & Docs',
    icon: BookOpen,
    accent: 'text-[#4B5563] dark:text-[#2A2F36] dark:text-[#D1D5DB]',
    chip: 'bg-[#0F1115] dark:bg-[#F3F4F6] text-[#2A2F36] dark:bg-[#F3F4F6]0/15 dark:text-[#F3F4F6]',
    bar: 'from-[#4B5563] to-[#2A2F36]',
  },
  handbook: {
    label: 'Book & Notes',
    icon: BookMarked,
    accent: 'text-[#4B5563] dark:text-[#2A2F36] dark:text-[#D1D5DB]',
    chip: 'bg-[#0F1115] dark:bg-[#F3F4F6] text-[#2A2F36] dark:bg-[#D1D5DB]/10 dark:text-[#F3F4F6]',
    bar: 'from-[#4B5563] to-[#2A2F36]',
  },
  'github-repo': {
    label: 'GitHub Repo',
    icon: GitFork,
    accent: 'text-[#4B5563] dark:text-[#2A2F36] dark:text-[#D1D5DB]',
    chip: 'bg-[#0F1115] dark:bg-[#F3F4F6] text-[#2A2F36] dark:bg-[#F3F4F6]0/15 dark:text-[#2A2F36] dark:text-[#D1D5DB]',
    bar: 'from-[#4B5563] to-[#4B5563]',
  },
  'dev-tool': {
    label: 'Dev Tool',
    icon: Wrench,
    accent: 'text-[#4B5563] dark:text-[#2A2F36] dark:text-[#D1D5DB]',
    chip: 'bg-[#0F1115] dark:bg-[#F3F4F6] text-[#2A2F36] dark:bg-[#D1D5DB]/10 dark:text-[#2A2F36] dark:text-[#D1D5DB]',
    bar: 'from-[#9CA3AF] to-[#4B5563]',
  },
  'ai-ml': {
    label: 'AI & Machine Learning',
    icon: BrainCircuit,
    accent: 'text-[#333333] dark:text-[#D0D0D0]',
    chip: 'bg-[#F0F0F0] text-[#333333] dark:bg-[#222222] dark:text-[#D0D0D0]',
    bar: 'from-[#555555] to-[#333333]',
  },
  'web-dev': {
    label: 'Web Development',
    icon: ArrowUpRight,
    accent: 'text-[#333333] dark:text-[#D0D0D0]',
    chip: 'bg-[#F0F0F0] text-[#333333] dark:bg-[#222222] dark:text-[#D0D0D0]',
    bar: 'from-[#555555] to-[#333333]',
  },
  'iot-embedded': {
    label: 'IoT & Embedded',
    icon: Cpu,
    accent: 'text-[#333333] dark:text-[#D0D0D0]',
    chip: 'bg-[#F0F0F0] text-[#333333] dark:bg-[#222222] dark:text-[#D0D0D0]',
    bar: 'from-[#555555] to-[#333333]',
  },
  dsa: {
    label: 'DSA & Algorithms',
    icon: Binary,
    accent: 'text-rose-600 dark:text-rose-300',
    chip: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-200',
    bar: 'from-[#4B5563] to-[#2A2F36]',
  },
};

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
    return order[a.level] - order[b.level]
      || Number(Boolean(b.featured)) - Number(Boolean(a.featured))
      || a.title.localeCompare(b.title);
  });
  const hasActiveFilters =
    activeCategory !== 'all' ||
    searchQuery.trim() !== '' ||
    languageFilter !== 'All' ||
    levelFilter !== 'All Levels' ||
    savedOnly;

  return (
    <section id="explorer" className="relative bg-transparent px-4 py-14 sm:px-6 sm:py-20 lg:px-8 dark:bg-[#191D23]">
      <div className="mx-auto max-w-7xl">
        {/* Section Heading */}
        <Reveal className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#9CA3AF] dark:border-[#4B5563]/15 bg-[#0F1115] text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115] px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#2A2F36] dark:border-[#9CA3AF]/20 dark:bg-[#D1D5DB]/10 dark:text-[#F3F4F6]">
            <Sparkles className="h-3.5 w-3.5" />
            Resource explorer
          </div>
          <h2 className="mt-4 text-balance font-display text-3xl font-bold tracking-[-0.03em] text-ink-950 dark:text-white sm:text-4xl">
            Discover <span className="text-dv-text dark:text-dv-text-dark">curated</span> resources
          </h2>
          <p className="mt-3 text-sm font-medium text-ink-600 dark:text-slate-300 sm:text-base">
            Forgiving search across roadmaps, free university courses, handbooks, GitHub
            repositories, and dev tools.
          </p>
        </Reveal>

        {/* Category Pill Tabs */}
        <div className="mt-8">
          <div className="scrollbar-none flex justify-start gap-1.5 overflow-x-auto rounded-2xl border border-slate-900/[0.06] bg-white/70 p-1.5 shadow-sm backdrop-blur-md dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-[#0F1115]/[0.03] dark:bg-white/[0.04]">
            {CATEGORY_TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onCategoryChange(tab.id as 'all' | ResourceCategory)}
                  aria-pressed={isActive}
                  className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all sm:text-sm ${
                    isActive
                      ? 'bg-[#0F1115] dark:bg-[#F3F4F6] text-white shadow-none dark:from-[#D1D5DB] dark:to-[#9CA3AF] dark:text-[#0F1115]'
                      : 'text-ink-600 hover:bg-slate-100 hover:text-ink-950 dark:text-slate-300 dark:hover:bg-[#0F1115]/[0.05] dark:bg-white/[0.06] dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter & Forgiving Search Bar */}
        <div className="spatial-panel mt-5 rounded-[24px] p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-12 md:items-center">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400 dark:text-[#2A2F36] dark:text-[#D1D5DB]/70" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search (e.g. ts, k8s, handbook, api, rust)..."
                className="w-full rounded-xl border border-slate-900/10 bg-white py-2.5 pl-10 pr-9 text-sm font-medium text-ink-900 placeholder:text-ink-400 focus:border-[#9CA3AF] dark:border-[#4B5563] focus:outline-none dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-white/[0.05] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-[#9CA3AF]"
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
                <Filter className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-ink-400 dark:text-[#2A2F36] dark:text-[#D1D5DB]/70" />
                <select
                  value={languageFilter}
                  onChange={(e) => onLanguageChange(e.target.value as LanguageFilter)}
                  aria-label="Filter by language or stack"
                  className="w-full appearance-none rounded-xl border border-slate-900/10 bg-white py-2.5 pl-8 pr-8 text-sm font-semibold text-ink-700 focus:border-[#9CA3AF] dark:border-[#4B5563] focus:outline-none dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200 dark:focus:border-[#9CA3AF]"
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
                className="w-full rounded-xl border border-slate-900/10 bg-white px-3 py-2.5 text-sm font-semibold text-ink-700 focus:border-[#9CA3AF] dark:border-[#4B5563] focus:outline-none dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200 dark:focus:border-[#9CA3AF]"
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
                className="w-full rounded-xl border border-slate-900/10 bg-white px-3 py-2.5 text-sm font-semibold text-ink-700 focus:border-[#9CA3AF] dark:border-[#4B5563] focus:outline-none dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200 dark:focus:border-[#9CA3AF]"
              >
                <option value="popular">Featured First</option>
                <option value="az">Name (Aâ€œZ)</option>
                <option value="newest">Custom Added</option>
              </select>
            </div>
          </div>

          {/* Quick Stack Pills + Saved Only Toggle */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-900/[0.05] pt-3 dark:border-white/[0.07]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSavedOnlyChange(!savedOnly)}
                className={`tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  savedOnly
                    ? 'bg-[#0F1115] dark:bg-[#F3F4F6] text-white shadow-sm dark:bg-[#F3F4F6] dark:text-[#0F1115]'
                    : 'border border-slate-900/10 bg-white text-ink-700 hover:border-[#9CA3AF] dark:border-[#4B5563]/40 dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-[#0F1115]/[0.03] dark:bg-white/[0.04] dark:text-slate-200'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : ''}`} />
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
                      ? 'bg-ink-950 text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]'
                      : 'border border-slate-900/10 bg-white text-ink-600 hover:bg-slate-100 dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-[#0F1115]/[0.03] dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-[#2A2F36] dark:hover:bg-white/[0.08]'
                  }`}
                >
                  {quickLang}
                </button>
              ))}

              <span className="px-1 text-[11px] font-bold uppercase tracking-wide text-ink-400">
                Level
              </span>
              {LEVELS.map((level) => (
                <button
                  key={level}
                  type="button"
                  aria-pressed={levelFilter === level}
                  onClick={() => onLevelChange(levelFilter === level && level !== 'All Levels' ? 'All Levels' : level)}
                  className={`tactile-btn inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
                    levelFilter === level
                      ? 'bg-ink-950 text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]'
                      : 'border border-slate-900/10 bg-white text-ink-600 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.08]'
                  }`}
                >
                  {level}
                </button>
              ))}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold text-[#2A2F36] hover:bg-[#0F1115] dark:bg-[#F3F4F6] dark:text-[#2A2F36] dark:text-[#D1D5DB] dark:hover:bg-[#D1D5DB]/10"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <p className="text-xs font-semibold text-ink-500 tabular-nums dark:text-slate-400">
              Showing{' '}
              <span className="font-bold text-ink-950 dark:text-white">
                {visibleResources.length}
              </span>{' '}
              of {resources.length} {resources.length === 1 ? 'resource' : 'resources'}
            </p>
          </div>
        </div>

        {/* Recently Viewed Strip */}
        {recentlyViewed.length > 0 && (
          <div className="mt-5 flex items-center gap-3 overflow-x-auto pb-1">
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-ink-500 dark:text-slate-400">
              <History className="h-3.5 w-3.5 text-[#2A2F36] dark:text-[#2A2F36] dark:text-[#D1D5DB]" />
              <span>Recently viewed:</span>
            </span>
            <div className="mask-scroll-x flex items-center gap-2 overflow-x-auto px-1">
              {recentlyViewed.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectResource(item)}
                  className="tactile-btn shrink-0 whitespace-nowrap rounded-full border border-slate-900/10 bg-white px-3 py-1 text-xs font-semibold text-ink-700 hover:border-[#9CA3AF] dark:border-[#4B5563]/40 hover:text-[#2A2F36] dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-[#0F1115]/[0.03] dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-[#9CA3AF]/40 dark:hover:text-[#0F1115] dark:hover:text-[#F3F4F6]"
                >
                  {String(item.title ?? '').trim() || 'Untitled resource'}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Resource Cards */}
        {isLoading ? (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading resources" aria-busy="true">
            {SKELETON_CARDS.map((_, index) => (
              <div
                key={index}
                className="glass-card flex flex-col rounded-[24px] p-5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex gap-2">
                    <div className="skeleton h-6 w-24 rounded-full" />
                    <div className="skeleton h-6 w-16 rounded-full" />
                  </div>
                  <div className="skeleton h-8 w-8 rounded-full" />
                </div>
                <div className="skeleton mt-4 h-5 w-4/5 rounded-lg" />
                <div className="skeleton mt-2 h-4 w-full rounded-lg" />
                <div className="skeleton mt-2 h-4 w-2/3 rounded-lg" />
                <div className="mt-4 flex gap-2">
                  <div className="skeleton h-6 w-16 rounded-lg" />
                  <div className="skeleton h-6 w-20 rounded-lg" />
                  <div className="skeleton h-6 w-14 rounded-lg" />
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-slate-900/[0.06] pt-4 dark:border-[#0F1115]/10 dark:border-white/10">
                  <div className="skeleton h-4 w-28 rounded-lg" />
                  <div className="flex gap-2">
                    <div className="skeleton h-7 w-16 rounded-full" />
                    <div className="skeleton h-7 w-16 rounded-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : resources.length === 0 ? (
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
              className="tactile-btn mt-5 inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#0F1115] dark:bg-[#F3F4F6] px-5 py-2.5 text-sm font-semibold text-white shadow-none hover:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:bg-[#F3F4F6] dark:text-[#0F1115]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset All Filters</span>
            </button>
          </div>
        ) : (
          <div className="spatial-stage mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {sectionedResources.map((item, index) => {
              const isSaved = savedIds.includes(item.id);
              const meta = CATEGORY_META[item.category];
              const CategoryIcon = meta.icon;
              const showLevelHeading = sectionedResources[index - 1]?.level !== item.level;
              return (
                <Fragment key={item.id}>
                  {showLevelHeading && (
                    <div className="col-span-full flex items-end justify-between border-b border-slate-900/[0.08] pb-2 pt-3 dark:border-white/10">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-500 dark:text-slate-400">
                          Learning level
                        </p>
                        <h3 className="mt-1 text-xl font-extrabold text-ink-950 dark:text-white">
                          {item.level === 'All Levels' ? 'All-level resources' : `${item.level} resources`}
                        </h3>
                      </div>
                      <span className="text-xs font-semibold text-ink-500 dark:text-slate-400">
                        {sectionedResources.filter((resource) => resource.level === item.level).length} items
                      </span>
                    </div>
                  )}
                  <div
                    className="card-enter"
                    style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}
                  >
                  <TiltCard className="glass-card flex h-full flex-col justify-between overflow-hidden rounded-[24px] p-5">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#D5DAE0] bg-[#F2F4F7] px-2.5 py-1 text-xs font-bold text-[#555D67] dark:border-[#343B45] dark:bg-[#292F38] dark:text-[#B3BAC4]"
                          >
                            <CategoryIcon className="h-3.5 w-3.5" />
                            {meta.label}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-ink-700 dark:bg-white/[0.07] dark:text-slate-300">
                            {item.badge}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleSave(item.id)}
                          aria-label={
                            isSaved ? `Remove ${item.title} from saved` : `Save ${item.title}`
                          }
                          className={`tactile-btn inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                            isSaved
                              ? 'border-[#9CA3AF] dark:border-[#4B5563] bg-[#0F1115] dark:bg-[#F3F4F6] text-white shadow-sm dark:border-[#D1D5DB] dark:bg-[#F3F4F6] dark:text-[#0F1115]'
                              : 'border-[#D5DAE0] bg-[#F2F4F7] text-dv-faint dark:text-dv-faint-dark hover:border-[#89919B] hover:text-[#555D67] dark:border-[#343B45] dark:bg-[#292F38] dark:text-[#B3BAC4] dark:hover:border-[#89919B] dark:hover:text-[#F3F4F6]'
                          }`}
                        >
                          <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      <h3
                        onClick={() => onSelectResource(item)}
                        className="mt-4 cursor-pointer text-base font-bold leading-snug text-ink-950 transition-colors group-hover:text-[#2A2F36] dark:text-white dark:group-hover:text-[#0F1115] dark:hover:text-[#F3F4F6]"
                      >
                        {String(item.title ?? '').trim() || String(item.subtitle ?? '').trim() || 'Untitled resource'}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm font-medium leading-relaxed text-ink-600 dark:text-slate-300">
                        {item.subtitle}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        <span className="rounded-lg border border-slate-900/10 bg-slate-100 px-2 py-1 text-xs font-bold text-ink-700 dark:border-white/10 dark:bg-white/[0.08] dark:text-slate-200">
                          {item.level}
                        </span>
                        {item.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-lg bg-slate-50 px-2 py-1 text-xs font-semibold text-ink-600 ring-1 ring-slate-900/[0.06] dark:bg-[#0F1115]/[0.03] dark:bg-white/[0.04] dark:text-slate-300 dark:ring-white/10"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-900/[0.06] pt-3.5 dark:border-[#0F1115]/10 dark:border-white/10">
                      <div className="flex items-center gap-2 text-xs font-semibold text-ink-500 tabular-nums dark:text-slate-400">
                        <span className="font-bold text-ink-800 dark:text-slate-200">
                          {item.language}
                        </span>
                        <span>Â·</span>
                        <span className="font-mono">{item.metric}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectResource(item)}
                          className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold text-ink-600 transition-colors hover:bg-slate-100 hover:text-ink-950 dark:text-slate-300 dark:hover:bg-[#2A2F36] dark:hover:bg-white/[0.07] dark:hover:text-white"
                        >
                          Details
                        </button>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onVisitResource(item)}
                          className="tactile-btn inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#0F1115] dark:bg-[#F3F4F6] px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:bg-[#F3F4F6] dark:text-[#0F1115] dark:hover:bg-[#D1D5DB]"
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
              className="tactile-btn rounded-full border border-[#9CA3AF] dark:border-[#4B5563]/20 bg-white px-6 py-3 text-sm font-bold text-[#2A2F36] shadow-sm transition hover:border-[#9CA3AF] dark:border-[#4B5563]/50 hover:bg-[#0F1115] dark:bg-[#F3F4F6] dark:border-[#9CA3AF]/25 dark:bg-[#0F1115]/[0.03] dark:bg-white/[0.04] dark:text-[#F3F4F6] dark:hover:bg-[#D1D5DB]/10"
            >
              Show more resources
            </button>
            <span className="text-xs font-medium text-ink-500 dark:text-slate-400">
              {resources.length - visibleResources.length} more to explore
            </span>
          </div>
        )}

        {/* Sticky Contextual Action Bar */}
        {hasActiveFilters && (
          <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 mx-auto mt-8 flex w-fit max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-dv-border bg-dv-surface/95 px-4 py-2 shadow-float backdrop-blur-xl dark:border-[#343B45] dark:bg-[#191D23]/95 md:bottom-4">
            <span className="whitespace-nowrap text-xs font-bold text-ink-700 tabular-nums dark:text-slate-200">
              {resources.length} matches
            </span>
            <span className="h-4 w-px bg-slate-200 dark:bg-white/15" />
            <button
              type="button"
              onClick={onOpenSavedDrawer}
              className="whitespace-nowrap rounded-full bg-[#0F1115] text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115] px-3 py-1 text-xs font-bold text-[#2A2F36] hover:bg-[#0F1115] dark:bg-[#F3F4F6] dark:bg-[#D1D5DB]/10 dark:text-[#F3F4F6]"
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




