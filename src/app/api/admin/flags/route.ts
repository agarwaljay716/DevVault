import { NextRequest } from 'next/server';
import { enforceRateLimit, isResponse, isUuid, readJsonBody, requireAdmin, safeApiError } from '@/lib/server-api';

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`admin-flags:get:${auth.user.id}`, 120, 60_000)) return Response.json({ error: 'Too many requests.' }, { status: 429 });
  const { data, error } = await auth.client.from('flags').select('id,resource_id,reported_by,reason,details,status,created_at').eq('status', 'OPEN').order('created_at', { ascending: true });
  if (error) return safeApiError(error, { status: 500, publicMessage: 'Could not load flags.', context: 'admin.flags.get' });
  const counts = new Map<string, number>();
  for (const flag of data ?? []) counts.set(flag.resource_id, (counts.get(flag.resource_id) ?? 0) + 1);
  return Response.json({ flags: (data ?? []).filter((flag) => (counts.get(flag.resource_id) ?? 0) > 2), counts: Object.fromEntries(counts) });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`admin-flags:patch:${auth.user.id}`, 60, 60_000)) return Response.json({ error: 'Too many requests.' }, { status: 429 });
  const input = await readJsonBody(request);
  if (!input) return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  const id = typeof input.id === 'string' ? input.id.trim() : '';
  const status = typeof input.status === 'string' ? input.status.toUpperCase() : '';
  if (!isUuid(id) || !['OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED'].includes(status)) return Response.json({ error: 'Valid id and status are required.' }, { status: 400 });
  const { data, error } = await auth.client.from('flags').update({ status, reviewed_by: auth.user.id, reviewed_at: new Date().toISOString() }).eq('id', id).select().single();
  if (error) return safeApiError(error, { status: 400, publicMessage: 'Could not update flag.', context: 'admin.flags.patch' });
  return Response.json({ flag: data });
}
