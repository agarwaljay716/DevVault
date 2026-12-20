import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { BookOpen, FileUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { createSafeStoragePath, normalizeText, safeExternalUrl, validateUpload } from '../utils/security';

type BookRow = { id: string; title: string; author: string; description: string; category_id: string; source_url: string; file_url: string | null; file_format: string; language: string; difficulty: string; publisher: string; licence: string; file_size: number | null; download_allowed: boolean; is_featured: boolean; is_published: boolean };
const EMPTY = { id: '', title: '', author: '', description: '', category_id: 'computer-science-fundamentals', source_url: '', file_url: null as string | null, file_format: 'PDF', language: 'English', difficulty: 'All Levels', publisher: '', licence: '', file_size: '', download_allowed: false, is_featured: false, is_published: false };

export function BooksAdminPanel({ onChanged }: { onChanged: () => void }) {
  const [books, setBooks] = useState<BookRow[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);

  const load = async () => {
    if (!supabase) return;
    const [bookResult, categoryResult] = await Promise.all([
      supabase.from('books').select('id,title,author,description,category_id,source_url,file_url,file_format,language,difficulty,publisher,licence,file_size,download_allowed,is_featured,is_published').order('updated_at', { ascending: false }),
      supabase.from('book_categories').select('id,name').order('sort_order'),
    ]);
    if (bookResult.error) setError(bookResult.error.message); else setBooks((bookResult.data ?? []) as BookRow[]);
    if (!categoryResult.error) setCategories(categoryResult.data ?? []);
  };
  useEffect(() => { void load(); }, []);
  const reset = () => { setForm(EMPTY); setFile(null); setError(''); };
  const edit = (book: BookRow) => setForm({ ...book, file_size: book.file_size?.toString() ?? '' });
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    try {
      const title = normalizeText(form.title, 180);
      const sourceUrl = safeExternalUrl(form.source_url);
      if (title.length < 2) throw new Error('Enter a book title with at least 2 characters.');
      if (!sourceUrl) throw new Error('The official source URL must use HTTPS.');
      await validateUpload(file);
      let filePath = form.file_url || null;
      if (file) {
        const id = form.id || `book-${crypto.randomUUID().slice(0, 10)}`;
        filePath = createSafeStoragePath(id, file);
        const upload = await supabase.storage.from('devvault-book-files').upload(filePath, file, { upsert: false, contentType: file.type });
        if (upload.error) throw upload.error;
      }
      const id = form.id || `book-${form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${crypto.randomUUID().slice(0, 6)}`;
      const { error: saveError } = await supabase.from('books').upsert({
        id,
        title,
        author: normalizeText(form.author, 180),
        description: normalizeText(form.description, 2000),
        category_id: form.category_id,
        source_url: sourceUrl,
        file_url: filePath,
        file_format: normalizeText(form.file_format, 40) || 'PDF',
        language: normalizeText(form.language, 80) || 'English',
        difficulty: form.difficulty,
        publisher: normalizeText(form.publisher, 180),
        licence: normalizeText(form.licence, 240),
        file_size: form.file_size ? Number(form.file_size) : file?.size ?? null,
        download_allowed: form.download_allowed,
        is_featured: form.is_featured,
        is_published: form.is_published,
        created_by: (await supabase.auth.getUser()).data.user?.id,
        updated_at: new Date().toISOString(),
      });
      if (saveError) throw saveError;
      reset(); await load(); onChanged();
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Unable to save book.'); }
  };
  const remove = async (book: BookRow) => {
    if (!supabase || !window.confirm(`Delete “${book.title}”?`)) return;
    const result = await supabase.from('books').delete().eq('id', book.id);
    if (result.error) setError(result.error.message); else { await load(); onChanged(); }
  };
  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const imported = event.target.files?.[0]; if (!imported || !supabase) return;
    setImporting(true); setError('');
    try {
      const text = await imported.text();
      let rows: Record<string, unknown>[];
      if (imported.name.toLowerCase().endsWith('.csv')) {
        const lines = text.split(/\r?\n/).filter(Boolean);
        const parseLine = (line: string) => line.split(/,(?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)/).map((value) => value.trim().replace(/^\"|\"$/g, '').replace(/\"\"/g, '\"'));
        const headers = parseLine(lines.shift() ?? '');
        rows = lines.map((line) => Object.fromEntries(parseLine(line).map((value, index) => [headers[index], value])));
      } else {
        const parsed = JSON.parse(text);
        rows = Array.isArray(parsed) ? parsed : parsed.books;
      }
      if (!Array.isArray(rows)) throw new Error('Import must contain a CSV header row or a JSON array/books array.');
      const userId = (await supabase.auth.getUser()).data.user?.id;
      const asBool = (value: unknown) => value === true || String(value ?? '').toLowerCase() === 'true' || String(value ?? '') === '1';
      const payload = rows.map((row) => ({
        id: typeof row.id === 'string' && row.id.trim() ? row.id.trim().slice(0, 120) : `book-${crypto.randomUUID().slice(0, 10)}`,
        title: normalizeText(String(row.title ?? ''), 180),
        author: normalizeText(String(row.author ?? ''), 180),
        description: normalizeText(String(row.description ?? ''), 2000),
        category_id: String(row.category_id ?? 'computer-science-fundamentals').slice(0, 120),
        source_url: safeExternalUrl(String(row.source_url ?? '')),
        file_url: typeof row.file_url === 'string' ? row.file_url.slice(0, 500) : null,
        file_format: normalizeText(String(row.file_format ?? 'PDF'), 40),
        language: normalizeText(String(row.language ?? 'English'), 80),
        difficulty: String(row.difficulty ?? 'All Levels'),
        publisher: normalizeText(String(row.publisher ?? ''), 180),
        licence: normalizeText(String(row.licence ?? ''), 240),
        file_size: row.file_size ? Number(row.file_size) : null,
        is_published: asBool(row.is_published),
        is_featured: asBool(row.is_featured),
        download_allowed: asBool(row.download_allowed),
        created_by: userId,
      }));
      const result = await supabase.from('books').upsert(payload);
      if (result.error) throw result.error;
      await load(); onChanged();
    } catch (importError) { setError(importError instanceof Error ? importError.message : 'Unable to import books.'); }
    finally { setImporting(false); event.target.value = ''; }
  };

  return <div className="space-y-4">
    <div className="flex items-center justify-between gap-3"><div><h3 className="text-sm font-extrabold text-ink-900 dark:text-white">Books &amp; PDFs ({books.length})</h3><p className="mt-1 text-xs text-ink-500 dark:text-slate-400">Manage metadata, source links, and authorized files.</p></div><label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-vault-blue dark:border-white/10"><BookOpen className="h-3.5 w-3.5" />{importing ? 'Importing…' : 'Import CSV / JSON'}<input type="file" accept="application/json,.json,text/csv,.csv" onChange={(event) => void importFile(event)} className="sr-only" /></label></div>
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">{error}</p>}
    <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="max-h-[62svh] space-y-2 overflow-y-auto pr-1">{books.map((book) => <article key={book.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3 dark:border-white/10"><div className="min-w-0"><p className="truncate text-sm font-bold text-ink-900 dark:text-white">{book.title}</p><p className="mt-0.5 truncate text-xs text-ink-500">{book.author || 'Author not provided'} · {book.is_published ? 'Published' : 'Draft'}</p></div><div className="flex shrink-0 gap-1"><button type="button" onClick={() => edit(book)} className="rounded-lg p-2 text-ink-600 hover:bg-slate-100 dark:text-slate-300"><Pencil className="h-4 w-4" /></button><button type="button" onClick={() => void remove(book)} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button></div></article>)}{!books.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-ink-500 dark:bg-slate-800">No books in Supabase yet. Import a JSON file or add one here.</p>}</div>
      <form onSubmit={(event) => void save(event)} className="space-y-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/70"><div className="flex items-center justify-between"><h4 className="text-sm font-extrabold dark:text-white">{form.id ? 'Edit book' : 'Add book'}</h4><button type="button" onClick={reset} className="inline-flex items-center gap-1 text-xs font-bold text-vault-blue"><Plus className="h-3.5 w-3.5" />New</button></div><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Book title" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-slate-900 dark:text-white" /><input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} placeholder="Author" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-slate-900 dark:text-white" /><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" rows={3} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-slate-900 dark:text-white" /><div className="grid grid-cols-2 gap-2"><select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-sm dark:border-white/10 dark:bg-slate-900 dark:text-white">{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-sm dark:border-white/10 dark:bg-slate-900 dark:text-white">{['All Levels','Beginner','Intermediate','Advanced'].map((item) => <option key={item}>{item}</option>)}</select></div><input required type="url" value={form.source_url} onChange={(e) => setForm({ ...form, source_url: e.target.value })} placeholder="Official source URL" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-slate-900 dark:text-white" /><label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-white/20 dark:bg-slate-900 dark:text-slate-300"><FileUp className="h-4 w-4" /><span className="truncate">{file?.name ?? 'Upload authorized PDF or cover'}</span><input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="sr-only" /></label><input value={form.publisher} onChange={(e) => setForm({ ...form, publisher: e.target.value })} placeholder="Publisher / source" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-slate-900 dark:text-white" /><input value={form.licence} onChange={(e) => setForm({ ...form, licence: e.target.value })} placeholder="Licence (required for downloadable files)" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-slate-900 dark:text-white" /><div className="grid grid-cols-2 gap-2"><label className="flex items-center gap-2 text-xs font-semibold dark:text-slate-300"><input type="checkbox" checked={form.download_allowed} onChange={(e) => setForm({ ...form, download_allowed: e.target.checked })} />Download allowed</label><label className="flex items-center gap-2 text-xs font-semibold dark:text-slate-300"><input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />Featured</label></div><label className="flex items-center gap-2 text-xs font-semibold dark:text-slate-300"><input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} />Published</label><button type="submit" className="w-full rounded-xl bg-vault-blue px-4 py-2.5 text-sm font-bold text-white">Save book</button></form>
    </div>
  </div>;
}
