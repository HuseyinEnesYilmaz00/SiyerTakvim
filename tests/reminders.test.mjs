import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isStillTimely, localDate, nextReminderAt, validTimezone } from '../lib/reminder-schedule.ts';
import { reminderMessage } from '../lib/reminder-message.ts';

const next = (time, zone, now) => nextReminderAt(time, zone, new Date(now)).toISOString();

test('later today, otherwise tomorrow', () => {
  assert.equal(next('21:30', 'Europe/Istanbul', '2026-12-29T14:00:00Z'), '2026-12-29T18:30:00.000Z');
  assert.equal(next('21:30:00', 'Europe/Istanbul', '2026-12-29T18:30:00Z'), '2026-12-30T18:30:00.000Z');
});
test('local day differs from the UTC day', () => {
  assert.equal(next('01:00', 'Europe/Istanbul', '2026-12-29T21:30:00Z'), '2026-12-29T22:00:00.000Z');
  assert.equal(next('20:00', 'America/Los_Angeles', '2026-12-30T03:00:00Z'), '2026-12-30T04:00:00.000Z');
});
test('a full year of daily sends never drifts, including across DST', () => {
  for (const zone of ['Europe/Istanbul', 'Europe/Berlin']) {
    let now = new Date('2026-12-29T14:00:00Z');
    const days = new Set();
    for (let index = 0; index < 400; index++) {
      const slot = nextReminderAt('21:30', zone, now);
      assert.equal(slot.toLocaleTimeString('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit' }), '21:30');
      days.add(localDate(slot, zone));
      now = new Date(slot.getTime() + 45_000);
    }
    assert.equal(days.size, 400);
    assert.equal(localDate(now, zone), '2028-02-01');
  }
});
test('late reminders are skipped after two hours', () => {
  assert.equal(isStillTimely('21:30', 'Europe/Istanbul', new Date('2026-12-29T18:31:00Z')), true);
  assert.equal(isStillTimely('23:30', 'Europe/Istanbul', new Date('2026-12-29T21:30:00Z')), true);
  assert.equal(isStillTimely('21:30', 'Europe/Istanbul', new Date('2026-12-30T00:00:00Z')), false);
});
test('invalid timezone falls back to Istanbul', () => {
  assert.equal(validTimezone('Mars/Base'), 'Europe/Istanbul');
  assert.equal(validTimezone('Europe/Berlin'), 'Europe/Berlin');
});
test('messages exist outside Ramadan and announce special days', () => {
  assert.equal(reminderMessage('2027-08-14').title, 'Siyer Takvim');
  assert.notEqual(reminderMessage('2027-08-14').body, reminderMessage('2027-08-15').body);
  assert.equal(reminderMessage('2027-01-04', 'Miraç Kandili').title, 'Miraç Kandili');
  assert.equal(reminderMessage('2027-01-03', undefined, 'Miraç Kandili').title, 'Yarın: Miraç Kandili');
});
