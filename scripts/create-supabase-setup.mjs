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
const seed = fs.readFileSync(new URL('seed.sql', root), 'utf8');
const booksSeed = fs.readFileSync(new URL('books_seed.sql', root), 'utf8');
fs.writeFileSync(
  new URL('setup.sql', root),
  `${migrations}\n\n-- Books & PDFs seed\n${booksSeed}\n-- Curated catalog seed\n${seed}`
);
console.log('Prepared supabase/setup.sql (all migrations, RLS, storage, and catalog seeds).');

