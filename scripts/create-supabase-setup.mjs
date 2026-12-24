import fs from 'node:fs';

const root = new URL('../supabase/', import.meta.url);
const migrationDir = new URL('migrations/', root);
const migrationFiles = fs
  .readdirSync(migrationDir)
  .filter((file) => file.endsWith('.sql'))
  .sort();
const migrations = migrationFiles
  .map((file) => `-- ${file}\n${fs.readFileSync(new URL(`migrations/${file}`, root), 'utf8').trimEnd()}`)
  .join('\n\n');
const resourceSeed = fs.readFileSync(new URL('seed.sql', root), 'utf8');
const booksSeed = fs.readFileSync(new URL('books_seed.sql', root), 'utf8');
const roadmapSeed = fs.readFileSync(new URL('roadmaps_seed.sql', root), 'utf8');
const projectsSeed = fs.readFileSync(new URL('projects_seed.sql', root), 'utf8');
fs.writeFileSync(
  new URL('setup.sql', root),
  `${migrations}\n\n-- Unified resource catalog seed\n${resourceSeed}\n-- Book details seed\n${booksSeed}\n-- Roadmap seed\n${roadmapSeed}\n-- Project catalog seed\n${projectsSeed}`
);
console.log('Prepared supabase/setup.sql (all migrations, RLS, storage, catalog, book, roadmap, and project seeds).');
