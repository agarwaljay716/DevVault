'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Phase2Shell } from '@/components/layout/Phase2Shell';
import type { DeveloperProfile, ShowcaseProject } from '@/lib/community';
import { requireSupabase, phase2ErrorMessage } from '@/lib/phase2-data';
import { Github, Globe, Loader2 } from 'lucide-react';
import { UserAvatar } from '@/components/common/UserAvatar';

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
 <div className="mx-auto max-w-4xl">
 {loading ? <div className="flex min-h-[220px] items-center justify-center"><Loader2 className="h-5 w-5 text-[var(--text-muted)]" /></div>
 : error ? <p className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]">{error}</p>
 : !profile ? <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center"><h1 className="font-display text-2xl font-bold text-[var(--text)]">Profile not public</h1><p className="mt-2 text-sm text-[var(--text-muted)]">This profile doesn't exist or is private.</p></div>
 : (
 <div className="space-y-6">
 <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
 <div className="flex items-start gap-4">
 <UserAvatar name={profile.display_name} avatarUrl={profile.avatar_url} id={profile.user_id} size={56} className="rounded-2xl" />
 <div>
 <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text)]">{profile.display_name || 'Developer'}</h1>
 <p className="mt-1 text-sm font-medium text-[var(--text-secondary)]">
 {[profile.username ? `@${profile.username}` : null, profile.role || null].filter(Boolean).join(' · ') || 'Developer profile'}
 </p>
 {profile.headline && <p className="mt-1 text-sm text-[var(--text-muted)]">{profile.headline}</p>}
 {(profile.college || profile.course || profile.branch || profile.location) && (
 <p className="mt-2 text-sm text-[var(--text-muted)]">
 {[ [profile.course, profile.branch].filter(Boolean).join(' · '), profile.college, profile.location].filter(Boolean).join(' · ')}
 </p>
 )}
 <div className="mt-3 flex flex-wrap gap-3">
 {profile.github_url && <a href={profile.github_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-[var(--text)] underline-offset-4 hover:underline dark:text-[var(--text)]"><Github className="h-4 w-4" />GitHub</a>}
 {profile.linkedin_url && <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-[var(--text)] underline-offset-4 hover:underline dark:text-[var(--text)]"><Globe className="h-4 w-4" />LinkedIn</a>}
 {profile.portfolio_url && <a href={profile.portfolio_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-[var(--text)] underline-offset-4 hover:underline dark:text-[var(--text)]"><Globe className="h-4 w-4" />Portfolio</a>}
 </div>
 </div>
 </div>
 {profile.bio && <p className="mt-5 text-sm leading-relaxed text-[var(--text-muted)]">{profile.bio}</p>}
 {profile.show_skills && profile.skills?.length > 0 && <div className="mt-5"><h2 className="text-sm font-semibold text-[var(--text)]">Skills</h2><div className="mt-2 flex flex-wrap gap-2">{profile.skills.map(s => <span key={s} className="rounded-full border border-[var(--border)] px-3 py-1 text-xs text-[var(--text-secondary)]">{s}</span>)}</div></div>}
 {profile.interests?.length > 0 && <div className="mt-4"><h2 className="text-sm font-semibold text-[var(--text)]">Interests</h2><p className="mt-1 text-sm text-[var(--text-muted)]">{profile.interests.join(', ')}</p></div>}
 {profile.career_goals?.length > 0 && <div className="mt-4"><h2 className="text-sm font-semibold text-[var(--text)]">Career goals</h2><p className="mt-1 text-sm text-[var(--text-muted)]">{profile.career_goals.join(', ')}</p></div>}
 </div>

 {profile.show_projects && (
 <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
 <h2 className="text-lg font-semibold text-[var(--text)]">Projects</h2>
 {projects.length === 0 ? <p className="mt-3 text-sm text-[var(--text-muted)]">No public projects yet.</p> : (
 <div className="mt-4 grid gap-3 sm:grid-cols-2">{projects.map(p => (
 <Link key={p.id} href={`/showcase/${p.slug}`} className="rounded-xl border border-[var(--border)] p-4 hover:bg-[var(--surface-2)]">
 <p className="font-medium text-[var(--text)]">{p.title}</p>
 <p className="mt-1 line-clamp-2 text-sm text-[var(--text-muted)]">{p.description}</p>
 </Link>
 ))}</div>
 )}
 </div>
 )}
 </div>
 )}
 </div>
 );
}

export function PublicProfile({ userId }: { userId: string }) {
 return <Phase2Shell active="none"><Content userId={userId} /></Phase2Shell>;
}
