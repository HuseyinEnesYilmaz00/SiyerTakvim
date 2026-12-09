import webpush from 'npm:web-push@3.6.7';

const url = Deno.env.get('SUPABASE_URL')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const publicKey = Deno.env.get('VAPID_PUBLIC_KEY')!;
const privateKey = Deno.env.get('VAPID_PRIVATE_KEY')!;
const subject = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:huseyinenesyilmaz@gmail.com';

webpush.setVapidDetails(subject, publicKey, privateKey);

Deno.serve(async request => {
  const cronSecret = Deno.env.get('CRON_SECRET');
  if (cronSecret && request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' };
  const dueResponse = await fetch(
    `${url}/rest/v1/push_subscriptions?select=id,endpoint,p256dh,auth&active=eq.true&next_send_at=lte.${encodeURIComponent(new Date().toISOString())}&limit=500`,
    { headers },
  );
  if (!dueResponse.ok) return new Response('Subscription query failed', { status: 502 });
  const subscriptions = await dueResponse.json();
  let sent = 0;
  for (const item of subscriptions) {
    try {
      await webpush.sendNotification({ endpoint: item.endpoint, keys: { p256dh: item.p256dh, auth: item.auth } }, JSON.stringify({
        title: 'Siyer Takvim',
        body: 'Bugünü girmeyi unutma: görevlerini işaretle ve günün izini Ramazan’a emanet et.',
        url: '/',
      }));
      sent++;
      await fetch(`${url}/rest/v1/push_subscriptions?id=eq.${item.id}`, {
        method: 'PATCH', headers, body: JSON.stringify({
          last_sent_at: new Date().toISOString(),
          next_send_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        }),
      });
    } catch (error) {
      const status = typeof error === 'object' && error && 'statusCode' in error ? Number(error.statusCode) : 0;
      if (status === 404 || status === 410) {
        await fetch(`${url}/rest/v1/push_subscriptions?id=eq.${item.id}`, {
          method: 'PATCH', headers, body: JSON.stringify({ active: false, updated_at: new Date().toISOString() }),
        });
      }
    }
  }
  return Response.json({ ok: true, due: subscriptions.length, sent });
});

