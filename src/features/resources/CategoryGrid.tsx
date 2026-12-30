import { ArrowUpRight, BookOpen, Boxes, BrainCircuit, Cpu, FolderGit2, Wrench } from 'lucide-react';
import { ResourceCategory } from '@/types/devvault';

interface CategoryGridProps {
  onSelect: (category: ResourceCategory) => void;
}

const categories: Array<{
  title: string;
  description: string;
  category: ResourceCategory;
  icon: typeof Wrench;
}> = [
  { title: 'Developer tools', description: 'Utilities for building, testing, and debugging', category: 'dev-tool', icon: Wrench },
  { title: 'GitHub repositories', description: 'Open-source projects and reference implementations', category: 'github-repo', icon: FolderGit2 },
  { title: 'Courses and docs', description: 'Structured lessons and official documentation', category: 'course-docs', icon: BookOpen },
  { title: 'Books and notes', description: 'Handbooks, textbooks, and technical references', category: 'handbook', icon: Boxes },
  { title: 'AI and machine learning', description: 'Models, libraries, and applied ML resources', category: 'ai-ml', icon: BrainCircuit },
  { title: 'Web development', description: 'Frontend, backend, and full-stack resources', category: 'web-dev', icon: ArrowUpRight },
  { title: 'IoT and embedded systems', description: 'Firmware, hardware, and device programming', category: 'iot-embedded', icon: Cpu },
];

export function CategoryGrid({ onSelect }: CategoryGridProps) {
  return (
    <section id="categories" className="border-b border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-[var(--accent)]">Categories</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-[-0.02em] text-[var(--text)] sm:text-4xl">
              Browse by topic
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-6 text-[var(--text-muted)]">
            Choose a category to narrow the library to the kind of resource you need.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map(({ title, description, category, icon: Icon }) => (
            <button
              key={title}
              type="button"
              onClick={() => onSelect(category)}
              className="group flex min-h-[144px] flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--accent)]">
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)] transition-colors duration-150 group-hover:text-[var(--text)]" strokeWidth={1.75} />
              </div>
              <div className="mt-6">
                <h3 className="text-sm font-medium text-[var(--text)]">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{description}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
