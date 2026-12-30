import { NextRequest } from 'next/server';
import { enforceRateLimit, getClientIp, isResponse, readJsonBody, requireAdmin, safeApiError } from '@/lib/server-api';

const DIFFICULTIES = new Set(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);
const ID_PATTERN = /^proj-[a-z0-9]+(-[a-z0-9]+)*$/;
const SLUG_PATTERN = /^[a-z0-9]+([a-z0-9-]*[a-z0-9])?$/;
const TECH_SLUG_PATTERN = /^[a-z0-9+#.]+([a-z0-9+#.-]*[a-z0-9+#.])?$/;
const GITHUB_PATTERN = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/;

type Entity = 'project' | 'category' | 'technology';

function limitedString(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function stringArray(value: unknown, maxItems: number, maxLength = 240): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .slice(0, maxItems)
    .map((item) => item.trim().slice(0, maxLength))
    .filter(Boolean);
}

function stepsArray(value: unknown): { title: string; description?: string; topics?: string[] }[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 20).map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    const step: { title: string; description?: string; topics?: string[] } = {
      title: limitedString(row.title, 180),
    };
    const description = limitedString(row.description, 800);
    if (description) step.description = description;
    const topics = stringArray(row.topics, 12, 120);
    if (topics.length) step.topics = topics;
    return step;
  }).filter((step) => step.title.length > 0);
}

function milestonesArray(value: unknown): { title: string; outcome?: string }[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 20).map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    const milestone: { title: string; outcome?: string } = { title: limitedString(row.title, 180) };
    const outcome = limitedString(row.outcome, 500);
    if (outcome) milestone.outcome = outcome;
    return milestone;
  }).filter((milestone) => milestone.title.length > 0);
}

function projectFields(body: Record<string, unknown>, partial: boolean) {
  const fields: Record<string, unknown> = {};
  if (!partial || body.title !== undefined) fields.title = limitedString(body.title, 180);
  if (!partial || body.slug !== undefined) fields.slug = limitedString(body.slug, 80).toLowerCase();
  if (!partial || body.short_description !== undefined) fields.short_description = limitedString(body.short_description, 400);
  if (!partial || body.problem_statement !== undefined) fields.problem_statement = limitedString(body.problem_statement, 4000);
  if (!partial || body.difficulty !== undefined) {
    fields.difficulty = typeof body.difficulty === 'string' ? body.difficulty.toUpperCase() : '';
  }
  if (!partial || body.category_slug !== undefined) fields.category_slug = limitedString(body.category_slug, 80).toLowerCase();
  if (!partial || body.required_skills !== undefined) fields.required_skills = stringArray(body.required_skills, 30);
  if (!partial || body.technology_slugs !== undefined) fields.technology_slugs = stringArray(body.technology_slugs, 30, 40);
  if (!partial || body.prerequisites !== undefined) fields.prerequisites = stringArray(body.prerequisites, 20, 300);
  if (!partial || body.core_features !== undefined) fields.core_features = stringArray(body.core_features, 30, 300);
  if (!partial || body.advanced_features !== undefined) fields.advanced_features = stringArray(body.advanced_features, 30, 300);
  if (!partial || body.implementation_steps !== undefined) fields.implementation_steps = stepsArray(body.implementation_steps);
  if (!partial || body.milestones !== undefined) fields.milestones = milestonesArray(body.milestones);
  if (!partial || body.learning_outcomes !== undefined) fields.learning_outcomes = stringArray(body.learning_outcomes, 20, 300);
  if (!partial || body.related_resource_ids !== undefined) fields.related_resource_ids = stringArray(body.related_resource_ids, 30, 120);
  if (!partial || body.related_book_ids !== undefined) fields.related_book_ids = stringArray(body.related_book_ids, 30, 120);
  if (!partial || body.github_url !== undefined) {
    const url = limitedString(body.github_url, 200);
    fields.github_url = url ? (GITHUB_PATTERN.test(url) ? url : null) : null;
    if (url && !GITHUB_PATTERN.test(url)) return null;
  }
  if (!partial || body.is_published !== undefined) fields.is_published = body.is_published === true;

  if (fields.title !== undefined && (fields.title as string).length < 3) return null;
  if (fields.slug !== undefined && !SLUG_PATTERN.test(fields.slug as string)) return null;
  if (fields.short_description !== undefined && (fields.short_description as string).length < 10) return null;
  if (fields.difficulty !== undefined && !DIFFICULTIES.has(fields.difficulty as string)) return null;
  if (fields.category_slug !== undefined && !SLUG_PATTERN.test(fields.category_slug as string)) return null;
  if (fields.technology_slugs !== undefined && (fields.technology_slugs as string[]).some((slug) => !TECH_SLUG_PATTERN.test(slug))) return null;
  return fields;
}

function categoryFields(body: Record<string, unknown>) {
  const slug = limitedString(body.slug, 80).toLowerCase();
  const name = limitedString(body.name, 80);
  const description = limitedString(body.description, 500);
  const sort_order = Number.isFinite(body.sort_order) ? Math.trunc(Number(body.sort_order)) : 0;
  if (!SLUG_PATTERN.test(slug) || name.length < 2) return null;
  return { slug, name, description, sort_order, is_active: body.is_active !== false };
}

function technologyFields(body: Record<string, unknown>) {
  const slug = limitedString(body.slug, 60).toLowerCase();
  const name = limitedString(body.name, 60);
  const sort_order = Number.isFinite(body.sort_order) ? Math.trunc(Number(body.sort_order)) : 0;
  if (!TECH_SLUG_PATTERN.test(slug) || name.length < 1) return null;
  return { slug, name, sort_order, is_active: body.is_active !== false };
}

function checkLimit(key: string) {
  return enforceRateLimit(key, 60, 60_000);
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  const entity = (request.nextUrl.searchParams.get('entity') ?? 'project') as Entity;
  if (!['project', 'category', 'technology'].includes(entity)) {
    return Response.json({ error: 'Invalid entity.' }, { status: 400 });
  }
  const table = entity === 'project' ? 'projects' : entity === 'category' ? 'project_categories' : 'project_technologies';
  const { data, error } = await auth.client.from(table).select('*').order('updated_at', { ascending: false });
  if (error) return safeApiError(error, { status: 500, publicMessage: 'Could not load projects.', context: 'admin.projects.get' });
  return Response.json({ items: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  if (!checkLimit(`admin-projects-post:${auth.user.id}:${getClientIp(request)}`)) {
    return Response.json({ error: 'Too many requests.' }, { status: 429 });
  }
  const payload = await readJsonBody(request);
  if (!payload) return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  const entity = (payload.entity ?? 'project') as Entity;

  if (entity === 'category') {
    const fields = categoryFields(payload);
    if (!fields) return Response.json({ error: 'Valid category slug and name are required.' }, { status: 400 });
    const { data, error } = await auth.client.from('project_categories').insert(fields).select().single();
    if (error) return safeApiError(error, { status: 400, publicMessage: 'Request could not be completed.', context: 'admin.projects' });
    return Response.json({ item: data }, { status: 201 });
  }
  if (entity === 'technology') {
    const fields = technologyFields(payload);
    if (!fields) return Response.json({ error: 'Valid technology slug and name are required.' }, { status: 400 });
    const { data, error } = await auth.client.from('project_technologies').insert(fields).select().single();
    if (error) return safeApiError(error, { status: 400, publicMessage: 'Request could not be completed.', context: 'admin.projects' });
    return Response.json({ item: data }, { status: 201 });
  }
  if (entity !== 'project') return Response.json({ error: 'Invalid entity.' }, { status: 400 });

  const fields = projectFields(payload, false);
  if (!fields) return Response.json({ error: 'Invalid project fields.' }, { status: 400 });
  const id = typeof payload.id === 'string' ? payload.id.trim().toLowerCase() : `proj-${crypto.randomUUID().slice(0, 8)}`;
  if (!ID_PATTERN.test(id)) return Response.json({ error: 'Invalid project id.' }, { status: 400 });
  const { data, error } = await auth.client
    .from('projects')
    .insert({ ...fields, id, created_by: auth.user.id })
    .select()
    .single();
  if (error) return safeApiError(error, { status: 400, publicMessage: 'Request could not be completed.', context: 'admin.projects' });
  return Response.json({ item: data }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  if (!checkLimit(`admin-projects-patch:${auth.user.id}:${getClientIp(request)}`)) {
    return Response.json({ error: 'Too many requests.' }, { status: 429 });
  }
  const payload = await readJsonBody(request);
  if (!payload) return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  const entity = (payload.entity ?? 'project') as Entity;
  const id = typeof payload.id === 'string' ? payload.id.trim() : '';
  if (!id) return Response.json({ error: 'An id is required.' }, { status: 400 });

  if (entity === 'category') {
    const fields = categoryFields(payload);
    if (!fields) return Response.json({ error: 'Invalid category fields.' }, { status: 400 });
    const { slug: _slug, ...updates } = fields;
    void _slug;
    const { data, error } = await auth.client.from('project_categories').update(updates).eq('slug', id).select().single();
    if (error) return safeApiError(error, { status: 400, publicMessage: 'Request could not be completed.', context: 'admin.projects' });
    return Response.json({ item: data });
  }
  if (entity === 'technology') {
    const fields = technologyFields(payload);
    if (!fields) return Response.json({ error: 'Invalid technology fields.' }, { status: 400 });
    const { slug: _slug, ...updates } = fields;
    void _slug;
    const { data, error } = await auth.client.from('project_technologies').update(updates).eq('slug', id).select().single();
    if (error) return safeApiError(error, { status: 400, publicMessage: 'Request could not be completed.', context: 'admin.projects' });
    return Response.json({ item: data });
  }
  if (entity !== 'project') return Response.json({ error: 'Invalid entity.' }, { status: 400 });

  const fields = projectFields(payload, true);
  if (!fields || Object.keys(fields).length === 0) {
    return Response.json({ error: 'Valid project fields are required.' }, { status: 400 });
  }
  const { data, error } = await auth.client.from('projects').update(fields).eq('id', id).select().single();
  if (error) return safeApiError(error, { status: 400, publicMessage: 'Request could not be completed.', context: 'admin.projects' });
  return Response.json({ item: data });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isResponse(auth)) return auth.response;
  if (!checkLimit(`admin-projects-delete:${auth.user.id}`)) {
    return Response.json({ error: 'Too many requests.' }, { status: 429 });
  }
  const entity = (request.nextUrl.searchParams.get('entity') ?? 'project') as Entity;
  const id = request.nextUrl.searchParams.get('id') ?? '';
  if (!['project', 'category', 'technology'].includes(entity) || !id) {
    return Response.json({ error: 'Valid entity and id are required.' }, { status: 400 });
  }
  const table = entity === 'project' ? 'projects' : entity === 'category' ? 'project_categories' : 'project_technologies';
  const column = entity === 'project' ? 'id' : 'slug';
  const { error } = await auth.client.from(table).delete().eq(column, id);
  if (error) return safeApiError(error, { status: 400, publicMessage: 'Request could not be completed.', context: 'admin.projects' });
  return Response.json({ ok: true });
}
