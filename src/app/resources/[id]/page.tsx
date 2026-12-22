import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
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
    <main className="min-h-screen bg-[#0F1115] px-4 py-10 text-[#F3F4F6] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/#explorer" className="inline-flex items-center gap-2 text-sm font-medium text-[#9CA3AF] transition hover:text-[#F3F4F6]">
          <ArrowLeft className="h-4 w-4" /> Back to DevVault
        </Link>
        <div className="mt-8 overflow-hidden rounded-[32px] border border-[#2A2F36] bg-[linear-gradient(180deg,#1A1E24_0%,#12151A_100%)] p-7 shadow-[0_30px_100px_-40px_rgba(0,0,0,0.9)] sm:p-10">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-[#4B5563] bg-[#0F1115]/60 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D1D5DB]">{resource.type ?? 'Resource'}</span>
            {resource.category && <span className="rounded-full border border-[#2A2F36] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9CA3AF]">{String(resource.category).replace('-', ' ')}</span>}
          </div>
          <h1 className="mt-6 font-display text-4xl font-bold tracking-[-0.03em] text-[#F3F4F6] sm:text-5xl">{resource.title}</h1>
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-[#9CA3AF] sm:text-lg">{resource.description}</p>
          <div className="mt-8 flex flex-wrap gap-2">
            {(resource.tags ?? []).map((tag: string) => <span key={tag} className="rounded-full border border-[#2A2F36] bg-[#0F1115]/50 px-3 py-1.5 text-xs font-medium text-[#D1D5DB]">{tag}</span>)}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            {resource.url && <a className="inline-flex items-center gap-2 rounded-full bg-[#F3F4F6] px-6 py-3 text-sm font-bold text-[#0F1115] transition hover:bg-white" href={resource.url} target="_blank" rel="noreferrer">Open resource <ArrowUpRight className="h-4 w-4" /></a>}
            <Link href="/#explorer" className="inline-flex items-center gap-2 rounded-full border border-[#4B5563] px-6 py-3 text-sm font-semibold text-[#F3F4F6] transition hover:bg-white/[0.04]">Explore more</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
