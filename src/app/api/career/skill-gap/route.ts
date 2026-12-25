import { NextRequest } from 'next/server';
import { analyzeSkillGap, ROLE_DEFS } from '@/lib/skill-gap';
import { isResponse, requireRequestUser } from '@/lib/server-api';
import { normalizeText } from '@/utils/security';

type Body = { targetRole?: string; currentSkills?: string[]; level?: string };

export async function POST(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;

  let body: Body;
  try { body = await request.json() as Body; } catch { return Response.json({ error: 'Invalid JSON body.' }, { status: 400 }); }

  const targetRole = normalizeText(body.targetRole ?? ROLE_DEFS[0].label, 60);
  const currentSkills = (Array.isArray(body.currentSkills) ? body.currentSkills : [])
    .map((s) => normalizeText(String(s), 40)).filter(Boolean).slice(0, 30);
  const level = normalizeText(body.level ?? 'Beginner', 30);

  const result = analyzeSkillGap({ targetRole, currentSkills, level });

  // Smart recommendations from real catalog based on missing skills/role.
  const terms = [result.targetRole, ...result.recommendedNextSkills].slice(0, 4);
  const { data: resources } = await auth.client
    .from('resources')
    .select('id,title,category,level,url,type,description')
    .eq('status', 'published')
    .limit(120);

  const scored = (resources ?? []).map((r: any) => {
    const hay = `${r.title} ${r.description ?? ''} ${r.category ?? ''} ${r.type ?? ''}`.toLowerCase();
    const score = terms.reduce((n, t) => n + (hay.includes(t.toLowerCase()) ? 2 : 0), 0)
      + (r.level?.toLowerCase() === level.toLowerCase() ? 1 : 0);
    return { r, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 8).map((x) => x.r);

  // Fallback: top published resources if no keyword match.
  const recommendedResources = (scored.length > 0 ? scored : (resources ?? []).slice(0, 6)).map((r: any) => ({
    id: r.id, title: r.title, url: r.url, category: r.category, level: r.level,
  }));

  return Response.json({ ...result, recommendedResources, roles: ROLE_DEFS.map((r) => r.label) });
}

export async function GET() {
  return Response.json({ roles: ROLE_DEFS.map((r) => r.label) });
}
