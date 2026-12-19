import fs from 'node:fs';

const root = new URL('../supabase/', import.meta.url);
const migration = fs.readFileSync(new URL('migrations/202612180001_devvault_backend.sql', root), 'utf8');
const booksMigration = fs.readFileSync(new URL('migrations/202612190001_books_library.sql', root), 'utf8');
const seed = fs.readFileSync(new URL('seed.sql', root), 'utf8');
const booksSeed = fs.readFileSync(new URL('books_seed.sql', root), 'utf8');
fs.writeFileSync(new URL('setup.sql', root), `${migration.trimEnd()}\n\n-- Books & PDFs library\n${booksMigration.trimEnd()}\n\n-- Books & PDFs seed\n${booksSeed}\n-- Curated catalog seed\n${seed}`);
console.log('Prepared supabase/setup.sql (schema, RLS, storage and curated resource seed).');

