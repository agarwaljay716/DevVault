import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GOOGLE_OAUTH_SCOPES,
  mapGoogleAuthError,
  oauthCallbackErrorMessage,
  parseOAuthCallbackError,
} from '../src/utils/googleAuth.ts';

test('requests only OpenID Connect profile scopes', () => {
  assert.equal(GOOGLE_OAUTH_SCOPES, 'openid email profile');
});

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

test('explains cancelled consent for sign-in and linking', () => {
  assert.match(
    mapGoogleAuthError('access_denied', 'User denied access', 'signin'),
    /cancelled.*email and password/i
  );
  assert.match(
    mapGoogleAuthError('access_denied', '', 'link'),
    /cancelled.*account is unchanged/i
  );
});

test('guides existing email users to password sign-in and linking', () => {
  const message = mapGoogleAuthError(
    'user_already_exists',
    'Existing email accounts must sign in with their password before linking Google',
    'signin'
  );
  assert.match(message, /already exists/i);
  assert.match(message, /password/i);
  assert.match(message, /Link Google/i);
});

test('explains an expired or missing link intent separately from a duplicate identity', () => {
  const message = mapGoogleAuthError(
    'unexpected_failure',
    'Existing email accounts must sign in with their password before linking Google',
    'link'
  );
  assert.match(message, /could not be verified/i);
  assert.match(message, /retry/i);
});

test('handles duplicate Google identity linking errors', () => {
  const message = mapGoogleAuthError('identity_already_exists', 'Identity already exists', 'link');
  assert.match(message, /already linked to another DevVault account/i);
});

test('reports expired state, disabled provider, and unverified email clearly', () => {
  assert.match(mapGoogleAuthError('bad_oauth_state', '', 'signin'), /expired|could not be verified/i);
  assert.match(mapGoogleAuthError('provider_disabled', '', 'signin'), /not configured/i);
  assert.match(
    mapGoogleAuthError('provider_email_needs_verification', '', 'signin'),
    /verified email/i
  );
});

test('maps callback errors with the right context', () => {
  assert.match(
    oauthCallbackErrorMessage({ error: 'access_denied' }, 'signup'),
    /Google sign-in was cancelled/i
  );
  assert.match(
    oauthCallbackErrorMessage({ error: 'access_denied' }, 'link'),
    /Google linking was cancelled/i
  );
});
