import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const src = fs.readFileSync(path.join(root, 'src/data/openPdfBooks.ts'), 'utf8');
const eq = src.indexOf('= [');
const start = eq >= 0 ? eq + 2 : src.indexOf('[');
const end = src.lastIndexOf(']');
const books = JSON.parse(src.slice(start, end + 1));

const validBooks = [];
const skipped = [];
for (const b of books) {
  const title = String(b.title || '').trim();
  if (title.length < 2 || title.length > 180) {
    skipped.push({ id: b.id, title: b.title, length: title.length, url: b.url || null, reason: title.length < 2 ? 'title too short (<2 after trim)' : 'title too long (>180 after trim)' });
    continue;
  }
  validBooks.push(b);
}
if (skipped.length) {
  console.warn('Skipped invalid OPEN_PDF_BOOKS records:', JSON.stringify(skipped, null, 2));
}

function esc(v) {
  if (v === null || v === undefined) return 'null';
  return `'${String(v).replace(/'/g, "''")}'`;
}
function arr(v) {
  const items = Array.isArray(v) ? v : [];
  return `array[${items.map(esc).join(', ')}]::text[]`;
}
function bool(v) { return v ? 'true' : 'false'; }
function difficulty(level) {
  const m = { Beginner: 'BEGINNER', Intermediate: 'INTERMEDIATE', Advanced: 'ADVANCED' };
  return m[level] ? `'${m[level]}'::public.difficulty_level` : 'null';
}

const lines = [];
lines.push(`-- Sync local OPEN_PDF_BOOKS catalog into unified resources/book_details.`);
lines.push(`-- Safe to run multiple times (ON CONFLICT DO NOTHING).`);
lines.push(`-- Source: src/data/openPdfBooks.ts (Ebook Foundation free programming books index links).`);
if (skipped.length) {
  lines.push(`-- Skipped ${skipped.length} record(s) with invalid title metadata (not inserted):`);
  for (const item of skipped) {
    lines.push(`--   - ${item.id}: title=${JSON.stringify(item.title)} (${item.reason}) url=${item.url || 'n/a'}`);
  }
}
lines.push(`begin;`);
lines.push('');
lines.push(`insert into public.book_categories (id, name, sort_order) values`);
lines.push(`  ('open-programming-books', 'Open Programming Books', 50)`);
lines.push(`on conflict (id) do nothing;`);
lines.push('');
lines.push('insert into public.resources (');
lines.push('  id, slug, title, subtitle, description, category, type, language, languages,');
lines.push('  level, difficulty, format, format_label, url, badge, metric, tags, highlights,');
lines.push('  author, stars, last_updated, is_featured, status');
lines.push(') values');

const resourceRows = validBooks.map((b) => {
  const slug = b.id;
  const url = b.url || null;
  const author = b.author || null;
  return `(${esc(b.id)}, ${esc(slug)}, ${esc(b.title)}, ${esc(b.subtitle || '')}, ${esc(b.description || '')}, ${esc(b.category || 'handbook')}, 'BOOK'::public.resource_type, ${esc(b.language || 'Multi-Language')}, ${arr(b.languages && b.languages.length ? b.languages : [b.language || 'Multi-Language'])}, ${esc(b.level || 'All Levels')}, ${difficulty(b.level)}, 'PDF'::public.resource_format, ${esc(b.format || 'Open PDF • External source')}, ${esc(url)}, ${esc(b.badge || 'OPEN PDF')}, ${esc(b.metric || 'External PDF')}, ${arr(b.tags || ['Books','PDF','Open Resource'])}, ${arr(b.highlights || [])}, ${author ? esc(author) : 'null'}, null, null, ${bool(!!b.featured)}, 'published')`;
});
lines.push(resourceRows.join(',\n'));
lines.push('on conflict (id) do nothing;');
lines.push('');
lines.push('insert into public.book_details (');
lines.push('  id, category_id, cover_image_url, source_url, file_url, file_format,');
lines.push('  publisher, licence, file_size, download_allowed, table_of_contents,');
lines.push('  created_by, updated_at');
lines.push(') values');
const detailRows = validBooks.map((b) => {
  const source = b.url || 'https://ebookfoundation.github.io/free-programming-books/';
  return `(${esc(b.id)}, 'open-programming-books', null, ${esc(source)}, null, ${esc(b.format || 'Open PDF • External source')}, ${esc(b.author || 'External source')}, 'See original source licence', null, false, array[]::text[], null, now())`;
});
lines.push(detailRows.join(',\n'));
lines.push('on conflict (id) do nothing;');
lines.push('');
lines.push('commit;');
lines.push("notify pgrst, 'reload schema';");
lines.push('');

fs.writeFileSync(path.join(root, 'supabase/migrations/202612250004_sync_open_pdf_books.sql'), lines.join('\n'));
console.log('rows', validBooks.length, 'skipped', skipped.length);
