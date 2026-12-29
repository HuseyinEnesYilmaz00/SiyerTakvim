import { NextResponse } from 'next/server';
import { adminClient, isGone, pushConfigured, sendPush } from '@/lib/push-server';
import { authenticatedUser } from '@/lib/push-request';

export const dynamic = 'force-dynamic';

/** Günlük hatırlatıcıyla aynı yoldan gerçek bir push gönderir. */
export async function POST(request: Request) {
  const user = await authenticatedUser(request);
  if (!user) return NextResponse.json({ error: 'Oturum doğrulanamadı' }, { status: 401 });
  if (!pushConfigured()) return NextResponse.json({ error: 'Bildirim sunucusu henüz yapılandırılmamış.' }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (typeof body?.endpoint !== 'string') return NextResponse.json({ error: 'Geçersiz istek' }, { status: 400 });
  const table = () => adminClient().from('push_subscriptions');
  const { data, error } = await table().select('id, endpoint, p256dh, auth')
    .eq('user_id', user.id).eq('endpoint', body.endpoint).eq('active', true).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Bu cihazda bildirimler açık değil.' }, { status: 404 });
  const status = await sendPush(data, {
    title: 'Siyer Takvim', body: 'Bildirimler çalışıyor. Hatırlatıcın bu yoldan gelecek.', url: '/',
  }, 60);
  if (status >= 200 && status < 300) return NextResponse.json({ ok: true });
  if (isGone(status)) await table().update({ active: false }).eq('id', data.id);
  return NextResponse.json({ error: `Bildirim servisi isteği kabul etmedi (${status || 'bağlantı yok'}).` }, { status: 502 });
}
