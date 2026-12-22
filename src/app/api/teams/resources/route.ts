import { NextRequest } from 'next/server';
import { isResponse, requireRequestUser } from '@/lib/server-api';

export async function GET(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  const teamId = request.nextUrl.searchParams.get('teamId');
  if (!teamId) return Response.json({ error: 'teamId is required.' }, { status: 400 });
  const { data, error } = await auth.client.from('team_resources').select('id,team_id,resource_id,added_by,note,created_at,resources(*)').eq('team_id', teamId).order('created_at', { ascending: false });
  if (error) return Response.json({ error: error.message }, { status: error.code === '42501' ? 403 : 500 });
  return Response.json({ resources: data ?? [] });
}
