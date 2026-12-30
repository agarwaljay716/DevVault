'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { DeveloperProfile, emptyProfile, getMyDeveloperProfile, upsertMyDeveloperProfile } from '@/lib/community';
import { Loader2, Save, UserCircle2 } from 'lucide-react';

function toList(v: string) { return v.split(',').map(s => s.trim()).filter(Boolean).slice(0, 30); }
function fromList(v: string[]) { return (v || []).join(', '); }

function Content() {
 const { session, sessionLoading, notify, openAuth } = usePhase2();
 const [profile, setProfile] = useState<DeveloperProfile | null>(null);
 const [loading, setLoading] = useState(true);
 const [saving, setSaving] = useState(false);
 const [error, setError] = useState<string | null>(null);

 useEffect(() => {
 if (sessionLoading) return;
 if (!session) { setLoading(false); return; }
 setLoading(true);
 getMyDeveloperProfile(session.user.id)
 .then((p) => { setProfile({ ...emptyProfile(session.user.id), ...p, display_name: p.display_name || session.user.name }); })
 .catch((e) => setError(e instanceof Error ? e.message : 'Could not load profile.'))
 .finally(() => setLoading(false));
 }, [session, sessionLoading]);

 if (!sessionLoading && !session) {
 return <div className="mx-auto max-w-3xl px-4 py-10"><div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center"><h1 className="font-display text-2xl font-bold text-[var(--text)]">Sign in to manage your profile</h1><p className="mt-2 text-sm text-[var(--text-muted)]">Your developer profile is private until you make it public.</p><button onClick={() => openAuth('signin')} className="mt-5 rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-[var(--primary-fg)]">Sign in</button></div></div>;
 }

 const save = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!profile || !session) return;
 setSaving(true); setError(null);
 try {
 const nextProfile = {
  ...profile,
  display_name: profile.display_name.trim(),
  role: (profile.role ?? '').trim(),
  headline: profile.headline.trim(),
  bio: profile.bio.trim(),
 };
 const result = await upsertMyDeveloperProfile(nextProfile);
 const savedProfile = { ...nextProfile, ...result.saved };
 setProfile(savedProfile);
 // Best-effort: keep auth display name in sync so the name updates across the app.
 try {
  const { supabase } = await import('@/lib/supabase');
  if (supabase && savedProfile.display_name) {
   await supabase.auth.updateUser({ data: { full_name: savedProfile.display_name, name: savedProfile.display_name } });
  }
 } catch {
  // Profile was saved; auth metadata sync is non-blocking.
 }
 notify(
  'Profile saved',
  result.persistedExtendedFields
   ? (savedProfile.is_public ? 'Your details were saved and your public profile is visible.' : 'Your details were saved to your profile.')
   : 'Your profile was saved. Age/role need the profile database columns before they can be stored.',
  result.persistedExtendedFields ? 'success' : 'warning',
 );
 } catch (err) { setError(err instanceof Error ? err.message : 'Could not save profile.'); }
 finally { setSaving(false); }
 };

 return (
 <div className="mx-auto max-w-4xl">
 <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
 <div>
 <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--text-muted)] dark:text-[var(--text-muted)]"><UserCircle2 className="h-4 w-4" /> Developer Profile</p>
 <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[var(--text)]">Your public developer identity</h1>
 <p className="mt-2 text-sm text-[var(--text-muted)]">Control what others see. Email and private data are never shown publicly.</p>
 </div>
 {session && profile?.is_public && <Link href={`/u/${session.user.id}`} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--text)]">View public profile</Link>}
 </div>

 {loading || !profile ? (
 <div className="flex min-h-[220px] items-center justify-center rounded-3xl border border-[var(--border)] bg-[var(--surface)]"><Loader2 className="h-5 w-5 text-[var(--text-muted)]" /></div>
 ) : (
 <form onSubmit={save} className="space-y-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
 <div className="grid gap-4 sm:grid-cols-2">
 <label className="block text-sm font-medium text-[var(--text)]">Name
 <input value={profile.display_name} onChange={e => setProfile({ ...profile, display_name: e.target.value })} maxLength={80} placeholder="Your name" className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-3 text-sm dark:bg-[var(--bg)] dark:text-[var(--text)]" />
 </label>
 <label className="block text-sm font-medium text-[var(--text)]">Role / title
 <input value={profile.role ?? ''} onChange={e => setProfile({ ...profile, role: e.target.value })} maxLength={60} placeholder="e.g. Student, Frontend Developer" className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-3 text-sm dark:bg-[var(--bg)] dark:text-[var(--text)]" />
 </label>
 </div>
 <div className="grid gap-4 sm:grid-cols-2">
 <label className="block text-sm font-medium text-[var(--text)]">Age
 <input type="number" min={10} max={120} inputMode="numeric" value={profile.age ?? ''} onChange={e => { const v = e.target.value; setProfile({ ...profile, age: v === '' ? null : Number(v) }); }} placeholder="Your age" className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-3 text-sm dark:bg-[var(--bg)] dark:text-[var(--text)]" />
 </label>
 <label className="block text-sm font-medium text-[var(--text)]">Headline
 <input value={profile.headline} onChange={e => setProfile({ ...profile, headline: e.target.value })} maxLength={120} placeholder="e.g. Full-stack developer & CS student" className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-3 text-sm dark:bg-[var(--bg)] dark:text-[var(--text)]" />
 </label>
 </div>
 <label className="block text-sm font-medium text-[var(--text)]">Bio
 <textarea value={profile.bio} onChange={e => setProfile({ ...profile, bio: e.target.value })} maxLength={1000} rows={4} className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-3 text-sm dark:bg-[var(--bg)] dark:text-[var(--text)]" />
 </label>
 <div className="grid gap-4 sm:grid-cols-2">
 <label className="block text-sm font-medium text-[var(--text)]">Skills (comma separated)
 <input value={fromList(profile.skills)} onChange={e => setProfile({ ...profile, skills: toList(e.target.value) })} className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-3 text-sm dark:bg-[var(--bg)] dark:text-[var(--text)]" />
 </label>
 <label className="block text-sm font-medium text-[var(--text)]">Interests (comma separated)
 <input value={fromList(profile.interests)} onChange={e => setProfile({ ...profile, interests: toList(e.target.value) })} className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-3 text-sm dark:bg-[var(--bg)] dark:text-[var(--text)]" />
 </label>
 </div>
 <label className="block text-sm font-medium text-[var(--text)]">Career goals (comma separated)
 <input value={fromList(profile.career_goals)} onChange={e => setProfile({ ...profile, career_goals: toList(e.target.value) })} className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-3 text-sm dark:bg-[var(--bg)] dark:text-[var(--text)]" />
 </label>
 <div className="grid gap-4 sm:grid-cols-2">
 <label className="block text-sm font-medium text-[var(--text)]">GitHub URL
 <input value={profile.github_url ?? ''} onChange={e => setProfile({ ...profile, github_url: e.target.value || null })} placeholder="https://github.com/username" className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-3 text-sm dark:bg-[var(--bg)] dark:text-[var(--text)]" />
 </label>
 <label className="block text-sm font-medium text-[var(--text)]">Portfolio URL
 <input value={profile.portfolio_url ?? ''} onChange={e => setProfile({ ...profile, portfolio_url: e.target.value || null })} placeholder="https://..." className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-3 text-sm dark:bg-[var(--bg)] dark:text-[var(--text)]" />
 </label>
 </div>
 <div className="grid gap-3 sm:grid-cols-2">
 {[{k:'is_public',label:'Make profile public'},{k:'show_skills',label:'Show skills publicly'},{k:'show_projects',label:'Show projects publicly'},{k:'show_activity',label:'Show activity publicly'}].map(({k,label}) => (
 <label key={k} className="flex items-center gap-3 rounded-xl border border-[var(--border)] px-4 py-3 text-sm text-[var(--text)]">
 <input type="checkbox" checked={(profile as any)[k]} onChange={e => setProfile({ ...profile, [k]: e.target.checked } as DeveloperProfile)} />
 {label}
 </label>
 ))}
 </div>
 {error && <p className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
 <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-[var(--primary-fg)] hover:opacity-90 disabled:opacity-60">
 {saving ? <Loader2 className="h-4 w-4" /> : <Save className="h-4 w-4" />} Save profile
 </button>
 </form>
 )}
 </div>
 );
}

export function ProfileEditor() {
 return <Phase2Shell active="profile"><Content /></Phase2Shell>;
}
