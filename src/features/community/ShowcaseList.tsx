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
    <div className="mx-auto max-w-6xl">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]"><Rocket className="h-3.5 w-3.5 text-[var(--accent)]" /> Community</p>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[var(--text)]">Project Showcase</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">Real projects published by DEVVAULT developers.</p>
        </div>
        <div className="flex gap-2">
          <Link href={session ? '/profile' : '/'} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-2)]">My profile</Link>
          <Link href="/showcase/new" className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-fg)] transition hover:opacity-90"><Plus className="h-4 w-4" /> Share project</Link>
        </div>
      </div>
      {loading ? <div className="flex min-h-[220px] items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" /></div>
      : error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      : items.length === 0 ? <div className="rounded-[24px] border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-muted)]">No public projects yet. Be the first to share one.</div>
      : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((p) => (
          <Link key={p.id} href={`/showcase/${p.slug}`} className="group card-surface rounded-[20px] p-5 transition hover:-translate-y-0.5 hover:shadow-float">
            <div className="flex items-center justify-between gap-3">
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)]">{p.category}</span>
              {p.difficulty && <span className="text-[11px] text-[var(--text-muted)]">{p.difficulty}</span>}
            </div>
            <h2 className="mt-3 font-display text-lg font-semibold text-[var(--text)]">{p.title}</h2>
            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--text-muted)]">{p.description || p.problem_solved}</p>
            {p.technologies?.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{p.technologies.slice(0,4).map(t => <span key={t} className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">{t}</span>)}</div>}
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--text)]">View project <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span>
          </Link>
        ))}</div>}
    </div>
  );
}

export function ShowcaseList() { return <Phase2Shell active="showcase"><Content /></Phase2Shell>; }
