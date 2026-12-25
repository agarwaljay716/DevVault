import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { getCachedResource } from '@/lib/public-content';
import { RecordRecentView } from '@/components/common/RecordRecentView';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resource = await getCachedResource((await params).id);
  return resource ? { title: `${String(resource.title ?? '').trim() || 'Resource'} | DEVVAULT`, description: resource.description } : {};
}

export default async function ResourcePage({ params }: Props) {
  const resource = await getCachedResource((await params).id);
  if (!resource) notFound();
  return (
    <main className="min-h-screen bg-[#F2F4F7] px-4 py-8 text-[#11151B] dark:bg-[#0F1115] dark:text-[#F3F4F6] sm:px-6 sm:py-10 lg:px-8">
      <RecordRecentView itemType={resource.category === 'handbook' ? 'BOOK' : 'RESOURCE'} itemId={resource.id} />
      <div className="mx-auto max-w-4xl">
        <Link href="/#explorer" className="inline-flex items-center gap-2 text-sm font-medium text-[#4B5563] dark:text-[#9CA3AF] transition hover:text-[#0F1115] dark:hover:text-[#F3F4F6]">
          <ArrowLeft className="h-4 w-4" /> Back to DevVault
        </Link>
        <div className="mt-6 overflow-hidden rounded-[28px] border border-[#D5DAE0] bg-[#FAFBFC] p-6 shadow-[0_24px_70px_-42px_rgba(17,21,27,.38)] dark:border-[#343B45] dark:bg-[linear-gradient(180deg,#1A1E24_0%,#12151A_100%)] sm:mt-8 sm:p-10">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-[#D5DAE0] bg-[#F2F4F7] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#555D67] dark:border-[#4B5563] dark:bg-[#F3F4F6]/10 dark:text-[#D1D5DB]">{resource.type ?? 'Resource'}</span>
            {resource.category && <span className="rounded-full border border-[#D1D5DB] dark:border-[#2A2F36] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4B5563] dark:text-[#9CA3AF]">{String(resource.category).replace('-', ' ')}</span>}
          </div>
          <h1 className="mt-6 font-display text-3xl font-bold tracking-[-0.03em] text-[#11151B] dark:text-[#F3F4F6] sm:text-5xl">{resource.title}</h1>
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] sm:text-lg">{resource.description}</p>
          <div className="mt-8 flex flex-wrap gap-2">
            {(resource.tags ?? []).map((tag: string) => <span key={tag} className="rounded-full border border-[#D5DAE0] bg-[#F2F4F7] px-3 py-1.5 text-xs font-medium text-[#555D67] dark:border-[#343B45] dark:bg-[#F3F4F6]/10 dark:text-[#D1D5DB]">{tag}</span>)}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            {resource.url && <a className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#202831] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#11151B] dark:bg-[#E8EBEF] dark:text-[#141920] dark:hover:bg-white" href={resource.url} target="_blank" rel="noopener noreferrer">Open resource <ArrowUpRight className="h-4 w-4" /></a>}
            <Link href="/#explorer" className="inline-flex items-center gap-2 rounded-full border border-[#9CA3AF] dark:border-[#4B5563] px-6 py-3 text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6] transition hover:bg-[#0F1115]/[0.03] dark:bg-white/[0.04]">Explore more</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
