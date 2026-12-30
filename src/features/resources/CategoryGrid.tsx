import { ArrowUpRight, BrainCircuit, BookOpen, Boxes, Cpu, Github, Wrench } from 'lucide-react';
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
  { title: 'Developer Tools', description: 'Build faster and automate workflows', category: 'dev-tool', icon: Wrench },
  { title: 'GitHub Repositories', description: 'High-signal open-source references', category: 'github-repo', icon: Github },
  { title: 'Programming Courses', description: 'Structured learning & official docs', category: 'course-docs', icon: BookOpen },
  { title: 'PDF Books & Notes', description: 'Deep handbooks & reference manuals', category: 'handbook', icon: Boxes },
  { title: 'AI & Machine Learning', description: 'LLMs, PyTorch & applied ML', category: 'ai-ml', icon: BrainCircuit },
  { title: 'Web Development', description: 'Modern frontend & full-stack tooling', category: 'web-dev', icon: ArrowUpRight },
  { title: 'IoT & Embedded Systems', description: 'Firmware, sensors & hardware guides', category: 'iot-embedded', icon: Cpu },
];

export function CategoryGrid({ onSelect }: CategoryGridProps) {
  return (
    <section
      id="categories"
      className="border-b border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              Browse by category
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text)] sm:text-4xl">
              Find what you&rsquo;re looking for
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[var(--text-muted)]">
            A focused index of tools, learning material, and references for your next build.
          </p>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map(({ title, description, category, icon: Icon }) => (
            <button
              key={title}
              type="button"
              onClick={() => onSelect(category)}
              className="group flex min-h-[144px] flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left transition hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] transition group-hover:text-[var(--accent)]">
                  <Icon className="h-4 w-4" strokeWidth={1.8} />
                </span>
                <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--text)]" />
              </div>
              <div className="mt-6">
                <h3 className="text-sm font-bold text-[var(--text)]">{title}</h3>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{description}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
