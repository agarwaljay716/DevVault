import { NextRequest } from 'next/server';
import { enforceRateLimit, isResponse, isUuid, readJsonBody, requireAdmin, safeApiError } from '@/lib/server-api';

const STATUSES = new Set(['OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED']);

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`admin-moderation:get:${auth.user.id}`, 120, 60_000)) return Response.json({ error: 'Too many requests.' }, { status: 429 });
  const { data, error } = await auth.client.from('project_reports').select('id,reporter_id,project_id,comment_id,reason,details,status,created_at').order('created_at', { ascending: false }).limit(100);
  if (error) return safeApiError(error, { status: 500, publicMessage: 'Could not load reports.', context: 'admin.moderation.get' });
  return Response.json({ reports: data ?? [] });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`admin-moderation:patch:${auth.user.id}`, 60, 60_000)) return Response.json({ error: 'Too many requests.' }, { status: 429 });
  const body = await readJsonBody(request);
  if (!body) return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  const id = typeof body.id === 'string' ? body.id.trim() : '';
  const status = typeof body.status === 'string' ? body.status.toUpperCase() : '';
  if (!isUuid(id) || !STATUSES.has(status)) return Response.json({ error: 'Invalid payload.' }, { status: 400 });
  const { error } = await auth.client.from('project_reports').update({ status, reviewed_at: new Date().toISOString(), reviewed_by: auth.user.id }).eq('id', id);
  if (error) return safeApiError(error, { status: 400, publicMessage: 'Could not update report.', context: 'admin.moderation.patch' });
  return Response.json({ ok: true });
}
