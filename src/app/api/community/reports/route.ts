import { NextRequest } from 'next/server';
import { enforceRateLimit, isResponse, requireRequestUser } from '@/lib/server-api';
import { normalizeText } from '@/utils/security';

export async function POST(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`report:${auth.user.id}`, 5, 300_000)) return Response.json({ error: 'Too many reports. Please wait.' }, { status: 429 });
  const body = await request.json().catch(() => ({} as any));
  const projectId = typeof body.projectId === 'string' ? body.projectId : null;
  const commentId = typeof body.commentId === 'string' ? body.commentId : null;
  const reason = normalizeText(String(body.reason ?? ''), 120);
  const details = normalizeText(String(body.details ?? ''), 2000);
  if ((!projectId && !commentId) || reason.length < 3) return Response.json({ error: 'Target and reason required.' }, { status: 400 });
  const { error } = await auth.client.from('project_reports').insert({ reporter_id: auth.user.id, project_id: projectId, comment_id: commentId, reason, details });
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ ok: true });
}
