-- Persist the learner's optional current skill level without changing resource difficulty values.
begin;

alter table public.profiles
  add column if not exists skill_level text not null default 'Not sure yet';

alter table public.profiles
  drop constraint if exists profiles_skill_level_check;

alter table public.profiles
  add constraint profiles_skill_level_check
  check (skill_level in ('Beginner', 'Intermediate', 'Advanced', 'Not sure yet'));

revoke update on public.profiles from authenticated;
grant update (display_name, focus_role, avatar_color, skill_level) on public.profiles to authenticated;

commit;
