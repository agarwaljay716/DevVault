import { NextRequest } from 'next/server';
import { isResponse, requireRequestUser } from '@/lib/server-api';

export async function GET(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;

  const { client, user } = auth;
  const [{ data: savedTags }, { data: viewedRoadmaps }] = await Promise.all([
    client.from('saved_tags').select('tag').eq('user_id', user.id),
    client.from('roadmap_views').select('roadmap_id').eq('viewer_id', user.id).order('viewed_at', { ascending: false }).limit(10),
  ]);
  const tags = [...new Set((savedTags ?? []).map((row) => row.tag as string))];
  const roadmapIds = [...new Set((viewedRoadmaps ?? []).map((row) => row.roadmap_id as string))];

  let resourceIds: string[] = [];
  if (roadmapIds.length) {
    const { data: stages } = await client.from('roadmap_stages').select('id').in('roadmap_id', roadmapIds);
    const stageIds = (stages ?? []).map((row) => row.id as string);
    const { data: linked } = stageIds.length
      ? await client.from('roadmap_stage_resources').select('resource_id').in('stage_id', stageIds)
      : { data: [] };
    resourceIds = (linked ?? []).map((row) => row.resource_id as string).filter(Boolean);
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
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ resources: data ?? [], fallback: tags.length === 0 && roadmapIds.length === 0 });
}
