import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { BookOpen, FileUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { createSafeStoragePath, normalizeText, safeExternalUrl, validateUpload } from '../utils/security';

type BookRow = {
  id: string;
  title: string;
  author: string;
  description: string;
  category_id: string;
  cover_image_url: string | null;
  source_url: string;
  file_url: string | null;
  file_format: string;
  language: string;
  difficulty: string;
  publisher: string;
  licence: string;
  file_size: number | null;
  download_allowed: boolean;
  table_of_contents: string[];
  is_featured: boolean;
  is_published: boolean;
};

type BookDetailQueryRow = {
  id: string;
  category_id: string;
  cover_image_url: string | null;
  source_url: string;
  file_url: string | null;
  file_format: string;
  publisher: string;
  licence: string;
  file_size: number | null;
  download_allowed: boolean;
  table_of_contents: string[];
};

type ResourceQueryRow = {
  id: string;
  title: string;
  author: string | null;
  description: string;
  language: string;
  level: string;
  is_featured: boolean;
  status: 'draft' | 'published' | 'archived';
};

const EMPTY = {
  id: '',
  title: '',
  author: '',
  description: '',
  category_id: 'computer-science-fundamentals',
  cover_image_url: '',
  source_url: '',
  file_url: null as string | null,
  file_format: 'PDF',
  language: 'English',
  difficulty: 'All Levels',
  publisher: '',
  licence: '',
  file_size: '',
  download_allowed: false,
  table_of_contents: [] as string[],
  is_featured: false,
  is_published: false,
};

function slugForId(id: string) {
  return id
    .replace(/^res-/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120) || `book-${crypto.randomUUID().slice(0, 8)}`;
}

function toDifficulty(level: string) {
  if (level === 'Beginner') return 'BEGINNER';
  if (level === 'Intermediate') return 'INTERMEDIATE';
  if (level === 'Advanced') return 'ADVANCED';
  return null;
}

function toFormat(fileFormat: string, file?: File | null) {
  const label = `${fileFormat} ${file?.type ?? ''}`.toLowerCase();
  return label.includes('pdf') ? 'PDF' : 'WEB';
}

function resourcePayload(input: {
  id: string;
  title: string;
  author: string;
  description: string;
  categoryId: string;
  sourceUrl: string;
  fileFormat: string;
  fileSize: number | null;
  language: string;
  difficulty: string;
  publisher: string;
  licence: string;
  downloadAllowed: boolean;
  isFeatured: boolean;
  isPublished: boolean;
  userId: string | undefined;
  file?: File | null;
}) {
  const formatLabel = input.fileFormat || 'PDF';
  const fileSizeLabel = input.fileSize ? `${(input.fileSize / 1048576).toFixed(1)} MB` : 'Free access';
  return {
    id: input.id,
    slug: slugForId(input.id),
    title: input.title,
    subtitle: '',
    description: input.description,
    category: 'handbook',
    type: 'BOOK',
    language: input.language || 'English',
    languages: [input.language || 'English'],
    level: input.difficulty,
    difficulty: toDifficulty(input.difficulty),
    format: toFormat(formatLabel, input.file),
    format_label: formatLabel,
    url: input.sourceUrl,
    badge: 'BOOK',
    metric: fileSizeLabel,
    tags: ['Books & PDFs', input.categoryId, input.publisher].filter(Boolean),
    highlights: [
      'Free access from the official source',
      input.licence,
      input.downloadAllowed ? 'Download permitted' : 'Read online',
    ].filter(Boolean),
    author: input.author || null,
    is_featured: input.isFeatured,
    status: input.isPublished ? 'published' : 'draft',
    created_by: input.userId,
    updated_at: new Date().toISOString(),
  };
}

function detailPayload(input: {
  id: string;
  categoryId: string;
  coverImageUrl: string | null;
  sourceUrl: string;
  fileUrl: string | null;
  fileFormat: string;
  publisher: string;
  licence: string;
  fileSize: number | null;
  downloadAllowed: boolean;
  tableOfContents: string[];
  userId: string | undefined;
}) {
  return {
    id: input.id,
    category_id: input.categoryId,
    cover_image_url: input.coverImageUrl,
    source_url: input.sourceUrl,
    file_url: input.fileUrl,
    file_format: input.fileFormat || 'PDF',
    publisher: input.publisher || 'Official source',
    licence: input.licence || 'See official source',
    file_size: input.fileSize,
    download_allowed: input.downloadAllowed,
    table_of_contents: input.tableOfContents,
    created_by: input.userId,
    updated_at: new Date().toISOString(),
  };
}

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
      supabase
        .from('book_details')
        .select('id,category_id,cover_image_url,source_url,file_url,file_format,publisher,licence,file_size,download_allowed,table_of_contents')
        .order('updated_at', { ascending: false }),
      supabase.from('book_categories').select('id,name').order('sort_order'),
    ]);
    if (bookResult.error) {
      setError(bookResult.error.message);
    } else {
      const details = (bookResult.data ?? []) as BookDetailQueryRow[];
      const ids = details.map((detail) => detail.id);
      const resourceResult = ids.length
        ? await supabase
            .from('resources')
            .select('id,title,author,description,language,level,is_featured,status')
            .in('id', ids)
        : { data: [], error: null };
      if (resourceResult.error) {
        setError(resourceResult.error.message);
      } else {
        const resources = new Map(
          ((resourceResult.data ?? []) as ResourceQueryRow[]).map((resource) => [resource.id, resource])
        );
        setBooks(details.flatMap((detail) => {
          const resource = resources.get(detail.id);
          if (!resource) return [];
          return [{
            ...detail,
            title: resource.title,
            author: resource.author ?? '',
            description: resource.description,
            language: resource.language,
            difficulty: resource.level,
            is_featured: resource.is_featured,
            is_published: resource.status === 'published',
          }];
        }));
      }
    }
    if (!categoryResult.error) setCategories(categoryResult.data ?? []);
  };

  useEffect(() => { void load(); }, []);

  const reset = () => { setForm(EMPTY); setFile(null); setError(''); };

  const edit = (book: BookRow) => setForm({
    ...book,
    author: book.author === 'See official source' ? '' : book.author,
    cover_image_url: book.cover_image_url ?? '',
    file_size: book.file_size?.toString() ?? '',
    table_of_contents: book.table_of_contents ?? [],
  });

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    let uploadedPath: string | null = null;
    try {
      const title = normalizeText(form.title, 180);
      const sourceUrl = safeExternalUrl(form.source_url);
      if (title.length < 2) throw new Error('Enter a book title with at least 2 characters.');
      if (!sourceUrl) throw new Error('The official source URL must use HTTPS.');
      await validateUpload(file);
      const userId = (await supabase.auth.getUser()).data.user?.id;
      if (!userId) throw new Error('Sign in again to save books.');
      const id = form.id || `book-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'untitled'}-${crypto.randomUUID().slice(0, 6)}`;
      let filePath = form.file_url || null;
      if (file) {
        filePath = createSafeStoragePath(id, file);
        const upload = await supabase.storage
          .from('devvault-book-files')
          .upload(filePath, file, { upsert: false, contentType: file.type });
        if (upload.error) throw upload.error;
        uploadedPath = filePath;
      }
      const fileFormat = normalizeText(form.file_format, 40) || 'PDF';
      const fileSize = form.file_size ? Number(form.file_size) : file?.size ?? null;
      const categoryId = form.category_id || 'computer-science-fundamentals';
      const author = normalizeText(form.author, 180);
      const publisher = normalizeText(form.publisher, 180);
      const licence = normalizeText(form.licence, 240);
      const savedResource = await supabase.from('resources').upsert(resourcePayload({
        id,
        title,
        author,
        description: normalizeText(form.description, 2000),
        categoryId,
        sourceUrl,
        fileFormat,
        fileSize,
        language: normalizeText(form.language, 80) || 'English',
        difficulty: form.difficulty,
        publisher,
        licence,
        downloadAllowed: form.download_allowed,
        isFeatured: form.is_featured,
        isPublished: form.is_published,
        userId,
        file,
      }));
      if (savedResource.error) throw savedResource.error;
      const savedDetail = await supabase.from('book_details').upsert(detailPayload({
        id,
        categoryId,
        coverImageUrl: form.cover_image_url.trim() || null,
        sourceUrl,
        fileUrl: filePath,
        fileFormat,
        publisher,
        licence,
        fileSize,
        downloadAllowed: form.download_allowed,
        tableOfContents: form.table_of_contents,
        userId,
      }));
      if (savedDetail.error) throw savedDetail.error;
      reset();
      await load();
      onChanged();
    } catch (saveError) {
      if (uploadedPath) await supabase.storage.from('devvault-book-files').remove([uploadedPath]);
      setError(saveError instanceof Error ? saveError.message : 'Unable to save book.');
    }
  };

  const remove = async (book: BookRow) => {
    if (!supabase || !window.confirm(`Delete â€œ${book.title}â€?`)) return;
    const result = await supabase.from('resources').delete().eq('id', book.id);
    if (result.error) {
      setError(result.error.message);
    } else {
      if (book.file_url && !/^https?:\/\//i.test(book.file_url)) {
        await supabase.storage.from('devvault-book-files').remove([book.file_url]);
      }
      await load();
      onChanged();
    }
  };

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const imported = event.target.files?.[0];
    if (!imported || !supabase) return;
    setImporting(true);
    setError('');
    try {
      const text = await imported.text();
      let rows: Record<string, unknown>[];
      if (imported.name.toLowerCase().endsWith('.csv')) {
        const lines = text.split(/\r?\n/).filter(Boolean);
        const parseLine = (line: string) => line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((value) => value.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
        const headers = parseLine(lines.shift() ?? '');
        rows = lines.map((line) => Object.fromEntries(parseLine(line).map((value, index) => [headers[index], value])));
      } else {
        const parsed = JSON.parse(text);
        rows = Array.isArray(parsed) ? parsed : parsed.books;
      }
      if (!Array.isArray(rows)) throw new Error('Import must contain a CSV header row or a JSON array/books array.');
      const userId = (await supabase.auth.getUser()).data.user?.id;
      if (!userId) throw new Error('Sign in again to import books.');
      const asBool = (value: unknown) => value === true || String(value ?? '').toLowerCase() === 'true' || String(value ?? '') === '1';
      const resources = [];
      const details = [];
      for (const row of rows) {
        const title = normalizeText(String(row.title ?? ''), 180);
        const sourceUrl = safeExternalUrl(String(row.source_url ?? ''));
        if (title.length < 2 || !sourceUrl) continue;
        const id = typeof row.id === 'string' && row.id.trim()
          ? row.id.trim().slice(0, 120)
          : `book-${crypto.randomUUID().slice(0, 10)}`;
        const categoryId = String(row.category_id ?? 'computer-science-fundamentals').slice(0, 120);
        const fileFormat = normalizeText(String(row.file_format ?? 'PDF'), 40) || 'PDF';
        const fileSize = row.file_size ? Number(row.file_size) || null : null;
        const author = normalizeText(String(row.author ?? ''), 180);
        const publisher = normalizeText(String(row.publisher ?? ''), 180);
        const licence = normalizeText(String(row.licence ?? ''), 240);
        const fileUrl = typeof row.file_url === 'string' ? row.file_url.slice(0, 500) : null;
        const downloadAllowed = asBool(row.download_allowed);
        const isPublished = asBool(row.is_published);
        const isFeatured = asBool(row.is_featured);
        const language = normalizeText(String(row.language ?? 'English'), 80) || 'English';
        const difficulty = String(row.difficulty ?? 'All Levels');
        const coverImageUrl = typeof row.cover_image_url === 'string' ? row.cover_image_url.slice(0, 500) || null : null;
        resources.push(resourcePayload({
          id, title, author, description: normalizeText(String(row.description ?? ''), 2000),
          categoryId, sourceUrl, fileFormat, fileSize, language, difficulty,
          publisher, licence, downloadAllowed, isFeatured, isPublished, userId,
        }));
        details.push(detailPayload({
          id, categoryId, coverImageUrl, sourceUrl, fileUrl, fileFormat,
          publisher, licence, fileSize, downloadAllowed,
          tableOfContents: Array.isArray(row.table_of_contents) ? row.table_of_contents.map(String) : [],
          userId,
        }));
      }
      if (!resources.length) throw new Error('No valid rows found in the import file.');
      const resourceResult = await supabase.from('resources').upsert(resources);
      if (resourceResult.error) throw resourceResult.error;
      const detailResult = await supabase.from('book_details').upsert(details);
      if (detailResult.error) throw detailResult.error;
      await load();
      onChanged();
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : 'Unable to import books.');
    } finally {
      setImporting(false);
      event.target.value = '';
    }
  };

  return <div className="space-y-4">
    <div className="flex items-center justify-between gap-3"><div><h3 className="text-sm font-extrabold text-[#0F1115] dark:text-[#F3F4F6]">Books &amp; PDFs ({books.length})</h3><p className="mt-1 text-xs text-[#4B5563] dark:text-[#9CA3AF]">Manage metadata, source links, and authorized files.</p></div><label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] px-3 py-2 text-xs font-bold text-[#2A2F36] dark:border-[#0F1115]/10 dark:border-white/10"><BookOpen className="h-3.5 w-3.5" />{importing ? 'Importingâ€¦' : 'Import CSV / JSON'}<input type="file" accept="application/json,.json,text/csv,.csv" onChange={(event) => void importFile(event)} className="sr-only" /></label></div>
    {error && <p role="alert" className="rounded-xl bg-[#E5E7EB] dark:bg-[#2A2F36] p-3 text-xs font-semibold text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">{error}</p>}
    <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="max-h-[62svh] space-y-2 overflow-y-auto pr-1">{books.map((book) => <article key={book.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#D1D5DB] dark:border-[#2A2F36] p-3 dark:border-[#0F1115]/10 dark:border-white/10"><div className="min-w-0"><p className="truncate text-sm font-bold text-[#0F1115] dark:text-[#F3F4F6]">{book.title}</p><p className="mt-0.5 truncate text-xs text-[#4B5563] dark:text-[#9CA3AF]">{book.author || 'Author not provided'} Â· {book.is_published ? 'Published' : 'Draft'}</p></div><div className="flex shrink-0 gap-1"><button type="button" onClick={() => edit(book)} className="rounded-lg p-2 text-[#4B5563] dark:text-[#9CA3AF] hover:bg-[#2A2F36] dark:hover:bg-white/[0.05] dark:text-[#2A2F36] dark:text-[#D1D5DB]"><Pencil className="h-4 w-4" /></button><button type="button" onClick={() => void remove(book)} className="rounded-lg p-2 text-[#2A2F36] dark:text-[#D1D5DB] hover:bg-[#2A2F36] dark:hover:bg-white/[0.05] hover:text-[#0F1115] dark:hover:text-[#F3F4F6]"><Trash2 className="h-4 w-4" /></button></div></article>)}{!books.length && <p className="rounded-xl bg-[#0F1115] dark:bg-[#F3F4F6] p-4 text-sm text-[#4B5563] dark:text-[#9CA3AF] dark:bg-slate-800">No books in Supabase yet. Import a JSON file or add one here.</p>}</div>
      <form onSubmit={(event) => void save(event)} className="space-y-3 rounded-2xl bg-[#0F1115] dark:bg-[#F3F4F6] p-4 dark:bg-slate-800/70"><div className="flex items-center justify-between"><h4 className="text-sm font-extrabold dark:text-[#0F1115] dark:text-[#F3F4F6]">{form.id ? 'Edit book' : 'Add book'}</h4><button type="button" onClick={reset} className="inline-flex items-center gap-1 text-xs font-bold text-[#2A2F36]"><Plus className="h-3.5 w-3.5" />New</button></div><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Book title" className="w-full rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-3 py-2.5 text-sm text-[#0F1115] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:border-[#9CA3AF] focus:outline-none" /><input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} placeholder="Author" className="w-full rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-3 py-2.5 text-sm text-[#0F1115] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:border-[#9CA3AF] focus:outline-none" /><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" rows={3} className="w-full rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-3 py-2.5 text-sm text-[#0F1115] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:border-[#9CA3AF] focus:outline-none" /><div className="grid grid-cols-2 gap-2"><select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-2 py-2 text-sm  dark:text-[#0F1115] dark:text-[#F3F4F6]">{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className="rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-2 py-2 text-sm  dark:text-[#0F1115] dark:text-[#F3F4F6]">{['All Levels','Beginner','Intermediate','Advanced'].map((item) => <option key={item}>{item}</option>)}</select></div><input required type="url" value={form.source_url} onChange={(e) => setForm({ ...form, source_url: e.target.value })} placeholder="Official source URL" className="w-full rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-3 py-2.5 text-sm text-[#0F1115] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:border-[#9CA3AF] focus:outline-none" /><label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2.5 text-sm text-[#4B5563] dark:text-[#9CA3AF] dark:border-[#0F1115]/15 dark:border-white/20 dark:bg-slate-900 dark:text-[#2A2F36] dark:text-[#D1D5DB]"><FileUp className="h-4 w-4" /><span className="truncate">{file?.name ?? 'Upload authorized PDF or cover'}</span><input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="sr-only" /></label><input value={form.publisher} onChange={(e) => setForm({ ...form, publisher: e.target.value })} placeholder="Publisher / source" className="w-full rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-3 py-2.5 text-sm text-[#0F1115] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:border-[#9CA3AF] focus:outline-none" /><input value={form.licence} onChange={(e) => setForm({ ...form, licence: e.target.value })} placeholder="Licence (required for downloadable files)" className="w-full rounded-xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] px-3 py-2.5 text-sm text-[#0F1115] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:border-[#9CA3AF] focus:outline-none" /><div className="grid grid-cols-2 gap-2"><label className="flex items-center gap-2 text-xs font-semibold dark:text-[#2A2F36] dark:text-[#D1D5DB]"><input type="checkbox" checked={form.download_allowed} onChange={(e) => setForm({ ...form, download_allowed: e.target.checked })} />Download allowed</label><label className="flex items-center gap-2 text-xs font-semibold dark:text-[#2A2F36] dark:text-[#D1D5DB]"><input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />Featured</label></div><label className="flex items-center gap-2 text-xs font-semibold dark:text-[#2A2F36] dark:text-[#D1D5DB]"><input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} />Published</label><button type="submit" className="w-full rounded-xl bg-[#0F1115] dark:bg-[#F3F4F6] px-4 py-2.5 text-sm font-bold text-white">Save book</button></form>
    </div>
  </div>;
}

