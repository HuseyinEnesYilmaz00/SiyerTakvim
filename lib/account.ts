/** Hesap silmeden önce şifrenin en geç bu kadar süre önce girilmiş olması gerekir. */
export const passwordFreshSeconds = 5 * 60;

/**
 * Oturum anahtarı, şifrenin az önce girildiğini gösteriyor mu? Açık kalmış bir oturum tek başına hesabı silemez.
 * İmza burada denetlenmez; anahtar önce Supabase'e doğrulatılmalıdır.
 */
export function passwordJustEntered(accessToken: string, now = Date.now()) {
  try {
    const claims = JSON.parse(Buffer.from(accessToken.split('.')[1], 'base64url').toString('utf8')) as {
      amr?: { method?: string; timestamp?: number }[];
    };
    return Boolean(claims.amr?.some(({ method, timestamp }) =>
      method === 'password' && typeof timestamp === 'number' && now / 1000 - timestamp < passwordFreshSeconds));
  } catch { return false; }
}

/** Bu cihazda belirli bir hesaba ait kayıtlar. Tema gibi cihaz tercihleri ve başka hesapların kayıtları kalır. */
export const accountStorageKeys = (keys: string[], userId: string, email = '') => keys.filter((key) =>
  key.startsWith('siyer-') && (key.includes(userId) || key === 'siyer-prayer-location-v1' ||
    (email !== '' && key.endsWith(`-${email.toLowerCase()}`))));
