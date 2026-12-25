'use client';

import { useEffect, useState } from 'react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { supabase } from '@/lib/supabase';
import { ArrowRight, Loader2, Target } from 'lucide-react';

type Result = {
  targetRole: string;
  matchedSkills: string[];
  missingSkills: string[];
  recommendedNextSkills: string[];
  roadmap: string[];
  recommendedResources: Array<{ id: string; title: string; url?: string; category?: string; level?: string }>;
  disclaimer: string;
  roles?: string[];
};

const DEFAULT_ROLES = ['Frontend Developer', 'Backend Developer', 'Full-Stack Developer', 'Data Analyst', 'DevOps Engineer', 'Mobile Developer'];

function Pill({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'good' | 'warn' }) {
  const cls = tone === 'good'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300'
    : tone === 'warn'
      ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300'
      : 'border-[#D1D5DB] bg-[#F9FAFB] text-[#2A2F36] dark:border-[#343B45] dark:bg-[#20252D] dark:text-[#D1D5DB]';
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${cls}`}>{children}</span>;
}

function Content() {
  const { session, sessionLoading, openAuth } = usePhase2();
  const [roles, setRoles] = useState<string[]>(DEFAULT_ROLES);
  const [targetRole, setTargetRole] = useState(DEFAULT_ROLES[2]);
  const [level, setLevel] = useState('Beginner');
  const [skills, setSkills] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => { fetch('/api/career/skill-gap').then(r => r.json()).then(d => { if (Array.isArray(d.roles)) setRoles(d.roles); }).catch(() => undefined); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) { openAuth('signin'); return; }
    setLoading(true); setError(null);
    try {
      const { data: { session: fresh } } = await supabase!.auth.getSession();
      const token = fresh?.access_token;
      if (!token) throw new Error('Your session expired. Please sign in again.');
      const res = await fetch('/api/career/skill-gap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ targetRole, level, currentSkills: skills.split(',').map(s => s.trim()).filter(Boolean) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not analyze skills.');
      setResult(json);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not analyze skills.'); }
    finally { setLoading(false); }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-semibold text-[#4B5563] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#9CA3AF]"><Target className="h-3.5 w-3.5" /> Career</p>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#0F1115] dark:text-[#F3F4F6] sm:text-4xl">Skill Gap Analyzer</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">Compare your current skills to a target role. Get missing skills, next steps, and real DEVVAULT resources. Guidance only — requirements vary by company.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[420px_minmax(0,1fr)]">
        <form onSubmit={submit} className="rounded-[24px] border border-[#D1D5DB] bg-white p-5 dark:border-[#343B45] dark:bg-[#171A1F]">
          <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Target role
            <select value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]">
              {roles.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <label className="mt-4 block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Current level
            <select value={level} onChange={(e) => setLevel(e.target.value)} className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]">
              <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
            </select>
          </label>
          <label className="mt-4 block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Your current skills (comma separated)
            <textarea value={skills} onChange={(e) => setSkills(e.target.value)} rows={4} placeholder="HTML, CSS, JavaScript, Git" className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
          </label>
          {error && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
          <button type="submit" disabled={loading || sessionLoading} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0F1115] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2A2F36] disabled:opacity-60 dark:bg-[#F3F4F6] dark:text-[#0F1115]">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Analyzing...</> : <>{session ? 'Analyze my gap' : 'Sign in to analyze'} <ArrowRight className="h-4 w-4" /></>}
          </button>
        </form>

        <div className="rounded-[24px] border border-[#D1D5DB] bg-white p-5 dark:border-[#343B45] dark:bg-[#171A1F]">
          {!result && !loading && <div className="flex min-h-[260px] items-center justify-center text-center text-sm text-[#4B5563] dark:text-[#9CA3AF]">Your skill gap report will appear here.</div>}
          {loading && <div className="flex min-h-[260px] items-center justify-center gap-3 text-sm text-[#4B5563] dark:text-[#9CA3AF]"><Loader2 className="h-5 w-5 animate-spin" /> Analyzing...</div>}
          {result && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{result.targetRole}</h2>
                <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{result.matchedSkills.length} matched · {result.missingSkills.length} to build</p>
              </div>
              <div><h3 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Skills you have</h3><div className="mt-2 flex flex-wrap gap-2">{result.matchedSkills.length ? result.matchedSkills.map(s => <Pill key={s} tone="good">{s}</Pill>) : <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">No matches yet — great place to start.</p>}</div></div>
              <div><h3 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Missing / next skills</h3><div className="mt-2 flex flex-wrap gap-2">{result.missingSkills.map(s => <Pill key={s} tone="warn">{s}</Pill>)}</div></div>
              <div><h3 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Recommended next steps</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{result.roadmap.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
              {result.recommendedResources?.length > 0 && (
                <div><h3 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Recommended DEVVAULT resources</h3>
                  <div className="mt-2 space-y-2">{result.recommendedResources.map((r) => (
                    <a key={r.id} href={r.url || '#'} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm hover:bg-[#F9FAFB] dark:border-[#343B45] dark:hover:bg-[#20252D]">
                      <span className="font-medium text-[#0F1115] dark:text-[#F3F4F6]">{r.title}</span>
                      <span className="ml-2 text-xs text-[#4B5563] dark:text-[#9CA3AF]">{r.category} · {r.level}</span>
                    </a>
                  ))}</div>
                </div>
              )}
              <p className="rounded-xl bg-[#F3F4F6] px-4 py-3 text-xs leading-relaxed text-[#4B5563] dark:bg-[#20252D] dark:text-[#9CA3AF]">{result.disclaimer}</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export function SkillGapAnalyzer() {
  return <Phase2Shell active="none"><Content /></Phase2Shell>;
}
