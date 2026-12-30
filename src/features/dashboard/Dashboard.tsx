"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bell,
  BookOpen,
  Bookmark,
  BriefcaseBusiness,
  ChevronDown,
  ChevronRight,
  Database,
  FileText,
  FolderKanban,
  Globe2,
  LayoutDashboard,
  LifeBuoy,
  LockKeyhole,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { Phase2Shell, usePhase2, userDisplayName } from "@/components/layout/Phase2Shell";
import { loadDashboardData } from "@/lib/dashboard";
import { phase2ErrorMessage } from "@/lib/phase2-data";
import { DashboardData } from "@/types/phase2";

type NavGroup = { label: string; items: { label: string; href: string; icon: typeof LayoutDashboard }[] };
const navGroups: NavGroup[] = [
  { label: "LEARN", items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }, { label: "Resources", href: "/#explorer", icon: Database }, { label: "Courses & docs", href: "/#explorer", icon: BookOpen }, { label: "PDF books", href: "/#books", icon: BookOpen }, { label: "Roadmaps", href: "/#roadmaps", icon: BarChart3 }] },
  { label: "BUILD", items: [{ label: "Projects", href: "/projects", icon: FolderKanban }, { label: "Collections", href: "/collections", icon: FolderKanban }] },
  { label: "CAREER", items: [{ label: "DSA tracker", href: "/career/dsa", icon: BriefcaseBusiness }, { label: "Interview prep", href: "/career/interview", icon: Sparkles }, { label: "Resume builder", href: "/career/resume", icon: FileText }] },
  { label: "COMMUNITY", items: [{ label: "Discussions", href: "/discussions", icon: Users }, { label: "Showcase", href: "/showcase", icon: Globe2 }] },
];

function sum(nums: number[]) { return nums.reduce((a, b) => a + b, 0); }

function StatCard({ icon: Icon, iconClass, value, label, delta }: { icon: typeof Users; iconClass: string; value: string; label: string; delta: string }) {
  return (
    <motion.article initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[0_4px_14px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconClass}`}><Icon className="h-[18px] w-[18px]" /></span>
        <span className="rounded-full bg-[var(--surface-2)] px-2 py-1 text-[10px] font-medium text-[var(--text-muted)]">{delta}</span>
      </div>
      <div className="mt-4">
        <p className="text-[28px] font-semibold leading-none tracking-[-0.03em] text-[var(--text)]">{value}</p>
        <p className="mt-2 text-[12px] font-medium text-[var(--text-muted)]">{label}</p>
      </div>
    </motion.article>
  );
}function BarChart({ values, labels, highlightIndex, valueSuffix = '' }: { values: number[]; labels: string[]; highlightIndex: number; valueSuffix?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...values);
  const active = hover ?? highlightIndex;
  return (
    <div className="mt-6 flex h-[240px] gap-3">
      <div className="flex w-8 shrink-0 flex-col justify-between pb-7 text-right text-[10px] text-[var(--text-muted)]">
        <span>{max}</span><span>{Math.round(max * 0.75)}</span><span>{Math.round(max * 0.5)}</span><span>{Math.round(max * 0.25)}</span><span>0</span>
      </div>
      <div className="relative flex flex-1 items-end justify-around gap-2 px-1">
        <div className="pointer-events-none absolute inset-x-0 bottom-7 top-0 flex flex-col justify-between">
          {[0, 1, 2, 3, 4].map((i) => <div key={i} className="border-t border-dashed border-[var(--border)]/80" />)}
        </div>
        {values.map((value, index) => {
          const pct = Math.max(4, (value / max) * 100);
          const isActive = index === active;
          return (
            <div key={`${labels[index]}-${index}`} className="relative z-[1] flex h-full flex-1 flex-col items-center justify-end gap-2" onMouseEnter={() => setHover(index)} onMouseLeave={() => setHover(null)}>
              <AnimatePresence>
                {isActive && (
                  <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[10px] font-medium text-[var(--text)] shadow-lg">
                    {value}{valueSuffix}
                  </motion.div>
                )}
              </AnimatePresence>
              <motion.div initial={{ height: 0 }} animate={{ height: `${pct}%` }} transition={{ duration: 0.55, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }} className={`w-full max-w-[42px] rounded-t-lg rounded-b-[4px] transition-colors duration-200 ${isActive ? 'bg-[var(--primary)] shadow-[0_6px_14px_rgba(0,0,0,0.08)]' : 'bg-[var(--primary)]/20 hover:bg-[var(--primary)]/40'}`} />
              <span className={`h-5 text-[10px] ${isActive ? 'font-medium text-[var(--text)]' : 'text-[var(--text-muted)]'}`}>{labels[index]}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
function DonutChart({ segments }: { segments: { label: string; value: number; color: string }[] }) {
  const total = Math.max(1, sum(segments.map((s) => s.value)));
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="flex flex-col items-center">
      <div className="relative mt-2 grid place-items-center">
        <svg width="160" height="160" viewBox="0 0 160 160" className="-rotate-90">
          <circle cx="80" cy="80" r={radius} fill="none" stroke="var(--surface-2)" strokeWidth="16" />
          {segments.map((seg) => {
            const frac = seg.value / total;
            const dash = frac * circumference;
            const gap = circumference - dash;
            const node = <circle key={seg.label} cx="80" cy="80" r={radius} fill="none" stroke={seg.color} strokeWidth="16" strokeDasharray={`${dash} ${gap}`} strokeDashoffset={-offset} strokeLinecap="butt" />;
            offset += dash;
            return node;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tracking-[-0.03em] text-[var(--text)]">{sum(segments.map((s) => s.value))}</span>
          <span className="text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">Total</span>
        </div>
      </div>
      <div className="mt-5 w-full space-y-2.5">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div key={seg.label} className="flex items-center gap-2.5 text-[12px]">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: seg.color }} />
              <span className="flex-1 text-[var(--text-secondary)]">{seg.label}</span>
              <span className="font-medium tabular-nums text-[var(--text)]">{pct}%</span>
              <span className="w-7 text-right tabular-nums text-[var(--text-muted)]">{seg.value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
function DashboardSidebar({ name, avatarUrl, mobileOpen, collapsed, onClose, onToggleCollapse }: { name: string; avatarUrl?: string | null; mobileOpen: boolean; collapsed: boolean; onClose: () => void; onToggleCollapse: () => void }) {
  const { signOut } = usePhase2();
  const [profileOpen, setProfileOpen] = useState(false);
  return (
    <motion.aside initial={false} animate={{ width: collapsed ? 84 : 260 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className={`relative z-30 flex min-h-full shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] ${mobileOpen ? 'fixed inset-y-0 left-0 z-50 flex w-[280px] shadow-2xl' : 'hidden lg:flex'} ${collapsed ? 'overflow-x-hidden' : ''}`}>
      <div className={`flex items-center ${collapsed ? 'justify-center px-3' : 'justify-between px-5'} pb-5 pt-6`}>
        <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="DevVault home">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)] text-[var(--primary-fg)] shadow-sm">
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.8"><path d="M12 3 4.5 7.2v9.6L12 21l7.5-4.2V7.2L12 3Z" /><path d="M12 21v-9" /><path d="m19.5 7.2-7.5 4.8-7.5-4.8" /></svg>
          </span>
          {!collapsed && <span className="truncate font-display text-[15px] font-semibold tracking-[0.06em] text-[var(--text)]">DEVVAULT</span>}
        </Link>
        {!collapsed && (
          <div className="flex items-center gap-1">
            <button type="button" onClick={onToggleCollapse} className="hidden h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)] lg:inline-flex" aria-label="Collapse sidebar"><PanelLeftClose className="h-4 w-4" /></button>
            <button type="button" onClick={onClose} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-2)] lg:hidden" aria-label="Close navigation"><X className="h-4 w-4" /></button>
          </div>
        )}
      </div>

      {collapsed ? (
        <div className="px-3 pb-3">
          <button type="button" onClick={onToggleCollapse} className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]" aria-label="Expand sidebar"><PanelLeftOpen className="h-4 w-4" /></button>
        </div>
      ) : (
        <div className="px-4 pb-4">
          <button type="button" className="flex w-full items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 py-2.5 text-left transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]/40">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-2)] text-[var(--text)]"><Sparkles className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">Workspace</span>
              <span className="block truncate text-[13px] font-semibold text-[var(--text)]">Developer Hub</span>
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-3 pb-3">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-4">
            {!collapsed && <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">{group.label}</p>}
            <nav className="space-y-1" aria-label={`${group.label} navigation`}>
              {group.items.map(({ label, href, icon: Icon }) => {
                const active = label === 'Dashboard';
                return (
                  <Link key={`${group.label}-${label}`} href={href} onClick={onClose} title={label} className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-150 ${active ? 'bg-[var(--primary)] text-[var(--primary-fg)] shadow-sm' : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'} ${collapsed ? 'justify-center px-0' : ''}`}>
                    <Icon className={`h-[17px] w-[17px] shrink-0 ${active ? '' : 'text-[var(--text-muted)] group-hover:text-[var(--text)]'}`} />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      <div className="mt-auto border-t border-[var(--border)] px-3 py-3">
        {!collapsed && (
          <nav className="mb-3 space-y-1" aria-label="Secondary navigation">
            <Link href="/profile" onClick={onClose} className="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"><Settings className="h-[17px] w-[17px]" /><span>Settings</span></Link>
            <Link href="/discussions" onClick={onClose} className="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"><LifeBuoy className="h-[17px] w-[17px]" /><span>Help center</span></Link>
          </nav>
        )}
        <div className="relative">
          <button type="button" onClick={() => setProfileOpen((v) => !v)} className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-[var(--surface-2)] ${collapsed ? 'justify-center px-0' : ''}`} aria-expanded={profileOpen} aria-haspopup="menu">
            {avatarUrl ? <img src={avatarUrl} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-[var(--border)]" referrerPolicy="no-referrer" /> : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-[11px] font-semibold text-[var(--primary-fg)]">{name.slice(0, 2).toUpperCase()}</span>}
            {!collapsed && (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-[var(--text)]">{name}</span>
                  <span className="block truncate text-[11px] text-[var(--text-muted)]">Developer</span>
                </span>
                <ChevronDown className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
              </>
            )}
          </button>
          <AnimatePresence>
            {profileOpen && !collapsed && (
              <motion.div initial={{ opacity: 0, y: 6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }} transition={{ duration: 0.16 }} className="absolute bottom-full left-0 right-0 z-20 mb-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-lg" role="menu">
                <Link href="/profile" onClick={() => { setProfileOpen(false); onClose(); }} role="menuitem" className="block rounded-lg px-3 py-2 text-[13px] text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">My profile</Link>
                <Link href="/profile" onClick={() => { setProfileOpen(false); onClose(); }} role="menuitem" className="block rounded-lg px-3 py-2 text-[13px] text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">Account settings</Link>
                <button type="button" role="menuitem" onClick={() => { setProfileOpen(false); void signOut(); }} className="block w-full rounded-lg px-3 py-2 text-left text-[13px] text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">Sign out</button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.aside>
  );
}
function DashboardContent() {
  const { session, sessionLoading, openAuth, notify } = usePhase2();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [chartView, setChartView] = useState<'overview' | 'roadmaps'>('overview');
  const [breakdownView, setBreakdownView] = useState<'books' | 'roadmaps'>('books');

  const load = useCallback(async () => {
    if (!session) { setData(null); setError(null); return; }
    setLoading(true);
    setError(null);
    try { setData(await loadDashboardData(session.user.id)); }
    catch (err) { setError(phase2ErrorMessage(err)); setData(null); }
    finally { setLoading(false); }
  }, [session]);

  useEffect(() => { if (!sessionLoading) void load(); }, [load, sessionLoading, reloadKey]);

  const derived = useMemo(() => {
    if (!data) return null;
    const totalTopics = sum(data.roadmapProgress.map((r) => r.totalTopics));
    const completedTopics = data.stats.completedTopics;
    const overallRoadmapPct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
    const totalCollectionItems = sum(data.collections.map((c) => c.item_count));
    const collectionsWithItems = data.collections.filter((c) => c.item_count > 0).length;
    const booksCompleted = data.savedBooks.filter((b) => data.bookStatuses[b.id] === 'COMPLETED').length;
    const booksReading = data.savedBooks.filter((b) => data.bookStatuses[b.id] === 'CURRENTLY_READING').length;
    const booksNotStarted = Math.max(0, data.savedBooks.length - booksCompleted - booksReading);
    return { totalTopics, completedTopics, overallRoadmapPct, totalCollectionItems, collectionsWithItems, booksCompleted, booksReading, booksNotStarted };
  }, [data]);

  if (sessionLoading || (session && loading && !data)) {
    return (
      <div className="min-h-[70vh] animate-pulse p-6 lg:p-8">
        <div className="mb-6 h-10 w-64 rounded-xl bg-[var(--surface-2)]" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0,1,2,3].map((i) => <div key={i} className="h-28 rounded-2xl bg-[var(--surface-2)]" />)}</div>
        <div className="mt-6 grid gap-4 xl:grid-cols-3"><div className="h-80 rounded-2xl bg-[var(--surface-2)] xl:col-span-2" /><div className="h-80 rounded-2xl bg-[var(--surface-2)]" /></div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16 text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-2)] text-[var(--text)]"><LockKeyhole className="h-5 w-5" /></span>
        <h1 className="mt-5 text-3xl font-semibold tracking-[-0.03em] text-[var(--text)]">Your personal dashboard</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[var(--text-muted)]">Sign in to see your learning progress, saved resources, books, roadmaps, collections, and projects in one place.</p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button onClick={() => openAuth('signin')} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-fg)]">Sign in <ArrowUpRight className="h-4 w-4" /></button>
          <button onClick={() => openAuth('signup')} className="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--text)]">Create account</button>
        </div>
        <Link href="/#explorer" className="mt-5 inline-block text-sm font-medium text-[var(--text-secondary)] underline underline-offset-4">Continue exploring the public catalog</Link>
      </div>
    );
  }

  if (error || !data || !derived) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16 text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/10 text-red-500"><RefreshCw className="h-5 w-5" /></span>
        <h1 className="mt-5 text-2xl font-semibold text-[var(--text)]">Could not load your dashboard</h1>
        <p className="mt-3 text-sm text-[var(--text-muted)]">{error ?? 'Please try again.'}</p>
        <button onClick={() => { notify('Retrying dashboard', undefined, 'info'); setReloadKey((k) => k + 1); }} className="mt-6 inline-flex h-10 items-center rounded-xl bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-fg)]">Retry</button>
      </div>
    );
  }

  const name = userDisplayName(session.user);

  const statCards = [
    { icon: Bookmark, iconClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400', value: String(data.stats.bookmarks), label: 'Saved resources', delta: `${data.recentViews.length} recently viewed` },
    { icon: FolderKanban, iconClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400', value: String(data.stats.collections), label: 'Collections', delta: `${derived.totalCollectionItems} total items` },
    { icon: BarChart3, iconClass: 'bg-violet-500/10 text-violet-600 dark:text-violet-400', value: String(data.stats.completedTopics), label: 'Topics completed', delta: `${derived.overallRoadmapPct}% roadmap progress` },
    { icon: BriefcaseBusiness, iconClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', value: String(data.stats.activeRoadmaps), label: 'Active roadmaps', delta: `${data.stats.savedProjects} saved projects` },
  ] as const;
  const overviewLabels = ['Saved', 'Books', 'Roadmaps', 'Projects', 'Collections', 'Topics'];
  const overviewValues = [data.stats.bookmarks, data.stats.savedBooks, data.stats.activeRoadmaps, data.stats.savedProjects, data.stats.collections, data.stats.completedTopics];
  const roadmapLabels = data.roadmapProgress.slice(0, 7).map((r) => r.name.length > 8 ? r.name.slice(0, 8) + '…' : r.name);
  const roadmapValues = data.roadmapProgress.slice(0, 7).map((r) => r.completionPercent);
  const showRoadmapChart = chartView === 'roadmaps' && data.roadmapProgress.length > 0;
  const chartLabels = showRoadmapChart ? roadmapLabels : overviewLabels;
  const chartValues = showRoadmapChart ? roadmapValues : overviewValues;
  const chartHighlight = chartValues.indexOf(Math.max(...chartValues, 0));
  const chartSuffix = showRoadmapChart ? '%' : '';

  const hasBookData = data.savedBooks.length > 0;
  const useRoadmapBreakdown = breakdownView === 'roadmaps' || !hasBookData;
  const donutSegments = useRoadmapBreakdown
    ? [
        { label: 'Topics completed', value: derived.completedTopics, color: '#16a34a' },
        { label: 'Topics remaining', value: Math.max(0, derived.totalTopics - derived.completedTopics), color: '#f59e0b' },
        { label: 'Active roadmaps', value: data.stats.activeRoadmaps, color: '#6366f1' },
      ].filter((s) => s.value > 0)
    : [
        { label: 'Completed', value: derived.booksCompleted, color: '#16a34a' },
        { label: 'Reading', value: derived.booksReading, color: '#6366f1' },
        { label: 'Not started', value: derived.booksNotStarted, color: '#cbd5e1' },
      ].filter((s) => s.value > 0);
  const safeDonut = donutSegments.length > 0 ? donutSegments : [{ label: 'No data yet', value: 1, color: '#d4d4d8' }];

  const nextActions = [
    data.stats.activeRoadmaps > 0 ? { title: `${data.stats.activeRoadmaps} active roadmap${data.stats.activeRoadmaps === 1 ? '' : 's'} in progress`, subtitle: 'Continue where you left off', href: '/#roadmaps', icon: BarChart3 } : null,
    data.savedBooks.length > 0 ? { title: `${data.savedBooks.length} book${data.savedBooks.length === 1 ? '' : 's'} in your library`, subtitle: derived.booksNotStarted > 0 ? `${derived.booksNotStarted} not started yet` : 'Keep your reading momentum', href: '/#books', icon: BookOpen } : null,
    data.stats.bookmarks > 0 ? { title: `${data.stats.bookmarks} saved resource${data.stats.bookmarks === 1 ? '' : 's'}`, subtitle: data.recentViews.length > 0 ? `${data.recentViews.length} recently viewed` : 'Review what you saved', href: '/#explorer', icon: Bookmark } : null,
    data.stats.collections > 0 ? { title: `${data.stats.collections} collection${data.stats.collections === 1 ? '' : 's'} created`, subtitle: `${derived.totalCollectionItems} items organized`, href: '/collections', icon: FolderKanban } : null,
    data.stats.savedProjects > 0 ? { title: `${data.stats.savedProjects} saved project${data.stats.savedProjects === 1 ? '' : 's'}`, subtitle: 'Open a project and start building', href: '/projects', icon: BriefcaseBusiness } : null,
  ].filter(Boolean).slice(0, 4) as { title: string; subtitle: string; href: string; icon: typeof BarChart3 }[];

  const recommended = data.roadmapProgress.filter((item) => item.completionPercent > 0 || item.totalTopics > 0).slice(0, 3);
  const booksFinishedPct = data.savedBooks.length > 0 ? Math.round((derived.booksCompleted / data.savedBooks.length) * 100) : 0;
  return (
    <div className="min-h-[100svh] bg-[var(--bg)] text-[var(--text)]">
      <div className="flex min-h-[100svh]">
        <DashboardSidebar name={name} avatarUrl={session.user.avatarUrl} mobileOpen={mobileOpen} collapsed={sidebarCollapsed} onClose={() => setMobileOpen(false)} onToggleCollapse={() => setSidebarCollapsed((v) => !v)} />
        {mobileOpen && <button type="button" aria-label="Close navigation overlay" className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px] lg:hidden" onClick={() => setMobileOpen(false)} />}

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--bg)]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu className="h-4 w-4" /></button>
              <div className="min-w-0 truncate text-[13px]">
                <span className="text-[var(--text-muted)]">DevVault</span>
                <span className="mx-2 text-[var(--text-muted)]/60">/</span>
                <span className="font-semibold text-[var(--text)]">Dashboard</span>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <label className="hidden h-10 w-[280px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--text-muted)] shadow-sm transition focus-within:border-[var(--border-strong)] md:flex">
                <Search className="h-4 w-4 shrink-0" />
                <input placeholder="Search resources, roadmaps, projects…" aria-label="Search resources, roadmaps, projects" className="w-full bg-transparent text-[13px] text-[var(--text)] placeholder:text-[var(--text-muted)] outline-none" />
              </label>
              <button type="button" className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]" aria-label="Notifications">
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--accent)]" />
              </button>
              <Link href="/profile" className="hidden h-10 w-10 items-center justify-center rounded-full bg-[var(--primary)] text-[11px] font-semibold text-[var(--primary-fg)] sm:inline-flex" aria-label="Open profile">
                {name.slice(0, 2).toUpperCase()}
              </Link>
            </div>
          </header>

          <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">DevVault / Dashboard</p>
                <h1 className="mt-2 text-[30px] font-semibold tracking-[-0.04em] text-[var(--text)] sm:text-[34px]">Platform overview</h1>
                <p className="mt-1.5 text-[13px] text-[var(--text-muted)]">Monitor your learning, resources, and developer progress.</p>
              </div>
              <Link href="/projects" className="inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-xl bg-[var(--primary)] px-4 text-[13px] font-medium text-[var(--primary-fg)] shadow-sm transition hover:opacity-90">
                <Sparkles className="h-4 w-4" /> Open project hub
              </Link>
            </div>

            <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key metrics">
              {statCards.map((card) => (
                <StatCard key={card.label} icon={card.icon} iconClass={card.iconClass} value={card.value} label={card.label} delta={card.delta} />
              ))}
            </section>

            <div className="mt-6 grid gap-4 xl:grid-cols-3">
              <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_4px_14px_rgba(15,23,42,0.04)] xl:col-span-2">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text)]">Learning activity</h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">Your vault metrics at a glance</p>
                  </div>
                  <select aria-label="Chart view" value={chartView} onChange={(e) => setChartView(e.target.value as 'overview' | 'roadmaps')} className="h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] font-medium text-[var(--text)] outline-none">
                    <option value="overview">Overview</option>
                    <option value="roadmaps">By roadmap</option>
                  </select>
                </div>
                <BarChart values={chartValues} labels={chartLabels} highlightIndex={chartHighlight >= 0 ? chartHighlight : 0} valueSuffix={chartSuffix} />
                <p className="mt-3 text-[11px] text-[var(--text-muted)]">Source: {showRoadmapChart ? 'Roadmap completion % per roadmap (from your tracked roadmaps).' : 'Live counts from your DevVault dashboard data.'}</p>
              </section>

              <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_4px_14px_rgba(15,23,42,0.04)]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text)]">Vault breakdown</h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">{useRoadmapBreakdown ? 'Roadmap topic progress' : 'Book reading status'}</p>
                  </div>
                  <select aria-label="Breakdown view" value={useRoadmapBreakdown ? 'roadmaps' : 'books'} onChange={(e) => setBreakdownView(e.target.value as 'books' | 'roadmaps')} className="h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] font-medium text-[var(--text)] outline-none">
                    <option value="books">Books</option>
                    <option value="roadmaps">Roadmaps</option>
                  </select>
                </div>
                <DonutChart segments={safeDonut} />
                <Link href={useRoadmapBreakdown ? '/#roadmaps' : '/#books'} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-[13px] font-medium text-[var(--text)] transition hover:bg-[var(--surface-2)]">
                  View details <ArrowUpRight className="h-4 w-4" />
                </Link>
              </section>
            </div>

            <div className="mt-6 grid gap-4 xl:grid-cols-2">
              <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_4px_14px_rgba(15,23,42,0.04)]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text)]">Resource utilization</h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">Your personal learning capacity</p>
                  </div>
                  <span className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)]">{data.stats.collections} collections</span>
                </div>
                <div className="mt-6 flex items-end gap-4">
                  <div className="flex items-end gap-2">
                    <span className="text-[40px] font-semibold leading-none tracking-[-0.05em] text-[var(--text)]">{derived.overallRoadmapPct}%</span>
                  </div>
                  <div className="pb-1">
                    <p className="text-[13px] font-medium text-[var(--text)]">{derived.completedTopics} of {derived.totalTopics} topics</p>
                    <p className="text-[11px] text-[var(--text-muted)]">Current period (all tracked roadmaps)</p>
                  </div>
                </div>
                <div className="mt-6 space-y-4">
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-3 text-[12px]">
                      <span className="font-medium text-[var(--text-secondary)]">Roadmap completion</span>
                      <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--text)]">{derived.overallRoadmapPct}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-2)]"><motion.div initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, derived.overallRoadmapPct))}%` }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="h-full rounded-full bg-[var(--primary)]" /></div>
                    <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">{derived.completedTopics} completed / {derived.totalTopics} total topics</p>
                  </div>
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-3 text-[12px]">
                      <span className="font-medium text-[var(--text-secondary)]">Books finished</span>
                      <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--text)]">{booksFinishedPct}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-2)]"><motion.div initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, booksFinishedPct))}%` }} transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }} className="h-full rounded-full bg-emerald-500" /></div>
                    <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">{derived.booksCompleted} completed / {data.savedBooks.length} saved books</p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_4px_14px_rgba(15,23,42,0.04)]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text)]">Recommended next</h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">Small next steps, meaningful progress</p>
                  </div>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400"><AlertTriangle className="h-4 w-4" /></span>
                </div>
                <div className="mt-5 space-y-3">
                  {nextActions.length > 0 ? nextActions.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link key={item.title} href={item.href} className="group flex items-center gap-3 rounded-xl border border-transparent px-2 py-2 transition hover:border-[var(--border)] hover:bg-[var(--surface-2)]/50">
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--text-muted)] group-hover:text-[var(--text)]"><Icon className="h-4 w-4" /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-[var(--text)]">{item.title}</span>
                          <span className="block truncate text-[12px] text-[var(--text-muted)]">{item.subtitle}</span>
                        </span>
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--text)]"><ChevronRight className="h-4 w-4" /></span>
                      </Link>
                    );
                  }) : (
                    <div className="rounded-xl border border-dashed border-[var(--border)] px-4 py-8 text-center text-sm text-[var(--text-muted)]">No activity yet. Save a resource or start a roadmap to get personalized next steps.</div>
                  )}
                </div>
              </section>
            </div>

            {recommended.length > 0 && (
              <section className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_4px_14px_rgba(15,23,42,0.04)]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text)]">Continue learning</h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">Pick up where you left off</p>
                  </div>
                  <Link href="/#roadmaps" className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)]">View all <ArrowUpRight className="h-4 w-4" /></Link>
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {recommended.map((roadmap) => (
                    <Link key={roadmap.id} href={`/roadmaps/${encodeURIComponent(roadmap.id)}`} className="group rounded-xl border border-[var(--border)] bg-[var(--bg)]/40 p-4 transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]/40">
                      <div className="flex items-start justify-between gap-3">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--surface-2)] text-[var(--text-muted)]"><BarChart3 className="h-4 w-4" /></span>
                        <span className="text-[12px] font-semibold tabular-nums text-[var(--text)]">{roadmap.completionPercent}%</span>
                      </div>
                      <p className="mt-3 truncate text-[13px] font-semibold text-[var(--text)]">{roadmap.name}</p>
                      <p className="mt-1 text-[11px] text-[var(--text-muted)]">{roadmap.completedTopics} of {roadmap.totalTopics} topics complete</p>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]"><div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${Math.max(0, Math.min(100, roadmap.completionPercent))}%` }} /></div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Dashboard() {
  return <Phase2Shell active="dashboard"><DashboardContent /></Phase2Shell>;
}
