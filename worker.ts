// OpenNext'in ürettiği Worker'a günlük hatırlatıcı zamanlayıcısını ekler.
// @ts-ignore Bu dosya `opennextjs-cloudflare build` sırasında oluşur.
import handler from './.open-next/worker.js';

type Env = { SUPABASE_SERVICE_ROLE_KEY?: string; VAPID_PRIVATE_KEY?: string };
type Context = { waitUntil(promise: Promise<unknown>): void; passThroughOnException(): void };

export default {
  fetch: handler.fetch,
  async scheduled(_event: unknown, env: Env, context: Context) {
    if (!env.SUPABASE_SERVICE_ROLE_KEY || !env.VAPID_PRIVATE_KEY) {
      console.error('Hatırlatıcı çalışmadı: SUPABASE_SERVICE_ROLE_KEY veya VAPID_PRIVATE_KEY tanımlı değil.');
      return;
    }
    const response: Response = await handler.fetch(new Request('https://internal/api/cron/send-reminders', {
      method: 'POST', headers: { Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
    }), env, context);
    const result = await response.text();
    if (!response.ok) throw new Error(`Hatırlatıcı ${response.status}: ${result}`);
    if (!result.startsWith('{"due":0,')) console.log('Hatırlatıcı', result);
  },
};
