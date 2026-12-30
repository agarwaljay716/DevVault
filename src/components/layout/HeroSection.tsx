import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { ResourceTile } from '@/components/common/ResourceTile';
import { Reveal } from '@/components/motion/Reveal';
import { DURATION, EASE_OUT, staggerDelay } from '@/lib/motion';
import { DevResource, ResourceCategory } from '@/types/devvault';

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
  const entrance = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
      };

  return (
    <section
      id="top"
      className="border-b border-[var(--border)] bg-[var(--bg)] px-4 pb-16 pt-14 sm:px-6 lg:px-8 lg:pb-24 lg:pt-20"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center">
          <motion.div {...entrance} transition={{ duration: DURATION.reveal, ease: EASE_OUT }}>
            <p className="text-sm font-medium text-[var(--accent)]">Developer resource library</p>
            <h1 className="mt-4 max-w-xl text-balance font-display text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-[var(--text)]">
              The resources you keep looking up, kept in one place.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-[var(--text-secondary)]">
              DevVault collects tools, repositories, courses, books, and roadmaps into one searchable
              library, with a personal vault for the things you want to revisit.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onExplore}
                className="tactile-btn inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--primary)] px-5 text-sm font-medium text-[var(--primary-fg)] hover:opacity-90"
              >
                Browse resources
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={onDiscoverCollections}
                className="tactile-btn inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
              >
                See how it works
              </button>
            </div>

            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-[var(--border)] pt-6">
              <div>
                <dt className="text-sm text-[var(--text-muted)]">Resources</dt>
                <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-[var(--text)]">
                  {totalResources}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--text-muted)]">Categories</dt>
                <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-[var(--text)]">
                  {activeCategories.length}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--text-muted)]">Featured</dt>
                <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-[var(--text)]">
                  {featuredCount}
                </dd>
              </div>
            </dl>
          </motion.div>

          <motion.div
            {...entrance}
            transition={{ duration: DURATION.reveal, delay: 0.08, ease: EASE_OUT }}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-card sm:p-6"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[var(--text)]">Library index</p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  {totalResources} resources across {activeCategories.length} categories
                </p>
              </div>
              <span className="text-xs tabular-nums text-[var(--text-muted)]">Live catalog</span>
            </div>

            <div
              className="mt-5 flex h-3 w-full overflow-hidden rounded-full bg-[var(--surface-2)]"
              role="img"
              aria-label="Share of resources by category"
            >
              {activeCategories.map((item, index) => (
                <span
                  key={item.category}
                  className="h-full bg-[var(--accent)]"
                  style={{
                    width: `${(item.count / total) * 100}%`,
                    opacity: Math.max(0.28, 1 - index * 0.1),
                  }}
                />
              ))}
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {activeCategories.map((item) => (
                <button
                  key={item.category}
                  type="button"
                  onClick={() => onSelectCategory(item.category)}
                  className="flex items-center justify-between gap-3 rounded-lg border border-transparent px-3 py-2 text-left transition-colors duration-150 hover:border-[var(--border)] hover:bg-[var(--surface-2)]"
                >
                  <span className="min-w-0 truncate text-sm text-[var(--text-secondary)]">{item.label}</span>
                  <span className="shrink-0 text-sm font-medium tabular-nums text-[var(--text)]">
                    {item.count}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        </div>

        {featured.length > 0 && (
          <div className="mt-14">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-display text-xl font-semibold text-[var(--text)]">Featured resources</h2>
              <button
                type="button"
                onClick={onExplore}
                className="inline-flex items-center gap-1 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text)]"
              >
                View all
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {featured.map((item, index) => (
                <Reveal key={item.id} className="h-full" delay={staggerDelay(index)}>
                  <ResourceTile
                    title={item.title}
                    description={item.subtitle}
                    eyebrow={CATEGORY_LABELS[item.category]}
                    icon={<ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />}
                    trailing="Open details"
                    onClick={() => onSelectResource(item)}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
