'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  CircleDashed,
  ExternalLink,
  Flag,
  GitBranch,
  Layers,
  ListChecks,
  Loader2,
  Target,
  Wrench,
} from 'lucide-react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { catalogEntryHref, phase2ErrorMessage, recordRecentView } from '@/lib/phase2-data';
import { getProjectDetail, setProjectBookmark, type ProjectDetailResult } from '@/lib/projects';
import { ProjectDifficulty } from '@/types/phase2';

function difficultyClass(difficulty: ProjectDifficulty): string {
  if (difficulty === 'BEGINNER') return 'border-[#D1D5DB] bg-[#F3F4F6] text-[#2A2F36] dark:border-[#343B45] dark:bg-[#2A2F36] dark:text-[#F3F4F6]';
  if (difficulty === 'INTERMEDIATE') return 'border-[#9CA3AF] bg-white text-[#0F1115] dark:border-[#4B5563] dark:bg-[#20252D] dark:text-[#F3F4F6]';
  return 'border-[#0F1115] bg-[#0F1115] text-[#F3F4F6] dark:border-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]';
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-[24px] border border-[#D5DAE0] bg-[#FAFBFC] p-5 dark:border-[#343B45] dark:bg-[#171A1F] sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#D1D5DB] bg-white text-[#0F1115] dark:border-[#343B45] dark:bg-[#20252D] dark:text-[#F3F4F6]">
          {icon}
        </span>
        <h2 className="font-display text-lg font-semibold tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function BulletList({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">{empty}</p>;
  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={`${index}-${item}`} className="flex items-start gap-2 text-sm text-[#2A2F36] dark:text-[#D1D5DB]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4B5563] dark:text-[#9CA3AF]" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function DetailContent({ projectId }: { projectId: string }) {
  const { session, sessionLoading, openAuth, notify } = usePhase2();
  const [data, setData] = useState<ProjectDetailResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookmarkPending, setBookmarkPending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getProjectDetail(projectId, session?.user.id ?? null);
      setData(result);
      if (result) void recordRecentView('PROJECT', result.project.id);
    } catch (err) {
      setError(phase2ErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [projectId, session?.user.id]);

  useEffect(() => {
    if (!sessionLoading) void load();
  }, [load, sessionLoading]);

  const handleBookmark = async () => {
    if (!data) return;
    if (!session) { openAuth('signin'); return; }
    setBookmarkPending(true);
    try {
      const next = !data.isBookmarked;
      await setProjectBookmark(session.user.id, data.project.id, next);
      setData({ ...data, isBookmarked: next });
      notify(next ? 'Project bookmarked' : 'Bookmark removed', data.project.title, 'info');
    } catch (err) {
      notify('Could not update bookmark', phase2ErrorMessage(err), 'warning');
    } finally {
      setBookmarkPending(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-10 w-40 rounded-full" />
        <div className="skeleton h-64 rounded-[28px]" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="skeleton h-56 rounded-[24px]" />
          <div className="skeleton h-56 rounded-[24px]" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-[24px] border border-[#D5DAE0] bg-[#FAFBFC] p-8 text-center dark:border-[#343B45] dark:bg-[#171A1F]">
        <p className="font-display text-lg font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Could not load this project</p>
        <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{error}</p>
        <button type="button" onClick={() => void load()} className="mt-4 inline-flex h-10 items-center rounded-full bg-[#0F1115] px-5 text-sm font-semibold text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]">Retry</button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-[24px] border border-dashed border-[#D1D5DB] bg-[#FAFBFC] p-10 text-center dark:border-[#343B45] dark:bg-[#171A1F]">
        <BookOpen className="mx-auto h-8 w-8 text-[#4B5563] dark:text-[#9CA3AF]" />
        <h1 className="mt-4 font-display text-xl font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Project not found</h1>
        <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">This project may not be published or may have been removed.</p>
        <Link href="/projects" className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-[#0F1115] px-5 text-sm font-semibold text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]">
          <ArrowLeft className="h-4 w-4" /> Back to Project Hub
        </Link>
      </div>
    );
  }

  const { project, relatedResources, relatedBooks, isBookmarked, categoryName, technologyNames } = data;

  return (
    <div className="space-y-6">
      <Link href="/projects" className="inline-flex items-center gap-2 text-sm font-semibold text-[#4B5563] transition hover:text-[#0F1115] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6]">
        <ArrowLeft className="h-4 w-4" /> Back to Project Hub
      </Link>

      <section className="rounded-[28px] border border-[#D5DAE0] bg-[#FAFBFC] p-6 dark:border-[#343B45] dark:bg-[linear-gradient(180deg,#1A1E24_0%,#12151A_100%)] sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-[#D1D5DB] bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#4B5563] dark:border-[#343B45] dark:bg-[#20252D] dark:text-[#D1D5DB]">
                {categoryName}
              </span>
              <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${difficultyClass(project.difficulty)}`}>
                {project.difficulty.toLowerCase()}
              </span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.03em] text-[#0F1115] dark:text-[#F3F4F6] sm:text-4xl">{project.title}</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] sm:text-base">{project.short_description}</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-5 text-sm font-semibold text-[#0F1115] transition hover:bg-[#F3F4F6] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#F3F4F6] dark:hover:bg-[#2A2F36]"
              >
                <GitBranch className="h-4 w-4" /> GitHub <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              disabled={bookmarkPending}
              onClick={() => void handleBookmark()}
              className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition disabled:opacity-50 ${
                isBookmarked
                  ? 'bg-[#0F1115] text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]'
                  : 'border border-[#D1D5DB] bg-white text-[#0F1115] hover:bg-[#F3F4F6] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#F3F4F6] dark:hover:bg-[#2A2F36]'
              }`}
            >
              {bookmarkPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />}
              {isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#D5DAE0] bg-white p-4 dark:border-[#343B45] dark:bg-[#20252D]">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#4B5563] dark:text-[#9CA3AF]">Difficulty</p>
            <p className="mt-1 text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{project.difficulty.charAt(0) + project.difficulty.slice(1).toLowerCase()}</p>
          </div>
          <div className="rounded-2xl border border-[#D5DAE0] bg-white p-4 dark:border-[#343B45] dark:bg-[#20252D]">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#4B5563] dark:text-[#9CA3AF]">Implementation steps</p>
            <p className="mt-1 text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{project.implementation_steps.length} planned steps</p>
          </div>
          <div className="rounded-2xl border border-[#D5DAE0] bg-white p-4 dark:border-[#343B45] dark:bg-[#20252D]">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#4B5563] dark:text-[#9CA3AF]">Core features</p>
            <p className="mt-1 text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{project.core_features.length} core features</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Problem statement" icon={<Target className="h-4 w-4" />}>
          <p className="text-sm leading-relaxed text-[#2A2F36] dark:text-[#D1D5DB]">
            {project.problem_statement || 'No problem statement has been added for this project yet.'}
          </p>
        </Section>
        <Section title="Project objectives" icon={<Flag className="h-4 w-4" />}>
          <BulletList items={project.objectives} empty="No objectives have been added yet." />
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Required skills" icon={<ListChecks className="h-4 w-4" />}>
          <div className="flex flex-wrap gap-2">
            {project.required_skills.length > 0 ? project.required_skills.map((skill) => (
              <span key={skill} className="rounded-full border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-medium text-[#2A2F36] dark:border-[#343B45] dark:bg-[#20252D] dark:text-[#D1D5DB]">{skill}</span>
            )) : <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">No required skills listed yet.</p>}
          </div>
        </Section>
        <Section title="Technology stack" icon={<Wrench className="h-4 w-4" />}>
          <div className="flex flex-wrap gap-2">
            {project.technology_slugs.length > 0 ? project.technology_slugs.map((slug) => (
              <span key={slug} className="rounded-md bg-[#E5E7EB] px-2.5 py-1.5 text-xs font-semibold text-[#2A2F36] dark:bg-[#2A2F36] dark:text-[#D1D5DB]">
                {technologyNames[slug] ?? slug}
              </span>
            )) : <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">No technologies listed yet.</p>}
          </div>
        </Section>
      </div>

      <Section title="Prerequisites" icon={<CircleDashed className="h-4 w-4" />}>
        <BulletList items={project.prerequisites} empty="No prerequisites listed. This project can be a good starting point." />
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Core features" icon={<Layers className="h-4 w-4" />}>
          <BulletList items={project.core_features} empty="No core features listed yet." />
        </Section>
        <Section title="Advanced feature suggestions" icon={<ArrowUpRight className="h-4 w-4" />}>
          <BulletList items={project.advanced_features} empty="No advanced suggestions listed yet." />
        </Section>
      </div>

      <Section title="Step-by-step implementation roadmap" icon={<ListChecks className="h-4 w-4" />}>
        {project.implementation_steps.length === 0 ? (
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">No implementation steps have been added yet.</p>
        ) : (
          <ol className="space-y-4">
            {project.implementation_steps.map((step, index) => (
              <li key={`${index}-${step.title}`} className="rounded-2xl border border-[#D5DAE0] bg-white p-4 dark:border-[#343B45] dark:bg-[#20252D]">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0F1115] text-xs font-bold text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{step.title}</p>
                    {step.description && <p className="mt-1 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">{step.description}</p>}
                    {step.topics && step.topics.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {step.topics.map((topic) => (
                          <span key={topic} className="rounded-md bg-[#F3F4F6] px-2 py-1 text-[10px] font-semibold text-[#2A2F36] dark:bg-[#2A2F36] dark:text-[#D1D5DB]">{topic}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Section>

      <Section title="Suggested milestones" icon={<Flag className="h-4 w-4" />}>
        {project.milestones.length === 0 ? (
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">No milestones have been added yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {project.milestones.map((milestone, index) => (
              <div key={`${index}-${milestone.title}`} className="rounded-2xl border border-[#D5DAE0] bg-white p-4 dark:border-[#343B45] dark:bg-[#20252D]">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#4B5563] dark:text-[#9CA3AF]">Milestone {index + 1}</p>
                <p className="mt-1 text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{milestone.title}</p>
                {milestone.outcome && <p className="mt-1 text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">{milestone.outcome}</p>}
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Expected learning outcomes" icon={<Target className="h-4 w-4" />}>
        <BulletList items={project.learning_outcomes} empty="No learning outcomes listed yet." />
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Related DEVVAULT resources" icon={<BookOpen className="h-4 w-4" />}>
          {relatedResources.length === 0 ? (
            <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">No related resources linked yet. Explore the full catalog for supporting materials.</p>
          ) : (
            <div className="space-y-2">
              {relatedResources.map((entry) => (
                <Link
                  key={entry.id}
                  href={catalogEntryHref(entry)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#D5DAE0] bg-white px-4 py-3 transition hover:border-[#9CA3AF] dark:border-[#343B45] dark:bg-[#20252D] dark:hover:border-[#4B5563]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{entry.title}</p>
                    <p className="truncate text-xs text-[#4B5563] dark:text-[#9CA3AF]">{entry.subtitle || entry.metric}</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#4B5563] dark:text-[#9CA3AF]" />
                </Link>
              ))}
            </div>
          )}
        </Section>

        <Section title="Relevant books & tutorials" icon={<BookOpen className="h-4 w-4" />}>
          {relatedBooks.length === 0 ? (
            <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">No related books linked yet. Browse the books library for supporting reading.</p>
          ) : (
            <div className="space-y-2">
              {relatedBooks.map((entry) => (
                <Link
                  key={entry.id}
                  href={catalogEntryHref(entry)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#D5DAE0] bg-white px-4 py-3 transition hover:border-[#9CA3AF] dark:border-[#343B45] dark:bg-[#20252D] dark:hover:border-[#4B5563]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{entry.title}</p>
                    <p className="truncate text-xs text-[#4B5563] dark:text-[#9CA3AF]">{entry.subtitle || entry.metric}</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#4B5563] dark:text-[#9CA3AF]" />
                </Link>
              ))}
            </div>
          )}
        </Section>
      </div>

      {project.github_url ? (
        <div className="rounded-[20px] border border-[#D5DAE0] bg-[#FAFBFC] p-4 text-sm text-[#4B5563] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#9CA3AF]">
          <span className="font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Reference repository:</span>{' '}
          <a href={project.github_url} target="_blank" rel="noreferrer noopener" className="underline underline-offset-2 hover:text-[#0F1115] dark:hover:text-[#F3F4F6]">
            {project.github_url}
          </a>
          <span className="ml-2 text-xs">(external link, verified format)</span>
        </div>
      ) : (
        <div className="rounded-[20px] border border-dashed border-[#D1D5DB] bg-[#FAFBFC] p-4 text-sm text-[#4B5563] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#9CA3AF]">
          No official GitHub repository is linked for this blueprint. Use the implementation steps above as your source of truth.
        </div>
      )}
    </div>
  );
}

export function ProjectDetail({ projectId }: { projectId: string }) {
  return (
    <Phase2Shell active="projects">
      <DetailContent projectId={projectId} />
    </Phase2Shell>
  );
}
