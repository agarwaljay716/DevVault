export type OAuthIntent = 'signin' | 'signup';

export interface OAuthCallbackError {
  error?: string;
  errorCode?: string;
  errorDescription?: string;
}

const OAUTH_INTENT_KEY = 'devvault_oauth_intent_v1';
const OAUTH_INTENT_TTL_MS = 15 * 60 * 1000;

function readCallbackValue(search: string, hash: string, key: string): string | undefined {
  const query = new URLSearchParams(search);
  const queryValue = query.get(key);
  if (queryValue) return queryValue;
  const fragment = new URLSearchParams(hash.replace(/^#/, ''));
  return fragment.get(key) ?? undefined;
}

export function parseOAuthCallbackError(search: string, hash: string): OAuthCallbackError | null {
  const error = readCallbackValue(search, hash, 'error');
  const errorCode = readCallbackValue(search, hash, 'error_code');
  const errorDescription = readCallbackValue(search, hash, 'error_description');
  if (!error && !errorCode && !errorDescription) return null;
  return { error, errorCode, errorDescription };
}

export function mapGoogleAuthError(
  errorCode: string | undefined,
  description: string | undefined
): string {
  const code = (errorCode ?? '').toLowerCase();
  const details = (description ?? '').toLowerCase();
  const combined = `${code} ${details}`;

  if (
    code === 'access_denied' ||
    combined.includes('access_denied') ||
    combined.includes('user denied') ||
    combined.includes('cancelled') ||
    combined.includes('canceled')
  ) {
    return 'Google sign-in was cancelled. You can try again or use email and password.';
  }

  if (combined.includes('does not match the devvault account email')) {
    return 'This Google account email does not match the DevVault account email. Use the Google account with the same email or sign in with email and password.';
  }

  if (combined.includes('different google account')) {
    return 'This DevVault account is already linked to a different Google account. Sign in with that account or use email and password.';
  }

  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    code === 'identity_already_exists' ||
    combined.includes('already exists') ||
    combined.includes('already registered') ||
    combined.includes('already linked')
  ) {
    return 'This Google account is already linked to another DevVault account. Sign in with that account or use email and password.';
  }

  if (
    code === 'provider_email_needs_verification' ||
    combined.includes('email_verified') ||
    combined.includes('email must be verified') ||
    combined.includes('verified email')
  ) {
    return 'Google did not report a verified email for this account, so sign-in cannot continue. Verify your Google email and try again.';
  }

  if (
    code === 'bad_oauth_state' ||
    code === 'bad_oauth_callback' ||
    code === 'flow_state_expired' ||
    code === 'flow_state_not_found' ||
    combined.includes('oauth state') ||
    combined.includes('flow state')
  ) {
    return 'Google sign-in expired or could not be verified. Close this window and try again.';
  }

  if (code === 'provider_disabled' || code === 'oauth_provider_not_supported') {
    return 'Google sign-in is not configured on the server yet. Enable the Google provider in Supabase Auth settings.';
  }

  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit') {
    return 'Too many attempts. Please wait a moment and try again.';
  }

  return 'Google sign-in could not be completed. Please try again or use email and password.';
}

export function oauthCallbackErrorMessage(callback: OAuthCallbackError): string {
  return mapGoogleAuthError(callback.errorCode || callback.error, callback.errorDescription);
}

export function getOAuthErrorMessage(
  error: { code?: string; message?: string } | null | undefined
): string {
  return mapGoogleAuthError(error?.code, error?.message);
}

export function setOAuthIntent(intent: OAuthIntent): void {
  try {
    sessionStorage.setItem(OAUTH_INTENT_KEY, JSON.stringify({ intent, at: Date.now() }));
  } catch {
    // Ignore unavailable browser storage.
  }
}

export function getOAuthIntent(): OAuthIntent | null {
  try {
    const raw = sessionStorage.getItem(OAUTH_INTENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { intent?: string; at?: number };
    if (
      !parsed.at ||
      Date.now() - parsed.at > OAUTH_INTENT_TTL_MS ||
      (parsed.intent !== 'signin' && parsed.intent !== 'signup')
    ) {
      sessionStorage.removeItem(OAUTH_INTENT_KEY);
      return null;
    }
    return parsed.intent;
  } catch {
    return null;
  }
}

export function clearOAuthIntent(): void {
  try {
    sessionStorage.removeItem(OAUTH_INTENT_KEY);
  } catch {
    // Ignore unavailable browser storage.
  }
}

export function clearOAuthCallbackParams(): void {
  try {
    const url = new URL(window.location.href);
    for (const key of ['code', 'state', 'error', 'error_code', 'error_description']) {
      url.searchParams.delete(key);
    }
    if (url.hash) {
      const fragment = new URLSearchParams(url.hash.replace(/^#/, ''));
      for (const key of ['code', 'state', 'error', 'error_code', 'error_description']) {
        fragment.delete(key);
      }
      const nextHash = fragment.toString();
      url.hash = nextHash ? `#${nextHash}` : '';
    }
    window.history.replaceState({}, document.title, `${url.pathname}${url.search}${url.hash}`);
  } catch {
    // Ignore history/storage restrictions.
  }
}
