import { NextResponse } from 'next/server';
import { authenticatedUser } from '@/lib/push-request';
import { dayOffset } from '@/lib/hijri';
import { accessToken, googleConfigured, LinkExpired, links, readEvents, revoke } from '@/lib/google-calendar';

export const dynamic = 'force-dynamic';

const unauthorized = () => NextResponse.json({ error: 'Oturum doğrulanamadı' }, { status: 401 });
const isDate = (value: string | null): value is string =>
  Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)));

/** Etkinlikler saklanmaz, her seferinde Google'dan okunur. Tarih verilmezse yalnızca bağlantı durumu döner. */
export async function GET(request: Request) {
  const user = await authenticatedUser(request);
  if (!user) return unauthorized();
  if (!googleConfigured()) return NextResponse.json({ configured: false, connected: false, events: [] });
  const { data, error } = await links().select('refresh_token, account_email').eq('user_id', user.id).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ configured: true, connected: false, events: [] });
  const status = { configured: true, connected: true, email: data.account_email };
  const query = new URL(request.url).searchParams;
  const from = query.get('from'), to = query.get('to');
  if (!from && !to) return NextResponse.json({ ...status, events: [] });
  if (!isDate(from) || !isDate(to) || to < from || dayOffset(to, from) > 62) {
    return NextResponse.json({ error: 'Geçersiz tarih aralığı' }, { status: 400 });
  }
  try {
    return NextResponse.json({ ...status, ...await readEvents(await accessToken(data.refresh_token), from, to) });
  } catch (failure) {
    if (failure instanceof LinkExpired) {
      // Bu arada yeniden bağlanıldıysa yeni bağlantı silinmesin.
      await links().delete().eq('user_id', user.id).eq('refresh_token', data.refresh_token);
      return NextResponse.json({ configured: true, connected: false, expired: true, events: [] });
    }
    console.error('google calendar events failed', failure);
    return NextResponse.json({ error: 'Google Takvim şu an okunamadı.' }, { status: 502 });
  }
}

/** Bağlantıyı keser ve Google'daki izni geri verir. */
export async function DELETE(request: Request) {
  const user = await authenticatedUser(request);
  if (!user) return unauthorized();
  if (!googleConfigured()) return NextResponse.json({ ok: true });
  const { data, error } = await links().delete().eq('user_id', user.id).select('refresh_token').maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (data) await revoke(data.refresh_token).catch((failure) => console.error('google revoke failed', failure));
  return NextResponse.json({ ok: true });
}
