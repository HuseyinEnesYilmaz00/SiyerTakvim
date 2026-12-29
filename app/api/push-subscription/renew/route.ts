import { NextResponse } from 'next/server';
import { adminClient, pushConfigured } from '@/lib/push-server';
import { readSubscription } from '@/lib/push-request';

export const dynamic = 'force-dynamic';

/**
 * Tarayıcı adresi arka planda yenilediğinde service worker çağırır; orada oturum yoktur.
 * Eski adres yalnızca o tarayıcının bildiği gizli bir değerdir, yetki yerine geçer.
 */
export async function POST(request: Request) {
  if (!pushConfigured()) return NextResponse.json({ error: 'Bildirim sunucusu yapılandırılmamış.' }, { status: 503 });
  const body = await request.json().catch(() => null);
  const subscription = readSubscription(body?.subscription);
  if (!subscription || typeof body?.oldEndpoint !== 'string') return NextResponse.json({ error: 'Geçersiz istek' }, { status: 400 });
  const { data, error } = await adminClient().from('push_subscriptions')
    .update({ ...subscription, updated_at: new Date().toISOString() })
    .eq('endpoint', body.oldEndpoint).eq('active', true).select('id');
  if (error) return NextResponse.json({ error: 'Yenilenemedi' }, { status: 500 });
  return NextResponse.json({ ok: data.length > 0 }, { status: data.length ? 200 : 404 });
}
