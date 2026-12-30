'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  BrainCircuit,
  Code2,
  Database,
  FilterX,
  Gamepad2,
  Globe2,
  Layers,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { EASE_OUT } from '@/lib/motion';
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

const CARD_VISUALS = [
  { from: '#7C6BFF', to: '#4F8BFF', glow: 'rgba(108,123,255,0.55)' },
  { from: '#A855F7', to: '#EC4899', glow: 'rgba(168,85,247,0.5)' },
  { from: '#0EA5E9', to: '#6366F1', glow: 'rgba(56,189,248,0.45)' },
  { from: '#F59E0B', to: '#EF4444', glow: 'rgba(245,158,11,0.42)' },
  { from: '#10B981', to: '#0EA5E9', glow: 'rgba(16,185,129,0.42)' },
];

type CardIcon = typeof BookOpen;

function projectVisual(project: ProjectCardItem): { icon: CardIcon; from: string; to: string; glow: string } {
  const key = `${project.category_slug} ${project.title}`.toLowerCase();
  let icon: CardIcon = Code2;
  if (/ai|ml|machine|neural|llm/.test(key)) icon = BrainCircuit;
  else if (/mobile|android|ios|flutter|app/.test(key)) icon = Smartphone;
  else if (/data|sql|analytics|warehouse/.test(key)) icon = Database;
  else if (/game|unity|three|webgl/.test(key)) icon = Gamepad2;
  else if (/web|react|next|frontend|full.?stack|saas/.test(key)) icon = Globe2;
  else if (/security|auth|devops|cloud/.test(key)) icon = ShieldCheck;
  let hash = 0;
  for (let i = 0; i < project.category_slug.length; i += 1) {
    hash = (hash * 31 + project.category_slug.charCodeAt(i)) >>> 0;
  }
  const palette = CARD_VISUALS[hash % CARD_VISUALS.length];
  return { icon, ...palette };
}

function ProjectCard({
  project,
  index,
  onToggleBookmark,
  bookmarkPending,
}: {
  project: ProjectCardItem;
  index: number;
  onToggleBookmark: (project: ProjectCardItem) => void;
  bookmarkPending: boolean;
}) {
  const visual = projectVisual(project);
  const Icon = visual.icon;
  const technologies = project.technology_slugs;
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
      whileHover={
        prefersReducedMotion ? undefined : { y: -4, transition: { duration: 0.22, ease: EASE_OUT } }
      }
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.3), ease: EASE_OUT }}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`);
      }}
      className="dv-project-card dv-glass group flex flex-col overflow-hidden rounded-2xl p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white transition-transform duration-300 group-hover:scale-105"
          style={{
            backgroundImage: `linear-gradient(135deg, ${visual.from} 0%, ${visual.to} 100%)`,
            boxShadow: `0 12px 26px -12px ${visual.glow}, inset 0 1px 0 rgba(255,255,255,0.35)`,
          }}
        >
          <Icon className="h-5 w-5" strokeWidth={1.9} />
        </span>
        <motion.button
          type="button"
          whileTap={{ scale: 0.86 }}
          disabled={bookmarkPending}
          onClick={() => onToggleBookmark(project)}
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition disabled:opacity-50 ${
            project.is_bookmarked
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--surface-2)]/50 text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
          }`}
          aria-label={project.is_bookmarked ? `Remove ${project.title} bookmark` : `Bookmark ${project.title}`}
          aria-pressed={project.is_bookmarked}
        >
          <Bookmark className={`h-4 w-4 ${project.is_bookmarked ? 'fill-current' : ''}`} />
        </motion.button>
      </div>

      <div className="mt-4 flex items-start justify-between gap-3">
        <h2 className="font-display text-lg font-semibold leading-snug tracking-[-0.01em] text-[var(--text)]">
          {project.title}
        </h2>
        <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-2)]/60 px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
          {project.category_name ?? project.category_slug}
        </span>
      </div>

      <p className="mt-2 line-clamp-2 flex-1 text-sm leading-6 text-[var(--text-muted)]">
        {project.short_description}
      </p>

      <div className="mt-5 grid grid-cols-3 divide-x divide-[var(--border)] border-y border-[var(--border)] py-3">
        <div className="pr-3">
          <p className="text-xs text-[var(--text-muted)]">Steps</p>
          <p className="mt-1 text-sm font-semibold text-[var(--text)]">{project.implementation_steps.length}</p>
        </div>
        <div className="px-3">
          <p className="text-xs text-[var(--text-muted)]">Features</p>
          <p className="mt-1 text-sm font-semibold text-[var(--text)]">{project.core_features.length}</p>
        </div>
        <div className="pl-3">
          <p className="text-xs text-[var(--text-muted)]">Level</p>
          <p className="mt-1 truncate text-sm font-semibold capitalize text-[var(--text)]">
            {project.difficulty.toLowerCase()}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {technologies.slice(0, 2).map((tech) => (
            <span
              key={tech}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/60 px-2 py-1 text-xs font-medium text-[var(--text-secondary)]"
            >
              {tech}
            </span>
          ))}
          {technologies.length > 2 && (
            <span className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/40 px-2 py-1 text-xs font-medium text-[var(--text-muted)]">
              +{technologies.length - 2}
            </span>
          )}
          {technologies.length === 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <Layers className="h-3.5 w-3.5" /> Blueprint
            </span>
          )}
        </div>
        <Link
          href={`/projects/${encodeURIComponent(project.id)}`}
          onClick={() => void recordRecentView('PROJECT', project.id)}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--text)] transition-colors group-hover:text-[var(--accent)]"
        >
          View blueprint
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </div>
    </motion.article>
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
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE_OUT }}
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-medium text-[var(--accent)]">
            <Sparkles className="h-3.5 w-3.5" /> Hands-on blueprints
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--text)]">
            Projects
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-muted)]">
            Explore {metadata.categories.length || 12} curated categories with structured objectives, prerequisites, features, milestones, and linked DevVault learning resources.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="dv-glass inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-medium text-[var(--text-secondary)]">
            <Layers className="h-4 w-4 text-[var(--accent)]" />
            {loading ? 'Loading…' : `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`}
          </span>
          {isAdmin && session && (
            <button
              type="button"
              onClick={() => setShowAdmin((v) => !v)}
              className="dv-gradient-primary dv-shine tactile-btn inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold"
            >
              <ShieldCheck className="h-4 w-4" /> {showAdmin ? 'Hide management' : 'Manage projects'}
            </button>
          )}
        </div>
      </motion.section>

      {showAdmin && isAdmin && session && (
        <ProjectsAdminPanel
          accessToken={session.accessToken}
          metadata={metadata}
          onChanged={() => setReloadKey((k) => k + 1)}
          notify={notify}
        />
      )}

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.06, ease: EASE_OUT }}
        className="dv-glass rounded-2xl p-3 shadow-card sm:p-4"
      >
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={filters.query ?? ''}
              onChange={(event) => setFilters((current) => ({ ...current, query: event.target.value }))}
              placeholder="Search projects by name…"
              aria-label="Search projects"
              className="input-shell h-10 rounded-xl pl-10"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-xs">
              <span className="text-[var(--text-muted)]">Category</span>
              <select
                value={filters.category ?? ''}
                onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value }))}
                aria-label="Filter by category"
                className="max-w-[130px] bg-transparent text-xs font-semibold text-[var(--text)] outline-none"
              >
                <option value="">All</option>
                {metadata.categories.map((category) => (
                  <option key={category.slug} value={category.slug}>{category.name}</option>
                ))}
              </select>
            </label>
            <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-xs">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <select
                value={filters.difficulty ?? ''}
                onChange={(event) => setFilters((current) => ({ ...current, difficulty: event.target.value as ProjectDifficulty | '' }))}
                aria-label="Filter by difficulty"
                className="bg-transparent text-xs font-semibold text-[var(--text)] outline-none"
              >
                {DIFFICULTIES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-xs">
              <select
                value={filters.technology ?? ''}
                onChange={(event) => setFilters((current) => ({ ...current, technology: event.target.value }))}
                aria-label="Filter by technology"
                className="bg-transparent text-xs font-semibold text-[var(--text)] outline-none"
              >
                <option value="">All technologies</option>
                {metadata.technologies.map((tech) => <option key={tech.slug} value={tech.slug}>{tech.name}</option>)}
              </select>
            </label>
            <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-xs">
              <span className="text-[var(--text-muted)]">Sort by</span>
              <select
                value={filters.sort ?? 'updated'}
                onChange={(event) => setFilters((current) => ({ ...current, sort: event.target.value as ProjectSort }))}
                aria-label="Sort projects"
                className="bg-transparent text-xs font-semibold text-[var(--text)] outline-none"
              >
                {SORTS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
              >
                <FilterX className="h-4 w-4" /> Clear
              </button>
            )}
          </div>
        </div>
      </motion.section>

      {error ? (
        <div className="dv-glass rounded-2xl p-8 text-center">
          <p className="font-display text-lg font-semibold text-[var(--text)]">Could not load projects</p>
          <p className="mt-2 text-sm text-[var(--text-muted)]">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="dv-gradient-primary mt-4 inline-flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-semibold"
          >
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading projects">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} aria-hidden="true" className="dv-glass rounded-2xl p-5">
              <div className="skeleton h-11 w-11 rounded-xl" />
              <div className="mt-4 flex items-center justify-between gap-3">
                <div className="skeleton h-5 w-1/2 rounded-md" />
                <div className="skeleton h-6 w-16 rounded-full" />
              </div>
              <div className="skeleton mt-3 h-4 w-full rounded-md" />
              <div className="skeleton mt-2 h-4 w-2/3 rounded-md" />
              <div className="mt-5 grid grid-cols-3 gap-3 border-y border-[var(--border)] py-3">
                <div className="skeleton h-8 rounded-md" />
                <div className="skeleton h-8 rounded-md" />
                <div className="skeleton h-8 rounded-md" />
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div className="skeleton h-6 w-24 rounded-lg" />
                <div className="skeleton h-4 w-24 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No projects match your filters"
          description="Try a different search or clear filters to see all published blueprints."
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="dv-gradient-primary inline-flex h-10 items-center rounded-xl px-5 text-sm font-semibold"
              >
                Clear filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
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
