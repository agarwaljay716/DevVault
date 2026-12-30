import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { getCachedResource } from '@/lib/public-content';
import { RecordRecentView } from '@/components/common/RecordRecentView';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resource = await getCachedResource((await params).id);
  return resource
    ? { title: `${String(resource.title ?? '').trim() || 'Resource'} | DEVVAULT`, description: resource.description }
    : {};
}

export default async function ResourcePage({ params }: Props) {
  const resource = await getCachedResource((await params).id);
  if (!resource) notFound();
  return (
    <main className="min-h-screen bg-[var(--bg)] px-4 py-8 text-[var(--text)] sm:px-6 sm:py-12 lg:px-8">
      <RecordRecentView itemType={resource.category === 'handbook' ? 'BOOK' : 'RESOURCE'} itemId={resource.id} />
      <div className="mx-auto max-w-4xl">
        <Link
          href="/#explorer"
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to DevVault
        </Link>
        <div className="mt-6 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-card sm:mt-8 sm:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              {resource.type ?? 'Resource'}
            </span>
            {resource.category && (
              <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                {String(resource.category).replace('-', ' ')}
              </span>
            )}
          </div>
          <h1 className="mt-5 font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text)] sm:text-5xl">
            {resource.title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            {resource.description}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {(resource.tags ?? []).map((tag: string) => (
              <span
                key={tag}
                className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]"
              >
                #{tag}
              </span>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            {resource.url && (
              <a
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-fg)] transition hover:opacity-90"
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open resource <ArrowUpRight className="h-4 w-4" />
              </a>
            )}
            <Link
              href="/#explorer"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:bg-[var(--surface-2)]"
            >
              Explore more
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
