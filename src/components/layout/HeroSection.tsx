import { ArrowRight, BookOpen, Compass, FolderGit2, Wrench } from 'lucide-react';
import { DevResource } from '@/types/devvault';
import { ResourceTile } from '@/components/common/ResourceTile';

interface HeroSectionProps {
  totalResources: number;
  featuredResources: DevResource[];
  onExplore: () => void;
  onDiscoverCollections: () => void;
  onSelectCategory: (category: DevResource['category']) => void;
}

const PREVIEW_ITEMS = [
  { label: 'Developer tools', icon: Wrench, count: 'Utilities and workflows' },
  { label: 'GitHub repositories', icon: FolderGit2, count: 'Open-source references' },
  { label: 'Courses and docs', icon: BookOpen, count: 'Guides and official docs' },
  { label: 'Roadmaps', icon: Compass, count: 'Step-by-step paths' },
];

export function HeroSection({
  totalResources,
  featuredResources,
  onExplore,
  onDiscoverCollections,
  onSelectCategory: _onSelectCategory,
}: HeroSectionProps) {
  const featured = (featuredResources.length ? featuredResources : []).slice(0, 4);

  return (
    <section
      id="top"
      className="relative border-b border-[var(--border)] bg-[var(--bg)] px-4 pb-12 pt-8 text-[var(--text)] sm:px-6 sm:pb-16 sm:pt-12 lg:px-8 lg:pb-20"
    >
      <div className="mx-auto grid max-w-7xl items-start gap-12 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <p className="text-sm font-medium text-[var(--text-muted)]">A curated developer resource library</p>

          <h1 className="mt-4 max-w-3xl text-balance font-display text-4xl font-semibold leading-[1.08] tracking-[-0.02em] text-[var(--text)] sm:text-5xl lg:text-6xl">
            Find the right tools, references, and roadmaps.
          </h1>

          <p className="mt-6 max-w-xl text-base leading-7 text-[var(--text-secondary)] sm:text-lg">
            DevVault brings together developer tools, GitHub repositories, courses, handbooks, and learning paths in one searchable library.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onExplore}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[var(--primary)] px-5 py-3 text-sm font-medium text-[var(--primary-fg)] transition-colors duration-150 hover:opacity-90"
            >
              Browse resources
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={onDiscoverCollections}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-medium text-[var(--text)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
            >
              View collections
            </button>
          </div>

          <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-[var(--border)] pt-6">
            <div>
              <dt className="text-sm text-[var(--text-muted)]">Resources</dt>
              <dd className="mt-2 font-display text-2xl font-semibold tabular-nums text-[var(--text)]">{totalResources}+</dd>
            </div>
            <div>
              <dt className="text-sm text-[var(--text-muted)]">Categories</dt>
              <dd className="mt-2 font-display text-2xl font-semibold tabular-nums text-[var(--text)]">7</dd>
            </div>
            <div>
              <dt className="text-sm text-[var(--text-muted)]">Access</dt>
              <dd className="mt-2 font-display text-2xl font-semibold text-[var(--text)]">Free</dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-card">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div>
                <p className="text-sm font-medium text-[var(--text)]">Library index</p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">A sample of what you can find in DevVault</p>
              </div>
              <span className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                {totalResources}+ entries
              </span>
            </div>

            <div className="divide-y divide-[var(--border)]">
              {PREVIEW_ITEMS.map(({ label, icon: Icon, count }) => (
                <button
                  key={label}
                  type="button"
                  onClick={onExplore}
                  className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors duration-150 hover:bg-[var(--surface-2)]"
                >
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--accent)]">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-[var(--text)]">{label}</span>
                    <span className="mt-1 block text-sm text-[var(--text-muted)]">{count}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.75} />
                </button>
              ))}
            </div>

            <div className="border-t border-[var(--border)] bg-[var(--bg-secondary)] px-5 py-4">
              <div className="flex flex-wrap gap-2">
                {['TypeScript', 'Python', 'System design', 'Books', 'Interview prep'].map((tag) => (
                  <span key={tag} className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs text-[var(--text-secondary)]">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-12 max-w-7xl border-t border-[var(--border)] pt-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-[var(--text)]">Featured resources</p>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)]">
              A small selection from the catalog.
            </p>
          </div>
          <button
            type="button"
            onClick={onExplore}
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)] transition-colors duration-150 hover:text-[var(--text)]"
          >
            Browse all resources
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((item) => (
            <ResourceTile
              key={item.id}
              onClick={onExplore}
              className="group rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
              badge={
                <span className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)]">
                  <Compass className="h-3 w-3 text-[var(--accent)]" strokeWidth={1.75} />
                  {item.category.replace('-', ' ')}
                </span>
              }
              icon={<ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition-colors duration-150 group-hover:text-[var(--text)]" strokeWidth={1.75} />}
              title={String(item.title ?? '').trim() || String(item.subtitle ?? '').trim() || 'Untitled resource'}
              description={String(item.subtitle ?? '')}
              titleClassName="mt-4 line-clamp-2 text-sm font-medium leading-6 text-[var(--text)]"
              descriptionClassName="mt-2 line-clamp-2 text-sm leading-6 text-[var(--text-muted)]"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
