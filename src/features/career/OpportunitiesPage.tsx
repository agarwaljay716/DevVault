'use client';

import { useEffect, useState } from 'react';
import { Phase2Shell } from '@/components/layout/Phase2Shell';
import { requireSupabase, phase2ErrorMessage } from '@/lib/phase2-data';
import { BadgeCheck, ExternalLink, Loader2, MapPin } from 'lucide-react';

type Opp = { id: string; title: string; organization: string; description: string; category: string; location: string; is_remote: boolean; eligibility: string; application_url: string | null; deadline: string | null; is_verified: boolean; created_at: string };

function Content() {
  const [items, setItems] = useState<Opp[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { (async () => {
    try {
      const client = requireSupabase();
      const { data, error } = await client.from('opportunity_listings').select('*').eq('is_published', true).order('created_at', { ascending: false }).limit(100);
      if (error) throw new Error(phase2ErrorMessage(error));
      setItems((data ?? []) as Opp[]);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load opportunities.'); }
    finally { setLoading(false); }
  })(); }, []);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8"><p className="inline-flex rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-semibold text-[#4B5563] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#9CA3AF]">Career</p><h1 className="mt-4 font-display text-3xl font-bold text-[#0F1115] dark:text-[#F3F4F6]">Opportunity Board</h1><p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">Curated internships, hackathons, and programs. Only real, admin-managed listings.</p></div>
      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : items.length === 0 ? <div className="rounded-[24px] border border-dashed border-[#D1D5DB] p-8 text-center text-sm text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]">No opportunities published yet. Admins can add verified listings.</div> : (
        <div className="grid gap-4 md:grid-cols-2">{items.map((o) => (
          <article key={o.id} className="rounded-[20px] border border-[#D1D5DB] bg-white p-5 dark:border-[#343B45] dark:bg-[#171A1F]">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">
              <span className="rounded-full bg-[#F3F4F6] px-2.5 py-1 font-semibold dark:bg-[#20252D]">{o.category.replace(/_/g,' ')}</span>
              {o.is_verified && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"><BadgeCheck className="h-3 w-3" />Verified</span>}
              {o.deadline && <span>Deadline: {o.deadline}</span>}
            </div>
            <h2 className="mt-3 text-lg font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{o.title}</h2>
            <p className="mt-1 text-sm font-medium text-[#4B5563] dark:text-[#9CA3AF]">{o.organization}</p>
            {o.description && <p className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">{o.description}</p>}
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#4B5563] dark:text-[#9CA3AF]"><span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{o.is_remote ? 'Remote' : (o.location || 'Location not specified')}</span>{o.eligibility && <span>Eligibility: {o.eligibility}</span>}</div>
            {o.application_url && <a href={o.application_url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] px-4 py-2 text-sm font-medium text-[#0F1115] dark:border-[#343B45] dark:text-[#F3F4F6]">Apply / Learn more <ExternalLink className="h-4 w-4" /></a>}
          </article>
        ))}</div>
      )}
    </main>
  );
}

export function OpportunitiesPage() { return <Phase2Shell active="none"><Content /></Phase2Shell>; }
