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
    return <main className="mx-auto max-w-3xl px-4 py-10"><div className="rounded-[24px] border border-[#D1D5DB] bg-white p-8 text-center dark:border-[#343B45] dark:bg-[#171A1F]"><h1 className="font-display text-2xl font-bold text-[#0F1115] dark:text-[#F3F4F6]">Sign in to manage your profile</h1><p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">Your developer profile is private until you make it public.</p><button onClick={() => openAuth('signin')} className="mt-5 rounded-full bg-[#0F1115] px-5 py-2.5 text-sm font-semibold text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]">Sign in</button></div></main>;
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !session) return;
    setSaving(true); setError(null);
    try {
      await upsertMyDeveloperProfile(profile);
      notify('Profile saved', profile.is_public ? 'Your public profile is visible.' : 'Your profile remains private.', 'success');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save profile.'); }
    finally { setSaving(false); }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-semibold text-[#4B5563] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#9CA3AF]"><UserCircle2 className="h-3.5 w-3.5" /> Developer Profile</p>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">Your public developer identity</h1>
          <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">Control what others see. Email and private data are never shown publicly.</p>
        </div>
        {session && profile?.is_public && <Link href={`/u/${session.user.id}`} className="rounded-full border border-[#D1D5DB] px-4 py-2 text-sm font-medium text-[#0F1115] dark:border-[#343B45] dark:text-[#F3F4F6]">View public profile</Link>}
      </div>

      {loading || !profile ? (
        <div className="flex min-h-[220px] items-center justify-center rounded-[24px] border border-[#D1D5DB] bg-white dark:border-[#343B45] dark:bg-[#171A1F]"><Loader2 className="h-5 w-5 animate-spin text-[#4B5563]" /></div>
      ) : (
        <form onSubmit={save} className="space-y-5 rounded-[24px] border border-[#D1D5DB] bg-white p-5 dark:border-[#343B45] dark:bg-[#171A1F] sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Display name
              <input value={profile.display_name} onChange={e => setProfile({ ...profile, display_name: e.target.value })} maxLength={80} className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
            </label>
            <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Headline
              <input value={profile.headline} onChange={e => setProfile({ ...profile, headline: e.target.value })} maxLength={120} placeholder="e.g. Full-stack developer & CS student" className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
            </label>
          </div>
          <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Bio
            <textarea value={profile.bio} onChange={e => setProfile({ ...profile, bio: e.target.value })} maxLength={1000} rows={4} className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Skills (comma separated)
              <input value={fromList(profile.skills)} onChange={e => setProfile({ ...profile, skills: toList(e.target.value) })} className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
            </label>
            <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Interests (comma separated)
              <input value={fromList(profile.interests)} onChange={e => setProfile({ ...profile, interests: toList(e.target.value) })} className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
            </label>
          </div>
          <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Career goals (comma separated)
            <input value={fromList(profile.career_goals)} onChange={e => setProfile({ ...profile, career_goals: toList(e.target.value) })} className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">GitHub URL
              <input value={profile.github_url ?? ''} onChange={e => setProfile({ ...profile, github_url: e.target.value || null })} placeholder="https://github.com/username" className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
            </label>
            <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Portfolio URL
              <input value={profile.portfolio_url ?? ''} onChange={e => setProfile({ ...profile, portfolio_url: e.target.value || null })} placeholder="https://..." className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[{k:'is_public',label:'Make profile public'},{k:'show_skills',label:'Show skills publicly'},{k:'show_projects',label:'Show projects publicly'},{k:'show_activity',label:'Show activity publicly'}].map(({k,label}) => (
              <label key={k} className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm text-[#0F1115] dark:border-[#343B45] dark:text-[#F3F4F6]">
                <input type="checkbox" checked={(profile as any)[k]} onChange={e => setProfile({ ...profile, [k]: e.target.checked } as DeveloperProfile)} />
                {label}
              </label>
            ))}
          </div>
          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-[#0F1115] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2A2F36] disabled:opacity-60 dark:bg-[#F3F4F6] dark:text-[#0F1115]">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save profile
          </button>
        </form>
      )}
    </main>
  );
}

export function ProfileEditor() {
  return <Phase2Shell active="none"><Content /></Phase2Shell>;
}
