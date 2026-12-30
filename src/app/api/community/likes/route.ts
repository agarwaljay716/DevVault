import { NextRequest } from 'next/server';
import { enforceRateLimit, isResponse, isSafeId, readJsonBody, requireRequestUser, safeApiError } from '@/lib/server-api';

export async function POST(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`likes:${auth.user.id}`, 60, 60_000)) return Response.json({ error: 'Too many requests.' }, { status: 429 });
  const body = await readJsonBody(request);
  if (!body) return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  const projectId = typeof body.projectId === 'string' ? body.projectId.trim() : '';
  const action = body.action === 'unlike' ? 'unlike' : 'like';
  if (!isSafeId(projectId, 120)) return Response.json({ error: 'A valid projectId is required.' }, { status: 400 });

  if (action === 'like') {
    const { error } = await auth.client.from('project_likes').upsert({ project_id: projectId, user_id: auth.user.id }, { onConflict: 'project_id,user_id' });
    if (error) return safeApiError(error, { status: 400, publicMessage: 'Could not update like.', context: 'likes.post' });
  } else {
    const { error } = await auth.client.from('project_likes').delete().eq('project_id', projectId).eq('user_id', auth.user.id);
    if (error) return safeApiError(error, { status: 400, publicMessage: 'Could not update like.', context: 'likes.post' });
  }
  const { count } = await auth.client.from('project_likes').select('project_id', { count: 'exact', head: true }).eq('project_id', projectId);
  return Response.json({ ok: true, count: count ?? 0, liked: action === 'like' });
}
