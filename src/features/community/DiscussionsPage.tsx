'use client';

import { useEffect, useState } from 'react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { requireSupabase, phase2ErrorMessage } from '@/lib/phase2-data';
import { MessageSquarePlus } from 'lucide-react';

type Thread = { id: string; title: string; body: string; category: string; created_at: string; author_id: string };

function Content() {
  const { session, sessionLoading, openAuth, notify } = usePhase2();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const client = requireSupabase();
      const { data, error } = await client
        .from('discussion_threads')
        .select('id,title,body,category,created_at,author_id')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw new Error(phase2ErrorMessage(error));
      setThreads((data ?? []) as Thread[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load discussions.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      openAuth('signin');
      return;
    }
    setSaving(true);
    try {
      const client = requireSupabase();
      const { error } = await client
        .from('discussion_threads')
        .insert({ author_id: session.user.id, title: title.trim(), body: body.trim(), category: 'General' });
      if (error) throw new Error(phase2ErrorMessage(error));
      setTitle('');
      setBody('');
      notify('Discussion posted', undefined, 'success');
      await load();
    } catch (e) {
      notify('Could not post', e instanceof Error ? e.message : 'Try again.', 'warning');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-card">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
          <MessageSquarePlus className="h-3.5 w-3.5" /> Community
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[var(--text)]">Discussions</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Ask questions, share engineering notes, and learn together.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <form
          onSubmit={submit}
          className="h-fit rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-card"
        >
          <h2 className="text-sm font-bold text-[var(--text)]">Start a discussion</h2>
          <label className="mt-3 block text-xs font-semibold text-[var(--text-secondary)]">
            Title
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              minLength={5}
              maxLength={160}
              placeholder="Discussion title"
              className="input-shell mt-1.5"
            />
          </label>
          <label className="mt-3 block text-xs font-semibold text-[var(--text-secondary)]">
            Details
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
              minLength={10}
              maxLength={5000}
              rows={5}
              placeholder="What's on your mind?"
              className="input-shell mt-1.5"
            />
          </label>
          <button
            type="submit"
            disabled={saving || sessionLoading}
            className="tactile-btn mt-4 w-full rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-fg)] disabled:opacity-60"
          >
            {saving ? 'Posting...' : session ? 'Post discussion' : 'Sign in to post'}
          </button>
        </form>

        <div className="space-y-3">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-32 rounded-2xl" />)
          ) : error ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
              {error}
            </p>
          ) : threads.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-muted)]">
              No discussions yet. Start the first thread.
            </div>
          ) : (
            threads.map((t) => (
              <article
                key={t.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-card"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                    {t.category}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {new Date(t.created_at).toLocaleString()}
                  </span>
                </div>
                <h2 className="mt-3 font-display text-base font-bold text-[var(--text)]">{t.title}</h2>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-secondary)]">
                  {t.body}
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function DiscussionsPage() {
  return (
    <Phase2Shell active="community">
      <Content />
    </Phase2Shell>
  );
}
