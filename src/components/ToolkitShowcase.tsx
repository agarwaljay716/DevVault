import { ArrowUpRight, BookOpen, Boxes, FolderLock, GitFork, LibraryBig, Wrench } from 'lucide-react';
import { Reveal } from './motion/Reveal';
import { ResourceCategory } from '../types/devvault';

interface ToolkitShowcaseProps {
  onJumpToCategory: (cat: ResourceCategory) => void;
  onJumpToRoadmaps: () => void;
}

const cards: Array<{
  title: string;
  description: string;
  category?: ResourceCategory;
  roadmap?: boolean;
  size: string;
  visual: 'tools' | 'repos' | 'learn' | 'pdf' | 'collections' | 'vault';
  icon: typeof Wrench;
}> = [
  { title: 'Developer Tools', description: 'Discover useful tools that improve developer productivity.', category: 'dev-tool', size: 'lg:col-span-7', visual: 'tools', icon: Wrench },
  { title: 'GitHub Repositories', description: 'Explore useful open-source repositories and developer projects.', category: 'github-repo', size: 'lg:col-span-5', visual: 'repos', icon: GitFork },
  { title: 'Learning Resources', description: 'Access programming courses, tutorials and technical documentation.', category: 'course-docs', size: 'lg:col-span-4', visual: 'learn', icon: BookOpen },
  { title: 'PDF Library', description: 'Discover technical books and programming references.', size: 'lg:col-span-4', visual: 'pdf', icon: LibraryBig },
  { title: 'Developer Collections', description: 'Explore curated collections of useful resources.', size: 'lg:col-span-4', visual: 'collections', icon: Boxes },
  { title: 'Personal Vault', description: 'Save, organize and access your favourite resources.', size: 'lg:col-span-12', visual: 'vault', icon: FolderLock },
];

function Visual({ kind }: { kind: (typeof cards)[number]['visual'] }) {
  const base = 'pointer-events-none absolute inset-0 z-0';
  if (kind === 'tools') {
    return (
      <div className={base}>
        <div className="absolute right-6 top-8 grid grid-cols-2 gap-3 sm:right-10 sm:gap-4">
          {['API', 'JSON', 'REGEX', 'DOCS'].map((t, i) => (
            <div key={t} className={`rounded-2xl border border-[#9CA3AF] dark:border-[#4B5563]/70 bg-white/85 dark:bg-[#F3F4F6]/70 px-4 py-3 backdrop-blur ${i === 0 ? 'translate-y-6' : ''}`}>
              <div className="h-2 w-10 rounded-full bg-[#9CA3AF]/50" />
              <p className="mt-3 font-mono text-xs tracking-[0.18em] text-[#0F1115] dark:text-[#F3F4F6]">{t}</p>
            </div>
          ))}
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-[#171A1F] to-transparent" />
      </div>
    );
  }
  if (kind === 'repos') {
    return (
      <div className={base}>
        <svg className="absolute right-2 top-2 h-full w-[90%] text-[#2A2F36] dark:text-[#D1D5DB]/40" viewBox="0 0 320 220" fill="none">
          <circle cx="70" cy="70" r="16" stroke="currentColor" />
          <circle cx="170" cy="52" r="16" stroke="currentColor" />
          <circle cx="250" cy="110" r="16" stroke="currentColor" />
          <circle cx="150" cy="150" r="16" stroke="currentColor" />
          <path d="M86 70h68M180 66l54 32M236 122l-70 22M134 145l-50-60" stroke="currentColor" />
          <circle cx="70" cy="70" r="4" fill="#F3F4F6" /><circle cx="170" cy="52" r="4" fill="#F3F4F6" />
          <circle cx="250" cy="110" r="4" fill="#F3F4F6" /><circle cx="150" cy="150" r="4" fill="#F3F4F6" />
        </svg>
      </div>
    );
  }
  if (kind === 'learn') {
    return (
      <div className={base}>
        <div className="absolute left-[34%] right-4 top-5 origin-top-right scale-75 space-y-2 opacity-75">
          {[72, 100, 58].map((w, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#9CA3AF] dark:border-[#4B5563] text-[10px] text-[#2A2F36] dark:text-[#D1D5DB]">{i + 1}</span>
              <div className="h-2 rounded-full bg-[#E5E7EB] dark:bg-[#2A2F36]" style={{ width: `${w}%` }}><div className="h-2 rounded-full bg-gradient-to-r from-[#D1D5DB] to-[#4B5563]" style={{ width: `${[100, 65, 30][i]}%` }} /></div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (kind === 'pdf') {
    return (
      <div className={base}>
        <div className="absolute right-8 top-8">
          {[0, 1, 2].map((i) => (
            <div key={i} className="absolute h-28 w-20 rounded-xl border border-[#9CA3AF] dark:border-[#4B5563] bg-gradient-to-b from-[#2A2F36] to-[#0F1115]" style={{ transform: `translate(${i * 14}px, ${i * 10}px) rotate(${i * 4 - 4}deg)` }}>
              <div className="mx-3 mt-4 h-1.5 rounded bg-[#9CA3AF]/40" /><div className="mx-3 mt-2 h-1.5 w-10 rounded bg-[#9CA3AF]/25" />
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (kind === 'collections') {
    return (
      <div className={base}>
        <div className="absolute right-6 top-8 grid grid-cols-3 gap-2">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className={`h-10 w-10 rounded-xl border ${i % 3 === 0 ? 'border-[#9CA3AF]/60 bg-[#0F1115] dark:bg-[#F3F4F6]/10' : 'border-[#9CA3AF] dark:border-[#4B5563]/70 bg-[#0F1115] dark:bg-[#F3F4F6]/50'}`} />
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={base}>
      <div className="absolute right-8 top-1/2 h-40 w-40 -translate-y-1/2 rounded-[2rem] border border-[#9CA3AF]/25 bg-[radial-gradient(circle_at_30%_30%,rgba(243,244,246,0.16),transparent_55%),linear-gradient(180deg,#2A2F36,#0F1115)] shadow-[0_0_80px_rgba(243,244,246,0.06)] sm:right-16 sm:h-52 sm:w-52">
        <div className="absolute inset-5 rounded-[1.4rem] border border-[#9CA3AF] dark:border-[#9CA3AF] dark:border-[#4B5563]/80" />
        <div className="absolute left-1/2 top-1/2 h-10 w-14 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-[#D1D5DB]/50 bg-[#0F1115] dark:bg-[#F3F4F6]" />
        <div className="absolute left-1/2 top-[calc(50%+18px)] h-4 w-1 -translate-x-1/2 bg-[#D1D5DB]/50" />
      </div>
    </div>
  );
}

export function ToolkitShowcase({ onJumpToCategory, onJumpToRoadmaps }: ToolkitShowcaseProps) {
  const handle = (card: (typeof cards)[number]) => {
    if (card.visual === 'pdf') return onJumpToCategory('handbook');
    if (card.visual === 'collections') return onJumpToRoadmaps();
    if (card.visual === 'vault') {
      const el = document.getElementById('explorer');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (card.category) onJumpToCategory(card.category);
  };

  return (
    <section id="collections" className="border-t border-[#D5DAE0] bg-[#F2F4F7] px-4 py-12 sm:px-6 sm:py-24 lg:px-8 dark:border-[#343B45] dark:bg-[#191D23]">
      <div className="mx-auto max-w-7xl">
        <Reveal className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#4B5563] dark:text-[#9CA3AF]">Built for developers</p>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-[-0.035em] text-[#0F1115] dark:text-[#F3F4F6] sm:text-4xl lg:text-5xl">
            A premium workspace for
            <span className="text-[#4B5563] dark:text-[#9CA3AF]"> developer discovery.</span>
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            Curated tools, repositories, learning paths and references — organized in one calm, focused vault.
          </p>
        </Reveal>

        <div className="mt-10 grid gap-4 lg:grid-cols-12">
          {cards.map((card, index) => {
            const Icon = card.icon;
            const large = card.visual === 'tools' || card.visual === 'repos' || card.visual === 'vault';
            return (
              <Reveal key={card.title} delay={index * 0.04} className={card.size}>
                <button
                  type="button"
                  onClick={() => handle(card)}
                  className={`group relative flex min-h-[230px] w-full flex-col overflow-hidden rounded-[24px] border border-[#D5DAE0] bg-[#FAFBFC] p-5 text-left transition duration-300 hover:-translate-y-1 hover:border-[#89919B] hover:shadow-[0_24px_80px_-30px_rgba(17,21,27,0.22)] dark:border-[#343B45] dark:bg-[linear-gradient(180deg,#1A1E24_0%,#12151A_100%)] dark:hover:border-[#4B5563] dark:hover:shadow-[0_24px_80px_-30px_rgba(0,0,0,0.8)] sm:p-7 ${large ? 'sm:min-h-[320px]' : ''} ${card.visual === 'vault' ? 'sm:min-h-[280px]' : ''}`}
                >
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(243,244,246,0.08),transparent_40%)] opacity-80" />
                  <Visual kind={card.visual} />
                  <div className="relative z-10 flex h-full max-w-[320px] flex-col">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#9CA3AF] bg-[#202831] text-[#F3F4F6] dark:border-[#4B5563] dark:bg-[#F3F4F6]/60 dark:text-[#0F1115]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="mt-auto pt-28">
                      <h3 className="font-display text-2xl font-semibold tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">{card.title}</h3>
                      <p className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">{card.description}</p>
                      <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#2A2F36] dark:text-[#D1D5DB] transition group-hover:text-[#0F1115] dark:hover:text-[#F3F4F6]">
                        Explore <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </button>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
