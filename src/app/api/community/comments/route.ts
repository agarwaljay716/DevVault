import { NextRequest } from 'next/server';
import { enforceRateLimit, isResponse, requireRequestUser } from '@/lib/server-api';
import { normalizeText } from '@/utils/security';

export async function GET(request: NextRequest) {
  const projectId = new URL(request.url).searchParams.get('projectId') ?? '';
  if (!projectId) return Response.json({ error: 'projectId required' }, { status: 400 });
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  const { data, error } = await auth.client.from('project_comments').select('id,project_id,user_id,body,created_at').eq('project_id', projectId).eq('moderation_status', 'VISIBLE').order('created_at', { ascending: true }).limit(100);
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ comments: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`comment:${auth.user.id}`, 10, 60_000)) return Response.json({ error: 'Too many comments. Please wait.' }, { status: 429 });
  const body = await request.json().catch(() => ({} as any));
  const projectId = typeof body.projectId === 'string' ? body.projectId : '';
  const commentBody = normalizeText(String(body.body ?? ''), 2000);
  if (!projectId || commentBody.length < 1) return Response.json({ error: 'projectId and body required' }, { status: 400 });
  const { data, error } = await auth.client.from('project_comments').insert({ project_id: projectId, user_id: auth.user.id, body: commentBody }).select('id,project_id,user_id,body,created_at').single();
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ comment: data });
}
