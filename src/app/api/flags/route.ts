import { NextRequest } from 'next/server';
import { enforceRateLimit, isResponse, requireRequestUser } from '@/lib/server-api';

const REASONS = new Set(['BROKEN_LINK', 'SPAM', 'INAPPROPRIATE', 'OUTDATED', 'OTHER']);

export async function POST(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`flag:${auth.user.id}`, 5, 60 * 60 * 1000)) {
    return Response.json({ error: 'Too many flags. Please try again later.' }, { status: 429 });
  }
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON.' }, { status: 400 }); }
  const input = body as { resourceId?: unknown; reason?: unknown; details?: unknown };
  const resourceId = typeof input.resourceId === 'string' ? input.resourceId.trim() : '';
  const reason = typeof input.reason === 'string' ? input.reason.trim().toUpperCase() : '';
  const details = typeof input.details === 'string' ? input.details.trim().slice(0, 1000) : '';
  if (!resourceId || !REASONS.has(reason)) return Response.json({ error: 'A valid resourceId and reason are required.' }, { status: 400 });
  const { data, error } = await auth.client.from('flags').insert({ resource_id: resourceId, reported_by: auth.user.id, reason, details }).select('id,resource_id,reason,status,created_at').single();
  if (error) return Response.json({ error: error.code === '23505' ? 'You already flagged this resource.' : error.message }, { status: error.code === '23505' ? 409 : 400 });
  return Response.json({ flag: data }, { status: 201 });
}
