import { NextRequest } from 'next/server';
import { enforceRateLimit, isResponse, isSafeId, readJsonBody, requireRequestUser, safeApiError } from '@/lib/server-api';
import { normalizeText } from '@/utils/security';

const REASONS = new Set(['BROKEN_LINK', 'SPAM', 'INAPPROPRIATE', 'OUTDATED', 'OTHER']);

export async function POST(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`flag:${auth.user.id}`, 5, 60 * 60 * 1000)) {
    return Response.json({ error: 'Too many flags. Please try again later.' }, { status: 429 });
  }
  const input = await readJsonBody(request);
  if (!input) return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  const resourceId = typeof input.resourceId === 'string' ? input.resourceId.trim() : '';
  const reason = typeof input.reason === 'string' ? input.reason.trim().toUpperCase() : '';
  const details = normalizeText(typeof input.details === 'string' ? input.details : '', 1000);
  if (!isSafeId(resourceId, 120) || !REASONS.has(reason)) return Response.json({ error: 'A valid resourceId and reason are required.' }, { status: 400 });
  const { data, error } = await auth.client.from('flags').insert({ resource_id: resourceId, reported_by: auth.user.id, reason, details }).select('id,resource_id,reason,status,created_at').single();
  if (error) {
    if ((error as { code?: string }).code === '23505') return Response.json({ error: 'You already flagged this resource.' }, { status: 409 });
    return safeApiError(error, { status: 400, publicMessage: 'Could not submit flag.', context: 'flags.post' });
  }
  return Response.json({ flag: data }, { status: 201 });
}
