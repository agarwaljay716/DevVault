'use client';

import { useState } from 'react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { supabase } from '@/lib/supabase';
import { ArrowRight, Loader2, Sparkles } from 'lucide-react';

type Plan = { summary?: string; disclaimer?: string; weeklyPlan?: Array<{ week: number; focus: string; tasks: string[]; hours: number }>; recommendedResources?: Array<{ id: string; title: string; url?: string; category?: string; level?: string }>; roadmapSuggestion?: string; tips?: string[] };

function Content() {
  const { session, sessionLoading, openAuth } = usePhase2();
  const [goal, setGoal] = useState('');
  const [level, setLevel] = useState('Beginner');
  const [hoursPerWeek, setHoursPerWeek] = useState(5);
  const [interests, setInterests] = useState('Web Development, DSA');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) { openAuth('signin'); return; }
    setLoading(true); setError(null); setPlan(null);
    try {
      const { data: { session: fresh } } = await supabase!.auth.getSession();
      const token = fresh?.access_token;
      if (!token) throw new Error('Your session expired. Please sign in again.');
      const res = await fetch('/api/ai/learning-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ goal, level, hoursPerWeek, interests: interests.split(',').map(s => s.trim()).filter(Boolean) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'AI request failed.');
      setPlan(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate plan.');
    } finally { setLoading(false); }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-semibold text-[#4B5563] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#9CA3AF]"><Sparkles className="h-3.5 w-3.5" /> AI Learning Assistant</p>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#0F1115] dark:text-[#F3F4F6] sm:text-4xl">Get a practical learning plan</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">Tell DEVVAULT your goal and time. The assistant suggests a plan using real DEVVAULT resources when possible. AI guidance may be imperfect — verify important decisions.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[420px_minmax(0,1fr)]">
        <form onSubmit={submit} className="rounded-[24px] border border-[#D1D5DB] bg-white p-5 dark:border-[#343B45] dark:bg-[#171A1F]">
          <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Learning goal
            <input value={goal} onChange={(e) => setGoal(e.target.value)} required minLength={3} maxLength={200} placeholder="e.g. Become a backend developer with Node.js" className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm outline-none focus:border-[#4B5563] dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
          </label>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Level
              <select value={level} onChange={(e) => setLevel(e.target.value)} className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]">
                <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
              </select>
            </label>
            <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Hours/week
              <input type="number" min={1} max={60} value={hoursPerWeek} onChange={(e) => setHoursPerWeek(Number(e.target.value))} className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
            </label>
          </div>
          <label className="mt-4 block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Interests (comma separated)
            <input value={interests} onChange={(e) => setInterests(e.target.value)} placeholder="DSA, React, SQL" className="mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
          </label>
          {error && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
          <button type="submit" disabled={loading || sessionLoading} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0F1115] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2A2F36] disabled:opacity-60 dark:bg-[#F3F4F6] dark:text-[#0F1115]">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating...</> : <>{session ? 'Generate plan' : 'Sign in to generate'} <ArrowRight className="h-4 w-4" /></>}
          </button>
        </form>

        <div className="rounded-[24px] border border-[#D1D5DB] bg-white p-5 dark:border-[#343B45] dark:bg-[#171A1F]">
          {!plan && !loading && <div className="flex min-h-[260px] items-center justify-center text-center text-sm text-[#4B5563] dark:text-[#9CA3AF]">Your personalized plan will appear here.</div>}
          {loading && <div className="flex min-h-[260px] items-center justify-center gap-3 text-sm text-[#4B5563] dark:text-[#9CA3AF]"><Loader2 className="h-5 w-5 animate-spin" /> Building your plan...</div>}
          {plan && (
            <div className="space-y-5">
              {plan.summary && <div><h2 className="text-lg font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Summary</h2><p className="mt-2 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">{plan.summary}</p></div>}
              {Array.isArray(plan.weeklyPlan) && plan.weeklyPlan.length > 0 && (
                <div><h2 className="text-lg font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Weekly plan</h2>
                  <div className="mt-3 space-y-3">{plan.weeklyPlan.map((w, i) => (
                    <div key={i} className="rounded-xl border border-[#E5E7EB] p-4 dark:border-[#343B45]">
                      <p className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Week {w.week}: {w.focus} <span className="font-normal text-[#4B5563] dark:text-[#9CA3AF]">({w.hours}h)</span></p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{(w.tasks||[]).map((t, j) => <li key={j}>{t}</li>)}</ul>
                    </div>
                  ))}</div>
                </div>
              )}
              {Array.isArray(plan.recommendedResources) && plan.recommendedResources.length > 0 && (
                <div><h2 className="text-lg font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Recommended DEVVAULT resources</h2>
                  <div className="mt-3 space-y-2">{plan.recommendedResources.map((r) => (
                    <a key={r.id} href={r.url || '#'} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm hover:bg-[#F9FAFB] dark:border-[#343B45] dark:hover:bg-[#20252D]">
                      <span className="font-medium text-[#0F1115] dark:text-[#F3F4F6]">{r.title}</span>
                      <span className="ml-2 text-xs text-[#4B5563] dark:text-[#9CA3AF]">{r.category} · {r.level}</span>
                    </a>
                  ))}</div>
                </div>
              )}
              {plan.roadmapSuggestion && <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]"><span className="font-medium text-[#0F1115] dark:text-[#F3F4F6]">Roadmap suggestion:</span> {plan.roadmapSuggestion}</p>}
              {Array.isArray(plan.tips) && plan.tips.length > 0 && <div><h2 className="text-lg font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Tips</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{plan.tips.map((t, i) => <li key={i}>{t}</li>)}</ul></div>}
              {plan.disclaimer && <p className="rounded-xl bg-[#F3F4F6] px-4 py-3 text-xs leading-relaxed text-[#4B5563] dark:bg-[#20252D] dark:text-[#9CA3AF]">{plan.disclaimer}</p>}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export function AiLearningAssistant() {
  return <Phase2Shell active="ai-learn"><Content /></Phase2Shell>;
}
