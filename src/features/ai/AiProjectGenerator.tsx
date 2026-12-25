'use client';

import { useState } from 'react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { supabase } from '@/lib/supabase';
import { ArrowRight, Loader2, WandSparkles } from 'lucide-react';

type ProjectPlan = {
  disclaimer?: string;
  project?: {
    title?: string;
    problemStatement?: string;
    overview?: string;
    objectives?: string[];
    requiredSkills?: string[];
    techStack?: string[];
    hardwareRequirements?: string[];
    coreFeatures?: string[];
    advancedFeatures?: string[];
    milestones?: Array<{ name: string; outcome: string }>;
    estimatedComplexity?: string;
    prerequisites?: string[];
  };
  recommendedResources?: Array<{ id: string; title: string; url?: string; category?: string; level?: string }>;
};

function List({ title, items }: { title: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <div>
      <h3 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
        {items.map((item, i) => <li key={i}>{item}</li>)}
      </ul>
    </div>
  );
}

function Content() {
  const { session, sessionLoading, openAuth } = usePhase2();
  const [domain, setDomain] = useState('');
  const [difficulty, setDifficulty] = useState('Beginner');
  const [technologies, setTechnologies] = useState('');
  const [objective, setObjective] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<ProjectPlan | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) { openAuth('signin'); return; }
    setLoading(true); setError(null); setPlan(null);
    try {
      const { data: { session: fresh } } = await supabase!.auth.getSession();
      const token = fresh?.access_token;
      if (!token) throw new Error('Your session expired. Please sign in again.');
      const res = await fetch('/api/ai/project-generator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          domain, difficulty, objective,
          technologies: technologies.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'AI request failed.');
      setPlan(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate project idea.');
    } finally { setLoading(false); }
  };

  const p = plan?.project;
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-semibold text-[#4B5563] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#9CA3AF]"><WandSparkles className="h-3.5 w-3.5" /> AI Project Generator</p>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#0F1115] dark:text-[#F3F4F6] sm:text-4xl">Generate a realistic project plan</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">Get a structured project blueprint based on your domain and constraints. Outputs are guidance only — validate scope and feasibility before building.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[420px_minmax(0,1fr)]">
        <form onSubmit={submit} className="rounded-[24px] border border-[#D1D5DB] bg-white p-5 dark:border-[#343B45] dark:bg-[#171A1F]">
          <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Domain / problem area
            <input value={domain} onChange={(e) => setDomain(e.target.value)} required minLength={2} maxLength={80} placeholder="e.g. Healthcare, Fintech, Campus tools" className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm outline-none focus:border-[#4B5563] dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
          </label>
          <label className="mt-4 block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Difficulty
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]">
              <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
            </select>
          </label>
          <label className="mt-4 block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Preferred technologies (optional)
            <input value={technologies} onChange={(e) => setTechnologies(e.target.value)} placeholder="React, Node.js, PostgreSQL" className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
          </label>
          <label className="mt-4 block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Objective (optional)
            <textarea value={objective} onChange={(e) => setObjective(e.target.value)} maxLength={200} rows={3} placeholder="What should this project help you learn or solve?" className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
          </label>
          {error && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
          <button type="submit" disabled={loading || sessionLoading} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0F1115] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2A2F36] disabled:opacity-60 dark:bg-[#F3F4F6] dark:text-[#0F1115]">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating...</> : <>{session ? 'Generate project' : 'Sign in to generate'} <ArrowRight className="h-4 w-4" /></>}
          </button>
        </form>

        <div className="rounded-[24px] border border-[#D1D5DB] bg-white p-5 dark:border-[#343B45] dark:bg-[#171A1F]">
          {!plan && !loading && <div className="flex min-h-[260px] items-center justify-center text-center text-sm text-[#4B5563] dark:text-[#9CA3AF]">Your project blueprint will appear here.</div>}
          {loading && <div className="flex min-h-[260px] items-center justify-center gap-3 text-sm text-[#4B5563] dark:text-[#9CA3AF]"><Loader2 className="h-5 w-5 animate-spin" /> Designing your project...</div>}
          {p && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{p.title || 'Project idea'}</h2>
                {p.estimatedComplexity && <p className="mt-1 text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF]">Estimated complexity: {p.estimatedComplexity}</p>}
                {p.overview && <p className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">{p.overview}</p>}
              </div>
              {p.problemStatement && <div><h3 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Problem statement</h3><p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{p.problemStatement}</p></div>}
              <List title="Objectives" items={p.objectives} />
              <List title="Required skills" items={p.requiredSkills} />
              <List title="Tech stack" items={p.techStack} />
              <List title="Core features" items={p.coreFeatures} />
              <List title="Advanced features" items={p.advancedFeatures} />
              <List title="Hardware / requirements" items={p.hardwareRequirements} />
              <List title="Prerequisites" items={p.prerequisites} />
              {Array.isArray(p.milestones) && p.milestones.length > 0 && (
                <div><h3 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Milestones</h3>
                  <div className="mt-2 space-y-2">{p.milestones.map((m, i) => <div key={i} className="rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm dark:border-[#343B45]"><span className="font-medium text-[#0F1115] dark:text-[#F3F4F6]">{m.name}</span><p className="text-[#4B5563] dark:text-[#9CA3AF]">{m.outcome}</p></div>)}</div>
                </div>
              )}
              {Array.isArray(plan?.recommendedResources) && plan.recommendedResources.length > 0 && (
                <div><h3 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Recommended DEVVAULT resources</h3>
                  <div className="mt-2 space-y-2">{plan.recommendedResources.map((r) => (
                    <a key={r.id} href={r.url || '#'} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm hover:bg-[#F9FAFB] dark:border-[#343B45] dark:hover:bg-[#20252D]">
                      <span className="font-medium text-[#0F1115] dark:text-[#F3F4F6]">{r.title}</span>
                      <span className="ml-2 text-xs text-[#4B5563] dark:text-[#9CA3AF]">{r.category} · {r.level}</span>
                    </a>
                  ))}</div>
                </div>
              )}
              {plan?.disclaimer && <p className="rounded-xl bg-[#F3F4F6] px-4 py-3 text-xs leading-relaxed text-[#4B5563] dark:bg-[#20252D] dark:text-[#9CA3AF]">{plan.disclaimer}</p>}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export function AiProjectGenerator() {
  return <Phase2Shell active="ai-projects"><Content /></Phase2Shell>;
}
