'use client';

import { useEffect, useState } from 'react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { requireSupabase, phase2ErrorMessage } from '@/lib/phase2-data';
import { Loader2, Printer, Save } from 'lucide-react';

type Resume = { title: string; name: string; email: string; phone: string; location: string; summary: string; education: string; skills: string; projects: string; experience: string; certifications: string; achievements: string; links: string };
const KEY = 'devvault_resume_v1';
const empty: Resume = { title: 'My Resume', name: '', email: '', phone: '', location: '', summary: '', education: '', skills: '', projects: '', experience: '', certifications: '', achievements: '', links: '' };

function Content() {
  const { session } = usePhase2();
  const [r, setR] = useState<Resume>(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try { const local = localStorage.getItem(KEY); if (local) setR({ ...empty, ...JSON.parse(local) }); } catch {}
      if (!session) { setLoading(false); return; }
      try {
        const client = requireSupabase();
        const { data, error } = await client.from('resume_profiles').select('*').eq('user_id', session.user.id).maybeSingle();
        if (error) throw error;
        if (data) {
          const p = (data.personal_info ?? {}) as any;
          setR({
            title: data.title ?? 'My Resume', name: p.name ?? '', email: p.email ?? '', phone: p.phone ?? '', location: p.location ?? '', summary: p.summary ?? '', links: p.links ?? '',
            education: ((data.education ?? []) as any[]).join('\n'), skills: ((data.skills ?? []) as any[]).join(', '), projects: ((data.projects ?? []) as any[]).join('\n'),
            experience: ((data.experience ?? []) as any[]).join('\n'), certifications: ((data.certifications ?? []) as any[]).join('\n'), achievements: ((data.achievements ?? []) as any[]).join('\n'),
          });
        }
      } catch { /* local fallback */ }
      finally { setLoading(false); }
    })();
  }, [session]);

  const save = async () => {
    setSaving(true); setMsg(null);
    try { localStorage.setItem(KEY, JSON.stringify(r)); } catch {}
    if (session) {
      try {
        const client = requireSupabase();
        const payload = {
          user_id: session.user.id, title: r.title, template: 'classic', updated_at: new Date().toISOString(),
          personal_info: { name: r.name, email: r.email, phone: r.phone, location: r.location, summary: r.summary, links: r.links },
          education: r.education.split('\n').map(s=>s.trim()).filter(Boolean),
          skills: r.skills.split(',').map(s=>s.trim()).filter(Boolean),
          projects: r.projects.split('\n').map(s=>s.trim()).filter(Boolean),
          experience: r.experience.split('\n').map(s=>s.trim()).filter(Boolean),
          certifications: r.certifications.split('\n').map(s=>s.trim()).filter(Boolean),
          achievements: r.achievements.split('\n').map(s=>s.trim()).filter(Boolean),
          extracurricular: [],
        };
        const { error } = await client.from('resume_profiles').upsert(payload, { onConflict: 'user_id' });
        if (error) throw error;
        setMsg('Saved to your account.');
      } catch (e) { setMsg(`Saved locally. DB sync unavailable: ${phase2ErrorMessage(e)}`); }
    } else {
      setMsg('Saved locally in this browser. Sign in to sync to your account.');
    }
    setSaving(false);
  };

  const field = "mt-1 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]";
  const set = (k: keyof Resume) => (e: any) => setR({ ...r, [k]: e.target.value });

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="inline-flex rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-semibold text-[#4B5563] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#9CA3AF]">Career</p><h1 className="mt-4 font-display text-3xl font-bold text-[#0F1115] dark:text-[#F3F4F6]">Resume Builder</h1><p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">Private by default. Fill details, preview, then print/save as PDF.</p></div>
        <div className="flex gap-2"><button onClick={() => void save()} disabled={saving} className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-4 py-2 text-sm font-medium dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#F3F4F6]">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save</button><button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-[#0F1115] px-4 py-2 text-sm font-semibold text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]"><Printer className="h-4 w-4" />Print / PDF</button></div>
      </div>
      {msg && <p className="mb-4 rounded-xl bg-[#F3F4F6] px-4 py-3 text-xs text-[#4B5563] dark:bg-[#20252D] dark:text-[#9CA3AF]">{msg}</p>}
      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
        <div className="grid gap-6 lg:grid-cols-2 print:block">
          <div className="space-y-3 rounded-[24px] border border-[#D1D5DB] bg-white p-5 dark:border-[#343B45] dark:bg-[#171A1F] print:hidden">
            {([['name','Full name'],['email','Email'],['phone','Phone'],['location','Location'],['links','Links (GitHub/LinkedIn/Portfolio)']] as const).map(([k,l]) => <label key={k} className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">{l}<input value={r[k]} onChange={set(k)} className={field} /></label>)}
            <label className="block text-sm font-medium">Summary<textarea value={r.summary} onChange={set('summary')} rows={3} className={field} /></label>
            <label className="block text-sm font-medium">Education (one per line)<textarea value={r.education} onChange={set('education')} rows={3} className={field} /></label>
            <label className="block text-sm font-medium">Skills (comma separated)<textarea value={r.skills} onChange={set('skills')} rows={2} className={field} /></label>
            <label className="block text-sm font-medium">Projects (one per line)<textarea value={r.projects} onChange={set('projects')} rows={3} className={field} /></label>
            <label className="block text-sm font-medium">Experience (one per line)<textarea value={r.experience} onChange={set('experience')} rows={3} className={field} /></label>
            <label className="block text-sm font-medium">Certifications (one per line)<textarea value={r.certifications} onChange={set('certifications')} rows={2} className={field} /></label>
            <label className="block text-sm font-medium">Achievements (one per line)<textarea value={r.achievements} onChange={set('achievements')} rows={2} className={field} /></label>
          </div>

          <div className="rounded-[24px] border border-[#D1D5DB] bg-white p-8 text-[#111827] dark:border-[#333333] dark:bg-[#111111] dark:text-[#FFFFFF] print:border-0 print:bg-white print:p-0 print:text-[#111827] print:shadow-none" id="resume-preview">
            <h2 className="text-2xl font-bold">{r.name || 'Your Name'}</h2>
            <p className="mt-1 text-sm text-[#4B5563]">{[r.email,r.phone,r.location].filter(Boolean).join(' · ')}</p>
            {r.links && <p className="mt-1 text-sm text-[#4B5563]">{r.links}</p>}
            {r.summary && <section className="mt-5"><h3 className="border-b pb-1 text-sm font-semibold uppercase tracking-wide">Summary</h3><p className="mt-2 text-sm leading-relaxed">{r.summary}</p></section>}
            {r.skills && <section className="mt-5"><h3 className="border-b pb-1 text-sm font-semibold uppercase tracking-wide">Skills</h3><p className="mt-2 text-sm">{r.skills}</p></section>}
            {r.education && <section className="mt-5"><h3 className="border-b pb-1 text-sm font-semibold uppercase tracking-wide">Education</h3><ul className="mt-2 list-disc pl-5 text-sm">{r.education.split('\n').filter(Boolean).map((l,i)=><li key={i}>{l}</li>)}</ul></section>}
            {r.projects && <section className="mt-5"><h3 className="border-b pb-1 text-sm font-semibold uppercase tracking-wide">Projects</h3><ul className="mt-2 list-disc pl-5 text-sm">{r.projects.split('\n').filter(Boolean).map((l,i)=><li key={i}>{l}</li>)}</ul></section>}
            {r.experience && <section className="mt-5"><h3 className="border-b pb-1 text-sm font-semibold uppercase tracking-wide">Experience</h3><ul className="mt-2 list-disc pl-5 text-sm">{r.experience.split('\n').filter(Boolean).map((l,i)=><li key={i}>{l}</li>)}</ul></section>}
            {r.certifications && <section className="mt-5"><h3 className="border-b pb-1 text-sm font-semibold uppercase tracking-wide">Certifications</h3><ul className="mt-2 list-disc pl-5 text-sm">{r.certifications.split('\n').filter(Boolean).map((l,i)=><li key={i}>{l}</li>)}</ul></section>}
            {r.achievements && <section className="mt-5"><h3 className="border-b pb-1 text-sm font-semibold uppercase tracking-wide">Achievements</h3><ul className="mt-2 list-disc pl-5 text-sm">{r.achievements.split('\n').filter(Boolean).map((l,i)=><li key={i}>{l}</li>)}</ul></section>}
          </div>
        </div>
      )}
    </div>
  );
}

export function ResumeBuilder() { return <Phase2Shell active="none"><Content /></Phase2Shell>; }
