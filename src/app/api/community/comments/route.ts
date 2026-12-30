import { NextRequest } from 'next/server';
import { enforceRateLimit, isResponse, isSafeId, readJsonBody, requireRequestUser, safeApiError } from '@/lib/server-api';
import { normalizeText } from '@/utils/security';

export async function GET(request: NextRequest) {
  const projectId = (new URL(request.url).searchParams.get('projectId') ?? '').trim();
  if (!isSafeId(projectId, 120)) return Response.json({ error: 'A valid projectId is required.' }, { status: 400 });
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`comments:get:${auth.user.id}`, 120, 60_000)) return Response.json({ error: 'Too many requests.' }, { status: 429 });
  const { data, error } = await auth.client.from('project_comments').select('id,project_id,user_id,body,created_at').eq('project_id', projectId).eq('moderation_status', 'VISIBLE').order('created_at', { ascending: true }).limit(100);
  if (error) return safeApiError(error, { status: 400, publicMessage: 'Could not load comments.', context: 'comments.get' });
  return Response.json({ comments: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`comment:${auth.user.id}`, 10, 60_000)) return Response.json({ error: 'Too many comments. Please wait.' }, { status: 429 });
  const body = await readJsonBody(request);
  if (!body) return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  const projectId = typeof body.projectId === 'string' ? body.projectId.trim() : '';
  const commentBody = normalizeText(typeof body.body === 'string' ? body.body : '', 2000);
  if (!isSafeId(projectId, 120) || commentBody.length < 1) return Response.json({ error: 'A valid projectId and comment body are required.' }, { status: 400 });
  const { data, error } = await auth.client.from('project_comments').insert({ project_id: projectId, user_id: auth.user.id, body: commentBody }).select('id,project_id,user_id,body,created_at').single();
  if (error) return safeApiError(error, { status: 400, publicMessage: 'Could not post comment.', context: 'comments.post' });
  return Response.json({ comment: data });
}
