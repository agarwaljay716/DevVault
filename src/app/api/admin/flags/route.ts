import { NextRequest } from 'next/server';
import { isResponse, requireAdmin } from '@/lib/server-api';

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  const { data, error } = await auth.client.from('flags').select('id,resource_id,reported_by,reason,details,status,created_at').eq('status', 'OPEN').order('created_at', { ascending: true });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const counts = new Map<string, number>();
  for (const flag of data ?? []) counts.set(flag.resource_id, (counts.get(flag.resource_id) ?? 0) + 1);
  return Response.json({ flags: (data ?? []).filter((flag) => (counts.get(flag.resource_id) ?? 0) > 2), counts: Object.fromEntries(counts) });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON.' }, { status: 400 }); }
  const input = (body ?? {}) as Record<string, unknown>;
  const id = typeof input.id === 'string' ? input.id : '';
  const status = typeof input.status === 'string' ? input.status.toUpperCase() : '';
  if (!id || !['OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED'].includes(status)) return Response.json({ error: 'Valid id and status are required.' }, { status: 400 });
  const { data, error } = await auth.client.from('flags').update({ status, reviewed_by: auth.user.id, reviewed_at: new Date().toISOString() }).eq('id', id).select().single();
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ flag: data });
}
