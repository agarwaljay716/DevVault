import { FormEvent } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckSquare,
  Code2,
  GitBranch,
  Layers,
  Search,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { DevResource } from '../types/devvault';
import { OdometerNumber } from './OdometerNumber';

interface HeroSectionProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onExploreSubmit: () => void;
  totalResources: number;
  featuredResources: DevResource[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onSelectRoadmap: (roadmapId: string) => void;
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

export function HeroSection({
  searchQuery,
  onSearchChange,
  onExploreSubmit,
  totalResources,
  featuredResources,
  savedIds,
  onToggleSave,
  onSelectRoadmap,
}: HeroSectionProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onExploreSubmit();
  };

  return (
    <section id="top" className="px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Main Spatial Pastel Mesh Hero Panel (Concentric outer 36px -> inner 24px/16px) */}
        <div className="hero-mesh relative overflow-hidden rounded-[28px] border border-white/85 p-5 shadow-spatial dark:border-white/10 sm:rounded-[36px] sm:p-10 lg:p-12">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Headline + Search Input + Checkmarks */}
            <div className="lg:col-span-6">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/85 bg-white/80 px-3.5 py-1 text-xs font-bold text-vault-blue shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-slate-900/75 dark:text-sky-300">
                <span className="h-2 w-2 rounded-full bg-vault-blue dark:bg-sky-400" />
                <span>
                  <OdometerNumber value={totalResources} />+ Curated Developer Resources
                </span>
              </div>

              <h1 className="text-balance text-4xl font-extrabold leading-[1.06] tracking-[-0.035em] text-ink-950 dark:text-white sm:text-5xl lg:text-[3.45rem]">
                Ship Smarter with{' '}
                <span className="block text-vault-blue dark:text-sky-400">
                  Spatial Dev
                </span>
                <span className="block">Knowledge</span>
              </h1>

              <p className="mt-4 max-w-lg text-sm font-medium leading-relaxed text-ink-700 dark:text-slate-300 sm:text-base">
                Stop losing your best documentation tabs. Discover roadmaps, free university
                courses, handbooks, GitHub repos, and dev tools — ready to save right now.
              </p>

              {/* Hero Search Input Pill (Single Primary CTA) */}
              <form
                onSubmit={handleSubmit}
                className="mt-6 flex max-w-lg flex-col gap-2 rounded-2xl border border-white/90 bg-white/90 p-2 shadow-float backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/90 sm:flex-row sm:items-center sm:rounded-full"
              >
                <div className="flex flex-1 items-center gap-2.5 px-3 py-1.5 sm:py-0">
                  <Search className="h-4 w-4 shrink-0 text-ink-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Try 'ts', 'k8s', 'handbook', 'api'..."
                    className="w-full bg-transparent text-sm font-medium text-ink-900 placeholder:text-ink-400 focus:outline-none dark:text-white"
                    aria-label="Search developer resources"
                  />
                </div>
                <button
                  type="submit"
                  className="tactile-btn inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-vault-blue px-5 py-2.5 text-sm font-semibold text-white shadow-pill hover:bg-vault-indigo sm:rounded-full"
                >
                  <span>Explore Vault</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* 3 Compact Feature Checkmarks */}
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-ink-700 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckSquare className="h-3.5 w-3.5 text-vault-blue dark:text-sky-400" />
                  100% Free &amp; Curated
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckSquare className="h-3.5 w-3.5 text-vault-blue dark:text-sky-400" />
                  Roadmaps &amp; Handbooks
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckSquare className="h-3.5 w-3.5 text-vault-blue dark:text-sky-400" />
                  Streak Heatmap
                </span>
              </div>

              {/* Hanging quote micro-callout */}
              <blockquote className="mt-5 border-l-2 border-vault-blue/40 pl-3.5 text-xs font-medium italic text-ink-600 dark:text-slate-300">
                &ldquo;One saved handbook or reference replaces ten frantic searches during
                a production deploy.&rdquo;
              </blockquote>
            </div>

            {/* Right Column: Spatial 3D Illustration + Layered Floating Glass Cards */}
            <div className="spatial-stage relative lg:col-span-6">
              <div className="relative mx-auto max-w-md space-y-3.5 sm:max-w-lg">
                {/* 3D Spatial Vault Hero Visual */}
                <div className="spatial-tilt glass-card overflow-hidden rounded-[24px] p-2.5">
                  <div className="relative overflow-hidden rounded-[18px] bg-gradient-to-br from-vault-ice to-vault-soft dark:from-slate-900 dark:to-slate-800">
                    <img
                      src="/spatial-vault-3d.jpg"
                      alt="3D spatial glassmorphism illustration of DevVault cube and code cards"
                      className="spatial-float h-44 w-full object-cover sm:h-52"
                      loading="eager"
                    />
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 rounded-xl border border-white/80 bg-white/85 px-3.5 py-2 backdrop-blur-md dark:border-white/15 dark:bg-slate-950/80">
                      <span className="text-xs font-bold text-ink-950 dark:text-white">
                        Spatial Knowledge Vault
                      </span>
                      <span className="rounded-full bg-vault-blue px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums">
                        68+ links
                      </span>
                    </div>
                  </div>
                </div>

                {/* Middle Curated Tracks Card (3D Tilt) */}
                <div className="spatial-tilt glass-card rounded-[24px] p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-extrabold text-ink-950 dark:text-white sm:text-base">
                        Interactive Language Tracks
                      </h2>
                      <p className="text-xs font-medium text-ink-500 dark:text-slate-300">
                        Jump straight to a step-by-step roadmap
                      </p>
                    </div>
                    <a
                      href="#roadmaps"
                      className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-bold text-vault-blue hover:underline dark:text-sky-300"
                    >
                      <span>All tracks</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  <div className="mt-3.5 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                    {HERO_TRACKS.map((track) => {
                      const Icon = track.icon;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => onSelectRoadmap(track.id)}
                          className="tactile-btn group flex flex-col items-center rounded-2xl p-2 text-center hover:bg-vault-ice/70 dark:hover:bg-slate-800/80"
                        >
                          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-vault-blue text-white shadow-sm transition-transform group-hover:scale-105">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="mt-1.5 text-xs font-bold text-ink-900 dark:text-white">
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

                {/* Bottom Vault Highlights Card */}
                <div className="spatial-tilt glass-card rounded-[24px] p-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink-500 dark:text-slate-300">
                      Featured in Vault
                    </h3>
                    <GitBranch className="h-4 w-4 text-vault-blue dark:text-sky-300" />
                  </div>

                  <div className="space-y-2">
                    {featuredResources.slice(0, 2).map((item) => {
                      const isSaved = savedIds.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-900/[0.06] bg-white/90 px-3 py-2 dark:border-white/10 dark:bg-slate-900/85"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-ink-950 dark:text-white">
                              {item.title}
                            </p>
                            <p className="truncate text-[11px] font-medium text-ink-500 tabular-nums dark:text-slate-400">
                              {item.language} • {item.metric}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleSave(item.id)}
                            className={`tactile-btn inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                              isSaved
                                ? 'bg-vault-blue text-white'
                                : 'bg-slate-100 text-ink-700 hover:bg-vault-ice hover:text-vault-blue dark:bg-slate-800 dark:text-slate-200'
                            }`}
                          >
                            <Bookmark
                              className={`h-3 w-3 ${isSaved ? 'fill-white' : ''}`}
                            />
                            <span>{isSaved ? 'Saved' : 'Save'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ecosystem Trust Strip */}
        <div className="py-7 text-center sm:py-9">
          <p className="text-xs font-semibold tracking-wide text-ink-500 dark:text-slate-400 sm:text-sm">
            Built for Self-Taught Devs, CS Students &amp; Engineering Teams
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 sm:gap-x-10">
            {TRUST_STACKS.map((stack) => (
              <div
                key={stack}
                className="inline-flex items-center gap-2 text-xs font-bold text-ink-900/85 dark:text-slate-200 sm:text-sm"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-vault-blue dark:bg-sky-400" />
                <span>{stack}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
