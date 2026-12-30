import { Session, User } from '@supabase/supabase-js';
import { BookReadingStatus, DevResource, PublicUser, SkillLevel, UserVaultData } from '@/types/devvault';
import { RESOURCE_BUCKET, supabase } from '@/lib/supabase';

interface SupabaseLikeError {
 code?: string;
 message?: string;
 details?: string;
 hint?: string;
}

function isMissingDbObject(error: unknown): boolean {
 const code = typeof (error as SupabaseLikeError | null)?.code === 'string' ? (error as SupabaseLikeError).code : '';
 const message = typeof (error as SupabaseLikeError | null)?.message === 'string' ? (error as SupabaseLikeError).message ?? '' : '';
 return code === '42P01' || code === 'PGRST202' || code === 'PGRST205' || /Could not find the function|Could not find the table|relation .* does not exist/i.test(message);
}

function normalizeSupabaseError(error: unknown, fallback: string): Error {
 if (error instanceof Error) return error;
 const err = (error ?? {}) as SupabaseLikeError;
 const message = [err.message, err.details, err.hint].filter((part): part is string => typeof part === 'string' && part.trim().length > 0).join(' ');
 const normalized = new Error(message || fallback);
 (normalized as Error & { code?: string }).code = err.code;
 return normalized;
}

interface ResourceRow {
 id: string;
 title: string;
 subtitle: string;
 description: string;
 category: DevResource['category'];
 type: 'REPO' | 'BOOK' | 'ROADMAP' | 'TOOL' | 'DOC';
 language: DevResource['language'];
 languages: DevResource['languages'];
 level: DevResource['level'];
 difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | null;
 format: 'PDF' | 'WEB' | 'INTERACTIVE' | 'VIDEO';
 format_label: string;
 url: string | null;
 storage_path: string | null;
 badge: string;
 metric: string;
 tags: string[];
 highlights: string[];
 author: string | null;
 stars: number | null;
 last_updated: string | null;
 is_featured: boolean;
 status: 'draft' | 'published' | 'archived';
 total_count?: number;
}

export interface ResourceSearchOptions {
 query?: string;
 type?: 'REPO' | 'BOOK' | 'ROADMAP' | 'TOOL' | 'DOC';
 difficulty?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
 format?: 'PDF' | 'WEB' | 'INTERACTIVE' | 'VIDEO';
 tags?: string[];
 sort?: 'relevance' | 'stars' | 'lastUpdated';
 page?: number;
 pageSize?: number;
}

export interface ResourceSearchResult {
 resources: DevResource[];
 totalCount: number;
}

const DIFFICULTY_LABELS: Record<NonNullable<ResourceRow['difficulty']>, DevResource['level']> = {
 BEGINNER: 'Beginner',
 INTERMEDIATE: 'Intermediate',
 ADVANCED: 'Advanced',
};

interface ProgressRow {
 stage_id: string;
 is_completed: boolean;
 completed_at: string;
}

async function resolveResourceAliases(ids: string[]): Promise<Map<string, string>> {
 if (!supabase || ids.length === 0) return new Map();
 const { data, error } = await supabase
 .from('resource_aliases')
 .select('alias_id, resource_id')
 .in('alias_id', [...new Set(ids)]);
 if (error) {
 if (isMissingDbObject(error)) return new Map();
 throw normalizeSupabaseError(error, 'Could not resolve resource aliases.');
 }
 return new Map((data ?? []).map((row) => [row.alias_id as string, row.resource_id as string]));
};

interface BookRow {
 id: string;
 title: string;
 author: string;
 description: string;
 category_id: string;
 cover_image_url: string | null;
 source_url: string;
 file_url: string | null;
 file_format: string;
 language: string;
 difficulty: DevResource['level'];
 publisher: string;
 licence: string;
 file_size: number | null;
 download_allowed: boolean;
 table_of_contents: string[];
 is_featured: boolean;
 is_published: boolean;
}

interface ProfileRow {
 display_name?: string | null;
 focus_role?: string | null;
 avatar_color?: string | null;
 avatar_url?: string | null;
 google_id?: string | null;
 skill_level?: SkillLevel | null;
}

interface DeveloperProfileRow {
 display_name?: string | null;
 role?: string | null;
 avatar_url?: string | null;
}

function safeAvatarUrl(value: unknown): string | undefined {
 if (typeof value !== 'string' || !value.startsWith('https://')) return undefined;
 return value;
}

function cleanName(value: unknown): string | undefined {
 if (typeof value !== 'string') return undefined;
 const trimmed = value.trim();
 return trimmed.length > 0 ? trimmed : undefined;
}

export function toPublicUser(
 user: User,
 profile?: ProfileRow | null,
 developerProfile?: DeveloperProfileRow | null,
): PublicUser {
 const metadata = user.user_metadata ?? {};
 const providers = new Set<string>([
  ...(user.app_metadata?.providers ?? []),
  ...(user.identities ?? []).map((identity) => identity.provider),
 ]);
 const emailPrefix = user.email?.split('@')[0]?.trim();
 return {
  id: user.id,
  name:
   cleanName(developerProfile?.display_name) ||
   cleanName(profile?.display_name) ||
   cleanName(metadata.name) ||
   cleanName(metadata.full_name) ||
   cleanName(emailPrefix) ||
   'User',
  email: user.email ?? '',
  focusRole:
   cleanName(developerProfile?.role) ||
   cleanName(profile?.focus_role) ||
   cleanName(metadata.focus_role) ||
   'Full-Stack Developer',
  avatarColor: profile?.avatar_color || 'bg-[var(--primary)]',
  avatarUrl: safeAvatarUrl(developerProfile?.avatar_url ?? profile?.avatar_url ?? metadata.avatar_url ?? metadata.picture),
  googleLinked: providers.has('google') || Boolean(profile?.google_id),
  skillLevel: profile?.skill_level ?? 'Not sure yet',
  createdAt: user.created_at,
 };
}

export async function getPublicUser(session: Session): Promise<PublicUser> {
 if (!supabase) return toPublicUser(session.user);
 const [profileRes, developerRes] = await Promise.all([
  supabase
   .from('profiles')
   .select('display_name, focus_role, avatar_color, avatar_url, google_id, skill_level')
   .eq('id', session.user.id)
   .maybeSingle(),
  supabase
   .from('developer_profiles')
   .select('display_name, role, avatar_url')
   .eq('user_id', session.user.id)
   .maybeSingle(),
 ]);

 let profile = !profileRes.error ? (profileRes.data as ProfileRow | null) : null;
 if (profileRes.error) {
  const { data: legacyProfile } = await supabase
   .from('profiles')
   .select('display_name, focus_role, avatar_color')
   .eq('id', session.user.id)
   .maybeSingle();
  profile = (legacyProfile as ProfileRow | null) ?? null;
 }

 const developerProfile = !developerRes.error ? (developerRes.data as DeveloperProfileRow | null) : null;
 return toPublicUser(session.user, profile, developerProfile);
}

export async function updateSkillLevel(userId: string, skillLevel: SkillLevel): Promise<void> {
 if (!supabase) return;
 const { error } = await supabase
 .from('profiles')
 .update({ skill_level: skillLevel })
 .eq('id', userId);
 if (error) throw normalizeSupabaseError(error, 'Could not save skill level.');
}

export async function getRemoteVault(userId: string): Promise<UserVaultData> {
 if (!supabase) return { savedIds: [], completedStages: [], activityLog: {} };
 const [saved, progress] = await Promise.all([
 supabase.from('saved_resources').select('resource_id').eq('user_id', userId),
 supabase.from('roadmap_progress').select('stage_id, is_completed, completed_at').eq('user_id', userId),
 ]);
 if (saved.error) throw normalizeSupabaseError(saved.error, 'Could not load saved resources.');
 if (progress.error) throw normalizeSupabaseError(progress.error, 'Could not load roadmap progress.');
 const completed = (progress.data as ProgressRow[]).filter((item) => item.is_completed);
 const activityLog: Record<string, number> = {};
 for (const item of completed) {
 const date = new Date(item.completed_at).toISOString().slice(0, 10);
 activityLog[date] = (activityLog[date] ?? 0) + 1;
 }
 return {
 savedIds: saved.data.map((item) => item.resource_id),
 completedStages: completed.map((item) => item.stage_id),
 activityLog,
 };
}

export async function syncRemoteVault(userId: string, data: UserVaultData): Promise<UserVaultData> {
 if (!supabase) throw new Error('Supabase is not configured.');
 const savedIds = [...new Set(data.savedIds)];
 const aliases = await resolveResourceAliases(savedIds);
 const canonicalSavedIds = [...new Set(savedIds.map((id) => aliases.get(id) ?? id))];
 const savedRows = canonicalSavedIds.map((resource_id) => ({ user_id: userId, resource_id }));
 const now = new Date().toISOString();
 const progressRows = [...new Set(data.completedStages)].map((stage_id) => ({
 user_id: userId,
 stage_id,
 is_completed: true,
 completed_at: now,
 updated_at: now,
 }));
 if (savedRows.length) {
 const { error } = await supabase.from('saved_resources').upsert(savedRows, {
 onConflict: 'user_id,resource_id',
 ignoreDuplicates: true,
 });
 if (error) throw normalizeSupabaseError(error, 'Could not sync saved resources.');
 }
 if (progressRows.length) {
 const { error } = await supabase.from('roadmap_progress').upsert(progressRows, {
 onConflict: 'user_id,stage_id',
 ignoreDuplicates: false,
 });
 if (error) throw normalizeSupabaseError(error, 'Could not sync roadmap progress.');
 }
 return getRemoteVault(userId);
}

export async function setRemoteSaved(userId: string, resourceId: string, saved: boolean) {
 if (!supabase) throw new Error('Supabase is not configured.');
 const aliases = await resolveResourceAliases([resourceId]);
 const canonicalId = aliases.get(resourceId) ?? resourceId;
 if (saved) {
 const { error } = await supabase.from('saved_resources').upsert(
 { user_id: userId, resource_id: canonicalId },
 { onConflict: 'user_id,resource_id', ignoreDuplicates: true }
 );
 if (error) throw normalizeSupabaseError(error, 'Could not save this resource.');
 } else {
 const { error } = await supabase
 .from('saved_resources')
 .delete()
 .eq('user_id', userId)
 .eq('resource_id', canonicalId);
 if (error) throw normalizeSupabaseError(error, 'Could not remove this saved resource.');
 }
}

export async function setRemoteStage(stageId: string, completed: boolean) {
 if (!supabase) throw new Error('Supabase is not configured.');
 const { data: sessionData } = await supabase.auth.getSession();
 if (!sessionData.session?.user.id) throw new Error('Your session has expired. Please sign in again.');
 const { error } = await supabase.rpc('set_roadmap_stage_progress', {
 target_stage_id: stageId,
 completed,
 });
 if (error) throw normalizeSupabaseError(error, 'Could not save roadmap progress.');
}

export async function clearRemoteSaved(userId: string) {
 if (!supabase) throw new Error('Supabase is not configured.');
 const { error } = await supabase.from('saved_resources').delete().eq('user_id', userId);
 if (error) throw normalizeSupabaseError(error, 'Could not clear saved resources.');
}

export async function fetchPublishedResources(options: ResourceSearchOptions | string = {}): Promise<ResourceSearchResult> {
 if (!supabase) return { resources: [], totalCount: 0 };
 const normalized = typeof options === 'string' ? { query: options } : options;
 const { data, error } = await supabase.rpc('search_published_resources', {
 search_text: normalized.query?.trim() || null,
 type_filter: normalized.type ?? null,
 difficulty_filter: normalized.difficulty ?? null,
 format_filter: normalized.format ?? null,
 tag_filters: normalized.tags ?? [],
 sort_by: normalized.sort ?? 'relevance',
 page_number: Math.max(1, normalized.page ?? 1),
 page_size: Math.min(100, Math.max(1, normalized.pageSize ?? 100)),
 });
 if (error) throw normalizeSupabaseError(error, 'Could not load resources.');
 const rows = data as ResourceRow[];
 const resources = await Promise.all(rows.map(async (row) => {
 let url = row.url ?? '';
 if (row.storage_path) {
 const { data: signed, error: signedError } = await supabase!.storage
 .from(RESOURCE_BUCKET)
 .createSignedUrl(row.storage_path, 3600);
 if (signedError) throw normalizeSupabaseError(signedError, 'Could not load a resource file.');
 url = signed.signedUrl;
 }
 const title = String(row.title ?? '').trim() || String(row.subtitle ?? '').trim() || 'Untitled resource';
 const subtitle = String(row.subtitle ?? '').trim();
 return {
 id: row.id,
 title,
 subtitle,
 description: String(row.description ?? ''),
 category: row.category,
 language: row.language,
 languages: row.languages ?? [],
 level: row.difficulty ? DIFFICULTY_LABELS[row.difficulty] : row.level,
 format: row.format_label || row.format,
 url,
 badge: row.badge,
 metric: row.metric,
 tags: row.tags ?? [],
 highlights: row.highlights ?? [],
 featured: row.is_featured,
 author: row.author ?? undefined,
 stars: row.stars ?? undefined,
 lastUpdated: row.last_updated ?? undefined,
 accentBg: 'bg-[var(--surface-2)]',
 accentText: 'text-[var(--text-secondary)]',
 } satisfies DevResource;
 }));
 return { resources, totalCount: rows[0]?.total_count ?? resources.length };
}

export async function fetchPublishedBooks(searchText = ''): Promise<DevResource[]> {
 if (!supabase) return [];
 const { data, error } = await supabase.rpc('search_published_books', {
 search_text: searchText.trim() || null,
 });
 if (error) throw normalizeSupabaseError(error, 'Could not load books.');
 return (data as BookRow[]).map((book) => ({
 id: book.id,
 title: book.title,
 subtitle: `${book.author} · ${book.publisher}`,
 description: book.description,
 category: 'handbook',
 language: book.language as DevResource['language'],
 languages: [book.language as DevResource['language']],
 level: book.difficulty,
 format: book.file_format,
 url: book.file_url ?? book.source_url,
 badge: 'BOOK',
 metric: book.file_size ? `${(book.file_size / 1048576).toFixed(1)} MB` : 'Free access',
 tags: ['Books & PDFs', book.category_id, book.publisher],
 highlights: ['Free access from the official source', book.licence, book.download_allowed ? 'Download permitted' : 'Read online'],
 featured: book.is_featured,
 author: book.author,
 publisher: book.publisher,
 license: book.licence,
 fileSize: book.file_size ? `${(book.file_size / 1048576).toFixed(1)} MB` : undefined,
 coverImageUrl: book.cover_image_url ?? undefined,
 downloadable: book.download_allowed && Boolean(book.file_url),
 tableOfContents: book.table_of_contents,
 accentBg: 'bg-[var(--surface-2)]',
 accentText: 'text-[var(--text-secondary)]',
 } satisfies DevResource));
}

export async function getBookProgress(userId: string): Promise<Record<string, BookReadingStatus>> {
 if (!supabase) return {};
 const { data, error } = await supabase.from('user_book_progress').select('book_id,status').eq('user_id', userId);
 if (error) {
 if (isMissingDbObject(error)) return {};
 throw normalizeSupabaseError(error, 'Could not load book progress.');
 }
 return Object.fromEntries((data ?? []).map((row) => [row.book_id as string, row.status as BookReadingStatus]));
}

export async function setBookProgress(_userId: string, bookId: string, status: BookReadingStatus): Promise<void> {
 if (!supabase) throw new Error('Supabase is not configured.');
 const targetBookId = bookId.trim();
 if (!targetBookId) throw new Error('A book ID is required.');
 const { data: sessionData } = await supabase.auth.getSession();
 const userIdFromSession = sessionData.session?.user.id;
 if (!userIdFromSession) throw new Error('Your session has expired. Please sign in again.');

 const { error } = await supabase.from('user_book_progress').upsert(
 { user_id: userIdFromSession, book_id: targetBookId, status, updated_at: new Date().toISOString() },
 { onConflict: 'user_id,book_id' }
 );
 if (error) {
 if (isMissingDbObject(error)) {
 throw new Error('Book progress is not available yet. Apply the latest Supabase migrations (including 202612240001_phase1_learning_progress.sql) in Supabase SQL Editor, then reload the schema/API.');
 }
 if (/JWT|session|Authentication required/i.test((error as { message?: string }).message ?? '')) {
 throw new Error('Your session has expired. Please sign in again.');
 }
 throw normalizeSupabaseError(error, 'Could not save book progress.');
 }
}

export async function getRoadmapTopicProgress(userId: string): Promise<Record<string, string[]>> {
 if (!supabase) return {};
 const { data, error } = await supabase.from('user_roadmap_topic_progress').select('stage_id,topic').eq('user_id', userId);
 if (error) {
 if (isMissingDbObject(error)) return {};
 throw normalizeSupabaseError(error, 'Could not load topic progress.');
 }
 return (data ?? []).reduce<Record<string, string[]>>((result, row) => {
 const stage = row.stage_id as string;
 (result[stage] ??= []).push(row.topic as string);
 return result;
 }, {});
}

export async function setRoadmapTopicProgress(stageId: string, topic: string, completed: boolean): Promise<void> {
 if (!supabase) throw new Error('Supabase is not configured.');
 const targetStageId = stageId.trim();
 const targetTopic = topic.trim();
 if (!targetStageId || !targetTopic) throw new Error('A roadmap stage and topic are required.');

 const { data: sessionData } = await supabase.auth.getSession();
 const userId = sessionData.session?.user.id;
 if (!userId) throw new Error('Your session has expired. Please sign in again.');

 const { error } = await supabase.rpc('set_roadmap_topic_progress', {
 target_stage_id: targetStageId,
 target_topic: targetTopic,
 completed,
 });

 if (!error) return;

 // Backward-compatible fallback when the RPC migration is missing but the table/RLS are available.
 if (isMissingDbObject(error)) {
 if (completed) {
 const { error: insertError } = await supabase
 .from('user_roadmap_topic_progress')
 .upsert(
 { user_id: userId, stage_id: targetStageId, topic: targetTopic, completed_at: new Date().toISOString() },
 { onConflict: 'user_id,stage_id,topic', ignoreDuplicates: true }
 );
 if (!insertError) return;
 if (isMissingDbObject(insertError)) {
 throw new Error('Learning progress is not available yet. Apply the latest Supabase migrations and reload.');
 }
 throw normalizeSupabaseError(insertError, 'Could not save topic progress.');
 }

 const { error: deleteError } = await supabase
 .from('user_roadmap_topic_progress')
 .delete()
 .eq('user_id', userId)
 .eq('stage_id', targetStageId)
 .eq('topic', targetTopic);
 if (!deleteError) return;
 if (isMissingDbObject(deleteError)) {
 throw new Error('Learning progress is not available yet. Apply the latest Supabase migrations and reload.');
 }
 throw normalizeSupabaseError(deleteError, 'Could not save topic progress.');
 }

 const normalized = normalizeSupabaseError(error, 'Could not save topic progress.');
 if (/Authentication required|JWT|session/i.test(normalized.message)) {
 throw new Error('Your session has expired. Please sign in again.');
 }
 if (/Unknown roadmap stage/i.test(normalized.message)) {
 throw new Error('This roadmap stage is not synced to the database yet. Please refresh or contact support.');
 }
 throw normalized;
}

export async function checkAdminAccess(): Promise<boolean> {
 if (!supabase) return false;
 const { data, error } = await supabase.rpc('is_current_user_admin');
 if (error) return false;
 return data === true;
}

