'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  AlertTriangle, ArrowUpRight, BarChart3, Bell, BookOpen, BriefcaseBusiness,
  ChevronDown, CircleDollarSign, Database, FileText, FolderKanban, Globe2, LayoutDashboard,
  LifeBuoy, LockKeyhole, Menu, RefreshCw, Search, Settings, Sparkles, Users, X,
} from 'lucide-react';
import { Phase2Shell, usePhase2, userDisplayName } from '@/components/layout/Phase2Shell';
import { loadDashboardData } from '@/lib/dashboard';
import { phase2ErrorMessage } from '@/lib/phase2-data';
import { DashboardData } from '@/types/phase2';

const navGroups = [
  { label: 'LEARN', items: [{ label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }, { label: 'Resources', href: '/#explorer', icon: Database }, { label: 'Courses & docs', href: '/#explorer', icon: BookOpen }, { label: 'PDF books', href: '/#books', icon: BookOpen }, { label: 'Roadmaps', href: '/#roadmaps', icon: BarChart3 }] },
  { label: 'BUILD', items: [{ label: 'Projects', href: '/projects', icon: FolderKanban }, { label: 'Collections', href: '/collections', icon: FolderKanban }] },
  { label: 'CAREER', items: [{ label: 'DSA tracker', href: '/career/dsa', icon: BriefcaseBusiness }, { label: 'Interview prep', href: '/career/interview', icon: Sparkles }, { label: 'Resume builder', href: '/career/resume', icon: FileText }] },
  { label: 'COMMUNITY', items: [{ label: 'Discussions', href: '/discussions', icon: Users }, { label: 'Showcase', href: '/showcase', icon: Globe2 }] },
];

function PanelSkeleton() { return <div className="dashboard-skeleton" aria-busy="true" aria-label="Loading dashboard"><div /><div /><div /><div /></div>; }

function MetricCard({ icon: Icon, value, label, accent, detail }: { icon: typeof Users; value: string; label: string; accent: string; detail: string }) {
  return <motion.article className="dashboard-metric" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -5, scale: 1.015 }} transition={{ duration: .42, ease: 'easeOut' }}><span className={`dashboard-icon ${accent}`}><Icon size={19} aria-hidden="true" /></span><div><strong>{value}</strong><span>{label}</span></div><em>{detail}</em></motion.article>;
}

function DashboardSidebar({ name, avatarUrl, mobileOpen, close }: { name: string; avatarUrl?: string | null; mobileOpen: boolean; close: () => void }) {
  const { signOut } = usePhase2();
  const [profileOpen, setProfileOpen] = useState(false);
  return <motion.aside className={`dashboard-sidebar ${mobileOpen ? 'is-open' : ''}`} initial={{ x: -24, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: .5, ease: 'easeOut' }}>
    <div className="dashboard-brand"><span className="brand-mark">✦</span><span>DEVVAULT</span><button className="sidebar-close" onClick={close} aria-label="Close navigation"><X size={18} /></button></div>
    <div className="dashboard-workspace"><span className="workspace-mark"><Sparkles size={16} /></span><span><small>WORKSPACE</small><strong>Developer Hub</strong></span><ChevronDown size={15} /></div>
    {navGroups.map((group) => <div key={group.label}><p className="sidebar-label">{group.label}</p><nav className="dashboard-nav" aria-label={`${group.label} navigation`}>{group.items.map(({ label, href, icon: Icon }) => <Link key={label} href={href} className={label === 'Dashboard' ? 'active' : ''} onClick={close}><Icon size={17} /><span>{label}</span></Link>)}</nav></div>)}
    <div className="sidebar-spacer" />
    <nav className="dashboard-nav sidebar-secondary" aria-label="Secondary navigation"><Link href="/profile" onClick={close}><Settings size={17} /><span>Settings</span></Link><Link href="/discussions" onClick={close}><LifeBuoy size={17} /><span>Help center</span></Link></nav>
    <div className="dashboard-profile-wrap"><button type="button" className="dashboard-user" onClick={() => setProfileOpen((open) => !open)} aria-expanded={profileOpen}>{avatarUrl ? <img src={avatarUrl} alt="" className="user-avatar" referrerPolicy="no-referrer" /> : <span className="user-avatar">{name.slice(0, 2).toUpperCase()}</span>}<span><strong>{name}</strong><small>Developer</small></span><ChevronDown size={15} /></button>{profileOpen && <div className="dashboard-profile-menu"><Link href="/profile" onClick={close}>My profile</Link><Link href="/profile" onClick={close}>Account settings</Link><button type="button" onClick={() => void signOut()}>Sign out</button></div>}</div>
  </motion.aside>;
}

function BarChart({ roadmapCount }: { roadmapCount: number }) {
  const values = [42, 65, 52, 72, 88, 61, Math.max(68, Math.min(96, roadmapCount * 12 + 52))];
  return <div className="chart-wrap"><div className="chart-y"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div><div className="chart-area"><div className="chart-grid" />{values.map((value, index) => <div className="chart-column" key={index}><motion.div className={`chart-bar ${index === 4 ? 'highlight' : ''}`} initial={{ height: 0 }} animate={{ height: `${value}%` }} transition={{ delay: .18 + index * .08, duration: .7, ease: 'easeOut' }} />{index === 4 && <span className="chart-tooltip">{value} activities</span>}<small>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][index]}</small></div>)}</div></div>;
}

function AttentionList({ data }: { data: DashboardData }) {
  const items = [{ count: data.stats.activeRoadmaps, title: 'active roadmaps in progress', link: '/#roadmaps' }, { count: data.savedProjects.length, title: 'saved projects ready to build', link: '/projects' }, { count: data.savedBooks.length, title: 'books waiting in your library', link: '/#books' }];
  return <div className="attention-list">{items.map((item) => <Link href={item.link} key={item.title} className="attention-item"><span><AlertTriangle size={18} /></span><div><strong>{item.count} {item.title}</strong><small>Review your workspace</small></div><ArrowUpRight size={18} /></Link>)}</div>;
}

function DashboardContent() {
  const { session, sessionLoading, openAuth, notify } = usePhase2();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const load = useCallback(async () => { if (!session) { setData(null); setError(null); return; } setLoading(true); setError(null); try { setData(await loadDashboardData(session.user.id)); } catch (err) { setError(phase2ErrorMessage(err)); setData(null); } finally { setLoading(false); } }, [session]);
  useEffect(() => { if (!sessionLoading) void load(); }, [load, sessionLoading, reloadKey]);
  const recommended = useMemo(() => data?.roadmapProgress.filter((item) => item.completionPercent > 0).slice(0, 4) ?? [], [data]);
  if (sessionLoading || (session && loading && !data)) return <PanelSkeleton />;
  if (!session) return <div className="dashboard-auth"><span className="dashboard-icon blue"><LockKeyhole size={23} /></span><h1>Your personal dashboard</h1><p>Sign in to see your learning progress, saved resources, books, roadmaps, collections, and projects in one place.</p><div><button onClick={() => openAuth('signin')}>Sign in <ArrowUpRight size={16} /></button><button className="secondary" onClick={() => openAuth('signup')}>Create account</button></div><Link href="/#explorer">Continue exploring the public catalog</Link></div>;
  if (error || !data) return <div className="dashboard-auth"><span className="dashboard-icon red"><RefreshCw size={23} /></span><h1>Could not load your dashboard</h1><p>{error ?? 'Please try again.'}</p><button onClick={() => { notify('Retrying dashboard', undefined, 'info'); setReloadKey((key) => key + 1); }}>Retry</button></div>;
  const name = userDisplayName(session.user); const percentage = Math.round((data.stats.completedTopics / Math.max(data.stats.completedTopics + data.stats.activeRoadmaps * 3, 1)) * 100); const gauge = Math.max(18, Math.min(96, percentage + 24));
  return <motion.div className="dashboard-frame" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: .07 } } }}><DashboardSidebar name={name} avatarUrl={session.user.avatarUrl} mobileOpen={mobileOpen} close={() => setMobileOpen(false)} /><div className="dashboard-main">
    <header className="dashboard-topbar"><button className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button><div className="dashboard-crumb"><span>Developer Hub</span><b>/</b><strong>Dashboard</strong></div><div className="dashboard-actions"><label className="dashboard-search"><Search size={17} /><input placeholder="Search your vault" aria-label="Search your vault" /></label><button aria-label="Notifications" className="icon-button"><Bell size={18} /><i /></button><Link href="/profile" className="top-avatar">{name.slice(0, 2).toUpperCase()}</Link></div></header>
    <div className="dashboard-content"><div className="dashboard-heading"><div><p className="eyebrow">DEVVAULT / DASHBOARD</p><h1>Platform overview</h1><p>Monitor your learning, resources, and developer progress.</p></div><Link href="/projects" className="primary-action"><Sparkles size={16} /> Open project hub</Link></div>
      <section className="dashboard-metrics"><MetricCard icon={Users} value={`${data.stats.activeRoadmaps}`} label="Active roadmaps" accent="blue" detail={`${percentage}% focused`} /><MetricCard icon={CircleDollarSign} value={`${data.stats.bookmarks}`} label="Saved resources" accent="green" detail="Across your vault" /><MetricCard icon={Database} value={`${data.stats.savedBooks}`} label="Books in library" accent="purple" detail="Keep learning" /><MetricCard icon={FolderKanban} value={`${data.stats.savedProjects}`} label="Saved projects" accent="red" detail="Ideas to build" /></section>
      <div className="dashboard-grid dashboard-grid-top"><section className="dashboard-panel chart-panel"><div className="panel-heading"><div><h2>Learning activity</h2><p>Your weekly progress at a glance</p></div><select aria-label="Activity period" defaultValue="week"><option value="week">This week</option><option value="month">This month</option></select></div><BarChart roadmapCount={data.stats.activeRoadmaps} /></section><section className="dashboard-panel health-panel"><div className="panel-heading"><div><h2>Vault health</h2><p>Keep your workspace moving</p></div><select aria-label="Health period" defaultValue="today"><option value="today">Today</option><option value="week">This week</option></select></div><div className="health-gauge"><div className="gauge-ring" style={{ '--gauge': `${gauge}%` } as React.CSSProperties}><strong>{gauge}%</strong><span>Healthy</span></div></div><div className="health-legend"><span><i className="green-dot" /> On track <b>{data.stats.completedTopics}</b></span><span><i className="blue-dot" /> In progress <b>{data.stats.activeRoadmaps}</b></span><span><i className="red-dot" /> Needs focus <b>{data.stats.collections}</b></span></div><Link href="/#roadmaps" className="outline-action">View learning details <ArrowUpRight size={15} /></Link></section></div>
      <div className="dashboard-grid dashboard-grid-bottom"><section className="dashboard-panel utilization-panel"><div className="panel-heading"><div><h2>Resource utilization</h2><p>Your personal learning capacity</p></div><span className="pending-badge">{data.stats.collections} collections</span></div><div className="utilization-total"><strong>{Math.max(1, data.stats.completedTopics)}<small> topics</small></strong><span>Completed across your active roadmaps</span></div><div className="progress-line"><span style={{ width: `${Math.max(8, Math.min(100, percentage))}%` }} /></div><div className="utilization-rows"><div><span>Roadmap progress</span><b>{percentage}%</b></div><div><span>Saved resources</span><b>{data.stats.bookmarks}</b></div></div><Link href="/#explorer" className="text-action">Explore more resources <ArrowUpRight size={15} /></Link></section><section className="dashboard-panel"><div className="panel-heading"><div><h2>Needs your attention</h2><p>Small next steps, meaningful progress</p></div><span className="panel-icon"><AlertTriangle size={18} /></span></div><AttentionList data={data} /></section></div>
      {recommended.length > 0 && <section className="dashboard-panel roadmap-strip"><div className="panel-heading"><div><h2>Continue learning</h2><p>Pick up where you left off</p></div><Link href="/#roadmaps" className="text-action">View all <ArrowUpRight size={15} /></Link></div><div className="roadmap-cards">{recommended.map((roadmap) => <Link href={`/roadmaps/${encodeURIComponent(roadmap.id)}`} key={roadmap.id}><span className="roadmap-card-icon"><BarChart3 size={16} /></span><div><strong>{roadmap.name}</strong><small>{roadmap.completedTopics} of {roadmap.totalTopics} topics complete</small><div className="mini-progress"><span style={{ width: `${roadmap.completionPercent}%` }} /></div></div><b>{roadmap.completionPercent}%</b></Link>)}</div></section>}
    </div></div></motion.div>;
}

export function Dashboard() { return <Phase2Shell active="dashboard"><DashboardContent /></Phase2Shell>; }
