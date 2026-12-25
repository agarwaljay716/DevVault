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
  const next = () => { setSelected(null); setIndex((i) => Math.min(i + 1, INTERVIEW_QUESTIONS.length - 1)); };
  const reset = () => { setIndex(0); setSelected(null); setScore(0); setAnswered(0); };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-semibold text-[#4B5563] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#9CA3AF]"><Brain className="h-3.5 w-3.5" /> Career</p>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">Interview Prep</h1>
        <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">Practice with original DEVVAULT questions. No leaked company questions.</p>
      </div>

      <div className="rounded-[24px] border border-[#D1D5DB] bg-white p-6 dark:border-[#343B45] dark:bg-[#171A1F]">
        <div className="flex items-center justify-between gap-3 text-sm text-[#4B5563] dark:text-[#9CA3AF]"><span>Progress {progress}%</span><span>Score {score}/{answered}</span></div>
        <div className="mt-3 h-2 rounded-full bg-[#E5E7EB] dark:bg-[#2A2F36]"><div className="h-2 rounded-full bg-[#0F1115] dark:bg-[#F3F4F6]" style={{ width: `${progress}%` }} /></div>

        {done ? (
          <div className="py-10 text-center"><h2 className="text-2xl font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Session complete</h2><p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">You scored {score} out of {INTERVIEW_QUESTIONS.length}.</p><button onClick={reset} className="mt-5 rounded-full bg-[#0F1115] px-5 py-2.5 text-sm font-semibold text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]">Try again</button></div>
        ) : (
          <div className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#4B5563] dark:text-[#9CA3AF]">{q.category} · {q.difficulty}</p>
            <h2 className="mt-2 text-lg font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{q.question}</h2>
            <div className="mt-4 space-y-2">
              {q.options.map((opt) => {
                const isPicked = selected === opt;
                const show = selected !== null && answered > index;
                const correct = opt === q.answer;
                return (
                  <button key={opt} type="button" onClick={() => answered === index && setSelected(opt)} className={`w-full rounded-xl border px-4 py-3 text-left text-sm transition ${isPicked ? 'border-[#0F1115] dark:border-[#F3F4F6]' : 'border-[#D1D5DB] dark:border-[#343B45]'} ${show && correct ? 'bg-emerald-50 dark:bg-emerald-950/20' : ''}`}>
                    <span className="flex items-center justify-between gap-3"><span className="text-[#0F1115] dark:text-[#F3F4F6]">{opt}</span>{show && correct && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}{show && isPicked && !correct && <XCircle className="h-4 w-4 text-red-500" />}</span>
                  </button>
                );
              })}
            </div>
            {answered === index ? (
              <button onClick={submit} disabled={!selected} className="mt-5 rounded-full bg-[#0F1115] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 dark:bg-[#F3F4F6] dark:text-[#0F1115]">Check answer</button>
            ) : (
              <div className="mt-5">
                <p className="rounded-xl bg-[#F3F4F6] px-4 py-3 text-sm text-[#4B5563] dark:bg-[#20252D] dark:text-[#9CA3AF]">{q.explanation}</p>
                <button onClick={next} className="mt-4 rounded-full bg-[#0F1115] px-5 py-2.5 text-sm font-semibold text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]">Next</button>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

export function InterviewPrep() { return <Phase2Shell active="none"><Content /></Phase2Shell>; }
