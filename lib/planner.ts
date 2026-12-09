import { activityCatalog, targetUnitLabels, type ActivityTarget, type Goal, type TargetUnit } from './activity-catalog';

export const catalog = activityCatalog;
export type { Goal } from './activity-catalog';
export const weekdays = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const periods = { sabah: 'Sabah', ogle: 'Öğle', aksam: 'Akşam', esnek: 'Esnek' } as const;
export type ActivityStrategy = {
  id: Goal;
  /** Gemini sadece sıralama, başlangıç yoğunluğu ve artış önerir. */
  priority: number;
  startingPercent: number;
  weeklyIncreasePercent: number;
};
export type PlanStrategy = { source: 'rules' | 'ai'; summary: string; activities: ActivityStrategy[] };
export type WeeklyReview = {
  weekStart: string;
  previousWeekStart: string;
  completedTasks: number;
  totalTasks: number;
  activeDays: number;
  scheduledDays: number;
  completionRate: number;
  consistencyRate: number;
  score: number;
  action: 'increase' | 'maintain' | 'ease';
  loadFactor: number;
};
export type TimeBlock = { weekday: number; start: string; end: string };
export type Habit = { id: string; title: string; pauseInMode: boolean; target?: ActivityTarget };
export type Profile = {
  displayName?: string;
  rampStart?: string;
  gender?: 'kadin' | 'erkek' | 'belirtmem';
  education?: 'universite' | 'lise' | 'diger';
  finalsStart?: string;
  finalsEnd?: string;
  termEnd?: string;
  classes?: TimeBlock[];
  workHours?: TimeBlock[];
  workPattern?: 'duzenli' | 'vardiyali' | 'degisken';
  sleepTime?: string;
  wakeTime?: string;
  commitments?: TimeBlock[];
  examDates?: string[];
  habits?: Habit[];
  currentRoutine?: 'yeni' | 'ara-sira' | 'duzenli';
  intention?: 'basla' | 'devam' | 'gelistir';
  role: 'ogrenci' | 'calisan' | 'ikisi' | 'diger';
  minutes: number;
  busyMinutes: number;
  busyDays: number[];
  exam: boolean;
  goals: Goal[];
  targets?: Partial<Record<Goal, ActivityTarget>>;
  strategy?: PlanStrategy;
  weeklyReviews?: WeeklyReview[];
  adaptiveLoad?: number;
  seriesProtectionActive?: boolean;
  period: keyof typeof periods;
};
export type Task = {
  id: string;
  goal: Goal | 'habit';
  title?: string;
  minutes: number;
  pages?: number;
  targetAmount?: number;
  targetUnit?: TargetUnit;
  targetTime?: string;
  pauseInMode?: boolean;
  period?: 'sabah' | 'ogle' | 'aksam' | 'gun_boyu';
  loadPoints?: number;
  done: boolean;
};
export type Day = {
  date: string;
  budget: number;
  period: Profile['period'];
  startTime?: string;
  tasks: Task[];
  cyclePaused?: boolean;
  lightened?: boolean;
  reflection?: {
    mood: 'huzurlu' | 'iyi' | 'yorgun' | 'zor';
    text: string;
    sealedAt: string;
  };
};
export const dateKey = (date: Date) => date.toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
export const dayDate = (key: string) => new Date(key + 'T12:00:00+03:00');

// Recep follows the 2026 Diyanet listing. Later boundaries use Umm al-Qura.
export const season = [
  { name: 'Recep', start: '2026-12-10' },
  { name: 'Şaban', start: '2027-01-09' },
  { name: 'Ramazan', start: '2027-02-08' },
] as const;
export const seasonEnd = '2027-03-09';
export const seasonStart = season[0].start;
export const dayOffset = (date: string, start: string) =>
  Math.round((dayDate(date).getTime() - dayDate(start).getTime()) / 86_400_000);
export const addDays = (key: string, amount: number) => {
  const date = dayDate(key);
  date.setUTCDate(date.getUTCDate() + amount);
  return dateKey(date);
};
export function seasonMonth(key: string) {
  return key >= season[2].start ? 2 : key >= season[1].start ? 1 : 0;
}
export function hijriLabel(key: string) {
  const month = season[seasonMonth(key)];
  return `${dayOffset(key, month.start) + 1} ${month.name} 1448`;
}

const windows = { sabah: [420, 720], ogle: [720, 1080], aksam: [1080, 1320] } as const;
type ScheduledPeriod = keyof typeof windows;

function findSlot(blocks: TimeBlock[], period: ScheduledPeriod, budget: number) {
  const [start, end] = windows[period];
  let candidate: number = start;
  const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  for (const block of [...blocks].sort((a, b) => a.start.localeCompare(b.start))) {
    if (candidate + budget <= toMinutes(block.start)) break;
    candidate = Math.max(candidate, toMinutes(block.end));
  }
  return candidate + budget <= end ? candidate : undefined;
}

function blocksOn(profile: Profile, date: string) {
  const student = profile.role === 'ogrenci' || profile.role === 'ikisi';
  const worker = profile.role === 'calisan' || profile.role === 'ikisi';
  const classes = student && (!profile.termEnd || date <= profile.termEnd) ? profile.classes ?? [] : [];
  const work = worker ? profile.workHours ?? [] : [];
  return [...classes, ...work, ...(profile.commitments ?? [])].filter(block => block.weekday === dayDate(date).getUTCDay());
}

function schedule(profile: Profile, date: string, budget: number): Pick<Day, 'period' | 'startTime' | 'budget'> {
  const blocks = blocksOn(profile, date);
  if (!budget || !blocks.length) return { period: profile.period, budget };
  const periods: ScheduledPeriod[] = ['sabah', 'ogle', 'aksam'];
  if (profile.period !== 'esnek') {
    periods.splice(periods.indexOf(profile.period), 1);
    periods.unshift(profile.period);
  }
  for (const period of periods) {
    const minute = findSlot(blocks, period, budget);
    if (minute === undefined) continue;
    const startTime = [Math.floor(minute / 60), minute % 60].map(value => String(value).padStart(2, '0')).join(':');
    return { period, budget, startTime };
  }
  return { period: profile.period, budget: 0 };
}

export function makePlan(profile: Profile, start = dateKey(new Date()), length = 7): Day[] {
  const first = start < seasonStart ? seasonStart : start;
  const rampStart = profile.rampStart ?? first;
  const countDays = Math.max(0, Math.min(length, dayOffset(seasonEnd, first)));
  const strategies = new Map(profile.strategy?.activities.map(item => [item.id, item]) ?? []);
  const flexiblePeriods = ['sabah', 'ogle', 'aksam'] as const;

  const days = Array.from({ length: countDays }, (_, index) => {
    const date = addDays(first, index);
    const weekday = dayDate(date).getUTCDay();
    const student = profile.role === 'ogrenci' || profile.role === 'ikisi';
    const examDate = student && profile.examDates?.includes(date);
    const finals = student && profile.finalsStart && profile.finalsEnd &&
      date >= profile.finalsStart && date <= profile.finalsEnd;
    const busy = examDate || finals || profile.exam || profile.busyDays.includes(weekday);
    const level = Math.floor(Math.max(0, dayOffset(date, rampStart)) / 7);
    const hijriDay = dayOffset(date, season[seasonMonth(date)].start) + 1;
    const mondayIndex = (weekday + 6) % 7;
    const weeklySlot = (frequency: number, offset: number) => {
      const safeFrequency = Math.max(1, Math.min(7, frequency));
      const positions = Array.from({ length: safeFrequency }, (_, slot) => Math.floor(slot * 7 / safeFrequency));
      return positions.includes((mondayIndex + offset) % 7);
    };
    const eligibleGoals = profile.goals.filter((goal, goalIndex) => {
      const definition = catalog[goal];
      const target: ActivityTarget = profile.targets?.[goal] ?? definition.defaultTarget;
      if (definition.cadence === 'fixed-weekdays') return (target.weekdays ?? [1, 4]).includes(weekday);
      if (definition.cadence === 'hijri-days') return [13, 14, 15].includes(hijriDay);
      if (definition.cadence === 'daily') return true;
      return weeklySlot(target.frequencyPerWeek ?? definition.defaultTarget.frequencyPerWeek ?? 1, goalIndex % 7);
    });
    const eligibleHabits = (profile.habits ?? []).filter((habit, habitIndex) =>
      weeklySlot(habit.target?.frequencyPerWeek ?? 3, (eligibleGoals.length + habitIndex) % 7));
    const items: (Goal | Habit)[] = [
      ...eligibleGoals.sort((a, b) => (strategies.get(b)?.priority ?? 50) - (strategies.get(a)?.priority ?? 50)),
      ...eligibleHabits,
    ];
    const tasks = items.map((item, itemIndex): Task => {
      if (typeof item !== 'string') return {
        id: date + '-' + item.id, goal: 'habit', title: item.title,
        minutes: item.target?.unit === 'minutes' ? item.target.amount ?? 10 : 10,
        loadPoints: item.target?.unit === 'minutes' ? item.target.amount ?? 10 : 8,
        period: profile.period === 'esnek' ? flexiblePeriods[itemIndex % 3] : profile.period,
        pauseInMode: item.pauseInMode,
        targetAmount: item.target?.amount, targetUnit: item.target?.unit, targetTime: item.target?.time, done: false,
      };
      const target: ActivityTarget = profile.targets?.[item] ?? catalog[item].defaultTarget;
      const strategy = strategies.get(item);
      const targetPercent = item === 'farz_namaz' ? 1 : strategy
        ? Math.min(2.5, (strategy.startingPercent + strategy.weeklyIncreasePercent * level) * (profile.adaptiveLoad ?? 1))
        : profile.adaptiveLoad ?? 1;
      const busyFactor = busy && !['farz_namaz', 'mulk', 'vakia', 'kehf'].includes(item) ? 0.75 : 1;
      const targetAmount = item === 'farz_namaz' ? 5 : target.amount === undefined
        ? undefined : Math.max(1, Math.round(target.amount * targetPercent * busyFactor));
      const amountRatio = target.amount && targetAmount ? targetAmount / target.amount : 1;
      const minutes = target.unit === 'minutes' && targetAmount
        ? targetAmount
        : Math.max(1, Math.round(catalog[item].estimatedMinutes * amountRatio));
      const preferred = catalog[item].preferredPeriod;
      const period = ['farz_namaz', 'su', 'pazartesi_persembe_orucu', 'eyyami_biyd_orucu'].includes(item)
        ? 'gun_boyu'
        : preferred === 'esnek'
          ? (profile.period === 'esnek' ? flexiblePeriods[itemIndex % 3] : profile.period)
          : preferred;
      return {
        id: date + '-' + item, goal: item, minutes, targetAmount,
        targetUnit: target.unit, targetTime: target.time,
        period,
        loadPoints: Math.round(minutes * catalog[item].loadWeight * 10) / 10,
        ...(item === 'kuran' && target.unit === 'pages' ? { pages: targetAmount ?? Math.max(1, Math.floor(minutes / 2)) } : {}),
        pauseInMode: catalog[item].pauseInCycleMode, done: false,
      };
    });
    const budget = tasks.reduce((total, task) => total + task.minutes, 0);
    const scheduled = schedule(profile, date, Math.min(240, budget));
    return { date, ...scheduled, budget, tasks,
      ...(profile.seriesProtectionActive ? { cyclePaused: true } : {}) };
  });
  return days;
}

/** Önizleme ve kayıt öncesinde seçilmiş ama geçerli haftada hiç görünmeyen görevleri bildirir. */
export function planCoverageIssues(profile: Profile, days: Day[]) {
  const issues: { weekStart: string; missing: Goal[] }[] = [];
  for (let offset = 0; offset < days.length; offset += 7) {
    const week = days.slice(offset, offset + 7);
    if (!week.length) continue;
    const present = new Set(week.flatMap(day => day.tasks.map(task => task.goal)));
    const missing = profile.goals.filter(goal => {
      const definition = catalog[goal];
      if (definition.cadence === 'hijri-days') {
        return week.some(day => [13, 14, 15].includes(dayOffset(day.date, season[seasonMonth(day.date)].start) + 1)) && !present.has(goal);
      }
      if (definition.cadence === 'fixed-weekdays') {
        const target = profile.targets?.[goal] ?? definition.defaultTarget;
        return week.some(day => (target.weekdays ?? definition.defaultTarget.weekdays ?? []).includes(dayDate(day.date).getUTCDay())) && !present.has(goal);
      }
      return !present.has(goal);
    });
    if (missing.length) issues.push({ weekStart: week[0].date, missing });
  }
  return issues;
}

const legacyTitles: Record<string, string> = {
  namaz: 'Namaz alışkanlığı', siyer: 'Siyer okuma', zikir: 'Zikir veya salavat',
  tefekkur: 'Tefekkür', iyilik: 'İyilik',
};
export const taskTitle = (task: Task) => task.title ?? (task.goal === 'habit' ? 'Kişisel alışkanlık' :
  catalog[task.goal as Goal]?.title ?? legacyTitles[task.goal] ?? 'Alışkanlık');
export const taskAmount = (task: Task) => {
  if (task.goal === 'pazartesi_persembe_orucu' || task.goal === 'eyyami_biyd_orucu') return '';
  const amount = task.pages !== undefined ? task.pages + ' sayfa' :
    task.targetUnit === 'time' ? task.targetTime ?? '' :
    task.targetUnit === 'minutes' ? '' :
    task.targetUnit && task.targetAmount !== undefined
      ? `${task.targetAmount} ${targetUnitLabels[task.targetUnit]}`.trim() : '';
  const estimate = task.minutes > 1 ? `≈ ${task.minutes} dk` : '';
  return [amount, estimate].filter(Boolean).join(' · ');
};
export const pausedTask = (task: Task) => task.goal === 'kuran' ||
  ['farz_namaz', 'namaz'].includes(task.goal) || Boolean(task.pauseInMode);
export const availableTasks = (day: Day) => day.cyclePaused ? day.tasks.filter(task => !pausedTask(task) || task.done) : day.tasks;

const lightenableUnits = new Set<TargetUnit>(['pages', 'count', 'glasses']);
export const lightenableTask = (task: Task) => !task.done && Boolean(task.targetUnit &&
  lightenableUnits.has(task.targetUnit)) && (task.pages ?? task.targetAmount ?? 0) > 1;

export function streakLength(days: Day[], today: string) {
  let streak = 0;
  const byDate = new Map(days.map(day => [day.date, day]));
  let stamp = today;
  for (; stamp >= seasonStart; stamp = addDays(stamp, -1)) {
    const day = byDate.get(stamp);
    if (!day) {
      if (stamp === today) continue;
      break;
    }
    if (!day.tasks.length) continue;
    const visible = availableTasks(day);
    if (visible.length && visible.every(task => task.done)) streak++;
    else if (day.cyclePaused || stamp === today) continue;
    else break;
  }
  return streak;
}

function portion(total: number, index: number) {
  const remaining = total - Math.ceil(total / 5);
  return Math.floor(remaining / 4) + (index < remaining % 4 ? 1 : 0);
}

export function lightenDay(profile: Profile, days: Day[], selected: string): Day[] | undefined {
  const current = days.find(day => day.date === selected);
  const destination = Array.from({ length: 4 }, (_, index) => addDays(selected, index + 1));
  if (!current || current.lightened || destination[3] >= seasonEnd) return;
  const tasks = availableTasks(current).filter(lightenableTask);
  if (!tasks.length) return;
  const edits = new Map(tasks.map(task => [task.id, task]));
  const updated: Day = { ...current, lightened: true, tasks: current.tasks.map(task => {
    if (!edits.has(task.id)) return task;
    return {
      ...task, minutes: Math.ceil(task.minutes / 5),
      ...(task.targetAmount !== undefined ? { targetAmount: Math.ceil(task.targetAmount / 5) } : {}),
      ...(task.pages !== undefined ? { pages: Math.ceil(task.pages / 5) } : {}),
    };
  }) };
  const extraDays = makePlan(profile, destination[0], 4);
  const byDate = new Map(days.map(day => [day.date, day]));
  const reducedMinutes = updated.tasks.reduce((total, task) => total + task.minutes, 0);
  byDate.set(selected, { ...updated, budget: reducedMinutes });
  for (const [index, date] of destination.entries()) {
    const day = byDate.get(date) ?? extraDays[index];
    const shares = tasks.flatMap(task => {
      const minutes = portion(task.minutes, index);
      const pages = task.pages === undefined ? undefined : portion(task.pages, index);
      const targetAmount = task.targetAmount === undefined ? undefined : portion(task.targetAmount, index);
      if ((pages ?? targetAmount ?? minutes) === 0) return [];
      return [{
        ...task, id: date + '-carry-' + task.id, minutes: pages === undefined ? minutes : Math.max(1, minutes),
        ...(targetAmount === undefined ? {} : { targetAmount }),
        ...(pages === undefined ? {} : { pages }),
      }];
    });
    if (!shares.length) continue;
    const redistributed = [...day.tasks];
    for (const share of shares) {
      const existingIndex = redistributed.findIndex(task => task.goal === share.goal &&
        (task.goal !== 'habit' || task.title === share.title) && !task.done);
      if (existingIndex < 0) {
        redistributed.push(share);
        continue;
      }
      const existing = redistributed[existingIndex];
      redistributed[existingIndex] = {
        ...existing,
        minutes: existing.minutes + share.minutes,
        ...(existing.targetAmount !== undefined && share.targetAmount !== undefined
          ? { targetAmount: existing.targetAmount + share.targetAmount } : {}),
        ...(existing.pages !== undefined && share.pages !== undefined
          ? { pages: existing.pages + share.pages } : {}),
      };
    }
    const budget = availableTasks({ ...day, tasks: redistributed }).reduce((total, task) => total + task.minutes, 0);
    const scheduled = schedule(profile, date, budget);
    if (budget && !scheduled.budget) return;
    byDate.set(date, { ...day, startTime: undefined, ...scheduled, tasks: redistributed });
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}
