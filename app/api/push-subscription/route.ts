import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function clientFor(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return null;
  return {
    token,
    client: createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { global: { headers: { Authorization: `Bearer ${token}` } } },
    ),
  };
}

async function authenticated(request: Request) {
  const result = clientFor(request);
  if (!result) return null;
  const { data, error } = await result.client.auth.getUser(result.token);
  return error || !data.user ? null : { client: result.client, user: data.user };
}

export async function GET(request: Request) {
  const auth = await authenticated(request);
  if (!auth) return NextResponse.json({ error: 'Oturum doğrulanamadı' }, { status: 401 });
  const { data, error } = await auth.client.from('push_subscriptions')
    .select('active, reminder_time').eq('user_id', auth.user.id).eq('active', true).limit(1).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ active: Boolean(data?.active), reminderTime: data?.reminder_time });
}

export async function POST(request: Request) {
  const auth = await authenticated(request);
  if (!auth) return NextResponse.json({ error: 'Oturum doğrulanamadı' }, { status: 401 });
  const body = await request.json();
  const subscription = body?.subscription;
  const reminderTime = typeof body?.reminderTime === 'string' ? body.reminderTime : '';
  const timezone = typeof body?.timezone === 'string' ? body.timezone.slice(0, 80) : 'Europe/Istanbul';
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth || !/^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime)) {
    return NextResponse.json({ error: 'Geçersiz bildirim ayarı' }, { status: 400 });
  }
  const [hours, minutes] = reminderTime.split(':').map(Number);
  const now = new Date();
  const next = new Date(now);
  next.setUTCHours(hours - 3, minutes, 0, 0);
  if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
  const { error } = await auth.client.from('push_subscriptions').upsert({
    user_id: auth.user.id,
    endpoint: subscription.endpoint,
    p256dh: subscription.keys.p256dh,
    auth: subscription.keys.auth,
    reminder_time: `${reminderTime}:00`,
    timezone,
    next_send_at: next.toISOString(),
    active: true,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'endpoint' });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await authenticated(request);
  if (!auth) return NextResponse.json({ error: 'Oturum doğrulanamadı' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  let query = auth.client.from('push_subscriptions').update({ active: false, updated_at: new Date().toISOString() })
    .eq('user_id', auth.user.id);
  if (typeof body.endpoint === 'string' && body.endpoint) query = query.eq('endpoint', body.endpoint);
  const { error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

