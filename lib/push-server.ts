import { createECDH } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import webpush from 'web-push';
import { examMessage, reminderMessage, type ExamInfo } from './reminder-message';
import { currentSlot, localDate, nextReminderAt } from './reminder-schedule';
import { specialDayFor } from './special-days';
import { weeklySummary, type WeekDay } from './weekly-summary';

export type PushTarget = { endpoint: string; p256dh: string; auth: string };
type DueRow = PushTarget & { id: string; user_id: string; reminder_time: string; timezone: string };

// Ücretsiz Workers planı çağrı başına 50 alt isteğe izin verir:
// 3 sorgu + en fazla 20 sahiplenme + 20 gönderim + 3 toplu güncelleme.
const batchSize = 20;
const parallelSends = 5;
const retryDelayMs = 5 * 60 * 1000;

export const serviceKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
const vapidPrivateKey = () => process.env.VAPID_PRIVATE_KEY?.trim() ?? '';

/** Açık anahtar özel anahtardan türetilir; ikisinin uyuşmaması mümkün olmaz. */
export function vapidPublicKey(): string | null {
  if (!vapidPrivateKey()) return null;
  try {
    const curve = createECDH('prime256v1');
    curve.setPrivateKey(Buffer.from(vapidPrivateKey(), 'base64url'));
    return curve.getPublicKey().toString('base64url');
  } catch { return null; }
}

/** Herkese açık anahtar girilmişse veritabanı anlaşılmaz bir izin hatası verir; nedeni açıkça söyle. */
export function serviceKeyProblem(): string | null {
  const key = serviceKey();
  let role = '';
  try { role = JSON.parse(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString()).role; } catch { /* Yeni tip anahtar JWT değildir. */ }
  return key.startsWith('sb_publishable_') || role === 'anon'
    ? 'Cloudflare’deki SUPABASE_SERVICE_ROLE_KEY herkese açık anahtar. Yerine sb_secret_ ile başlayan gizli anahtarı ekle.'
    : null;
}

export const pushConfigured = () => Boolean(serviceKey() && vapidPublicKey());

export const adminClient = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** Push servisinin HTTP durumunu döndürür; bağlantı kurulamazsa 0. */
export async function sendPush(target: PushTarget, payload: object, ttlSeconds: number): Promise<number> {
  try {
    const details = webpush.generateRequestDetails(
      { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
      JSON.stringify(payload),
      {
        TTL: ttlSeconds,
        urgency: 'high',
        vapidDetails: {
          subject: process.env.VAPID_SUBJECT || 'https://siyertakvim.com',
          publicKey: vapidPublicKey()!,
          privateKey: vapidPrivateKey(),
        },
      },
    );
    const headers = Object.fromEntries(Object.entries(details.headers)
      .filter(([name]) => name.toLowerCase() !== 'content-length')
      .map(([name, value]) => [name, String(value)]));
    const response = await fetch(details.endpoint, {
      method: 'POST', headers, body: new Uint8Array(details.body), signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) console.error('push rejected', response.status, (await response.text()).slice(0, 200));
    return response.status;
  } catch (error) {
    console.error('push failed', error);
    return 0;
  }
}

export const isGone = (status: number) => status === 404 || status === 410;
const isTemporary = (status: number) => status === 0 || status === 429 || status >= 500;

export async function sendDueReminders(now = new Date()) {
  const db = adminClient();
  const table = () => db.from('push_subscriptions');
  const { data, error } = await table()
    .select('id, user_id, endpoint, p256dh, auth, reminder_time, timezone')
    .eq('active', true).lte('next_send_at', now.toISOString())
    .order('next_send_at').limit(batchSize);
  if (error) throw new Error(`Subscription query failed: ${error.message}`);
  const due = data as DueRow[];

  // Göndermeden önce sıradaki güne al: çakışan iki çalışma aynı bildirimi iki kez yollamaz.
  const groups = new Map<string, string[]>();
  for (const row of due) {
    const next = nextReminderAt(row.reminder_time, row.timezone, now).toISOString();
    groups.set(next, [...(groups.get(next) ?? []), row.id]);
  }
  const claimed = new Set<string>();
  for (const [next, ids] of groups) {
    const result = await table().update({ next_send_at: next })
      .in('id', ids).eq('active', true).lte('next_send_at', now.toISOString()).select('id');
    if (result.error) throw new Error(`Claim failed: ${result.error.message}`);
    result.data.forEach(row => claimed.add(row.id));
  }

  const sendable = due.flatMap(row => {
    const slot = claimed.has(row.id) ? currentSlot(row.reminder_time, row.timezone, now) : null;
    return slot ? [{ ...row, slot, today: localDate(new Date(slot.at), row.timezone) }] : [];
  });
  const exams = new Map<string, ExamInfo>();
  if (sendable.length) {
    const profiles = await db.from('journeys')
      .select('user_id, role:profile->role, finalsStart:profile->finalsStart, examDates:profile->examDates')
      .in('user_id', [...new Set(sendable.map(row => row.user_id))]);
    // Sınav bilgisi okunamazsa günlük hatırlatma yine de gitsin.
    if (profiles.error) console.error('exam lookup failed', profiles.error.message);
    else for (const profile of profiles.data) exams.set(profile.user_id, profile);
  }
  const weeks = new Map<string, WeekDay[]>();
  const weekly = sendable.filter(row => row.slot.weekly);
  if (weekly.length) {
    // Aynı çalışmada zamanı gelen pazarların hepsi aynı tarihtir.
    const sunday = weekly[0].today;
    const monday = new Date(Date.parse(sunday) - 6 * 86_400_000).toISOString().slice(0, 10);
    const progress = await db.rpc('week_progress', {
      user_ids: [...new Set(weekly.map(row => row.user_id))], first_day: monday, last_day: sunday,
    });
    // Okunamazsa sayı içermeyen yeni hafta mesajı gider.
    if (progress.error) console.error('week lookup failed', progress.error.message);
    else for (const week of progress.data as { user_id: string; days: WeekDay[] }[]) weeks.set(week.user_id, week.days);
  }
  const sent: string[] = [], gone: string[] = [], retry: string[] = [];
  let rejected = 0;
  for (let index = 0; index < sendable.length; index += parallelSends) {
    await Promise.all(sendable.slice(index, index + parallelSends).map(async row => {
      const { today, slot } = row;
      const tomorrow = localDate(new Date(slot.at), row.timezone, 1);
      // Pazar akşamı eklenen ikinci bildirim, sabah gitmiş sınav mesajını tekrarlamaz.
      const exam = slot.hour === Number(row.reminder_time.slice(0, 2))
        ? examMessage(exams.get(row.user_id), today, tomorrow, slot.hour) : null;
      const message = reminderMessage(today, specialDayFor(today)?.title, specialDayFor(tomorrow)?.title,
        exam ?? (slot.weekly ? weeklySummary(weeks.get(row.user_id) ?? []) : null));
      const status = await sendPush(row, message, 6 * 60 * 60);
      if (status >= 200 && status < 300) sent.push(row.id);
      else if (isGone(status)) gone.push(row.id);
      else if (isTemporary(status)) retry.push(row.id);
      else rejected++;
    }));
  }

  const stamp = new Date().toISOString();
  if (sent.length) await table().update({ last_sent_at: stamp }).in('id', sent);
  if (gone.length) await table().update({ active: false, updated_at: stamp }).in('id', gone);
  if (retry.length) await table().update({ next_send_at: new Date(now.getTime() + retryDelayMs).toISOString() }).in('id', retry);
  return { due: due.length, sent: sent.length, skippedLate: claimed.size - sendable.length, gone: gone.length, retry: retry.length, rejected };
}
