import fs from 'node:fs';
import {
  loadCatalogData,
  sqlArray,
  sqlNullableText,
  sqlText,
} from './catalog-data.mjs';

const { books } = loadCatalogData();
const rows = books.map((book) => {
  const sizeMatch = (book.fileSize ?? book.format)?.match(/[\d.]+/);
  const parsedSize = sizeMatch ? Math.round(Number(sizeMatch[0]) * 1048576) : null;
  const size = parsedSize === null ? null : Math.min(parsedSize, 20971520);
  return `(${[
    sqlText(book.id),
    sqlText('computer-science-fundamentals'),
    sqlNullableText(book.coverImageUrl ?? null),
    sqlText(book.url),
    sqlNullableText(book.downloadable ? book.url : null),
    sqlText(book.format),
    sqlText(book.publisher ?? 'Official source'),
    sqlText(book.license ?? 'See official source'),
    size === null ? 'null' : size,
    book.downloadable ? 'true' : 'false',
    sqlArray(book.tableOfContents ?? []),
    'null',
    'now()',
  ].join(', ')})`;
});
const sql = `-- Generated from src/data/freePdfBooks.ts. Re-run with: node scripts/generate-books-seed.mjs
-- Requires supabase/seed.sql (resources with type = BOOK) before this seed.
insert into public.book_details (
  id, category_id, cover_image_url, source_url, file_url, file_format,
  publisher, licence, file_size, download_allowed, table_of_contents,
  created_by, updated_at
)
values
${rows.join(',\n')}
on conflict (id) do nothing;
`;
fs.writeFileSync(new URL('../supabase/books_seed.sql', import.meta.url), sql);
console.log(`Generated book_details seed SQL for ${books.length} books.`);
