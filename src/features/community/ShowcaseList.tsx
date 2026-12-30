'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { EmptyState } from '@/components/common/EmptyState';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { listPublishedShowcase, type ShowcaseProject } from '@/lib/community';
import { ArrowRight, Plus, Rocket } from 'lucide-react';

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
 <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]"><Rocket className="h-4 w-4 text-[var(--accent)]" /> Community</p>
 <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[var(--text)]">Project Showcase</h1>
 <p className="mt-2 text-sm text-[var(--text-muted)]">Real projects published by DevVault developers.</p>
 </div>
 <div className="flex gap-2">
 <Link href={session ? '/profile' : '/'} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-2)]">My profile</Link>
 <Link href="/showcase/new" className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-fg)] transition hover:opacity-90"><Plus className="h-4 w-4" /> Share project</Link>
 </div>
 </div>
 {loading ? (
 <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading showcase projects">
 {Array.from({ length: 3 }).map((_, index) => (
 <div key={index} aria-hidden="true" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
 <div className="skeleton h-6 w-24 rounded-md" />
 <div className="skeleton mt-4 h-6 w-3/4 rounded-md" />
 <div className="skeleton mt-3 h-4 w-full rounded-md" />
 <div className="skeleton mt-2 h-4 w-2/3 rounded-md" />
 <div className="mt-4 flex gap-2">
 <div className="skeleton h-6 w-16 rounded-full" />
 <div className="skeleton h-6 w-20 rounded-full" />
 </div>
 </div>
 ))}
 </div>
 ) : error ? <p role="alert" className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text-secondary)]">{error}</p>
 : items.length === 0 ? (
 <EmptyState
 icon={Rocket}
 title="No public projects yet"
 description="Be the first to share a project you built and help other developers learn from your work."
 action={
 <Link href="/showcase/new" className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-fg)] transition hover:opacity-90">
 <Plus className="h-4 w-4" /> Share a project
 </Link>
 }
 />
 ) : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((p) => (
 <Link key={p.id} href={`/showcase/${p.slug}`} className="group card-surface rounded-2xl p-5 transition hover:-translate-y-0.5 hover:shadow-float">
 <div className="flex items-center justify-between gap-3">
 <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">{p.category}</span>
 {p.difficulty && <span className="text-xs text-[var(--text-muted)]">{p.difficulty}</span>}
 </div>
 <h2 className="mt-3 font-display text-lg font-semibold text-[var(--text)]">{p.title}</h2>
 <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--text-muted)]">{p.description || p.problem_solved}</p>
 {p.technologies?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{p.technologies.slice(0,4).map(t => <span key={t} className="rounded-full border border-[var(--border)] px-2 py-1 text-xs text-[var(--text-muted)]">{t}</span>)}</div>}
 <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--text)]">View project <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
 </Link>
 ))}</div>}
 </div>
 );
}

export function ShowcaseList() { return <Phase2Shell active="showcase"><Content /></Phase2Shell>; }
