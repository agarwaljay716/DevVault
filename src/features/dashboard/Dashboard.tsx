'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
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
      <div className="skeleton h-44 rounded-[28px]" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="skeleton h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="skeleton h-72 rounded-[24px]" />
        <div className="skeleton h-72 rounded-[24px]" />
      </div>
      <div className="skeleton h-64 rounded-[24px]" />
    </div>
  );
}

function EmptyState({ title, description, href, action }: { title: string; description: string; href: string; action: string }) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-[#D1D5DB] p-5 dark:border-[#343B45] sm:flex-row sm:items-center">
      <div>
        <p className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">{description}</p>
      </div>
      <Link href={href} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-4 py-2 text-xs font-semibold text-[#0F1115] transition hover:bg-[#F3F4F6] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#F3F4F6] dark:hover:bg-[#2A2F36]">
        {action} <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

function SectionHeader({ icon: Icon, title, subtitle, href, linkLabel }: {
  icon: typeof Layers;
  title: string;
  subtitle: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D1D5DB] bg-white text-[#0F1115] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#F3F4F6]">
          <Icon className="h-4.5 w-4.5" />
        </span>
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">{title}</h2>
          <p className="mt-0.5 text-xs text-[#4B5563] dark:text-[#9CA3AF]">{subtitle}</p>
        </div>
      </div>
      {href && linkLabel && (
        <Link href={href} className="inline-flex items-center gap-1 text-xs font-semibold text-[#2A2F36] transition hover:text-[#0F1115] dark:text-[#D1D5DB] dark:hover:text-white">
          {linkLabel} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

function StatCard({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Layers }) {
  return (
    <div className="rounded-2xl border border-[#D5DAE0] bg-[#FAFBFC] p-4 dark:border-[#343B45] dark:bg-[#171A1F]">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4B5563] dark:text-[#9CA3AF]">{label}</span>
        <Icon className="h-4 w-4 text-[#4B5563] dark:text-[#9CA3AF]" />
      </div>
      <p className="mt-3 font-display text-3xl font-bold tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">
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
      className="group flex items-center justify-between gap-4 rounded-xl border border-[#D5DAE0]/80 bg-white px-4 py-3 transition hover:border-[#9CA3AF] dark:border-[#2A2F36] dark:bg-[#1A1E24] dark:hover:border-[#4B5563]"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{entry.title}</p>
        <p className="mt-0.5 truncate text-xs text-[#4B5563] dark:text-[#9CA3AF]">
          {entry.subtitle || entry.metric}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {badge && (
          <span className="rounded-full border border-[#D1D5DB] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#2A2F36] dark:border-[#343B45] dark:text-[#D1D5DB]">
            {badge}
          </span>
        )}
        <ArrowRight className="h-4 w-4 text-[#9CA3AF] transition group-hover:translate-x-0.5 group-hover:text-[#0F1115] dark:group-hover:text-[#F3F4F6]" />
      </div>
    </Link>
  );
}

function RoadmapCard({ roadmap }: { roadmap: RoadmapProgressSummary }) {
  return (
    <div className="rounded-2xl border border-[#D5DAE0] bg-[#FAFBFC] p-5 dark:border-[#343B45] dark:bg-[#171A1F]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{roadmap.name}</h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            {roadmap.nextStageTitle ? `Next: ${roadmap.nextStageTitle}` : roadmap.tagline}
          </p>
        </div>
        <span className="shrink-0 font-display text-2xl font-bold tabular-nums text-[#0F1115] dark:text-[#F3F4F6]">
          {roadmap.completionPercent}%
        </span>
      </div>
      <div
        className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB] dark:bg-[#2A2F36]"
        role="progressbar"
        aria-valuenow={roadmap.completionPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${roadmap.name} completion`}
      >
        <div className="h-full rounded-full bg-[#0F1115] transition-all dark:bg-[#F3F4F6]" style={{ width: `${roadmap.completionPercent}%` }} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
        <span>
          {roadmap.completedTopics} of {roadmap.totalTopics} topics complete · {roadmap.remainingTopics} remaining
        </span>
        <Link
          href={`/roadmaps/${encodeURIComponent(roadmap.id)}`}
          className="inline-flex items-center gap-1 font-semibold text-[#0F1115] transition hover:gap-2 dark:text-[#F3F4F6]"
        >
          Continue Learning <ArrowRight className="h-3.5 w-3.5" />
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

  if (sessionLoading || (session && loading && !data)) return <PanelSkeleton />;

  if (!session) {
    return (
      <div className="mx-auto max-w-xl rounded-[28px] border border-[#D5DAE0] bg-[#FAFBFC] px-6 py-12 text-center dark:border-[#343B45] dark:bg-[#171A1F] sm:px-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D1D5DB] bg-white text-[#0F1115] dark:border-[#343B45] dark:bg-[#1F252C] dark:text-[#F3F4F6]">
          <LockKeyhole className="h-6 w-6" />
        </span>
        <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">
          Your personal dashboard
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
          Sign in to see your real learning progress, saved resources and books, recently viewed items, collections, and saved projects. Guest data stays local and is never mixed into your account stats.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => openAuth('signin')}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0F1115] px-6 text-sm font-semibold text-[#F3F4F6] transition hover:bg-[#2A2F36] dark:bg-[#F3F4F6] dark:text-[#0F1115] dark:hover:bg-white"
          >
            Sign in <ArrowRight className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => openAuth('signup')} className="inline-flex h-11 items-center rounded-full border border-[#9CA3AF] px-6 text-sm font-semibold text-[#0F1115] transition hover:bg-white dark:border-[#4B5563] dark:text-[#F3F4F6] dark:hover:bg-white/[0.04]">
            Create account
          </button>
        </div>
        <p className="mt-6 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
          Just browsing? <Link href="/#top" className="font-semibold underline underline-offset-4">Explore the public catalog</Link>
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl rounded-[24px] border border-[#D5DAE0] bg-[#FAFBFC] p-8 text-center dark:border-[#343B45] dark:bg-[#171A1F]">
        <p className="font-display text-xl font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Could not load your dashboard</p>
        <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{error ?? 'Please try again.'}</p>
        <button
          type="button"
          onClick={() => { notify('Retrying…', undefined, 'info'); setReloadKey((k) => k + 1); }}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-[#0F1115] px-5 text-sm font-semibold text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]"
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
      <section className="rounded-[28px] border border-[#D5DAE0] bg-[#FAFBFC] p-6 dark:border-[#343B45] dark:bg-[linear-gradient(180deg,#1A1E24_0%,#12151A_100%)] sm:p-9">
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
              <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#4B5563] dark:text-[#9CA3AF]">
                <CalendarDays className="h-3.5 w-3.5" /> {formatToday()}
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-[#0F1115] dark:text-[#F3F4F6] sm:text-4xl">
                {greeting()}, {name}
              </h1>
              <p className="mt-1.5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
                {session.user.focusRole} · {session.user.skillLevel === 'Not sure yet' ? 'Skill level not set' : `${session.user.skillLevel} track`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/#explorer" className="inline-flex h-10 items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-4 text-xs font-semibold text-[#0F1115] transition hover:bg-[#F3F4F6] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#F3F4F6] dark:hover:bg-[#2A2F36]">
              <Compass className="h-3.5 w-3.5" /> Explore
            </Link>
            <Link href="/collections" className="inline-flex h-10 items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-4 text-xs font-semibold text-[#0F1115] transition hover:bg-[#F3F4F6] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#F3F4F6] dark:hover:bg-[#2A2F36]">
              <FolderHeart className="h-3.5 w-3.5" /> Collections
            </Link>
            <Link href="/projects" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0F1115] px-4 text-xs font-semibold text-[#F3F4F6] transition hover:bg-[#2A2F36] dark:bg-[#F3F4F6] dark:text-[#0F1115] dark:hover:bg-white">
              <Sparkles className="h-3.5 w-3.5" /> Project Hub
            </Link>
          </div>
        </div>
      </section>

      {/* Activity overview */}
      <section>
        <SectionHeader icon={Target} title="Activity overview" subtitle="Live counts calculated from your authenticated data only." />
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
          <SectionHeader icon={Route} title="Learning progress" subtitle="Track roadmap completion and pick up where you left off." href="/#roadmaps" linkLabel="All roadmaps" />
          {activeRoadmaps.length > 0 ? (
            <div className="space-y-3">
              {activeRoadmaps.map((roadmap) => <RoadmapCard key={roadmap.id} roadmap={roadmap} />)}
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
          <SectionHeader icon={Bookmark} title="Saved resources & books" subtitle="Your bookmarked catalog items and reading status." href="/#explorer" linkLabel="Explore more" />
          <div className="space-y-5">
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4B5563] dark:text-[#9CA3AF]">Resources ({data.savedResources.length})</p>
              {data.savedResources.length > 0 ? (
                <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                  {data.savedResources.map((entry) => <CatalogRow key={entry.id} entry={entry} badge={entry.badge} />)}
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-[#D1D5DB] p-4 text-xs text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]">
                  No saved resources yet. Bookmark anything from the catalog to see it here.
                </p>
              )}
            </div>
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4B5563] dark:text-[#9CA3AF]">Books ({data.savedBooks.length})</p>
              {data.savedBooks.length > 0 ? (
                <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                  {data.savedBooks.map((entry) => (
                    <CatalogRow key={entry.id} entry={entry} badge={STATUS_LABELS[data.bookStatuses[entry.id] ?? 'NOT_STARTED']} />
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-[#D1D5DB] p-4 text-xs text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]">
                  No saved books yet. Save a book or set a reading status in the Books library.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Recently viewed */}
      <section>
        <SectionHeader icon={Clock3} title="Recently viewed" subtitle="Resources, books, and projects you opened, most recent first." />
        {data.recentViews.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {data.recentViews.map((view) => (
              <Link
                key={`${view.item_type}:${view.item_id}`}
                href={view.href}
                onClick={() => void recordRecentView(view.item_type, view.item_id)}
                className="group flex items-center justify-between gap-3 rounded-xl border border-[#D5DAE0]/80 bg-white px-4 py-3 transition hover:border-[#9CA3AF] dark:border-[#2A2F36] dark:bg-[#171A1F] dark:hover:border-[#4B5563]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{view.title}</p>
                  <p className="mt-0.5 truncate text-xs text-[#4B5563] dark:text-[#9CA3AF]">{view.subtitle}</p>
                </div>
                <span className="shrink-0 rounded-full border border-[#D1D5DB] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]">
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

      {/* Phase 3 tools */}
      <section>
        <SectionHeader icon={Sparkles} title="AI & Career tools" subtitle="New Phase 3 modules for planning, building, and career growth." />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { href: '/ai/learning-assistant', title: 'AI Learning Assistant', desc: 'Get a practical plan from real resources.' },
            { href: '/ai/project-generator', title: 'AI Project Generator', desc: 'Generate a structured project blueprint.' },
            { href: '/career/skill-gap', title: 'Skill Gap Analyzer', desc: 'See missing skills and next steps.' },
            { href: '/showcase', title: 'Project Showcase', desc: 'Share and discover community projects.' },
            { href: '/career/dsa', title: 'DSA Tracker', desc: 'Track core data structures topics.' },
            { href: '/career/interview', title: 'Interview Prep', desc: 'Practice original interview questions.' },
            { href: '/career/resume', title: 'Resume Builder', desc: 'Build a private resume and export PDF.' },
            { href: '/career/opportunities', title: 'Opportunities', desc: 'Browse verified programs and internships.' },
          ].map((item) => (
            <Link key={item.href} href={item.href} className="rounded-2xl border border-[#D5DAE0] bg-[#FAFBFC] p-4 transition hover:border-[#9CA3AF] dark:border-[#343B45] dark:bg-[#171A1F] dark:hover:border-[#4B5563]">
              <p className="text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{item.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">{item.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Collections and saved projects */}
      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <SectionHeader icon={FolderHeart} title="Your collections" subtitle="Curated groups of resources and books." href="/collections" linkLabel="Manage collections" />
          {data.collections.length > 0 ? (
            <div className="space-y-2">
              {data.collections.slice(0, 5).map((collection) => (
                <Link
                  key={collection.id}
                  href={`/collections?collection=${encodeURIComponent(collection.id)}`}
                  className="flex items-center justify-between gap-4 rounded-xl border border-[#D5DAE0]/80 bg-white px-4 py-3 transition hover:border-[#9CA3AF] dark:border-[#2A2F36] dark:bg-[#171A1F] dark:hover:border-[#4B5563]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{collection.name}</p>
                    <p className="mt-0.5 truncate text-xs text-[#4B5563] dark:text-[#9CA3AF]">{collection.description || 'No description'}</p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-[#4B5563] dark:text-[#9CA3AF]">
                    {collection.item_count} {collection.item_count === 1 ? 'item' : 'items'}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="No collections yet" description="Create your first collection to organize resources and books." href="/collections" action="Create collection" />
          )}
        </section>

        <section>
          <SectionHeader icon={Layers} title="Saved projects" subtitle="Project ideas you bookmarked in the Project Hub." href="/projects" linkLabel="Project Hub" />
          {data.savedProjects.length > 0 ? (
            <div className="space-y-2">
              {data.savedProjects.slice(0, 5).map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${encodeURIComponent(project.id)}`}
                  onClick={() => void recordRecentView('PROJECT', project.id)}
                  className="flex items-center justify-between gap-4 rounded-xl border border-[#D5DAE0]/80 bg-white px-4 py-3 transition hover:border-[#9CA3AF] dark:border-[#2A2F36] dark:bg-[#171A1F] dark:hover:border-[#4B5563]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{project.title}</p>
                    <p className="mt-0.5 truncate text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                      {project.category_name ?? project.category_slug} · {project.difficulty.toLowerCase()}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#9CA3AF]" />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="No saved projects yet" description="Bookmark project ideas to build a shortlist for your next build." href="/projects" action="Browse projects" />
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
