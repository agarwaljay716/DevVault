'use client';

import { useEffect, useState } from 'react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { requireSupabase, phase2ErrorMessage } from '@/lib/phase2-data';
import { DSA_TOPICS, DSA_STATUS_LABEL, type DsaStatus } from '@/lib/dsa';
import { CheckCircle2, ExternalLink, Loader2 } from 'lucide-react';

type ProgressMap = Record<string, DsaStatus>;
const KEY = 'devvault_dsa_progress_v1';
const loadLocal = (): ProgressMap => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const saveLocal = (v: ProgressMap) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };

function Content() {
  const { session } = usePhase2();
  const [progress, setProgress] = useState<ProgressMap>({});
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const local = loadLocal();
      if (!session) { setProgress(local); setLoading(false); return; }
      try {
        const client = requireSupabase();
        const { data, error } = await client.from('dsa_problem_progress').select('topic_id,status').eq('user_id', session.user.id);
        if (error) throw error;
        const remote: ProgressMap = {};
        for (const row of (data ?? []) as any[]) remote[row.topic_id] = row.status;
        setProgress({ ...local, ...remote });
      } catch { setProgress(local); setMsg('Showing local progress (DB sync unavailable).'); }
      finally { setLoading(false); }
    })();
  }, [session]);

  const setStatus = async (topicId: string, status: DsaStatus) => {
    const next = { ...progress, [topicId]: status };
    setProgress(next); saveLocal(next);
    if (!session) return;
    try {
      const client = requireSupabase();
      const { error } = await client.from('dsa_problem_progress').upsert({ user_id: session.user.id, topic_id: topicId, status, updated_at: new Date().toISOString() }, { onConflict: 'user_id,topic_id' });
      if (error) throw error;
      setMsg(null);
    } catch (e) { setMsg(`Saved locally. DB sync failed: ${phase2ErrorMessage(e)}`); }
  };

  const solved = DSA_TOPICS.filter(t => progress[t.id] === 'SOLVED').length;
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-semibold text-[#4B5563] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#9CA3AF]"><CheckCircle2 className="h-3.5 w-3.5" /> Career</p>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">DSA Tracker</h1>
          <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">Track core DSA topics. Practice links go to external platforms; progress is yours.</p>
        </div>
        <div className="rounded-2xl border border-[#D1D5DB] bg-white px-4 py-3 dark:border-[#343B45] dark:bg-[#171A1F]"><p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">Solved</p><p className="text-2xl font-bold text-[#0F1115] dark:text-[#F3F4F6]">{solved}/{DSA_TOPICS.length}</p></div>
      </div>
      {msg && <p className="mb-4 rounded-xl bg-[#F3F4F6] px-4 py-3 text-xs text-[#4B5563] dark:bg-[#20252D] dark:text-[#9CA3AF]">{msg}</p>}
      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
        <div className="space-y-3">{DSA_TOPICS.map((t) => (
          <div key={t.id} className="flex flex-col gap-3 rounded-xl border border-[#D1D5DB] bg-white p-4 dark:border-[#343B45] dark:bg-[#171A1F] sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2"><p className="font-medium text-[#0F1115] dark:text-[#F3F4F6]">{t.title}</p><span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[11px] text-[#4B5563] dark:bg-[#20252D] dark:text-[#9CA3AF]">{t.category}</span><span className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">{t.difficulty}</span></div>
              <a href={t.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-[#4B5563] underline-offset-4 hover:underline dark:text-[#9CA3AF]">Practice <ExternalLink className="h-3 w-3" /></a>
            </div>
            <select value={progress[t.id] ?? 'NOT_STARTED'} onChange={(e) => void setStatus(t.id, e.target.value as DsaStatus)} className="rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]">
              {(Object.keys(DSA_STATUS_LABEL) as DsaStatus[]).map((s) => <option key={s} value={s}>{DSA_STATUS_LABEL[s]}</option>)}
            </select>
          </div>
        ))}</div>
      )}
    </main>
  );
}

export function DsaTracker() { return <Phase2Shell active="none"><Content /></Phase2Shell>; }
