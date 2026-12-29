import { NextResponse } from 'next/server';
import { passwordJustEntered } from '@/lib/account';
import { links, revoke } from '@/lib/google-calendar';
import { authenticatedUser } from '@/lib/push-request';
import { adminClient, serviceKey, serviceKeyProblem } from '@/lib/push-server';

export const dynamic = 'force-dynamic';

const failed = () => NextResponse.json({ error: 'Hesap silinemedi, verilerin duruyor. Biraz sonra tekrar dene.' }, { status: 500 });

/**
 * Hesabı ve bütün verileri kalıcı olarak siler. Kullanıcıya ait her tablo auth.users'a
 * `on delete cascade` ile bağlıdır; yeni tablo eklerken de böyle bağla (tests/account.test.ts denetler).
 */
export async function DELETE(request: Request) {
  const user = await authenticatedUser(request);
  if (!user) return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
  if (!passwordJustEntered(request.headers.get('authorization')!.replace(/^Bearer\s+/i, ''))) {
    return NextResponse.json({ error: 'Silmek için şifreni yeniden gir.' }, { status: 403 });
  }
  if (!serviceKey() || serviceKeyProblem()) {
    console.error('account delete unavailable: SUPABASE_SERVICE_ROLE_KEY');
    return NextResponse.json({ error: 'Hesap silme şu an kullanılamıyor. Verilerin duruyor.' }, { status: 503 });
  }
  // Google izni, anahtar hesapla birlikte silinmeden önce okunur; hesap silinince geri verilir.
  const link = await links().select('refresh_token').eq('user_id', user.id).maybeSingle();
  if (link.error) {
    console.error('account delete: google link read failed', link.error.message);
    return failed();
  }
  const { error } = await adminClient().auth.admin.deleteUser(user.id);
  if (error && error.status !== 404) {
    console.error('account delete failed', error.message);
    return failed();
  }
  const googleRevoked = link.data ? await revoke(link.data.refresh_token).catch(() => false) : true;
  return NextResponse.json({ ok: true, googleRevoked });
}
