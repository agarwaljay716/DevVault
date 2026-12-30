import { NextRequest } from 'next/server';
import { enforceRateLimit, isResponse, isUuid, requireRequestUser, safeApiError } from '@/lib/server-api';

export async function GET(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`team-resources:${auth.user.id}`, 60, 60_000)) return Response.json({ error: 'Too many requests.' }, { status: 429 });
  const teamId = (request.nextUrl.searchParams.get('teamId') ?? '').trim();
  if (!isUuid(teamId)) return Response.json({ error: 'A valid teamId is required.' }, { status: 400 });
  const { data, error } = await auth.client.from('team_resources').select('id,team_id,resource_id,added_by,note,created_at,resources(*)').eq('team_id', teamId).order('created_at', { ascending: false });
  if (error) return safeApiError(error, { status: (error as { code?: string }).code === '42501' ? 403 : 500, publicMessage: 'Could not load team resources.', context: 'teams.resources.get' });
  return Response.json({ resources: data ?? [] });
}
