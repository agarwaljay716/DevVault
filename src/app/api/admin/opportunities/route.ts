import { NextRequest } from 'next/server';
import { enforceRateLimit, isResponse, isUuid, readJsonBody, requireAdmin, safeApiError } from '@/lib/server-api';
import { normalizeText, safeExternalUrl } from '@/utils/security';

const CATEGORIES = new Set(['INTERNSHIP', 'JOB', 'FELLOWSHIP', 'HACKATHON', 'SCHOLARSHIP', 'OPEN_SOURCE']);

function normalizeCategory(value: unknown): string {
  const normalized = normalizeText(String(value ?? 'INTERNSHIP'), 40).toUpperCase();
  return CATEGORIES.has(normalized) ? normalized : 'INTERNSHIP';
}

function normalizeDeadline(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}(T.*)?$/.test(trimmed)) return null;
  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : trimmed.slice(0, 10);
}

function buildPayload(body: Record<string, unknown>, userId: string) {
  const title = normalizeText(String(body.title ?? ''), 180);
  const organization = normalizeText(String(body.organization ?? ''), 120);
  const description = normalizeText(String(body.description ?? ''), 4000);
  const location = normalizeText(String(body.location ?? ''), 120);
  const eligibility = normalizeText(String(body.eligibility ?? ''), 2000);
  const rawUrl = typeof body.application_url === 'string' ? body.application_url : '';
  const application_url = rawUrl ? safeExternalUrl(rawUrl) : null;
  if (rawUrl && !application_url) return { error: 'Application URL must be a valid https URL.' as const };
  if (title.length < 5) return { error: 'Title is required.' as const };
  return {
    value: {
      title,
      organization,
      description,
      category: normalizeCategory(body.category),
      location,
      is_remote: Boolean(body.is_remote),
      eligibility,
      application_url,
      deadline: normalizeDeadline(body.deadline),
      is_verified: Boolean(body.is_verified),
      is_published: Boolean(body.is_published),
      created_by: userId,
    },
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`admin-opportunities:get:${auth.user.id}`, 120, 60_000)) return Response.json({ error: 'Too many requests.' }, { status: 429 });
  const { data, error } = await auth.client.from('opportunity_listings').select('*').order('created_at', { ascending: false }).limit(200);
  if (error) return safeApiError(error, { status: 500, publicMessage: 'Could not load opportunities.', context: 'admin.opportunities.get' });
  return Response.json({ opportunities: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`admin-opportunities:post:${auth.user.id}`, 30, 60_000)) return Response.json({ error: 'Too many requests.' }, { status: 429 });
  const body = await readJsonBody(request);
  if (!body) return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  const payload = buildPayload(body, auth.user.id);
  if ('error' in payload) return Response.json({ error: payload.error }, { status: 400 });
  const { data, error } = await auth.client.from('opportunity_listings').insert(payload.value).select('*').single();
  if (error) return safeApiError(error, { status: 400, publicMessage: 'Could not create opportunity.', context: 'admin.opportunities.post' });
  return Response.json({ opportunity: data });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`admin-opportunities:patch:${auth.user.id}`, 60, 60_000)) return Response.json({ error: 'Too many requests.' }, { status: 429 });
  const body = await readJsonBody(request);
  if (!body) return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  const id = typeof body.id === 'string' ? body.id.trim() : '';
  if (!isUuid(id)) return Response.json({ error: 'Valid id is required.' }, { status: 400 });
  const patch: Record<string, unknown> = {};
  if ('title' in body) patch.title = normalizeText(String(body.title ?? ''), 180);
  if ('organization' in body) patch.organization = normalizeText(String(body.organization ?? ''), 120);
  if ('description' in body) patch.description = normalizeText(String(body.description ?? ''), 4000);
  if ('category' in body) patch.category = normalizeCategory(body.category);
  if ('location' in body) patch.location = normalizeText(String(body.location ?? ''), 120);
  if ('eligibility' in body) patch.eligibility = normalizeText(String(body.eligibility ?? ''), 2000);
  if ('application_url' in body) {
    const rawUrl = typeof body.application_url === 'string' ? body.application_url : '';
    const safe = rawUrl ? safeExternalUrl(rawUrl) : null;
    if (rawUrl && !safe) return Response.json({ error: 'Application URL must be a valid https URL.' }, { status: 400 });
    patch.application_url = safe;
  }
  if ('deadline' in body) patch.deadline = normalizeDeadline(body.deadline);
  for (const key of ['is_remote', 'is_verified', 'is_published'] as const) if (key in body) patch[key] = Boolean(body[key]);
  if (typeof patch.title === 'string' && patch.title.length > 0 && patch.title.length < 5) return Response.json({ error: 'Title is too short.' }, { status: 400 });
  if (Object.keys(patch).length === 0) return Response.json({ error: 'No valid fields to update.' }, { status: 400 });
  const { error } = await auth.client.from('opportunity_listings').update(patch).eq('id', id);
  if (error) return safeApiError(error, { status: 400, publicMessage: 'Could not update opportunity.', context: 'admin.opportunities.patch' });
  return Response.json({ ok: true });
}
