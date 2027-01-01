"use client";

import { PointerEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
 AlertTriangle,
 ArrowUpRight,
 BarChart3,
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
import { EmptyState } from "@/components/common/EmptyState";
import { OdometerNumber } from "@/components/common/OdometerNumber";
import { TiltCard } from "@/components/motion/TiltCard";
import { AmbientBackdrop } from "@/components/layout/AmbientBackdrop";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Phase2Shell, usePhase2, userDisplayName } from "@/components/layout/Phase2Shell";
import { EASE_OUT } from '@/lib/motion';
import { loadDashboardData } from "@/lib/dashboard";
import { phase2ErrorMessage } from "@/lib/phase2-data";
import { DashboardData } from "@/types/phase2";

type NavGroup = { label: string; items: { label: string; href: string; icon: typeof LayoutDashboard }[] };
const navGroups: NavGroup[] = [
 { label: "Learn", items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }, { label: "Resources", href: "/#explorer", icon: Database }, { label: "Courses & docs", href: "/#explorer", icon: BookOpen }, { label: "PDF books", href: "/#books", icon: BookOpen }, { label: "Roadmaps", href: "/#roadmaps", icon: BarChart3 }] },
 { label: "Build", items: [{ label: "Projects", href: "/projects", icon: FolderKanban }, { label: "Collections", href: "/collections", icon: FolderKanban }] },
 { label: "Career", items: [{ label: "DSA tracker", href: "/career/dsa", icon: BriefcaseBusiness }, { label: "Interview prep", href: "/career/interview", icon: Sparkles }, { label: "Resume builder", href: "/career/resume", icon: FileText }] },
 { label: "Community", items: [{ label: "Discussions", href: "/discussions", icon: Users }, { label: "Showcase", href: "/showcase", icon: Globe2 }] },
];

function sum(nums: number[]) { return nums.reduce((a, b) => a + b, 0); }

function StatCard({ icon: Icon, iconClass, value, label, delta }: { icon: typeof Users; iconClass: string; value: string; label: string; delta: string }) {
 const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
 if (event.pointerType !== 'mouse') return;
 const el = event.currentTarget;
 const rect = el.getBoundingClientRect();
 el.style.setProperty('--mx', `${((event.clientX - rect.left) / rect.width) * 100}%`);
 el.style.setProperty('--my', `${((event.clientY - rect.top) / rect.height) * 100}%`);
 };
 const numeric = Number(value);
 return (
 <motion.article
 initial={{ opacity: 0, y: 18, rotateX: 4 }}
 animate={{ opacity: 1, y: 0, rotateX: 0 }}
 whileHover={{ y: -4 }}
 transition={{ duration: 0.42, ease: EASE_OUT }}
 onPointerMove={handlePointerMove}
 className="dv-metal dv-card-3d dv-border-beam dv-spotlight group relative overflow-hidden rounded-2xl p-4"
 >
 <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[var(--dv-accent-edge)] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
 <div className="relative flex h-full flex-col">
 <div className="flex items-start justify-between gap-3">
 <span className={`dv-pop inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_8px_16px_-8px_rgba(8,32,24,0.5)] ${iconClass}`}><Icon className="h-[18px] w-[18px]" /></span>
 <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1 text-[11px] font-medium tabular-nums text-[var(--text-muted)]">{delta}</span>
 </div>
 <div className="mt-4">
 <p className="font-display text-3xl font-semibold leading-none tracking-[-0.03em] tabular-nums text-[var(--text)]">
 {Number.isFinite(numeric) ? <OdometerNumber value={numeric} /> : value}
 </p>
 <p className="mt-2 text-xs font-medium text-[var(--text-muted)]">{label}</p>
 </div>
 </div>
 </motion.article>
 );
}function BarChart({ values, labels, highlightIndex, valueSuffix = '' }: { values: number[]; labels: string[]; highlightIndex: number; valueSuffix?: string }) {
 const [hover, setHover] = useState<number | null>(null);
 const max = Math.max(1, ...values);
 const active = hover ?? highlightIndex;
 return (
 <div className="mt-6 flex h-[240px] gap-3">
 <div className="flex w-8 shrink-0 flex-col justify-between pb-7 text-right text-xs text-[var(--text-muted)]">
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
 <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} className="dv-tooltip absolute -top-1 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium tabular-nums text-[var(--text)]">
 {value}{valueSuffix}
 </motion.div>
 )}
 </AnimatePresence>
 <motion.div initial={{ height: 0 }} animate={{ height: `${pct}%` }} transition={{ duration: 0.48, delay: index * 0.05, ease: EASE_OUT }} data-active={isActive} className={`dv-chart-bar w-full max-w-[42px] rounded-t-lg rounded-b-[4px] opacity-40 transition-opacity duration-200 ${isActive ? 'opacity-100' : 'hover:opacity-75'}`} />
 <span className={`h-5 text-xs ${isActive ? 'font-medium text-[var(--text)]' : 'text-[var(--text-muted)]'}`}>{labels[index]}</span>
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
 <svg width="160" height="160" viewBox="0 0 160 160" className="-rotate-90 drop-shadow-[0_10px_18px_rgba(8,32,24,0.28)]">
 <circle cx="80" cy="80" r={radius} fill="none" stroke="var(--surface-2)" strokeWidth="12" />
 <circle cx="80" cy="80" r={radius - 11} fill="none" stroke="var(--border)" strokeWidth="1" strokeDasharray="2 5" />
 {segments.map((seg) => {
 const frac = seg.value / total;
 const dash = Math.max(0, frac * circumference - 3);
 const gap = circumference - dash;
 const node = <circle key={seg.label} cx="80" cy="80" r={radius} fill="none" stroke={seg.color} strokeWidth="11" strokeDasharray={`${dash} ${gap}`} strokeDashoffset={-offset} strokeLinecap="round" />;
 offset += frac * circumference;
 return node;
 })}
 </svg>
 <div className="absolute inset-0 flex flex-col items-center justify-center">
 <span className="text-2xl font-semibold tracking-[-0.03em] text-[var(--text)]">{sum(segments.map((s) => s.value))}</span>
 <span className="text-xs font-medium text-[var(--text-muted)]">Total</span>
 </div>
 </div>
 <div className="mt-5 w-full space-y-3">
 {segments.map((seg) => {
 const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
 return (
 <div key={seg.label} className="flex items-center gap-3 text-xs">
 <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: seg.color }} />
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
function DashboardSidebar({ name, avatarUrl, userId, email, mobileOpen, collapsed, onClose, onToggleCollapse }: { name: string; avatarUrl?: string | null; userId?: string; email?: string; mobileOpen: boolean; collapsed: boolean; onClose: () => void; onToggleCollapse: () => void }) {
 const { signOut } = usePhase2();
 const [profileOpen, setProfileOpen] = useState(false);
 return (
 <motion.aside initial={false} animate={{ width: collapsed ? 84 : 260 }} transition={{ duration: 0.22, ease: EASE_OUT }} className={`dv-metal relative z-30 flex shrink-0 flex-col overflow-hidden rounded-3xl lg:sticky lg:top-4 lg:h-[calc(100svh-32px)] ${mobileOpen ? 'fixed inset-y-4 left-4 z-50 flex w-[280px] shadow-2xl' : 'hidden lg:flex'} ${collapsed ? 'overflow-x-hidden' : ''}`}>
 <div className={`flex items-center ${collapsed ? 'justify-center px-3' : 'justify-between px-5'} pb-5 pt-6`}>
 <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="DevVault home">
 <span className="dv-gradient-mark flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
 <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.75"><path d="M12 3 4.5 7.2v9.6L12 21l7.5-4.2V7.2L12 3Z" /><path d="M12 21v-9" /><path d="m19.5 7.2-7.5 4.8-7.5-4.8" /></svg>
 </span>
 {!collapsed && <span className="truncate font-display text-sm font-semibold text-[var(--text)] dv-gradient-text">DevVault</span>}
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
 <button type="button" className="flex w-full items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/50 px-3 py-3 text-left transition hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]">
 <span className="dv-gradient-mark flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"><Sparkles className="h-4 w-4" /></span>
 <span className="min-w-0 flex-1">
 <span className="block text-xs font-semibold text-[var(--text-muted)]">Workspace</span>
 <span className="block truncate text-sm font-semibold text-[var(--text)]">Developer Hub</span>
 </span>
 <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
 </button>
 </div>
 )}

 <div className="flex-1 overflow-y-auto px-3 pb-3">
 {navGroups.map((group) => (
 <div key={group.label} className="mb-4">
 {!collapsed && <p className="px-3 pb-2 text-xs font-semibold text-[var(--text-muted)]">{group.label}</p>}
 <nav className="space-y-1" aria-label={`${group.label} navigation`}>
 {group.items.map(({ label, href, icon: Icon }) => {
 const active = label === 'Dashboard';
 return (
 <Link key={`${group.label}-${label}`} href={href} onClick={onClose} title={label} className={`group relative flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-150 ${active ? 'text-white' : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'} ${collapsed ? 'justify-center px-0' : ''}`}>
 {active && <motion.span layoutId="dv-dashboard-active" className="dv-side-active dv-nav-rail absolute inset-0 rounded-xl" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
 <Icon className={`relative z-10 h-[17px] w-[17px] shrink-0 ${active ? 'text-[#A7F3D0]' : 'text-[var(--text-muted)] group-hover:text-[var(--text)]'}`} />
 {!collapsed && <span className="relative z-10 truncate">{label}</span>}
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
 <Link href="/profile" onClick={onClose} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"><Settings className="h-[17px] w-[17px]" /><span>Settings</span></Link>
 <Link href="/discussions" onClick={onClose} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"><LifeBuoy className="h-[17px] w-[17px]" /><span>Help center</span></Link>
 </nav>
 )}
 <div className="relative">
 <button type="button" onClick={() => setProfileOpen((v) => !v)} className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-[var(--surface-2)] ${collapsed ? 'justify-center px-0' : ''}`} aria-expanded={profileOpen} aria-haspopup="menu">
 <UserAvatar name={name} avatarUrl={avatarUrl} id={userId} email={email} size={36} />
 {!collapsed && (
 <>
 <span className="min-w-0 flex-1">
 <span className="block truncate text-sm font-semibold text-[var(--text)]">{name}</span>
 <span className="block truncate text-xs text-[var(--text-muted)]">Developer</span>
 </span>
 <ChevronDown className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
 </>
 )}
 </button>
 <AnimatePresence>
 {profileOpen && !collapsed && (
 <motion.div initial={{ opacity: 0, y: 6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }} transition={{ duration: 0.15, ease: EASE_OUT }} className="absolute bottom-full left-0 right-0 z-20 mb-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-lg" role="menu">
 <Link href="/profile" onClick={() => { setProfileOpen(false); onClose(); }} role="menuitem" className="block rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">My profile</Link>
 <Link href="/profile" onClick={() => { setProfileOpen(false); onClose(); }} role="menuitem" className="block rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">Account settings</Link>
 <button type="button" role="menuitem" onClick={() => { setProfileOpen(false); void signOut(); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">Sign out</button>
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
 <div className="min-h-[70vh] px-4 py-6 sm:px-6 lg:px-8 lg:py-8" aria-label="Loading dashboard" aria-busy="true">
 <div className="mx-auto max-w-[1400px]">
 <div aria-hidden="true" className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
 <div>
 <div className="skeleton h-4 w-28 rounded" />
 <div className="skeleton mt-3 h-9 w-64 rounded-lg" />
 <div className="skeleton mt-3 h-4 w-80 max-w-full rounded" />
 </div>
 <div className="skeleton h-10 w-36 rounded-xl" />
 </div>
 <div aria-hidden="true" className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
 {[0, 1, 2, 3].map((i) => (
 <div key={i} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
 <div className="flex items-center justify-between">
 <div className="skeleton h-9 w-9 rounded-xl" />
 <div className="skeleton h-4 w-14 rounded" />
 </div>
 <div className="skeleton mt-5 h-8 w-20 rounded" />
 <div className="skeleton mt-2 h-4 w-28 rounded" />
 </div>
 ))}
 </div>
 <div aria-hidden="true" className="mt-6 grid gap-4 xl:grid-cols-3">
 <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 xl:col-span-2">
 <div className="flex items-start justify-between gap-4">
 <div>
 <div className="skeleton h-6 w-40 rounded" />
 <div className="skeleton mt-2 h-4 w-48 rounded" />
 </div>
 <div className="skeleton h-9 w-24 rounded-lg" />
 </div>
 <div className="mt-6 flex h-56 items-end gap-3">
 {[45, 70, 55, 85, 62, 40].map((height, i) => (
 <div key={i} className="skeleton w-full rounded-t-lg" style={{ height: `${height}%` }} />
 ))}
 </div>
 </div>
 <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
 <div className="flex items-start justify-between gap-4">
 <div>
 <div className="skeleton h-6 w-36 rounded" />
 <div className="skeleton mt-2 h-4 w-32 rounded" />
 </div>
 <div className="skeleton h-9 w-20 rounded-lg" />
 </div>
 <div className="skeleton mx-auto mt-6 h-40 w-40 rounded-full" />
 <div className="skeleton mt-5 h-12 w-full rounded-xl" />
 </div>
 </div>
 <div aria-hidden="true" className="mt-6 grid gap-4 xl:grid-cols-2">
 {[0, 1].map((i) => (
 <div key={i} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
 <div className="skeleton h-6 w-44 rounded" />
 <div className="skeleton mt-2 h-4 w-52 rounded" />
 <div className="skeleton mt-6 h-10 w-28 rounded" />
 <div className="skeleton mt-6 h-2 w-full rounded-full" />
 <div className="skeleton mt-4 h-2 w-full rounded-full" />
 </div>
 ))}
 </div>
 </div>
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
 <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]"><RefreshCw className="h-5 w-5" /></span>
 <h1 className="mt-5 text-2xl font-semibold text-[var(--text)]">Could not load your dashboard</h1>
 <p className="mt-3 text-sm text-[var(--text-muted)]">{error ?? 'Please try again.'}</p>
 <button onClick={() => { notify('Retrying dashboard', undefined, 'info'); setReloadKey((k) => k + 1); }} className="mt-6 inline-flex h-10 items-center rounded-xl bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-fg)]">Retry</button>
 </div>
 );
 }

 const name = userDisplayName(session.user);

 const statCards = [
 { icon: Bookmark, iconClass: 'bg-[var(--accent-soft)] text-[var(--accent)]', value: String(data.stats.bookmarks), label: 'Saved resources', delta: `${data.recentViews.length} recently viewed` },
 { icon: FolderKanban, iconClass: 'bg-[var(--accent-soft)] text-[var(--accent)]', value: String(data.stats.collections), label: 'Collections', delta: `${derived.totalCollectionItems} total items` },
 { icon: BarChart3, iconClass: 'bg-[var(--accent-soft)] text-[var(--accent)]', value: String(data.stats.completedTopics), label: 'Topics completed', delta: `${derived.overallRoadmapPct}% roadmap progress` },
 { icon: BriefcaseBusiness, iconClass: 'bg-[var(--accent-soft)] text-[var(--accent)]', value: String(data.stats.activeRoadmaps), label: 'Active roadmaps', delta: `${data.stats.savedProjects} saved projects` },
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
 { label: 'Topics completed', value: derived.completedTopics, color: 'var(--accent)' },
 { label: 'Topics remaining', value: Math.max(0, derived.totalTopics - derived.completedTopics), color: 'var(--text-muted)' },
 { label: 'Active roadmaps', value: data.stats.activeRoadmaps, color: 'var(--border-strong)' },
 ].filter((s) => s.value > 0)
 : [
 { label: 'Completed', value: derived.booksCompleted, color: 'var(--accent)' },
 { label: 'Reading', value: derived.booksReading, color: 'var(--text-muted)' },
 { label: 'Not started', value: derived.booksNotStarted, color: 'var(--border-strong)' },
 ].filter((s) => s.value > 0);
 const safeDonut = donutSegments.length > 0 ? donutSegments : [{ label: 'No data yet', value: 1, color: 'var(--border-strong)' }];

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
 <div className="dv-dashboard-root relative isolate min-h-[100svh] bg-[var(--bg)] text-[var(--text)]">
 <AmbientBackdrop variant="dashboard" />
 <div className="relative z-[1] flex min-h-[100svh] gap-3 p-3 sm:gap-4 sm:p-4">
 <DashboardSidebar name={name} avatarUrl={session.user.avatarUrl} userId={session.user.id} email={session.user.email} mobileOpen={mobileOpen} collapsed={sidebarCollapsed} onClose={() => setMobileOpen(false)} onToggleCollapse={() => setSidebarCollapsed((v) => !v)} />
 {mobileOpen && <button type="button" aria-label="Close navigation overlay" className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px] lg:hidden" onClick={() => setMobileOpen(false)} />}

 <div className="min-w-0 flex-1">
 <header className="dv-metal sticky top-3 z-20 flex h-[68px] sm:top-4 items-center justify-between gap-4 rounded-2xl px-4 sm:px-6 lg:px-8">
 <div className="flex min-w-0 items-center gap-3">
 <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu className="h-4 w-4" /></button>
 <div className="min-w-0 truncate text-sm">
 <span className="text-[var(--text-muted)]">DevVault</span>
 <span className="mx-2 text-[var(--text-muted)]/60">/</span>
 <span className="font-semibold text-[var(--text)]">Dashboard</span>
 </div>
 </div>
  <div className="flex items-center gap-2 sm:gap-3">
 <Link href="/#explorer" className="hidden h-10 w-[280px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--text-muted)] shadow-sm transition hover:border-[var(--border-strong)] hover:text-[var(--text)] md:flex" aria-label="Search resources, roadmaps, projects">
 <Search className="h-4 w-4 shrink-0" />
 <span className="text-sm">Search resources, roadmaps, projects...</span>
 </Link>
 <Link href="/profile" className="hidden sm:inline-flex" aria-label="Open profile">
 <UserAvatar name={name} avatarUrl={session.user.avatarUrl} id={session.user.id} email={session.user.email} size={40} />
 </Link>
 </div>
 </header>

 <div className="mx-auto max-w-[1400px] px-1 py-6 sm:px-2 lg:px-2 lg:py-7">
 <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
 <div>
 <p className="text-xs font-semibold text-[var(--text-muted)]">DevVault / Dashboard</p>
 <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.04em] text-[var(--text)] sm:text-3xl"><span className="dv-gradient-text">Platform overview</span></h1>
 <p className="mt-2 text-sm text-[var(--text-muted)]">Monitor your learning, resources, and developer progress.</p>
 </div>
 <Link href="/projects" className="dv-gradient-primary dv-btn-3d dv-shine tactile-btn inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-xl px-4 text-sm font-semibold">
 <Sparkles className="h-4 w-4" /> Open project hub
 </Link>
 </div>

 <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key metrics">
 {statCards.map((card) => (
 <StatCard key={card.label} icon={card.icon} iconClass={card.iconClass} value={card.value} label={card.label} delta={card.delta} />
 ))}
 </section>

 <div className="mt-6 grid gap-4 xl:grid-cols-3">
 <section className="dv-panel-3d dv-border-beam rounded-3xl p-5 xl:col-span-2">
 <div className="flex items-start justify-between gap-4">
 <div>
 <h2 className="text-xl font-semibold tracking-[-0.02em] text-[var(--text)]">Learning activity</h2>
 <p className="mt-1 text-xs text-[var(--text-muted)]">Your vault metrics at a glance</p>
 </div>
 <select aria-label="Chart view" value={chartView} onChange={(e) => setChartView(e.target.value as 'overview' | 'roadmaps')} className="h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--text)] outline-none">
 <option value="overview">Overview</option>
 <option value="roadmaps">By roadmap</option>
 </select>
 </div>
 <BarChart values={chartValues} labels={chartLabels} highlightIndex={chartHighlight >= 0 ? chartHighlight : 0} valueSuffix={chartSuffix} />
 <p className="mt-3 text-xs text-[var(--text-muted)]">Source: {showRoadmapChart ? 'Roadmap completion % per roadmap (from your tracked roadmaps).' : 'Live counts from your DevVault dashboard data.'}</p>
 </section>

 <section className="dv-panel-3d dv-border-beam rounded-3xl p-5">
 <div className="flex items-start justify-between gap-4">
 <div>
 <h2 className="text-xl font-semibold tracking-[-0.02em] text-[var(--text)]">Vault breakdown</h2>
 <p className="mt-1 text-xs text-[var(--text-muted)]">{useRoadmapBreakdown ? 'Roadmap topic progress' : 'Book reading status'}</p>
 </div>
 <select aria-label="Breakdown view" value={useRoadmapBreakdown ? 'roadmaps' : 'books'} onChange={(e) => setBreakdownView(e.target.value as 'books' | 'roadmaps')} className="h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--text)] outline-none">
 <option value="books">Books</option>
 <option value="roadmaps">Roadmaps</option>
 </select>
 </div>
 <DonutChart segments={safeDonut} />
 <Link href={useRoadmapBreakdown ? '/#roadmaps' : '/#books'} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-2)]">
 View details <ArrowUpRight className="h-4 w-4" />
 </Link>
 </section>
 </div>

 <div className="mt-6 grid gap-4 xl:grid-cols-2">
 <section className="dv-panel-3d rounded-3xl p-5">
 <div className="flex items-start justify-between gap-4">
 <div>
 <h2 className="text-xl font-semibold tracking-[-0.02em] text-[var(--text)]">Resource utilization</h2>
 <p className="mt-1 text-xs text-[var(--text-muted)]">Your personal learning capacity</p>
 </div>
 <span className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--text-muted)]">{data.stats.collections} collections</span>
 </div>
 <div className="mt-6 flex items-end gap-4">
 <div className="flex items-end gap-2">
 <span className="text-4xl font-semibold leading-none tracking-[-0.05em] text-[var(--text)]">{derived.overallRoadmapPct}%</span>
 </div>
 <div className="pb-1">
 <p className="text-sm font-medium text-[var(--text)]">{derived.completedTopics} of {derived.totalTopics} topics</p>
 <p className="text-xs text-[var(--text-muted)]">Current period (all tracked roadmaps)</p>
 </div>
 </div>
 <div className="mt-6 space-y-4">
 <div>
 <div className="mb-2 flex items-center justify-between gap-3 text-xs">
 <span className="font-medium text-[var(--text-secondary)]">Roadmap completion</span>
 <span className="rounded-md bg-[var(--surface-2)] px-2 py-1 text-xs font-semibold tabular-nums text-[var(--text)]">{derived.overallRoadmapPct}%</span>
 </div>
 <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-2)] shadow-[inset_0_1px_2px_var(--dv-metal-rim)]"><motion.div initial={{ width: 0 }} whileInView={{ width: `${Math.max(0, Math.min(100, derived.overallRoadmapPct))}%` }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 0.7, ease: EASE_OUT }} className="dv-gradient-primary h-full rounded-full" /></div>
 <p className="mt-2 text-xs text-[var(--text-muted)]">{derived.completedTopics} completed / {derived.totalTopics} total topics</p>
 </div>
 <div>
 <div className="mb-2 flex items-center justify-between gap-3 text-xs">
 <span className="font-medium text-[var(--text-secondary)]">Books finished</span>
 <span className="rounded-md bg-[var(--surface-2)] px-2 py-1 text-xs font-semibold tabular-nums text-[var(--text)]">{booksFinishedPct}%</span>
 </div>
 <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-2)] shadow-[inset_0_1px_2px_var(--dv-metal-rim)]"><motion.div initial={{ width: 0 }} whileInView={{ width: `${Math.max(0, Math.min(100, booksFinishedPct))}%` }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 0.7, delay: 0.08, ease: EASE_OUT }} className="h-full rounded-full bg-[var(--accent)]" /></div>
 <p className="mt-2 text-xs text-[var(--text-muted)]">{derived.booksCompleted} completed / {data.savedBooks.length} saved books</p>
 </div>
 </div>
 </section>

 <section className="dv-panel-3d rounded-3xl p-5">
 <div className="flex items-start justify-between gap-4">
 <div>
 <h2 className="text-xl font-semibold tracking-[-0.02em] text-[var(--text)]">Recommended next</h2>
 <p className="mt-1 text-xs text-[var(--text-muted)]">Small next steps, meaningful progress</p>
 </div>
 <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><AlertTriangle className="h-4 w-4" /></span>
 </div>
 <div className="mt-5 space-y-3">
 {nextActions.length > 0 ? nextActions.map((item) => {
 const Icon = item.icon;
 return (
 <Link key={item.title} href={item.href} className="group flex items-center gap-3 rounded-xl border border-transparent px-2 py-2 transition hover:border-[var(--border)] hover:bg-[var(--surface-2)]/50">
 <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--text-muted)] group-hover:text-[var(--text)]"><Icon className="h-4 w-4" /></span>
 <span className="min-w-0 flex-1">
 <span className="block truncate text-sm font-semibold text-[var(--text)]">{item.title}</span>
 <span className="block truncate text-xs text-[var(--text-muted)]">{item.subtitle}</span>
 </span>
 <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--text)]"><ChevronRight className="h-4 w-4" /></span>
 </Link>
 );
 }) : (
 <EmptyState
 compact
 icon={Sparkles}
 title="No activity yet"
 description="Save a resource or start a roadmap to get personalized next steps."
 action={
 <Link href="/#explorer" className="dv-gradient-primary inline-flex h-9 items-center rounded-xl px-4 text-xs font-semibold">
 Browse resources
 </Link>
 }
 />
 )}
 </div>
 </section>
 </div>

 {recommended.length > 0 && (
 <section className="dv-panel-3d mt-6 rounded-3xl p-5">
 <div className="flex items-start justify-between gap-4">
 <div>
 <h2 className="text-xl font-semibold tracking-[-0.02em] text-[var(--text)]">Continue learning</h2>
 <p className="mt-1 text-xs text-[var(--text-muted)]">Pick up where you left off</p>
 </div>
 <Link href="/#roadmaps" className="inline-flex items-center gap-1 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text)]">View all <ArrowUpRight className="h-4 w-4" /></Link>
 </div>
 <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
 {recommended.map((roadmap) => (
 <TiltCard key={roadmap.id} intensity={3.5} className="h-full rounded-2xl">
 <Link href={`/roadmaps/${encodeURIComponent(roadmap.id)}`} className="dv-metal dv-card-3d group block h-full rounded-2xl p-4">
 <div className="flex items-start justify-between gap-3">
 <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--surface-2)] text-[var(--accent)]"><BarChart3 className="h-4 w-4" /></span>
 <span className="text-xs font-semibold tabular-nums text-[var(--text)]">{roadmap.completionPercent}%</span>
 </div>
 <p className="mt-3 truncate text-sm font-semibold text-[var(--text)]">{roadmap.name}</p>
 <p className="mt-1 text-xs text-[var(--text-muted)]">{roadmap.completedTopics} of {roadmap.totalTopics} topics complete</p>
 <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--surface-2)] shadow-[inset_0_1px_2px_var(--dv-metal-rim)]"><motion.div initial={{ width: 0 }} whileInView={{ width: `${Math.max(0, Math.min(100, roadmap.completionPercent))}%` }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.65, ease: EASE_OUT }} className="dv-gradient-primary h-full rounded-full" /></div>
 </Link>
 </TiltCard>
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
