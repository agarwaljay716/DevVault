'use client';

import { useEffect, useMemo, useState } from 'react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { requireSupabase, phase2ErrorMessage } from '@/lib/phase2-data';
import { DSA_TOPICS, DSA_STATUS_LABEL, type DsaStatus } from '@/lib/dsa';
import { CheckCircle2, ExternalLink } from 'lucide-react';

type ProgressMap = Record<string, DsaStatus>;
const KEY = 'devvault_dsa_progress_v1';
const loadLocal = (): ProgressMap => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
};
const saveLocal = (v: ProgressMap) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {}
};

function Content() {
  const { session } = usePhase2();
  const [progress, setProgress] = useState<ProgressMap>({});
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const local = loadLocal();
      if (!session) {
        setProgress(local);
        setLoading(false);
        return;
      }
      try {
        const client = requireSupabase();
        const { data, error } = await client
          .from('dsa_problem_progress')
          .select('topic_id,status')
          .eq('user_id', session.user.id);
        if (error) throw error;
        const remote: ProgressMap = {};
        for (const row of (data ?? []) as any[]) remote[row.topic_id] = row.status;
        setProgress({ ...local, ...remote });
      } catch {
        setProgress(local);
        setMsg('Showing local progress (DB sync unavailable).');
      } finally {
        setLoading(false);
      }
    })();
  }, [session]);

  const setStatus = async (topicId: string, status: DsaStatus) => {
    const next = { ...progress, [topicId]: status };
    setProgress(next);
    saveLocal(next);
    if (!session) return;
    try {
      const client = requireSupabase();
      const { error } = await client
        .from('dsa_problem_progress')
        .upsert(
          { user_id: session.user.id, topic_id: topicId, status, updated_at: new Date().toISOString() },
          { onConflict: 'user_id,topic_id' }
        );
      if (error) throw error;
      setMsg(null);
    } catch (e) {
      setMsg(`Saved locally. DB sync failed: ${phase2ErrorMessage(e)}`);
    }
  };

  const categories = useMemo(() => ['All', ...Array.from(new Set(DSA_TOPICS.map((t) => t.category)))], []);
  const filteredTopics = useMemo(
    () => (categoryFilter === 'All' ? DSA_TOPICS : DSA_TOPICS.filter((t) => t.category === categoryFilter)),
    [categoryFilter]
  );
  const solved = DSA_TOPICS.filter((t) => progress[t.id] === 'SOLVED').length;
  const pct = Math.round((solved / DSA_TOPICS.length) * 100);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-card">
        <div>
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            <CheckCircle2 className="h-3.5 w-3.5" /> Career · DSA
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text)]">DSA Tracker</h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Track core data structures and algorithm topics. Practice links open external platforms.
          </p>
        </div>
        <div className="min-w-[160px] rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Solved</span>
            <span className="font-mono font-semibold text-[var(--accent)]">{pct}%</span>
          </div>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--text)]">
            {solved}/{DSA_TOPICS.length}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
            <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <div className="mask-scroll-x flex gap-1.5 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              categoryFilter === cat
                ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {msg && (
        <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          {msg}
        </p>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-20 rounded-xl" />)}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTopics.map((t) => (
            <div
              key={t.id}
              className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-card transition hover:border-[var(--border-strong)] sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-[var(--text)]">{t.title}</p>
                  <span className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                    {t.category}
                  </span>
                  <span className="text-[11px] font-medium text-[var(--text-muted)]">{t.difficulty}</span>
                </div>
                <a
                  href={t.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  Practice <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <select
                aria-label={`Status for ${t.title}`}
                value={progress[t.id] ?? 'NOT_STARTED'}
                onChange={(e) => void setStatus(t.id, e.target.value as DsaStatus)}
                className="input-shell w-full text-xs font-semibold sm:w-44"
              >
                {(Object.keys(DSA_STATUS_LABEL) as DsaStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {DSA_STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function DsaTracker() {
  return (
    <Phase2Shell active="career-dsa">
      <Content />
    </Phase2Shell>
  );
}
