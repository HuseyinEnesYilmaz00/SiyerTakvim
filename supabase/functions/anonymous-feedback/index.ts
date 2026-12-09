import { createClient } from 'npm:@supabase/supabase-js@2.108.2';

const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('FEEDBACK_ORIGIN') ?? 'https://siyer-takvim.huseyinenesyilmaz.workers.dev',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const respond = (status: number) => Response.json({ ok: status === 200 }, { status, headers: cors });

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return respond(405);
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return respond(401);
  const apiKey = Deno.env.get('RESEND_API_KEY');
  const from = Deno.env.get('FEEDBACK_FROM_EMAIL');
  const recipient = Deno.env.get('FEEDBACK_RECIPIENT_EMAIL') ?? 'huseyinenesyilmaz@gmail.com';
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_ANON_KEY');
  if (!apiKey || !from || !recipient || !url || !key) return respond(503);
  try {
    const client = createClient(url, key, { global: { headers: { Authorization: 'Bearer ' + token } } });
    const { data: { user }, error } = await client.auth.getUser(token);
    if (error || !user) return respond(401);
    const body = await request.json();
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (message.length < 5 || message.length > 1500) return respond(400);
    const { data: allowed, error: rateError } = await client.rpc('claim_feedback_slot');
    if (rateError) return respond(503);
    if (!allowed) return respond(429);
    const displayName = typeof user.user_metadata?.display_name === 'string'
      ? user.user_metadata.display_name.trim().slice(0, 100)
      : 'Hitap adı belirtilmemiş';
    const senderEmail = user.email ?? 'E-posta bilgisi yok';
    const sentAt = new Intl.DateTimeFormat('tr-TR', {
      timeZone: 'Europe/Istanbul', dateStyle: 'long', timeStyle: 'short',
    }).format(new Date());
    const emailText = [
      'Siyer Takvim geri bildirimi', '',
      `Gönderen: ${displayName}`,
      `E-posta: ${senderEmail}`,
      `Tarih: ${sentAt}`, '',
      'Mesaj:', message,
    ].join('\n');
    const result = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [recipient],
        reply_to: user.email,
        subject: `Siyer Takvim · ${displayName} geri bildirim gönderdi`,
        text: emailText,
      }),
      signal: AbortSignal.timeout(10000),
    });
    return respond(result.ok ? 200 : 502);
  } catch {
    return respond(500);
  }
});
