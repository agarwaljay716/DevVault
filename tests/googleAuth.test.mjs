import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapGoogleAuthError,
  oauthCallbackErrorMessage,
  parseOAuthCallbackError,
} from '../src/utils/googleAuth.ts';

test('parses OAuth errors from the query string', () => {
  const error = parseOAuthCallbackError(
    '?error=access_denied&error_code=access_denied&error_description=User+denied+access',
    ''
  );
  assert.deepEqual(error, {
    error: 'access_denied',
    errorCode: 'access_denied',
    errorDescription: 'User denied access',
  });
});

test('parses OAuth errors from the URL fragment', () => {
  const error = parseOAuthCallbackError(
    '',
    '#error=server_error&error_code=unexpected_failure&error_description=Database+error'
  );
  assert.equal(error?.errorCode, 'unexpected_failure');
  assert.equal(error?.errorDescription, 'Database error');
});

test('returns null for normal callbacks', () => {
  assert.equal(parseOAuthCallbackError('?code=abc&state=xyz', ''), null);
});

test('explains cancelled consent', () => {
  assert.match(
    mapGoogleAuthError('access_denied', 'User denied access'),
    /cancelled.*email and password/i
  );
});

test('handles duplicate Google identity errors without manual linking steps', () => {
  const message = mapGoogleAuthError('identity_already_exists', 'Identity already exists');
  assert.match(message, /already linked to another DevVault account/i);
  assert.doesNotMatch(message, /Link Google/i);
});

test('explains a different Google account on a linked profile', () => {
  const message = mapGoogleAuthError(
    'unexpected_failure',
    'This DevVault account is already linked to a different Google account'
  );
  assert.match(message, /different Google account/i);
  assert.doesNotMatch(message, /Link Google/i);
});

test('explains same-email requirement when Google and DevVault emails differ', () => {
  const message = mapGoogleAuthError(
    'unexpected_failure',
    'Google account email does not match the DevVault account email'
  );
  assert.match(message, /same email/i);
  assert.doesNotMatch(message, /Link Google/i);
});

test('reports expired state, disabled provider, and unverified email clearly', () => {
  assert.match(mapGoogleAuthError('bad_oauth_state', ''), /expired|could not be verified/i);
  assert.match(mapGoogleAuthError('provider_disabled', ''), /not configured/i);
  assert.match(
    mapGoogleAuthError('provider_email_needs_verification', ''),
    /verified email/i
  );
});

test('maps callback errors without mentioning removed link steps', () => {
  const message = oauthCallbackErrorMessage({ error: 'access_denied' });
  assert.match(message, /Google sign-in was cancelled/i);
  assert.doesNotMatch(message, /Link Google/i);
});

test('fallback message does not mention removed Link Google flow', () => {
  const message = mapGoogleAuthError('unexpected_failure', 'Something went wrong');
  assert.match(message, /email and password/i);
  assert.doesNotMatch(message, /Link Google/i);
});
