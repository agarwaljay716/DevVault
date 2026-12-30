import { ArrowUpRight, BookOpen, Boxes, FolderLock, FolderGit2, LibraryBig, Wrench } from 'lucide-react';
import { ResourceCategory } from '@/types/devvault';

interface ToolkitShowcaseProps {
  onJumpToCategory: (cat: ResourceCategory) => void;
  onJumpToRoadmaps: () => void;
}

const cards: Array<{
  title: string;
  description: string;
  category?: ResourceCategory;
  size: string;
  visual: 'tools' | 'repos' | 'learn' | 'pdf' | 'collections' | 'vault';
  icon: typeof Wrench;
  note: string;
}> = [
  { title: 'Developer tools', description: 'Utilities for testing, debugging, formatting, and day-to-day development work.', category: 'dev-tool', size: 'lg:col-span-7', visual: 'tools', icon: Wrench, note: 'APIs, regex, JSON, diagrams' },
  { title: 'GitHub repositories', description: 'Curated open-source projects, templates, and learning repositories.', category: 'github-repo', size: 'lg:col-span-5', visual: 'repos', icon: FolderGit2, note: 'Reference code and real projects' },
  { title: 'Courses and docs', description: 'Official documentation and structured learning material.', category: 'course-docs', size: 'lg:col-span-4', visual: 'learn', icon: BookOpen, note: 'Guides, tutorials, references' },
  { title: 'Books and notes', description: 'Technical books, handbooks, and study material.', size: 'lg:col-span-4', visual: 'pdf', icon: LibraryBig, note: 'PDFs and reading material' },
  { title: 'Roadmaps', description: 'Step-by-step paths for learning common developer stacks.', size: 'lg:col-span-4', visual: 'collections', icon: Boxes, note: 'Topics in a practical order' },
  { title: 'Personal vault', description: 'Save useful resources and come back to them when you need them.', size: 'lg:col-span-12', visual: 'vault', icon: FolderLock, note: 'Bookmarks in one place' },
];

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
    <section id="showcase" className="border-t border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[var(--accent)]">How the library is organized</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-[-0.02em] text-[var(--text)] sm:text-4xl">
            One place for the resources you keep looking up.
          </h2>
          <p className="mt-3 max-w-xl text-base leading-7 text-[var(--text-muted)]">
            DevVault groups tools, references, learning material, and roadmaps so they are easier to find and revisit.
          </p>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-12">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.title}
                type="button"
                onClick={() => handle(card)}
                className={`${card.size} group relative flex min-h-[200px] w-full flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-left transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]`}
              >
                <div className="flex h-full flex-col">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--accent)]">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <div className="mt-auto pt-12">
                    <p className="text-xs font-medium text-[var(--text-muted)]">{card.note}</p>
                    <h3 className="mt-2 font-display text-xl font-semibold text-[var(--text)]">{card.title}</h3>
                    <p className="mt-2 max-w-md text-sm leading-6 text-[var(--text-muted)]">{card.description}</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[var(--text)] transition-colors duration-150 group-hover:text-[var(--accent)]">
                      Explore
                      <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
