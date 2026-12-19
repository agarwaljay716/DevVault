import fs from 'node:fs';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../src/data/freePdfBooks.ts', import.meta.url), 'utf8');
const javascript = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 });
const outputModule = { exports: {} };
new Function('exports', 'require', 'module', javascript)(outputModule.exports, (id) => id.includes('devvault') ? {} : {}, outputModule);
const sqlText = (value) => `'${String(value ?? '').replaceAll("'", "''")}'`;
const sqlNullableText = (value) => value == null ? 'null' : sqlText(value);
const books = outputModule.exports.FREE_PDF_BOOKS;
const rows = books.map((book) => {
  const sizeMatch = (book.fileSize ?? book.format)?.match(/[\d.]+/);
  const size = sizeMatch ? Math.round(Number(sizeMatch[0]) * 1048576) : null;
  return `(${[
    sqlText(book.id), sqlText(book.title), sqlText(book.author ?? 'See official source'), sqlText(book.description),
    sqlText('computer-science-fundamentals'), sqlNullableText(book.coverImageUrl), sqlText(book.url),
    sqlNullableText(book.downloadable ? book.url : null), sqlText(book.format), sqlText(book.language), sqlText(book.level),
    sqlText(book.publisher ?? 'Official source'), sqlText(book.license ?? 'See official source'), size === null ? 'null' : size,
    book.downloadable ? 'true' : 'false', book.featured ? 'true' : 'false', 'true', 'null', 'now()',
  ].join(', ')})`;
});
const sql = `-- Generated from src/data/freePdfBooks.ts.\ninsert into public.books (id, title, author, description, category_id, cover_image_url, source_url, file_url, file_format, language, difficulty, publisher, licence, file_size, download_allowed, is_featured, is_published, created_by, updated_at)\nvalues\n${rows.join(',\n')}\non conflict (id) do nothing;\n`;
fs.writeFileSync(new URL('../supabase/books_seed.sql', import.meta.url), sql);
console.log(`Generated books seed SQL for ${books.length} books.`);
