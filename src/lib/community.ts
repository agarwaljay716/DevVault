import { requireSupabase, phase2ErrorMessage } from '@/lib/phase2-data';

export const PROFILE_ROLES = ['Student', 'Developer', 'Designer', 'Engineer', 'Researcher', 'Other'] as const;
export type ProfileRole = (typeof PROFILE_ROLES)[number];

export type DeveloperProfile = {
 user_id: string;
 display_name: string;
 headline: string;
 bio: string;
 avatar_url: string | null;
 skills: string[];
 interests: string[];
 career_goals: string[];
 github_url: string | null;
 portfolio_url: string | null;
 is_public: boolean;
 show_skills: boolean;
 show_projects: boolean;
 show_activity: boolean;
 age?: number | null;
 role?: string;
 username?: string | null;
 college?: string;
 course?: string;
 branch?: string;
 graduation_year?: number | null;
 location?: string;
 linkedin_url?: string | null;
};

export type ShowcaseProject = {
 id: string;
 owner_id: string;
 title: string;
 slug: string;
 description: string;
 problem_solved: string;
 technologies: string[];
 difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | null;
 category: string;
 repo_url: string | null;
 demo_url: string | null;
 screenshots: string[];
 key_features: string[];
 learning_outcomes: string[];
 status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
 moderation_status: 'VISIBLE' | 'HIDDEN' | 'FLAGGED' | 'REMOVED';
 published_at: string | null;
 created_at: string;
 updated_at: string;
};

export const emptyProfile = (userId: string): DeveloperProfile => ({
 user_id: userId, display_name: '', headline: '', bio: '', avatar_url: null,
 skills: [], interests: [], career_goals: [], github_url: null, portfolio_url: null,
 is_public: false, show_skills: true, show_projects: true, show_activity: false,
 age: null, role: '', username: '', college: '', course: '', branch: '', graduation_year: null, location: '', linkedin_url: '',
});

export async function getMyDeveloperProfile(userId: string): Promise<DeveloperProfile> {
 const client = requireSupabase();
 const { data, error } = await client.from('developer_profiles').select('*').eq('user_id', userId).maybeSingle();
 if (error) throw new Error(phase2ErrorMessage(error));
 return (data as DeveloperProfile | null) ?? emptyProfile(userId);
}

const EXTENDED_PROFILE_FIELDS = [
 'age', 'role', 'username', 'college', 'course', 'branch', 'graduation_year', 'location', 'linkedin_url',
] as const;

function normalizeUsername(value: string | null | undefined): string | null {
 const v = (value ?? '').trim();
 if (!v) return null;
 return v.slice(0, 30);
}

function normalizeRole(value: string | null | undefined): string {
 const v = (value ?? '').trim();
 return (PROFILE_ROLES as readonly string[]).includes(v) ? v : '';
}

export async function upsertMyDeveloperProfile(
 profile: DeveloperProfile,
): Promise<{ saved: DeveloperProfile; persistedExtendedFields: boolean }> {
 const client = requireSupabase();
 const basePayload: Record<string, unknown> = {
  user_id: profile.user_id,
  display_name: profile.display_name.trim().slice(0, 80),
  headline: profile.headline.trim().slice(0, 120),
  bio: profile.bio.trim().slice(0, 1000),
  avatar_url: profile.avatar_url ?? null,
  skills: (profile.skills ?? []).slice(0, 30),
  interests: (profile.interests ?? []).slice(0, 20),
  career_goals: (profile.career_goals ?? []).slice(0, 20),
  github_url: (profile.github_url ?? '').trim() || null,
  portfolio_url: (profile.portfolio_url ?? '').trim() || null,
  is_public: Boolean(profile.is_public),
  show_skills: Boolean(profile.show_skills),
  show_projects: Boolean(profile.show_projects),
  show_activity: Boolean(profile.show_activity),
  age:
   typeof profile.age === 'number' && Number.isFinite(profile.age)
    ? Math.max(13, Math.min(120, Math.round(profile.age)))
    : null,
  role: normalizeRole(profile.role),
  username: normalizeUsername(profile.username),
  college: (profile.college ?? '').trim().slice(0, 160),
  course: (profile.course ?? '').trim().slice(0, 120),
  branch: (profile.branch ?? '').trim().slice(0, 120),
  graduation_year:
   typeof profile.graduation_year === 'number' && Number.isFinite(profile.graduation_year)
    ? Math.max(1950, Math.min(2100, Math.round(profile.graduation_year)))
    : null,
  location: (profile.location ?? '').trim().slice(0, 120),
  linkedin_url: (profile.linkedin_url ?? '').trim() || null,
 };

 const rawErrorText = (error: unknown) => {
  if (!error || typeof error !== 'object') return String(error ?? '');
  const e = error as Record<string, unknown>;
  return [e.code, e.message, e.details, e.hint].filter((v) => typeof v === 'string').join(' | ');
 };
 const isMissingColumnError = (error: unknown) => {
  const msg = rawErrorText(error);
  return new RegExp(`(${EXTENDED_PROFILE_FIELDS.join('|')})`, 'i').test(msg)
   && /(column|schema cache|does not exist|could not find|not find the .* column|pgrst204|42703)/i.test(msg);
 };

 const readBack = async (): Promise<DeveloperProfile | null> => {
  const { data } = await client.from('developer_profiles').select('*').eq('user_id', profile.user_id).maybeSingle();
  return (data as DeveloperProfile | null) ?? null;
 };

 const save = async (payload: Record<string, unknown>) => {
  // Prefer returning the saved row; fall back to plain upsert for RLS/returning quirks.
  const withSelect = await client
   .from('developer_profiles')
   .upsert(payload, { onConflict: 'user_id' })
   .select('*')
   .maybeSingle();
  if (!withSelect.error) return { data: (withSelect.data as DeveloperProfile | null) ?? (await readBack()), error: null as unknown };
  const plain = await client.from('developer_profiles').upsert(payload, { onConflict: 'user_id' });
  if (!plain.error) return { data: await readBack(), error: null as unknown };
  return { data: null, error: plain.error ?? withSelect.error };
 };

 const first = await save(basePayload);
 if (!first.error) {
  return { saved: (first.data as DeveloperProfile | null) ?? (basePayload as unknown as DeveloperProfile), persistedExtendedFields: true };
 }

 if (isMissingColumnError(first.error)) {
  const fallback = { ...basePayload };
  for (const key of EXTENDED_PROFILE_FIELDS) delete (fallback as Record<string, unknown>)[key];
  const retry = await save(fallback);
  if (retry.error) throw new Error(phase2ErrorMessage(retry.error));
  const saved = (retry.data as DeveloperProfile | null) ?? (fallback as unknown as DeveloperProfile);
  return {
   saved: { ...saved, age: null, role: '', username: '', college: '', course: '', branch: '', graduation_year: null, location: '', linkedin_url: '' },
   persistedExtendedFields: false,
  };
 }

 throw new Error(phase2ErrorMessage(first.error));
}

export async function listPublishedShowcase(): Promise<ShowcaseProject[]> {
 const client = requireSupabase();
 const { data, error } = await client.from('showcase_projects')
 .select('*').eq('status', 'PUBLISHED').eq('moderation_status', 'VISIBLE')
 .order('published_at', { ascending: false }).limit(60);
 if (error) throw new Error(phase2ErrorMessage(error));
 return (data ?? []) as ShowcaseProject[];
}

export async function getMyShowcaseProjects(userId: string): Promise<ShowcaseProject[]> {
 const client = requireSupabase();
 const { data, error } = await client.from('showcase_projects').select('*').eq('owner_id', userId).order('updated_at', { ascending: false });
 if (error) throw new Error(phase2ErrorMessage(error));
 return (data ?? []) as ShowcaseProject[];
}

export async function getShowcaseBySlug(slug: string): Promise<ShowcaseProject | null> {
 const client = requireSupabase();
 const { data, error } = await client.from('showcase_projects').select('*').eq('slug', slug).maybeSingle();
 if (error) throw new Error(phase2ErrorMessage(error));
 return (data as ShowcaseProject | null) ?? null;
}

export function slugify(input: string): string {
 return input.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 60).replace(/^-|-$/g, '');
}

export async function createShowcaseProject(input: { owner_id: string; title: string; description: string; problem_solved: string; technologies: string[]; category: string; difficulty: ShowcaseProject['difficulty']; repo_url: string | null; demo_url: string | null; key_features: string[]; learning_outcomes: string[]; status: 'DRAFT' | 'PUBLISHED'; }): Promise<ShowcaseProject> {
 const client = requireSupabase();
 const base = slugify(input.title) || 'project';
 const slug = `${base}-${Date.now().toString(36).slice(-5)}`;
 const payload = {
 ...input,
 slug,
 title: input.title.trim().slice(0, 140),
 description: input.description.trim().slice(0, 3000),
 problem_solved: input.problem_solved.trim().slice(0, 2000),
 technologies: input.technologies.slice(0, 20),
 key_features: input.key_features.slice(0, 20),
 learning_outcomes: input.learning_outcomes.slice(0, 20),
 published_at: input.status === 'PUBLISHED' ? new Date().toISOString() : null,
 };
 const { data, error } = await client.from('showcase_projects').insert(payload).select('*').single();
 if (error) throw new Error(phase2ErrorMessage(error));
 return data as ShowcaseProject;
}
