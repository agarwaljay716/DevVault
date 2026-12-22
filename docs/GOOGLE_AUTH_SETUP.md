# Google Sign-In Setup (Supabase OIDC)

DevVault uses Supabase Auth as the OpenID Connect broker for Google. The browser only
talks to Supabase; Supabase validates OAuth state, uses PKCE, exchanges the Google code
server-side, and validates the Google ID token before creating a DevVault session.
The app requests only `openid`, `email`, and `profile` scopes.

## 1. Back up the database first

Do this before running any SQL in production.

1. Open the Supabase Dashboard for project `rubcclppfsqmxcdbcurv`.
2. Go to **Database -> Backups** and confirm a recent backup/restore point exists.
   Download a backup if your plan offers downloads.
3. Optional extra safety: run this read-only snapshot in the SQL Editor:
   ```sql
   create table public.profiles_backup_20261222 as
   select * from public.profiles;
   ```
4. Review `supabase/migrations/202612220001_google_oauth_profiles.sql`.

## 2. Apply the additive migration

1. Open the Supabase **SQL Editor** for your project.
2. Paste the full contents of `supabase/migrations/202612220001_google_oauth_profiles.sql`.
3. Click **Run** and confirm it succeeds. The migration is wrapped in a transaction, so
   an error rolls it back. It adds nullable `avatar_url` and `google_id` columns, protects
   those columns from browser updates, and adds triggers/RPCs for safe Google linking.
4. Existing email/password users are unaffected. The migration changes no existing rows.

Verify with:

```sql
select column_name
from information_schema.columns
where table_schema = 'public'
  and table_name = 'profiles'
  and column_name in ('avatar_url', 'google_id');

select tgname
from pg_trigger
where tgname in ('on_auth_user_created_devvault', 'on_auth_identity_google_devvault');
```

Do not enable Google in Supabase until this migration is applied. The trigger is what
prevents a Google sign-in from silently taking over an existing password account.

## 3. Google Cloud Console

1. Go to <https://console.cloud.google.com/> and create/select a project.
2. Open **APIs & Services -> OAuth consent screen**.
   - User type: **External**.
   - App name: `DevVault`, support email, developer contact email.
   - Scopes: add the `email` (`.../auth/userinfo.email`) and `profile`
     (`.../auth/userinfo.profile`) scopes; `openid` is included automatically by OIDC.
     Do not add any additional Google scopes.
   - While in **Testing**, only listed test users can sign in. Add your own Google
     account under **Test users** for testing.
   - When ready for real users, click **Publish app** so the status becomes **In
     production**. Basic `openid`/`email`/`profile` scopes do not need sensitive-scope
     review, but complete the consent-screen branding to avoid warnings.
3. Open **APIs & Services -> Credentials -> Create Credentials -> OAuth client ID**.
   - Application type: **Web application**.
   - Name: `DevVault Web (Supabase)`.
   - **Authorized redirect URIs** (Google does not allow wildcards here):
     ```text
     https://rubcclppfsqmxcdbcurv.supabase.co/auth/v1/callback
     ```
   - Optional **Authorized JavaScript origins**:
     ```text
     https://dev-vault-black-five.vercel.app
     http://localhost:5173
     ```
   - Create the client and copy the Client ID and Client Secret.

The redirect URI in Google is the Supabase callback, not the DevVault page. Supabase
then redirects back to the DevVault origin. That is why DevVault preview URLs never need
to be added to Google Cloud Console.

## 4. Supabase Auth configuration

1. Go to **Authentication -> Sign In / Providers -> Google**.
   - Enable Google.
   - Paste the Google Client ID and Client Secret.
   - Leave **Skip nonce check** off.
   - Save.
2. Go to **Authentication -> URL Configuration**:
   - **Site URL**:
     ```text
     https://dev-vault-black-five.vercel.app
     ```
   - **Redirect URLs** (add each line):
     ```text
     https://dev-vault-black-five.vercel.app
     https://dev-vault-black-five.vercel.app/**
     http://localhost:5173
     http://localhost:5173/**
     ```
3. Go to **Authentication -> Sign In & Security** (label may appear as **Auth Settings**
   or **Providers** depending on Dashboard version) and enable **Manual identity linking**
   / **Allow manual linking**. Save sign-in settings.
4. Keep **Email** sign-in enabled. Existing password login continues to use the same
   Supabase Auth identities and sessions.

### How account linking works

- New Google user: Supabase creates one auth user. The migration stores the Google
  `sub` in `profiles.google_id`, plus name and avatar URL.
- Existing email/password user who clicks **Continue with Google** without signing in:
  the database trigger blocks automatic linking. The app tells them to sign in with
  their password first, then choose **Link Google**. No duplicate account is created.
  (Supabase's hosted automatic linking cannot be disabled globally, so the trigger is
  the enforcement point.)
- Existing email/password user who signs in, then clicks **Link Google**: the app calls
  `begin_google_link()` with their authenticated session, creating a 5-minute intent.
  Google must report the email as verified. The trigger then links the identity. The
  authenticated session proves ownership of the existing account. Linking a different
  verified Google email to the signed-in account is allowed by this flow; the user can
  still sign in with either method.

### Vercel preview URLs

Google cannot accept wildcard redirect URIs. This is not a problem because previews use
the same single Google redirect URI (the Supabase callback). Previews only need to be
allowed in Supabase **Redirect URLs**:

```text
https://*-<your-vercel-team-or-account-slug>.vercel.app/**
```

Use the narrow pattern with your Vercel scope slug, or add a specific preview URL for a
PR. See the preview URL in Vercel or the PR checks, then add it in Supabase. Remove
preview patterns if you stop using preview auth.

**Database warning:** Vercel Preview deployments normally read the same
`VITE_SUPABASE_URL` values as Production, which means preview sign-ins and preview data
writes hit the production Supabase database. Use test accounts only, or configure a
separate Supabase project/branch for Preview in Vercel **Project Settings -> Environment
Variables** before enabling preview auth. Never use previews for destructive tests
against production data.

## 5. Environment variables and Vercel

No new Vercel environment variables are required for Google OAuth. Google credentials
stay server-side in the Supabase Dashboard.

| Variable | Production | Preview | Development | Exposure |
| --- | --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | Yes, same project unless you use a separate preview project | Yes (`.env.local`) | Browser-visible |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Yes, same project unless you use a separate preview project | Yes (`.env.local`) | Browser-visible |

1. In Vercel: **Project -> Settings -> Environment Variables**, confirm both variables
   exist for **Production**, **Preview**, and **Development** as needed.
2. Never add a Google Client Secret, Supabase service-role key, or database password to
   any `VITE_*` variable or to `.env.example`.
3. `.gitignore` already ignores `.env` and `.env.*` while keeping `.env.example`
   tracked. Confirm with `git check-ignore -v .env.local`.
4. If you add or change Vercel environment variables, redeploy Production and any
   Preview deployment that needs them. Changes made only in the Supabase Dashboard or
   Google Cloud Console do not require a Vercel redeploy; deploying the app code is
   enough to show the Google button.

## 6. Local test checklist

1. `npm install`, copy `.env.example` to `.env.local` if needed, and run `npm run dev`.
2. Open `http://localhost:5173` and confirm the existing email login still works.
3. New Google signup: use a Google account not in Supabase. Confirm a `profiles` row has
   `google_id`, `display_name`, `avatar_url`, and the email is in `auth.users`.
4. Returning Google login: sign out, click **Continue with Google** again, confirm the
   same account/user ID is reused.
5. Account linking: sign up with email/password, sign out, sign in with password, click
   **Link Google**, approve with the same verified Google email, then sign out and sign
   in with Google. Confirm no duplicate user appears.
6. Cancelled consent: click **Continue with Google**, close/cancel the Google prompt,
   and confirm the clear cancelled message appears.
7. Logout: click Sign Out, confirm guest vault returns and Google session is gone.
8. Preview test (only if enabled): repeat with a throwaway test account and remember
   Preview normally shares Production Supabase.

## 7. Rollback

- App rollback: in Vercel, promote/redeploy the previous Production deployment from the
  Deployments page (or revert the merge commit on `main` and push). Password login keeps
  working because the schema changes are additive.
- Stop new Google logins immediately: disable Google in Supabase **Authentication ->
  Providers -> Google**. Existing email/password auth is unaffected.
- Database rollback only if necessary (back up first, and note this removes stored
  Google profile metadata):
  ```sql
  begin;
  drop trigger if exists on_auth_identity_google_devvault on auth.identities;
  drop function if exists public.handle_google_identity();
  drop function if exists public.cancel_google_link();
  drop function if exists public.begin_google_link();
  drop table if exists private.google_link_intents;
  drop index if exists public.profiles_google_id_key;
  alter table public.profiles drop column if exists google_id;
  alter table public.profiles drop column if exists avatar_url;
  revoke update on public.profiles from authenticated;
  grant update on public.profiles to authenticated;

  create or replace function public.handle_new_user()
  returns trigger
  language plpgsql
  security definer
  set search_path = ''
  as $$
  begin
    insert into public.profiles (id, display_name, focus_role)
    values (
      new.id,
      coalesce(nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)),
      coalesce(nullif(btrim(new.raw_user_meta_data ->> 'focus_role'), ''), 'Full-Stack Developer')
    )
    on conflict (id) do nothing;
    return new;
  end;
  $$;
  revoke all on function public.handle_new_user() from public, anon, authenticated;
  commit;
  ```
  Also restore the `on_auth_user_created_devvault` trigger only if it was removed; this
  migration leaves that trigger in place.
