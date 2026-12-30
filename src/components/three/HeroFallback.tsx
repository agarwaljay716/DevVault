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

export function HeroFallback({ onSelectCategory }: HeroFallbackProps) {
  const [active, setActive] = useState<ResourceCategory | null>(null);
  const activeNode = NODES.find((n) => n.category === active) ?? null;
  const activeCount = activeNode ? countFor(activeNode.category) : null;

  return (
    <div className="relative flex h-full min-h-[320px] w-full flex-col overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,color-mix(in_srgb,var(--accent)_18%,transparent),transparent_58%)]" />
      <div aria-hidden="true" className="vault-orbit vault-orbit-one pointer-events-none" />
      <div aria-hidden="true" className="vault-orbit vault-orbit-two pointer-events-none" />
      <div aria-hidden="true" className="vault-orbit vault-orbit-three pointer-events-none" />
      <div aria-hidden="true" className="vault-fallback-core pointer-events-none">
        <div className="vault-fallback-core-inner" />
      </div>

      <div className="relative z-10 flex h-full flex-col justify-end p-4 pt-16 sm:p-6">
        <div className="mb-auto max-w-[260px] self-start rounded-2xl border border-[var(--border)] bg-[var(--surface)]/90 px-4 py-3 shadow-sm backdrop-blur-md">
          {activeNode && activeCount !== null ? (
            <div id="hero-node-tooltip" role="status" aria-live="polite">
              <p className="text-xs font-semibold text-[var(--text)]">{activeNode.label}</p>
              <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">{activeNode.description}</p>
              <p className="mt-2 text-[11px] font-medium text-[var(--text-muted)]">{activeCount} resources</p>
            </div>
          ) : (
            <>
              <p className="text-xs font-semibold text-[var(--text)]">Resource categories</p>
              <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">Hover or tap a category to explore the library.</p>
            </>
          )}
        </div>

        <div className="mt-4 grid max-w-full grid-cols-2 gap-2 self-end sm:max-w-[420px] sm:grid-cols-3">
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
                className={`flex min-w-0 items-center gap-2 rounded-2xl border px-3 py-2.5 text-left shadow-sm backdrop-blur transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] ${isActive ? 'border-[var(--border-strong)] bg-[var(--surface)]' : 'border-[var(--border)] bg-[var(--surface)]/90 hover:border-[var(--border-strong)] hover:bg-[var(--surface)]'}`}
                aria-label={`${node.label}: ${count} resources. ${node.description}`}
                aria-describedby={isActive ? 'hero-node-tooltip' : undefined}
              >
                <span className={`h-2 w-2 shrink-0 rounded-full ${isActive ? 'bg-[var(--accent)]' : 'bg-[var(--text-muted)]/50'}`} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-semibold leading-tight text-[var(--text)]">{node.label}</span>
                  <span className="mt-0.5 block text-[10px] leading-tight text-[var(--text-muted)]">{count} items</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
