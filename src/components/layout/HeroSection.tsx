import { Suspense, lazy, useRef } from 'react';
import { ArrowRight, Compass, Layers3, Search } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { DevResource } from '@/types/devvault';
import { HeroFallback } from '@/components/three/HeroFallback';
import { Magnetic } from '@/components/motion/Magnetic';
import { Reveal } from '@/components/motion/Reveal';
import { useCanRender3D } from '@/hooks/useCanRender3D';
import { ResourceTile } from '@/components/common/ResourceTile';

const VaultScene = lazy(() => import('@/components/three/VaultScene'));

interface HeroSectionProps {
  totalResources: number;
  featuredResources: DevResource[];
  onExplore: () => void;
  onDiscoverCollections: () => void;
  onSelectCategory: (category: DevResource['category']) => void;
}

export function HeroSection({
  totalResources,
  featuredResources,
  onExplore,
  onDiscoverCollections,
  onSelectCategory,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const canRender3D = useCanRender3D();
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] });
  const visualY = useTransform(scrollYProgress, [0, 1], ['0%', '10%']);
  const visualOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.55]);
  const visualStyle = prefersReducedMotion ? undefined : { y: visualY, opacity: visualOpacity };

  return (
    <section
      id="top"
      ref={sectionRef}
      className="hero-mesh relative overflow-hidden border-b border-[var(--border)] px-4 pb-12 pt-8 text-[var(--text)] sm:px-6 sm:pb-16 sm:pt-12 lg:px-8 lg:pb-20"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-12 lg:gap-10">
        <motion.div
          className="relative z-10 lg:col-span-6"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)] shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            BUILD · LEARN · SHARE · GROW
          </div>

          <h1 className="mt-6 max-w-3xl text-balance font-display text-4xl font-bold leading-[1.02] tracking-[-0.04em] text-[var(--text)] sm:text-5xl lg:text-6xl xl:text-[4.25rem]">
            Everything Developers Need.
            <span className="mt-2 block text-[var(--text-muted)]">One Vault.</span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            Discover developer tools, curated GitHub repositories, free courses, PDF handbooks,
            and structured language roadmaps in one clean workspace.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Magnetic strength={4}>
              <button
                type="button"
                onClick={onExplore}
                className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--primary)] px-6 py-3 text-sm font-semibold text-[var(--primary-fg)] shadow-sm hover:opacity-90"
              >
                Explore Resources
                <ArrowRight className="h-4 w-4" />
              </button>
            </Magnetic>
            <button
              type="button"
              onClick={onDiscoverCollections}
              className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 py-3 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
            >
              <Layers3 className="h-4 w-4 text-[var(--accent)]" />
              Discover Collections
            </button>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-[var(--border)] pt-6">
            <div>
              <p className="font-display text-2xl font-bold tabular-nums text-[var(--text)]">{totalResources}+</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Curated resources
              </p>
            </div>
            <div className="h-9 w-px bg-[var(--border)]" aria-hidden="true" />
            <div>
              <p className="font-display text-2xl font-bold tabular-nums text-[var(--text)]">6</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Core categories
              </p>
            </div>
            <div className="h-9 w-px bg-[var(--border)]" aria-hidden="true" />
            <div>
              <p className="font-display text-2xl font-bold text-[var(--text)]">Open</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Free access
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="relative lg:col-span-6"
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.div
            className="relative min-h-[340px] overflow-hidden rounded-3xl border border-[var(--border)] bg-[radial-gradient(circle_at_30%_20%,rgba(37,99,235,0.08),transparent_42%),linear-gradient(180deg,var(--surface)_0%,var(--bg-secondary)_100%)] shadow-card sm:min-h-[420px] lg:min-h-[520px]"
            style={visualStyle}
          >
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(113,113,122,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(113,113,122,0.08)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_75%_75%_at_50%_45%,black_25%,transparent_100%)]" />
            <div className="absolute inset-0">
              {canRender3D ? (
                <Suspense fallback={<HeroFallback onSelectCategory={onSelectCategory} />}>
                  <VaultScene />
                </Suspense>
              ) : (
                <HeroFallback onSelectCategory={onSelectCategory} />
              )}
            </div>

            <div className="pointer-events-none absolute left-4 top-4 z-20 hidden rounded-full border border-[var(--border)] bg-[var(--surface)]/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)] backdrop-blur sm:inline-flex">
              Interactive vault
            </div>
          </motion.div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-sm">
              <p className="text-xs font-semibold text-[var(--text)]">Curated for builders</p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">Tools, repos, courses, books &amp; roadmaps</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-sm sm:text-right">
              <p className="font-mono text-xs font-semibold tabular-nums text-[var(--text)]">
                {totalResources}+ entries
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">Verified &amp; searchable</p>
            </div>
          </div>
        </motion.div>
      </div>

      <Reveal className="mx-auto mt-12 max-w-7xl" delay={0.08}>
        <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
              Inside the vault
            </p>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-muted)]">
              A focused selection of developer resources, ready to explore.
            </p>
          </div>
          <button
            type="button"
            onClick={onExplore}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text)] transition hover:text-[var(--accent)]"
          >
            Browse all resources <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(featuredResources.length ? featuredResources : []).slice(0, 4).map((item) => (
            <ResourceTile
              key={item.id}
              onClick={onExplore}
              className="group rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-card"
              badge={
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--text-secondary)]">
                  <Compass className="h-3 w-3 text-[var(--accent)]" />
                  {item.category.replace('-', ' ')}
                </span>
              }
              icon={
                <Search className="h-3.5 w-3.5 text-[var(--text-muted)] transition group-hover:text-[var(--text)]" />
              }
              title={String(item.title ?? '').trim() || String(item.subtitle ?? '').trim() || 'Untitled resource'}
              description={String(item.subtitle ?? '')}
              titleClassName="mt-3.5 line-clamp-2 text-sm font-semibold leading-snug text-[var(--text)]"
              descriptionClassName="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]"
            />
          ))}
        </div>
      </Reveal>
    </section>
  );
}
