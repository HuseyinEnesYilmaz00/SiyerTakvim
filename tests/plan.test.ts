import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activityCatalog, fastingGoals, type Goal } from '../lib/activity-catalog';
import { addDays, dayOffset, hijriDate, hijriLabel, isRamadan, mondayOf, nextHijriMonthStart, ramadanStartFor, weekdayOf } from '../lib/hijri';
import { specialDayFor } from '../lib/special-days';
import {
  availableTasks, avoidBusyHours, lightenableTask, lightenDay, makePlan, markEditedDays, mergePlan, PLAN_DAYS, PLAN_VERSION, taskAmount, unplacedTitles,
  type Day, type Profile,
} from '../lib/planner';
import { busySpans, examPhase, overlaps, toMinutes, worshipWindow } from '../lib/availability';
import { buildPlanningInput } from '../lib/planning-input';
import { buildRuleStrategy } from '../lib/plan-strategy';
import type { CalendarEvent } from '../lib/events';
import { streakLength } from '../lib/streak';
import { weeklyAdaptation } from '../lib/weekly-adaptation';

function profileWith(patch: Partial<Profile>): Profile {
  const profile: Profile = {
    role: 'diger', minutes: 30, busyMinutes: 30, busyDays: [], exam: false, goals: ['kuran'], period: 'esnek',
    currentRoutine: 'duzenli', intention: 'devam', planVersion: PLAN_VERSION, ...patch,
  };
  return { ...profile, strategy: buildRuleStrategy(buildPlanningInput(profile)) };
}
const everyDay = (start: string, end: string) => [0, 1, 2, 3, 4, 5, 6].map(weekday => ({ weekday, start, end }));
const goalsOn = (day: Day) => day.tasks.map(task => task.goal);
const complete = (days: Day[], when: (date: string) => boolean) => days.map(day =>
  when(day.date) ? { ...day, tasks: day.tasks.map(task => ({ ...task, done: true })) } : day);

test('dinî günler yayımlanmış 2026–2027 listesiyle aynı', () => {
  // https://sorularlaislamiyet.com/node/445964
  const published: Record<string, string> = {
    '2026-12-10': 'Üç Ayların Başlangıcı · Regaib Kandili', '2027-01-04': 'Miraç Kandili', '2027-01-22': 'Berat Kandili',
    '2027-02-08': 'Ramazan Başlangıcı', '2027-03-05': 'Kadir Gecesi', '2027-03-08': 'Arefe Günü',
    '2027-03-09': 'Ramazan Bayramı 1. Gün', '2027-03-10': 'Ramazan Bayramı 2. Gün', '2027-03-11': 'Ramazan Bayramı 3. Gün',
    '2027-05-15': 'Arefe Günü', '2027-05-16': 'Kurban Bayramı 1. Gün', '2027-05-17': 'Kurban Bayramı 2. Gün',
    '2027-05-18': 'Kurban Bayramı 3. Gün', '2027-05-19': 'Kurban Bayramı 4. Gün', '2027-06-06': 'Hicrî Yılbaşı',
    '2027-06-15': 'Aşure Günü', '2027-08-13': 'Mevlid Kandili', '2027-11-29': 'Üç Ayların Başlangıcı',
    '2027-12-02': 'Regaib Kandili', '2027-12-24': 'Miraç Kandili',
  };
  const found: Record<string, string> = {};
  for (let date = '2026-12-10'; date <= '2027-12-24'; date = addDays(date, 1)) {
    const special = specialDayFor(date);
    if (special) found[date] = special.title;
  }
  assert.deepEqual(found, published);
});

test('Hicrî aylar yıl boyunca kesintisiz ilerler', () => {
  assert.equal(hijriLabel('2026-12-29'), '20 Recep 1448');
  let start = '2026-12-10';
  for (let index = 0; index < 24; index++) {
    const next = nextHijriMonthStart(start);
    assert.equal(hijriDate(next).day, 1);
    assert.ok([29, 30].includes(dayOffset(next, start)));
    start = next;
  }
  assert.equal(ramadanStartFor('2027-02-20'), '2027-02-08');
  assert.equal(ramadanStartFor('2027-03-09'), '2028-01-28');
});

test('plan yılın her gününde kurulabilir ve denetimden geçer', () => {
  const profile = profileWith({ goals: ['farz_namaz', 'kuran', 'teheccud', 'sohbet', 'tefsir', 'pazartesi_persembe_orucu'] });
  for (let offset = 0; offset < 365; offset++) {
    const days = makePlan(profile, addDays('2026-12-29', offset));
    assert.equal(days.length, PLAN_DAYS);
    assert.deepEqual(unplacedTitles(profile, days), []);
  }
});

test('haftalık hedefler ve kişisel alışkanlıklar tam istenen sıklıkta', () => {
  for (let frequency = 1; frequency <= 7; frequency++) {
    const profile = profileWith({
      goals: ['duha', 'teheccud', 'tefsir', 'kehf', 'pazartesi_persembe_orucu'],
      targets: { duha: { unit: 'completion', amount: 1, frequencyPerWeek: frequency } },
      habits: [{ id: 'h', title: 'Yürüyüş', pauseInMode: false, target: { unit: 'completion', amount: 1, frequencyPerWeek: frequency } }],
    });
    const days = makePlan(profile, '2027-01-04');
    for (let week = 0; week < 8; week++) {
      const part = days.slice(week * 7, week * 7 + 7);
      for (const goal of ['duha', 'habit']) {
        assert.equal(part.filter(day => (goalsOn(day) as string[]).includes(goal)).length, frequency, `${goal} ${frequency}`);
      }
    }
  }
});

test('nafile oruç Ramazan ve bayram günlerine düşmez, Ramazan orucu her gün eklenir', () => {
  const profile = profileWith({ goals: ['pazartesi_persembe_orucu', 'eyyami_biyd_orucu'] });
  const days = makePlan(profile, '2027-01-01', 365);
  for (const day of days) {
    const goals = goalsOn(day);
    const voluntary = goals.filter(goal => fastingGoals.includes(goal) && goal !== 'ramazan_orucu');
    assert.equal(goals.includes('ramazan_orucu'), isRamadan(day.date), day.date);
    if (isRamadan(day.date) || specialDayFor(day.date)?.title === 'Ramazan Bayramı 1. Gün' ||
      specialDayFor(day.date)?.title.startsWith('Kurban')) assert.deepEqual(voluntary, [], day.date);
  }
  const without = makePlan({ ...profile, ramadanFast: false }, '2027-02-08', 29);
  assert.ok(without.every(day => !goalsOn(day).includes('ramazan_orucu')));
});

test('dolu saatler görevleri boş vakitlere ve boş günlere kaydırır', () => {
  const free = makePlan(profileWith({ goals: ['kitap'], period: 'sabah' }), '2027-01-04', 7);
  assert.ok(free.every(day => day.tasks[0].period === 'sabah'));
  const busy = makePlan(profileWith({ goals: ['kitap'], period: 'sabah', commitments: everyDay('07:00', '18:30') }), '2027-01-04', 7);
  assert.ok(busy.every(day => day.tasks[0].period === 'aksam' && day.tasks[0].startTime === '18:30'));

  const weekdaysFull = [1, 2, 3, 4, 5].map(weekday => ({ weekday, start: '07:30', end: '22:00' }));
  const weekly = makePlan(profileWith({ goals: ['sohbet'], commitments: weekdaysFull }), '2027-01-04', 7);
  const day = weekly.find(item => goalsOn(item).includes('sohbet'))!;
  assert.ok([0, 6].includes(weekdayOf(day.date)));
});

test('çok dolu günde plan küçülür ama boş kalmaz', () => {
  const goals: Goal[] = ['kuran', 'kitap', 'istigfar'];
  const targets = { kuran: { unit: 'pages' as const, amount: 10 }, kitap: { unit: 'pages' as const, amount: 20 } };
  const total = (days: Day[]) => days[0].tasks.reduce((sum, task) => sum + task.minutes, 0);
  const free = makePlan(profileWith({ goals, targets }), '2027-01-04', 1);
  const busy = makePlan(profileWith({ goals, targets, commitments: everyDay('07:30', '21:30') }), '2027-01-04', 1);
  assert.ok(total(busy) < total(free));
  assert.ok(busy[0].tasks.length >= 1);
});

test('final dönemindeki haftalık görev sınavsız güne konur', () => {
  const profile = profileWith({ role: 'ogrenci', goals: ['sohbet'], finalsStart: '2027-01-04', finalsEnd: '2027-01-08' });
  const day = makePlan(profile, '2027-01-04', 7).find(item => goalsOn(item).includes('sohbet'))!;
  assert.ok(day.date > '2027-01-08');
});

test('kusursuz kullanıcıda bile ibadet çoğalmaz ve hedef aşılmaz', () => {
  for (const intention of ['basla', 'devam', 'gelistir'] as const) {
    let profile = profileWith({ intention, currentRoutine: 'yeni', goals: ['farz_namaz', 'kuran', 'mulk', 'kehf', 'istigfar', 'su', 'duha'] });
    let days = makePlan(profile, '2027-01-04');
    profile = { ...profile, rampStart: '2027-01-04' };
    for (let offset = 0; offset < 200; offset++) {
      const today = addDays('2027-01-04', offset);
      const adapted = weeklyAdaptation(profile, days, today);
      if (adapted) ({ profile, days } = adapted);
      days = complete(days, date => date === today);
      for (const task of days.find(day => day.date === today)!.tasks) {
        const target = activityCatalog[task.goal as Goal].defaultTarget as { amount: number };
        const ceiling = intention === 'gelistir' && ['kuran', 'istigfar'].includes(task.goal) ? 1.5 : 1;
        assert.ok(task.targetAmount! <= target.amount * ceiling, `${intention} ${today} ${task.goal} ${task.targetAmount}`);
      }
    }
    const last = days.find(day => day.date === addDays('2027-01-04', 199))!;
    assert.ok(last.tasks.filter(task => task.period !== 'gun_boyu').length <= 5);
  }
});

test('tek hedefi olan kusursuz kullanıcı hedefine ulaşır', () => {
  for (const intention of ['basla', 'devam', 'gelistir'] as const) {
    let profile = profileWith({ intention, currentRoutine: 'yeni', goals: ['istigfar'], rampStart: '2027-01-04' });
    let days = makePlan(profile, '2027-01-04');
    for (let offset = 0; offset < 200; offset++) {
      const today = addDays('2027-01-04', offset);
      const adapted = weeklyAdaptation(profile, days, today);
      if (adapted) ({ profile, days } = adapted);
      days = complete(days, date => date === today);
    }
    const last = days.find(day => day.date === addDays('2027-01-04', 199))!;
    assert.equal(last.tasks.find(task => task.goal === 'istigfar')!.targetAmount, intention === 'gelistir' ? 150 : 100);
  }
});

test('plan aylar boyunca kendiliğinden uzar ve boş gün bırakmaz', () => {
  let profile: Profile = profileWith({ rampStart: '2026-12-29' });
  let days = makePlan(profile, '2026-12-29');
  for (let offset = 0; offset < 400; offset += 3) {
    const today = addDays('2026-12-29', offset);
    const adapted = weeklyAdaptation(profile, days, today);
    if (adapted) ({ profile, days } = adapted);
    assert.equal(weeklyAdaptation(profile, days, today), null, 'ikinci çağrı değişiklik üretmemeli');
    days = complete(days, date => date <= today);
    assert.ok(days.at(-1)!.date >= addDays(today, 28));
  }
  days.forEach((day, index) => index && assert.equal(day.date, addDays(days[index - 1].date, 1)));
});

test('yeni onaylanan plan aynı gün yeniden kurulmaz', () => {
  const profile = profileWith({ rampStart: '2026-12-29' });
  assert.equal(weeklyAdaptation(profile, makePlan(profile, '2026-12-29'), '2026-12-29'), null);
});

test('elle yapılan değişiklikler, taşınan görevler ve notlar haftalık yenilemede kalır', () => {
  const profile = profileWith({ rampStart: '2027-01-04', goals: ['kuran', 'kitap'], targets: { kitap: { unit: 'pages', amount: 5 } } });
  const original = makePlan(profile, '2027-01-04');
  let days = markEditedDays(original, original.map(day => day.date === '2027-01-13'
    ? { ...day, tasks: [{ ...day.tasks[0], title: 'Benim görevim' }] } : day));
  assert.equal(days.filter(day => day.edited).length, 1);
  days = lightenDay(profile, days, '2027-01-10')!;
  days = days.map(day => day.date === '2027-01-11'
    ? { ...day, reflection: { mood: 'iyi' as const, text: 'not', sealedAt: '' } } : day);
  const carried = days.find(day => day.date === '2027-01-12');
  const next = weeklyAdaptation(profile, days, '2027-01-11')!;
  assert.ok(next.review);
  const on = (date: string) => next.days.find(day => day.date === date)!;
  assert.equal(on('2027-01-13').tasks[0].title, 'Benim görevim');
  assert.deepEqual(on('2027-01-12'), carried);
  assert.equal(on('2027-01-11').reflection?.text, 'not');
});

test('yeniden oluşturma değişiklikleri bırakır, günün notunu korur', () => {
  const profile = profileWith({});
  const fresh = makePlan(profile, '2027-01-04', 7);
  const old = fresh.map(day => ({ ...day, edited: true, tasks: [], reflection: { mood: 'iyi' as const, text: 'not', sealedAt: '' } }));
  const merged = mergePlan(old, fresh, false);
  assert.ok(merged.every((day, index) => day.reflection && day.tasks.length === fresh[index].tasks.length));
});

const minutesOf = (day: Day) => day.tasks.filter(task => task.period !== 'gun_boyu').reduce((sum, task) => sum + task.minutes, 0);

test('hafifletme günü azaltır, sonraki günleri ağırlaştırmaz ve zinciri sürdürür', () => {
  for (const intention of ['basla', 'devam', 'gelistir'] as const) {
    const profile = profileWith({
      role: 'ogrenci', intention, goals: ['farz_namaz', 'kuran', 'kitap', 'istigfar', 'su', 'egzersiz', 'sohbet'], examDates: ['2027-01-08'],
    });
    const days = makePlan(profile, '2027-01-04');
    const cap = { basla: 20, devam: 30, gelistir: 40 }[intention];
    for (const day of days.slice(0, 28)) {
      assert.ok(availableTasks(day).some(lightenableTask), day.date);
      const next = lightenDay(profile, days, day.date)!;
      const after = next.find(item => item.date === day.date)!;
      assert.ok(minutesOf(after) < minutesOf(day), day.date);
      assert.equal(after.tasks.find(task => task.goal === 'su')?.targetAmount, day.tasks.find(task => task.goal === 'su')?.targetAmount);
      assert.equal(lightenDay(profile, next, day.date), undefined);
      for (const later of next.filter(item => item.date > day.date)) {
        const before = days.find(item => item.date === later.date)!;
        assert.ok(minutesOf(later) <= Math.max(cap, minutesOf(before)), `${intention} ${later.date}`);
        if (examPhase(profile, later.date) === 'exam') assert.deepEqual(later, before);
      }
      const oneDone = next.map(item => item.date === day.date
        ? { ...item, tasks: item.tasks.map((task, index) => ({ ...task, done: index === 0 })) } : item).filter(item => item.date >= day.date);
      assert.equal(streakLength(oneDone, day.date), 1);
    }
  }
});

test('hafifletilen miktar yeri olan günlere eklenir', () => {
  const profile = profileWith({ goals: ['kitap'], targets: { kitap: { unit: 'pages', amount: 5 } } });
  const days = makePlan(profile, '2027-01-04');
  const pages = (list: Day[]) => list.flatMap(day => day.tasks).reduce((sum, task) => sum + (task.targetAmount ?? 0), 0);
  assert.equal(pages(lightenDay(profile, days, '2027-01-05')!), pages(days));
});

const eventWith = (patch: Partial<CalendarEvent>): CalendarEvent => ({
  id: 'e', source: 'own', title: 'Toplantı', note: '', startDate: '2027-01-05', endDate: '2027-01-05', repeat: 'none',
  startTime: '17:00', endTime: '19:00', ...patch,
});

test('takvimdeki saatli etkinlikler dolu saat sayılır', () => {
  const spans = (event: CalendarEvent, date: string) => busySpans(profileWith({ busyEvents: [event] }), date);
  assert.deepEqual(spans(eventWith({}), '2027-01-05'), [[1020, 1140]]);
  assert.deepEqual(spans(eventWith({ repeat: 'weekly' }), '2027-01-12'), [[1020, 1140]]);
  assert.deepEqual(spans(eventWith({ endDate: '2027-01-07' }), '2027-01-06'), [[0, 1440]]);
  assert.deepEqual(spans(eventWith({ endDate: '2027-01-07' }), '2027-01-07'), [[0, 1140]]);
  assert.deepEqual(spans(eventWith({ source: 'google', startTime: '22:00', endTime: '00:00' }), '2027-01-05'), [[1320, 1440]]);
  assert.deepEqual(spans(eventWith({ startTime: undefined, endTime: undefined }), '2027-01-05'), []);
  assert.deepEqual(spans(eventWith({ source: 'google', free: true }), '2027-01-05'), []);
});

test('sonradan eklenen etkinliğin saatleri boşaltılır, gerisi değişmez', () => {
  const plain = profileWith({ goals: ['farz_namaz', 'kuran', 'kitap', 'vakia', 'mulk', 'evvabin'], period: 'aksam' });
  const days = makePlan(plain, '2027-01-04');
  const profile = { ...plain, busyEvents: [eventWith({ repeat: 'weekly' })] };
  assertOutsideBusy(profile, makePlan(profile, '2027-01-04'));
  const result = avoidBusyHours(profile, days, '2027-01-04')!;
  assertOutsideBusy(profile, result.days);
  assert.ok(result.moved > 0);
  assert.equal(avoidBusyHours(profile, result.days, '2027-01-04'), undefined);
  for (const [index, day] of result.days.entries()) if (weekdayOf(day.date) !== 2) assert.equal(day, days[index]);
  // Tamamlanan ve saati geçmiş görevler yerinde kalır; bugün için geçmiş bir saat önerilmez.
  const done = days.map(day => ({ ...day, tasks: day.tasks.map(task => ({ ...task, done: true })) }));
  assert.equal(avoidBusyHours(profile, done, '2027-01-04'), undefined);
  const late = avoidBusyHours(profile, days, '2027-01-05', 17 * 60)!.days.find(day => day.date === '2027-01-05')!;
  const before = days.find(day => day.date === '2027-01-05')!;
  for (const task of late.tasks) {
    if (task.startTime && task.startTime !== before.tasks.find(item => item.id === task.id)?.startTime) assert.ok(task.startTime >= '19:00');
  }
  const full = { ...plain, busyEvents: [eventWith({ startTime: '00:00', endTime: '23:59' })] };
  assert.ok(avoidBusyHours(full, days, '2027-01-04')!.dropped.length);
});

test('haftalarca girmeyen kullanıcı bugünden hafif bir planla devam eder', () => {
  const profile = profileWith({ rampStart: '2026-12-29', goals: ['kuran', 'istigfar'] });
  const days = complete(makePlan(profile, '2026-12-29'), date => date <= '2027-01-05');
  for (const today of ['2027-02-03', '2027-06-01']) {
    const back = weeklyAdaptation(profile, days, today)!;
    assert.equal(back.review?.action, 'restart');
    assert.equal(back.profile.rampStart, today);
    assert.ok(back.days.some(day => day.date === today && day.tasks.length));
    assert.equal(back.days.filter(day => day.tasks.some(task => task.done)).length, 8);
    assert.equal(weeklyAdaptation(back.profile, back.days, today), null);
    assert.notEqual(weeklyAdaptation(back.profile, back.days, addDays(mondayOf(today), 7))?.review?.action, 'restart');
  }
});

test('eski motorla kaydedilmiş plan bir kez yenilenir', () => {
  const profile: Profile = { ...profileWith({ goals: ['kuran', 'mulk'], rampStart: '2026-12-10' }), planVersion: undefined, adaptiveLoad: 2.5,
    weeklyReviews: [{ weekStart: '2026-12-24', previousWeekStart: '2026-12-17', completedTasks: 1, totalTasks: 1, activeDays: 1,
      scheduledDays: 1, completionRate: 1, consistencyRate: 1, score: 1, action: 'increase', loadFactor: 2.5 }] };
  const days = complete(makePlan(profile, '2026-12-10', 89), date => date < '2026-12-29')
    .map(day => ({ ...day, tasks: day.tasks.map(task => task.goal === 'mulk' ? { ...task, targetAmount: 3 } : task) }));
  const next = weeklyAdaptation(profile, days, '2026-12-29')!;
  assert.equal(next.review, undefined);
  assert.equal(next.profile.adaptiveLoad, 1);
  assert.ok(next.days.filter(day => day.date >= '2026-12-29').every(day => day.tasks.every(task => task.goal !== 'mulk' || task.targetAmount === 1)));
  assert.deepEqual(next.days.filter(day => day.date < '2026-12-29'), days.filter(day => day.date < '2026-12-29'));
  assert.equal(weeklyAdaptation(next.profile, next.days, '2026-12-29'), null);
});

test('seri yıl sınırlarına takılmaz', () => {
  const days = complete(makePlan(profileWith({}), '2027-03-01', 40), () => true);
  assert.equal(streakLength(days, '2027-04-09'), 40);
});

/** Saatli görevler dolu saate değmez; saati gösterilmeyen nafileler de dolu saate denk gelmez. */
function assertOutsideBusy(profile: Profile, days: Day[]) {
  for (const day of days) {
    const busy = busySpans(profile, day.date);
    for (const task of day.tasks) {
      if (task.startTime) {
        const start = toMinutes(task.startTime);
        assert.ok(!overlaps(busy, [start, start + task.minutes]), `${day.date} ${task.goal} ${task.startTime}`);
      } else if (task.goal === 'evvabin' || task.goal === 'teheccud') {
        assert.ok(!overlaps(busy, worshipWindow(task.goal, day.date)!), `${day.date} ${task.goal}`);
      } else {
        assert.ok(['farz_namaz', 'su', 'duha', 'erken_yatma', ...fastingGoals].includes(task.goal), `${task.goal} saatsiz`);
      }
    }
  }
}

test('salı 17–19 doluysa o saatlere hiçbir görev konmaz', () => {
  const goals = (Object.keys(activityCatalog) as Goal[]).filter(goal => goal !== 'ramazan_orucu');
  const commitments = [{ weekday: 2, start: '17:00', end: '19:00' }];
  for (const period of ['sabah', 'ogle', 'aksam', 'esnek'] as const) {
    const profile = profileWith({ goals, period, commitments });
    const days = makePlan(profile, '2027-01-04', 365);
    assertOutsideBusy(profile, days);
    assert.ok(days.some(day => weekdayOf(day.date) === 2 && day.tasks.some(task => task.startTime)));
  }
});

test('rastgele dolu saatlerde ve her Gemini önerisinde de dolu saatlere görev konmaz', () => {
  let seed = 7;
  const random = (limit: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % limit; };
  const clock = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
  const all = (Object.keys(activityCatalog) as Goal[]).filter(goal => goal !== 'ramazan_orucu');
  for (let run = 0; run < 150; run++) {
    const blocks = () => Array.from({ length: random(8) }, () => {
      const start = random(1300); return { weekday: random(7), start: clock(start), end: clock(Math.min(1439, start + 15 + random(500))) };
    });
    const goals = all.filter(() => random(2));
    const profile = profileWith({
      role: 'ikisi', goals, classes: blocks(), workHours: blocks(), commitments: blocks(),
      sleepTime: clock(random(1440)), wakeTime: clock(300 + random(300)),
      intention: (['basla', 'devam', 'gelistir'] as const)[random(3)],
      habits: [{ id: 'h', title: 'Yürüyüş', pauseInMode: false, target: { unit: 'minutes', amount: 5 + random(60), frequencyPerWeek: 1 + random(7) } }],
    });
    profile.strategy = { source: 'ai', summary: '', activities: goals.map(id => ({
      id, priority: 1 + random(100), startingPercent: 1, weeklyIncreasePercent: 0.25,
    })) };
    const days = makePlan(profile, addDays('2027-01-01', random(365)), 28);
    assertOutsideBusy(profile, days);
    const lightened = lightenDay(profile, days, days[0].date);
    if (lightened) assertOutsideBusy(profile, lightened);
  }
});

test('plan varsayılan olarak hafiftir', () => {
  const goals: Goal[] = ['farz_namaz', 'kuran', 'kitap', 'vakia', 'mulk', 'delail', 'istigfar', 'su', 'tefsir', 'sohbet', 'egzersiz', 'duha'];
  const days = makePlan(profileWith({ goals }), '2027-01-04');
  const countable = (day: Day) => day.tasks.filter(task => task.period !== 'gun_boyu');
  for (const day of days) assert.ok(countable(day).length <= 5, `${day.date} ${countable(day).length}`);
  const average = days.reduce((sum, day) => sum + countable(day).reduce((total, task) => total + task.minutes, 0), 0) / days.length;
  assert.ok(average <= 40, String(average));
  // Sıra paylaşılsa da seçilen hiçbir hedef unutulmaz.
  assert.deepEqual(unplacedTitles(profileWith({ goals }), days), []);
});

test('akademik takvim sınav günlerini ve final dönemini boşaltır', () => {
  const goals: Goal[] = ['farz_namaz', 'kuran', 'kitap', 'vakia', 'mulk', 'sohbet', 'egzersiz', 'kehf'];
  const profile = profileWith({
    role: 'ogrenci', goals, examDates: ['2027-03-24'], finalsStart: '2027-01-11', finalsEnd: '2027-01-22', termEnd: '2027-01-22',
    classes: [{ weekday: 1, start: '09:00', end: '17:00' }],
  });
  const days = makePlan(profile, '2026-12-28', 100);
  for (const date of ['2027-01-10', '2027-01-11', '2027-01-22', '2027-03-23', '2027-03-24']) assert.equal(examPhase(profile, date), 'exam', date);
  assert.equal(examPhase(profile, '2027-01-05'), 'prep');
  assert.equal(examPhase(profile, '2027-01-23'), undefined);
  const load = (day: Day) => day.tasks.filter(task => task.period !== 'gun_boyu').reduce((sum, task) => sum + task.minutes, 0);
  for (const day of days.filter(item => examPhase(profile, item.date) === 'exam')) {
    assert.ok(load(day) <= 10, `${day.date} ${load(day)}`);
    assert.ok(!day.tasks.some(task => ['sohbet', 'egzersiz', 'kehf'].includes(task.goal)));
    assert.ok(goalsOn(day).includes('farz_namaz'));
  }
  assert.ok(busySpans(profile, '2027-01-18').length && !busySpans(profile, '2027-01-25').length);
  assert.ok(days.filter(day => day.date >= '2027-01-25' && day.date <= '2027-01-31').some(day => goalsOn(day).includes('sohbet')));
});

test('önerilen saat görev satırında görünür', () => {
  const [day] = makePlan(profileWith({ goals: ['kitap'], period: 'aksam' }), '2027-01-04', 1);
  assert.match(taskAmount(day.tasks[0]), /^18:00 · /);
});
