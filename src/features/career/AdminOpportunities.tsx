'use client';

import { useEffect, useState } from 'react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import { supabase } from '@/lib/supabase';
import { Loader2 } from 'lucide-react';

type Opp = { id: string; title: string; organization: string; category: string; is_verified: boolean; is_published: boolean; deadline: string | null; application_url: string | null };

function Content() {
  const { session, sessionLoading, openAuth, isAdmin } = usePhase2();
  const [items, setItems] = useState<Opp[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ title:'', organization:'', description:'', category:'INTERNSHIP', location:'', is_remote:false, eligibility:'', application_url:'', deadline:'', is_verified:false, is_published:true });

  const token = async () => (await supabase!.auth.getSession()).data.session?.access_token;
  const load = async () => {
    const t = await token(); if (!t) { setError('Sign in required.'); setLoading(false); return; }
    const res = await fetch('/api/admin/opportunities', { headers: { Authorization: `Bearer ${t}` } });
    const json = await res.json(); if (!res.ok) { setError(json.error || 'Failed'); setLoading(false); return; }
    setItems(json.opportunities ?? []); setLoading(false);
  };
  useEffect(() => { if (!sessionLoading && session && isAdmin) void load(); else if (!sessionLoading) setLoading(false); }, [session, sessionLoading, isAdmin]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = await token(); if (!t) return;
    const res = await fetch('/api/admin/opportunities', { method:'POST', headers:{'Content-Type':'application/json', Authorization:`Bearer ${t}`}, body: JSON.stringify(form) });
    const json = await res.json(); if (!res.ok) { setError(json.error || 'Failed'); return; }
    setForm({ title:'', organization:'', description:'', category:'INTERNSHIP', location:'', is_remote:false, eligibility:'', application_url:'', deadline:'', is_verified:false, is_published:true });
    await load();
  };
  const toggle = async (id: string, key: 'is_published'|'is_verified', value: boolean) => {
    const t = await token(); if (!t) return;
    await fetch('/api/admin/opportunities', { method:'PATCH', headers:{'Content-Type':'application/json', Authorization:`Bearer ${t}`}, body: JSON.stringify({ id, [key]: value }) });
    setItems((arr) => arr.map(x => x.id===id ? { ...x, [key]: value } : x));
  };

  if (!sessionLoading && !session) return <div className="mx-auto max-w-3xl py-12"><p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">Sign in to manage opportunities.</p><button onClick={()=>openAuth('signin')} className="mt-4 rounded-full bg-[#0F1115] px-5 py-2.5 text-sm font-semibold text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]">Sign in</button></div>;
  if (!sessionLoading && session && !isAdmin) return <div className="mx-auto max-w-3xl py-12 text-sm text-[#4B5563] dark:text-[#9CA3AF]">Administrator access is required.</div>;
  const input = "mt-1 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-sm dark:border-[#343B45] dark:bg-[#0F1115] dark:text-[#F3F4F6]";
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-3xl font-bold text-[#0F1115] dark:text-[#F3F4F6]">Manage Opportunities</h1>
      <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">Admin-only. Add real, verified opportunities only.</p>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <div className="mt-6 grid gap-6 lg:grid-cols-[420px_minmax(0,1fr)]">
        <form onSubmit={create} className="space-y-3 rounded-[24px] border border-[#D1D5DB] bg-white p-5 dark:border-[#343B45] dark:bg-[#171A1F]">
          {(['title','organization','location','application_url','deadline'] as const).map(k => <label key={k} className="block text-sm font-medium capitalize">{k.replace('_',' ')}<input value={(form as any)[k]} onChange={e=>setForm({...form,[k]:e.target.value})} className={input} type={k==='deadline'?'date':'text'} /></label>)}
          <label className="block text-sm font-medium">Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})} className={input}>{['INTERNSHIP','HACKATHON','COMPETITION','OPEN_SOURCE','STUDENT_PROGRAM','EVENT','SCHOLARSHIP'].map(c=><option key={c} value={c}>{c}</option>)}</select></label>
          <label className="block text-sm font-medium">Description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} className={input} rows={3} /></label>
          <label className="block text-sm font-medium">Eligibility<input value={form.eligibility} onChange={e=>setForm({...form,eligibility:e.target.value})} className={input} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_remote} onChange={e=>setForm({...form,is_remote:e.target.checked})} />Remote</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_verified} onChange={e=>setForm({...form,is_verified:e.target.checked})} />Verified</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_published} onChange={e=>setForm({...form,is_published:e.target.checked})} />Published</label>
          <button className="rounded-full bg-[#0F1115] px-5 py-2.5 text-sm font-semibold text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]">Create</button>
        </form>
        <div className="space-y-3">
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : items.map(o => (
            <div key={o.id} className="rounded-xl border border-[#D1D5DB] bg-white p-4 dark:border-[#343B45] dark:bg-[#171A1F]">
              <div className="flex items-start justify-between gap-3"><div><p className="font-medium text-[#0F1115] dark:text-[#F3F4F6]">{o.title}</p><p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">{o.organization} · {o.category}</p></div></div>
              <div className="mt-3 flex gap-2">
                <button onClick={() => void toggle(o.id,'is_published',!o.is_published)} className="rounded-full border border-[#D1D5DB] px-3 py-1 text-xs dark:border-[#343B45] dark:text-[#D1D5DB]">{o.is_published ? 'Unpublish':'Publish'}</button>
                <button onClick={() => void toggle(o.id,'is_verified',!o.is_verified)} className="rounded-full border border-[#D1D5DB] px-3 py-1 text-xs dark:border-[#343B45] dark:text-[#D1D5DB]">{o.is_verified ? 'Unverify':'Verify'}</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminOpportunities() { return <Phase2Shell active="none"><Content /></Phase2Shell>; }
