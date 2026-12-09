export function signupError(code?: string, status?: number) {
  switch (code) {
    case 'email_address_invalid':
      return 'Bu e-posta adresi kabul edilmedi. Yazımını kontrol et.';
    case 'email_address_not_authorized':
      return 'Bu adrese doğrulama e-postası gönderilemiyor. Uygulamanın e-posta gönderim ayarı bu adresi kapsamıyor.';
    case 'over_email_send_rate_limit':
      return 'Doğrulama e-postası gönderilemedi. E-posta gönderim sınırı doldu.';
    case 'over_request_rate_limit':
      return 'Kısa sürede çok fazla deneme yapıldı. Bir süre bekleyip tekrar dene.';
    case 'weak_password':
      return 'Daha güçlü bir şifre seç ve tekrar dene.';
    case 'signup_disabled':
    case 'email_provider_disabled':
      return 'Yeni e-posta kayıtları şu anda kapalı.';
    case 'user_already_exists':
    case 'email_exists':
      return 'Bu adresle bir hesap var. Giriş ekranından devam et.';
    default:
      return status === 429
        ? 'Kısa sürede çok fazla deneme yapıldı. Bir süre bekleyip tekrar dene.'
        : 'Supabase kayıt işlemini tamamlayamadı. Bir süre sonra tekrar dene.';
  }
}

/** E-posta doğrulaması başka sekmede açılsa bile ilk anketi kullanıcıyla eşleştirir. */
export const pendingEmailDraftKey = (email: string) =>
  'siyer-pending-registration-' + email.trim().toLowerCase();
