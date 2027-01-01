import assert from 'node:assert/strict';
import test from 'node:test';
import { fastingTimes } from '../lib/fasting-times';

test('imsak, servisin 10 dakika erken Imsak alanından değil Fajr alanından alınır', () => {
  // İstanbul, 31 Aralık 2026: servisin yanıtı. Yayımlanan Diyanet vakti: imsak 06:50, akşam 17:52.
  const timings = { Imsak: '06:40', Fajr: '06:50 (+03)', Maghrib: '17:52' };
  assert.deepEqual(fastingTimes(timings), { imsak: '06:50', aksam: '17:52' });
});

test('eksik vakitte yanlış saat yerine sonuç dönmez', () => {
  assert.equal(fastingTimes(undefined), undefined);
  const withoutFajr = { Imsak: '06:40', Maghrib: '17:52' };
  assert.equal(fastingTimes(withoutFajr), undefined);
});
