import { NextRequest } from 'next/server';
import { isResponse, requireRequestUser } from '@/lib/server-api';

export async function POST(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  const body = await request.json().catch(() => ({} as { projectId?: string; action?: string }));
  const projectId = typeof body.projectId === 'string' ? body.projectId : '';
  const action = body.action === 'unlike' ? 'unlike' : 'like';
  if (!projectId) return Response.json({ error: 'projectId required' }, { status: 400 });

  if (action === 'like') {
    const { error } = await auth.client.from('project_likes').upsert({ project_id: projectId, user_id: auth.user.id }, { onConflict: 'project_id,user_id' });
    if (error) return Response.json({ error: error.message }, { status: 400 });
  } else {
    const { error } = await auth.client.from('project_likes').delete().eq('project_id', projectId).eq('user_id', auth.user.id);
    if (error) return Response.json({ error: error.message }, { status: 400 });
  }
  const { count } = await auth.client.from('project_likes').select('project_id', { count: 'exact', head: true }).eq('project_id', projectId);
  return Response.json({ ok: true, count: count ?? 0, liked: action === 'like' });
}
