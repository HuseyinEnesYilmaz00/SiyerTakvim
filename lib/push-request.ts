import { createClient } from '@supabase/supabase-js';
import type { PushTarget } from './push-server';

export async function authenticatedUser(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return null;
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser(token);
  return error ? null : data.user;
}

export function readSubscription(value: unknown): PushTarget | null {
  const input = value as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null | undefined;
  const { endpoint, keys } = input ?? {};
  if (typeof endpoint !== 'string' || endpoint.length > 2000 || !URL.canParse(endpoint) || !endpoint.startsWith('https://')) return null;
  const p256dh = keys?.p256dh, auth = keys?.auth;
  if (typeof p256dh !== 'string' || !/^[\w-]{80,100}=*$/.test(p256dh)) return null;
  if (typeof auth !== 'string' || !/^[\w-]{20,30}=*$/.test(auth)) return null;
  return { endpoint, p256dh, auth };
}
