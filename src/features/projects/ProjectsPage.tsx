'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  FilterX,
  Layers,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { phase2ErrorMessage, recordRecentView } from '@/lib/phase2-data';
import { listProjects, setProjectBookmark, type ProjectFilters, type ProjectSort } from '@/lib/projects';
import { ProjectCardItem, ProjectDifficulty, ProjectMetadata } from '@/types/phase2';
import { ProjectsAdminPanel } from '@/features/projects/ProjectsAdminPanel';

const DIFFICULTIES: { value: ProjectDifficulty | ''; label: string }[] = [
  { value: '', label: 'All difficulties' },
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
];

const SORTS: { value: ProjectSort; label: string }[] = [
  { value: 'updated', label: 'Recently updated' },
  { value: 'newest', label: 'Newest' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'difficulty', label: 'Difficulty' },
];

function difficultyClass(difficulty: ProjectDifficulty): string {
  if (difficulty === 'BEGINNER') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300';
  }
  if (difficulty === 'INTERMEDIATE') {
    return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300';
  }
  return 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-950/40 dark:text-violet-300';
}

function ProjectCard({
  project,
  onToggleBookmark,
  bookmarkPending,
}: {
  project: ProjectCardItem;
  onToggleBookmark: (project: ProjectCardItem) => void;
  bookmarkPending: boolean;
}) {
  return (
    <article className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-card transition hover:-translate-y-0.5 hover:border-[var(--border-strong)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
            {project.category_name ?? project.category_slug}
          </span>
          <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${difficultyClass(project.difficulty)}`}>
            {project.difficulty.toLowerCase()}
          </span>
        </div>
        <button
          type="button"
          disabled={bookmarkPending}
          onClick={() => onToggleBookmark(project)}
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition disabled:opacity-50 ${
            project.is_bookmarked
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
          }`}
          aria-label={project.is_bookmarked ? `Remove ${project.title} bookmark` : `Bookmark ${project.title}`}
          aria-pressed={project.is_bookmarked}
        >
          <Bookmark className={`h-4 w-4 ${project.is_bookmarked ? 'fill-current' : ''}`} />
        </button>
      </div>

      <h2 className="mt-4 font-display text-lg font-bold leading-snug tracking-tight text-[var(--text)]">
        {project.title}
      </h2>
      <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-[var(--text-muted)]">
        {project.short_description}
      </p>

      {project.technology_slugs.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {project.technology_slugs.slice(0, 5).map((tech) => (
            <span
              key={tech}
              className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
            >
              {tech}
            </span>
          ))}
          {project.technology_slugs.length > 5 && (
            <span className="px-1 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
              +{project.technology_slugs.length - 5}
            </span>
          )}
        </div>
      )}

      <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-3.5">
        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
          <Layers className="h-3.5 w-3.5 text-[var(--accent)]" /> {project.implementation_steps.length} steps ·{' '}
          {project.core_features.length} features
        </span>
        <Link
          href={`/projects/${encodeURIComponent(project.id)}`}
          onClick={() => void recordRecentView('PROJECT', project.id)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text)] transition hover:text-[var(--accent)]"
        >
          View blueprint <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}

function ProjectsContent() {
  const { session, sessionLoading, isAdmin, openAuth, notify } = usePhase2();
  const [filters, setFilters] = useState<ProjectFilters>({ query: '', category: '', difficulty: '', technology: '', sort: 'updated' });
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [projects, setProjects] = useState<ProjectCardItem[]>([]);
  const [metadata, setMetadata] = useState<ProjectMetadata>({ categories: [], technologies: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingBookmark, setPendingBookmark] = useState<string | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(filters.query ?? ''), 220);
    return () => window.clearTimeout(timer);
  }, [filters.query]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listProjects(
        { ...filters, query: debouncedQuery },
        session?.user.id ?? null
      );
      setProjects(result.projects);
      setMetadata(result.metadata);
    } catch (err) {
      setError(phase2ErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters.category, filters.difficulty, filters.technology, filters.sort, debouncedQuery, session?.user.id]);

  useEffect(() => {
    if (!sessionLoading) void load();
  }, [load, sessionLoading, reloadKey]);

  const handleToggleBookmark = async (project: ProjectCardItem) => {
    if (!session) {
      openAuth('signin');
      return;
    }
    setPendingBookmark(project.id);
    try {
      const next = !project.is_bookmarked;
      await setProjectBookmark(session.user.id, project.id, next);
      setProjects((current) => current.map((item) => (item.id === project.id ? { ...item, is_bookmarked: next } : item)));
      notify(next ? 'Project bookmarked' : 'Bookmark removed', project.title, 'info');
    } catch (err) {
      notify('Could not update bookmark', phase2ErrorMessage(err), 'warning');
    } finally {
      setPendingBookmark(null);
    }
  };

  const clearFilters = () => setFilters({ query: '', category: '', difficulty: '', technology: '', sort: 'updated' });
  const hasFilters = Boolean(filters.query || filters.category || filters.difficulty || filters.technology);

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-card sm:p-8 lg:flex-row lg:items-center">
        <div>
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
            <BookOpen className="h-3.5 w-3.5" /> Hands-on blueprints
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text)] sm:text-4xl">
            Project Hub
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)]">
            Explore {metadata.categories.length || 12} curated categories with structured objectives, prerequisites, features, milestones, and linked DEVVAULT learning resources.
          </p>
        </div>
        {isAdmin && session && (
          <button
            type="button"
            onClick={() => setShowAdmin((v) => !v)}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--text)] transition hover:bg-[var(--surface-2)]"
          >
            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" /> {showAdmin ? 'Hide management' : 'Manage projects'}
          </button>
        )}
      </section>

      {showAdmin && isAdmin && session && (
        <ProjectsAdminPanel
          accessToken={session.accessToken}
          metadata={metadata}
          onChanged={() => setReloadKey((k) => k + 1)}
          notify={notify}
        />
      )}

      <section className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={filters.query ?? ''}
              onChange={(event) => setFilters((current) => ({ ...current, query: event.target.value }))}
              placeholder="Search projects by name…"
              aria-label="Search projects"
              className="input-shell pl-10"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <SlidersHorizontal className="hidden h-4 w-4 text-[var(--text-muted)] sm:inline" />
            <select
              value={filters.category ?? ''}
              onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value }))}
              aria-label="Filter by category"
              className="input-shell w-full text-xs font-semibold sm:w-auto"
            >
              <option value="">All categories</option>
              {metadata.categories.map((category) => (
                <option key={category.slug} value={category.slug}>{category.name}</option>
              ))}
            </select>
            <select
              value={filters.difficulty ?? ''}
              onChange={(event) => setFilters((current) => ({ ...current, difficulty: event.target.value as ProjectDifficulty | '' }))}
              aria-label="Filter by difficulty"
              className="input-shell w-full text-xs font-semibold sm:w-auto"
            >
              {DIFFICULTIES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <select
              value={filters.technology ?? ''}
              onChange={(event) => setFilters((current) => ({ ...current, technology: event.target.value }))}
              aria-label="Filter by technology"
              className="input-shell w-full text-xs font-semibold sm:w-auto"
            >
              <option value="">All technologies</option>
              {metadata.technologies.map((tech) => <option key={tech.slug} value={tech.slug}>{tech.name}</option>)}
            </select>
            <select
              value={filters.sort ?? 'updated'}
              onChange={(event) => setFilters((current) => ({ ...current, sort: event.target.value as ProjectSort }))}
              aria-label="Sort projects"
              className="input-shell col-span-2 w-full text-xs font-semibold sm:w-auto"
            >
              {SORTS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <span>{loading ? 'Loading projects…' : `${projects.length} ${projects.length === 1 ? 'project' : 'projects'} found`}</span>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline">
              <FilterX className="h-3.5 w-3.5" /> Clear filters
            </button>
          )}
        </div>
      </section>

      {error ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <p className="font-display text-lg font-semibold text-[var(--text)]">Could not load projects</p>
          <p className="mt-2 text-sm text-[var(--text-muted)]">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-fg)]"
          >
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => <div key={index} className="skeleton h-72 rounded-2xl" />)}
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[var(--accent)]" />
          <h2 className="mt-4 font-display text-xl font-semibold text-[var(--text)]">No projects match your filters</h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Try a different search or clear filters to see all published blueprints.
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 inline-flex h-10 items-center rounded-xl bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-fg)]"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onToggleBookmark={(item) => void handleToggleBookmark(item)}
              bookmarkPending={pendingBookmark === project.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function ProjectsPage() {
  return (
    <Phase2Shell active="projects">
      <ProjectsContent />
    </Phase2Shell>
  );
}
