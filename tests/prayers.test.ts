import assert from 'node:assert/strict';
import { test } from 'node:test';
import { badgeStats } from '../lib/badges';
import { dayEncouragement } from '../lib/encouragement';
import { addDays, availableTasks, makePlan, type Day, type Profile, type Task } from '../lib/planner';
import { hasProgress, markTask, prayers, prayersOf, tasksShare, taskShare } from '../lib/prayers';
import { journeyRuns } from '../lib/streak';
import { weeklyAdaptation } from '../lib/weekly-adaptation';

const today = '2027-01-06';
const prayer = (patch: Partial<Task> = {}): Task =>
  ({ id: `${today}-farz_namaz`, goal: 'farz_namaz', minutes: 35, pauseInMode: true, done: false, ...patch });
const day = (date: string, tasks: Task[], patch: Partial<Day> = {}): Day =>
  ({ date, budget: 0, period: 'esnek', tasks, ...patch });

test('vakitler ayrı işaretlenir, görev beşi de tamamlanınca biter', () => {
  let task = markTask(prayer(), true, 'yatsi');
  task = markTask(task, true, 'sabah');
  assert.deepEqual(task.prayers, ['sabah', 'yatsi']);
  assert.equal(task.done, false);
  assert.equal(taskShare(task), 0.4);
  for (const item of prayers) task = markTask(task, true, item);
  assert.equal(task.done, true);
  assert.equal(markTask(task, false, 'ogle').done, false);
  assert.deepEqual(markTask(task, false).prayers, []);
  assert.deepEqual(markTask(prayer(), true).prayers, [...prayers]);
});

test('eskiden tamamlanan gün tamam kalır ve tek vakti geri alınabilir', () => {
  const old = prayer({ done: true });
  assert.deepEqual(prayersOf(old), [...prayers]);
  assert.equal(taskShare(old), 1);
  assert.equal(badgeStats([day(today, [old])], today).completedDays, 1);
  assert.deepEqual(markTask(old, false, 'ikindi').prayers, ['sabah', 'ogle', 'aksam', 'yatsi']);
});

test('diğer görevlere vakit alanı eklenmez', () => {
  const task: Task = { id: 'a', goal: 'kitap', minutes: 5, done: false };
  assert.deepEqual(markTask(task, true), { ...task, done: true });
});

test('tek vakit zinciri sürdürür ama günü tamamlamaz', () => {
  const days = [-2, -1, 0].map(offset => day(addDays(today, offset), [markTask(prayer(), true, 'aksam')]));
  assert.equal(journeyRuns(days, today).current, 3);
  const stats = badgeStats(days, today);
  assert.deepEqual([stats.activeDays, stats.completedDays, stats.completedTasks], [3, 0, 0]);
  assert.equal(tasksShare(days[0].tasks), 0.2);
  assert.doesNotMatch(dayEncouragement({ done: 0, total: 2, streak: 1, missed: 2, started: true }), /Ara vermek/);
});

test('koruma modu işaretli vakitleri korur, kalanları beklemez', () => {
  const partial = markTask(prayer(), true, 'sabah');
  assert.equal(availableTasks(day(today, [prayer()], { cyclePaused: true })).length, 0);
  const [shown] = availableTasks(day(today, [partial], { cyclePaused: true }));
  assert.equal(shown.done, true);
  assert.deepEqual(prayersOf(shown), ['sabah']);
});

test('plan yenilenirken bugünün işaretli vakitleri silinmez', () => {
  const profile = { role: 'diger', minutes: 30, busyMinutes: 0, busyDays: [], exam: false, goals: ['farz_namaz', 'kitap'], period: 'esnek' } as Profile;
  // Sürümü olmayan plan, uygulama açılınca yeniden kurulur.
  const days = makePlan(profile, addDays(today, -3), 10).map(item => item.date === today
    ? { ...item, tasks: item.tasks.map(task => task.goal === 'farz_namaz' ? markTask(task, true, 'sabah') : task) } : item);
  const kept = weeklyAdaptation(profile, days, today)!.days.find(item => item.date === today)!;
  assert.ok(kept.tasks.some(hasProgress));
});
