import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCachedResource } from '@/lib/public-content';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resource = await getCachedResource((await params).id);
  return resource ? { title: `${resource.title} | DEVVAULT`, description: resource.description } : {};
}

export default async function ResourcePage({ params }: Props) {
  const resource = await getCachedResource((await params).id);
  if (!resource) notFound();
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-vault-blue">{resource.type}</p>
      <h1 className="mt-3 text-4xl font-bold text-ink-950 dark:text-white">{resource.title}</h1>
      <p className="mt-4 text-lg text-ink-600 dark:text-slate-300">{resource.description}</p>
      <div className="mt-8 flex flex-wrap gap-2">
        {(resource.tags ?? []).map((tag: string) => <span key={tag} className="rounded-full bg-vault-soft px-3 py-1 text-sm text-vault-blue">{tag}</span>)}
      </div>
      {resource.url && <a className="mt-10 inline-flex rounded-full bg-vault-blue px-5 py-3 font-semibold text-white" href={resource.url} target="_blank" rel="noreferrer">Open resource</a>}
    </main>
  );
}
