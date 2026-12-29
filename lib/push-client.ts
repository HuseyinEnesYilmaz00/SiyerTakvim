import { supabase } from './supabase';

export type PushStatus = { configured: boolean; publicKey?: string; active?: boolean; reminderTime?: string };

export const pushSupported = () => Boolean(supabase) && 'serviceWorker' in navigator &&
  'PushManager' in window && 'Notification' in window;

/** iPhone ve iPad, web bildirimini yalnızca ana ekrana eklenmiş uygulamada açar. */
export const needsIosInstall = () => !('PushManager' in window) &&
  (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

const optOutKey = (userId: string) => `siyer-reminders-off-${userId}`;
export function hasOptedOut(userId: string) {
  try { return localStorage.getItem(optOutKey(userId)) === '1'; } catch { return false; }
}
function setOptedOut(userId: string, value: boolean) {
  try {
    if (value) localStorage.setItem(optOutKey(userId), '1');
    else localStorage.removeItem(optOutKey(userId));
  } catch { /* Depolama kapalıysa tercih yalnızca sunucuda kalır. */ }
}

async function call<T>(path: string, method: string, body?: object): Promise<T> {
  const { data } = await supabase!.auth.getSession();
  if (!data.session) throw new Error('Oturum sona ermiş. Tekrar giriş yapmalısın.');
  const response = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
    body: body && JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Bildirim sunucusuna ulaşılamadı.');
  return result as T;
}

async function currentUserId() {
  const { data } = await supabase!.auth.getSession();
  return data.session?.user.id ?? '';
}

export const pushStatus = () => call<PushStatus>('/api/push-subscription', 'GET');

function keyBytes(value: string) {
  const raw = atob(value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '='));
  return Uint8Array.from(raw, character => character.charCodeAt(0));
}

function sameKey(subscription: PushSubscription, key: Uint8Array) {
  const used = subscription.options.applicationServerKey;
  if (!used) return false;
  const bytes = new Uint8Array(used);
  return bytes.length === key.length && bytes.every((byte, index) => byte === key[index]);
}

/** Cihazı kaydeder. reminderTime verilmezse sunucudaki seçim korunur. */
export async function connectPush(publicKey: string, reminderTime?: string) {
  await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  const registration = await navigator.serviceWorker.ready;
  const key = keyBytes(publicKey);
  let subscription = await registration.pushManager.getSubscription();
  // Eski anahtarla açılmış abonelik bildirim alamaz; yenisiyle değiştir.
  if (subscription && !sameKey(subscription, key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const result = await call<{ reminderTime: string }>('/api/push-subscription', 'POST', {
    subscription: subscription.toJSON(), reminderTime,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  setOptedOut(await currentUserId(), false);
  // Service worker, adres arka planda değişirse kaydı bu bilgiyle yeniler.
  const cache = await caches.open('siyer-push').catch(() => null);
  await cache?.put('/__push', Response.json({ endpoint: subscription.endpoint, publicKey })).catch(() => undefined);
  return result.reminderTime;
}

export async function disconnectPush() {
  const registration = await navigator.serviceWorker.getRegistration('/');
  const subscription = await registration?.pushManager.getSubscription();
  await call('/api/push-subscription', 'DELETE', { endpoint: subscription?.endpoint });
  setOptedOut(await currentUserId(), true);
  await subscription?.unsubscribe();
}

export async function sendTestPush() {
  const registration = await navigator.serviceWorker.getRegistration('/');
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) throw new Error('Önce bu cihazda bildirimleri aç.');
  await call('/api/push-subscription/test', 'POST', { endpoint: subscription.endpoint });
}

export async function deviceConnected() {
  const registration = await navigator.serviceWorker.getRegistration('/');
  return Notification.permission === 'granted' && Boolean(await registration?.pushManager.getSubscription());
}
