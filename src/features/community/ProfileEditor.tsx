"use client";

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Github, Globe, GraduationCap, Linkedin, Loader2, MapPin, Pencil, Save, UserCircle2, X } from 'lucide-react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { DeveloperProfile, PROFILE_ROLES, emptyProfile, getMyDeveloperProfile, upsertMyDeveloperProfile } from '@/lib/community';
import { UserAvatar } from '@/components/common/UserAvatar';

type FormState = {
  display_name: string;
  username: string;
  age: string;
  role: string;
  headline: string;
  bio: string;
  college: string;
  course: string;
  branch: string;
  graduation_year: string;
  location: string;
  github_url: string;
  linkedin_url: string;
  portfolio_url: string;
  avatar_url: string;
  is_public: boolean;
  show_skills: boolean;
  show_projects: boolean;
  show_activity: boolean;
};

const ROLE_OPTIONS = PROFILE_ROLES;

function toForm(profile: DeveloperProfile): FormState {
  return {
    display_name: profile.display_name ?? '',
    username: profile.username ?? '',
    age: typeof profile.age === 'number' ? String(profile.age) : '',
    role: profile.role ?? '',
    headline: profile.headline ?? '',
    bio: profile.bio ?? '',
    college: profile.college ?? '',
    course: profile.course ?? '',
    branch: profile.branch ?? '',
    graduation_year: typeof profile.graduation_year === 'number' ? String(profile.graduation_year) : '',
    location: profile.location ?? '',
    github_url: profile.github_url ?? '',
    linkedin_url: profile.linkedin_url ?? '',
    portfolio_url: profile.portfolio_url ?? '',
    avatar_url: profile.avatar_url ?? '',
    is_public: Boolean(profile.is_public),
    show_skills: Boolean(profile.show_skills),
    show_projects: Boolean(profile.show_projects),
    show_activity: Boolean(profile.show_activity),
  };
}

function fromForm(profile: DeveloperProfile, form: FormState): DeveloperProfile {
  const age = form.age.trim() === '' ? null : Number(form.age);
  const graduationYear = form.graduation_year.trim() === '' ? null : Number(form.graduation_year);
  return {
    ...profile,
    display_name: form.display_name.trim(),
    username: form.username.trim() || null,
    age: Number.isFinite(age as number) ? (age as number) : null,
    role: form.role,
    headline: form.headline.trim(),
    bio: form.bio.trim(),
    college: form.college.trim(),
    course: form.course.trim(),
    branch: form.branch.trim(),
    graduation_year: Number.isFinite(graduationYear as number) ? (graduationYear as number) : null,
    location: form.location.trim(),
    github_url: form.github_url.trim() || null,
    linkedin_url: form.linkedin_url.trim() || null,
    portfolio_url: form.portfolio_url.trim() || null,
    avatar_url: form.avatar_url.trim() || null,
    is_public: form.is_public,
    show_skills: form.show_skills,
    show_projects: form.show_projects,
    show_activity: form.show_activity,
  };
}

function validate(form: FormState): string | null {
  const name = form.display_name.trim();
  if (!name) return 'Full name is required.';
  if (name.length < 2 || name.length > 80) return 'Full name must be between 2 and 80 characters.';

  if (form.username.trim()) {
    if (!/^[A-Za-z0-9_](?:[A-Za-z0-9_.]{1,28}[A-Za-z0-9_])?$/.test(form.username.trim())) {
      return 'Username must be 3-30 characters and use letters, numbers, underscores, or dots.';
    }
  }

  if (form.age.trim()) {
    const age = Number(form.age);
    if (!Number.isInteger(age) || age < 13 || age > 120) return 'Age must be a whole number between 13 and 120.';
  }

  if (form.role && !ROLE_OPTIONS.includes(form.role as (typeof ROLE_OPTIONS)[number])) {
    return 'Please select a valid role.';
  }

  if (form.bio.trim().length > 1000) return 'Bio must be 1000 characters or less.';
  if (form.headline.trim().length > 120) return 'Headline must be 120 characters or less.';
  if (form.college.trim().length > 160) return 'College/University must be 160 characters or less.';
  if (form.course.trim().length > 120) return 'Course/Degree must be 120 characters or less.';
  if (form.branch.trim().length > 120) return 'Branch/Specialisation must be 120 characters or less.';
  if (form.location.trim().length > 120) return 'Location must be 120 characters or less.';

  if (form.graduation_year.trim()) {
    const y = Number(form.graduation_year);
    if (!Number.isInteger(y) || y < 1950 || y > 2100) return 'Graduation year must be a valid year between 1950 and 2100.';
  }

  const urlChecks: Array<[string, string, RegExp | null]> = [
    ['GitHub profile', form.github_url.trim(), /^https:\/\/(www\.)?github\.com\/[A-Za-z0-9_.-]+\/?$/],
    ['LinkedIn profile', form.linkedin_url.trim(), /^https:\/\/(www\.)?linkedin\.com\/in\/[A-Za-z0-9._%-]+\/?$/],
    ['Portfolio/profile URL', form.portfolio_url.trim(), /^https:\/\//],
    ['Profile picture URL', form.avatar_url.trim(), /^https:\/\//],
  ];
  for (const [label, value, pattern] of urlChecks) {
    if (value && pattern && !pattern.test(value)) return `${label} must be a valid https URL.`;
  }

  return null;
}

function Field({
  label,
  children,
  hint,
}: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block text-sm font-medium text-[var(--text)]">
      {label}
      <div className="mt-2">{children}</div>
      {hint ? <p className="mt-1.5 text-xs text-[var(--text-muted)]">{hint}</p> : null}
    </label>
  );
}

const inputClass = 'w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-3 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] dark:bg-[var(--bg)]';

function ProfileSummary({ profile, avatar }: { profile: DeveloperProfile; avatar?: string | null }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <UserAvatar name={profile.display_name || "User"} avatarUrl={avatar} id={profile.user_id} size={80} className="rounded-2xl" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)]">{profile.display_name || 'Your name'}</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {[profile.username ? `@${profile.username}` : null, profile.role || null].filter(Boolean).join(' · ') || 'Add your username and role'}
          </p>
          {profile.headline ? <p className="mt-2 text-sm text-[var(--text-secondary)]">{profile.headline}</p> : null}
        </div>
      </div>

      {profile.bio ? <p className="text-sm leading-relaxed text-[var(--text-muted)]">{profile.bio}</p> : <p className="text-sm text-[var(--text-muted)]">No bio added yet.</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]"><GraduationCap className="h-3.5 w-3.5" /> Education</p>
          <p className="mt-2 text-sm text-[var(--text)]">{[profile.course, profile.branch].filter(Boolean).join(' · ') || 'Course / branch not added'}</p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{[profile.college, profile.graduation_year ? `Class of ${profile.graduation_year}` : null].filter(Boolean).join(' · ') || 'College not added'}</p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]"><MapPin className="h-3.5 w-3.5" /> Details</p>
          <p className="mt-2 text-sm text-[var(--text)]">{profile.location || 'Location not added'}</p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{typeof profile.age === 'number' ? `${profile.age} years old` : 'Age not added'}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {profile.github_url ? <a href={profile.github_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--text)] hover:bg-[var(--surface-2)]"><Github className="h-4 w-4" />GitHub</a> : null}
        {profile.linkedin_url ? <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--text)] hover:bg-[var(--surface-2)]"><Linkedin className="h-4 w-4" />LinkedIn</a> : null}
        {profile.portfolio_url ? <a href={profile.portfolio_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--text)] hover:bg-[var(--surface-2)]"><Globe className="h-4 w-4" />Portfolio</a> : null}
      </div>
    </div>
  );
}

function Content() {
  const { session, sessionLoading, notify, openAuth, refreshSession } = usePhase2();
  const [profile, setProfile] = useState<DeveloperProfile | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  useEffect(() => {
    if (sessionLoading) return;
    if (!session) { setLoading(false); return; }
    setLoading(true);
    getMyDeveloperProfile(session.user.id)
      .then((p) => {
        const next = {
          ...emptyProfile(session.user.id),
          ...p,
          display_name: p.display_name || session.user.name,
          avatar_url: p.avatar_url ?? session.user.avatarUrl ?? null,
        };
        setProfile(next);
        setForm(toForm(next));
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load profile.'))
      .finally(() => setLoading(false));
  }, [session, sessionLoading]);

  const isDirty = useMemo(() => {
    if (!profile || !form) return false;
    return JSON.stringify(toForm(profile)) !== JSON.stringify(form);
  }, [profile, form]);

  const uploadAvatar = async (file: File | null) => {
    if (!file || !session || !form) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      setFormError('Profile picture must be a JPG, PNG, WEBP, or GIF image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFormError('Profile picture must be 2 MB or smaller.');
      return;
    }
    setAvatarUploading(true);
    setFormError(null);
    try {
      const { supabase } = await import('@/lib/supabase');
      if (!supabase) throw new Error('Supabase is not configured.');
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
      const path = `${session.user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, {
        upsert: true,
        contentType: file.type,
        cacheControl: '3600',
      });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      const publicUrl = data.publicUrl;
      if (!publicUrl) throw new Error('Could not get uploaded image URL.');
      setForm({ ...form, avatar_url: publicUrl });
      notify('Photo uploaded', 'Click Save Changes to keep this profile picture.', 'success');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not upload profile picture.');
    } finally {
      setAvatarUploading(false);
    }
  };

  const closeEditor = () => {
    if (saving) return;
    if (isDirty && !window.confirm('You have unsaved changes. Discard them?')) return;
    if (profile) setForm(toForm(profile));
    setFormError(null);
    setEditing(false);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !form || !session || saving) return;
    const validationError = validate(form);
    if (validationError) { setFormError(validationError); return; }
    setSaving(true);
    setFormError(null);
    setError(null);
    try {
      const nextProfile = fromForm(profile, form);
      const result = await upsertMyDeveloperProfile(nextProfile);
      const savedProfile = { ...nextProfile, ...result.saved };
      setProfile(savedProfile);
      setForm(toForm(savedProfile));
      setEditing(false);
      try {
        const { supabase } = await import('@/lib/supabase');
        if (supabase && savedProfile.display_name) {
          await supabase.auth.updateUser({ data: { full_name: savedProfile.display_name, name: savedProfile.display_name } });
          // Keep base profiles table in sync for navbar/session consumers (column grant allows display_name).
          await supabase.from('profiles').update({ display_name: savedProfile.display_name }).eq('id', session.user.id);
        }
      } catch {
        // Profile was saved; metadata/base-profile sync is non-blocking.
      }
      await refreshSession();
      notify(
        'Profile updated successfully.',
        result.persistedExtendedFields
          ? 'Your changes were saved to the database.'
          : 'Your core profile was saved, but some new fields need the latest database migration.',
        result.persistedExtendedFields ? 'success' : 'warning',
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (!sessionLoading && !session) {
    return <div className="mx-auto max-w-3xl px-4 py-10"><div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center"><h1 className="font-display text-2xl font-bold text-[var(--text)]">Sign in to manage your profile</h1><p className="mt-2 text-sm text-[var(--text-muted)]">Your profile details are private until you choose to make them public.</p><button onClick={() => openAuth('signin')} className="mt-5 rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-[var(--primary-fg)]">Sign in</button></div></div>;
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--text-muted)]"><UserCircle2 className="h-4 w-4" /> Developer Profile</p>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[var(--text)]">Your profile</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">Manage your personal details. Only you can edit this profile.</p>
        </div>
        <div className="flex items-center gap-2">
          {session && profile?.is_public && <Link href={`/u/${session.user.id}`} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--text)]">View public profile</Link>}
          {profile && <button type="button" onClick={() => { setForm(toForm(profile)); setFormError(null); setEditing(true); }} className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-fg)]"><Pencil className="h-4 w-4" /> Edit Profile</button>}
        </div>
      </div>

      {loading || !profile ? (
        <div className="flex min-h-[220px] items-center justify-center rounded-3xl border border-[var(--border)] bg-[var(--surface)]"><Loader2 className="h-5 w-5 animate-spin text-[var(--text-muted)]" /></div>
      ) : (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          {error ? <p className="mb-4 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">{error}</p> : null}
          <ProfileSummary profile={profile} avatar={profile.avatar_url || session?.user.avatarUrl} />
        </div>
      )}

      {editing && form && profile && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-[var(--overlay)] p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Edit profile">
          <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-float sm:max-w-3xl sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[var(--text)]">Edit profile</h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">Update your details and save changes to your account.</p>
              </div>
              <button type="button" onClick={closeEditor} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-2)]" aria-label="Close"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={save} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name"><input value={form.display_name} onChange={e => setForm({ ...form, display_name: e.target.value })} maxLength={80} required className={inputClass} placeholder="Your full name" /></Field>
                <Field label="Username" hint="Optional. Letters, numbers, underscores, dots."><input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} maxLength={30} className={inputClass} placeholder="your_username" /></Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Age"><input type="number" min={13} max={120} inputMode="numeric" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} className={inputClass} placeholder="Your age" /></Field>
                <Field label="Role">
                  <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className={inputClass}>
                    <option value="">Select a role</option>
                    {ROLE_OPTIONS.map((role) => <option key={role} value={role}>{role}</option>)}
                  </select>
                </Field>
              </div>
              <Field label="Headline"><input value={form.headline} onChange={e => setForm({ ...form, headline: e.target.value })} maxLength={120} className={inputClass} placeholder="e.g. Full-stack developer & CS student" /></Field>
              <Field label="Bio / About me"><textarea value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} maxLength={1000} rows={4} className={inputClass} placeholder="A short introduction about you" /></Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="College / University"><input value={form.college} onChange={e => setForm({ ...form, college: e.target.value })} maxLength={160} className={inputClass} placeholder="Your college or university" /></Field>
                <Field label="Course / Degree"><input value={form.course} onChange={e => setForm({ ...form, course: e.target.value })} maxLength={120} className={inputClass} placeholder="e.g. B.Tech, BSc, MCA" /></Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Branch / Specialisation"><input value={form.branch} onChange={e => setForm({ ...form, branch: e.target.value })} maxLength={120} className={inputClass} placeholder="e.g. Computer Science" /></Field>
                <Field label="Graduation year"><input type="number" min={1950} max={2100} inputMode="numeric" value={form.graduation_year} onChange={e => setForm({ ...form, graduation_year: e.target.value })} className={inputClass} placeholder="e.g. 2027" /></Field>
              </div>

              <Field label="Location"><input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} maxLength={120} className={inputClass} placeholder="City, Country" /></Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="GitHub profile"><input value={form.github_url} onChange={e => setForm({ ...form, github_url: e.target.value })} className={inputClass} placeholder="https://github.com/username" /></Field>
                <Field label="LinkedIn profile"><input value={form.linkedin_url} onChange={e => setForm({ ...form, linkedin_url: e.target.value })} className={inputClass} placeholder="https://www.linkedin.com/in/username" /></Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Portfolio URL"><input value={form.portfolio_url} onChange={e => setForm({ ...form, portfolio_url: e.target.value })} className={inputClass} placeholder="https://..." /></Field>
                <Field label="Profile picture" hint="Upload an image (JPG/PNG/WEBP/GIF, max 2 MB) or paste an https image URL.">
   <div className="space-y-3">
     <div className="flex items-center gap-3">
       <UserAvatar name={form.display_name || profile.display_name} avatarUrl={form.avatar_url || null} id={session?.user.id} email={session?.user.email} size={56} className="rounded-2xl" />
       <div className="flex flex-wrap gap-2">
         <label className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-[var(--border)] px-3 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-2)]">
           {avatarUploading ? 'Uploading...' : 'Upload photo'}
           <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" disabled={avatarUploading || saving} onChange={(e) => { const file = e.target.files?.[0] ?? null; void uploadAvatar(file); e.currentTarget.value = ''; }} />
         </label>
         {form.avatar_url ? <button type="button" onClick={() => setForm({ ...form, avatar_url: '' })} className="inline-flex h-9 items-center rounded-lg border border-[var(--border)] px-3 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-2)]">Remove photo</button> : null}
       </div>
     </div>
     <input value={form.avatar_url} onChange={e => setForm({ ...form, avatar_url: e.target.value })} className={inputClass} placeholder="https://... (image URL)" />
   </div>
 </Field>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {[{k:'is_public',label:'Make profile public'},{k:'show_skills',label:'Show skills publicly'},{k:'show_projects',label:'Show projects publicly'},{k:'show_activity',label:'Show activity publicly'}].map(({k,label}) => (
                  <label key={k} className="flex items-center gap-3 rounded-xl border border-[var(--border)] px-4 py-3 text-sm text-[var(--text)]">
                    <input type="checkbox" checked={(form as any)[k]} onChange={e => setForm({ ...form, [k]: e.target.checked } as FormState)} />
                    {label}
                  </label>
                ))}
              </div>

              {formError ? <p className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">{formError}</p> : null}

              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--border)] pt-4">
                <button type="button" onClick={closeEditor} disabled={saving} className="inline-flex h-10 items-center rounded-xl border border-[var(--border)] px-4 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)] disabled:opacity-60">Cancel</button>
                <button type="submit" disabled={saving || avatarUploading} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-fg)] hover:opacity-90 disabled:opacity-60">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function ProfileEditor() {
  return <Phase2Shell active="profile"><Content /></Phase2Shell>;
}
