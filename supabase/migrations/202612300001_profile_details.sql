-- Profile details expansion (additive, safe for existing users)
begin;

alter table public.developer_profiles
  add column if not exists username text,
  add column if not exists age smallint,
  add column if not exists role text not null default '',
  add column if not exists college text not null default '',
  add column if not exists course text not null default '',
  add column if not exists branch text not null default '',
  add column if not exists graduation_year smallint,
  add column if not exists location text not null default '',
  add column if not exists linkedin_url text;

do $$ begin
  alter table public.developer_profiles
    add constraint developer_profiles_username_format_chk
    check (username is null or username ~ '^[A-Za-z0-9_](?:[A-Za-z0-9_\.]{1,28}[A-Za-z0-9_])?$');
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.developer_profiles
    add constraint developer_profiles_age_chk
    check (age is null or age between 13 and 120);
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.developer_profiles
    add constraint developer_profiles_role_chk
    check (role in ('', 'Student', 'Developer', 'Designer', 'Engineer', 'Researcher', 'Other'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.developer_profiles
    add constraint developer_profiles_graduation_year_chk
    check (graduation_year is null or graduation_year between 1950 and 2100);
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.developer_profiles
    add constraint developer_profiles_location_chk
    check (char_length(location) <= 120);
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.developer_profiles
    add constraint developer_profiles_college_chk
    check (char_length(college) <= 160);
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.developer_profiles
    add constraint developer_profiles_course_chk
    check (char_length(course) <= 120);
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.developer_profiles
    add constraint developer_profiles_branch_chk
    check (char_length(branch) <= 120);
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.developer_profiles
    add constraint developer_profiles_linkedin_url_chk
    check (linkedin_url is null or linkedin_url ~ '^https://(www\.)?linkedin\.com/in/[A-Za-z0-9._%\-]+/?$');
exception when duplicate_object then null; end $$;

create unique index if not exists developer_profiles_username_unique_idx
  on public.developer_profiles (lower(username))
  where username is not null and btrim(username) <> '';

commit;
