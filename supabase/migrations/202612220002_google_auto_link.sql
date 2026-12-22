-- Allow verified Google sign-in to link automatically to an existing same-email
-- DevVault account. Replaces the manual link-intent flow from
-- 202612220001_google_oauth_profiles.sql.

begin;

create or replace function public.handle_google_identity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  google_sub text;
  google_email text;
  google_verified boolean;
  google_name text;
  google_avatar text;
  account_email text;
  email_account_confirmed boolean;
  existing_google_id text;
  existing_identity_sub text;
begin
  if new.provider is distinct from 'google' then
    return new;
  end if;

  google_sub := nullif(btrim(coalesce(
    new.provider_id,
    new.identity_data ->> 'sub',
    new.identity_data ->> 'provider_id'
  )), '');
  if google_sub is null then
    raise exception 'Google identity is missing a subject identifier' using errcode = '23514';
  end if;

  google_email := lower(nullif(btrim(coalesce(new.identity_data ->> 'email', '')), ''));
  google_verified := lower(coalesce(new.identity_data ->> 'email_verified', 'false')) in ('true', 't', '1');
  google_name := nullif(btrim(coalesce(new.identity_data ->> 'name', new.identity_data ->> 'full_name')), '');
  google_avatar := nullif(btrim(coalesce(new.identity_data ->> 'avatar_url', new.identity_data ->> 'picture')), '');

  if not google_verified or google_email is null then
    raise exception 'Google account email must be verified before signing in' using errcode = '23514';
  end if;

  select lower(nullif(btrim(coalesce(u.email, '')), '')),
         u.email_confirmed_at is not null
  into account_email, email_account_confirmed
  from auth.users u
  where u.id = new.user_id;

  if account_email is null then
    raise exception 'DevVault account is missing an email address' using errcode = '23514';
  end if;

  if google_email <> account_email then
    raise exception 'Google account email does not match the DevVault account email' using errcode = '23514';
  end if;

  select p.google_id into existing_google_id
  from public.profiles p
  where p.id = new.user_id;

  if existing_google_id is not null and existing_google_id <> google_sub then
    raise exception 'This DevVault account is already linked to a different Google account'
      using errcode = '23505';
  end if;

  select i.provider_id into existing_identity_sub
  from auth.identities i
  where i.user_id = new.user_id
    and i.provider = 'google'
    and i.id <> new.id
  limit 1;

  if existing_identity_sub is not null and existing_identity_sub <> google_sub then
    raise exception 'This DevVault account is already linked to a different Google account'
      using errcode = '23505';
  end if;

  -- A verified Google identity proves ownership of the email. If the existing
  -- account's email was never confirmed, revoke any lingering password credentials
  -- so an unconfirmed password signup cannot retain access after Google succeeds.
  if existing_google_id is null and not email_account_confirmed then
    delete from auth.identities i
    where i.user_id = new.user_id and i.provider = 'email';

    update auth.users u
    set encrypted_password = null,
        email_confirmed_at = coalesce(u.email_confirmed_at, now())
    where u.id = new.user_id;
  end if;

  insert into public.profiles (id, display_name, avatar_url, google_id)
  values (
    new.user_id,
    coalesce(google_name, split_part(account_email, '@', 1)),
    google_avatar,
    google_sub
  )
  on conflict (id) do update
    set google_id = excluded.google_id,
        avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
        display_name = coalesce(nullif(btrim(public.profiles.display_name), ''), excluded.display_name),
        updated_at = now()
    where public.profiles.google_id is null or public.profiles.google_id = excluded.google_id;

  return new;
end;
$$;
revoke all on function public.handle_google_identity() from public, anon, authenticated;

drop function if exists public.cancel_google_link();
drop function if exists public.begin_google_link();
drop table if exists private.google_link_intents;

commit;
