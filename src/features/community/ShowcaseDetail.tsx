'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { getShowcaseBySlug, type ShowcaseProject } from '@/lib/community';
import { requireSupabase } from '@/lib/phase2-data';
import { supabase } from '@/lib/supabase';
import { ExternalLink, Flag, Github, Heart, Loader2, Send } from 'lucide-react';

type Comment = { id: string; user_id: string; body: string; created_at: string };

function Content({ slug }: { slug: string }) {
  const { session, openAuth, notify } = usePhase2();
  const [project, setProject] = useState<ShowcaseProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentBody, setCommentBody] = useState('');
  const [busy, setBusy] = useState(false);

  const loadSocial = async (projectId: string) => {
    const client = requireSupabase();
    const [likesRes, commentsRes, mineRes] = await Promise.all([
      client.from('project_likes').select('project_id', { count: 'exact', head: true }).eq('project_id', projectId),
      client.from('project_comments').select('id,user_id,body,created_at').eq('project_id', projectId).order('created_at', { ascending: true }).limit(100),
      session?.user?.id ? client.from('project_likes').select('project_id').eq('project_id', projectId).eq('user_id', session.user.id).maybeSingle() : Promise.resolve({ data: null, error: null } as any),
    ]);
    setLikes(likesRes.count ?? 0);
    if (!commentsRes.error) setComments((commentsRes.data ?? []) as Comment[]);
    setLiked(Boolean((mineRes as any).data));
  };

  useEffect(() => {
    (async () => {
      try {
        const p = await getShowcaseBySlug(slug);
        setProject(p);
        if (p) await loadSocial(p.id);
      } catch (e) { setError(e instanceof Error ? e.message : 'Could not load project.'); }
      finally { setLoading(false); }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, session?.user?.id]);

  const token = async () => {
    const { data: { session: fresh } } = await supabase!.auth.getSession();
    if (!fresh?.access_token) throw new Error('Please sign in again.');
    return fresh.access_token;
  };

  const toggleLike = async () => {
    if (!session) { openAuth('signin'); return; }
    if (!project) return;
    setBusy(true);
    try {
      const res = await fetch('/api/community/likes', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}` }, body: JSON.stringify({ projectId: project.id, action: liked ? 'unlike' : 'like' }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not update like.');
      setLiked(Boolean(json.liked)); setLikes(Number(json.count ?? 0));
    } catch (e) { notify('Action failed', e instanceof Error ? e.message : 'Try again.', 'warning'); }
    finally { setBusy(false); }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) { openAuth('signin'); return; }
    if (!project || !commentBody.trim()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/community/comments', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}` }, body: JSON.stringify({ projectId: project.id, body: commentBody }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not post comment.');
      setCommentBody('');
      setComments((c) => [...c, json.comment as Comment]);
    } catch (e) { notify('Comment failed', e instanceof Error ? e.message : 'Try again.', 'warning'); }
    finally { setBusy(false); }
  };

  const report = async () => {
    if (!session) { openAuth('signin'); return; }
    if (!project) return;
    const reason = window.prompt('Why are you reporting this project? (spam, inappropriate, broken link, etc.)');
    if (!reason) return;
    try {
      const res = await fetch('/api/community/reports', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}` }, body: JSON.stringify({ projectId: project.id, reason }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not submit report.');
      notify('Report submitted', 'Thanks. An admin can review it.', 'success');
    } catch (e) { notify('Report failed', e instanceof Error ? e.message : 'Try again.', 'warning'); }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {loading ? <div className="flex min-h-[220px] items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-[#4B5563]" /></div>
      : error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      : !project ? <div className="rounded-[24px] border border-[#D1D5DB] bg-white p-8 text-center dark:border-[#343B45] dark:bg-[#171A1F]"><h1 className="font-display text-2xl font-bold text-[#0F1115] dark:text-[#F3F4F6]">Project not found</h1><p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">It may be private, removed, or unpublished.</p><Link href="/showcase" className="mt-4 inline-block text-sm font-medium underline">Back to showcase</Link></div>
      : (
        <div className="space-y-6">
          <article className="rounded-[24px] border border-[#D1D5DB] bg-white p-6 dark:border-[#343B45] dark:bg-[#171A1F] sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
              <span className="rounded-full bg-[#F3F4F6] px-2.5 py-1 font-semibold dark:bg-[#20252D]">{project.category}</span>
              {project.difficulty && <span>{project.difficulty}</span>}
              {project.status !== 'PUBLISHED' && <span className="rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">{project.status}</span>}
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">{project.title}</h1>
            <p className="mt-4 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">{project.description}</p>
            {project.problem_solved && <div className="mt-6"><h2 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Problem solved</h2><p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{project.problem_solved}</p></div>}
            {project.technologies?.length > 0 && <div className="mt-6"><h2 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Tech stack</h2><div className="mt-2 flex flex-wrap gap-2">{project.technologies.map(t => <span key={t} className="rounded-full border border-[#D1D5DB] px-2.5 py-1 text-xs text-[#2A2F36] dark:border-[#343B45] dark:text-[#D1D5DB]">{t}</span>)}</div></div>}
            {project.key_features?.length > 0 && <div className="mt-6"><h2 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Key features</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{project.key_features.map((f,i)=><li key={i}>{f}</li>)}</ul></div>}
            {project.learning_outcomes?.length > 0 && <div className="mt-6"><h2 className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Learning outcomes</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{project.learning_outcomes.map((f,i)=><li key={i}>{f}</li>)}</ul></div>}
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={() => void toggleLike()} disabled={busy} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium ${liked ? 'border-[#0F1115] bg-[#0F1115] text-white dark:border-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]' : 'border-[#D1D5DB] text-[#0F1115] dark:border-[#343B45] dark:text-[#F3F4F6]'}`}><Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />{likes}</button>
              {project.repo_url && <a href={project.repo_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] px-4 py-2 text-sm font-medium text-[#0F1115] dark:border-[#343B45] dark:text-[#F3F4F6]"><Github className="h-4 w-4" />Repository</a>}
              {project.demo_url && <a href={project.demo_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] px-4 py-2 text-sm font-medium text-[#0F1115] dark:border-[#343B45] dark:text-[#F3F4F6]"><ExternalLink className="h-4 w-4" />Live demo</a>}
              <Link href={`/u/${project.owner_id}`} className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] px-4 py-2 text-sm font-medium text-[#0F1115] dark:border-[#343B45] dark:text-[#F3F4F6]">Creator profile</Link>
              <button type="button" onClick={() => void report()} className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] px-4 py-2 text-sm font-medium text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]"><Flag className="h-4 w-4" />Report</button>
            </div>
          </article>

          <section className="rounded-[24px] border border-[#D1D5DB] bg-white p-6 dark:border-[#343B45] dark:bg-[#171A1F]">
            <h2 className="text-lg font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Comments</h2>
            <div className="mt-4 space-y-3">
              {comments.length === 0 ? <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">No comments yet.</p> : comments.map((c) => (
                <div key={c.id} className="rounded-xl border border-[#E5E7EB] px-4 py-3 dark:border-[#343B45]">
                  <p className="text-sm text-[#2A2F36] dark:text-[#D1D5DB]">{c.body}</p>
                  <p className="mt-1 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">{new Date(c.created_at).toLocaleString()}</p>
                </div>
              ))}
            </div>
            <form onSubmit={submitComment} className="mt-4 flex gap-2">
              <input value={commentBody} onChange={(e) => setCommentBody(e.target.value)} maxLength={2000} placeholder={session ? 'Write a constructive comment...' : 'Sign in to comment'} className="min-w-0 flex-1 rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]" />
              <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#0F1115] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 dark:bg-[#F3F4F6] dark:text-[#0F1115]"><Send className="h-4 w-4" />Post</button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export function ShowcaseDetail({ slug }: { slug: string }) { return <Phase2Shell active="none"><Content slug={slug} /></Phase2Shell>; }
