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
    <section id="roadmaps" className="bg-transparent px-4 py-14 sm:px-6 sm:py-20 lg:px-8 dark:bg-[#191D23]">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <Reveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#9CA3AF] bg-[#202831] px-3 py-1 text-xs font-bold text-white dark:border-[#4F5865] dark:bg-[#E8EBEF] dark:text-[#141920]">
              <Compass className="h-3.5 w-3.5" />
              <span>Interactive learning paths</span>
            </div>
            <h2 className="mt-4 text-balance font-display text-3xl font-bold tracking-[-0.03em] text-ink-950 dark:text-white sm:text-4xl">
              Programming language{' '}
              <span className="text-[#0F1115] dark:text-[#F3F4F6]">roadmaps</span>
            </h2>
            <p className="mt-3 max-w-2xl text-sm font-medium text-ink-600 dark:text-slate-300 sm:text-base">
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
                  aria-pressed={isSelected}
                  className={`tactile-btn whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold sm:text-sm ${
                    isSelected
                      ? 'bg-[#0F1115] dark:bg-[#F3F4F6] text-white shadow-none dark:from-[#D1D5DB] dark:to-[#9CA3AF] dark:text-slate-950'
                      : 'border border-slate-900/10 bg-white text-ink-700 hover:border-[#9CA3AF] dark:border-[#4B5563]/40 hover:text-[#2A2F36] dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-[#0F1115]/[0.03] dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-[#9CA3AF]/40 dark:hover:text-[#0F1115] dark:hover:text-[#F3F4F6]'
                  }`}
                >
                  {track.name}
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* Active Roadmap Container */}
        <div
          className={`mt-8 rounded-[28px] border border-white/90 p-5 shadow-spatial dark:border-[#0F1115]/10 dark:border-white/10 sm:p-8 ${activeRoadmap.gradientClass}`}
        >
          <div className="grid items-stretch gap-5 lg:grid-cols-12">
            {/* Constellation Artwork (CSS/SVG, no image payload) */}
            <div className="relative min-h-[168px] overflow-hidden rounded-[20px] border border-[#0F1115]/10 dark:border-white/10 bg-gradient-to-br from-[#060c1e] via-[#0b1a3c] to-[#080d1f] p-5 lg:col-span-4">
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-60"
                style={{
                  backgroundImage:
                    'linear-gradient(rgba(103,232,249,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(103,232,249,0.1) 1px, transparent 1px)',
                  backgroundSize: '28px 28px',
                }}
              />
              <div className="relative flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4F5865] bg-[#202831] px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur dark:border-[#BFC7D1] dark:bg-[#E8EBEF] dark:text-[#141920]">
                  <Route className="h-3 w-3" />
                  Learning path
                </span>
                <span className="font-mono text-[11px] font-semibold text-slate-400">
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
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeDasharray="4 4"
                  />
                  <defs>
                    <linearGradient id="routeGradient" x1="0" x2="1">
                      <stop offset="0%" stopColor="#F3F4F6" />
                      <stop offset="55%" stopColor="#9CA3AF" />
                      <stop offset="100%" stopColor="#4B5563" />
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
                          ? 'border-[#D1D5DB] bg-[#0F1115] dark:bg-[#F3F4F6] text-[#0F1115] shadow-[0_0_18px_rgba(209,213,219,0.35)]'
                          : 'border-[#0F1115]/15 dark:border-white/20 bg-slate-950/80 text-slate-300'
                      }`}
                      style={position}
                    >
                      {stage.stepNumber}
                    </span>
                  );
                })}
              </div>
              <p className="relative mt-2 text-xs font-semibold text-slate-400">
                {activeRoadmap.name}
              </p>
            </div>

            {/* Track Meta & Progress Odometer */}
            <div className="flex flex-col justify-between gap-5 rounded-[20px] border border-slate-900/[0.06] bg-white/80 p-5 backdrop-blur-xl dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-white/[0.05] sm:flex-row sm:items-center sm:p-6 lg:col-span-8">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#0F1115] dark:bg-[#F3F4F6] dark:bg-[#D1D5DB]" />
                  <h3 className="font-display text-xl font-bold text-ink-950 dark:text-white sm:text-2xl">
                    {activeRoadmap.name} Roadmap
                  </h3>
                  <span className="rounded-full bg-[#202831] px-2.5 py-0.5 text-xs font-bold text-white dark:bg-[#E8EBEF] dark:text-[#141920]">
                    {activeRoadmap.levelRange}
                  </span>
                </div>
                <p className="mt-2 text-sm font-medium text-ink-600 dark:text-slate-300">
                  {activeRoadmap.tagline}
                </p>
              </div>

              <div className="min-w-[220px] rounded-2xl border border-slate-900/[0.07] bg-white p-4 shadow-sm dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-slate-950/60">
                <div className="flex items-center justify-between text-xs font-semibold text-ink-700 dark:text-slate-200">
                  <span>Track Progress</span>
                  <span className="font-mono font-bold text-[#2A2F36] tabular-nums dark:text-[#2A2F36] dark:text-[#D1D5DB]">
                    {totalTopics ? `${completedTopics}/${totalTopics} topics` : `${completedInTrack}/${activeRoadmap.stages.length} stages`} (<OdometerNumber value={progressPercent} />%)
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#0F1115]/10 dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#0F1115] dark:bg-[#F3F4F6] transition-all duration-500"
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

          {/* Stage Grid */}
          <div className="spatial-stage mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {activeRoadmap.stages.map((stage) => {
              const isDone = completedStages.includes(stage.id);
              return (
                <TiltCard
                  key={stage.id}
                  intensity={3}
                  className={`glass-card flex-col rounded-[20px] p-5 ${
                    isDone ? 'ring-1 ring-[#4B5563]/40 dark:ring-[#9CA3AF]/50' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold tabular-nums ${
                            isDone
                              ? 'bg-[#0F1115] dark:bg-[#F3F4F6] text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]'
                              : 'bg-ink-950 text-white dark:bg-[#0F1115]/10 dark:bg-white/10'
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
                            ? 'bg-[#0F1115] dark:bg-[#F3F4F6] text-white shadow-sm dark:bg-[#F3F4F6] dark:text-[#0F1115]'
                            : 'bg-slate-100 text-ink-700 hover:bg-[#0F1115] dark:bg-[#F3F4F6] hover:text-[#2A2F36] dark:bg-white/[0.07] dark:text-slate-200 dark:hover:bg-[#D1D5DB]/15 dark:hover:text-[#0F1115] dark:hover:text-[#F3F4F6]'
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
                          <input type="checkbox" checked={topicProgress[stage.id]?.includes(topic) ?? false} onChange={() => onToggleTopic?.(stage.id, topic)} aria-label={`Mark ${topic} complete`} className="mt-0.5 h-3.5 w-3.5 accent-[#0F1115]" />
                          <span className={topicProgress[stage.id]?.includes(topic) ? 'text-ink-400 line-through dark:text-slate-500' : ''}>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 border-t border-slate-900/[0.06] pt-3.5 dark:border-[#0F1115]/10 dark:border-white/10">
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
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-slate-900/10 bg-white/90 px-3 py-1 text-xs font-semibold text-ink-800 transition-colors hover:border-[#9CA3AF] dark:border-[#4B5563]/40 hover:bg-[#0F1115] dark:bg-[#F3F4F6] hover:text-[#2A2F36] dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-200 dark:hover:border-[#9CA3AF]/40 dark:hover:bg-[#D1D5DB]/10 dark:hover:text-[#0F1115] dark:hover:text-[#F3F4F6]"
                        >
                          <span>{link.title}</span>
                          <span className="text-[11px] text-ink-400">({link.type})</span>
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


