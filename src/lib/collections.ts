import { fetchCatalogEntries, phase2ErrorMessage, requireSupabase } from '@/lib/phase2-data';
import {
  CatalogEntry,
  CollectionDetail,
  CollectionItemEntry,
  CollectionItemRow,
  CollectionItemType,
  CollectionRow,
  CollectionSummary,
} from '@/types/phase2';

export type CollectionSort = 'updated' | 'created' | 'name' | 'items';

function validateName(value: string): string {
  const name = value.trim();
  if (name.length < 1 || name.length > 80) throw new Error('Collection name must be between 1 and 80 characters.');
  return name;
}

function validateDescription(value: string): string {
  const description = value.trim();
  if (description.length > 500) throw new Error('Description must be 500 characters or fewer.');
  return description;
}

export async function listCollections(
  userId: string,
  options: { query?: string; sort?: CollectionSort } = {}
): Promise<CollectionSummary[]> {
  const client = requireSupabase();
  const [collectionsResult, itemsResult] = await Promise.all([
    client
      .from('collections')
      .select('id,user_id,name,description,created_at,updated_at')
      .eq('user_id', userId),
    client.from('collection_items').select('collection_id'),
  ]);
  if (collectionsResult.error) throw collectionsResult.error;
  if (itemsResult.error) throw itemsResult.error;

  const counts = new Map<string, number>();
  for (const item of (itemsResult.data ?? []) as Pick<CollectionItemRow, 'collection_id'>[]) {
    counts.set(item.collection_id, (counts.get(item.collection_id) ?? 0) + 1);
  }

  const query = options.query?.trim().toLowerCase() ?? '';
  const summaries: CollectionSummary[] = ((collectionsResult.data ?? []) as CollectionRow[])
    .filter((row) =>
      !query || row.name.toLowerCase().includes(query) || row.description.toLowerCase().includes(query)
    )
    .map((row) => ({ ...row, item_count: counts.get(row.id) ?? 0 }));

  switch (options.sort) {
    case 'name':
      summaries.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'created':
      summaries.sort((a, b) => b.created_at.localeCompare(a.created_at));
      break;
    case 'items':
      summaries.sort((a, b) => b.item_count - a.item_count || b.updated_at.localeCompare(a.updated_at));
      break;
    default:
      summaries.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }
  return summaries;
}

export async function getCollectionDetail(collectionId: string): Promise<CollectionDetail> {
  const client = requireSupabase();
  const [collectionResult, itemsResult] = await Promise.all([
    client
      .from('collections')
      .select('id,user_id,name,description,created_at,updated_at')
      .eq('id', collectionId)
      .maybeSingle(),
    client
      .from('collection_items')
      .select('collection_id,item_type,item_id,created_at')
      .eq('collection_id', collectionId)
      .order('created_at', { ascending: false }),
  ]);
  if (collectionResult.error) throw collectionResult.error;
  if (itemsResult.error) throw itemsResult.error;
  const collection = collectionResult.data as CollectionRow | null;
  if (!collection) throw new Error('Collection not found or not accessible.');

  const items = (itemsResult.data ?? []) as CollectionItemRow[];
  const catalog = await fetchCatalogEntries(items.map((item) => item.item_id));
  const entries: CollectionItemEntry[] = items.map((item) => ({
    ...item,
    entry: catalog.get(item.item_id) ?? null,
  }));
  return { ...collection, item_count: entries.length, items: entries };
}

export async function createCollection(userId: string, name: string, description: string): Promise<CollectionRow> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('collections')
    .insert({
      user_id: userId,
      name: validateName(name),
      description: validateDescription(description),
    })
    .select('id,user_id,name,description,created_at,updated_at')
    .single();
  if (error) throw new Error(phase2ErrorMessage(error));
  return data as CollectionRow;
}

export async function updateCollection(id: string, name: string, description: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('collections')
    .update({ name: validateName(name), description: validateDescription(description) })
    .eq('id', id);
  if (error) throw new Error(phase2ErrorMessage(error));
}

export async function deleteCollection(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('collections').delete().eq('id', id);
  if (error) throw new Error(phase2ErrorMessage(error));
}

export async function addCollectionItem(
  collectionId: string,
  itemType: CollectionItemType,
  itemId: string
): Promise<void> {
  const client = requireSupabase();
  if (!itemId.trim()) throw new Error('Select a valid item.');
  const { error } = await client.from('collection_items').insert({
    collection_id: collectionId,
    item_type: itemType,
    item_id: itemId.trim(),
  });
  if (error) {
    if (error.code === '23505') throw new Error('This item is already in the collection.');
    throw new Error(phase2ErrorMessage(error));
  }
}

export async function removeCollectionItem(
  collectionId: string,
  itemType: CollectionItemType,
  itemId: string
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('collection_items')
    .delete()
    .eq('collection_id', collectionId)
    .eq('item_type', itemType)
    .eq('item_id', itemId);
  if (error) throw new Error(phase2ErrorMessage(error));
}

export async function searchCatalogForCollection(
  query: string,
  itemType: CollectionItemType,
  limit = 20
): Promise<CatalogEntry[]> {
  const client = requireSupabase();
  const safeQuery = query.replace(/[%_,]/g, ' ').trim().slice(0, 60);
  let request = client
    .from('resources')
    .select('id,title,subtitle,type,category,url,badge,metric')
    .eq('status', 'published');

  if (itemType === 'BOOK') request = request.eq('type', 'BOOK');
  else request = request.neq('type', 'BOOK');
  if (safeQuery) request = request.ilike('title', `%${safeQuery}%`);
  const { data, error } = await request.order('title', { ascending: true }).limit(limit);
  if (error) throw new Error(phase2ErrorMessage(error));
  return (data ?? []) as CatalogEntry[];
}
