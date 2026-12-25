import { NextRequest } from 'next/server';
import { generateStructured, AiConfigError } from '@/lib/ai';
import { isResponse, requireRequestUser } from '@/lib/server-api';
import { enforceRateLimit } from '@/lib/server-api';
import { normalizeText } from '@/utils/security';

type Body = { goal?: string; level?: string; hoursPerWeek?: number; interests?: string[]; deadline?: string };

export async function POST(request: NextRequest) {
  const auth = await requireRequestUser(request);
  if (isResponse(auth)) return auth.response;
  if (!enforceRateLimit(`ai-learn:${auth.user.id}`, 8, 60_000)) {
    return Response.json({ error: 'Too many AI requests. Please wait a minute and try again.' }, { status: 429 });
  }

  let body: Body;
  try { body = await request.json() as Body; } catch { return Response.json({ error: 'Invalid JSON body.' }, { status: 400 }); }

  const goal = normalizeText(body.goal ?? '', 200);
  const level = normalizeText(body.level ?? 'Beginner', 40);
  const hoursPerWeek = Math.max(1, Math.min(60, Number(body.hoursPerWeek ?? 5) || 5));
  const interests = (Array.isArray(body.interests) ? body.interests : []).map((v) => normalizeText(String(v), 40)).filter(Boolean).slice(0, 8);
  const deadline = normalizeText(body.deadline ?? '', 60);
  if (goal.length < 3) return Response.json({ error: 'Please provide a learning goal (at least 3 characters).' }, { status: 400 });

  // Pull a small set of real resources to ground recommendations.
  const { data: resources } = await auth.client
    .from('resources')
    .select('id,title,category,level,url,type')
    .eq('status', 'published')
    .limit(60);

  const catalog = (resources ?? []).map((r: any) => ({ id: r.id, title: r.title, category: r.category, level: r.level, type: r.type })).slice(0, 60);

  try {
    const result = await generateStructured<any>({
      system: `You are DEVVAULT's learning assistant. Return ONLY JSON. Be practical, honest, and beginner-friendly when needed. Do not invent external URLs or fake resources. When recommending resources, only reference IDs from the provided catalog. Output schema:
{"summary":string,"disclaimer":string,"weeklyPlan":[{"week":number,"focus":string,"tasks":string[],"hours":number}],"recommendedResourceIds":string[],"roadmapSuggestion":string,"tips":string[]}`,
      user: JSON.stringify({ goal, level, hoursPerWeek, interests, deadline, catalog }),
      maxTokens: 1200,
    });

    const ids = Array.isArray(result.data?.recommendedResourceIds) ? result.data.recommendedResourceIds.filter((id: unknown) => typeof id === 'string') : [];
    const recommended = (resources ?? []).filter((r: any) => ids.includes(r.id)).slice(0, 8).map((r: any) => ({ id: r.id, title: r.title, url: r.url, category: r.category, level: r.level }));

    // Best-effort usage log (do not fail request).
    await auth.client.from('ai_usage_logs').insert({ user_id: auth.user.id, feature: 'learning_assistant', provider: result.provider, model: result.model, status: 'ok' }).then(() => undefined, () => undefined);

    return Response.json({ ...result.data, recommendedResources: recommended, meta: { provider: 'configured' } });
  } catch (error) {
    const message = error instanceof AiConfigError ? error.message : (error instanceof Error ? error.message : 'AI request failed.');
    const status = error instanceof AiConfigError ? 503 : 500;
    await auth.client.from('ai_usage_logs').insert({ user_id: auth.user.id, feature: 'learning_assistant', provider: '', model: '', status: 'error' }).then(() => undefined, () => undefined);
    return Response.json({ error: message, code: error instanceof AiConfigError ? 'AI_NOT_CONFIGURED' : 'AI_ERROR' }, { status });
  }
}

