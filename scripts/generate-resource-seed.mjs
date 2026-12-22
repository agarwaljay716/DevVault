import fs from 'node:fs';
import {
  buildPhase1Catalog,
  sqlArray,
  sqlNullableText,
  sqlText,
} from './catalog-data.mjs';

const catalog = buildPhase1Catalog();
const rows = catalog.resources.map((resource) => {
  const slug = resource.id.replace(/^res-/, '').toLowerCase();
  return `(${[
    sqlText(resource.id),
    sqlText(slug),
    sqlText(resource.title),
    sqlText(resource.subtitle),
    sqlText(resource.description),
    sqlText(resource.category),
    sqlText(resource.type),
    sqlText(resource.language),
    sqlArray(resource.languages ?? []),
    sqlText(resource.level),
    sqlNullableText(resource.difficulty),
    sqlText(resource.formatType),
    sqlText(resource.format),
    sqlText(resource.url),
    sqlText(resource.badge),
    sqlText(resource.metric),
    sqlArray(resource.tags),
    sqlArray(resource.highlights),
    sqlNullableText(resource.author ?? null),
    sqlNullableText(resource.stars ?? null),
    sqlNullableText(resource.lastUpdated ?? null),
    resource.featured ? 'true' : 'false',
    "'published'",
  ].join(', ')})`;
});
const aliasRows = catalog.aliases.map((alias) => `(${[
  sqlText(alias.aliasId),
  sqlText(alias.resourceId),
].join(', ')})`);

const sql = `-- Generated from src/data/resources.ts + freePdfBooks.ts. Re-run with: node scripts/generate-resource-seed.mjs
-- ${catalog.resources.length} canonical resources, ${catalog.aliases.length} duplicate-ID aliases.
insert into public.resources (
  id, slug, title, subtitle, description, category, type, language, languages,
  level, difficulty, format, format_label, url, badge, metric, tags, highlights,
  author, stars, last_updated, is_featured, status
)
values
${rows.join(',\n')}
on conflict do nothing;

-- Duplicate catalog IDs now resolve to canonical resources.
insert into public.resource_aliases (alias_id, resource_id)
values
${aliasRows.join(',\n')}
on conflict (alias_id) do update set resource_id = excluded.resource_id;
`;

fs.writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql);
console.log(
  `Generated seed SQL for ${catalog.resources.length} canonical resources and ${catalog.aliases.length} aliases.`
);
