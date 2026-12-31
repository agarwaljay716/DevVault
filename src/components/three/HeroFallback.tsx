import { useState } from 'react';
import { INITIAL_RESOURCES } from '@/data/resources';
import { ResourceCategory } from '@/types/devvault';

type NodeDef = {
  category: ResourceCategory;
  label: string;
  description: string;
};

const NODES: NodeDef[] = [
  { category: 'course-docs', label: 'Courses', description: 'Guided learning paths and course docs.' },
  { category: 'dev-tool', label: 'Dev Tools', description: 'Utilities that speed up development.' },
  { category: 'github-repo', label: 'Repositories', description: 'Open-source projects and codebases.' },
  { category: 'handbook', label: 'Books', description: 'Handbooks and long-form references.' },
  { category: 'dsa', label: 'DSA', description: 'Practice and data-structures resources.' },
];

function countFor(category: ResourceCategory): number {
  return INITIAL_RESOURCES.filter((r) => r.category === category).length;
}

interface HeroFallbackProps {
  onSelectCategory?: (category: ResourceCategory) => void;
}

/**
 * CSS-only 3D stage used when WebGL is unavailable (mobile, save-data,
 * reduced motion): tilting orbit rings around a floating gem, over the
 * spatial vault artwork, with tappable category nodes.
 */
export function HeroFallback({ onSelectCategory }: HeroFallbackProps) {
  const [active, setActive] = useState<ResourceCategory | null>(null);
  const activeNode = NODES.find((n) => n.category === active) ?? null;
  const activeCount = activeNode ? countFor(activeNode.category) : null;

  return (
    <div className="vault-stage-3d relative flex h-full min-h-[320px] w-full flex-col overflow-hidden">
      <img
        src="/spatial-vault-3d.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 dark:opacity-45"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_30%,var(--surface)_96%)] opacity-80" />
      <div aria-hidden="true" className="dv-stage-bg pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="vault-orbit vault-orbit-one" />
      <div aria-hidden="true" className="vault-orbit vault-orbit-two" />
      <div aria-hidden="true" className="vault-orbit vault-orbit-three" />
      <div aria-hidden="true" className="vault-fallback-core">
        <div className="vault-fallback-core-inner" />
      </div>

      <div className="relative z-10 flex h-full flex-col justify-end p-4 pt-16 sm:p-6">
        <div className="dv-chip-glass dv-float-slow mb-auto max-w-[260px] self-start rounded-2xl px-4 py-3">
          {activeNode && activeCount !== null ? (
            <div id="hero-node-tooltip" role="status" aria-live="polite">
              <p className="text-xs font-semibold text-[var(--text)]">{activeNode.label}</p>
              <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">{activeNode.description}</p>
              <p className="mt-2 text-xs font-medium tabular-nums text-[var(--accent)]">{activeCount} resources</p>
            </div>
          ) : (
            <>
              <p className="text-xs font-semibold text-[var(--text)]">Resource categories</p>
              <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">Hover or tap a category to explore the library.</p>
            </>
          )}
        </div>

        <div className="mt-4 grid max-w-full grid-cols-2 gap-2 self-end sm:max-w-[430px] sm:grid-cols-3">
          {NODES.map((node) => {
            const count = countFor(node.category);
            const isActive = active === node.category;
            return (
              <button
                key={node.category}
                type="button"
                onClick={() => onSelectCategory?.(node.category)}
                onMouseEnter={() => setActive(node.category)}
                onMouseLeave={() => setActive((c) => (c === node.category ? null : c))}
                onFocus={() => setActive(node.category)}
                onBlur={() => setActive((c) => (c === node.category ? null : c))}
                className={`dv-card-3d dv-chip-glass flex min-w-0 items-center gap-2 rounded-2xl px-3 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] ${isActive ? 'border-[var(--border-strong)]' : ''}`}
                aria-label={`${node.label}: ${count} resources. ${node.description}`}
                aria-describedby={isActive ? 'hero-node-tooltip' : undefined}
              >
                <span className={`dv-pop h-2 w-2 shrink-0 rounded-full ${isActive ? 'bg-[var(--accent)]' : 'bg-[var(--text-muted)]/50'}`} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold leading-tight text-[var(--text)]">{node.label}</span>
                  <span className="mt-1 block text-xs leading-tight text-[var(--text-muted)] tabular-nums">{count} items</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
