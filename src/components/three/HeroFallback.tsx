import { useState } from 'react';
import { INITIAL_RESOURCES } from '@/data/resources';
import { ResourceCategory } from '@/types/devvault';

type NodeDef = {
  category: ResourceCategory;
  label: string;
  description: string;
  color: string;
};

const NODES: NodeDef[] = [
  { category: 'course-docs', label: 'Courses', description: 'Guided learning paths and course docs.', color: 'bg-[#0F1115] dark:bg-[#D1D5DB]' },
  { category: 'dev-tool', label: 'Dev Tools', description: 'Utilities that speed up development.', color: 'bg-[#4B5563] dark:bg-[#9CA3AF]' },
  { category: 'github-repo', label: 'Repositories', description: 'Open-source projects and codebases.', color: 'bg-[#111827] dark:bg-[#E5E7EB]' },
  { category: 'handbook', label: 'Books', description: 'Handbooks and long-form references.', color: 'bg-[#6B7280] dark:bg-[#9CA3AF]' },
  { category: 'dsa', label: 'DSA', description: 'Practice and data-structures resources.', color: 'bg-[#374151] dark:bg-[#D1D5DB]' },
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
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(156,163,175,0.2),transparent_58%)]" />
      <div aria-hidden="true" className="vault-orbit vault-orbit-one pointer-events-none" />
      <div aria-hidden="true" className="vault-orbit vault-orbit-two pointer-events-none" />
      <div aria-hidden="true" className="vault-orbit vault-orbit-three pointer-events-none" />
      <div aria-hidden="true" className="vault-fallback-core pointer-events-none">
        <div className="vault-fallback-core-inner" />
      </div>

      <div className="relative z-10 flex h-full flex-col justify-end p-4 pt-14 sm:p-5 sm:pt-16">
        <div className="mb-auto max-w-[240px] self-start rounded-2xl border border-[#D5DAE0] bg-white/88 px-4 py-3 shadow-sm backdrop-blur-md dark:border-[#4B5563]/60 dark:bg-[#0F1115]/88">
          {activeNode && activeCount !== null ? (
            <div id="hero-node-tooltip" role="status" aria-live="polite">
              <p className="text-xs font-semibold text-[#11151B] dark:text-[#F3F4F6]">{activeNode.label}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#555D67] dark:text-[#B3BAC4]">{activeNode.description}</p>
              <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#9CA3AF]">Category · {activeCount} resources</p>
            </div>
          ) : (
            <>
              <p className="text-xs font-semibold text-[#11151B] dark:text-[#F3F4F6]">Resource categories</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#89919B]">Hover, focus, or tap a category to see details.</p>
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
                className={`flex min-w-0 items-center gap-2 rounded-2xl border px-3 py-2.5 text-left shadow-sm backdrop-blur transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4B5563] focus-visible:ring-offset-2 dark:focus-visible:ring-[#D1D5DB] dark:focus-visible:ring-offset-[#0F1115] ${isActive ? 'border-[#89919B] bg-white dark:border-[#9CA3AF] dark:bg-[#171A1F]' : 'border-[#D5DAE0] bg-white/90 hover:border-[#89919B] hover:bg-white dark:border-[#4B5563] dark:bg-[#171A1F]/92 dark:hover:border-[#9CA3AF]'}`}
                aria-label={`${node.label}: ${count} resources. ${node.description}`}
                aria-describedby={isActive ? 'hero-node-tooltip' : undefined}
              >
                <span className={`h-2 w-2 shrink-0 rounded-full ${node.color}`} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-semibold leading-tight text-[#11151B] dark:text-[#F3F4F6]">{node.label}</span>
                  <span className="mt-0.5 block text-[10px] leading-tight text-[#6B7280] dark:text-[#9CA3AF]">{count} items</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
