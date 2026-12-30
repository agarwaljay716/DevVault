import { requireSupabase, phase2ErrorMessage } from '@/lib/phase2-data';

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
 age: null, role: '',
});

export async function getMyDeveloperProfile(userId: string): Promise<DeveloperProfile> {
 const client = requireSupabase();
 const { data, error } = await client.from('developer_profiles').select('*').eq('user_id', userId).maybeSingle();
 if (error) throw new Error(phase2ErrorMessage(error));
 return (data as DeveloperProfile | null) ?? emptyProfile(userId);
}

export async function upsertMyDeveloperProfile(
 profile: DeveloperProfile,
): Promise<{ saved: DeveloperProfile; persistedExtendedFields: boolean }> {
 const client = requireSupabase();
 const basePayload = {
 ...profile,
 display_name: profile.display_name.trim().slice(0, 80),
 headline: profile.headline.trim().slice(0, 120),
 bio: profile.bio.trim().slice(0, 1000),
 skills: profile.skills.slice(0, 30),
 interests: profile.interests.slice(0, 20),
 career_goals: profile.career_goals.slice(0, 20),
 age:
  typeof profile.age === 'number' && Number.isFinite(profile.age)
   ? Math.max(10, Math.min(120, Math.round(profile.age)))
   : null,
 role: (profile.role ?? '').trim().slice(0, 60),
 };

 const isMissingColumnError = (msg: string) =>
  /(age|role)/i.test(msg) && /(column|schema cache|does not exist|could not find|not find the .* column)/i.test(msg);

 const readBack = async (): Promise<DeveloperProfile | null> => {
  const { data } = await client.from('developer_profiles').select('*').eq('user_id', profile.user_id).maybeSingle();
  return (data as DeveloperProfile | null) ?? null;
 };

 const save = async (payload: Record<string, unknown>) => {
  // Prefer returning the saved row; fall back to plain upsert for RLS/returning quirks.
  const withSelect = await client.from('developer_profiles').upsert(payload, { onConflict: 'user_id' }).select('*').maybeSingle();
  if (!withSelect.error) return { data: (withSelect.data as DeveloperProfile | null) ?? (await readBack()), error: null as any };
  const plain = await client.from('developer_profiles').upsert(payload, { onConflict: 'user_id' });
  if (!plain.error) return { data: await readBack(), error: null as any };
  return { data: null, error: plain.error ?? withSelect.error };
 };

 const first = await save(basePayload);
 if (!first.error) {
  return { saved: first.data ?? (basePayload as DeveloperProfile), persistedExtendedFields: true };
 }

 const message = phase2ErrorMessage(first.error);
 if (isMissingColumnError(message)) {
  const { age: _age, role: _role, ...fallback } = basePayload;
  const retry = await save(fallback);
  if (retry.error) throw new Error(phase2ErrorMessage(retry.error));
  return {
   saved: { ...(retry.data ?? (fallback as DeveloperProfile)), age: null, role: '' },
   persistedExtendedFields: false,
  };
 }

 throw new Error(message);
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
