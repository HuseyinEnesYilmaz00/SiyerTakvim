// NEXT_PUBLIC_ değerleri derleme sırasında pakete gömülür. Eksik olduklarında derleme
// yine başarılı olur ama yayınlanan uygulamada giriş çalışmaz; bu yüzden burada durdurulur.
import nextEnv from '@next/env';

nextEnv.loadEnvConfig(process.cwd(), false, { info() {}, error: console.error });

const required = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'];
const optional = ['NEXT_PUBLIC_VAPID_PUBLIC_KEY'];
const absent = (name) => !process.env[name]?.trim();

for (const name of optional.filter(absent)) {
  console.warn(`Uyarı: ${name} tanımlı değil; bildirim aboneliği bu derlemede çalışmaz.`);
}

const missing = required.filter(absent);
if (missing.length) {
  console.error(
    `Derleme durduruldu. Eksik derleme değişkenleri: ${missing.join(', ')}\n` +
      'Cloudflare: Worker > Settings > Build > Build variables and secrets. Yerelde: .env.local',
  );
  process.exit(1);
}
