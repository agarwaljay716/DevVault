import { NextRequest } from 'next/server';
import { enforceRateLimit, isResponse, requireRequestUser, safeApiError } from '@/lib/server-api';

function safeFilterValue(value: string): string | null {
  // Allow only conservative tag/id characters to prevent PostgREST filter injection.
  const normalized = value.trim().slice(0, 80);
  if (!normalized) return null;
  if (!/^[a-zA-Z0-9 _:/+.#-]+$/.test(normalized)) return null;
  return normalized;
}

function safeId(value: string): string | null {
  const normalized = value.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(normalized)) return null;
  return normalized;
}

export async function GET(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`feed:${auth.user.id}`, 60, 60_000)) return Response.json({ error: 'Too many requests.' }, { status: 429 });

  const { client, user } = auth;
  const [{ data: savedTags }, { data: viewedRoadmaps }] = await Promise.all([
    client.from('saved_tags').select('tag').eq('user_id', user.id),
    client.from('roadmap_views').select('roadmap_id').eq('viewer_id', user.id).order('viewed_at', { ascending: false }).limit(10),
  ]);
  const tags = [...new Set((savedTags ?? []).map((row) => String(row.tag ?? '')))].map(safeFilterValue).filter((v): v is string => Boolean(v)).slice(0, 20);
  const roadmapIds = [...new Set((viewedRoadmaps ?? []).map((row) => String(row.roadmap_id ?? '')))].map(safeId).filter((v): v is string => Boolean(v));

  let resourceIds: string[] = [];
  if (roadmapIds.length) {
    const { data: stages } = await client.from('roadmap_stages').select('id').in('roadmap_id', roadmapIds);
    const stageIds = (stages ?? []).map((row) => safeId(String(row.id ?? ''))).filter((v): v is string => Boolean(v));
    const { data: linked } = stageIds.length
      ? await client.from('roadmap_stage_resources').select('resource_id').in('stage_id', stageIds)
      : { data: [] };
    resourceIds = [...new Set((linked ?? []).map((row) => safeId(String(row.resource_id ?? ''))).filter((v): v is string => Boolean(v)))].slice(0, 50);
  }
  let query = client.from('resources').select('*').eq('status', 'published').limit(24);
  if (tags.length || resourceIds.length) {
    const clauses = [
      ...(tags.length ? [`tags.ov.{${tags.join(',')}}`] : []),
      ...(resourceIds.length ? [`id.in.(${resourceIds.join(',')})`] : []),
    ];
    query = query.or(clauses.join(','));
  } else {
    query = query.eq('is_featured', true);
  }
  const { data, error } = await query.order('is_featured', { ascending: false }).order('updated_at', { ascending: false });
  if (error) return safeApiError(error, { status: 500, publicMessage: 'Could not load feed.', context: 'feed.get' });
  return Response.json({ resources: data ?? [], fallback: tags.length === 0 && roadmapIds.length === 0 });
}
