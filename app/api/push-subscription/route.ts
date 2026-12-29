import { NextResponse } from 'next/server';
import { adminClient, pushConfigured, serviceKeyProblem, vapidPublicKey } from '@/lib/push-server';
import { authenticatedUser, readSubscription } from '@/lib/push-request';
import { defaultReminderTime, nextReminderAt, validTimezone } from '@/lib/reminder-schedule';

export const dynamic = 'force-dynamic';

const unauthorized = () => NextResponse.json({ error: 'Oturum doğrulanamadı' }, { status: 401 });
const notConfigured = () => NextResponse.json({ error: 'Bildirim sunucusu henüz yapılandırılmamış.' }, { status: 503 });

export async function GET(request: Request) {
  const user = await authenticatedUser(request);
  if (!user) return unauthorized();
  if (!pushConfigured()) return NextResponse.json({ configured: false, active: false });
  const problem = serviceKeyProblem();
  if (problem) return NextResponse.json({ error: problem }, { status: 503 });
  const { data, error } = await adminClient().from('push_subscriptions')
    .select('active, reminder_time').eq('user_id', user.id)
    .order('active', { ascending: false }).order('updated_at', { ascending: false }).limit(1).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({
    configured: true, publicKey: vapidPublicKey(), active: Boolean(data?.active), reminderTime: data?.reminder_time,
  });
}

export async function POST(request: Request) {
  const user = await authenticatedUser(request);
  if (!user) return unauthorized();
  if (!pushConfigured()) return notConfigured();
  const body = await request.json().catch(() => null);
  const subscription = readSubscription(body?.subscription);
  const requested = body?.reminderTime;
  if (!subscription || (requested !== undefined && !/^([01]\d|2[0-3]):[0-5]\d$/.test(requested))) {
    return NextResponse.json({ error: 'Geçersiz bildirim ayarı' }, { status: 400 });
  }
  const table = () => adminClient().from('push_subscriptions');
  // Saat gönderilmediyse kullanıcının daha önce seçtiği saat korunur.
  const { data: rows, error: readError } = await table()
    .select('endpoint, reminder_time, timezone, next_send_at, active').eq('user_id', user.id)
    .order('updated_at', { ascending: false });
  if (readError) return NextResponse.json({ error: readError.message }, { status: 500 });
  const reminderTime: string = requested ?? rows[0]?.reminder_time.slice(0, 5) ?? defaultReminderTime;
  const timezone = validTimezone(body?.timezone);
  const current = rows.find(row => row.endpoint === subscription.endpoint);
  // Ayar değişmediyse zamanı gelmiş bir hatırlatmayı yarına kaydırma.
  const unchanged = current?.active && current.timezone === timezone && current.reminder_time.slice(0, 5) === reminderTime;
  const { error } = await table().upsert({
    ...subscription,
    user_id: user.id,
    reminder_time: `${reminderTime}:00`,
    timezone,
    next_send_at: unchanged ? current.next_send_at : nextReminderAt(reminderTime, timezone, new Date()).toISOString(),
    active: true,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'endpoint' });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, reminderTime });
}

export async function DELETE(request: Request) {
  const user = await authenticatedUser(request);
  if (!user) return unauthorized();
  if (!pushConfigured()) return notConfigured();
  const body = await request.json().catch(() => ({}));
  let query = adminClient().from('push_subscriptions')
    .update({ active: false, updated_at: new Date().toISOString() }).eq('user_id', user.id);
  if (typeof body.endpoint === 'string' && body.endpoint) query = query.eq('endpoint', body.endpoint);
  const { error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
