import { ArrowUpRight, CheckCircle2, Clock, Compass } from 'lucide-react';
import { ROADMAPS } from '../data/roadmaps';
import { OdometerNumber } from './OdometerNumber';

interface RoadmapSectionProps {
  selectedRoadmapId: string;
  onSelectRoadmap: (id: string) => void;
  completedStages: string[];
  onToggleStage: (stageId: string) => void;
}

export function RoadmapSection({
  selectedRoadmapId,
  onSelectRoadmap,
  completedStages,
  onToggleStage,
}: RoadmapSectionProps) {
  const activeRoadmap =
    ROADMAPS.find((r) => r.id === selectedRoadmapId) ?? ROADMAPS[0];

  const completedInTrack = activeRoadmap.stages.filter((s) =>
    completedStages.includes(s.id)
  ).length;
  const progressPercent = Math.round(
    (completedInTrack / activeRoadmap.stages.length) * 100
  );

  return (
    <section id="roadmaps" className="px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-vault-soft px-3 py-1 text-xs font-bold text-vault-blue dark:bg-vault-blue/20 dark:text-sky-300">
              <Compass className="h-3.5 w-3.5" />
              <span>Interactive Learning Paths</span>
            </div>
            <h2 className="mt-3 text-balance text-3xl font-extrabold tracking-[-0.03em] text-ink-950 dark:text-white sm:text-4xl">
              Programming Language{' '}
              <span className="text-vault-blue dark:text-sky-400">Roadmaps</span>
            </h2>
            <p className="mt-2 max-w-2xl text-sm font-medium text-ink-600 dark:text-slate-300 sm:text-base">
              Pick a language track, study each milestone in sequence, and check off completed
              stages to light up your consistency heatmap.
            </p>
          </div>

          {/* Track Switcher Pills */}
          <div className="flex flex-wrap gap-2">
            {ROADMAPS.map((track) => {
              const isSelected = track.id === activeRoadmap.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectRoadmap(track.id)}
                  className={`tactile-btn whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold sm:text-sm ${
                    isSelected
                      ? 'bg-vault-blue text-white shadow-pill'
                      : 'border border-slate-900/10 bg-white text-ink-700 hover:border-vault-blue/40 hover:text-vault-blue dark:border-white/15 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  {track.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Roadmap Spatial Container (Concentric 28px -> 20px) */}
        <div
          className={`mt-8 rounded-[28px] border border-white/90 p-5 shadow-spatial dark:border-white/10 sm:p-8 ${activeRoadmap.gradientClass}`}
        >
          <div className="grid items-center gap-5 lg:grid-cols-12">
            {/* Spatial 3D Roadmap Artwork */}
            <div className="overflow-hidden rounded-[20px] border border-white/80 bg-white/80 p-1.5 shadow-card dark:border-white/15 dark:bg-slate-900/75 lg:col-span-4">
              <img
                src="/spatial-roadmaps-3d.jpg"
                alt="3D spatial glassmorphism roadmap nodes and developer handbook"
                className="h-36 w-full rounded-[14px] object-cover sm:h-40"
                loading="lazy"
              />
            </div>

            {/* Track Meta & Progress Odometer */}
            <div className="flex flex-col justify-between gap-5 rounded-[20px] bg-white/85 p-5 backdrop-blur-xl dark:bg-slate-900/80 sm:flex-row sm:items-center sm:p-6 lg:col-span-8">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-vault-blue" />
                  <h3 className="text-xl font-extrabold text-ink-950 dark:text-white sm:text-2xl">
                    {activeRoadmap.name} Roadmap
                  </h3>
                  <span className="rounded-full bg-vault-soft px-2.5 py-0.5 text-xs font-bold text-vault-blue dark:bg-vault-blue/20 dark:text-sky-300">
                    {activeRoadmap.levelRange}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-medium text-ink-600 dark:text-slate-300">
                  {activeRoadmap.tagline}
                </p>
              </div>

              <div className="min-w-[220px] rounded-2xl border border-slate-900/[0.07] bg-white p-4 shadow-sm dark:border-white/15 dark:bg-slate-950/70">
                <div className="flex items-center justify-between text-xs font-semibold text-ink-700 dark:text-slate-200">
                  <span>Track Progress</span>
                  <span className="font-mono font-bold text-vault-blue tabular-nums dark:text-sky-300">
                    {completedInTrack}/{activeRoadmap.stages.length} (<OdometerNumber value={progressPercent} />%)
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-vault-sky to-vault-blue transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-ink-500 tabular-nums dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Est. total: {activeRoadmap.totalHours}</span>
                </p>
              </div>
            </div>
          </div>

          {/* 4-Stage Interactive Grid */}
          <div className="spatial-stage mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {activeRoadmap.stages.map((stage) => {
              const isDone = completedStages.includes(stage.id);
              return (
                <div
                  key={stage.id}
                  className={`spatial-tilt glass-card flex flex-col justify-between rounded-[20px] p-5 ${
                    isDone ? 'ring-1 ring-vault-blue/40' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold tabular-nums ${
                            isDone
                              ? 'bg-vault-blue text-white'
                              : 'bg-ink-950 text-white dark:bg-slate-800'
                          }`}
                        >
                          {isDone ? (
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              className="h-4 w-4"
                              stroke="currentColor"
                              strokeWidth="3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M5 13l4 4L19 7" className="check-draw" />
                            </svg>
                          ) : (
                            stage.stepNumber
                          )}
                        </span>
                        <div>
                          <h4 className="text-base font-bold text-ink-950 dark:text-white">
                            {stage.title}
                          </h4>
                          <span className="font-mono text-xs font-semibold text-ink-500 tabular-nums dark:text-slate-400">
                            Est. {stage.estimatedHours}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleStage(stage.id)}
                        className={`tactile-btn inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                          isDone
                            ? 'bg-vault-blue text-white shadow-sm'
                            : 'bg-slate-100 text-ink-700 hover:bg-vault-ice hover:text-vault-blue dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isDone ? 'Completed' : 'Mark done'}</span>
                      </button>
                    </div>

                    <p className="mt-3 text-sm font-medium leading-relaxed text-ink-600 dark:text-slate-300">
                      {stage.summary}
                    </p>

                    <ul className="mt-4 space-y-1.5">
                      {stage.topics.map((topic) => (
                        <li
                          key={topic}
                          className="flex items-start gap-2 text-xs font-semibold text-ink-700 dark:text-slate-300"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-vault-blue dark:bg-sky-400" />
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Recommended Free Resources for Stage */}
                  <div className="mt-5 border-t border-slate-900/[0.06] pt-3.5 dark:border-white/10">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-400">
                      Recommended Links
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {stage.recommendedResources.map((link) => (
                        <a
                          key={link.url}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-slate-900/10 bg-white/90 px-3 py-1 text-xs font-semibold text-ink-800 transition-colors hover:border-vault-blue/40 hover:bg-vault-ice hover:text-vault-blue dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <span>{link.title}</span>
                          <span className="text-[11px] text-ink-400">({link.type})</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
