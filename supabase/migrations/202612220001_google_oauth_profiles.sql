-- Google OAuth profile support.
-- Additive and backward compatible: existing email/password users keep working unchanged.
-- Review this file and back up the database before running it in the Supabase SQL Editor.

begin;

alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists google_id text;

create unique index if not exists profiles_google_id_key
  on public.profiles (google_id)
  where google_id is not null;

-- Google profile data is server-controlled. Signed-in users may still edit their own
-- display fields, but cannot assign a google_id or avatar_url through the browser API.
revoke update on public.profiles from authenticated;
grant update (display_name, focus_role, avatar_color) on public.profiles to authenticated;

create table if not exists private.google_link_intents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  expires_at timestamptz not null
);
revoke all on private.google_link_intents from public, anon, authenticated;

-- Store only the short-lived intent created by an authenticated user who explicitly
-- starts "Link Google". The identity trigger consumes it when Google returns.
create or replace function public.begin_google_link()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  insert into private.google_link_intents (user_id, expires_at)
  values ((select auth.uid()), now() + interval '5 minutes')
  on conflict (user_id) do update set expires_at = excluded.expires_at;
end;
$$;
revoke all on function public.begin_google_link() from public, anon;
grant execute on function public.begin_google_link() to authenticated;

create or replace function public.cancel_google_link()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return;
  end if;
  delete from private.google_link_intents where user_id = (select auth.uid());
end;
$$;
revoke all on function public.cancel_google_link() from public, anon;
grant execute on function public.cancel_google_link() to authenticated;

-- New Google users get their name, avatar, and Google subject (sub) from verified
-- Google claims. Existing rows are untouched by this trigger.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, focus_role, avatar_url, google_id)
  values (
    new.id,
    coalesce(
      nullif(btrim(coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name')), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'focus_role'), ''), 'Full-Stack Developer'),
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')), ''),
    case
      when coalesce(new.raw_app_meta_data ->> 'provider', '') = 'google'
        then nullif(btrim(coalesce(new.raw_user_meta_data ->> 'sub', new.raw_user_meta_data ->> 'provider_id')), '')
      else null
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Capture the Google sub/avatar reliably from the identity row, and require existing
-- email/password accounts to link from an authenticated session (the intent row can
-- only be created by an authenticated user). This blocks passwordless auto-linking.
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
  existing_google_id text;
  has_email_identity boolean;
  has_link_intent boolean;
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
    raise exception 'Google account email must be verified before linking' using errcode = '23514';
  end if;

  select p.google_id into existing_google_id
  from public.profiles p
  where p.id = new.user_id;

  if existing_google_id is not null and existing_google_id <> google_sub then
    raise exception 'This DevVault account is already linked to a different Google account'
      using errcode = '23505';
  end if;

  select exists (
    select 1 from auth.identities i
    where i.user_id = new.user_id and i.provider = 'email'
  ) into has_email_identity;

  if existing_google_id is null and has_email_identity then
    select exists (
      select 1 from private.google_link_intents l
      where l.user_id = new.user_id and l.expires_at > now()
    ) into has_link_intent;

    if not has_link_intent then
      raise exception 'Existing email accounts must sign in with their password before linking Google'
        using errcode = '42501';
    end if;
  end if;

  select lower(nullif(btrim(coalesce(u.email, '')), '')) into account_email
  from auth.users u
  where u.id = new.user_id;

  if account_email is null then
    raise exception 'DevVault account is missing an email address' using errcode = '23514';
  end if;

  delete from private.google_link_intents where user_id = new.user_id;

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

drop trigger if exists on_auth_identity_google_devvault on auth.identities;
create trigger on_auth_identity_google_devvault
  after insert or update of identity_data, provider_id on auth.identities
  for each row execute function public.handle_google_identity();

commit;
