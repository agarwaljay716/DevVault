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
  { title: 'AI & Machine Learning', description: 'Courses & docs in the collection', category: 'course-docs', icon: BrainCircuit },
  { title: 'Web Development', description: 'Courses & docs in the collection', category: 'course-docs', icon: ArrowUpRight },
  { title: 'IoT & Embedded Systems', description: 'Tools & dev resources in the collection', category: 'dev-tool', icon: Cpu },
];

export function CategoryGrid({ onSelect }: CategoryGridProps) {
  return (
    <section id="categories" className="border-y border-[#D5DAE0] bg-[#F8FAFC] px-4 py-14 dark:border-[#343B45] dark:bg-[#191D23] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#89919B]">Browse by category</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.04em] text-[#11151B] dark:text-[#F3F4F6] sm:text-4xl">Find what you&rsquo;re looking for</h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#555D67] dark:text-[#B3BAC4]">A focused index of tools, learning material, and references for your next build.</p>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map(({ title, description, category, icon: Icon }) => (
            <button key={title} type="button" onClick={() => onSelect(category)} className="group min-h-[148px] rounded-2xl border border-[#D5DAE0] bg-[#FAFBFC] p-5 text-left transition hover:-translate-y-1 hover:border-[#89919B] hover:shadow-[0_16px_35px_-24px_rgba(17,21,27,.45)] dark:border-[#343B45] dark:bg-[#191D23] dark:hover:border-[#89919B]">
              <Icon className="h-6 w-6 text-[#555D67] dark:text-[#B3BAC4]" strokeWidth={1.7} />
              <h3 className="mt-7 text-sm font-bold text-[#11151B] dark:text-[#F3F4F6]">{title}</h3>
              <p className="mt-1 text-xs text-[#89919B]">{description}</p>
              <ArrowUpRight className="mt-3 h-4 w-4 text-[#89919B] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
