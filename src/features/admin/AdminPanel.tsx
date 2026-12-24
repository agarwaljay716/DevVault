import { FormEvent, useEffect, useState } from 'react';
import { Check, FileUp, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { LANGUAGE_OPTIONS, LevelFilter, ResourceCategory } from '@/types/devvault';
import { RESOURCE_BUCKET, supabase } from '@/lib/supabase';
import { BooksAdminPanel } from '@/features/books/BooksAdminPanel';
import { createSafeStoragePath, normalizeText, safeExternalUrl, validateUpload } from '@/utils/security';

type ResourceRecord = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: ResourceCategory;
  type: 'REPO' | 'BOOK' | 'ROADMAP' | 'TOOL' | 'DOC';
  language: string;
  languages: string[];
  level: LevelFilter;
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | null;
  format: string;
  format_label: string;
  url: string | null;
  storage_path: string | null;
  badge: string;
  metric: string;
  tags: string[];
  highlights: string[];
  featured: boolean;
  status: 'draft' | 'published' | 'archived';
};

function inferResourceType(category: ResourceCategory) {
  if (category === 'roadmap') return 'ROADMAP';
  if (category === 'github-repo') return 'REPO';
  if (category === 'dev-tool') return 'TOOL';
  return 'DOC';
}

function inferResourceFormat(label: string, type: ResourceRecord['type'], file: File | null) {
  const value = label.toLowerCase();
  if (type === 'BOOK' || file?.type === 'application/pdf' || value.includes('pdf')) return 'PDF';
  if (value.includes('youtube') || value.includes('video')) return 'VIDEO';
  if (['interactive', 'playground', 'practice', 'visualizer', 'web editor', 'visual', ' lab', 'sandbox'].some((word) => value.includes(word))) {
    return 'INTERACTIVE';
  }
  return 'WEB';
}

const CATEGORIES: ResourceCategory[] = [
  'roadmap', 'course-docs', 'handbook', 'github-repo', 'dev-tool', 'dsa',
];
const LEVELS: LevelFilter[] = ['All Levels', 'Beginner', 'Intermediate', 'Advanced'];
const RESOURCE_PAGE_SIZE = 12;
const EMPTY_FORM = {
  id: '',
  title: '',
  subtitle: '',
  description: '',
  category: 'course-docs' as ResourceCategory,
  language: 'Multi-Language',
  level: 'All Levels' as LevelFilter,
  format: 'External Resource',
  url: '',
  badge: 'RESOURCE',
  metric: 'Curated resource',
  tags: '',
  highlights: '',
  featured: false,
  status: 'draft' as ResourceRecord['status'],
};

interface AdminPanelProps {
  onClose: () => void;
  onChanged: () => void;
}

export function AdminPanel({ onClose, onChanged }: AdminPanelProps) {
  const [resources, setResources] = useState<ResourceRecord[]>([]);
  const [resourceQuery, setResourceQuery] = useState('');
  const [resourceLevel, setResourceLevel] = useState<LevelFilter>('All Levels');
  const [visibleCount, setVisibleCount] = useState(RESOURCE_PAGE_SIZE);
  const [form, setForm] = useState(EMPTY_FORM);
  const [file, setFile] = useState<File | null>(null);
  const [existingPath, setExistingPath] = useState<string | null>(null);
  const [removeExistingFile, setRemoveExistingFile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [activeSection, setActiveSection] = useState<'resources' | 'books'>('resources');

  const loadResources = async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from('resources')
      .select('id,slug,title,subtitle,description,category,type,language,languages,level,difficulty,format,format_label,url,storage_path,badge,metric,tags,highlights,is_featured,status')
      .order('updated_at', { ascending: false });
    if (queryError) setError(queryError.message);
    else {
      setResources((data ?? []).map((row) => ({
        ...row,
        format: row.format_label,
        featured: row.is_featured,
      })) as ResourceRecord[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadResources();
  }, []);

  const normalizedQuery = resourceQuery.trim().toLowerCase();
  const filteredResources = resources.filter((resource) => {
      if (resourceLevel !== 'All Levels' && resource.level !== resourceLevel) return false;
      if (!normalizedQuery) return true;
      return [
        resource.title,
        resource.subtitle,
        resource.description,
        resource.category,
        resource.language,
        resource.format,
        resource.status,
        ...(resource.tags ?? []),
      ].some((value) => value?.toLowerCase().includes(normalizedQuery));
    });
  const visibleResources = filteredResources.slice(0, visibleCount);

  const beginEdit = (resource: ResourceRecord) => {
    setForm({
      id: resource.id,
      title: resource.title,
      subtitle: resource.subtitle ?? '',
      description: resource.description ?? '',
      category: resource.category,
      language: resource.language,
      level: resource.level,
      format: resource.format,
      url: resource.url ?? '',
      badge: resource.badge,
      metric: resource.metric,
      tags: (resource.tags ?? []).join(', '),
      highlights: (resource.highlights ?? []).join(', '),
      featured: resource.featured,
      status: resource.status,
    });
    setExistingPath(resource.storage_path);
    setRemoveExistingFile(false);
    setFile(null);
    setError('');
    document.getElementById('admin-resource-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setExistingPath(null);
    setRemoveExistingFile(false);
    setFile(null);
    setError('');
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setSaving(true);
    setError('');
    const title = normalizeText(form.title, 180);
    const subtitle = normalizeText(form.subtitle, 500);
    const description = normalizeText(form.description || form.subtitle, 2000);
    const externalUrl = safeExternalUrl(form.url);
    if (title.length < 2) {
      setError('Enter a resource title with at least 2 characters.');
      setSaving(false);
      return;
    }
    if (!file && form.url.trim() && !externalUrl) {
      setError('Resource links must use HTTPS.');
      setSaving(false);
      return;
    }
    try {
      await validateUpload(file);
    } catch (validationError) {
      setError(validationError instanceof Error ? validationError.message : 'Invalid upload.');
      setSaving(false);
      return;
    }
    let resourceId = form.id;
    if (!resourceId) {
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      resourceId = `admin-${slug}-${crypto.randomUUID().slice(0, 8)}`;
    }
    const nextPath = file
      ? createSafeStoragePath(resourceId, file)
      : removeExistingFile ? null : existingPath;
    let uploadedPath: string | null = null;

    try {
      if (file && nextPath) {
        const { error: uploadError } = await supabase.storage
          .from(RESOURCE_BUCKET)
          .upload(nextPath, file, { upsert: false, contentType: file.type });
        if (uploadError) throw uploadError;
        uploadedPath = nextPath;
      }

      const existingType = resources.find((resource) => resource.id === form.id)?.type;
      const resourceType = existingType === 'BOOK' ? 'BOOK' : inferResourceType(form.category);
      const formatLabel = file ? 'Uploaded Resource' : form.format.trim();
      const payload = {
        id: resourceId,
        slug: resourceId.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
         title,
         subtitle,
         description,
        category: form.category,
        type: resourceType,
        language: form.language,
        languages: form.language === 'Multi-Language' ? [...LANGUAGE_OPTIONS] : [form.language],
        level: form.level,
        difficulty: form.level === 'All Levels' ? null : form.level.toUpperCase(),
        format: inferResourceFormat(formatLabel, resourceType, file),
        format_label: formatLabel,
         url: file || nextPath ? null : externalUrl || null,
         storage_path: nextPath,
         badge: normalizeText(form.badge, 40) || 'RESOURCE',
         metric: normalizeText(form.metric, 120) || 'Curated resource',
         tags: form.tags.split(',').map((tag) => normalizeText(tag, 60)).filter(Boolean).slice(0, 30),
         highlights: form.highlights.split(',').map((item) => normalizeText(item, 180)).filter(Boolean).slice(0, 20),
        is_featured: form.featured,
        status: form.status,
        created_by: (await supabase.auth.getUser()).data.user?.id,
        updated_at: new Date().toISOString(),
      };
      const { error: saveError } = await supabase.from('resources').upsert(payload);
      if (saveError) throw saveError;

      if (existingPath && existingPath !== nextPath) {
        await supabase.storage.from(RESOURCE_BUCKET).remove([existingPath]);
      }
      resetForm();
      await loadResources();
      onChanged();
    } catch (saveError) {
      if (uploadedPath) await supabase.storage.from(RESOURCE_BUCKET).remove([uploadedPath]);
      setError(saveError instanceof Error ? saveError.message : 'Unable to save the resource.');
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (resource: ResourceRecord, status: ResourceRecord['status']) => {
    if (!supabase) return;
    const { error: updateError } = await supabase
      .from('resources')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', resource.id);
    if (updateError) setError(updateError.message);
    else {
      await loadResources();
      onChanged();
    }
  };

  const deleteResource = async (resource: ResourceRecord) => {
    if (!supabase) return;
    if (!window.confirm(`Delete “${resource.title}” permanently?`)) return;
    const { error: deleteError } = await supabase.from('resources').delete().eq('id', resource.id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    if (resource.storage_path) {
      await supabase.storage.from(RESOURCE_BUCKET).remove([resource.storage_path]);
    }
    await loadResources();
    onChanged();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink-950/55 p-3 backdrop-blur-sm sm:p-6">
      <section className="admin-panel flex max-h-[92svh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] border border-[#D1D5DB] bg-white text-[#0F1115] shadow-[0_30px_100px_-35px_rgba(0,0,0,0.18)] dark:border-[#2A2F36] dark:bg-[#12151A] dark:text-[#F3F4F6] dark:shadow-[0_30px_100px_-35px_rgba(0,0,0,0.9)]">
        <header className="flex items-center justify-between border-b border-slate-900/10 px-5 py-4 dark:border-[#0F1115]/10 dark:border-white/10 sm:px-7">
          <div>
            <h2 className="text-xl font-extrabold text-[#0F1115] dark:text-[#F3F4F6]">Resource Admin</h2>
            <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">Create, edit, publish, and remove resources.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close admin panel" className="rounded-full border p-2 text-[#4B5563] dark:text-[#9CA3AF] dark:border-white/15 dark:text-[#2A2F36] dark:text-[#D1D5DB]"><X className="h-4 w-4" /></button>
        </header>

        <div className="flex gap-2 border-b border-slate-900/10 px-5 pt-3 dark:border-[#0F1115]/10 dark:border-white/10 sm:px-7">
          <button type="button" onClick={() => setActiveSection('resources')} className={`rounded-t-xl px-4 py-2 text-sm font-bold ${activeSection === 'resources' ? 'bg-[#0F1115] text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]' : 'text-[#4B5563] dark:text-[#9CA3AF]'}`}>Resources</button>
          <button type="button" onClick={() => setActiveSection('books')} className={`rounded-t-xl px-4 py-2 text-sm font-bold ${activeSection === 'books' ? 'bg-[#0F1115] text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]' : 'text-[#4B5563] dark:text-[#9CA3AF]'}`}>Books &amp; PDFs</button>
        </div>

        {activeSection === 'books' ? <div className="min-h-0 flex-1 overflow-y-auto p-5 lg:p-7"><BooksAdminPanel onChanged={onChanged} /></div> : <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto p-5 lg:grid-cols-[1.1fr_0.9fr] lg:p-7">
          <div>
            <h3 className="mb-3 text-sm font-extrabold text-[#0F1115] dark:text-[#F3F4F6]">Resources ({resources.length})</h3>
            <label className="mb-3 flex items-center gap-2 rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-3 ">
              <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-400" />
              <input
                type="search"
                value={resourceQuery}
                onChange={(event) => {
                  setResourceQuery(event.target.value);
                  setVisibleCount(RESOURCE_PAGE_SIZE);
                }}
                placeholder="Search resources by name, category, tag…"
                aria-label="Search admin resources"
                className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-ink-900 outline-none placeholder:text-ink-400 dark:text-[#F3F4F6]"
              />
            </label>
            <select
              value={resourceLevel}
              onChange={(event) => {
                setResourceLevel(event.target.value as LevelFilter);
                setVisibleCount(RESOURCE_PAGE_SIZE);
              }}
              aria-label="Filter admin resources by difficulty"
              className="mb-3 w-full rounded-xl border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm font-semibold text-[#0F1115] dark:border-white/10 dark:bg-[#171A1F] dark:text-[#F3F4F6]"
            >
              {LEVELS.map((level) => <option key={level}>{level}</option>)}
            </select>
            {loading ? <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">Loading resources…</p> : (
              <div className="space-y-2">
                {visibleResources.map((resource) => (
                  <article key={resource.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#D1D5DB] dark:border-[#2A2F36] p-3 dark:border-[#0F1115]/10 dark:border-white/10">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#0F1115] dark:text-[#F3F4F6]">{resource.title}</p>
                      <p className="mt-0.5 text-xs text-[#4B5563] dark:text-[#9CA3AF]">{resource.category} · {resource.status}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button type="button" onClick={() => void setStatus(resource, resource.status === 'published' ? 'draft' : 'published')} title={resource.status === 'published' ? 'Unpublish' : 'Publish'} className="rounded-lg p-2 text-[#2A2F36] hover:bg-[#0F1115] dark:bg-[#F3F4F6] dark:text-[#2A2F36] dark:text-[#D1D5DB] dark:hover:bg-[#E5E7EB] dark:bg-[#2A2F36]/40">{resource.status === 'published' ? <Check className="h-4 w-4" /> : <span className="text-xs font-bold">Publish</span>}</button>
                      <button type="button" onClick={() => beginEdit(resource)} aria-label={`Edit ${resource.title}`} className="rounded-lg p-2 text-[#4B5563] dark:text-[#9CA3AF] hover:bg-[#2A2F36] dark:hover:bg-white/[0.05] hover:text-[#0F1115] dark:hover:text-[#F3F4F6] dark:text-[#2A2F36] dark:text-[#D1D5DB] dark:hover:bg-[#E5E7EB] dark:bg-[#2A2F36]"><Pencil className="h-4 w-4" /></button>
                      <button type="button" onClick={() => void deleteResource(resource)} aria-label={`Delete ${resource.title}`} className="rounded-lg p-2 text-[#2A2F36] dark:text-[#D1D5DB] hover:bg-[#2A2F36] dark:hover:bg-white/[0.05] hover:text-[#0F1115] dark:hover:text-[#F3F4F6] dark:hover:bg-[#E5E7EB] dark:bg-[#2A2F36]"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </article>
                ))}
                {!resources.length && <p className="rounded-xl bg-slate-100 p-4 text-sm text-[#4B5563] dark:bg-slate-800 dark:text-[#9CA3AF]">No database resources yet.</p>}
                {resources.length > 0 && filteredResources.length === 0 && <p className="rounded-xl bg-slate-100 p-4 text-sm text-[#4B5563] dark:bg-slate-800 dark:text-[#9CA3AF]">No resources match “{resourceQuery}”.</p>}
                {filteredResources.length > visibleResources.length && (
                  <div className="pt-2 text-center">
                    <p className="mb-2 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                      Showing {visibleResources.length} of {filteredResources.length} resources
                    </p>
                    <button
                      type="button"
                      onClick={() => setVisibleCount((count) => count + RESOURCE_PAGE_SIZE)}
                      className="rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] px-4 py-2 text-sm font-bold text-[#2A2F36] hover:bg-[#0F1115] dark:bg-[#F3F4F6] dark:border-[#0F1115]/10 dark:border-white/10 dark:hover:bg-[#E5E7EB] dark:bg-[#2A2F36]"
                    >
                      Show more resources
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <form id="admin-resource-form" onSubmit={(event) => void handleSave(event)} className="space-y-3 rounded-2xl bg-slate-100 p-4 dark:bg-slate-800/70">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-extrabold text-[#0F1115] dark:text-[#F3F4F6]">{form.id ? 'Edit resource' : 'Add resource'}</h3>
              <button type="button" onClick={resetForm} className="inline-flex items-center gap-1 text-xs font-bold text-[#2A2F36] dark:text-[#D1D5DB]"><Plus className="h-3.5 w-3.5" />New</button>
            </div>
            {error && <p role="alert" className="rounded-xl bg-[#E5E7EB] dark:bg-[#2A2F36] p-3 text-xs font-semibold text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">{error}</p>}
            <input required maxLength={180} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Resource title" className="w-full rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-3 py-2.5 text-sm text-[#0F1115] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:border-[#9CA3AF] focus:outline-none" />
            <input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} placeholder="Short summary" className="w-full rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-3 py-2.5 text-sm text-[#0F1115] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:border-[#9CA3AF] focus:outline-none" />
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" rows={3} className="w-full rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-3 py-2.5 text-sm text-[#0F1115] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:border-[#9CA3AF] focus:outline-none" />
            <div className="grid grid-cols-2 gap-2">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ResourceCategory })} className="rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-2 py-2 text-sm  dark:text-[#F3F4F6]">{CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}</select>
              <select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} className="rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-2 py-2 text-sm  dark:text-[#F3F4F6]">{LANGUAGE_OPTIONS.map((language) => <option key={language}>{language}</option>)}</select>
              <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value as LevelFilter })} className="rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-2 py-2 text-sm  dark:text-[#F3F4F6]">{LEVELS.map((level) => <option key={level}>{level}</option>)}</select>
              <input value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })} placeholder="Format (course, book...)" className="min-w-0 rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-2 py-2 text-sm  dark:text-[#F3F4F6]" />
            </div>
            <input type="url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://resource-url (optional with upload)" className="w-full rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-3 py-2.5 text-sm text-[#0F1115] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:border-[#9CA3AF] focus:outline-none" />
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2.5 text-sm text-[#4B5563] dark:text-[#9CA3AF] dark:border-[#0F1115]/15 dark:border-white/20 dark:bg-slate-900 dark:text-[#2A2F36] dark:text-[#D1D5DB]">
              <FileUp className="h-4 w-4" /><span className="min-w-0 flex-1 truncate">{file?.name ?? (existingPath ? 'Replace uploaded file (optional)' : 'Upload PDF or permitted file (max 20 MB)')}</span>
              <input type="file" accept=".pdf,.txt,.md,.png,.jpg,.jpeg,.webp,.zip" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="sr-only" />
            </label>
            {existingPath && !file && (
              <label className="flex items-center gap-2 text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF]">
                <input type="checkbox" checked={removeExistingFile} onChange={(e) => setRemoveExistingFile(e.target.checked)} />
                Remove the uploaded file and use the external URL
              </label>
            )}
            <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="Tags, comma separated" className="w-full rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-3 py-2.5 text-sm text-[#0F1115] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:border-[#9CA3AF] focus:outline-none" />
            <input value={form.highlights} onChange={(e) => setForm({ ...form, highlights: e.target.value })} placeholder="Highlights, comma separated" className="w-full rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-3 py-2.5 text-sm text-[#0F1115] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:border-[#9CA3AF] focus:outline-none" />
            <div className="grid grid-cols-2 gap-2">
              <input value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} placeholder="Badge" className="min-w-0 rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-2 py-2 text-sm  dark:text-[#F3F4F6]" />
              <input value={form.metric} onChange={(e) => setForm({ ...form, metric: e.target.value })} placeholder="Metric label" className="min-w-0 rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-2 py-2 text-sm  dark:text-[#F3F4F6]" />
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-ink-700 dark:text-[#2A2F36] dark:text-[#D1D5DB]"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />Feature on homepage</label>
            <div className="grid grid-cols-2 gap-2">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ResourceRecord['status'] })} className="rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-3 py-2 text-sm text-[#0F1115] dark:text-[#F3F4F6]  dark:text-[#F3F4F6]"><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select>
            <button disabled={saving} type="submit" className="rounded-xl bg-[#0F1115] px-4 py-2 text-sm font-bold text-white dark:bg-[#F3F4F6] dark:text-[#0F1115] disabled:opacity-60">{saving ? 'Saving…' : form.id ? 'Save changes' : 'Save resource'}</button>
            </div>
          </form>
        </div>}
      </section>
    </div>
  );
}


