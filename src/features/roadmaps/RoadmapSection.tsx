import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, Clock, Compass, Route } from 'lucide-react';
import { ROADMAPS } from '@/data/roadmaps';
import { OdometerNumber } from '@/components/common/OdometerNumber';
import { Reveal } from '@/components/motion/Reveal';
import { TiltCard } from '@/components/motion/TiltCard';

interface RoadmapSectionProps {
  selectedRoadmapId: string;
  onSelectRoadmap: (id: string) => void;
  completedStages: string[];
  onToggleStage: (stageId: string) => void;
  topicProgress?: Record<string, string[]>;
  onToggleTopic?: (stageId: string, topic: string) => void;
}

const NODE_POSITIONS = [
  { left: '16%', top: '68%' },
  { left: '36%', top: '34%' },
  { left: '58%', top: '58%' },
  { left: '80%', top: '26%' },
  { left: '88%', top: '68%' },
];

export function RoadmapSection({
  selectedRoadmapId,
  onSelectRoadmap,
  completedStages,
  onToggleStage,
  topicProgress = {},
  onToggleTopic,
}: RoadmapSectionProps) {
  const activeRoadmap = ROADMAPS.find((r) => r.id === selectedRoadmapId) ?? ROADMAPS[0];

  const completedInTrack = activeRoadmap.stages.filter((s) => completedStages.includes(s.id)).length;
  const totalTopics = activeRoadmap.stages.reduce((sum, stage) => sum + stage.topics.length, 0);
  const completedTopics = activeRoadmap.stages.reduce((sum, stage) => sum + (topicProgress[stage.id]?.length ?? 0), 0);
  const progressPercent = Math.round(
    (totalTopics ? completedTopics / totalTopics : completedInTrack / activeRoadmap.stages.length) * 100
  );

  return (
    <section id="roadmaps" className="bg-[var(--bg)] px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Reveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              <Compass className="h-3.5 w-3.5" />
              <span>Interactive learning paths</span>
            </div>
            <h2 className="mt-4 text-balance font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text)] sm:text-4xl">
              Programming language roadmaps
            </h2>
            <p className="mt-2.5 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
              Pick a language track, study each milestone in sequence, and check off topics as you progress.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {ROADMAPS.map((track) => {
              const isSelected = track.id === activeRoadmap.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectRoadmap(track.id)}
                  aria-pressed={isSelected}
                  className={`tactile-btn whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold sm:text-sm ${
                    isSelected
                      ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                      : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
                  }`}
                >
                  {track.name}
                </button>
              );
            })}
          </div>
        </Reveal>

        <div className="mt-8 rounded-3xl border border-[var(--border)] bg-[var(--bg-secondary)] p-5 shadow-card sm:p-7">
          <div className="grid items-stretch gap-5 lg:grid-cols-12">
            <div className="relative min-h-[168px] overflow-hidden rounded-2xl border border-[#27272A] bg-gradient-to-br from-[#09090B] via-[#0F172A] to-[#09090B] p-5 lg:col-span-4">
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-60"
                style={{
                  backgroundImage:
                    'linear-gradient(rgba(96,165,250,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(96,165,250,0.12) 1px, transparent 1px)',
                  backgroundSize: '28px 28px',
                }}
              />
              <div className="relative flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
                  <Route className="h-3 w-3 text-sky-400" />
                  Learning path
                </span>
                <span className="font-mono text-[11px] font-medium text-zinc-400">
                  {activeRoadmap.totalHours}
                </span>
              </div>
              <div className="relative mt-4 h-24">
                <svg
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full"
                  viewBox="0 0 100 60"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M16 41 L36 20 L58 35 L80 16 L88 41"
                    fill="none"
                    stroke="url(#routeGradient)"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeDasharray="4 4"
                  />
                  <defs>
                    <linearGradient id="routeGradient" x1="0" x2="1">
                      <stop offset="0%" stopColor="#60A5FA" />
                      <stop offset="100%" stopColor="#818CF8" />
                    </linearGradient>
                  </defs>
                </svg>
                {activeRoadmap.stages.slice(0, 5).map((stage, index) => {
                  const position = NODE_POSITIONS[index % NODE_POSITIONS.length];
                  const isDone = completedStages.includes(stage.id);
                  return (
                    <span
                      key={stage.id}
                      className={`absolute grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border text-[10px] font-bold ${
                        isDone
                          ? 'border-sky-400 bg-sky-500 text-white'
                          : 'border-white/25 bg-zinc-900 text-zinc-300'
                      }`}
                      style={position}
                    >
                      {stage.stepNumber}
                    </span>
                  );
                })}
              </div>
              <p className="relative mt-2 text-xs font-medium text-zinc-300">{activeRoadmap.name}</p>
            </div>

            <div className="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center sm:p-6 lg:col-span-8">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
                  <h3 className="font-display text-xl font-bold text-[var(--text)] sm:text-2xl">
                    {activeRoadmap.name} Roadmap
                  </h3>
                  <span className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                    {activeRoadmap.levelRange}
                  </span>
                </div>
                <p className="mt-2 text-sm text-[var(--text-muted)]">{activeRoadmap.tagline}</p>
                <Link
                  href={`/roadmaps/${encodeURIComponent(activeRoadmap.id)}`}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  Open dedicated roadmap view <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="min-w-[230px] rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                  <span>Track Progress</span>
                  <span className="font-mono font-bold tabular-nums text-[var(--accent)]">
                    {totalTopics
                      ? `${completedTopics}/${totalTopics} topics`
                      : `${completedInTrack}/${activeRoadmap.stages.length} stages`}{' '}
                    (<OdometerNumber value={progressPercent} />%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--border)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-xs tabular-nums text-[var(--text-muted)]">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Est. total: {activeRoadmap.totalHours}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="spatial-stage mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {activeRoadmap.stages.map((stage) => {
              const isDone = completedStages.includes(stage.id);
              return (
                <TiltCard
                  key={stage.id}
                  intensity={2}
                  className={`flex flex-col rounded-2xl border bg-[var(--surface)] p-5 shadow-card ${
                    isDone ? 'border-[var(--accent)]/50' : 'border-[var(--border)]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${
                            isDone
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)]'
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
                          <h4 className="text-base font-bold text-[var(--text)]">{stage.title}</h4>
                          <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                            Est. {stage.estimatedHours}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleStage(stage.id)}
                        className={`tactile-btn inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1 text-xs font-semibold ${
                          isDone
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isDone ? 'Completed' : 'Mark done'}</span>
                      </button>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">{stage.summary}</p>

                    <ul className="mt-4 space-y-2">
                      {stage.topics.map((topic) => (
                        <li key={topic} className="flex items-start gap-2.5 text-xs font-medium text-[var(--text-secondary)]">
                          <input
                            type="checkbox"
                            checked={topicProgress[stage.id]?.includes(topic) ?? false}
                            onChange={() => onToggleTopic?.(stage.id, topic)}
                            aria-label={`Mark ${topic} complete`}
                            className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent)]"
                          />
                          <span className={topicProgress[stage.id]?.includes(topic) ? 'text-[var(--text-muted)] line-through' : ''}>
                            {topic}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 border-t border-[var(--border)] pt-3.5">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Recommended Links
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {stage.recommendedResources.map((link) => (
                        <a
                          key={link.url}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--text)] transition hover:border-[var(--border-strong)] hover:text-[var(--accent)]"
                        >
                          <span>{link.title}</span>
                          <span className="text-[11px] text-[var(--text-muted)]">({link.type})</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
