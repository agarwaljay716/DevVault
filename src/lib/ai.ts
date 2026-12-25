import 'server-only';

type AiMessage = { role: 'system' | 'user'; content: string };

export interface AiResult<T> {
  data: T;
  provider: string;
  model: string;
}

export class AiConfigError extends Error {
  constructor(message = 'AI is not configured. Add AI_API_KEY on the server to enable this feature.') {
    super(message);
    this.name = 'AiConfigError';
  }
}

function getConfig() {
  const apiKey = process.env.AI_API_KEY?.trim();
  const baseUrl = (process.env.AI_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.AI_MODEL?.trim() || 'gpt-4o-mini';
  if (!apiKey) throw new AiConfigError();
  return { apiKey, baseUrl, model };
}

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try { return JSON.parse(trimmed); } catch { /* fallthrough */ }
  const match = trimmed.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('AI returned an invalid response format.');
  return JSON.parse(match[0]);
}

export async function generateStructured<T>(args: {
  system: string;
  user: string;
  maxTokens?: number;
}): Promise<AiResult<T>> {
  const { apiKey, baseUrl, model } = getConfig();
  const messages: AiMessage[] = [
    { role: 'system', content: args.system },
    { role: 'user', content: args.user },
  ];

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      max_tokens: args.maxTokens ?? 1200,
      response_format: { type: 'json_object' },
      messages,
    }),
    cache: 'no-store',
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    if (response.status === 401 || response.status === 403) throw new Error('AI provider authentication failed. Check server configuration.');
    if (response.status === 429) throw new Error('AI rate limit reached. Please try again in a moment.');
    throw new Error(`AI request failed (${response.status}). ${detail.slice(0, 120)}`.trim());
  }

  const json = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new Error('AI returned an empty response.');
  return { data: extractJson(content) as T, provider: baseUrl, model };
}
