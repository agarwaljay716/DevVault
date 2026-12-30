import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { NextRequest } from 'next/server';

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const MAX_JSON_BODY_BYTES = 64 * 1024;

function getBearerToken(request: NextRequest): string | null {
  const header = request.headers.get('authorization') ?? '';
  return header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : null;
}

export function getRequestSupabase(request: NextRequest): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const token = getBearerToken(request);
  if (!url || !key || !token) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

export async function requireRequestUser(request: NextRequest): Promise<
  | { client: SupabaseClient; user: User }
  | { response: Response }
> {
  const client = getRequestSupabase(request);
  if (!client) return { response: Response.json({ error: 'Authentication required.' }, { status: 401 }) };
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return { response: Response.json({ error: 'Authentication required.' }, { status: 401 }) };
  return { client, user: data.user };
}

export async function requireAdmin(request: NextRequest): Promise<
  | { client: SupabaseClient; user: User }
  | { response: Response }
> {
  const result = await requireRequestUser(request);
  if ('response' in result) return result;
  const { data, error } = await result.client.rpc('is_current_user_admin');
  if (error || data !== true) return { response: Response.json({ error: 'Administrator access required.' }, { status: 403 }) };
  return result;
}

export function isResponse(value: { response: Response } | unknown): value is { response: Response } {
  return Boolean(value && typeof value === 'object' && 'response' in value);
}

export function enforceRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const current = rateBuckets.get(key);
  if (!current || current.resetAt <= now) {
    // Opportunistic cleanup to keep serverless instances bounded.
    if (rateBuckets.size > 5000) {
      for (const [bucketKey, bucket] of rateBuckets) {
        if (bucket.resetAt <= now) rateBuckets.delete(bucketKey);
      }
    }
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const first = forwarded?.split(',')[0]?.trim();
  if (first) return first.slice(0, 64);
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return 'unknown';
}

export async function readJsonBody<T extends Record<string, unknown>>(request: NextRequest, maxBytes = MAX_JSON_BODY_BYTES): Promise<T | null> {
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) return null;
  const text = await request.text();
  if (text.length > maxBytes) return null;
  try {
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as T;
  } catch {
    return null;
  }
}

type SafeErrorOptions = { status?: number; publicMessage?: string; context?: string };

export function safeApiError(error: unknown, options: SafeErrorOptions = {}): Response {
  const status = options.status ?? 500;
  const publicMessage = options.publicMessage ?? 'Request could not be completed.';
  const context = options.context ?? 'api';
  // Server-side diagnostic only; never expose raw DB/provider details to clients.
  const detail = error instanceof Error ? error.message : typeof error === 'string' ? error : 'unknown_error';
  console.error(`[${context}]`, detail);
  return Response.json({ error: publicMessage }, { status });
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function isSafeId(value: string, max = 128): boolean {
  return value.length > 0 && value.length <= max && /^[a-zA-Z0-9:_-]+$/.test(value);
}
