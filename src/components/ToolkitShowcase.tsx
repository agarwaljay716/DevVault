import { ReactNode } from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Compass,
  GitBranch,
  Sparkles,
  Star,
  Wrench,
} from 'lucide-react';
import { ResourceCategory } from '../types/devvault';
import { Reveal } from './motion/Reveal';

interface ToolkitShowcaseProps {
  onJumpToCategory: (cat: ResourceCategory) => void;
  onJumpToRoadmaps: () => void;
}

function PreviewPanel({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[20px] border border-white/10 bg-gradient-to-br from-[#070d1e] via-[#0b1734] to-[#060a17] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            'radial-gradient(circle at 80% 10%, rgba(34,211,238,0.16), transparent 45%)',
        }}
      />
      <div className="relative">{children}</div>
    </div>
  );
}

function StepBadge({ step }: { step: string }) {
  return (
    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#2A2F36] to-[#4B5563] font-mono text-xs font-bold text-white shadow-none">
      {step}
    </span>
  );
}

const linkButtonClass =
  'tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-900/10 bg-white px-4 py-2 text-xs font-semibold text-ink-900 shadow-sm hover:border-[#4B5563]/40 hover:text-[#2A2F36] dark:border-white/10 dark:bg-white/[0.05] dark:text-white dark:hover:border-[#9CA3AF]/40 dark:hover:text-[#F3F4F6]';

export function ToolkitShowcase({
  onJumpToCategory,
  onJumpToRoadmaps,
}: ToolkitShowcaseProps) {
  return (
    <section id="toolkit" className="relative px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Reveal className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#4B5563]/15 bg-[#F3F4F6] px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#2A2F36] dark:border-[#9CA3AF]/20 dark:bg-[#D1D5DB]/10 dark:text-[#F3F4F6]">
            <Sparkles className="h-3.5 w-3.5" />
            Ecosystem map
          </div>
          <h2 className="mt-4 text-balance font-display text-3xl font-bold tracking-[-0.03em] text-ink-950 dark:text-white sm:text-4xl">
            Everything you need in one{' '}
            <span className="text-[#0F1115] dark:text-[#F3F4F6]">toolkit</span>
          </h2>
          <p className="mt-3 text-sm font-medium text-ink-600 dark:text-slate-300 sm:text-base">
            Four connected layers of developer knowledge â€” from first syntax to production
            architecture.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-5 lg:grid-cols-12">
          {/* Step 1: Roadmaps */}
          <Reveal className="lg:col-span-7">
            <div className="glass-card flex h-full flex-col rounded-[28px] p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <StepBadge step="01" />
                <div>
                  <h3 className="font-display text-2xl font-bold tracking-tight text-ink-950 dark:text-white">
                    Interactive language roadmaps
                  </h3>
                  <p className="mt-2 max-w-lg text-sm font-medium leading-relaxed text-ink-600 dark:text-slate-300">
                    Follow step-by-step milestones for TypeScript, Python AI, Rust, Go, and
                    DevOps â€” complete with checklists and progress tracking.
                  </p>
                </div>
              </div>
              <div className="mt-6 flex-1">
                <PreviewPanel>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                      <Compass className="h-4 w-4 text-[#D1D5DB]" />
                      TypeScript &amp; React Track
                    </span>
                    <span className="rounded-full border border-[#9CA3AF]/25 bg-[#D1D5DB]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#F3F4F6]">
                      4 stages
                    </span>
                  </div>
                  <div className="mt-4 space-y-2">
                    {[
                      ['1. JS & DOM Foundations', '10h', true],
                      ['2. Type System Mastery', '12h', true],
                      ['3. State & Architecture', '14h', false],
                    ].map(([label, hours, done]) => (
                      <div
                        key={label as string}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                          done
                            ? 'border-white/10 bg-white/[0.06] text-slate-100'
                            : 'border-white/[0.06] bg-white/[0.02] text-slate-400'
                        }`}
                      >
                        <span className="font-semibold">{label}</span>
                        <span className="font-mono font-bold text-[#D1D5DB]">{hours}</span>
                      </div>
                    ))}
                  </div>
                </PreviewPanel>
              </div>
              <button type="button" onClick={onJumpToRoadmaps} className={`${linkButtonClass} mt-6 w-fit`}>
                <span>Open roadmaps</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </Reveal>

          {/* Step 2: Books & Handbooks */}
          <Reveal className="lg:col-span-5" delay={0.08}>
            <div className="glass-card flex h-full flex-col rounded-[28px] p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <StepBadge step="02" />
                <div>
                  <h3 className="font-display text-2xl font-bold tracking-tight text-ink-950 dark:text-white">
                    Courses, books &amp; handbooks
                  </h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-ink-600 dark:text-slate-300">
                    Read MIT lectures, OSTEP, Crafting Interpreters, You Don&apos;t Know JS Yet,
                    and official MDN &amp; React docs without paywalls.
                  </p>
                </div>
              </div>
              <div className="mt-6 flex-1">
                <PreviewPanel>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                      <BookMarked className="h-4 w-4 text-violet-300" />
                      Handbooks &amp; study notes
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">Free online</span>
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-vault-blue to-[#2A2F36] px-3.5 py-2.5 text-white shadow-sm">
                      <div>
                        <p className="text-xs font-bold">Crafting Interpreters</p>
                        <p className="text-[11px] text-blue-100">Language &amp; VM Handbook</p>
                      </div>
                      <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold">
                        30 CH
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-white">
                      <div>
                        <p className="text-xs font-bold">You Don&apos;t Know JS Yet</p>
                        <p className="text-[11px] text-slate-400">Scope, closures &amp; engine notes</p>
                      </div>
                      <span className="rounded-full bg-[#D1D5DB]/10 px-2 py-0.5 text-[11px] font-bold text-[#F3F4F6]">
                        180k â˜…
                      </span>
                    </div>
                  </div>
                </PreviewPanel>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onJumpToCategory('course-docs')}
                  className={linkButtonClass}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Courses &amp; Docs</span>
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToCategory('handbook')}
                  className={linkButtonClass}
                >
                  <BookMarked className="h-3.5 w-3.5" />
                  <span>Books &amp; Notes</span>
                </button>
              </div>
            </div>
          </Reveal>

          {/* Step 3: GitHub Repositories */}
          <Reveal className="lg:col-span-5">
            <div className="glass-card flex h-full flex-col rounded-[28px] p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <StepBadge step="03" />
                <div>
                  <h3 className="font-display text-2xl font-bold tracking-tight text-ink-950 dark:text-white">
                    High-signal GitHub repositories
                  </h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-ink-600 dark:text-slate-300">
                    Explore battle-tested repositories â€” from public APIs and clean-code guides
                    to seminal CS papers and LLM agent templates.
                  </p>
                </div>
              </div>
              <div className="mt-6 flex-1">
                <PreviewPanel>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                      <GitBranch className="h-4 w-4 text-emerald-300" />
                      Open-source picks
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-emerald-300">MIT</span>
                  </div>
                  <div className="mt-4 space-y-2">
                    {[
                      ['build-your-own-x', 'Rebuild Redis, Git & Docker', '320k'],
                      ['system-design-primer', 'Distributed architecture', '280k'],
                    ].map(([name, desc, stars]) => (
                      <div
                        key={name}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5"
                      >
                        <div>
                          <p className="text-xs font-bold text-white">{name}</p>
                          <p className="text-[11px] text-slate-400">{desc}</p>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-300/10 px-2.5 py-1 font-mono text-xs font-bold text-emerald-200 tabular-nums">
                          <Star className="h-3 w-3 fill-emerald-300" />
                          {stars}
                        </span>
                      </div>
                    ))}
                  </div>
                </PreviewPanel>
              </div>
              <button
                type="button"
                onClick={() => onJumpToCategory('github-repo')}
                className={`${linkButtonClass} mt-6 w-fit`}
              >
                <span>Explore repositories</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </Reveal>

          {/* Step 4: Dev Tools */}
          <Reveal className="lg:col-span-7" delay={0.08}>
            <div className="glass-card flex h-full flex-col rounded-[28px] p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <StepBadge step="04" />
                <div>
                  <h3 className="font-display text-2xl font-bold tracking-tight text-ink-950 dark:text-white">
                    Developer tools directory
                  </h3>
                  <p className="mt-2 max-w-lg text-sm font-medium leading-relaxed text-ink-600 dark:text-slate-300">
                    Launch fast, zero-bloat tools for API debugging, JSON graphing, regex
                    inspection, offline docsets, and diagramming.
                  </p>
                </div>
              </div>
              <div className="mt-6 flex-1">
                <PreviewPanel>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                      <Wrench className="h-4 w-4 text-amber-300" />
                      Everyday dev utilities
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">Browser ready</span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-4">
                      <p className="text-xs text-slate-400">Hoppscotch &amp; Bruno</p>
                      <p className="mt-1 font-display text-lg font-bold text-white">API Suite</p>
                      <p className="mt-2 font-mono text-[11px] text-[#D1D5DB]">REST â€¢ GraphQL</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-vault-blue/40 to-cyan-500/10 p-4">
                      <p className="text-xs text-slate-300">DevDocs &amp; CyberChef</p>
                      <p className="mt-1 font-display text-lg font-bold text-white tabular-nums">
                        100+ Docs
                      </p>
                      <p className="mt-2 text-[11px] font-bold text-[#F3F4F6]">Offline PWA</p>
                    </div>
                  </div>
                </PreviewPanel>
              </div>
              <button
                type="button"
                onClick={() => onJumpToCategory('dev-tool')}
                className={`${linkButtonClass} mt-6 w-fit`}
              >
                <span>Discover dev tools</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}



