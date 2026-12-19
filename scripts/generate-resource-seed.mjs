import fs from 'node:fs';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../src/data/resources.ts', import.meta.url), 'utf8');
const outputModule = { exports: {} };
const javascript = ts.transpile(source, {
  module: ts.ModuleKind.CommonJS,
  target: ts.ScriptTarget.ES2022,
});
const languageOptions = [
  'JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift',
  'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure',
  'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig',
  'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell', 'DevOps', 'AI / ML',
  'UI / CSS', 'Multi-Language',
];
const pdfBooksSource = fs.readFileSync(new URL('../src/data/freePdfBooks.ts', import.meta.url), 'utf8');
const pdfBooksJavascript = ts.transpile(pdfBooksSource, {
  module: ts.ModuleKind.CommonJS,
  target: ts.ScriptTarget.ES2022,
});
const pdfBooksModule = { exports: {} };
new Function('exports', 'require', 'module', pdfBooksJavascript)(
  pdfBooksModule.exports,
  (id) => id.includes('devvault') ? { LANGUAGE_OPTIONS: languageOptions } : {},
  pdfBooksModule
);
const localRequire = (id) => {
  if (id.includes('devvault')) return { LANGUAGE_OPTIONS: languageOptions };
  if (id.includes('freePdfBooks')) return pdfBooksModule.exports;
  throw new Error(`Unexpected local resource import: ${id}`);
};
new Function('exports', 'require', 'module', javascript)(
  outputModule.exports,
  localRequire,
  outputModule
);

const sqlText = (value) => `'${String(value ?? '').replaceAll("'", "''")}'`;
const sqlArray = (values = []) =>
  values.length ? `array[${values.map(sqlText).join(', ')}]::text[]` : "array[]::text[]";
const resources = outputModule.exports.INITIAL_RESOURCES;
const rows = resources.map((resource) => {
  const slug = resource.id.replace(/^res-/, '').toLowerCase();
  return `(${[
    sqlText(resource.id),
    sqlText(slug),
    sqlText(resource.title),
    sqlText(resource.subtitle),
    sqlText(resource.description),
    sqlText(resource.category),
    sqlText(resource.language),
    sqlArray(resource.languages ?? []),
    sqlText(resource.level),
    sqlText(resource.format),
    sqlText(resource.url),
    sqlText(resource.badge),
    sqlText(resource.metric),
    sqlArray(resource.tags),
    sqlArray(resource.highlights),
    resource.featured ? 'true' : 'false',
    "'published'",
  ].join(', ')})`;
});
const sql = `-- Generated from src/data/resources.ts. Re-run with: node scripts/generate-resource-seed.mjs
insert into public.resources (
  id, slug, title, subtitle, description, category, language, languages, level,
  format, url, badge, metric, tags, highlights, featured, status
)
values
${rows.join(',\n')}
on conflict (id) do nothing;
`;
fs.writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql);
console.log(`Generated seed SQL for ${resources.length} curated resources.`);

