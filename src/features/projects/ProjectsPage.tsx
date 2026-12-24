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
  if (difficulty === 'BEGINNER') return 'border-[#D1D5DB] bg-[#F3F4F6] text-[#2A2F36] dark:border-[#343B45] dark:bg-[#2A2F36] dark:text-[#F3F4F6]';
  if (difficulty === 'INTERMEDIATE') return 'border-[#9CA3AF] bg-white text-[#0F1115] dark:border-[#4B5563] dark:bg-[#20252D] dark:text-[#F3F4F6]';
  return 'border-[#0F1115] bg-[#0F1115] text-[#F3F4F6] dark:border-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]';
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
    <article className="flex flex-col rounded-[24px] border border-[#D5DAE0] bg-[#FAFBFC] p-5 transition hover:border-[#9CA3AF] dark:border-[#343B45] dark:bg-[#171A1F] dark:hover:border-[#4B5563]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full border border-[#D1D5DB] bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#4B5563] dark:border-[#343B45] dark:bg-[#20252D] dark:text-[#D1D5DB]">
            {project.category_name ?? project.category_slug}
          </span>
          <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${difficultyClass(project.difficulty)}`}>
            {project.difficulty.toLowerCase()}
          </span>
        </div>
        <button
          type="button"
          disabled={bookmarkPending}
          onClick={() => onToggleBookmark(project)}
          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition disabled:opacity-50 ${
            project.is_bookmarked
              ? 'border-[#0F1115] bg-[#0F1115] text-[#F3F4F6] dark:border-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]'
              : 'border-[#D1D5DB] bg-white text-[#4B5563] hover:text-[#0F1115] dark:border-[#343B45] dark:bg-[#20252D] dark:text-[#9CA3AF] dark:hover:text-white'
          }`}
          aria-label={project.is_bookmarked ? `Remove ${project.title} bookmark` : `Bookmark ${project.title}`}
          aria-pressed={project.is_bookmarked}
        >
          <Bookmark className={`h-4 w-4 ${project.is_bookmarked ? 'fill-current' : ''}`} />
        </button>
      </div>

      <h2 className="mt-4 font-display text-lg font-semibold leading-snug tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">
        {project.title}
      </h2>
      <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
        {project.short_description}
      </p>

      {project.technology_slugs.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {project.technology_slugs.slice(0, 5).map((tech) => (
            <span key={tech} className="rounded-md bg-[#E5E7EB] px-2 py-1 text-[10px] font-semibold text-[#2A2F36] dark:bg-[#2A2F36] dark:text-[#D1D5DB]">
              {tech}
            </span>
          ))}
          {project.technology_slugs.length > 5 && (
            <span className="rounded-md px-1 py-1 text-[10px] font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
              +{project.technology_slugs.length - 5}
            </span>
          )}
        </div>
      )}

      <div className="mt-5 flex items-center justify-between border-t border-[#D5DAE0] pt-4 dark:border-[#343B45]">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">
          <Layers className="h-3.5 w-3.5" /> {project.implementation_steps.length} steps · {project.core_features.length} features
        </span>
        <Link
          href={`/projects/${encodeURIComponent(project.id)}`}
          onClick={() => void recordRecentView('PROJECT', project.id)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F1115] transition hover:gap-2 dark:text-[#F3F4F6]"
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
    if (!session) { openAuth('signin'); return; }
    setPendingBookmark(project.id);
    try {
      const next = !project.is_bookmarked;
      await setProjectBookmark(session.user.id, project.id, next);
      setProjects((current) => current.map((item) => item.id === project.id ? { ...item, is_bookmarked: next } : item));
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
      <section className="flex flex-col justify-between gap-5 rounded-[28px] border border-[#D5DAE0] bg-[#FAFBFC] p-6 dark:border-[#343B45] dark:bg-[linear-gradient(180deg,#1A1E24_0%,#12151A_100%)] sm:p-8 lg:flex-row lg:items-center">
        <div>
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#4B5563] dark:text-[#9CA3AF]">
            <BookOpen className="h-3.5 w-3.5" /> Hands-on blueprints
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-[#0F1115] dark:text-[#F3F4F6] sm:text-4xl">Project Hub</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            Explore {metadata.categories.length || 12} curated categories with structured objectives, prerequisites, features, milestones, and linked DEVVAULT learning resources.
          </p>
        </div>
        {isAdmin && session && (
          <button
            type="button"
            onClick={() => setShowAdmin((v) => !v)}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-5 text-sm font-semibold text-[#0F1115] transition hover:bg-[#F3F4F6] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#F3F4F6] dark:hover:bg-[#2A2F36]"
          >
            <ShieldCheck className="h-4 w-4" /> {showAdmin ? 'Hide management' : 'Manage projects'}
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

      <section className="space-y-4 rounded-[24px] border border-[#D5DAE0] bg-[#FAFBFC] p-4 dark:border-[#343B45] dark:bg-[#171A1F] sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              value={filters.query ?? ''}
              onChange={(event) => setFilters((current) => ({ ...current, query: event.target.value }))}
              placeholder="Search projects by name…"
              aria-label="Search projects"
              className="h-11 w-full rounded-xl border border-[#D1D5DB] bg-white pl-10 pr-3 text-sm text-[#0F1115] outline-none transition focus:border-[#4B5563] dark:border-[#343B45] dark:bg-[#1F252C] dark:text-[#F3F4F6]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="hidden h-4 w-4 text-[#4B5563] sm:inline dark:text-[#9CA3AF]" />
            <select
              value={filters.category ?? ''}
              onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value }))}
              aria-label="Filter by category"
              className="h-11 rounded-xl border border-[#D1D5DB] bg-white px-3 text-xs font-semibold text-[#0F1115] outline-none dark:border-[#343B45] dark:bg-[#1F252C] dark:text-[#F3F4F6]"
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
              className="h-11 rounded-xl border border-[#D1D5DB] bg-white px-3 text-xs font-semibold text-[#0F1115] outline-none dark:border-[#343B45] dark:bg-[#1F252C] dark:text-[#F3F4F6]"
            >
              {DIFFICULTIES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <select
              value={filters.technology ?? ''}
              onChange={(event) => setFilters((current) => ({ ...current, technology: event.target.value }))}
              aria-label="Filter by technology"
              className="h-11 rounded-xl border border-[#D1D5DB] bg-white px-3 text-xs font-semibold text-[#0F1115] outline-none dark:border-[#343B45] dark:bg-[#1F252C] dark:text-[#F3F4F6]"
            >
              <option value="">All technologies</option>
              {metadata.technologies.map((tech) => <option key={tech.slug} value={tech.slug}>{tech.name}</option>)}
            </select>
            <select
              value={filters.sort ?? 'updated'}
              onChange={(event) => setFilters((current) => ({ ...current, sort: event.target.value as ProjectSort }))}
              aria-label="Sort projects"
              className="h-11 rounded-xl border border-[#D1D5DB] bg-white px-3 text-xs font-semibold text-[#0F1115] outline-none dark:border-[#343B45] dark:bg-[#1F252C] dark:text-[#F3F4F6]"
            >
              {SORTS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
          <span>{loading ? 'Loading projects…' : `${projects.length} ${projects.length === 1 ? 'project' : 'projects'} found`}</span>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 font-semibold text-[#0F1115] hover:underline dark:text-[#F3F4F6]">
              <FilterX className="h-3.5 w-3.5" /> Clear filters
            </button>
          )}
        </div>
      </section>

      {error ? (
        <div className="rounded-[24px] border border-[#D5DAE0] bg-[#FAFBFC] p-8 text-center dark:border-[#343B45] dark:bg-[#171A1F]">
          <p className="font-display text-lg font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Could not load projects</p>
          <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{error}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-[#0F1115] px-5 text-sm font-semibold text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]">
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => <div key={index} className="skeleton h-72 rounded-[24px]" />)}
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-[#D1D5DB] bg-[#FAFBFC] p-10 text-center dark:border-[#343B45] dark:bg-[#171A1F]">
          <BookOpen className="mx-auto h-8 w-8 text-[#4B5563] dark:text-[#9CA3AF]" />
          <h2 className="mt-4 font-display text-xl font-semibold text-[#0F1115] dark:text-[#F3F4F6]">No projects match your filters</h2>
          <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            Try a different search or clear filters to see all published blueprints.
          </p>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="mt-5 inline-flex h-10 items-center rounded-full bg-[#0F1115] px-5 text-sm font-semibold text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]">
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
