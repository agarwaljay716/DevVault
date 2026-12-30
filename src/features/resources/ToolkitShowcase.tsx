import { ArrowUpRight, BookOpen, Boxes, FolderLock, GitFork, LibraryBig, Wrench } from 'lucide-react';
import { Reveal } from '@/components/motion/Reveal';
import { ResourceCategory } from '@/types/devvault';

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
  { title: 'Developer Tools', description: 'Discover fast utilities that streamline API testing, diagramming, and debugging.', category: 'dev-tool', size: 'lg:col-span-7', visual: 'tools', icon: Wrench },
  { title: 'GitHub Repositories', description: 'Explore high-signal open-source repositories, primers, and real-world templates.', category: 'github-repo', size: 'lg:col-span-5', visual: 'repos', icon: GitFork },
  { title: 'Learning Resources', description: 'Access structured courses, tutorials, and official language documentation.', category: 'course-docs', size: 'lg:col-span-4', visual: 'learn', icon: BookOpen },
  { title: 'PDF Library', description: 'Read technical books, CS textbooks, and engineering handbooks.', size: 'lg:col-span-4', visual: 'pdf', icon: LibraryBig },
  { title: 'Roadmaps & Paths', description: 'Follow progressive topic checklists across modern developer stacks.', size: 'lg:col-span-4', visual: 'collections', icon: Boxes },
  { title: 'Personal Vault', description: 'Save, organize, and export your favourite developer resources anytime.', size: 'lg:col-span-12', visual: 'vault', icon: FolderLock },
];

function Visual({ kind }: { kind: (typeof cards)[number]['visual'] }) {
  const base = 'pointer-events-none absolute inset-0 z-0 hidden sm:block';
  if (kind === 'tools') {
    return (
      <div className={base}>
        <div className="absolute right-6 top-8 grid grid-cols-2 gap-3 sm:right-10">
          {['API', 'JSON', 'REGEX', 'DOCS'].map((t, i) => (
            <div
              key={t}
              className={`rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-3 ${
                i === 0 ? 'translate-y-4' : ''
              }`}
            >
              <div className="h-1.5 w-8 rounded-full bg-[var(--accent)]/40" />
              <p className="mt-2.5 font-mono text-xs tracking-[0.16em] text-[var(--text-secondary)]">{t}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (kind === 'repos') {
    return (
      <div className={base}>
        <svg className="absolute right-2 top-2 h-full w-[80%] text-[var(--border-strong)]" viewBox="0 0 320 220" fill="none">
          <circle cx="70" cy="70" r="14" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="170" cy="52" r="14" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="250" cy="110" r="14" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="150" cy="150" r="14" stroke="currentColor" strokeWidth="1.5" />
          <path d="M84 70h72M180 64l56 34M236 120l-72 24M138 142l-56-58" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="70" cy="70" r="4" fill="var(--accent)" />
          <circle cx="170" cy="52" r="4" fill="var(--accent)" />
          <circle cx="250" cy="110" r="4" fill="var(--accent)" />
          <circle cx="150" cy="150" r="4" fill="var(--accent)" />
        </svg>
      </div>
    );
  }
  if (kind === 'learn') {
    return (
      <div className={base}>
        <div className="absolute left-[40%] right-5 top-6 space-y-2.5 opacity-80">
          {[76, 100, 62].map((w, i) => (
            <div key={i} className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-secondary)] text-[10px] font-semibold text-[var(--text-muted)]">
                {i + 1}
              </span>
              <div className="h-1.5 flex-1 rounded-full bg-[var(--surface-2)]">
                <div className="h-1.5 rounded-full bg-[var(--accent)]" style={{ width: `${w}%` }} />
              </div>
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
            <div
              key={i}
              className="absolute h-24 w-16 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-secondary)] shadow-sm"
              style={{ transform: `translate(${i * 12}px, ${i * 8}px) rotate(${i * 4 - 4}deg)` }}
            >
              <div className="mx-2.5 mt-3.5 h-1.5 rounded bg-[var(--accent)]/40" />
              <div className="mx-2.5 mt-2 h-1.5 w-8 rounded bg-[var(--border-strong)]" />
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (kind === 'collections') {
    return (
      <div className={base}>
        <div className="absolute right-6 top-6 grid grid-cols-3 gap-2">
          {Array.from({ length: 9 }).map((_, i) => (
            <div
              key={i}
              className={`h-8 w-8 rounded-lg border ${
                i % 4 === 0
                  ? 'border-[var(--accent)]/50 bg-[var(--accent-soft)]'
                  : 'border-[var(--border)] bg-[var(--bg-secondary)]'
              }`}
            />
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={base}>
      <div className="absolute right-10 top-1/2 h-36 w-36 -translate-y-1/2 rounded-3xl border border-[var(--border)] bg-[var(--bg-secondary)] sm:right-16 sm:h-44 sm:w-44">
        <div className="absolute inset-4 rounded-2xl border border-[var(--border-strong)]" />
        <div className="absolute left-1/2 top-1/2 h-9 w-12 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-[var(--accent)]/50 bg-[var(--accent-soft)]" />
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
    <section
      id="showcase"
      className="border-t border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <Reveal className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
            Built for developers
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text)] sm:text-4xl">
            A calm workspace for <span className="text-[var(--text-muted)]">developer discovery.</span>
          </h2>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-[var(--text-muted)]">
            Curated tools, repositories, learning paths, and technical handbooks organized in one unified vault.
          </p>
        </Reveal>

        <div className="mt-10 grid gap-4 lg:grid-cols-12">
          {cards.map((card, index) => {
            const Icon = card.icon;
            const large = card.visual === 'tools' || card.visual === 'repos' || card.visual === 'vault';
            return (
              <Reveal key={card.title} delay={index * 0.03} className={card.size}>
                <button
                  type="button"
                  onClick={() => handle(card)}
                  className={`vault-discovery-card group relative flex min-h-[220px] w-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-left shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] ${
                    large ? 'sm:min-h-[280px]' : ''
                  } ${card.visual === 'vault' ? 'sm:min-h-[240px]' : ''}`}
                >
                  <Visual kind={card.visual} />
                  <div className="relative z-10 flex h-full max-w-[340px] flex-col">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--accent)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="mt-auto pt-14 sm:pt-20">
                      <h3 className="font-display text-xl font-bold tracking-tight text-[var(--text)]">
                        {card.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                        {card.description}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text)] transition group-hover:text-[var(--accent)]">
                        Explore{' '}
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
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
