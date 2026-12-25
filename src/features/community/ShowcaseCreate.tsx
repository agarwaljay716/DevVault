'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { createShowcaseProject } from '@/lib/community';
import { Loader2, Rocket } from 'lucide-react';

function toList(v: string) { return v.split(',').map(s => s.trim()).filter(Boolean).slice(0, 20); }

function Content() {
  const router = useRouter();
  const { session, sessionLoading, openAuth, notify } = usePhase2();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [problemSolved, setProblemSolved] = useState('');
  const [technologies, setTechnologies] = useState('');
  const [category, setCategory] = useState('Software Development');
  const [difficulty, setDifficulty] = useState<'BEGINNER'|'INTERMEDIATE'|'ADVANCED'>('BEGINNER');
  const [repoUrl, setRepoUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [keyFeatures, setKeyFeatures] = useState('');
  const [learningOutcomes, setLearningOutcomes] = useState('');
  const [status, setStatus] = useState<'DRAFT'|'PUBLISHED'>('PUBLISHED');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!sessionLoading && !session) {
    return <main className="mx-auto max-w-3xl px-4 py-10"><div className="rounded-[24px] border border-[#D1D5DB] bg-white p-8 text-center dark:border-[#343B45] dark:bg-[#171A1F]"><h1 className="font-display text-2xl font-bold text-[#0F1115] dark:text-[#F3F4F6]">Sign in to share a project</h1><button onClick={() => openAuth('signin')} className="mt-5 rounded-full bg-[#0F1115] px-5 py-2.5 text-sm font-semibold text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]">Sign in</button></div></main>;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setSaving(true); setError(null);
    try {
      const project = await createShowcaseProject({
        owner_id: session.user.id, title, description, problem_solved: problemSolved,
        technologies: toList(technologies), category, difficulty,
        repo_url: repoUrl || null, demo_url: demoUrl || null,
        key_features: toList(keyFeatures), learning_outcomes: toList(learningOutcomes), status,
      });
      notify(status === 'PUBLISHED' ? 'Project published' : 'Draft saved', 'Your project was saved.', 'success');
      router.push(`/showcase/${project.slug}`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save project.'); }
    finally { setSaving(false); }
  };

  const field = "mt-2 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2.5 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]";
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-semibold text-[#4B5563] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#9CA3AF]"><Rocket className="h-3.5 w-3.5" /> Project Showcase</p>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">Share your project</h1>
        <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">Publish a real project you built. No fake repos or misleading claims.</p>
      </div>
      <form onSubmit={submit} className="space-y-4 rounded-[24px] border border-[#D1D5DB] bg-white p-5 dark:border-[#343B45] dark:bg-[#171A1F] sm:p-6">
        <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Title *<input value={title} onChange={e=>setTitle(e.target.value)} required minLength={3} maxLength={140} className={field} /></label>
        <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Description *<textarea value={description} onChange={e=>setDescription(e.target.value)} required rows={4} maxLength={3000} className={field} /></label>
        <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Problem solved<textarea value={problemSolved} onChange={e=>setProblemSolved(e.target.value)} rows={3} maxLength={2000} className={field} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Category<input value={category} onChange={e=>setCategory(e.target.value)} className={field} /></label>
          <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Difficulty
            <select value={difficulty} onChange={e=>setDifficulty(e.target.value as any)} className={field}><option value="BEGINNER">Beginner</option><option value="INTERMEDIATE">Intermediate</option><option value="ADVANCED">Advanced</option></select>
          </label>
        </div>
        <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Technologies (comma separated)<input value={technologies} onChange={e=>setTechnologies(e.target.value)} placeholder="React, Node.js, PostgreSQL" className={field} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">GitHub repo URL<input value={repoUrl} onChange={e=>setRepoUrl(e.target.value)} placeholder="https://github.com/..." className={field} /></label>
          <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Demo URL<input value={demoUrl} onChange={e=>setDemoUrl(e.target.value)} placeholder="https://..." className={field} /></label>
        </div>
        <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Key features (comma separated)<input value={keyFeatures} onChange={e=>setKeyFeatures(e.target.value)} className={field} /></label>
        <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Learning outcomes (comma separated)<input value={learningOutcomes} onChange={e=>setLearningOutcomes(e.target.value)} className={field} /></label>
        <label className="block text-sm font-medium text-[#0F1115] dark:text-[#F3F4F6]">Visibility
          <select value={status} onChange={e=>setStatus(e.target.value as any)} className={field}><option value="PUBLISHED">Publish now</option><option value="DRAFT">Save as draft</option></select>
        </label>
        {error && <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-[#0F1115] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60 dark:bg-[#F3F4F6] dark:text-[#0F1115]">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{saving ? 'Saving...' : 'Save project'}</button>
      </form>
    </main>
  );
}

export function ShowcaseCreate() { return <Phase2Shell active="none"><Content /></Phase2Shell>; }
