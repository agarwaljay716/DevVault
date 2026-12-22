import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const migration = fs.readFileSync(
  new URL('../supabase/migrations/202612220002_google_auto_link.sql', import.meta.url),
  'utf8'
);

test('Google identity trigger no longer requires a manual link intent', () => {
  assert.doesNotMatch(migration, /google_link_intents l/);
  assert.doesNotMatch(migration, /sign in with their password before linking/i);
  assert.match(migration, /drop table if exists private\.google_link_intents/i);
});

test('Google identity trigger still requires a verified same-email identity', () => {
  assert.match(migration, /if not google_verified or google_email is null then/i);
  assert.match(migration, /if google_email <> account_email then/i);
  assert.match(migration, /already linked to a different Google account/i);
});

test('unconfirmed password credentials are revoked on verified Google sign-in', () => {
  assert.match(migration, /not email_account_confirmed/i);
  assert.match(migration, /delete from auth\.identities i[\s\S]*provider = 'email'/i);
  assert.match(migration, /set encrypted_password = null/i);
});
