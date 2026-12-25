import { NextRequest } from 'next/server';
import { isResponse, requireRequestUser } from '@/lib/server-api';

export async function GET(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  const format = request.nextUrl.searchParams.get('format')?.toLowerCase() ?? 'json';
  if (format !== 'json' && format !== 'markdown') return Response.json({ error: 'Format must be json or markdown.' }, { status: 400 });

  const { client, user } = auth;
  const [{ data: bookmarks, error: bookmarkError }, { data: progress, error: progressError }] = await Promise.all([
    client.from('saved_resources').select('resource_id, created_at').eq('user_id', user.id),
    client.from('roadmap_progress').select('stage_id, is_completed, completed_at').eq('user_id', user.id),
  ]);
  if (bookmarkError || progressError) return Response.json({ error: bookmarkError?.message ?? progressError?.message }, { status: 500 });
  const resourceIds = (bookmarks ?? []).map((row) => row.resource_id as string);
  const { data: resources } = resourceIds.length
    ? await client.from('resources').select('id,title,url,description,tags').in('id', resourceIds)
    : { data: [] };
  const payload = { exportedAt: new Date().toISOString(), userId: user.id, bookmarks: resources ?? [], progress: progress ?? [] };
  if (format === 'json') {
    return new Response(JSON.stringify(payload, null, 2), {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename="devvault-export.json"' },
    });
  }
  const lines = [
    '# DevVault export',
    '',
    `Exported: ${payload.exportedAt}`,
    '',
    '## Bookmarks',
    '',
    ...(payload.bookmarks.length
      ? payload.bookmarks.map((resource) => {
          const title = String(resource.title ?? 'Untitled resource');
          const url = typeof resource.url === 'string' && /^https?:\/\//i.test(resource.url) ? resource.url : '';
          const description = String(resource.description ?? '').trim();
          return url ? `- [${title}](${url})${description ? ` — ${description}` : ''}` : `- ${title}${description ? ` — ${description}` : ''}`;
        })
      : ['- No bookmarks saved.']),
    '',
    '## Roadmap progress',
    '',
    ...(payload.progress.length ? payload.progress.map((stage) => `- ${stage.stage_id}: ${stage.is_completed ? 'completed' : 'in progress'}`) : ['- No roadmap progress recorded.']),
    '',
  ];
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Content-Disposition': 'attachment; filename="devvault-export.md"' },
  });
}
