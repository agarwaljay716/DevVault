'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  CalendarDays,
  Clock3,
  Compass,
  FolderHeart,
  Layers,
  ListChecks,
  LockKeyhole,
  RefreshCw,
  Route,
  Sparkles,
  Target,
} from 'lucide-react';
import { OdometerNumber } from '@/components/common/OdometerNumber';
import { Phase2Shell, usePhase2, userDisplayName } from '@/components/layout/Phase2Shell';
import { INITIAL_RESOURCES } from '@/data/resources';
import { loadDashboardData } from '@/lib/dashboard';
import { catalogEntryHref, phase2ErrorMessage, recordRecentView } from '@/lib/phase2-data';
import { BookReadingStatus } from '@/types/devvault';
import { CatalogEntry, DashboardData, RoadmapProgressSummary } from '@/types/phase2';

const STATUS_LABELS: Record<BookReadingStatus, string> = {
  NOT_STARTED: 'Not started',
  CURRENTLY_READING: 'Reading',
  COMPLETED: 'Completed',
};

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function formatToday(): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());
}

function PanelSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading dashboard">
      <div className="skeleton h-40 rounded-2xl" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="skeleton h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="skeleton h-72 rounded-2xl" />
        <div className="skeleton h-72 rounded-2xl" />
      </div>
    </div>
  );
}

function EmptyState({ title, description, href, action }: { title: string; description: string; href: string; action: string }) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center">
      <div>
        <p className="text-sm font-semibold text-[var(--text)]">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{description}</p>
      </div>
      <Link
        href={href}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--border-strong)]"
      >
        {action} <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  subtitle,
  href,
  linkLabel,
}: {
  icon: typeof Layers;
  title: string;
  subtitle: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-[var(--text)]">{title}</h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">{subtitle}</p>
        </div>
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] transition hover:underline"
        >
          {linkLabel} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

function StatCard({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Layers }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-card transition hover:border-[var(--border-strong)]">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">{label}</span>
        <Icon className="h-4 w-4 text-[var(--accent)]" />
      </div>
      <p className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--text)]">
        <OdometerNumber value={value} />
      </p>
    </div>
  );
}

function CatalogRow({ entry, badge }: { entry: CatalogEntry; badge?: string }) {
  return (
    <Link
      href={catalogEntryHref(entry)}
      onClick={() => void recordRecentView(entry.type === 'BOOK' ? 'BOOK' : 'RESOURCE', entry.id)}
      className="group flex items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 transition hover:border-[var(--border-strong)]"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">
          {entry.title}
        </p>
        <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{entry.subtitle || entry.metric}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {badge && (
          <span className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {badge}
          </span>
        )}
        <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--text)]" />
      </div>
    </Link>
  );
}

function RoadmapCard({ roadmap }: { roadmap: RoadmapProgressSummary }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-card">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-display text-base font-bold text-[var(--text)]">{roadmap.name}</h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
            {roadmap.nextStageTitle ? `Next: ${roadmap.nextStageTitle}` : roadmap.tagline}
          </p>
        </div>
        <span className="shrink-0 font-display text-2xl font-bold tabular-nums text-[var(--accent)]">
          {roadmap.completionPercent}%
        </span>
      </div>
      <div
        className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]"
        role="progressbar"
        aria-valuenow={roadmap.completionPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${roadmap.name} completion`}
      >
        <div
          className="h-full rounded-full bg-[var(--accent)] transition-all"
          style={{ width: `${roadmap.completionPercent}%` }}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span>
          {roadmap.completedTopics} of {roadmap.totalTopics} topics complete · {roadmap.remainingTopics} remaining
        </span>
        <Link
          href={`/roadmaps/${encodeURIComponent(roadmap.id)}`}
          className="inline-flex items-center gap-1 font-semibold text-[var(--text)] transition hover:text-[var(--accent)]"
        >
          Continue <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

function DashboardContent() {
  const { session, sessionLoading, openAuth, notify } = usePhase2();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    if (!session) {
      setData(null);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setData(await loadDashboardData(session.user.id));
    } catch (err) {
      setError(phase2ErrorMessage(err));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (!sessionLoading) void load();
  }, [load, sessionLoading, reloadKey]);

  const recommended = useMemo(() => {
    if (!session || !data) return [];
    const savedSet = new Set([
      ...data.savedResources.map((r) => r.id),
      ...data.savedBooks.map((b) => b.id),
    ]);
    const roleLower = session.user.focusRole.toLowerCase();
    const skill = session.user.skillLevel;
    return INITIAL_RESOURCES.filter((item) => !savedSet.has(item.id))
      .sort((a, b) => {
        const aLevel = skill !== 'Not sure yet' && a.level === skill ? 2 : 0;
        const bLevel = skill !== 'Not sure yet' && b.level === skill ? 2 : 0;
        const aRole = roleLower.split(/\W+/).some((w) => w.length > 2 && `${a.title} ${a.language} ${a.tags.join(' ')}`.toLowerCase().includes(w)) ? 1 : 0;
        const bRole = roleLower.split(/\W+/).some((w) => w.length > 2 && `${b.title} ${b.language} ${b.tags.join(' ')}`.toLowerCase().includes(w)) ? 1 : 0;
        return bLevel + bRole - (aLevel + aRole) || Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      })
      .slice(0, 4);
  }, [session, data]);

  if (sessionLoading || (session && loading && !data)) return <PanelSkeleton />;

  if (!session) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center shadow-card sm:px-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent)]">
          <LockKeyhole className="h-6 w-6" />
        </span>
        <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-[var(--text)]">
          Your personal dashboard
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
          Sign in to see your real learning progress, saved resources and books, recently viewed items, collections, and saved projects.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => openAuth('signin')}
            className="tactile-btn inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-fg)] hover:opacity-90"
          >
            Sign in <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => openAuth('signup')}
            className="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-2)]"
          >
            Create account
          </button>
        </div>
        <p className="mt-6 text-xs text-[var(--text-muted)]">
          Just browsing?{' '}
          <Link href="/#top" className="font-semibold text-[var(--accent)] hover:underline">
            Explore the public catalog
          </Link>
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <p className="font-display text-xl font-semibold text-[var(--text)]">Could not load your dashboard</p>
        <p className="mt-2 text-sm text-[var(--text-muted)]">{error ?? 'Please try again.'}</p>
        <button
          type="button"
          onClick={() => {
            notify('Retrying…', undefined, 'info');
            setReloadKey((k) => k + 1);
          }}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-fg)]"
        >
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      </div>
    );
  }

  const activeRoadmaps = data.roadmapProgress.filter((roadmap) => roadmap.completionPercent > 0).slice(0, 4);
  const name = userDisplayName(session.user);

  return (
    <div className="space-y-10">
      {/* Welcome */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-card sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            {session.user.avatarUrl ? (
              <img src={session.user.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-14 w-14 rounded-2xl object-cover" />
            ) : (
              <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-white ${session.user.avatarColor}`}>
                {name.slice(0, 2).toUpperCase()}
              </span>
            )}
            <div>
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                <CalendarDays className="h-3.5 w-3.5 text-[var(--accent)]" /> {formatToday()}
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text)] sm:text-4xl">
                {greeting()}, {name}
              </h1>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                {session.user.focusRole} ·{' '}
                {session.user.skillLevel === 'Not sure yet' ? 'Skill level not set' : `${session.user.skillLevel} track`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/#explorer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--surface-2)]"
            >
              <Compass className="h-3.5 w-3.5 text-[var(--accent)]" /> Explore
            </Link>
            <Link
              href="/collections"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--surface-2)]"
            >
              <FolderHeart className="h-3.5 w-3.5 text-[var(--accent)]" /> Collections
            </Link>
            <Link
              href="/projects"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3.5 text-xs font-semibold text-[var(--primary-fg)] transition hover:opacity-90"
            >
              <Sparkles className="h-3.5 w-3.5" /> Project Hub
            </Link>
          </div>
        </div>
      </section>

      {/* Activity overview */}
      <section>
        <SectionHeader
          icon={Target}
          title="Activity overview"
          subtitle="Live counts calculated from your authenticated data only."
        />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
          <StatCard label="Bookmarks" value={data.stats.bookmarks} icon={Bookmark} />
          <StatCard label="Saved books" value={data.stats.savedBooks} icon={BookOpen} />
          <StatCard label="Active roadmaps" value={data.stats.activeRoadmaps} icon={Route} />
          <StatCard label="Completed topics" value={data.stats.completedTopics} icon={ListChecks} />
          <StatCard label="Collections" value={data.stats.collections} icon={FolderHeart} />
          <StatCard label="Saved projects" value={data.stats.savedProjects} icon={Layers} />
        </div>
      </section>

      <div className="grid gap-8 xl:grid-cols-2">
        {/* Learning progress */}
        <section>
          <SectionHeader
            icon={Route}
            title="Learning progress"
            subtitle="Track roadmap completion and pick up where you left off."
            href="/#roadmaps"
            linkLabel="All roadmaps"
          />
          {activeRoadmaps.length > 0 ? (
            <div className="space-y-3">
              {activeRoadmaps.map((roadmap) => (
                <RoadmapCard key={roadmap.id} roadmap={roadmap} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No roadmap progress yet"
              description="Complete your first roadmap topic or stage and your real completion percentage will appear here."
              href="/#roadmaps"
              action="Browse roadmaps"
            />
          )}
        </section>

        {/* Saved resources & books */}
        <section>
          <SectionHeader
            icon={Bookmark}
            title="Saved resources & books"
            subtitle="Your bookmarked catalog items and reading status."
            href="/#explorer"
            linkLabel="Explore more"
          />
          <div className="space-y-5">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Resources ({data.savedResources.length})
              </p>
              {data.savedResources.length > 0 ? (
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {data.savedResources.map((entry) => (
                    <CatalogRow key={entry.id} entry={entry} badge={entry.badge} />
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-[var(--border-strong)] p-4 text-xs text-[var(--text-muted)]">
                  No saved resources yet. Bookmark anything from the catalog to see it here.
                </p>
              )}
            </div>
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Books ({data.savedBooks.length})
              </p>
              {data.savedBooks.length > 0 ? (
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {data.savedBooks.map((entry) => (
                    <CatalogRow
                      key={entry.id}
                      entry={entry}
                      badge={STATUS_LABELS[data.bookStatuses[entry.id] ?? 'NOT_STARTED']}
                    />
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-[var(--border-strong)] p-4 text-xs text-[var(--text-muted)]">
                  No saved books yet. Save a book or set a reading status in the Books library.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Recommended for your focus */}
      {recommended.length > 0 && (
        <section>
          <SectionHeader
            icon={Sparkles}
            title="Recommended for your track"
            subtitle={`Curated matches for ${session.user.focusRole} (${session.user.skillLevel}).`}
            href="/#explorer"
            linkLabel="Full catalog"
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recommended.map((item) => (
              <Link
                key={item.id}
                href={`/resources/${encodeURIComponent(item.id)}`}
                className="group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-card transition hover:border-[var(--border-strong)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      {item.language}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)] group-hover:text-[var(--text)]" />
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">
                    {item.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">{item.subtitle}</p>
                </div>
                <p className="mt-3 text-[11px] font-medium text-[var(--text-muted)]">{item.level}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recently viewed */}
      <section>
        <SectionHeader
          icon={Clock3}
          title="Recently viewed"
          subtitle="Resources, books, and projects you opened, most recent first."
        />
        {data.recentViews.length > 0 ? (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {data.recentViews.map((view) => (
              <Link
                key={`${view.item_type}:${view.item_id}`}
                href={view.href}
                onClick={() => void recordRecentView(view.item_type, view.item_id)}
                className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 transition hover:border-[var(--border-strong)]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">
                    {view.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{view.subtitle}</p>
                </div>
                <span className="shrink-0 rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {view.item_type === 'PROJECT' ? 'Project' : view.item_type === 'BOOK' ? 'Book' : 'Resource'}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Nothing viewed yet"
            description="Open a resource, book, or project and it will be recorded here for your signed-in account."
            href="/#top"
            action="Start exploring"
          />
        )}
      </section>

      {/* Career & community tools */}
      <section>
        <SectionHeader
          icon={Sparkles}
          title="Career & community tools"
          subtitle="Plan your learning, track progress, and connect with developers."
        />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { href: '/showcase', title: 'Project Showcase', desc: 'Share and discover community projects.' },
            { href: '/career/dsa', title: 'DSA Tracker', desc: 'Track core data structures topics.' },
            { href: '/career/interview', title: 'Interview Prep', desc: 'Practice original interview questions.' },
            { href: '/career/resume', title: 'Resume Builder', desc: 'Build a private resume and export PDF.' },
            { href: '/career/opportunities', title: 'Opportunities', desc: 'Browse verified programs and internships.' },
            { href: '/discussions', title: 'Discussions', desc: 'Ask questions and learn with the community.' },
            { href: '/profile', title: 'Developer Profile', desc: 'Manage your public developer identity.' },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-card transition hover:border-[var(--border-strong)]"
            >
              <p className="text-sm font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">{item.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{item.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Collections and saved projects */}
      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <SectionHeader
            icon={FolderHeart}
            title="Your collections"
            subtitle="Curated groups of resources and books."
            href="/collections"
            linkLabel="Manage collections"
          />
          {data.collections.length > 0 ? (
            <div className="space-y-2">
              {data.collections.slice(0, 5).map((collection) => (
                <Link
                  key={collection.id}
                  href={`/collections?collection=${encodeURIComponent(collection.id)}`}
                  className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 transition hover:border-[var(--border-strong)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text)]">{collection.name}</p>
                    <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                      {collection.description || 'No description'}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-[var(--text-muted)]">
                    {collection.item_count} {collection.item_count === 1 ? 'item' : 'items'}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No collections yet"
              description="Create your first collection to organize resources and books."
              href="/collections"
              action="Create collection"
            />
          )}
        </section>

        <section>
          <SectionHeader
            icon={Layers}
            title="Saved projects"
            subtitle="Project ideas you bookmarked in the Project Hub."
            href="/projects"
            linkLabel="Project Hub"
          />
          {data.savedProjects.length > 0 ? (
            <div className="space-y-2">
              {data.savedProjects.slice(0, 5).map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${encodeURIComponent(project.id)}`}
                  onClick={() => void recordRecentView('PROJECT', project.id)}
                  className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 transition hover:border-[var(--border-strong)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text)]">{project.title}</p>
                    <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                      {project.category_name ?? project.category_slug} · {project.difficulty.toLowerCase()}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No saved projects yet"
              description="Bookmark project ideas to build a shortlist for your next build."
              href="/projects"
              action="Browse projects"
            />
          )}
        </section>
      </div>
    </div>
  );
}

export function Dashboard() {
  return (
    <Phase2Shell active="dashboard">
      <DashboardContent />
    </Phase2Shell>
  );
}
