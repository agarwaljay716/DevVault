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
  const visualY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const visualOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.45]);
  const visualStyle = prefersReducedMotion ? undefined : { y: visualY, opacity: visualOpacity };

  return (
    <section id="top" ref={sectionRef} className="relative overflow-hidden border-b border-[#D5DAE0] bg-[#F2F4F7] px-4 pb-10 pt-8 text-[#11151B] sm:px-6 sm:pb-14 sm:pt-12 lg:px-8 lg:pb-16 dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-white/70 blur-3xl dark:bg-white/[0.04]" />
        <div className="absolute right-0 top-10 h-96 w-96 rounded-full bg-[#D5DAE0]/70 blur-3xl dark:bg-[#D1D5DB]/10" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#D5DAE0] to-transparent dark:via-[#4B5563]/60" />
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-12 lg:gap-8">
        <motion.div
          className="relative z-10 lg:col-span-6"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D5DAE0] bg-white/60 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#555D67] dark:border-[#4B5563] dark:bg-white/[0.03] dark:text-[#D1D5DB]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#555D67] dark:bg-[#D1D5DB]" />
            BUILD Â· LEARN Â· SHARE Â· GROW
          </div>

          <h1 className="mt-6 max-w-3xl text-balance font-display text-4xl font-bold leading-[0.98] tracking-[-0.045em] text-[#11151B] sm:text-5xl lg:text-6xl xl:text-[4.5rem] dark:text-[#F3F4F6]">
            Everything Developers Need.
            <span className="mt-2 block text-dv-muted dark:text-dv-muted-dark">One Vault.</span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-[#555D67] sm:text-lg dark:text-[#B3BAC4]">
            Discover powerful developer tools, curated repositories, programming courses and essential
            resources. Everything you need to build smarter, learn faster and create more.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Magnetic strength={4}>
              <button
                type="button"
                onClick={onExplore}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#202831] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#11151B] dark:bg-[#E8EBEF] dark:text-[#141920] dark:hover:bg-white"
              >
                Explore Resources
                <ArrowRight className="h-4 w-4" />
              </button>
            </Magnetic>
            <button
              type="button"
              onClick={onDiscoverCollections}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#BFC7D1] bg-white/50 px-7 py-3 text-sm font-semibold text-[#202831] transition hover:border-[#89919B] hover:bg-white dark:border-[#4B5563] dark:bg-transparent dark:text-[#F3F4F6] dark:hover:bg-white/[0.04]"
            >
              <Layers3 className="h-4 w-4 text-[#D1D5DB]" />
              Discover Collections
            </button>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-[#D5DAE0] pt-6 dark:border-[#2A2F36]">
            <div>
              <p className="font-display text-2xl font-bold text-dv-text dark:text-dv-text-dark">{totalResources}+</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-[0.14em] text-dv-faint dark:text-dv-faint-dark">Curated resources</p>
            </div>
            <div className="h-10 w-px bg-[#D5DAE0] dark:bg-[#2A2F36]" aria-hidden="true" />
            <div>
              <p className="font-display text-2xl font-bold text-dv-text dark:text-dv-text-dark">6</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-[0.14em] text-dv-faint dark:text-dv-faint-dark">Resource collections</p>
            </div>
            <div className="h-10 w-px bg-[#D5DAE0] dark:bg-[#2A2F36]" aria-hidden="true" />
            <div>
              <p className="font-display text-2xl font-bold text-dv-text dark:text-dv-text-dark">Free</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-[0.14em] text-dv-faint dark:text-dv-faint-dark">Open access</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="relative lg:col-span-6"
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.div
            className="relative min-h-[360px] overflow-hidden rounded-[28px] border border-[#D5DAE0] bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.95),transparent_35%),radial-gradient(circle_at_70%_70%,rgba(156,163,175,0.24),transparent_40%),linear-gradient(180deg,#FAFBFC_0%,#E9EDF1_100%)] shadow-[0_25px_80px_-45px_rgba(17,21,27,.5)] dark:border-[#343B45] dark:bg-[radial-gradient(circle_at_30%_20%,rgba(243,244,246,0.12),transparent_35%),radial-gradient(circle_at_70%_70%,rgba(156,163,175,0.12),transparent_40%),linear-gradient(180deg,#171A1F_0%,#0F1115_100%)] sm:min-h-[440px] lg:min-h-[560px]"
            style={visualStyle}
          >
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(17,21,27,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(17,21,27,0.06)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(ellipse_70%_70%_at_50%_45%,black_30%,transparent_100%)] dark:bg-[linear-gradient(rgba(209,213,219,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(209,213,219,0.05)_1px,transparent_1px)]" />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_35%,rgba(233,237,241,0.7)_100%)] dark:bg-[radial-gradient(circle_at_50%_50%,transparent_35%,rgba(15,17,21,0.65)_100%)]" />
            <div className="absolute inset-0">
              {canRender3D ? (
                <Suspense fallback={<HeroFallback onSelectCategory={onSelectCategory} />}>
                  <VaultScene />
                </Suspense>
              ) : (
                <HeroFallback onSelectCategory={onSelectCategory} />
              )}
            </div>

            <div className="pointer-events-none absolute left-5 top-5 z-20 hidden rounded-full border border-[#BFC7D1] bg-white/85 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#555D67] backdrop-blur dark:border-[#4B5563]/70 dark:bg-[#171A1F]/85 dark:text-[#D1D5DB] sm:inline-flex">
              Resource index
            </div>
          </motion.div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#DDDDDD] bg-[#F7F7F7] px-4 py-3 shadow-sm dark:border-[#333333] dark:bg-[#181818]">
              <p className="text-xs font-semibold text-[#000000] dark:text-[#FFFFFF]">Curated for builders</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#333333] dark:text-[#D0D0D0]">Tools, repos, courses, books & roadmaps</p>
            </div>
            <div className="rounded-2xl border border-[#DDDDDD] bg-[#F7F7F7] px-4 py-3 shadow-sm dark:border-[#333333] dark:bg-[#181818] sm:text-right">
              <p className="font-mono text-xs text-[#333333] dark:text-[#D0D0D0]">{totalResources}+ entries</p>
              <p className="mt-1 text-[11px] text-[#333333] dark:text-[#D0D0D0]">organized by category</p>
            </div>
          </div>
        </motion.div>
      </div>

      <Reveal className="mx-auto mt-10 max-w-7xl" delay={0.1}>
        <div className="flex flex-col gap-4 border-t border-[#D5DAE0] pt-6 dark:border-[#2A2F36] sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-dv-faint dark:text-dv-faint-dark">Inside the vault</p>
            <p className="mt-2 max-w-2xl text-sm text-dv-muted dark:text-dv-muted-dark">A focused selection of developer resources, ready to explore.</p>
          </div>
          <button type="button" onClick={onExplore} className="inline-flex items-center gap-2 text-sm font-semibold text-[#202831] transition hover:text-dv-text dark:text-dv-text-dark dark:hover:text-white">
            Browse all resources <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(featuredResources.length ? featuredResources : []).slice(0, 4).map((item) => (
            <ResourceTile
              key={item.id}
              onClick={onExplore}
              className="group rounded-2xl border border-[#DDDDDD] bg-[#F7F7F7] p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#999999] hover:shadow-md dark:border-[#333333] dark:bg-[#181818] dark:hover:border-[#555555]"
              badge={
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDDDDD] bg-[#FFFFFF] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#333333] dark:border-[#555555] dark:bg-[#111111] dark:text-[#D0D0D0]">
                  <Compass className="h-3 w-3" />
                  {item.category.replace('-', ' ')}
                </span>
              }
              icon={<Search className="h-3.5 w-3.5 text-[#555555] transition group-hover:text-[#000000] dark:text-[#A0A0A0] dark:group-hover:text-[#FFFFFF]" />}
              title={String(item.title ?? '').trim() || String(item.subtitle ?? '').trim() || 'Untitled resource'}
              description={String(item.subtitle ?? '')}
              titleClassName="mt-4 line-clamp-2 text-sm font-semibold leading-snug text-[#000000] dark:text-[#FFFFFF]"
              descriptionClassName="mt-2 line-clamp-2 text-xs leading-relaxed text-[#333333] dark:text-[#D0D0D0]"
            />
          ))}
        </div>
      </Reveal>
    </section>
  );
}

