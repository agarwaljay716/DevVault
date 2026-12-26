import { ArrowUpRight, BrainCircuit, BookOpen, Boxes, Cpu, Github, Wrench } from 'lucide-react';
import { ResourceCategory } from '@/types/devvault';

interface CategoryGridProps {
  onSelect: (category: ResourceCategory) => void;
}

const categories: Array<{ title: string; description: string; category: ResourceCategory; icon: typeof Wrench }> = [
  { title: 'Developer Tools', description: 'Build faster, smarter', category: 'dev-tool', icon: Wrench },
  { title: 'GitHub Repositories', description: 'Open-source power', category: 'github-repo', icon: Github },
  { title: 'Programming Courses', description: 'Learn and level up', category: 'course-docs', icon: BookOpen },
  { title: 'PDF Books', description: 'Essential reading', category: 'handbook', icon: Boxes },
  { title: 'AI & Machine Learning', description: 'Build what’s next', category: 'ai-ml', icon: BrainCircuit },
  { title: 'Web Development', description: 'Modern web resources', category: 'web-dev', icon: ArrowUpRight },
  { title: 'IoT & Embedded Systems', description: 'From devices to ideas', category: 'iot-embedded', icon: Cpu },
];

export function CategoryGrid({ onSelect }: CategoryGridProps) {
  return (
    <section id="categories" className="border-y border-dv-border bg-dv-surface px-4 py-14 dark:border-dv-border-dark dark:bg-dv-surface-dark sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-dv-faint dark:text-dv-faint-dark">Browse by category</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.04em] text-dv-text dark:text-dv-text-dark sm:text-4xl">Find what you&rsquo;re looking for</h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-dv-muted dark:text-dv-muted-dark">A focused index of tools, learning material, and references for your next build.</p>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map(({ title, description, category, icon: Icon }) => (
            <button key={title} type="button" onClick={() => onSelect(category)} className="group min-h-[148px] rounded-2xl border border-dv-border bg-dv-surface p-5 text-left transition hover:-translate-y-1 hover:border-[#999999] hover:shadow-[0_16px_35px_-24px_rgba(17,21,27,.45)] dark:border-dv-border-dark dark:bg-dv-surface-dark dark:hover:border-[#555555]">
              <Icon className="h-6 w-6 text-dv-muted dark:text-dv-muted-dark" strokeWidth={1.7} />
              <h3 className="mt-7 text-sm font-bold text-dv-text dark:text-dv-text-dark">{title}</h3>
              <p className="mt-1 text-xs text-dv-faint dark:text-dv-faint-dark">{description}</p>
              <ArrowUpRight className="mt-3 h-4 w-4 text-dv-faint dark:text-dv-faint-dark transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
