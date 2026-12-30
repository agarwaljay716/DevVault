'use client';

import { useEffect, useState } from 'react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { supabase } from '@/lib/supabase';
import { Loader2, ShieldCheck } from 'lucide-react';

type Report = { id: string; project_id: string | null; comment_id: string | null; reason: string; details: string; status: string; created_at: string };

function Content() {
 const { session, sessionLoading, openAuth, isAdmin } = usePhase2();
 const [reports, setReports] = useState<Report[]>([]);
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState<string | null>(null);

 const load = async () => {
 const { data: { session: fresh } } = await supabase!.auth.getSession();
 const token = fresh?.access_token;
 if (!token) { setError('Sign in required.'); setLoading(false); return; }
 const res = await fetch('/api/admin/moderation', { headers: { Authorization: `Bearer ${token}` } });
 const json = await res.json();
 if (!res.ok) { setError(json.error || 'Could not load reports.'); setLoading(false); return; }
 setReports(json.reports ?? []); setLoading(false);
 };

 useEffect(() => { if (!sessionLoading && session && isAdmin) void load(); else if (!sessionLoading) setLoading(false); }, [session, sessionLoading, isAdmin]);

 const setStatus = async (id: string, status: string) => {
 const { data: { session: fresh } } = await supabase!.auth.getSession();
 const token = fresh?.access_token; if (!token) return;
 const res = await fetch('/api/admin/moderation', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ id, status }) });
 if (res.ok) setReports((r) => r.map(x => x.id === id ? { ...x, status } : x));
 };

 if (!sessionLoading && !session) return <div className="mx-auto max-w-3xl py-12"><p className="text-sm text-[var(--text-muted)]">Sign in to review reports.</p><button onClick={() => openAuth('signin')} className="mt-4 rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white dark:bg-[var(--surface-2)] dark:text-[var(--text)]">Sign in</button></div>;
 if (!sessionLoading && session && !isAdmin) return <div className="mx-auto max-w-3xl py-12 text-sm text-[var(--text-muted)]">Administrator access is required.</div>;

 return (
 <div className="mx-auto max-w-5xl">
 <div className="mb-6"><p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-white px-3 py-1 text-xs font-semibold text-[var(--text-muted)] dark:border-[var(--border)] dark:bg-[var(--surface)] dark:text-[var(--text-muted)]"><ShieldCheck className="h-3.5 w-3.5" /> Admin</p><h1 className="mt-4 font-display text-3xl font-bold text-[var(--text)]">Moderation Reports</h1></div>
 {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : error ? <p className="text-sm text-red-600">{error}</p> : reports.length === 0 ? <p className="text-sm text-[var(--text-muted)]">No reports.</p> : (
 <div className="space-y-3">{reports.map((r) => (
 <div key={r.id} className="rounded-xl border border-[var(--border)] bg-white p-4 dark:border-[var(--border)] dark:bg-[var(--surface)]">
 <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-medium text-[var(--text)]">{r.reason}</p><span className="text-xs text-[var(--text-muted)]">{r.status}</span></div>
 {r.details && <p className="mt-1 text-sm text-[var(--text-muted)]">{r.details}</p>}
 <p className="mt-2 text-[11px] text-[var(--text-muted)]">{new Date(r.created_at).toLocaleString()} {r.project_id ? `· project ${r.project_id}` : ''}</p>
 <div className="mt-3 flex gap-2">{['REVIEWING','RESOLVED','DISMISSED'].map(s => <button key={s} onClick={() => void setStatus(r.id, s)} className="rounded-full border border-[var(--border)] px-3 py-1 text-xs dark:border-[var(--border)] dark:text-[var(--text-secondary)]">{s}</button>)}</div>
 </div>
 ))}</div>
 )}
 </div>
 );
}

export function ModerationPage() { return <Phase2Shell active="none"><Content /></Phase2Shell>; }
