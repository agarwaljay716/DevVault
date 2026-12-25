'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Phase2Shell } from '@/components/layout/Phase2Shell';
import type { DeveloperProfile, ShowcaseProject } from '@/lib/community';
import { requireSupabase, phase2ErrorMessage } from '@/lib/phase2-data';
import { Github, Globe, Loader2, UserCircle2 } from 'lucide-react';

function Content({ userId }: { userId: string }) {
  const [profile, setProfile] = useState<DeveloperProfile | null>(null);
  const [projects, setProjects] = useState<ShowcaseProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const client = requireSupabase();
        const { data, error } = await client.from('developer_profiles').select('*').eq('user_id', userId).maybeSingle();
        if (error) throw new Error(phase2ErrorMessage(error));
        if (!data || !(data as DeveloperProfile).is_public) { setProfile(null); return; }
        const p = data as DeveloperProfile;
        setProfile(p);
        if (p.show_projects) {
          const { data: proj } = await client.from('showcase_projects').select('*').eq('owner_id', userId).eq('status', 'PUBLISHED').eq('moderation_status', 'VISIBLE').order('published_at', { ascending: false }).limit(20);
          setProjects((proj ?? []) as ShowcaseProject[]);
        }
      } catch (e) { setError(e instanceof Error ? e.message : 'Could not load profile.'); }
      finally { setLoading(false); }
    })();
  }, [userId]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {loading ? <div className="flex min-h-[220px] items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-[#4B5563]" /></div>
      : error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">{error}</p>
      : !profile ? <div className="rounded-[24px] border border-[#D1D5DB] bg-white p-8 text-center dark:border-[#343B45] dark:bg-[#171A1F]"><h1 className="font-display text-2xl font-bold text-[#0F1115] dark:text-[#F3F4F6]">Profile not public</h1><p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">This profile doesn’t exist or is private.</p></div>
      : (
        <div className="space-y-6">
          <div className="rounded-[24px] border border-[#D1D5DB] bg-white p-6 dark:border-[#343B45] dark:bg-[#171A1F]">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0F1115] text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]"><UserCircle2 className="h-7 w-7" /></div>
              <div>
                <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">{profile.display_name || 'Developer'}</h1>
                {profile.headline && <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{profile.headline}</p>}
                <div className="mt-3 flex flex-wrap gap-3">
                  {profile.github_url && <a href={profile.github_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-[#0F1115] underline-offset-4 hover:underline dark:text-[#F3F4F6]"><Github className="h-4 w-4" />GitHub</a>}
                  {profile.portfolio_url && <a href={profile.portfolio_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-[#0F1115] underline-offset-4 hover:underline dark:text-[#F3F4F6]"><Globe className="h-4 w-4" />Portfolio</a>}
                </div>
              </div>
            </div>
            {profile.bio && <p className="mt-5 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">{profile.bio}</p>}
            {profile.show_skills && profile.skills?.length > 0 && <div className="mt-5"><h2 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Skills</h2><div className="mt-2 flex flex-wrap gap-2">{profile.skills.map(s => <span key={s} className="rounded-full border border-[#D1D5DB] px-2.5 py-1 text-xs text-[#2A2F36] dark:border-[#343B45] dark:text-[#D1D5DB]">{s}</span>)}</div></div>}
            {profile.interests?.length > 0 && <div className="mt-4"><h2 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Interests</h2><p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{profile.interests.join(', ')}</p></div>}
            {profile.career_goals?.length > 0 && <div className="mt-4"><h2 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Career goals</h2><p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{profile.career_goals.join(', ')}</p></div>}
          </div>

          {profile.show_projects && (
            <div className="rounded-[24px] border border-[#D1D5DB] bg-white p-6 dark:border-[#343B45] dark:bg-[#171A1F]">
              <h2 className="text-lg font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Projects</h2>
              {projects.length === 0 ? <p className="mt-3 text-sm text-[#4B5563] dark:text-[#9CA3AF]">No public projects yet.</p> : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">{projects.map(p => (
                  <Link key={p.id} href={`/showcase/${p.slug}`} className="rounded-xl border border-[#E5E7EB] p-4 hover:bg-[#F9FAFB] dark:border-[#343B45] dark:hover:bg-[#20252D]">
                    <p className="font-medium text-[#0F1115] dark:text-[#F3F4F6]">{p.title}</p>
                    <p className="mt-1 line-clamp-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{p.description}</p>
                  </Link>
                ))}</div>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
}

export function PublicProfile({ userId }: { userId: string }) {
  return <Phase2Shell active="none"><Content userId={userId} /></Phase2Shell>;
}
