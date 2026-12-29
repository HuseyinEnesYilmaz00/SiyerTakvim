import type { User } from '@supabase/supabase-js';
import { accountStorageKeys } from './account';
import { supabase } from './supabase';

/** Bu cihazdaki bildirim aboneliğini ve hesaba ait kayıtları temizler. Hatası silme sonucunu değiştirmez. */
async function forgetOnDevice(user: User) {
  try {
    const registration = await navigator.serviceWorker?.getRegistration('/');
    await (await registration?.pushManager?.getSubscription())?.unsubscribe();
    await caches.delete('siyer-push');
  } catch { /* Sunucudaki kayıt silindiği için bildirim zaten gelmez. */ }
  for (const storage of ['localStorage', 'sessionStorage'] as const) {
    try {
      const store = window[storage];
      accountStorageKeys(Object.keys(store), user.id, user.email).forEach((key) => store.removeItem(key));
    } catch { /* Depolama kapalıysa saklanan bir şey de yoktur. */ }
  }
}

/** Şifreyi yeniden doğrular, hesabı siler ve bu cihazdan çıkış yapar. */
export async function deleteAccount(user: User, password: string): Promise<{ googleRevoked: boolean }> {
  const login = await supabase!.auth.signInWithPassword({ email: user.email!, password });
  if (login.error) {
    throw new Error(login.error.code === 'invalid_credentials' ? 'Şifre yanlış.'
      : login.error.status === 429 ? 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.'
      : 'Şifren doğrulanamadı. Bağlantını kontrol edip tekrar dene.');
  }
  let result: { googleRevoked?: boolean; error?: string } = {};
  let deleted = false;
  try {
    const response = await fetch('/api/account', {
      method: 'DELETE', headers: { Authorization: `Bearer ${login.data.session.access_token}` },
    });
    result = await response.json().catch(() => ({}));
    deleted = response.ok;
  } catch { /* Yanıt yolda kaybolmuş olabilir; aşağıda bakılır. */ }
  if (!deleted) {
    const { error } = await supabase!.auth.getUser(login.data.session.access_token);
    deleted = error?.code === 'user_not_found' || error?.code === 'session_not_found';
  }
  if (!deleted) throw new Error(result.error ?? 'Bağlantı koptu, hesap silinmedi. Tekrar dene.');
  await forgetOnDevice(user);
  await supabase!.auth.signOut({ scope: 'local' });
  return { googleRevoked: result.googleRevoked ?? false };
}
