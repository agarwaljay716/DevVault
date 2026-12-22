import { Session, User } from '@supabase/supabase-js';
import { DevResource, PublicUser, UserVaultData } from '../types/devvault';
import { RESOURCE_BUCKET, supabase } from './supabase';

interface ResourceRow {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: DevResource['category'];
  language: DevResource['language'];
  languages: DevResource['languages'];
  level: DevResource['level'];
  format: string;
  url: string | null;
  storage_path: string | null;
  badge: string;
  metric: string;
  tags: string[];
  highlights: string[];
  featured: boolean;
  status: 'draft' | 'published' | 'archived';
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
}

function safeAvatarUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.startsWith('https://')) return undefined;
  return value;
}

export function toPublicUser(user: User, profile?: ProfileRow | null): PublicUser {
  const metadata = user.user_metadata ?? {};
  const providers = new Set<string>([
    ...(user.app_metadata?.providers ?? []),
    ...(user.identities ?? []).map((identity) => identity.provider),
  ]);
  return {
    id: user.id,
    name:
      profile?.display_name ||
      metadata.name ||
      metadata.full_name ||
      user.email?.split('@')[0] ||
      'Developer',
    email: user.email ?? '',
    focusRole: profile?.focus_role || metadata.focus_role || 'Full-Stack Developer',
    avatarColor: profile?.avatar_color || 'bg-vault-blue',
    avatarUrl: safeAvatarUrl(profile?.avatar_url ?? metadata.avatar_url ?? metadata.picture),
    googleLinked: providers.has('google') || Boolean(profile?.google_id),
    createdAt: user.created_at,
  };
}

export async function getPublicUser(session: Session): Promise<PublicUser> {
  if (!supabase) return toPublicUser(session.user);
  const { data, error } = await supabase
    .from('profiles')
    .select('display_name, focus_role, avatar_color, avatar_url, google_id')
    .eq('id', session.user.id)
    .maybeSingle();
  if (!error) return toPublicUser(session.user, data as ProfileRow | null);
  const { data: legacyProfile } = await supabase
    .from('profiles')
    .select('display_name, focus_role, avatar_color')
    .eq('id', session.user.id)
    .maybeSingle();
  return toPublicUser(session.user, legacyProfile as ProfileRow | null);
}

export async function beginGoogleLinkIntent(): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('begin_google_link');
  if (error) throw error;
}

export async function cancelGoogleLinkIntent(): Promise<void> {
  if (!supabase) return;
  await supabase.rpc('cancel_google_link');
}

export async function getRemoteVault(userId: string): Promise<UserVaultData> {
  if (!supabase) return { savedIds: [], completedStages: [], activityLog: {} };
  const [saved, progress] = await Promise.all([
    supabase.from('saved_resources').select('resource_id').eq('user_id', userId),
    supabase.from('roadmap_progress').select('stage_id, completed_at').eq('user_id', userId),
  ]);
  if (saved.error) throw saved.error;
  if (progress.error) throw progress.error;
  const activityLog: Record<string, number> = {};
  for (const item of progress.data) {
    const date = new Date(item.completed_at).toISOString().slice(0, 10);
    activityLog[date] = (activityLog[date] ?? 0) + 1;
  }
  return {
    savedIds: saved.data.map((item) => item.resource_id),
    completedStages: progress.data.map((item) => item.stage_id),
    activityLog,
  };
}

export async function syncRemoteVault(userId: string, data: UserVaultData): Promise<UserVaultData> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const savedRows = [...new Set(data.savedIds)].map((resource_id) => ({ user_id: userId, resource_id }));
  const progressRows = [...new Set(data.completedStages)].map((stage_id) => ({ user_id: userId, stage_id }));
  if (savedRows.length) {
    const { error } = await supabase.from('saved_resources').upsert(savedRows, {
      onConflict: 'user_id,resource_id',
      ignoreDuplicates: true,
    });
    if (error) throw error;
  }
  if (progressRows.length) {
    const { error } = await supabase.from('roadmap_progress').upsert(progressRows, {
      onConflict: 'user_id,stage_id',
      ignoreDuplicates: true,
    });
    if (error) throw error;
  }
  return getRemoteVault(userId);
}

export async function setRemoteSaved(userId: string, resourceId: string, saved: boolean) {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (saved) {
    const { error } = await supabase.from('saved_resources').upsert(
      { user_id: userId, resource_id: resourceId },
      { onConflict: 'user_id,resource_id', ignoreDuplicates: true }
    );
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('saved_resources')
      .delete()
      .eq('user_id', userId)
      .eq('resource_id', resourceId);
    if (error) throw error;
  }
}

export async function setRemoteStage(userId: string, stageId: string, completed: boolean) {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (completed) {
    const { error } = await supabase.from('roadmap_progress').upsert(
      { user_id: userId, stage_id: stageId },
      { onConflict: 'user_id,stage_id', ignoreDuplicates: true }
    );
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('roadmap_progress')
      .delete()
      .eq('user_id', userId)
      .eq('stage_id', stageId);
    if (error) throw error;
  }
}

export async function clearRemoteSaved(userId: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('saved_resources').delete().eq('user_id', userId);
  if (error) throw error;
}

export async function fetchPublishedResources(searchText = ''): Promise<DevResource[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('search_published_resources', {
    search_text: searchText.trim() || null,
  });
  if (error) throw error;
  return Promise.all((data as ResourceRow[]).map(async (row) => {
    let url = row.url ?? '';
    if (row.storage_path) {
      const { data: signed, error: signedError } = await supabase!.storage
        .from(RESOURCE_BUCKET)
        .createSignedUrl(row.storage_path, 3600);
      if (signedError) throw signedError;
      url = signed.signedUrl;
    }
    return {
      id: row.id,
      title: row.title,
      subtitle: row.subtitle,
      description: row.description,
      category: row.category,
      language: row.language,
      languages: row.languages ?? [],
      level: row.level,
      format: row.format,
      url,
      badge: row.badge,
      metric: row.metric,
      tags: row.tags ?? [],
      highlights: row.highlights ?? [],
      featured: row.featured,
      accentBg: 'bg-vault-soft',
      accentText: 'text-vault-blue',
    } satisfies DevResource;
  }));
}

export async function fetchPublishedBooks(searchText = ''): Promise<DevResource[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('search_published_books', {
    search_text: searchText.trim() || null,
  });
  if (error) throw error;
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
    accentBg: 'bg-vault-soft',
    accentText: 'text-vault-blue',
  } satisfies DevResource));
}

export async function checkAdminAccess(): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase.rpc('is_current_user_admin');
  if (error) return false;
  return data === true;
}
