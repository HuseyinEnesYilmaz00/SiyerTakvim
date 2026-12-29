import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { accountStorageKeys, passwordJustEntered } from '../lib/account';
import { CONSENT_VERSION, consentState, signupConsent, type ConsentRow } from '../lib/consent';
import { buildPlanningInput } from '../lib/planning-input';

const row = (kind: ConsentRow['kind'], granted = true, version = CONSENT_VERSION): ConsentRow => ({ kind, granted, version });

test('en yeni rıza geçerlidir ve eski sürüm sayılmaz', () => {
  assert.deepEqual(consentState([]), { required: false, ai: false });
  assert.deepEqual(consentState([row('special'), row('notice')]), { required: true, ai: false });
  assert.deepEqual(consentState([row('special')]), { required: false, ai: false });
  assert.deepEqual(consentState([row('ai', false), row('ai'), row('special'), row('notice')]), { required: true, ai: false });
  assert.deepEqual(consentState([row('ai'), row('special', true, '2020-01-01'), row('notice')]), { required: false, ai: true });
});

test('kayıttaki rıza yalnızca güncel sürümde taşınır', () => {
  assert.deepEqual(signupConsent({ consent: { version: CONSENT_VERSION, ai: 'evet' } }), { version: CONSENT_VERSION, ai: false });
  assert.equal(signupConsent({ consent: { version: '2020-01-01', ai: true } }), null);
  assert.equal(signupConsent({}), null);
});

test('hesap yalnızca az önce girilen şifreyle silinir', () => {
  const now = Date.parse('2026-12-29T12:00:00Z');
  const token = (amr: unknown) => `x.${Buffer.from(JSON.stringify({ amr })).toString('base64url')}.y`;
  assert.ok(passwordJustEntered(token([{ method: 'password', timestamp: now / 1000 - 60 }]), now));
  assert.ok(!passwordJustEntered(token([{ method: 'password', timestamp: now / 1000 - 3600 }]), now));
  assert.ok(!passwordJustEntered(token([{ method: 'otp', timestamp: now / 1000 }]), now));
  assert.ok(!passwordJustEntered(token(undefined), now));
  assert.ok(!passwordJustEntered('bozuk', now));
});

test('cihazda yalnızca silinen hesabın kayıtları temizlenir', () => {
  const keys = ['siyer-tour-v1-u1', 'siyer-reminders-off-u1', 'siyer-reminders-off-u2', 'siyer-pending-registration-a@b.co',
    'siyer-pending-registration-xa@b.co', 'siyer-prayer-location-v1', 'siyer-color-mode', 'sb-x-auth-token'];
  assert.deepEqual(accountStorageKeys(keys, 'u1', 'A@b.co'),
    ['siyer-tour-v1-u1', 'siyer-reminders-off-u1', 'siyer-pending-registration-a@b.co', 'siyer-prayer-location-v1']);
});

test('kullanıcıya bağlı her tablo hesapla birlikte silinir', () => {
  const folder = new URL('../supabase/migrations/', import.meta.url);
  const references = readdirSync(folder).flatMap((file) => readFileSync(new URL(file, folder), 'utf8').split('\n'))
    .filter((line) => /references\s+auth\.users/i.test(line));
  assert.ok(references.length >= 6);
  references.forEach((line) => assert.match(line, /on delete cascade/i));
});

test('gizlilik sayfasında gönderilmez denilen bilgiler Gemini verisine girmez', () => {
  const text = JSON.stringify(buildPlanningInput({
    role: 'ogrenci', minutes: 30, busyMinutes: 30, busyDays: [], exam: false, goals: ['kuran'], period: 'esnek',
    displayName: 'GİZLİ-AD', gender: 'kadin', seriesProtectionActive: true, habits: [{ id: 'h', title: 'Yürüyüş', pauseInMode: true }],
    busyEvents: [{ id: 'e', source: 'google', title: 'GİZLİ-ETKİNLİK', note: '', startDate: '2027-01-01', endDate: '2027-01-01', repeat: 'none' }],
  }));
  assert.doesNotMatch(text, /GİZLİ|kadin|gender|pauseIn|seriesProtection/);
});
