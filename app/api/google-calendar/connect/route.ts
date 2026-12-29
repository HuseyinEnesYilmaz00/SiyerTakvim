import { NextResponse } from 'next/server';
import { authenticatedUser } from '@/lib/push-request';
import { consentUrl, createState, googleConfigured, stateCookie, stateSeconds } from '@/lib/google-calendar';

export const dynamic = 'force-dynamic';

/** Google izin ekranının adresini verir. */
export async function POST(request: Request) {
  const user = await authenticatedUser(request);
  if (!user) return NextResponse.json({ error: 'Oturum doğrulanamadı' }, { status: 401 });
  if (!googleConfigured()) return NextResponse.json({ error: 'Google Takvim bağlantısı henüz kurulmamış.' }, { status: 503 });
  const { nonce, cookie } = createState(user.id);
  const response = NextResponse.json({ url: consentUrl(request, nonce) });
  response.cookies.set(stateCookie, cookie, {
    httpOnly: true, sameSite: 'lax', secure: new URL(request.url).protocol === 'https:',
    path: '/api/google-calendar', maxAge: stateSeconds,
  });
  return response;
}
