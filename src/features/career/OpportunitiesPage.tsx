'use client';

import { useEffect, useState } from 'react';
import { Phase2Shell } from '@/components/layout/Phase2Shell';
import { requireSupabase, phase2ErrorMessage } from '@/lib/phase2-data';
import { BadgeCheck, Briefcase, ExternalLink, MapPin } from 'lucide-react';

type Opp = {
  id: string;
  title: string;
  organization: string;
  description: string;
  category: string;
  location: string;
  is_remote: boolean;
  eligibility: string;
  application_url: string | null;
  deadline: string | null;
  is_verified: boolean;
  created_at: string;
};

function Content() {
  const [items, setItems] = useState<Opp[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const client = requireSupabase();
        const { data, error } = await client
          .from('opportunity_listings')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false })
          .limit(100);
        if (error) throw new Error(phase2ErrorMessage(error));
        setItems((data ?? []) as Opp[]);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load opportunities.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-card">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
          <Briefcase className="h-3.5 w-3.5" /> Career · Opportunities
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text)]">Opportunity Board</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Curated internships, hackathons, and student programs managed by DEVVAULT admins.
        </p>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-48 rounded-2xl" />)}
        </div>
      ) : error ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--text-muted)]">
          No opportunities published yet. Admins can add verified listings.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((o) => (
            <article
              key={o.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-card transition hover:border-[var(--border-strong)]"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                  <span className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 font-semibold text-[var(--text-secondary)]">
                    {o.category.replace(/_/g, ' ')}
                  </span>
                  {o.is_verified && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-300">
                      <BadgeCheck className="h-3 w-3" /> Verified
                    </span>
                  )}
                  {o.deadline && <span>Deadline: {o.deadline}</span>}
                </div>
                <h2 className="mt-3 font-display text-lg font-bold text-[var(--text)]">{o.title}</h2>
                <p className="mt-0.5 text-sm font-medium text-[var(--text-secondary)]">{o.organization}</p>
                {o.description && (
                  <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">{o.description}</p>
                )}
              </div>

              <div className="mt-4 border-t border-[var(--border)] pt-3.5">
                <div className="flex flex-wrap gap-3 text-xs text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {o.is_remote ? 'Remote' : o.location || 'Location not specified'}
                  </span>
                  {o.eligibility && <span>Eligibility: {o.eligibility}</span>}
                </div>
                {o.application_url && (
                  <a
                    href={o.application_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3.5 py-2 text-xs font-semibold text-[var(--primary-fg)] transition hover:opacity-90"
                  >
                    Apply / Learn more <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function OpportunitiesPage() {
  return (
    <Phase2Shell active="career-opportunities">
      <Content />
    </Phase2Shell>
  );
}
