import { ArrowRight, BookMarked, BookOpen, Compass, GitBranch, Star, Wrench } from 'lucide-react';
import { ResourceCategory } from '../types/devvault';

interface ToolkitShowcaseProps {
  onJumpToCategory: (cat: ResourceCategory) => void;
  onJumpToRoadmaps: () => void;
}

export function ToolkitShowcase({
  onJumpToCategory,
  onJumpToRoadmaps,
}: ToolkitShowcaseProps) {
  return (
    <section
      id="toolkit"
      className="bg-slate-50/60 px-4 py-16 dark:bg-slate-950 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        {/* Centered Two-Tone Header */}
        <div className="mx-auto max-w-xl text-center">
          <h2 className="text-balance text-3xl font-extrabold tracking-[-0.03em] text-ink-950 dark:text-white sm:text-4xl">
            Everything You Need in One{' '}
            <span className="font-semibold text-vault-blue dark:text-sky-400">Toolkit</span>
          </h2>
          <p className="mt-2.5 text-sm font-medium text-ink-600 dark:text-slate-300 sm:text-base">
            Spatial clarity for every stage — from first syntax to production architecture.
          </p>
        </div>

        {/* Vertical Timeline Alternating Layout */}
        <div className="relative mt-14 space-y-14 lg:space-y-20">
          <div className="pointer-events-none absolute bottom-10 left-1/2 top-10 hidden w-px -translate-x-1/2 bg-slate-200 dark:bg-white/10 lg:block" />

          {/* Step 1: Programming Roadmaps */}
          <div className="spatial-stage relative grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className="pointer-events-none absolute left-1/2 top-1/2 hidden h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-vault-blue bg-white dark:bg-slate-950 lg:block" />
            <div className="pastel-panel-blue rounded-[28px] p-5 shadow-spatial sm:p-7">
              <div className="spatial-tilt glass-card rounded-[20px] p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-ink-950 dark:text-white">
                    <Compass className="h-4 w-4 text-vault-blue" />
                    TypeScript &amp; React Track
                  </span>
                  <span className="rounded-full bg-vault-soft px-2.5 py-0.5 text-xs font-bold text-vault-blue dark:bg-vault-blue/20 dark:text-sky-300">
                    4 Stages
                  </span>
                </div>
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between rounded-xl bg-white/95 px-3.5 py-2.5 text-xs shadow-sm dark:bg-slate-900">
                    <span className="font-semibold text-ink-900 dark:text-white">
                      1. JS &amp; DOM Foundations
                    </span>
                    <span className="font-mono font-bold text-vault-blue">10h</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white/95 px-3.5 py-2.5 text-xs shadow-sm dark:bg-slate-900">
                    <span className="font-semibold text-ink-900 dark:text-white">
                      2. Type System Mastery
                    </span>
                    <span className="font-mono font-bold text-vault-blue">12h</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white/75 px-3.5 py-2.5 text-xs dark:bg-slate-900/70">
                    <span className="font-semibold text-ink-600 dark:text-slate-300">
                      3. State &amp; Architecture
                    </span>
                    <span className="font-mono text-ink-400">14h</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:pl-6">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-vault-blue text-xs font-bold text-white shadow-sm">
                1
              </span>
              <h3 className="mt-4 text-balance text-2xl font-extrabold tracking-tight text-ink-950 dark:text-white sm:text-3xl">
                Interactive <span className="text-ink-400">Language</span> Roadmaps
              </h3>
              <p className="mt-2.5 max-w-md text-sm font-medium leading-relaxed text-ink-600 dark:text-slate-300">
                Follow step-by-step learning milestones for TypeScript, Python AI, Rust, Go,
                and DevOps — complete with checklists and streak integration.
              </p>
              <button
                type="button"
                onClick={onJumpToRoadmaps}
                className="tactile-btn mt-5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-900/10 bg-white px-4 py-2 text-xs font-semibold text-ink-900 shadow-sm hover:border-vault-blue/40 hover:text-vault-blue dark:border-white/15 dark:bg-slate-900 dark:text-white"
              >
                <span>Open roadmaps</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Step 2: Books, Notes & Official Docs */}
          <div className="spatial-stage relative grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className="pointer-events-none absolute left-1/2 top-1/2 hidden h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-vault-blue bg-white dark:bg-slate-950 lg:block" />
            <div className="order-2 lg:order-1 lg:pr-6 lg:text-right">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-vault-blue text-xs font-bold text-white shadow-sm">
                2
              </span>
              <h3 className="mt-4 text-balance text-2xl font-extrabold tracking-tight text-ink-950 dark:text-white sm:text-3xl">
                Courses, Books &amp; <span className="text-ink-400">Handbooks</span>
              </h3>
              <p className="mt-2.5 text-sm font-medium leading-relaxed text-ink-600 dark:text-slate-300 lg:ml-auto lg:max-w-md">
                Read MIT lectures, OSTEP, Crafting Interpreters, You Don&apos;t Know JS Yet,
                and official MDN &amp; React docs without paywalls.
              </p>
              <div className="mt-5 flex flex-wrap gap-2 lg:justify-end">
                <button
                  type="button"
                  onClick={() => onJumpToCategory('course-docs')}
                  className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-900/10 bg-white px-4 py-2 text-xs font-semibold text-ink-900 shadow-sm hover:border-vault-blue/40 hover:text-vault-blue dark:border-white/15 dark:bg-slate-900 dark:text-white"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Courses &amp; Docs</span>
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToCategory('handbook')}
                  className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-900/10 bg-white px-4 py-2 text-xs font-semibold text-ink-900 shadow-sm hover:border-vault-blue/40 hover:text-vault-blue dark:border-white/15 dark:bg-slate-900 dark:text-white"
                >
                  <BookMarked className="h-3.5 w-3.5" />
                  <span>Books &amp; Notes</span>
                </button>
              </div>
            </div>

            <div className="course-showcase-panel order-1 rounded-[28px] p-5 shadow-spatial sm:p-7 lg:order-2">
              <div className="spatial-tilt glass-card rounded-[20px] p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-ink-950 dark:text-white">
                    <BookMarked className="h-4 w-4 text-vault-blue" />
                    Handbooks &amp; Study Notes
                  </span>
                  <span className="text-xs font-semibold text-ink-600 dark:text-slate-300">Free Online</span>
                </div>
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between rounded-xl bg-vault-blue px-3.5 py-2.5 text-white shadow-sm">
                    <div>
                      <p className="text-xs font-bold">Crafting Interpreters</p>
                      <p className="text-[11px] text-blue-100">Language &amp; VM Handbook</p>
                    </div>
                    <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold">
                      30 CH
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-vault-blue/15 bg-white px-3.5 py-2.5 text-ink-950 shadow-sm dark:border-white/15 dark:bg-slate-900 dark:text-white">
                    <div>
                      <p className="text-xs font-bold">You Don&apos;t Know JS Yet</p>
                      <p className="text-[11px] text-ink-500 dark:text-slate-400">
                        Scope, closures &amp; engine notes
                      </p>
                    </div>
                    <span className="rounded-full bg-vault-soft px-2 py-0.5 text-[11px] font-bold text-vault-blue dark:bg-vault-blue/20 dark:text-sky-300">
                      180k ★
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Step 3: Useful GitHub Repositories */}
          <div className="spatial-stage relative grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className="pointer-events-none absolute left-1/2 top-1/2 hidden h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-vault-blue bg-white dark:bg-slate-950 lg:block" />
            <div className="pastel-panel-mint rounded-[28px] p-5 shadow-spatial sm:p-7">
              <div className="spatial-tilt glass-card rounded-[20px] p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-ink-950 dark:text-white">
                    <GitBranch className="h-4 w-4 text-vault-blue" />
                    High-Signal GitHub Repos
                  </span>
                  <span className="font-mono text-xs font-semibold text-vault-blue dark:text-sky-300">
                    Open Source
                  </span>
                </div>
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between rounded-xl border border-slate-900/[0.06] bg-white px-3.5 py-2.5 dark:border-white/10 dark:bg-slate-900">
                    <div>
                      <p className="text-xs font-bold text-ink-950 dark:text-white">
                        build-your-own-x
                      </p>
                      <p className="text-[11px] text-ink-500 dark:text-slate-400">
                        Rebuild Redis, Git &amp; Docker
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-vault-soft px-2.5 py-1 font-mono text-xs font-bold text-vault-blue tabular-nums dark:bg-vault-blue/20 dark:text-sky-300">
                      <Star className="h-3 w-3 fill-vault-blue dark:fill-sky-300" />
                      320k
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-slate-900/[0.06] bg-white px-3.5 py-2.5 dark:border-white/10 dark:bg-slate-900">
                    <div>
                      <p className="text-xs font-bold text-ink-950 dark:text-white">
                        system-design-primer
                      </p>
                      <p className="text-[11px] text-ink-500 dark:text-slate-400">
                        Distributed architecture
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-vault-soft px-2.5 py-1 font-mono text-xs font-bold text-vault-blue tabular-nums dark:bg-vault-blue/20 dark:text-sky-300">
                      <Star className="h-3 w-3 fill-vault-blue dark:fill-sky-300" />
                      280k
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:pl-6">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-vault-blue text-xs font-bold text-white shadow-sm">
                3
              </span>
              <h3 className="mt-4 text-balance text-2xl font-extrabold tracking-tight text-ink-950 dark:text-white sm:text-3xl">
                Useful <span className="text-ink-400">GitHub</span> Repositories
              </h3>
              <p className="mt-2.5 max-w-md text-sm font-medium leading-relaxed text-ink-600 dark:text-slate-300">
                Explore 16+ battle-tested repositories — from public APIs and clean-code guides
                to seminal CS papers and LLM agent templates.
              </p>
              <button
                type="button"
                onClick={() => onJumpToCategory('github-repo')}
                className="tactile-btn mt-5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-900/10 bg-white px-4 py-2 text-xs font-semibold text-ink-900 shadow-sm hover:border-vault-blue/40 hover:text-vault-blue dark:border-white/15 dark:bg-slate-900 dark:text-white"
              >
                <span>Explore repositories</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Step 4: Developer Tools Directory */}
          <div className="spatial-stage relative grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className="pointer-events-none absolute left-1/2 top-1/2 hidden h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-vault-blue bg-white dark:bg-slate-950 lg:block" />
            <div className="order-2 lg:order-1 lg:pr-6 lg:text-right">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-vault-blue text-xs font-bold text-white shadow-sm">
                4
              </span>
              <h3 className="mt-4 text-balance text-2xl font-extrabold tracking-tight text-ink-950 dark:text-white sm:text-3xl">
                Developer <span className="text-ink-400">Tools</span> Directory
              </h3>
              <p className="mt-2.5 text-sm font-medium leading-relaxed text-ink-600 dark:text-slate-300 lg:ml-auto lg:max-w-md">
                Launch fast, zero-bloat tools for API debugging, JSON graphing, regex
                inspection, offline docsets, and diagramming.
              </p>
              <button
                type="button"
                onClick={() => onJumpToCategory('dev-tool')}
                className="tactile-btn mt-5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-900/10 bg-white px-4 py-2 text-xs font-semibold text-ink-900 shadow-sm hover:border-vault-blue/40 hover:text-vault-blue dark:border-white/15 dark:bg-slate-900 dark:text-white"
              >
                <span>Discover dev tools</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="pastel-panel-amber order-1 rounded-[28px] p-5 shadow-spatial sm:p-7 lg:order-2">
              <div className="spatial-tilt glass-card rounded-[20px] p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-ink-950 dark:text-white">
                    <Wrench className="h-4 w-4 text-vault-blue" />
                    Everyday Dev Utilities
                  </span>
                  <span className="text-xs font-semibold text-ink-400">Browser Ready</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-ink-950 p-4 text-white">
                    <p className="text-xs text-slate-400">Hoppscotch &amp; Bruno</p>
                    <p className="mt-1 text-lg font-extrabold">API Suite</p>
                    <p className="mt-2 font-mono text-[11px] text-sky-300">
                      REST • GraphQL
                    </p>
                  </div>
                  <div className="rounded-2xl bg-vault-soft p-4 text-ink-950 dark:bg-vault-blue/25 dark:text-white">
                    <p className="text-xs text-ink-600 dark:text-slate-300">
                      DevDocs &amp; CyberChef
                    </p>
                    <p className="mt-1 text-lg font-extrabold tabular-nums">100+ Docs</p>
                    <p className="mt-2 text-[11px] font-bold text-vault-blue dark:text-sky-300">
                      Offline PWA
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
