import { NextResponse, type NextRequest } from 'next/server';
import {
  calendarGet, encrypt, exchangeCode, googleConfigured, links, readState, scope, stateCookie,
} from '@/lib/google-calendar';

export const dynamic = 'force-dynamic';

/** Google izin ekranından dönüş. Sonuç, uygulamaya adres çubuğundaki `google` değeriyle bildirilir. */
export async function GET(request: NextRequest) {
  const finish = (result: 'bagli' | 'vazgecildi' | 'hata') => {
    const response = NextResponse.redirect(new URL(`/?google=${result}`, request.url));
    response.cookies.set(stateCookie, '', { path: '/api/google-calendar', maxAge: 0 });
    return response;
  };
  const query = request.nextUrl.searchParams;
  if (query.get('error') === 'access_denied') return finish('vazgecildi');
  const code = query.get('code');
  const userId = googleConfigured() ? readState(request.cookies.get(stateCookie)?.value, query.get('state')) : null;
  if (!code || !userId) return finish('hata');
  try {
    const token = await exchangeCode(request, code);
    if (!token.scope?.split(' ').includes(scope)) return finish('vazgecildi');
    if (!token.refresh_token) throw new Error('Google kalıcı izin vermedi');
    // Birincil takvimin kimliği hesabın e-posta adresidir. Okunabilmesi bağlantının çalıştığını da gösterir.
    const primary = await calendarGet<{ id: string }>(token.access_token, '/calendars/primary');
    const { error } = await links().upsert({
      user_id: userId, refresh_token: encrypt(token.refresh_token), account_email: primary.id,
      created_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return finish('bagli');
  } catch (error) {
    console.error('google calendar connect failed', error);
    return finish('hata');
  }
}
