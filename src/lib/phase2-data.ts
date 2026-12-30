import { getPublicUser } from '@/lib/backend';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { CatalogEntry, Phase2Session, RecentViewType } from '@/types/phase2';

interface CatalogRow {
 id: string;
 title: string;
 subtitle: string | null;
 type: CatalogEntry['type'];
 category: string;
 url: string | null;
 badge: string | null;
 metric: string | null;
}

export function requireSupabase() {
 if (!supabase || !isSupabaseConfigured) {
 throw new Error('Supabase is not configured. Add the project URL and publishable key.');
 }
 return supabase;
}

export function phase2ErrorMessage(error: unknown): string {
 const asObject =
  typeof error === 'object' && error !== null ? (error as Record<string, unknown>) : null;
 const raw =
  error instanceof Error
   ? error.message
   : typeof error === 'string'
    ? error
    : typeof asObject?.message === 'string'
     ? asObject.message
     : typeof asObject?.error_description === 'string'
      ? asObject.error_description
      : typeof asObject?.details === 'string'
       ? asObject.details
       : '';
 const code =
  typeof asObject?.code === 'string'
   ? asObject.code
   : typeof (asObject?.cause as Record<string, unknown> | undefined)?.code === 'string'
    ? String((asObject?.cause as Record<string, unknown>).code)
    : '';
 const details = typeof asObject?.details === 'string' ? asObject.details : '';
 const hint = typeof asObject?.hint === 'string' ? asObject.hint : '';
 const combined = [code, raw, details, hint].filter(Boolean).join(' | ');

 if (/42P01|PGRST205|Could not find the table|relation .* does not exist/i.test(combined)) {
  return 'Database table is not available yet. Apply the latest Supabase migrations, then retry.';
 }
 if (/42703|PGRST204|column .* does not exist|Could not find the .* column|schema cache/i.test(combined)) {
  return 'Database schema is missing a required column. Apply the latest Supabase migration, then retry.';
 }
 if (/42501|permission denied|row-level security/i.test(combined)) {
  return 'You do not have permission to perform this action.';
 }
 if (/23505|duplicate key|already exists/i.test(combined)) {
  return 'That entry already exists.';
 }
 if (/JWT|token|auth session/i.test(combined)) {
  return 'Your session expired. Please sign in again and retry.';
 }
 return raw || details || hint || 'Something went wrong. Please try again.';
}

export async function getPhase2Session(): Promise<Phase2Session | null> {
 if (!supabase || !isSupabaseConfigured) return null;
 const { data, error } = await supabase.auth.getSession();
 if (error || !data.session) return null;
 const user = await getPublicUser(data.session);
 return { user, accessToken: data.session.access_token };
}

export function catalogEntryHref(entry: Pick<CatalogEntry, 'id' | 'type'>): string {
 return `/resources/${encodeURIComponent(entry.id)}#top`;
}

export async function fetchCatalogEntries(ids: string[]): Promise<Map<string, CatalogEntry>> {
 const unique = [...new Set(ids.filter(Boolean))];
 const map = new Map<string, CatalogEntry>();
 if (unique.length === 0 || !supabase) return map;
 const client = requireSupabase();
 const chunkSize = 80;
 for (let index = 0; index < unique.length; index += chunkSize) {
 const chunk = unique.slice(index, index + chunkSize);
 const { data, error } = await client
 .from('resources')
 .select('id,title,subtitle,type,category,url,badge,metric')
 .in('id', chunk)
 .eq('status', 'published');
 if (error) throw new Error(phase2ErrorMessage(error));
 for (const row of (data ?? []) as CatalogRow[]) {
 map.set(row.id, {
 id: row.id,
 title: row.title,
 subtitle: row.subtitle ?? '',
 type: row.type,
 category: row.category,
 url: row.url ?? '',
 badge: row.badge ?? 'RESOURCE',
 metric: row.metric ?? 'Curated resource',
 });
 }
 }
 return map;
}

/** Records a real view for signed-in users; silently ignores audit failures. */
export async function recordRecentView(itemType: RecentViewType, itemId: string): Promise<void> {
 if (!supabase || !itemId) return;
 try {
 const { data } = await supabase.auth.getSession();
 if (!data.session) return;
 const { error } = await supabase.rpc('record_recent_view', {
 target_type: itemType,
 target_id: itemId,
 });
 if (error) console.warn('Could not record recent view:', error.message);
 } catch (error) {
 console.warn('Could not record recent view:', error);
 }
}
