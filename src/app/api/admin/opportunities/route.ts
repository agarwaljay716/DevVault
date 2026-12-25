import { NextRequest } from 'next/server';
import { isResponse, requireAdmin } from '@/lib/server-api';
import { normalizeText } from '@/utils/security';

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  const { data, error } = await auth.client.from('opportunity_listings').select('*').order('created_at', { ascending: false }).limit(200);
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ opportunities: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  const body = await request.json().catch(() => ({} as any));
  const payload = {
    title: normalizeText(String(body.title ?? ''), 180),
    organization: normalizeText(String(body.organization ?? ''), 120),
    description: normalizeText(String(body.description ?? ''), 4000),
    category: normalizeText(String(body.category ?? 'INTERNSHIP'), 40),
    location: normalizeText(String(body.location ?? ''), 120),
    is_remote: Boolean(body.is_remote),
    eligibility: normalizeText(String(body.eligibility ?? ''), 2000),
    application_url: body.application_url ? normalizeText(String(body.application_url), 500) : null,
    deadline: body.deadline || null,
    is_verified: Boolean(body.is_verified),
    is_published: Boolean(body.is_published),
    created_by: auth.user.id,
  };
  if (payload.title.length < 5) return Response.json({ error: 'Title is required.' }, { status: 400 });
  const { data, error } = await auth.client.from('opportunity_listings').insert(payload).select('*').single();
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ opportunity: data });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  const body = await request.json().catch(() => ({} as any));
  const id = typeof body.id === 'string' ? body.id : '';
  if (!id) return Response.json({ error: 'id required' }, { status: 400 });
  const patch: any = {};
  for (const k of ['title','organization','description','category','location','eligibility','application_url','deadline']) if (k in body) patch[k] = body[k] ? normalizeText(String(body[k]), 4000) : null;
  for (const k of ['is_remote','is_verified','is_published']) if (k in body) patch[k] = Boolean(body[k]);
  const { error } = await auth.client.from('opportunity_listings').update(patch).eq('id', id);
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ ok: true });
}
