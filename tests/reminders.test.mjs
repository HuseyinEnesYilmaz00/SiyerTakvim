import assert from 'node:assert/strict';
import { test } from 'node:test';
import { currentSlot, localDate, nextReminderAt, validTimezone } from '../lib/reminder-schedule.ts';
import { weeklySummary } from '../lib/weekly-summary.ts';
import { examMessage, reminderMessage } from '../lib/reminder-message.ts';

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
  assert.equal(currentSlot('21:30', 'Europe/Istanbul', new Date('2026-12-29T18:31:00Z')) !== null, true);
  assert.equal(currentSlot('23:30', 'Europe/Istanbul', new Date('2026-12-29T21:30:00Z')) !== null, true);
  assert.equal(currentSlot('21:30', 'Europe/Istanbul', new Date('2026-12-30T00:00:00Z')) !== null, false);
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

test('exam wishes go out the evening before, or early on the day', () => {
  const pupil = { role: 'ogrenci', examDates: ['2027-01-12', '2027-01-13'] };
  const student = { role: 'ikisi', finalsStart: '2027-01-12', examDates: null };
  const title = (exams, today, tomorrow, hour) => examMessage(exams, today, tomorrow, hour)?.title;
  assert.equal(title(pupil, '2027-01-11', '2027-01-12', 21), 'Yarın sınavın var');
  assert.equal(title(pupil, '2027-01-12', '2027-01-13', 7), 'Bugün sınavın var');
  assert.equal(title(pupil, '2027-01-13', '2027-01-14', 21), undefined);
  assert.equal(title(student, '2027-01-11', '2027-01-12', 21), 'Finallerin yarın başlıyor');
  assert.equal(title(student, '2027-01-12', '2027-01-13', 7), 'Finallerin bugün başlıyor');
  assert.equal(title({ ...pupil, role: 'calisan' }, '2027-01-11', '2027-01-12', 21), undefined);
  assert.equal(title(undefined, '2027-01-11', '2027-01-12', 21), undefined);
});
test('a holy night is still mentioned beside an exam wish', () => {
  assert.match(reminderMessage('2027-01-04', 'Miraç Kandili', undefined, { title: 'Yarın sınavın var', body: 'Dua.' }).body, /Miraç Kandili/);
});

test('the weekly summary goes out on Sunday evening', () => {
  const slot = (time, now) => currentSlot(time, 'Europe/Istanbul', new Date(now));
  // 3 January 2027 is a Sunday.
  assert.equal(slot('21:30', '2027-01-03T18:31:00Z').weekly, true);
  assert.equal(slot('21:30', '2027-01-02T18:31:00Z').weekly, false);
  // A retry after midnight still belongs to Sunday.
  assert.equal(slot('23:55', '2027-01-03T21:05:00Z').weekly, true);
  // Morning reminders keep their time and get one extra message at 20:00.
  assert.equal(slot('07:00', '2027-01-03T04:01:00Z').weekly, false);
  assert.equal(next('07:00', 'Europe/Istanbul', '2027-01-03T04:01:00Z'), '2027-01-03T17:00:00.000Z');
  assert.equal(slot('07:00', '2027-01-03T17:01:00Z').weekly, true);
  assert.equal(next('07:00', 'Europe/Istanbul', '2027-01-03T17:01:00Z'), '2027-01-04T04:00:00.000Z');
});
test('the weekly summary praises every kind of week and never mentions what was missed', () => {
  const week = (counts, notes = 0) => counts.map((count, index) => ({
    tasks: [...Array(count).fill({ done: true }), { done: false }], noted: index < notes,
  }));
  assert.match(weeklySummary(week([2, 2, 2, 2, 2, 2, 2])).body, /her güne .* 14 adım/);
  assert.match(weeklySummary(week([1, 0, 3, 1, 1, 0, 0], 2)).body, /4 güne .* 6 adım .* 2 gününü/);
  assert.match(weeklySummary(week([1, 0, 0, 1, 0, 0, 0])).body, /2 gün gönlüne/);
  assert.match(weeklySummary(week([0, 0, 0, 1, 0, 0, 0])).body, /güzel bir adım/);
  assert.match(weeklySummary(week([0, 0, 0], 1)).body, /bir gününü yazıya/);
  assert.equal(weeklySummary(week([0, 0, 0])).title, 'Yeni bir hafta başlıyor');
  assert.match(weeklySummary([{ tasks: [{ done: false, prayers: ['aksam'] }], noted: false }]).body, /güzel bir adım/);
  assert.equal(weeklySummary([]).title, 'Yeni bir hafta başlıyor');
  for (let active = 0; active <= 7; active++) for (const notes of [0, 1, 3]) {
    const { body } = weeklySummary(week([...Array(active).fill(1), ...Array(7 - active).fill(0)], notes));
    assert.doesNotMatch(body, /eksik|kaçır|yapmad|sadece|yalnızca|maalesef|%|7 gün/i);
    assert.ok(body.length < 160, body);
  }
});
