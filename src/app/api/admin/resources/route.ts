import { NextRequest } from 'next/server';
import { isResponse, requireAdmin } from '@/lib/server-api';

const ALLOWED_TYPES = new Set(['REPO', 'BOOK', 'ROADMAP', 'TOOL', 'DOC']);
const ALLOWED_DIFFICULTIES = new Set(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);
const ALLOWED_FORMATS = new Set(['PDF', 'WEB', 'INTERACTIVE', 'VIDEO']);

function resourceInput(body: Record<string, unknown>) {
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 180) : '';
  const url = typeof body.url === 'string' ? body.url.trim() : null;
  const type = typeof body.type === 'string' ? body.type.toUpperCase() : 'DOC';
  const difficulty = typeof body.difficulty === 'string' ? body.difficulty.toUpperCase() : null;
  const format = typeof body.format === 'string' ? body.format.toUpperCase() : 'WEB';
  if (!title || !url?.match(/^https?:\/\//i) || !ALLOWED_TYPES.has(type) || (difficulty && !ALLOWED_DIFFICULTIES.has(difficulty)) || !ALLOWED_FORMATS.has(format)) return null;
  return {
    title, url, type, difficulty: difficulty || null, format,
    subtitle: typeof body.subtitle === 'string' ? body.subtitle.slice(0, 240) : '',
    description: typeof body.description === 'string' ? body.description.slice(0, 2000) : '',
    category: typeof body.category === 'string' ? body.category : 'course-docs',
    language: typeof body.language === 'string' ? body.language : 'Multi-Language',
    level: typeof body.level === 'string' ? body.level : 'All Levels',
    format_label: typeof body.formatLabel === 'string' ? body.formatLabel : format,
    badge: typeof body.badge === 'string' ? body.badge.slice(0, 60) : 'RESOURCE',
    metric: typeof body.metric === 'string' ? body.metric.slice(0, 80) : 'Curated resource',
    tags: Array.isArray(body.tags) ? body.tags.filter((tag): tag is string => typeof tag === 'string').slice(0, 30) : [],
    highlights: Array.isArray(body.highlights) ? body.highlights.filter((item): item is string => typeof item === 'string').slice(0, 10) : [],
    author: typeof body.author === 'string' ? body.author.slice(0, 180) : null,
    stars: typeof body.stars === 'number' && Number.isFinite(body.stars) && body.stars >= 0 ? Math.floor(body.stars) : null,
    last_updated: typeof body.lastUpdated === 'string' ? body.lastUpdated : null,
    is_featured: body.isFeatured === true,
    status: body.status === 'archived' ? 'archived' : body.status === 'draft' ? 'draft' : 'published',
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  let query = auth.client.from('resources').select('*').order('updated_at', { ascending: false });
  const status = request.nextUrl.searchParams.get('status');
  if (status) query = query.eq('status', status);
  const { data, error } = await query;
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ resources: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON.' }, { status: 400 }); }
  const bodyRecord = (body ?? {}) as Record<string, unknown>;
  const input = resourceInput(bodyRecord);
  if (!input) return Response.json({ error: 'Invalid resource fields.' }, { status: 400 });
  const id: string = typeof bodyRecord.id === 'string' ? bodyRecord.id : `res-admin-${crypto.randomUUID()}`;
  const { data, error } = await auth.client.from('resources').insert({ ...input, id, slug: id.replace(/^res-/, '').toLowerCase(), created_by: auth.user.id }).select().single();
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ resource: data }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON.' }, { status: 400 }); }
  const input = (body ?? {}) as Record<string, unknown>;
  const id = typeof input.id === 'string' ? input.id : '';
  const fields = resourceInput(input);
  if (!id || !fields) return Response.json({ error: 'Valid id and resource fields are required.' }, { status: 400 });
  const { data, error } = await auth.client.from('resources').update(fields).eq('id', id).select().single();
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ resource: data });
}
