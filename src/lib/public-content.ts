import { unstable_cache } from 'next/cache';
import { createClient } from '@supabase/supabase-js';

function publicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

export function getCachedPublicResources() {
  return unstable_cache(
    async () => {
      const client = publicClient();
      if (!client) return [];
      const { data } = await client.from('resources').select('id,title,type,description,url,tags,stars,last_updated,is_featured').eq('status', 'published').order('is_featured', { ascending: false }).order('stars', { ascending: false, nullsFirst: false }).limit(100);
      return data ?? [];
    },
    ['public-resource-list'],
    { revalidate: 3600 }
  )();
}

export function getCachedResource(id: string) {
  return unstable_cache(
    async () => {
      const client = publicClient();
      if (!client) return null;
      const { data } = await client.from('resources').select('*').eq('id', id).eq('status', 'published').maybeSingle();
      return data;
    },
    ['public-resource', id],
    { revalidate: 3600 }
  )();
}

export function getCachedRoadmap(id: string) {
  return unstable_cache(
    async () => {
      const client = publicClient();
      if (!client) return null;
      const [{ data: roadmap }, { data: stages }] = await Promise.all([
        client.from('roadmaps').select('*').eq('id', id).maybeSingle(),
        client.from('roadmap_stages').select('*').eq('roadmap_id', id).order('step_number'),
      ]);
      return roadmap ? { ...roadmap, stages: stages ?? [] } : null;
    },
    ['public-roadmap', id],
    { revalidate: 3600 }
  )();
}
