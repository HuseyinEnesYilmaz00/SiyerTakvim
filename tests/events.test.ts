import test from 'node:test';
import assert from 'node:assert/strict';
import { draftProblem, eventsOn, fromGoogle, occursOn, timeLabel, toRow, type CalendarEvent } from '../lib/events';

const event = (value: Partial<CalendarEvent>): CalendarEvent => ({
  id: value.title ?? 'x', source: 'own', title: 'x', note: '', startDate: '2027-01-31', endDate: '2027-01-31', repeat: 'none', ...value,
});
const work = { id: 'is@example.com', name: 'İş', color: '#123456' };

test('tek seferlik etkinlik yalnızca kendi günlerinde görünür', () => {
  const trip = event({ endDate: '2027-02-02' });
  assert.deepEqual(['2027-01-30', '2027-01-31', '2027-02-02', '2027-02-03'].map((day) => occursOn(trip, day)), [false, true, true, false]);
});

test('tekrarlar doğru günlere düşer', () => {
  const monthly = event({ repeat: 'monthly' });
  assert.ok(occursOn(monthly, '2027-02-28'));
  assert.ok(!occursOn(monthly, '2027-03-30'));
  assert.ok(occursOn(monthly, '2027-03-31'));
  const leap = event({ startDate: '2028-02-29', repeat: 'yearly' });
  assert.ok(occursOn(leap, '2029-02-28'));
  assert.ok(!occursOn(leap, '2032-02-28'));
  assert.ok(occursOn(leap, '2032-02-29'));
  assert.ok(!occursOn(leap, '2029-03-29'));
  const weekly = event({ repeat: 'weekly', repeatUntil: '2027-02-10' });
  assert.ok(occursOn(weekly, '2027-02-07'));
  assert.ok(!occursOn(weekly, '2027-02-08'));
  assert.ok(!occursOn(weekly, '2027-02-14'));
  assert.ok(!occursOn(weekly, '2027-01-24'));
});

test('gün içinde önce tüm gün sürenler, sonra saat sırası gelir', () => {
  const day = eventsOn([
    event({ title: 'akşam', startTime: '20:00', endTime: '21:00' }),
    event({ title: 'sabah', startTime: '08:00', endTime: '09:00' }),
    event({ title: 'tüm gün' }),
  ], '2027-01-31');
  assert.deepEqual(day.map((item) => item.title), ['tüm gün', 'sabah', 'akşam']);
});

test('eksik veya ters tarih ve saatler kaydedilmez', () => {
  assert.equal(draftProblem(event({})), '');
  assert.ok(draftProblem(event({ title: ' ' })));
  assert.ok(draftProblem(event({ startTime: '10:00', endTime: '09:00' })));
  assert.ok(draftProblem(event({ startTime: '10:00', endTime: '' })));
  assert.equal(draftProblem(event({ startTime: '22:00', endTime: '01:00', endDate: '2027-02-01' })), '');
  assert.equal(toRow(event({ repeat: 'weekly', endDate: '2027-02-05' })).end_date, '2027-01-31');
});

test('Google tüm gün etkinliğinin bitişi bir gün geri alınır', () => {
  const found = fromGoogle({ id: 'a', summary: 'Tatil', start: { date: '2027-02-28' }, end: { date: '2027-03-02' } }, work)!;
  assert.deepEqual([found.startDate, found.endDate, found.startTime], ['2027-02-28', '2027-03-01', undefined]);
});

test('Google saatleri İstanbul saatine çevrilir, gece yarısı biten etkinlik ertesi güne taşmaz', () => {
  const found = fromGoogle({ id: 'a', start: { dateTime: '2027-01-31T19:00:00Z' }, end: { dateTime: '2027-02-01T00:00:00+03:00' } }, work)!;
  assert.deepEqual([found.startDate, found.endDate], ['2027-01-31', '2027-01-31']);
  assert.equal(timeLabel(found, '2027-01-31'), '22:00 – 00:00');
});

test('iptal edilen ve reddedilen Google etkinlikleri gösterilmez', () => {
  const start = { date: '2027-02-28' };
  assert.equal(fromGoogle({ id: 'a', status: 'cancelled', start }, work), null);
  assert.equal(fromGoogle({ id: 'a', start, attendees: [{ self: true, responseStatus: 'declined' }] }, work), null);
  assert.ok(fromGoogle({ id: 'a', start, attendees: [{ responseStatus: 'declined' }] }, work));
});

test('Google anahtarı şifreli saklanır, izin dönüşü başka tarayıcıda geçmez', async () => {
  process.env.GOOGLE_CLIENT_SECRET = 'test-secret';
  const { createState, decrypt, encrypt, LinkExpired, readState } = await import('../lib/google-calendar');
  const stored = encrypt('1//refresh');
  assert.ok(!stored.includes('refresh'));
  assert.equal(decrypt(stored), '1//refresh');
  assert.throws(() => decrypt('bozuk'), LinkExpired);
  const { nonce, cookie } = createState('user-1', 0);
  assert.equal(readState(cookie, nonce, 1000), 'user-1');
  assert.equal(readState(cookie, nonce, 601_000), null);
  assert.equal(readState(cookie, 'other', 1000), null);
  assert.equal(readState(undefined, nonce, 1000), null);
  assert.equal(readState(cookie.replace('user-1', 'user-2'), nonce, 1000), null);
});
