'use client';

import { useEffect, useState } from 'react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { requireSupabase, phase2ErrorMessage } from '@/lib/phase2-data';
import { Loader2, MessageSquarePlus } from 'lucide-react';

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
      const { data, error } = await client.from('discussion_threads').select('id,title,body,category,created_at,author_id').order('created_at', { ascending: false }).limit(50);
      if (error) throw new Error(phase2ErrorMessage(error));
      setThreads((data ?? []) as Thread[]);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load discussions.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) { openAuth('signin'); return; }
    setSaving(true);
    try {
      const client = requireSupabase();
      const { error } = await client.from('discussion_threads').insert({ author_id: session.user.id, title: title.trim(), body: body.trim(), category: 'General' });
      if (error) throw new Error(phase2ErrorMessage(error));
      setTitle(''); setBody(''); notify('Discussion posted', undefined, 'success'); await load();
    } catch (e) { notify('Could not post', e instanceof Error ? e.message : 'Try again.', 'warning'); }
    finally { setSaving(false); }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8"><p className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-semibold text-[#4B5563] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#9CA3AF]"><MessageSquarePlus className="h-3.5 w-3.5" /> Community</p><h1 className="mt-4 font-display text-3xl font-bold text-[#0F1115] dark:text-[#F3F4F6]">Discussions</h1><p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">Ask questions, share ideas, and learn together.</p></div>
      <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <form onSubmit={submit} className="rounded-[24px] border border-[#D1D5DB] bg-white p-5 dark:border-[#343B45] dark:bg-[#171A1F]">
          <h2 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Start a discussion</h2>
          <input value={title} onChange={e=>setTitle(e.target.value)} required minLength={5} maxLength={160} placeholder="Title" className="mt-3 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
          <textarea value={body} onChange={e=>setBody(e.target.value)} required minLength={10} maxLength={5000} rows={5} placeholder="What's on your mind?" className="mt-3 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
          <button type="submit" disabled={saving || sessionLoading} className="mt-4 rounded-full bg-[#0F1115] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 dark:bg-[#F3F4F6] dark:text-[#0F1115]">{saving ? 'Posting...' : (session ? 'Post discussion' : 'Sign in to post')}</button>
        </form>
        <div className="space-y-3">
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : error ? <p className="text-sm text-red-600">{error}</p> : threads.length === 0 ? <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">No discussions yet.</p> : threads.map(t => (
            <article key={t.id} className="rounded-[20px] border border-[#D1D5DB] bg-white p-5 dark:border-[#343B45] dark:bg-[#171A1F]">
              <div className="flex items-center justify-between gap-3"><span className="rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[11px] font-semibold text-[#4B5563] dark:bg-[#20252D] dark:text-[#9CA3AF]">{t.category}</span><span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">{new Date(t.created_at).toLocaleString()}</span></div>
              <h2 className="mt-3 text-base font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{t.title}</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm text-[#4B5563] dark:text-[#9CA3AF]">{t.body}</p>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}

export function DiscussionsPage() { return <Phase2Shell active="none"><Content /></Phase2Shell>; }
