'use client';

import { useEffect, useState } from 'react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { requireSupabase, phase2ErrorMessage } from '@/lib/phase2-data';
import { FileText, Loader2, Printer, Save } from 'lucide-react';

type Resume = {
  title: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  education: string;
  skills: string;
  projects: string;
  experience: string;
  certifications: string;
  achievements: string;
  links: string;
};
const KEY = 'devvault_resume_v1';
const empty: Resume = {
  title: 'My Resume',
  name: '',
  email: '',
  phone: '',
  location: '',
  summary: '',
  education: '',
  skills: '',
  projects: '',
  experience: '',
  certifications: '',
  achievements: '',
  links: '',
};

function Content() {
  const { session } = usePhase2();
  const [r, setR] = useState<Resume>(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const local = localStorage.getItem(KEY);
        if (local) setR({ ...empty, ...JSON.parse(local) });
      } catch {}
      if (!session) {
        setLoading(false);
        return;
      }
      try {
        const client = requireSupabase();
        const { data, error } = await client
          .from('resume_profiles')
          .select('*')
          .eq('user_id', session.user.id)
          .maybeSingle();
        if (error) throw error;
        if (data) {
          const p = (data.personal_info ?? {}) as any;
          setR({
            title: data.title ?? 'My Resume',
            name: p.name ?? '',
            email: p.email ?? '',
            phone: p.phone ?? '',
            location: p.location ?? '',
            summary: p.summary ?? '',
            links: p.links ?? '',
            education: ((data.education ?? []) as any[]).join('\n'),
            skills: ((data.skills ?? []) as any[]).join(', '),
            projects: ((data.projects ?? []) as any[]).join('\n'),
            experience: ((data.experience ?? []) as any[]).join('\n'),
            certifications: ((data.certifications ?? []) as any[]).join('\n'),
            achievements: ((data.achievements ?? []) as any[]).join('\n'),
          });
        }
      } catch {
        /* local fallback */
      } finally {
        setLoading(false);
      }
    })();
  }, [session]);

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      localStorage.setItem(KEY, JSON.stringify(r));
    } catch {}
    if (session) {
      try {
        const client = requireSupabase();
        const payload = {
          user_id: session.user.id,
          title: r.title,
          template: 'classic',
          updated_at: new Date().toISOString(),
          personal_info: {
            name: r.name,
            email: r.email,
            phone: r.phone,
            location: r.location,
            summary: r.summary,
            links: r.links,
          },
          education: r.education.split('\n').map((s) => s.trim()).filter(Boolean),
          skills: r.skills.split(',').map((s) => s.trim()).filter(Boolean),
          projects: r.projects.split('\n').map((s) => s.trim()).filter(Boolean),
          experience: r.experience.split('\n').map((s) => s.trim()).filter(Boolean),
          certifications: r.certifications.split('\n').map((s) => s.trim()).filter(Boolean),
          achievements: r.achievements.split('\n').map((s) => s.trim()).filter(Boolean),
          extracurricular: [],
        };
        const { error } = await client.from('resume_profiles').upsert(payload, { onConflict: 'user_id' });
        if (error) throw error;
        setMsg('Saved to your account.');
      } catch (e) {
        setMsg(`Saved locally. DB sync unavailable: ${phase2ErrorMessage(e)}`);
      }
    } else {
      setMsg('Saved locally in this browser. Sign in to sync to your account.');
    }
    setSaving(false);
  };

  const set = (k: keyof Resume) => (e: any) => setR({ ...r, [k]: e.target.value });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-card print:hidden">
        <div>
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            <FileText className="h-3.5 w-3.5" /> Career · Resume
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-[var(--text)]">Resume Builder</h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Private by default. Fill details, live preview, then print or save as PDF.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-2)]"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="tactile-btn inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-fg)] hover:opacity-90"
          >
            <Printer className="h-4 w-4" /> Print / PDF
          </button>
        </div>
      </div>

      {msg && (
        <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-xs text-[var(--text-secondary)] print:hidden">
          {msg}
        </p>
      )}

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="skeleton h-96 rounded-2xl" />
          <div className="skeleton h-96 rounded-2xl" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2 print:block">
          <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-card print:hidden">
            {(
              [
                ['name', 'Full name'],
                ['email', 'Email'],
                ['phone', 'Phone'],
                ['location', 'Location'],
                ['links', 'Links (GitHub / LinkedIn / Portfolio)'],
              ] as const
            ).map(([k, l]) => (
              <label key={k} className="block text-xs font-semibold text-[var(--text-secondary)]">
                {l}
                <input value={r[k]} onChange={set(k)} className="input-shell mt-1.5" />
              </label>
            ))}
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Summary
              <textarea value={r.summary} onChange={set('summary')} rows={3} className="input-shell mt-1.5" />
            </label>
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Education (one per line)
              <textarea value={r.education} onChange={set('education')} rows={3} className="input-shell mt-1.5" />
            </label>
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Skills (comma separated)
              <textarea value={r.skills} onChange={set('skills')} rows={2} className="input-shell mt-1.5" />
            </label>
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Projects (one per line)
              <textarea value={r.projects} onChange={set('projects')} rows={3} className="input-shell mt-1.5" />
            </label>
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Experience (one per line)
              <textarea value={r.experience} onChange={set('experience')} rows={3} className="input-shell mt-1.5" />
            </label>
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Certifications (one per line)
              <textarea value={r.certifications} onChange={set('certifications')} rows={2} className="input-shell mt-1.5" />
            </label>
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Achievements (one per line)
              <textarea value={r.achievements} onChange={set('achievements')} rows={2} className="input-shell mt-1.5" />
            </label>
          </div>

          <div
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-[var(--text)] shadow-card print:border-0 print:bg-white print:p-0 print:text-[#09090B] print:shadow-none"
            id="resume-preview"
          >
            <h2 className="font-display text-2xl font-bold">{r.name || 'Your Name'}</h2>
            <p className="mt-1 text-sm text-[var(--text-muted)] print:text-zinc-600">
              {[r.email, r.phone, r.location].filter(Boolean).join(' · ')}
            </p>
            {r.links && <p className="mt-1 text-sm text-[var(--accent)] print:text-zinc-700">{r.links}</p>}
            {r.summary && (
              <section className="mt-5">
                <h3 className="border-b border-[var(--border)] pb-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Summary
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">{r.summary}</p>
              </section>
            )}
            {r.skills && (
              <section className="mt-5">
                <h3 className="border-b border-[var(--border)] pb-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Skills
                </h3>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">{r.skills}</p>
              </section>
            )}
            {r.education && (
              <section className="mt-5">
                <h3 className="border-b border-[var(--border)] pb-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Education
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                  {r.education.split('\n').filter(Boolean).map((l, i) => <li key={i}>{l}</li>)}
                </ul>
              </section>
            )}
            {r.projects && (
              <section className="mt-5">
                <h3 className="border-b border-[var(--border)] pb-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Projects
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                  {r.projects.split('\n').filter(Boolean).map((l, i) => <li key={i}>{l}</li>)}
                </ul>
              </section>
            )}
            {r.experience && (
              <section className="mt-5">
                <h3 className="border-b border-[var(--border)] pb-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Experience
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                  {r.experience.split('\n').filter(Boolean).map((l, i) => <li key={i}>{l}</li>)}
                </ul>
              </section>
            )}
            {r.certifications && (
              <section className="mt-5">
                <h3 className="border-b border-[var(--border)] pb-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Certifications
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                  {r.certifications.split('\n').filter(Boolean).map((l, i) => <li key={i}>{l}</li>)}
                </ul>
              </section>
            )}
            {r.achievements && (
              <section className="mt-5">
                <h3 className="border-b border-[var(--border)] pb-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Achievements
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                  {r.achievements.split('\n').filter(Boolean).map((l, i) => <li key={i}>{l}</li>)}
                </ul>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function ResumeBuilder() {
  return (
    <Phase2Shell active="career-resume">
      <Content />
    </Phase2Shell>
  );
}
