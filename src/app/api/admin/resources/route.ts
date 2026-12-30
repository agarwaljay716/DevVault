import { NextRequest } from 'next/server';
import { enforceRateLimit, getClientIp, isResponse, isSafeId, readJsonBody, requireAdmin, safeApiError } from '@/lib/server-api';
import { safeExternalUrl } from '@/utils/security';

const ALLOWED_TYPES = new Set(['REPO', 'BOOK', 'ROADMAP', 'TOOL', 'DOC']);
const ALLOWED_DIFFICULTIES = new Set(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);
const ALLOWED_FORMATS = new Set(['PDF', 'WEB', 'INTERACTIVE', 'VIDEO']);
const ALLOWED_STATUS = new Set(['draft', 'published', 'archived']);

function resourceInput(body: Record<string, unknown>) {
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 180) : '';
  const url = typeof body.url === 'string' ? safeExternalUrl(body.url) : '';
  const type = typeof body.type === 'string' ? body.type.toUpperCase() : 'DOC';
  const difficulty = typeof body.difficulty === 'string' ? body.difficulty.toUpperCase() : null;
  const format = typeof body.format === 'string' ? body.format.toUpperCase() : 'WEB';
  const status = typeof body.status === 'string' ? body.status.toLowerCase() : 'published';
  if (!title || !url || !ALLOWED_TYPES.has(type) || (difficulty && !ALLOWED_DIFFICULTIES.has(difficulty)) || !ALLOWED_FORMATS.has(format) || !ALLOWED_STATUS.has(status)) return null;
  return {
    title, url, type, difficulty: difficulty || null, format,
    subtitle: typeof body.subtitle === 'string' ? body.subtitle.trim().slice(0, 240) : '',
    description: typeof body.description === 'string' ? body.description.trim().slice(0, 2000) : '',
    category: typeof body.category === 'string' ? body.category.trim().slice(0, 80) : 'course-docs',
    language: typeof body.language === 'string' ? body.language.trim().slice(0, 60) : 'Multi-Language',
    level: typeof body.level === 'string' ? body.level.trim().slice(0, 40) : 'All Levels',
    format_label: typeof body.formatLabel === 'string' ? body.formatLabel.trim().slice(0, 40) : format,
    badge: typeof body.badge === 'string' ? body.badge.trim().slice(0, 60) : 'RESOURCE',
    metric: typeof body.metric === 'string' ? body.metric.trim().slice(0, 80) : 'Curated resource',
    tags: Array.isArray(body.tags) ? body.tags.filter((tag): tag is string => typeof tag === 'string').map((t) => t.trim().slice(0, 60)).filter(Boolean).slice(0, 30) : [],
    highlights: Array.isArray(body.highlights) ? body.highlights.filter((item): item is string => typeof item === 'string').map((t) => t.trim().slice(0, 200)).filter(Boolean).slice(0, 10) : [],
    author: typeof body.author === 'string' ? body.author.trim().slice(0, 180) || null : null,
    stars: typeof body.stars === 'number' && Number.isFinite(body.stars) && body.stars >= 0 ? Math.floor(body.stars) : null,
    last_updated: typeof body.lastUpdated === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.lastUpdated) ? body.lastUpdated : null,
    is_featured: body.isFeatured === true,
    status,
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`admin-resources:get:${auth.user.id}:${getClientIp(request)}`, 120, 60_000)) {
    return Response.json({ error: 'Too many requests.' }, { status: 429 });
  }
  let query = auth.client.from('resources').select('*').order('updated_at', { ascending: false });
  const status = request.nextUrl.searchParams.get('status');
  if (status && ALLOWED_STATUS.has(status)) query = query.eq('status', status);
  const { data, error } = await query;
  if (error) return safeApiError(error, { status: 500, publicMessage: 'Could not load resources.', context: 'admin.resources.get' });
  return Response.json({ resources: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`admin-resources:post:${auth.user.id}`, 30, 60_000)) {
    return Response.json({ error: 'Too many requests.' }, { status: 429 });
  }
  const bodyRecord = await readJsonBody(request);
  if (!bodyRecord) return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  const input = resourceInput(bodyRecord);
  if (!input) return Response.json({ error: 'Invalid resource fields.' }, { status: 400 });
  const rawId = typeof bodyRecord.id === 'string' ? bodyRecord.id.trim() : '';
  const id = rawId && isSafeId(rawId, 120) ? rawId : `res-admin-${crypto.randomUUID()}`;
  const { data, error } = await auth.client.from('resources').insert({ ...input, id, slug: id.replace(/^res-/, '').toLowerCase().slice(0, 120), created_by: auth.user.id }).select().single();
  if (error) return safeApiError(error, { status: 400, publicMessage: 'Could not create resource.', context: 'admin.resources.post' });
  return Response.json({ resource: data }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`admin-resources:patch:${auth.user.id}`, 60, 60_000)) {
    return Response.json({ error: 'Too many requests.' }, { status: 429 });
  }
  const input = await readJsonBody(request);
  if (!input) return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  const id = typeof input.id === 'string' ? input.id.trim() : '';
  const fields = resourceInput(input);
  if (!id || !isSafeId(id, 120) || !fields) return Response.json({ error: 'Valid id and resource fields are required.' }, { status: 400 });
  const { data, error } = await auth.client.from('resources').update(fields).eq('id', id).select().single();
  if (error) return safeApiError(error, { status: 400, publicMessage: 'Could not update resource.', context: 'admin.resources.patch' });
  return Response.json({ resource: data });
}
