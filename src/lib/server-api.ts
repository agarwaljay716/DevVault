import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { NextRequest } from 'next/server';

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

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
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}
