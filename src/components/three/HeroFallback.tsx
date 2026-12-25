import { useState } from 'react';
import type { CSSProperties } from 'react';
import { INITIAL_RESOURCES } from '@/data/resources';
import { ResourceCategory } from '@/types/devvault';

type NodeDef = {
  category: ResourceCategory;
  label: string;
  description: string;
  color: string;
  style: CSSProperties;
  delay: string;
  hideOnMobile?: boolean;
};

const NODES: NodeDef[] = [
  { category: 'course-docs', label: 'Courses', description: 'Guided learning paths and course docs.', color: 'bg-[#0F1115] dark:bg-[#D1D5DB]', style: { top: '14%', left: '10%' }, delay: '0s' },
  { category: 'dev-tool', label: 'Dev Tools', description: 'Utilities that speed up development.', color: 'bg-[#4B5563] dark:bg-[#9CA3AF]', style: { top: '24%', right: '8%' }, delay: '-1.2s', hideOnMobile: true },
  { category: 'github-repo', label: 'Repositories', description: 'Open-source projects and codebases.', color: 'bg-[#111827] dark:bg-[#E5E7EB]', style: { bottom: '28%', left: '12%' }, delay: '-2.1s' },
  { category: 'handbook', label: 'Books', description: 'Handbooks and long-form references.', color: 'bg-[#6B7280] dark:bg-[#9CA3AF]', style: { bottom: '14%', right: '16%' }, delay: '-0.8s', hideOnMobile: true },
  { category: 'dsa', label: 'DSA', description: 'Practice and data-structures resources.', color: 'bg-[#374151] dark:bg-[#D1D5DB]', style: { top: '46%', right: '5%' }, delay: '-1.8s' },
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
    <div className="relative flex h-full min-h-[320px] w-full items-center justify-center overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(156,163,175,0.2),transparent_58%)]" />
      <div aria-hidden="true" className="vault-orbit vault-orbit-one" />
      <div aria-hidden="true" className="vault-orbit vault-orbit-two" />
      <div aria-hidden="true" className="vault-orbit vault-orbit-three" />
      <div aria-hidden="true" className="vault-fallback-core">
        <div className="vault-fallback-core-inner" />
      </div>

      <div className="absolute inset-0">
        {NODES.map((node) => {
          const count = countFor(node.category);
          const isActive = active === node.category;
          return (
            <div key={node.category} className={`absolute ${node.hideOnMobile ? 'hidden sm:block' : ''}`} style={node.style}>
              <button
                type="button"
                onClick={() => onSelectCategory?.(node.category)}
                onMouseEnter={() => setActive(node.category)}
                onMouseLeave={() => setActive((c) => (c === node.category ? null : c))}
                onFocus={() => setActive(node.category)}
                onBlur={() => setActive((c) => (c === node.category ? null : c))}
                className={`vault-fallback-chip group pointer-events-auto relative flex items-center gap-2 rounded-full border px-3 py-2 text-left shadow-sm backdrop-blur transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4B5563] focus-visible:ring-offset-2 dark:focus-visible:ring-[#D1D5DB] dark:focus-visible:ring-offset-[#0F1115] ${isActive ? 'border-[#89919B] bg-white dark:border-[#9CA3AF] dark:bg-[#171A1F]' : 'border-[#D5DAE0] bg-white/90 hover:border-[#89919B] hover:bg-white dark:border-[#4B5563] dark:bg-[#171A1F]/92 dark:hover:border-[#9CA3AF]'}`}
                style={{ animationDelay: node.delay }}
                aria-label={`${node.label}: ${count} resources. ${node.description}`}
                aria-describedby={isActive ? 'hero-node-tooltip' : undefined}
              >
                <span className={`h-2 w-2 shrink-0 rounded-full ${node.color}`} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-[11px] font-semibold leading-none text-[#11151B] dark:text-[#F3F4F6]">{node.label}</span>
                  <span className="mt-1 block text-[10px] leading-none text-[#6B7280] dark:text-[#9CA3AF]">{count} resources</span>
                </span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="pointer-events-none absolute left-5 top-14 z-10 hidden max-w-[220px] sm:block">
        <div className="rounded-2xl border border-[#D5DAE0] bg-white/88 px-4 py-3 shadow-sm backdrop-blur-md dark:border-[#4B5563]/60 dark:bg-[#0F1115]/88">
          {activeNode && activeCount !== null ? (
            <div id="hero-node-tooltip" role="status" aria-live="polite">
              <p className="text-xs font-semibold text-[#11151B] dark:text-[#F3F4F6]">{activeNode.label}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#555D67] dark:text-[#B3BAC4]">{activeNode.description}</p>
              <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#9CA3AF]">Category · {activeCount} resources</p>
            </div>
          ) : (
            <>
              <p className="text-xs font-semibold text-[#11151B] dark:text-[#F3F4F6]">Resource categories</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#89919B]">Hover or focus a node to see details. Click to open that category.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
