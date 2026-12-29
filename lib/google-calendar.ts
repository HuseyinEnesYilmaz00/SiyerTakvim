import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { fromGoogle, type CalendarEvent, type GoogleEvent } from './events';
import { adminClient, serviceKey } from './push-server';

/** Yalnızca okuma izni: uygulama Google Takvim'de hiçbir şeyi değiştiremez. */
export const scope = 'https://www.googleapis.com/auth/calendar.readonly';
const api = 'https://www.googleapis.com/calendar/v3';
// Ücretsiz Workers planı çağrı başına 50 alt isteğe izin verir.
const maxCalendars = 25;
const maxPages = 40;

const clientId = () => process.env.GOOGLE_CLIENT_ID?.trim() ?? '';
const clientSecret = () => process.env.GOOGLE_CLIENT_SECRET?.trim() ?? '';
export const googleConfigured = () => Boolean(clientId() && clientSecret() && serviceKey());
export const links = () => adminClient().from('google_calendar_links');

/** Google bağlantıyı artık tanımıyor; kullanıcının yeniden bağlanması gerekir. */
export class LinkExpired extends Error {}

const keyFor = (purpose: string) => createHash('sha256').update(`${purpose}:${clientSecret()}`).digest();

export function encrypt(text: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyFor('token'), iv);
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

export function decrypt(value: string) {
  try {
    const data = Buffer.from(value, 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', keyFor('token'), data.subarray(0, 12));
    decipher.setAuthTag(data.subarray(12, 28));
    return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8');
  } catch { throw new LinkExpired('Saklanan anahtar okunamadı'); }
}

const sign = (body: string) => createHmac('sha256', keyFor('state')).update(body).digest('base64url');
export const stateCookie = 'siyer-google';
export const stateSeconds = 600;

/** İzin ekranından dönenin, bağlantıyı başlatan tarayıcı ve kullanıcı olduğunu kanıtlar. */
export function createState(userId: string, now = Date.now()) {
  const nonce = randomBytes(24).toString('base64url');
  const body = `${userId}.${nonce}.${now + stateSeconds * 1000}`;
  return { nonce, cookie: `${body}.${sign(body)}` };
}

export function readState(cookie: string | undefined, nonce: string | null, now = Date.now()) {
  const [userId, expected, expires, signature] = cookie?.split('.') ?? [];
  if (!signature || !nonce || nonce !== expected || !(Number(expires) > now)) return null;
  const wanted = Buffer.from(sign(`${userId}.${expected}.${expires}`));
  const given = Buffer.from(signature);
  return given.length === wanted.length && timingSafeEqual(given, wanted) ? userId : null;
}

export const redirectUri = (request: Request) => `${new URL(request.url).origin}/api/google-calendar/callback`;

export const consentUrl = (request: Request, nonce: string) =>
  `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: clientId(), redirect_uri: redirectUri(request), response_type: 'code', scope, state: nonce,
    // Uygulama sonradan kendi kendine okuyabilsin diye kalıcı izin istenir.
    access_type: 'offline', prompt: 'consent select_account', hl: 'tr',
  })}`;

async function tokenRequest(values: Record<string, string>) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({ client_id: clientId(), client_secret: clientSecret(), ...values }),
  });
  const result = await response.json().catch(() => ({})) as {
    access_token?: string; refresh_token?: string; scope?: string; error?: string;
  };
  if (result.error === 'invalid_grant') throw new LinkExpired('invalid_grant');
  if (!response.ok || !result.access_token) throw new Error(`Google token ${response.status}: ${result.error ?? ''}`);
  return { ...result, access_token: result.access_token };
}

export const exchangeCode = (request: Request, code: string) =>
  tokenRequest({ grant_type: 'authorization_code', code, redirect_uri: redirectUri(request) });

export const accessToken = async (storedToken: string) =>
  (await tokenRequest({ grant_type: 'refresh_token', refresh_token: decrypt(storedToken) })).access_token;

/** Google'daki izni geri verir. 400, iznin zaten geçersiz olduğu anlamına gelir. */
export async function revoke(storedToken: string) {
  const response = await fetch('https://oauth2.googleapis.com/revoke', {
    method: 'POST', body: new URLSearchParams({ token: decrypt(storedToken) }), signal: AbortSignal.timeout(10_000),
  });
  return response.ok || response.status === 400;
}

export async function calendarGet<T>(token: string, path: string, query: Record<string, string> = {}): Promise<T> {
  const response = await fetch(`${api}${path}?${new URLSearchParams(query)}`, {
    headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Google Calendar ${response.status}: ${(await response.text()).slice(0, 300)}`);
  return await response.json() as T;
}

type CalendarEntry = {
  id: string; summary?: string; summaryOverride?: string; backgroundColor?: string; primary?: boolean; selected?: boolean;
};

/**
 * Google Takvim'de görünür olan takvimlerin verilen günler arasındaki etkinlikleri (iki uç da dahil).
 * Google'ın tatil takvimleri atlanır; resmî ve dinî günler uygulamada zaten var.
 */
export async function readEvents(token: string, from: string, to: string) {
  const list = await calendarGet<{ items?: CalendarEntry[] }>(token, '/users/me/calendarList', { maxResults: '250' });
  const calendars = (list.items ?? [])
    .filter((item) => (item.primary || item.selected) && !item.id.endsWith('#holiday@group.v.calendar.google.com'))
    .sort((a, b) => Number(Boolean(b.primary)) - Number(Boolean(a.primary)));
  const shown = calendars.slice(0, maxCalendars);
  let pages = 0;
  let partial = calendars.length > shown.length;
  const events: CalendarEvent[] = [];
  const results = await Promise.allSettled(shown.map(async (calendar) => {
    let pageToken = '';
    do {
      if (++pages > maxPages) { partial = true; return; }
      const page = await calendarGet<{ items?: GoogleEvent[]; nextPageToken?: string }>(
        token, `/calendars/${encodeURIComponent(calendar.id)}/events`, {
          singleEvents: 'true', orderBy: 'startTime', maxResults: '1000', timeZone: 'Europe/Istanbul',
          timeMin: `${from}T00:00:00+03:00`, timeMax: `${to}T23:59:59+03:00`,
          fields: 'nextPageToken,items(id,status,summary,htmlLink,eventType,transparency,start,end,attendees(self,responseStatus))',
          ...(pageToken ? { pageToken } : {}),
        });
      for (const item of page.items ?? []) {
        const event = fromGoogle(item, {
          id: calendar.id, name: calendar.summaryOverride ?? calendar.summary ?? '', color: calendar.backgroundColor,
        });
        if (event) events.push(event);
      }
      pageToken = page.nextPageToken ?? '';
    } while (pageToken);
  }));
  const failed = results.filter((result) => result.status === 'rejected');
  failed.forEach((result) => console.error('google calendar read failed', result.reason));
  if (failed.length && failed.length === shown.length) throw new Error('Hiçbir takvim okunamadı');
  return { events, partial: partial || failed.length > 0 };
}
