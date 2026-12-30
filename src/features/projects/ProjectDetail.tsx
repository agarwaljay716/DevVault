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
  if (difficulty === 'BEGINNER') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300';
  }
  if (difficulty === 'INTERMEDIATE') {
    return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300';
  }
  return 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-950/40 dark:text-violet-300';
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-card sm:p-6">
      <div className="mb-4 flex items-center gap-2.5">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--accent)]">
          {icon}
        </span>
        <h2 className="font-display text-lg font-bold tracking-tight text-[var(--text)]">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function BulletList({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-[var(--text-muted)]">{empty}</p>;
  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={`${index}-${item}`} className="flex items-start gap-2 text-sm text-[var(--text-secondary)]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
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
    if (!session) {
      openAuth('signin');
      return;
    }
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
        <div className="skeleton h-9 w-36 rounded-lg" />
        <div className="skeleton h-64 rounded-2xl" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="skeleton h-52 rounded-2xl" />
          <div className="skeleton h-52 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <p className="font-display text-lg font-semibold text-[var(--text)]">Could not load this project</p>
        <p className="mt-2 text-sm text-[var(--text-muted)]">{error}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-4 inline-flex h-10 items-center rounded-xl bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-fg)]"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center">
        <BookOpen className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
        <h1 className="mt-4 font-display text-xl font-semibold text-[var(--text)]">Project not found</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">This project may not be published or may have been removed.</p>
        <Link
          href="/projects"
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-fg)]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Project Hub
        </Link>
      </div>
    );
  }

  const { project, relatedResources, relatedBooks, isBookmarked, categoryName, technologyNames } = data;

  return (
    <div className="space-y-6">
      <Link
        href="/projects"
        className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Project Hub
      </Link>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-card sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-secondary)]">
                {categoryName}
              </span>
              <span className={`rounded-md border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] ${difficultyClass(project.difficulty)}`}>
                {project.difficulty.toLowerCase()}
              </span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text)] sm:text-4xl">
              {project.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {project.short_description}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--text)] transition hover:bg-[var(--surface-2)]"
              >
                <GitBranch className="h-4 w-4" /> GitHub <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              disabled={bookmarkPending}
              onClick={() => void handleBookmark()}
              className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:opacity-50 ${
                isBookmarked
                  ? 'border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'bg-[var(--primary)] text-[var(--primary-fg)] hover:opacity-90'
              }`}
            >
              {bookmarkPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />}
              {isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">Difficulty</p>
            <p className="mt-1 text-sm font-semibold text-[var(--text)]">
              {project.difficulty.charAt(0) + project.difficulty.slice(1).toLowerCase()}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">Implementation steps</p>
            <p className="mt-1 text-sm font-semibold text-[var(--text)]">{project.implementation_steps.length} planned steps</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">Core features</p>
            <p className="mt-1 text-sm font-semibold text-[var(--text)]">{project.core_features.length} core features</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Problem statement" icon={<Target className="h-4 w-4" />}>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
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
            {project.required_skills.length > 0 ? (
              project.required_skills.map((skill) => (
                <span key={skill} className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
                  {skill}
                </span>
              ))
            ) : (
              <p className="text-sm text-[var(--text-muted)]">No required skills listed yet.</p>
            )}
          </div>
        </Section>
        <Section title="Technology stack" icon={<Wrench className="h-4 w-4" />}>
          <div className="flex flex-wrap gap-2">
            {project.technology_slugs.length > 0 ? (
              project.technology_slugs.map((slug) => (
                <span key={slug} className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--text)]">
                  {technologyNames[slug] ?? slug}
                </span>
              ))
            ) : (
              <p className="text-sm text-[var(--text-muted)]">No technologies listed yet.</p>
            )}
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
          <p className="text-sm text-[var(--text-muted)]">No implementation steps have been added yet.</p>
        ) : (
          <ol className="space-y-3">
            {project.implementation_steps.map((step, index) => (
              <li key={`${index}-${step.title}`} className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)] text-xs font-bold text-[var(--primary-fg)]">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text)]">{step.title}</p>
                    {step.description && (
                      <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">{step.description}</p>
                    )}
                    {step.topics && step.topics.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {step.topics.map((topic) => (
                          <span key={topic} className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                            {topic}
                          </span>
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
          <p className="text-sm text-[var(--text-muted)]">No milestones have been added yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {project.milestones.map((milestone, index) => (
              <div key={`${index}-${milestone.title}`} className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                  Milestone {index + 1}
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--text)]">{milestone.title}</p>
                {milestone.outcome && <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{milestone.outcome}</p>}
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
            <p className="text-sm text-[var(--text-muted)]">
              No related resources linked yet. Explore the full catalog for supporting materials.
            </p>
          ) : (
            <div className="space-y-2">
              {relatedResources.map((entry) => (
                <Link
                  key={entry.id}
                  href={catalogEntryHref(entry)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-3 transition hover:border-[var(--border-strong)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text)]">{entry.title}</p>
                    <p className="truncate text-xs text-[var(--text-muted)]">{entry.subtitle || entry.metric}</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                </Link>
              ))}
            </div>
          )}
        </Section>

        <Section title="Relevant books & tutorials" icon={<BookOpen className="h-4 w-4" />}>
          {relatedBooks.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No related books linked yet. Browse the books library for supporting reading.
            </p>
          ) : (
            <div className="space-y-2">
              {relatedBooks.map((entry) => (
                <Link
                  key={entry.id}
                  href={catalogEntryHref(entry)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-3 transition hover:border-[var(--border-strong)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text)]">{entry.title}</p>
                    <p className="truncate text-xs text-[var(--text-muted)]">{entry.subtitle || entry.metric}</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                </Link>
              ))}
            </div>
          )}
        </Section>
      </div>

      {project.github_url ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-[var(--text-muted)]">
          <span className="font-semibold text-[var(--text)]">Reference repository:</span>{' '}
          <a href={project.github_url} target="_blank" rel="noreferrer noopener" className="text-[var(--accent)] underline underline-offset-2">
            {project.github_url}
          </a>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-4 text-sm text-[var(--text-muted)]">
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
