import { NextRequest } from 'next/server';
import { generateStructured, AiConfigError } from '@/lib/ai';
import { isResponse, requireRequestUser } from '@/lib/server-api';
import { enforceRateLimit } from '@/lib/server-api';
import { normalizeText } from '@/utils/security';

type Body = { domain?: string; difficulty?: string; technologies?: string[]; hardware?: string; budget?: string; duration?: string; objective?: string };

export async function POST(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`ai-project:${auth.user.id}`, 8, 60_000)) {
    return Response.json({ error: 'Too many AI requests. Please wait a minute and try again.' }, { status: 429 });
  }

  let body: Body;
  try { body = await request.json() as Body; } catch { return Response.json({ error: 'Invalid JSON body.' }, { status: 400 }); }

  const input = {
    domain: normalizeText(body.domain ?? '', 80),
    difficulty: normalizeText(body.difficulty ?? 'Beginner', 30),
    technologies: (Array.isArray(body.technologies) ? body.technologies : []).map((v) => normalizeText(String(v), 30)).filter(Boolean).slice(0, 10),
    hardware: normalizeText(body.hardware ?? 'Standard laptop', 120),
    budget: normalizeText(body.budget ?? 'Low', 60),
    duration: normalizeText(body.duration ?? '2-4 weeks', 60),
    objective: normalizeText(body.objective ?? '', 200),
  };
  if (input.domain.length < 2) return Response.json({ error: 'Please provide a domain.' }, { status: 400 });

  const { data: resources } = await auth.client
    .from('resources')
    .select('id,title,category,level,url,type')
    .eq('status', 'published')
    .limit(60);
  const catalog = (resources ?? []).map((r: any) => ({ id: r.id, title: r.title, category: r.category, level: r.level, type: r.type })).slice(0, 60);

  try {
    const result = await generateStructured<any>({
      system: `You are DEVVAULT's project idea generator. Return ONLY JSON. Do not invent GitHub repos, do not claim ideas are existing products, do not fabricate external URLs. Only reference resource IDs from catalog. Output schema:
{"disclaimer":string,"project":{"title":string,"problemStatement":string,"overview":string,"objectives":string[],"requiredSkills":string[],"techStack":string[],"hardwareRequirements":string[],"coreFeatures":string[],"advancedFeatures":string[],"milestones":[{"name":string,"outcome":string}],"estimatedComplexity":string,"prerequisites":string[],"recommendedResourceIds":string[]}}`,
      user: JSON.stringify({ ...input, catalog }),
      maxTokens: 1400,
    });

    const ids = Array.isArray(result.data?.project?.recommendedResourceIds) ? result.data.project.recommendedResourceIds.filter((id: unknown) => typeof id === 'string') : [];
    const recommended = (resources ?? []).filter((r: any) => ids.includes(r.id)).slice(0, 8).map((r: any) => ({ id: r.id, title: r.title, url: r.url, category: r.category, level: r.level }));

    await auth.client.from('ai_saved_generations').insert({ user_id: auth.user.id, kind: 'project_idea', input_summary: input, output: result.data }).then(() => undefined, () => undefined);
    await auth.client.from('ai_usage_logs').insert({ user_id: auth.user.id, feature: 'project_generator', provider: result.provider, model: result.model, status: 'ok' }).then(() => undefined, () => undefined);

    return Response.json({ ...result.data, recommendedResources: recommended });
  } catch (error) {
    const message = error instanceof AiConfigError ? error.message : (error instanceof Error ? error.message : 'AI request failed.');
    const status = error instanceof AiConfigError ? 503 : 500;
    await auth.client.from('ai_usage_logs').insert({ user_id: auth.user.id, feature: 'project_generator', provider: '', model: '', status: 'error' }).then(() => undefined, () => undefined);
    return Response.json({ error: message, code: error instanceof AiConfigError ? 'AI_NOT_CONFIGURED' : 'AI_ERROR' }, { status });
  }
}

