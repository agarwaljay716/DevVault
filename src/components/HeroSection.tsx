import { FormEvent, Suspense, lazy, useRef } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Code2,
  Compass,
  GitFork,
  Layers,
  Search,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { DevResource, ResourceCategory } from '../types/devvault';
import { OdometerNumber } from './OdometerNumber';
import { HeroFallback } from './three/HeroFallback';
import { Magnetic } from './motion/Magnetic';
import { Reveal } from './motion/Reveal';
import { useCanRender3D } from '../hooks/useCanRender3D';

const VaultScene = lazy(() => import('./three/VaultScene'));

interface HeroSectionProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onExploreSubmit: () => void;
  totalResources: number;
  featuredResources: DevResource[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onSelectRoadmap: (roadmapId: string) => void;
  onSelectCategory: (category: ResourceCategory) => void;
}

const TRUST_STACKS = [
  'TypeScript & React',
  'Python & AI',
  'Java & JVM',
  'C++ Systems',
  'Rust Systems',
  'Go Cloud',
  'Docker & Kubernetes',
  'Open-Source Handbooks',
];

const HERO_TRACKS = [
  { id: 'ts-react', label: 'TypeScript', count: '4 stages', icon: Code2 },
  { id: 'python-ai', label: 'Python', count: '4 stages', icon: Sparkles },
  { id: 'go-backend', label: 'Go', count: '4 stages', icon: Layers },
  { id: 'rust-systems', label: 'Rust', count: '4 stages', icon: Terminal },
  { id: 'java', label: 'Java', count: '4 stages', icon: Code2 },
  { id: 'cpp', label: 'C++', count: '4 stages', icon: Terminal },
  { id: 'dsa', label: 'DSA', count: '5 stages', icon: Layers },
];

const QUICK_CATEGORIES: { id: ResourceCategory; label: string; icon: typeof Compass }[] = [
  { id: 'dev-tool', label: 'Dev Tools', icon: Wrench },
  { id: 'github-repo', label: 'GitHub Repos', icon: GitFork },
  { id: 'handbook', label: 'Books & Notes', icon: BookMarked },
  { id: 'course-docs', label: 'Courses & Docs', icon: BookOpen },
];

export function HeroSection({
  searchQuery,
  onSearchChange,
  onExploreSubmit,
  totalResources,
  featuredResources,
  savedIds,
  onToggleSave,
  onSelectRoadmap,
  onSelectCategory,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const canRender3D = useCanRender3D();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const visualY = useTransform(scrollYProgress, [0, 1], ['0%', '16%']);
  const visualOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.35]);
  const visualStyle = prefersReducedMotion ? undefined : { y: visualY, opacity: visualOpacity };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onExploreSubmit();
  };

  return (
    <section id="top" ref={sectionRef} className="px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="hero-shell overflow-hidden rounded-[28px] p-5 sm:rounded-[36px] sm:p-8 lg:p-10 xl:p-12">
          <div className="hero-grid-overlay" aria-hidden="true" />
          <div className="relative grid items-center gap-8 lg:grid-cols-12 lg:gap-6">
            {/* Left Column */}
            <motion.div
              className="lg:col-span-6"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-white/[0.06] px-3.5 py-1.5 text-xs font-bold text-cyan-100 backdrop-blur-md">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-300" />
                </span>
                <span>
                  <OdometerNumber value={totalResources} />+ curated resources · live index
                </span>
              </div>

              <h1 className="text-balance font-display text-4xl font-bold leading-[1.04] tracking-[-0.035em] text-white sm:text-5xl xl:text-[3.7rem]">
                Every developer resource.
                <span className="mt-1 block text-gradient">One intelligent vault.</span>
              </h1>

              <p className="mt-5 max-w-xl text-sm font-medium leading-relaxed text-slate-300 sm:text-base">
                Stop losing your best documentation tabs. Discover handbooks, free university
                courses, GitHub repositories, and dev tools — organized, searchable, and ready
                to save.
              </p>

              {/* Primary Search */}
              <form
                onSubmit={handleSubmit}
                className="mt-7 flex max-w-xl flex-col gap-2 rounded-2xl border border-white/15 bg-white/[0.07] p-2 shadow-[0_20px_60px_-24px_rgba(34,211,238,0.45)] backdrop-blur-xl sm:flex-row sm:items-center sm:rounded-full"
                role="search"
              >
                <div className="flex flex-1 items-center gap-2.5 px-3 py-1.5 sm:py-0">
                  <Search className="h-4 w-4 shrink-0 text-cyan-300" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Try 'ts', 'k8s', 'handbook', 'api'..."
                    className="w-full bg-transparent text-sm font-medium text-white placeholder:text-slate-400 focus:outline-none"
                    aria-label="Search developer resources"
                  />
                </div>
                <Magnetic className="shrink-0" strength={4}>
                  <button
                    type="submit"
                    className="tactile-btn inline-flex w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-400 px-5 py-2.5 text-sm font-bold text-white shadow-[0_12px_32px_-8px_rgba(34,211,238,0.7)] hover:brightness-110 sm:w-auto sm:rounded-full"
                  >
                    <span>Explore Vault</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </Magnetic>
              </form>

              {/* Quick categories */}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  Jump to
                </span>
                {QUICK_CATEGORIES.map((category) => {
                  const Icon = category.icon;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => onSelectCategory(category.id)}
                      className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-300/40 hover:bg-cyan-300/10 hover:text-white"
                    >
                      <Icon className="h-3.5 w-3.5 text-cyan-300" />
                      <span>{category.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-cyan-300" />
                  100% Free &amp; Curated
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-cyan-300" />
                  Roadmaps &amp; Handbooks
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-cyan-300" />
                  Save, Sync &amp; Export
                </span>
              </div>
            </motion.div>

            {/* Right Column: 3D Vault Visual */}
            <motion.div
              className="relative lg:col-span-6"
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            >
              <motion.div
                className="hero-visual relative h-[320px] overflow-hidden rounded-[24px] border border-white/10 bg-[#060b1a]/60 sm:h-[400px] lg:h-[500px]"
                style={visualStyle}
              >
                <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle_at_50%_50%,transparent_45%,rgba(5,8,20,0.55)_100%)]" />
                <div className="absolute inset-0">
                  {canRender3D ? (
                    <Suspense fallback={<HeroFallback />}>
                      <VaultScene />
                    </Suspense>
                  ) : (
                    <HeroFallback />
                  )}
                </div>

                {/* HUD overlays */}
                <div className="pointer-events-none absolute left-4 top-4 z-20 hidden items-center gap-2 rounded-full border border-white/10 bg-slate-950/60 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-200 backdrop-blur-md sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Vault core · live
                </div>
                <div className="pointer-events-none absolute right-4 top-4 z-20 hidden rounded-full border border-white/10 bg-slate-950/60 px-3 py-1.5 font-mono text-[11px] font-semibold text-slate-300 backdrop-blur-md sm:block">
                  6 categories
                </div>
                <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-20 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/65 px-4 py-3 backdrop-blur-md">
                  <div>
                    <p className="text-xs font-bold text-white">Spatial Knowledge Vault</p>
                    <p className="text-[11px] font-medium text-slate-400">
                      Handbooks · Repos · Courses · Tools
                    </p>
                  </div>
                  <ClusterDots />
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* Command Center Cards */}
        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <Reveal className="lg:col-span-8">
            <div className="glass-card h-full rounded-[24px] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold text-ink-950 dark:text-white sm:text-lg">
                    Interactive Language Tracks
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-ink-500 dark:text-slate-400">
                    Jump straight to a step-by-step roadmap
                  </p>
                </div>
                <a
                  href="#roadmaps"
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-bold text-vault-blue hover:underline dark:text-cyan-300"
                >
                  <span>All tracks</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {HERO_TRACKS.map((track) => {
                  const Icon = track.icon;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => onSelectRoadmap(track.id)}
                      className="tactile-btn group flex flex-col items-center rounded-2xl border border-transparent p-2.5 text-center transition-colors hover:border-vault-blue/20 hover:bg-vault-blue/[0.06] dark:hover:border-cyan-300/20 dark:hover:bg-cyan-300/[0.07]"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-vault-blue to-vault-indigo text-white shadow-pill transition-transform group-hover:scale-105 dark:from-blue-500 dark:to-cyan-500">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="mt-2 text-xs font-bold text-ink-900 dark:text-white">
                        {track.label}
                      </span>
                      <span className="text-[11px] font-medium text-ink-500 tabular-nums dark:text-slate-400">
                        {track.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Reveal>

          <Reveal className="lg:col-span-4" delay={0.08}>
            <div className="glass-card h-full rounded-[24px] p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-ink-500 dark:text-slate-400">
                  Featured in Vault
                </h3>
                <Sparkles className="h-4 w-4 text-vault-blue dark:text-cyan-300" />
              </div>
              <div className="space-y-2.5">
                {featuredResources.slice(0, 2).map((item) => {
                  const isSaved = savedIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-900/[0.06] bg-white/70 px-3 py-2.5 dark:border-white/10 dark:bg-white/[0.04]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-ink-950 dark:text-white">
                          {item.title}
                        </p>
                        <p className="truncate text-[11px] font-medium text-ink-500 tabular-nums dark:text-slate-400">
                          {item.language} · {item.metric}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSave(item.id)}
                        className={`tactile-btn inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                          isSaved
                            ? 'bg-vault-blue text-white dark:bg-cyan-500 dark:text-slate-950'
                            : 'bg-slate-100 text-ink-700 hover:bg-vault-soft hover:text-vault-blue dark:bg-white/10 dark:text-slate-200 dark:hover:bg-cyan-300/15 dark:hover:text-cyan-200'
                        }`}
                      >
                        <Bookmark className={`h-3 w-3 ${isSaved ? 'fill-current' : ''}`} />
                        <span>{isSaved ? 'Saved' : 'Save'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </Reveal>
        </div>

        {/* Trust Strip */}
        <div className="py-7 text-center sm:py-9">
          <p className="text-xs font-semibold tracking-wide text-ink-500 dark:text-slate-400 sm:text-sm">
            Built for self-taught devs, CS students &amp; engineering teams
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 sm:gap-x-10">
            {TRUST_STACKS.map((stack) => (
              <div
                key={stack}
                className="inline-flex items-center gap-2 text-xs font-bold text-ink-900/85 dark:text-slate-200 sm:text-sm"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-vault-blue dark:bg-cyan-400" />
                <span>{stack}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ClusterDots() {
  const colors = ['#38bdf8', '#818cf8', '#c084fc', '#34d399', '#fbbf24', '#60a5fa'];
  return (
    <div className="flex -space-x-1.5" aria-hidden="true">
      {colors.map((color) => (
        <span
          key={color}
          className="h-5 w-5 rounded-full border-2 border-slate-950"
          style={{ backgroundColor: color }}
        />
      ))}
      <span className="ml-3 inline-flex items-center gap-1 text-[11px] font-bold text-slate-300">
        <ArrowUpRight className="h-3 w-3" />
        live
      </span>
    </div>
  );
}
