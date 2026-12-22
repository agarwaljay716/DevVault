import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const migration = fs.readFileSync(new URL('../supabase/migrations/202612230001_phase1_data_model.sql', import.meta.url), 'utf8');

test('resource search RPC exposes filters, aliases, ranking, and pagination', () => {
  assert.match(migration, /search_published_resources\(\s*\n\s*search_text text/);
  for (const fragment of [
    'type_filter text',
    'difficulty_filter text',
    'format_filter text',
    'tag_filters text[]',
    "sort_by text default 'relevance'",
    'page_number integer',
    'page_size integer',
    'total_count bigint',
    "('ts', 'typescript')",
    'extensions.similarity',
    'offset greatest',
    'limit least',
  ]) {
    assert.match(migration, new RegExp(fragment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});
