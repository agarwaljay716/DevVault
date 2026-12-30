'use client';

import { useMemo, useState } from 'react';
import { Phase2Shell } from '@/components/layout/Phase2Shell';
import { INTERVIEW_QUESTIONS } from '@/lib/interview';
import { Brain, CheckCircle2, XCircle } from 'lucide-react';

function Content() {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const q = INTERVIEW_QUESTIONS[index];
  const done = answered >= INTERVIEW_QUESTIONS.length;
  const progress = useMemo(() => Math.round((answered / INTERVIEW_QUESTIONS.length) * 100), [answered]);

  const submit = () => {
    if (!selected || !q) return;
    if (selected === q.answer) setScore((s) => s + 1);
    setAnswered((a) => a + 1);
  };
  const next = () => {
    setSelected(null);
    setIndex((i) => Math.min(i + 1, INTERVIEW_QUESTIONS.length - 1));
  };
  const reset = () => {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setAnswered(0);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-card">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
          <Brain className="h-3.5 w-3.5" /> Career · Interview Prep
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text)]">Interview Prep</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Practice with original DEVVAULT engineering questions.
        </p>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-card">
        <div className="flex items-center justify-between gap-3 text-xs font-semibold tabular-nums text-[var(--text-muted)]">
          <span>Progress {progress}%</span>
          <span>
            Score {score}/{answered}
          </span>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${progress}%` }} />
        </div>

        {done ? (
          <div className="py-10 text-center">
            <h2 className="font-display text-2xl font-bold text-[var(--text)]">Session complete</h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              You scored {score} out of {INTERVIEW_QUESTIONS.length}.
            </p>
            <button
              type="button"
              onClick={reset}
              className="tactile-btn mt-5 rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-fg)]"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="mt-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              {q.category} · {q.difficulty}
            </p>
            <h2 className="mt-2 font-display text-lg font-bold text-[var(--text)]">{q.question}</h2>
            <div className="mt-4 space-y-2">
              {q.options.map((opt) => {
                const isPicked = selected === opt;
                const show = selected !== null && answered > index;
                const correct = opt === q.answer;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => answered === index && setSelected(opt)}
                    className={`w-full rounded-xl border px-4 py-3 text-left text-sm transition ${
                      isPicked
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border)] bg-[var(--bg-secondary)] hover:border-[var(--border-strong)]'
                    } ${show && correct ? 'border-emerald-400 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-950/30' : ''}`}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="font-medium text-[var(--text)]">{opt}</span>
                      {show && correct && <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
                      {show && isPicked && !correct && <XCircle className="h-4 w-4 text-rose-500" />}
                    </span>
                  </button>
                );
              })}
            </div>
            {answered === index ? (
              <button
                type="button"
                onClick={submit}
                disabled={!selected}
                className="tactile-btn mt-5 rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-fg)] disabled:opacity-50"
              >
                Check answer
              </button>
            ) : (
              <div className="mt-5">
                <p className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-3 text-sm text-[var(--text-secondary)]">
                  {q.explanation}
                </p>
                <button
                  type="button"
                  onClick={next}
                  className="tactile-btn mt-4 rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-fg)]"
                >
                  Next question
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function InterviewPrep() {
  return (
    <Phase2Shell active="career-interview">
      <Content />
    </Phase2Shell>
  );
}
