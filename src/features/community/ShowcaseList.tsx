'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { listPublishedShowcase, type ShowcaseProject } from '@/lib/community';
import { ArrowRight, Loader2, Plus, Rocket } from 'lucide-react';

function Content() {
  const { session } = usePhase2();
  const [items, setItems] = useState<ShowcaseProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { listPublishedShowcase().then(setItems).catch((e) => setError(e instanceof Error ? e.message : 'Could not load showcase.')).finally(() => setLoading(false)); }, []);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-semibold text-[#4B5563] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#9CA3AF]"><Rocket className="h-3.5 w-3.5" /> Community</p>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">Project Showcase</h1>
          <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">Real projects published by DEVVAULT developers.</p>
        </div>
        <div className="flex gap-2">
          <Link href={session ? '/profile' : '/'} className="rounded-full border border-[#D1D5DB] px-4 py-2 text-sm font-medium text-[#0F1115] dark:border-[#343B45] dark:text-[#F3F4F6]">My profile</Link>
          <Link href="/showcase/new" className="inline-flex items-center gap-2 rounded-full bg-[#0F1115] px-4 py-2 text-sm font-semibold text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]"><Plus className="h-4 w-4" /> Share project</Link>
        </div>
      </div>
      {loading ? <div className="flex min-h-[220px] items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-[#4B5563]" /></div>
      : error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      : items.length === 0 ? <div className="rounded-[24px] border border-dashed border-[#D1D5DB] p-8 text-center text-sm text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]">No public projects yet. Be the first to share one.</div>
      : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((p) => (
          <Link key={p.id} href={`/showcase/${p.slug}`} className="group rounded-[20px] border border-[#D1D5DB] bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-sm dark:border-[#343B45] dark:bg-[#171A1F]">
            <div className="flex items-center justify-between gap-3">
              <span className="rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[11px] font-semibold text-[#4B5563] dark:bg-[#20252D] dark:text-[#9CA3AF]">{p.category}</span>
              {p.difficulty && <span className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">{p.difficulty}</span>}
            </div>
            <h2 className="mt-3 font-display text-lg font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{p.title}</h2>
            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">{p.description || p.problem_solved}</p>
            {p.technologies?.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{p.technologies.slice(0,4).map(t => <span key={t} className="rounded-full border border-[#E5E7EB] px-2 py-0.5 text-[11px] text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]">{t}</span>)}</div>}
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0F1115] dark:text-[#F3F4F6]">View project <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span>
          </Link>
        ))}</div>}
    </main>
  );
}

export function ShowcaseList() { return <Phase2Shell active="none"><Content /></Phase2Shell>; }
