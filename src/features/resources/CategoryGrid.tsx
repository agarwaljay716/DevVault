import { ArrowUpRight, BookOpen, Boxes, BrainCircuit, Cpu, FolderGit2, Wrench } from 'lucide-react';
import { ResourceTile } from '@/components/common/ResourceTile';
import { Reveal } from '@/components/motion/Reveal';
import { TiltCard } from '@/components/motion/TiltCard';
import { staggerDelay } from '@/lib/motion';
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
        <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)]/70 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--accent)] backdrop-blur-sm">Categories</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-[-0.02em] text-[var(--text)] sm:text-4xl">
              Browse by topic
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-6 text-[var(--text-muted)]">
            Choose a category to narrow the library to the kind of resource you need.
          </p>
        </Reveal>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map(({ title, description, category, icon: Icon }, index) => (
            <Reveal key={title} className="h-full" delay={staggerDelay(index)}>
              <TiltCard intensity={3.5} className="h-full rounded-2xl">
              <ResourceTile
                title={title}
                description={description}
                badge={
                  <span
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_10px_20px_-10px_rgba(16,185,129,0.7)]"
                    style={{
                      backgroundImage: [
                        'linear-gradient(135deg,#10B981,#0D9488)',
                        'linear-gradient(135deg,#2DD4BF,#0F766E)',
                        'linear-gradient(135deg,#34D399,#14B8A6)',
                        'linear-gradient(135deg,#94A3B8,#475569)',
                        'linear-gradient(135deg,#0F766E,#10B981)',
                        'linear-gradient(135deg,#6EE7B7,#0D9488)',
                        'linear-gradient(135deg,#1C2320,#3F4A45)',
                      ][index % 7],
                    }}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                }
                icon={<ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />}
                onClick={() => onSelect(category)}
                className="min-h-[144px]"
              />
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
