import { NextRequest } from 'next/server';
import { enforceRateLimit, isResponse, isSafeId, isUuid, readJsonBody, requireRequestUser, safeApiError } from '@/lib/server-api';
import { normalizeText } from '@/utils/security';

export async function POST(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`report:${auth.user.id}`, 5, 300_000)) return Response.json({ error: 'Too many reports. Please wait.' }, { status: 429 });
  const body = await readJsonBody(request);
  if (!body) return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  const projectId = typeof body.projectId === 'string' && isSafeId(body.projectId.trim(), 120) ? body.projectId.trim() : null;
  const commentId = typeof body.commentId === 'string' && isUuid(body.commentId.trim()) ? body.commentId.trim() : null;
  const reason = normalizeText(typeof body.reason === 'string' ? body.reason : '', 120);
  const details = normalizeText(typeof body.details === 'string' ? body.details : '', 2000);
  if ((!projectId && !commentId) || reason.length < 3) return Response.json({ error: 'A valid target and reason are required.' }, { status: 400 });
  const { error } = await auth.client.from('project_reports').insert({ reporter_id: auth.user.id, project_id: projectId, comment_id: commentId, reason, details });
  if (error) return safeApiError(error, { status: 400, publicMessage: 'Could not submit report.', context: 'community.reports.post' });
  return Response.json({ ok: true });
}
