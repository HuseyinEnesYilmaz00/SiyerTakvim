import {
  activityCatalog, fastingGoals, targetUnitLabels,
  type ActivityDefinition, type ActivityTarget, type Goal, type TargetUnit,
} from './activity-catalog';
import { addDays, dateKey, dayOffset, hijriDate, isRamadan, mondayOf, voluntaryFastAllowed, weekdayOf } from './hijri';

export const catalog: Record<Goal, ActivityDefinition> = activityCatalog;
export { addDays, dateKey, dayDate, dayOffset, hijriLabel } from './hijri';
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
  action: 'increase' | 'maintain' | 'ease' | 'restart';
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
  /** Ramazan günlerine oruç takibi eklenir; yalnızca açıkça false ise eklenmez. */
  ramadanFast?: boolean;
  /** Kayıtlı planı üreten motorun sürümü. */
  planVersion?: number;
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
  period?: 'sabah' | 'ogle' | 'aksam' | 'gece' | 'gun_boyu';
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
  /** Kullanıcının elle değiştirdiği gün; plan yenilenirken korunur. */
  edited?: boolean;
  reflection?: {
    mood: 'huzurlu' | 'iyi' | 'yorgun' | 'zor';
    text: string;
    sealedAt: string;
  };
};
/** Plan motoru değiştiğinde artır: kayıtlı planların geleceği bir kez yeniden kurulur. */
export const PLAN_VERSION = 2;
/** Plan her zaman bu kadar gün ileriye kurulur ve haftalar geçtikçe uzar. */
export const PLAN_DAYS = 56;

type Span = readonly [number, number];
type SlotPeriod = 'sabah' | 'ogle' | 'aksam' | 'gece';
const dayPeriods = ['sabah', 'ogle', 'aksam'] as const;
const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const clamp = (value: number, minimum: number, maximum: number) => Math.min(maximum, Math.max(minimum, value));

function blocksOn(profile: Profile, date: string) {
  const student = profile.role === 'ogrenci' || profile.role === 'ikisi';
  const worker = profile.role === 'calisan' || profile.role === 'ikisi';
  const classes = student && (!profile.termEnd || date <= profile.termEnd) ? profile.classes ?? [] : [];
  const work = worker ? profile.workHours ?? [] : [];
  const weekday = weekdayOf(date);
  return [...classes, ...work, ...(profile.commitments ?? [])].filter(block => block.weekday === weekday);
}

/** Uyanık olunan saatlerden dolu blokları çıkarır; çakışan bloklar iki kez sayılmaz. */
function freeSpans(profile: Profile, date: string): Span[] {
  const wake = toMinutes(profile.wakeTime || '07:30');
  const sleep = toMinutes(profile.sleepTime || '23:30');
  const end = sleep <= wake ? sleep + 1440 : sleep;
  const spans: Span[] = [];
  let cursor = wake;
  for (const block of blocksOn(profile, date).sort((a, b) => a.start.localeCompare(b.start))) {
    const from = toMinutes(block.start);
    if (from > cursor) spans.push([cursor, Math.min(from, end)]);
    cursor = Math.max(cursor, toMinutes(block.end));
  }
  if (cursor < end) spans.push([cursor, end]);
  return spans;
}

const periodWindows: Record<SlotPeriod, Span> = {
  sabah: [0, 720], ogle: [720, 1080], aksam: [1080, 1320], gece: [1320, 2880],
};
const within = (spans: Span[], [start, end]: Span) => spans
  .map(([from, to]): Span => [Math.max(from, start), Math.min(to, end)])
  .filter(([from, to]) => to > from);
const spanMinutes = (spans: Span[]) => spans.reduce((total, [from, to]) => total + to - from, 0);

/** Boş zamanın yaklaşık yedide biri plana ayrılır; namaz vakitleri ve oruç bu sınıra girmez. */
const dayCapacity = (freeMinutes: number) => clamp(Math.round(freeMinutes * 0.15), 20, 150);

function isHeavyDay(profile: Profile, date: string) {
  const student = profile.role === 'ogrenci' || profile.role === 'ikisi';
  const examDate = student && profile.examDates?.includes(date);
  const finals = student && profile.finalsStart && profile.finalsEnd &&
    date >= profile.finalsStart && date <= profile.finalsEnd;
  return Boolean(examDate || finals || profile.exam || profile.busyDays?.includes(weekdayOf(date)));
}

type PlanItem = { key: string; goal: Goal | 'habit'; habit?: Habit; target: ActivityTarget; index: number };

function planItems(profile: Profile): PlanItem[] {
  // Eski sürümlerden kalan, katalogda artık bulunmayan hedefler planı bozmaz.
  const goals = profile.goals.filter(goal => catalog[goal] && goal !== 'ramazan_orucu');
  if (profile.ramadanFast !== false) goals.unshift('ramazan_orucu');
  return [
    ...goals.map((goal, index) => ({ key: goal, goal, index, target: profile.targets?.[goal] ?? catalog[goal].defaultTarget })),
    ...(profile.habits ?? []).map((habit, index) => ({
      key: habit.id, goal: 'habit' as const, habit, index: goals.length + index,
      target: habit.target ?? { unit: 'completion' as const, amount: 1 },
    })),
  ];
}

/** Haftalık sıklığı olan bir öğe için sıklık, günü belli öğeler için undefined döner. */
function weeklyFrequency(item: PlanItem) {
  if (item.goal !== 'habit' && catalog[item.goal].cadence !== 'weekly') return undefined;
  const fallback = item.goal === 'habit' ? 3 : catalog[item.goal].defaultTarget.frequencyPerWeek ?? 1;
  return clamp(Math.round(item.target.frequencyPerWeek ?? fallback), 1, 7);
}

function scheduledOn(item: PlanItem, date: string) {
  if (item.goal === 'habit') return false;
  switch (catalog[item.goal].cadence) {
    case 'daily': return true;
    case 'ramadan': return isRamadan(date);
    case 'hijri-days': return voluntaryFastAllowed(date) && [13, 14, 15].includes(hijriDate(date).day);
    case 'fixed-weekdays':
      return (item.target.weekdays ?? catalog[item.goal].defaultTarget.weekdays ?? []).includes(weekdayOf(date)) &&
        (!fastingGoals.includes(item.goal) || voluntaryFastAllowed(date));
    default: return false;
  }
}

function combinations(size: number, from = 0): number[][] {
  if (!size) return [[]];
  const result: number[][] = [];
  for (let day = from; day <= 7 - size; day++) {
    for (const rest of combinations(size - 1, day + 1)) result.push([day, ...rest]);
  }
  return result;
}

function itemMinutes(item: PlanItem, amount = item.target.amount) {
  if (item.target.unit === 'minutes') return amount ?? 10;
  if (item.goal === 'habit') return 10;
  const { estimatedMinutes, defaultTarget } = catalog[item.goal];
  // Tahmini süre katalogdaki başlangıç hedefi içindir; hedef büyüdükçe süre de büyür.
  const ratio = scalableUnits.has(item.target.unit) && amount && defaultTarget.amount && defaultTarget.unit === item.target.unit
    ? amount / defaultTarget.amount : 1;
  return Math.max(1, Math.round(estimatedMinutes * ratio));
}

/**
 * Haftalık öğeleri pazartesi–pazar haftasına dağıtır. Her öğe tam istenen sayıda güne düşer;
 * boş, sınavsız ve daha az yüklü günler seçilir, seçilen günler haftaya yayılır.
 */
function weekPlacement(profile: Profile, items: PlanItem[], monday: string) {
  const dates = Array.from({ length: 7 }, (_, index) => addDays(monday, index));
  const cost = dates.map(date => {
    const daily = items.filter(item => scheduledOn(item, date) && !fastingGoals.includes(item.goal) && item.goal !== 'farz_namaz');
    return daily.reduce((total, item) => total + itemMinutes(item), 0) +
      Math.max(0, 960 - spanMinutes(freeSpans(profile, date))) / 6 + (isHeavyDay(profile, date) ? 60 : 0);
  });
  const placement = new Map<string, Set<string>>();
  const weekly = items.filter(item => weeklyFrequency(item) !== undefined)
    .sort((a, b) => itemMinutes(b) - itemMinutes(a) || a.index - b.index);
  for (const item of weekly) {
    const frequency = weeklyFrequency(item)!;
    let best: number[] = [];
    let bestScore = Infinity;
    for (const days of combinations(frequency)) {
      const spacing = days.reduce((total, day, index) => {
        const gap = (index + 1 < days.length ? days[index + 1] : days[0] + 7) - day;
        return total + (gap - 7 / frequency) ** 2;
      }, 0);
      const score = days.reduce((total, day) => total + cost[day], 0) + spacing * 6;
      if (score < bestScore - 1e-9) { best = days; bestScore = score; }
    }
    for (const day of best) cost[day] += itemMinutes(item);
    placement.set(item.key, new Set(best.map(day => dates[day])));
  }
  return placement;
}

const scalableUnits = new Set<TargetUnit>(['pages', 'minutes', 'count', 'glasses']);
/** Bir kez yapılan ibadetler çoğaltılmaz; hedef, kullanıcı geliştirmek istemedikçe aşılmaz. */
function targetCeiling(profile: Profile, unit: TargetUnit) {
  return profile.intention === 'gelistir' && unit !== 'glasses' ? 1.5 : 1;
}

export function makePlan(profile: Profile, start = dateKey(new Date()), length = PLAN_DAYS): Day[] {
  const rampStart = profile.rampStart ?? start;
  const items = planItems(profile);
  const strategies = new Map(profile.strategy?.activities.map(item => [item.id as string, item]) ?? []);
  const load = clamp(profile.adaptiveLoad ?? 1, 0.6, 1);
  const weeks = new Map<string, Map<string, Set<string>>>();

  return Array.from({ length: Math.max(0, length) }, (_, offset): Day => {
    const date = addDays(start, offset);
    const monday = mondayOf(date);
    if (!weeks.has(monday)) weeks.set(monday, weekPlacement(profile, items, monday));
    const placement = weeks.get(monday)!;
    const heavy = isHeavyDay(profile, date);
    const level = Math.floor(Math.max(0, dayOffset(date, rampStart)) / 7);
    const free = freeSpans(profile, date);

    const today = items
      .filter(item => placement.get(item.key)?.has(date) ?? scheduledOn(item, date))
      .sort((a, b) => (strategies.get(b.key)?.priority ?? (b.goal === 'habit' ? 0 : 50)) -
        (strategies.get(a.key)?.priority ?? (a.goal === 'habit' ? 0 : 50)) || a.index - b.index);

    const drafts = today.map(item => {
      const { unit, amount } = item.target;
      const scalable = item.goal !== 'habit' && scalableUnits.has(unit) && Boolean(amount);
      const strategy = strategies.get(item.key);
      const ramp = strategy ? strategy.startingPercent + strategy.weeklyIncreasePercent * level : 1;
      const wanted = scalable
        ? amount! * Math.min(targetCeiling(profile, unit), ramp) * load * (heavy && unit !== 'glasses' ? 0.75 : 1)
        : amount;
      return { item, scalable, wanted };
    });

    // Yer değiştirebilen miktarlar günün boş zamanına sığacak kadar küçültülür, hiç silinmez.
    const counted = drafts.filter(({ item }) => !fastingGoals.includes(item.goal) && item.goal !== 'farz_namaz');
    const minutesOf = (entries: typeof drafts) => entries.reduce((total, { item, wanted }) => total + itemMinutes(item, wanted), 0);
    const flexible = counted.filter(({ item, scalable }) => scalable && item.target.unit !== 'glasses');
    const flexibleMinutes = minutesOf(flexible);
    const room = dayCapacity(spanMinutes(free)) - (minutesOf(counted) - flexibleMinutes);
    const fit = flexibleMinutes > 0 ? clamp(room / flexibleMinutes, 0.4, 1) : 1;

    const remaining = Object.fromEntries((Object.keys(periodWindows) as SlotPeriod[])
      .map(period => [period, spanMinutes(within(free, periodWindows[period]))])) as Record<SlotPeriod, number>;
    const pickPeriod = (item: PlanItem, minutes: number): NonNullable<Task['period']> => {
      const definition = item.goal === 'habit' ? undefined : catalog[item.goal];
      if (item.goal === 'farz_namaz' || item.goal === 'su' || fastingGoals.includes(item.goal)) return 'gun_boyu';
      const preferred = definition?.preferredPeriod ?? 'esnek';
      if (definition?.fixedPeriod && preferred !== 'esnek') return preferred;
      const wish = preferred !== 'esnek' ? preferred : profile.period;
      // Esnek etkinlik her gün aynı vakte düşer; alışkanlık böyle daha kolay yerleşir.
      const first = wish !== 'esnek' ? wish : dayPeriods[item.index % 3];
      const order: SlotPeriod[] = [first, ...dayPeriods.filter(period => period !== first)];
      const period = order.find(entry => remaining[entry] >= minutes) ??
        order.reduce((best, entry) => remaining[entry] > remaining[best] ? entry : best);
      remaining[period] -= minutes;
      return period;
    };

    const tasks = drafts.map(({ item, scalable, wanted }): Task => {
      const shrink = scalable && item.target.unit !== 'glasses' ? fit : 1;
      const targetAmount = wanted === undefined ? undefined : Math.max(1, Math.round(wanted * shrink));
      const minutes = itemMinutes(item, targetAmount);
      const definition = item.goal === 'habit' ? undefined : catalog[item.goal];
      return {
        id: `${date}-${item.key}`, goal: item.goal, ...(item.habit ? { title: item.habit.title } : {}),
        minutes, targetAmount, targetUnit: item.target.unit, targetTime: item.target.time,
        period: pickPeriod(item, minutes),
        loadPoints: Math.round(minutes * (definition?.loadWeight ?? 0.8) * 10) / 10,
        ...(item.goal === 'kuran' && item.target.unit === 'pages' ? { pages: targetAmount } : {}),
        pauseInMode: definition ? definition.pauseInCycleMode : Boolean(item.habit?.pauseInMode), done: false,
      };
    });

    const first = dayPeriods.find(period => tasks.some(task => task.period === period));
    return {
      date, period: first ?? profile.period, budget: tasks.reduce((total, task) => total + task.minutes, 0),
      ...startTimeFor(profile, date, tasks), tasks,
      ...(profile.seriesProtectionActive ? { cyclePaused: true } : {}),
    };
  });
}

/** Dolu saat girilmiş günlerde ilk uygun boşluğu önerir. Vakti sabit ibadetler için saat önerilmez. */
function startTimeFor(profile: Profile, date: string, tasks: Task[]): Pick<Day, 'startTime'> {
  if (!blocksOn(profile, date).length) return {};
  const free = freeSpans(profile, date);
  for (const period of dayPeriods) {
    const movable = tasks.filter(task => task.period === period &&
      !(task.goal !== 'habit' && catalog[task.goal]?.fixedPeriod));
    if (!movable.length) continue;
    const slot = within(free, periodWindows[period])
      .find(([from, to]) => to - from >= movable.reduce((total, task) => total + task.minutes, 0));
    if (slot) return { startTime: [Math.floor(slot[0] / 60), slot[0] % 60].map(value => String(value).padStart(2, '0')).join(':') };
  }
  return {};
}

/** Elle değiştirilmiş ya da hafifletilmiş gün. Eski kayıtlarda işaret yerine görev kimliğine bakılır. */
export const customizedDay = (day: Day) => Boolean(day.edited || day.lightened ||
  day.tasks.some(task => task.id.includes('-manual-') || task.id.includes('-carry-')));

/** Yeni üretilen günlere, kullanıcının elle yaptığı değişiklikleri ve günlük notlarını taşır. */
export function mergePlan(previous: Day[], next: Day[], keepCustomized = true): Day[] {
  const known = new Map(previous.map(day => [day.date, day]));
  return next.map(day => {
    const old = known.get(day.date);
    if (!old) return day;
    if (keepCustomized && customizedDay(old)) return old;
    return old.reflection ? { ...day, reflection: old.reflection } : day;
  });
}

/** Düzenleyicide değişen günleri işaretler; böylece haftalık yenileme onlara dokunmaz. */
export function markEditedDays(before: Day[], after: Day[]): Day[] {
  const original = new Map(before.map(day => [day.date, JSON.stringify(day.tasks)]));
  return after.map(day => original.get(day.date) === JSON.stringify(day.tasks) ? day : { ...day, edited: true });
}

/** Tam bir haftada hiç görünmeyen haftalık ve günlük hedefleri bildirir. Yarım haftalar denetlenmez. */
export function planCoverageIssues(profile: Profile, days: Day[]) {
  const issues: { weekStart: string; missing: Goal[] }[] = [];
  const goals = profile.goals.filter(goal => catalog[goal] && ['daily', 'weekly'].includes(catalog[goal].cadence));
  for (let index = days.findIndex(day => weekdayOf(day.date) === 1); index >= 0 && index + 7 <= days.length; index += 7) {
    const present = new Set(days.slice(index, index + 7).flatMap(day => day.tasks.map(task => task.goal)));
    const missing = goals.filter(goal => !present.has(goal));
    if (missing.length) issues.push({ weekStart: days[index].date, missing });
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
  if (fastingGoals.includes(task.goal)) return '';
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
  const first = days.reduce((earliest, day) => day.date < earliest ? day.date : earliest, today);
  let stamp = today;
  for (; stamp >= first; stamp = addDays(stamp, -1)) {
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
  if (!current || current.lightened) return;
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
    if (budget > spanMinutes(freeSpans(profile, date))) return;
    byDate.set(date, {
      ...day, startTime: undefined, ...startTimeFor(profile, date, redistributed),
      budget, edited: true, tasks: redistributed,
    });
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}
