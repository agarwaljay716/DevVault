import { PointerEvent, useRef } from 'react';
import dynamic from 'next/dynamic';
import { ArrowRight, ArrowUpRight, BookOpen, Layers, Sparkles, Star } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ResourceTile } from '@/components/common/ResourceTile';
import { OdometerNumber } from '@/components/common/OdometerNumber';
import { Magnetic } from '@/components/motion/Magnetic';
import { Reveal } from '@/components/motion/Reveal';
import { TiltCard } from '@/components/motion/TiltCard';
import { HeroFallback } from '@/components/three/HeroFallback';
import { useCanRender3D } from '@/hooks/useCanRender3D';
import {
  DURATION,
  EASE_OUT,
  staggerDelay,
  wordRevealContainer,
  wordRevealItem,
} from '@/lib/motion';
import { DevResource, ResourceCategory } from '@/types/devvault';

const VaultScene = dynamic(() => import('@/components/three/VaultScene'), {
  ssr: false,
  loading: () => <div className="dv-stage-bg h-full w-full" aria-hidden="true" />,
});

interface HeroSectionProps {
  totalResources: number;
  resources: DevResource[];
  featuredResources: DevResource[];
  onExplore: () => void;
  onDiscoverCollections: () => void;
  onSelectCategory: (category: ResourceCategory) => void;
  onSelectResource: (resource: DevResource) => void;
}

const CATEGORY_LABELS: Record<ResourceCategory, string> = {
  'course-docs': 'Courses and docs',
  'github-repo': 'GitHub repositories',
  'dev-tool': 'Developer tools',
  handbook: 'Books and notes',
  roadmap: 'Roadmaps',
  dsa: 'DSA and algorithms',
  'web-dev': 'Web development',
  'ai-ml': 'AI and ML',
  'iot-embedded': 'IoT and embedded',
};

const CATEGORY_ORDER: ResourceCategory[] = [
  'course-docs',
  'github-repo',
  'dev-tool',
  'handbook',
  'roadmap',
  'dsa',
  'web-dev',
  'ai-ml',
  'iot-embedded',
];

const HEADLINE: { word: string; gradient?: boolean }[] = [
  { word: 'The' },
  { word: 'resources' },
  { word: 'you' },
  { word: 'keep' },
  { word: 'looking' },
  { word: 'up,', },
  { word: 'kept', gradient: true },
  { word: 'in', gradient: true },
  { word: 'one', gradient: true },
  { word: 'place.', gradient: true },
];

const MARQUEE_TOPICS = [
  'React', 'TypeScript', 'DSA', 'Machine Learning', 'System Design', 'Open Source',
  'Web Development', 'Roadmaps', 'Free Books', 'Dev Tools', 'IoT & Embedded', 'Interview Prep',
];

function trackSpotlight(event: PointerEvent<HTMLElement>) {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${((event.clientX - rect.left) / rect.width) * 100}%`);
  el.style.setProperty('--my', `${((event.clientY - rect.top) / rect.height) * 100}%`);
}

export function HeroSection({
  totalResources,
  resources,
  featuredResources,
  onExplore,
  onDiscoverCollections,
  onSelectCategory,
  onSelectResource,
}: HeroSectionProps) {
  const counts = CATEGORY_ORDER.map((category) => ({
    category,
    label: CATEGORY_LABELS[category],
    count: resources.filter((item) => item.category === category).length,
  }));
  const activeCategories = counts.filter((item) => item.count > 0);
  const featured = featuredResources.slice(0, 3);
  const total = Math.max(totalResources, 1);
  const featuredCount = featuredResources.length;
  const prefersReducedMotion = useReducedMotion();
  const canRender3D = useCanRender3D();
  const sectionRef = useRef<HTMLElement>(null);

  // Gentle scroll parallax: the 3D stage drifts slower than the copy.
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const stageY = useTransform(scrollYProgress, [0, 1], [0, 56]);
  const glowOpacity = useTransform(scrollYProgress, [0, 1], [0.55, 0.15]);

  const fadeUp = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
      };

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative overflow-x-clip border-b border-[var(--border)] bg-transparent px-4 pb-12 pt-8 sm:px-6 lg:px-8 lg:pb-14 lg:pt-10"
    >
      {/* Atmospheric depth washes — restrained, cinematic */}
      <motion.div
        aria-hidden="true"
        style={prefersReducedMotion ? undefined : { opacity: glowOpacity }}
        className="pointer-events-none absolute -left-48 top-0 h-[440px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.16),transparent_66%)] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-20 h-[400px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(148,163,184,0.14),transparent_66%)] blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl">
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] xl:items-center xl:gap-10">
          {/* ------- Copy ------- */}
          <motion.div {...fadeUp} transition={{ duration: DURATION.reveal, ease: EASE_OUT }}>
            <p className="dv-glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)]">
              <span className="dv-live-dot inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 text-emerald-500" aria-hidden="true" />
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Developer resource library
            </p>

            {prefersReducedMotion ? (
              <h1 className="mt-5 max-w-xl text-balance font-display text-[clamp(2.35rem,5.2vw,3.1rem)] font-semibold leading-[1.06] xl:text-[clamp(2.8rem,3.7vw,3.6rem)] tracking-[-0.03em] text-[var(--text)]">
                The resources you keep looking up,{' '}
                <span className="dv-gradient-text">kept in one place.</span>
              </h1>
            ) : (
              <motion.h1
                variants={wordRevealContainer}
                initial="hidden"
                animate="show"
                className="mt-5 max-w-xl text-balance font-display text-[clamp(2.35rem,5.2vw,3.1rem)] font-semibold leading-[1.08] xl:text-[clamp(2.8rem,3.7vw,3.6rem)] tracking-[-0.03em] text-[var(--text)]"
                aria-label="The resources you keep looking up, kept in one place."
              >
                {HEADLINE.map(({ word, gradient }) => (
                  <span key={word} aria-hidden="true" className="inline-block overflow-hidden pb-[0.14em] -mb-[0.14em] align-bottom">
                    <motion.span
                      variants={wordRevealItem}
                      className={`inline-block will-change-transform ${gradient ? 'dv-gradient-text' : ''}`}
                    >
                      {word}&nbsp;
                    </motion.span>
                  </span>
                ))}
              </motion.h1>
            )}

            <p className="mt-5 max-w-lg text-[15px] leading-7 text-[var(--text-secondary)] sm:text-base">
              DevVault collects tools, repositories, courses, books, and roadmaps into one
              searchable library — with a personal vault for the things you want to revisit.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Magnetic>
                <button
                  type="button"
                  onClick={onExplore}
                  className="dv-gradient-primary dv-btn-3d dv-shine tactile-btn group/btn inline-flex h-12 items-center gap-2 rounded-2xl px-6 text-sm font-semibold"
                >
                  Browse resources
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" strokeWidth={2} aria-hidden="true" />
                </button>
              </Magnetic>
              <Magnetic>
                <button
                  type="button"
                  onClick={onDiscoverCollections}
                  className="dv-glass dv-btn-3d tactile-btn group/btn inline-flex h-12 items-center gap-2 rounded-2xl px-6 text-sm font-semibold text-[var(--text)]"
                >
                  See how it works
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </Magnetic>
            </div>

            <dl className="mt-8 grid max-w-md grid-cols-3 gap-5 border-t border-[var(--border)] pt-6">
              <div>
                <dt className="text-sm text-[var(--text-muted)]">Resources</dt>
                <dd className="mt-1.5 font-display text-3xl font-semibold tabular-nums text-[var(--text)]">
                  <OdometerNumber value={totalResources} />
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--text-muted)]">Categories</dt>
                <dd className="mt-1.5 font-display text-3xl font-semibold tabular-nums text-[var(--text)]">
                  <OdometerNumber value={activeCategories.length} />
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--text-muted)]">Featured</dt>
                <dd className="mt-1.5 font-display text-3xl font-semibold tabular-nums text-[var(--text)]">
                  <OdometerNumber value={featuredCount} />
                </dd>
              </div>
            </dl>
          </motion.div>

          {/* ------- 3D stage + library index ------- */}
          <motion.div
            {...fadeUp}
            transition={{ duration: DURATION.reveal, delay: 0.1, ease: EASE_OUT }}
            style={prefersReducedMotion ? undefined : { y: stageY }}
            className="relative"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-6 -z-10 rounded-[40px] bg-[conic-gradient(from_140deg,rgba(52,211,153,0.18),rgba(148,163,184,0.14),rgba(20,184,166,0.12),rgba(52,211,153,0.18))] opacity-40 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-10 -z-20 rounded-[48px] bg-[radial-gradient(ellipse_at_50%_45%,rgba(16,185,129,0.22),transparent_62%)] opacity-90 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-2 -top-2 -z-10 h-24 w-24 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] opacity-80 shadow-[var(--dv-shadow-rest)] [transform:rotate(-7deg)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-3 -right-2 -z-10 h-20 w-28 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] opacity-70 shadow-[var(--dv-shadow-rest)] [transform:rotate(6deg)]"
            />
            <div
              onPointerMove={trackSpotlight}
              className="dv-metal dv-halo dv-spotlight dv-border-beam relative rounded-[26px] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-display text-base font-semibold text-[var(--text)]">Library index</p>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    {totalResources} resources across {activeCategories.length} categories
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)]/70 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                  <span className="dv-live-dot h-1.5 w-1.5 rounded-full bg-emerald-500 text-emerald-500" aria-hidden="true" />
                  Live catalog
                </span>
              </div>

              <div className="dv-stage-bg relative mt-4 h-[340px] overflow-hidden rounded-[20px] border border-[var(--border-strong)] shadow-[inset_0_1px_0_var(--dv-metal-edge),inset_0_-18px_40px_-24px_var(--dv-metal-rim),var(--dv-shadow-rest)] sm:h-[390px] xl:h-[420px]">
                {canRender3D ? (
                  <VaultScene />
                ) : (
                  <HeroFallback onSelectCategory={onSelectCategory} />
                )}

                {/* Levitation chips over the WebGL scene (fallback has its own interactive controls) */}
                {canRender3D && (<>
                <div
                  aria-hidden="true"
                  className="dv-chip-glass dv-float pointer-events-none absolute left-4 top-4 flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5"
                >
                  <span className="dv-gradient-mark flex h-8 w-8 items-center justify-center rounded-xl">
                    <Layers className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <span>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Resources</span>
                    <span className="block font-display text-sm font-semibold tabular-nums text-[var(--text)]">
                      <OdometerNumber value={totalResources} />
                    </span>
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  style={{ animationDelay: '-3s' }}
                  className="dv-chip-glass dv-float-slow pointer-events-none absolute bottom-4 right-4 hidden items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:flex"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#2DD4BF,#10B981)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
                    <Star className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <span>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Featured</span>
                    <span className="block font-display text-sm font-semibold tabular-nums text-[var(--text)]">
                      <OdometerNumber value={featuredCount} />
                    </span>
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  style={{ animationDelay: '-1.5s' }}
                  className="dv-chip-glass dv-float pointer-events-none absolute right-4 top-4 hidden items-center gap-2 rounded-full py-1.5 pl-2 pr-3 md:flex"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
                  <span className="text-[11px] font-semibold text-[var(--text)]">Books &amp; PDFs included</span>
                </div>
                </>)}
              </div>

              <div
                className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-[var(--surface-2)] shadow-[inset_0_1px_3px_rgba(10,18,15,0.12)]"
                role="img"
                aria-label="Share of resources by category"
              >
                {activeCategories.map((item, index) => (
                  <motion.span
                    key={item.category}
                    className="h-full"
                    initial={prefersReducedMotion ? false : { width: '0%' }}
                    whileInView={{ width: `${(item.count / total) * 100}%` }}
                    viewport={{ once: true, amount: 0.6 }}
                    transition={{ duration: 0.9, delay: 0.15 + index * 0.06, ease: EASE_OUT }}
                    style={{
                      backgroundImage:
                        index % 3 === 0
                          ? 'linear-gradient(90deg, #10B981, #14B8A6)'
                          : index % 3 === 1
                            ? 'linear-gradient(90deg, #2DD4BF, #10B981)'
                            : 'linear-gradient(90deg, #14B8A6, #94A3B8)',
                    }}
                  />
                ))}
              </div>

              <div className="mt-4 grid gap-1 sm:grid-cols-2">
                {activeCategories.map((item) => (
                  <button
                    key={item.category}
                    type="button"
                    onClick={() => onSelectCategory(item.category)}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left transition-all duration-200 ease-out hover:translate-x-0.5 hover:border-[var(--border)] hover:bg-[var(--surface-2)] active:scale-[0.99]"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)] opacity-60 transition-all duration-200 group-hover:scale-150 group-hover:opacity-100" aria-hidden="true" />
                      <span className="min-w-0 truncate text-[13px] text-[var(--text-secondary)]">{item.label}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 text-[13px] font-medium tabular-nums text-[var(--text)]">
                      {item.count}
                      <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)] opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Topics ticker */}
        <div className="dv-marquee mt-10 border-y border-[var(--border)] py-3" aria-hidden="true">
          <div className="dv-marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center">
                {MARQUEE_TOPICS.map((topic) => (
                  <span key={`${copy}-${topic}`} className="flex items-center gap-6 pr-6 font-display text-sm font-medium uppercase tracking-[0.18em] text-[var(--text-muted)]">
                    {topic}
                    <Sparkles className="h-3 w-3 text-[var(--accent)] opacity-70" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {featured.length > 0 && (
          <div className="mt-10">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[var(--accent)]">Hand-picked</p>
                <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--text)]">Featured resources</h2>
              </div>
              <button
                type="button"
                onClick={onExplore}
                className="group inline-flex items-center gap-1 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text)]"
              >
                View all
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {featured.map((item, index) => (
                <Reveal key={item.id} className="h-full" delay={staggerDelay(index)}>
                  <TiltCard intensity={4} className="h-full rounded-2xl">
                    <ResourceTile
                      title={item.title}
                      description={item.subtitle}
                      eyebrow={CATEGORY_LABELS[item.category]}
                      icon={<ArrowUpRight className="dv-pop h-4 w-4" strokeWidth={1.75} />}
                      trailing="Open details"
                      onClick={() => onSelectResource(item)}
                      className="dv-card-3d h-full"
                    />
                  </TiltCard>
                </Reveal>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
