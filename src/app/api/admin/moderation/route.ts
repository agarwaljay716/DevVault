import { NextRequest } from 'next/server';
import { isResponse, requireAdmin } from '@/lib/server-api';

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  const { data, error } = await auth.client.from('project_reports').select('id,reporter_id,project_id,comment_id,reason,details,status,created_at').order('created_at', { ascending: false }).limit(100);
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ reports: data ?? [] });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  const body = await request.json().catch(() => ({} as any));
  const id = typeof body.id === 'string' ? body.id : '';
  const status = typeof body.status === 'string' ? body.status : '';
  if (!id || !['OPEN','REVIEWING','RESOLVED','DISMISSED'].includes(status)) return Response.json({ error: 'Invalid payload' }, { status: 400 });
  const { error } = await auth.client.from('project_reports').update({ status, reviewed_at: new Date().toISOString(), reviewed_by: auth.user.id }).eq('id', id);
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ ok: true });
}
