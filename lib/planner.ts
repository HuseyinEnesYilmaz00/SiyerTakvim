import {
  activityCatalog, fastingGoals, targetUnitLabels,
  type ActivityDefinition, type ActivityTarget, type Goal, type TargetUnit,
} from './activity-catalog';
import {
  busySpans, examPhase, freeSpans, overlaps, spanMinutes, toClock, toMinutes, within, worshipWindow, type Span,
} from './availability';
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
  /** Dolu saatlerin dışında önerilen başlangıç saati. */
  startTime?: string;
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
export const PLAN_VERSION = 3;
/** Plan her zaman bu kadar gün ileriye kurulur ve haftalar geçtikçe uzar. */
export const PLAN_DAYS = 56;

type SlotPeriod = 'sabah' | 'ogle' | 'aksam' | 'gece';
const dayPeriods = ['sabah', 'ogle', 'aksam'] as const;
const clamp = (value: number, minimum: number, maximum: number) => Math.min(maximum, Math.max(minimum, value));
const periodWindows: Record<SlotPeriod, Span> = {
  sabah: [0, 720], ogle: [720, 1080], aksam: [1080, 1320], gece: [1320, 1440],
};

/** Vakte yayılan ya da gün boyu süren öğeler saat bloğu istemez. */
const allDay = (goal: Task['goal']) => goal === 'farz_namaz' || goal === 'su' || fastingGoals.includes(goal);

/**
 * Planın bilinçli olarak hafif tutulan günlük sınırı. Kullanıcı çok hedef seçse bile
 * görevler günlere bölünür; sınav günlerinde yalnızca küçük bir iz kalır.
 */
function dayLimit(profile: Profile, date: string, level: number) {
  const phase = examPhase(profile, date);
  if (phase === 'exam') return { minutes: 10, tasks: 2 };
  const base = profile.intention === 'gelistir' ? 40 : profile.intention === 'basla' ? 20 : 30;
  const free = spanMinutes(freeSpans(profile, date));
  const minutes = Math.min(base * (1 + Math.min(10, level) * 0.05), Math.max(10, free * 0.06));
  return phase === 'prep' ? { minutes: minutes * 0.6, tasks: 3 } : { minutes, tasks: 4 };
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

/** Öğe, başka görev yokken bu günün boş saatlerine sığıyor mu? */
function fitsDay(profile: Profile, item: PlanItem, date: string) {
  if (examPhase(profile, date) === 'exam') return false;
  return minuteSteps(item).some(amount =>
    placeTasks(profile, date, [buildTask(item, date, amount)]).length > 0);
}

/**
 * Haftalık öğeleri pazartesi–pazar haftasına dağıtır. Sınav günleri ve boşluğu olmayan günler
 * hiç kullanılmaz; kalan günlerden boş ve az yüklü olanlar, haftaya yayılacak biçimde seçilir.
 */
function weekPlacement(profile: Profile, items: PlanItem[], monday: string) {
  const dates = Array.from({ length: 7 }, (_, index) => addDays(monday, index));
  const cost = dates.map(date =>
    items.filter(item => !allDay(item.goal) && item.goal !== 'habit' && catalog[item.goal].cadence !== 'daily' && scheduledOn(item, date))
      .reduce((total, item) => total + itemMinutes(item) + 20, 0) +
    Math.max(0, 960 - spanMinutes(freeSpans(profile, date))) / 6 + (examPhase(profile, date) ? 60 : 0));
  const placement = new Map<string, Set<string>>();
  const weekly = items.filter(item => weeklyFrequency(item) !== undefined)
    .sort((a, b) => itemMinutes(b) - itemMinutes(a) || a.index - b.index);
  for (const item of weekly) {
    const open = dates.map(date => fitsDay(profile, item, date));
    const frequency = Math.min(weeklyFrequency(item)!, open.filter(Boolean).length);
    let best: number[] = [];
    let bestScore = Infinity;
    for (const days of frequency ? combinations(frequency) : []) {
      if (!days.every(day => open[day])) continue;
      const spacing = days.reduce((total, day, index) => {
        const gap = (index + 1 < days.length ? days[index + 1] : days[0] + 7) - day;
        return total + (gap - 7 / frequency) ** 2;
      }, 0);
      const score = days.reduce((total, day) => total + cost[day], 0) + spacing * 6;
      if (score < bestScore - 1e-9) { best = days; bestScore = score; }
    }
    for (const day of best) cost[day] += itemMinutes(item) + 20;
    placement.set(item.key, new Set(best.map(day => dates[day])));
  }
  return placement;
}

const scalableUnits = new Set<TargetUnit>(['pages', 'minutes', 'count', 'glasses']);
/** Bir kez yapılan ibadetler çoğaltılmaz; hedef, kullanıcı geliştirmek istemedikçe aşılmaz. */
function targetCeiling(profile: Profile, unit: TargetUnit) {
  return profile.intention === 'gelistir' && unit !== 'glasses' ? 1.5 : 1;
}

const isScalable = (item: PlanItem) =>
  item.goal !== 'habit' && scalableUnits.has(item.target.unit) && item.target.unit !== 'glasses' && Boolean(item.target.amount);
/** Yer darsa miktar yarıya, sonra dörtte bire iner; bölünemeyen öğe olduğu gibi denenir. */
const minuteSteps = (item: PlanItem, amount = item.target.amount) => isScalable(item) && amount
  ? [amount, amount / 2, amount / 4] : [amount];

function buildTask(item: PlanItem, date: string, amount: number | undefined): Task {
  const rounded = amount === undefined ? undefined : Math.max(1, Math.round(amount));
  // "86 istiğfar" yerine 80; kullanıcının kendi hedefi ise olduğu gibi kalır.
  const targetAmount = rounded !== undefined && item.target.unit === 'count' && rounded >= 20 && rounded !== item.target.amount
    ? Math.floor(rounded / 10) * 10 : rounded;
  const minutes = itemMinutes(item, targetAmount);
  const definition = item.goal === 'habit' ? undefined : catalog[item.goal];
  return {
    id: `${date}-${item.key}`, goal: item.goal, ...(item.habit ? { title: item.habit.title } : {}),
    minutes, targetAmount, targetUnit: item.target.unit, targetTime: item.target.time,
    loadPoints: Math.round(minutes * (definition?.loadWeight ?? 0.8) * 10) / 10,
    ...(item.goal === 'kuran' && item.target.unit === 'pages' ? { pages: targetAmount } : {}),
    pauseInMode: definition ? definition.pauseInCycleMode : Boolean(item.habit?.pauseInMode), done: false,
  };
}

/**
 * Görevlere dolu saatlerin dışında yer bulur. Boş yer bulunamayan görev sonuçta yer almaz;
 * hiçbir görev dolu bir saate konmaz.
 */
export function placeTasks(profile: Profile, date: string, tasks: Task[]): Task[] {
  const busy = busySpans(profile, date);
  let open = freeSpans(profile, date);
  const reserve = ([start, end]: Span) => {
    // Görevler arasında kısa bir nefes payı bırakılır.
    open = open.flatMap(([from, to]): Span[] => [[from, Math.min(to, start - 5)], [Math.max(from, end + 5), to]])
      .filter(([from, to]) => to > from);
  };
  const earliest = (window: Span, minutes: number) => {
    for (const [from, to] of within(open, window)) {
      const start = Math.ceil(from / 5) * 5;
      if (start + minutes <= to) return start;
    }
    return undefined;
  };

  return tasks.flatMap((task): Task[] => {
    const definition = task.goal === 'habit' ? undefined : catalog[task.goal as Goal];
    if (allDay(task.goal)) return [{ ...task, period: 'gun_boyu' }];
    if (task.goal === 'erken_yatma') {
      const bedtime = toMinutes(task.targetTime ?? '23:00');
      return overlaps(busy, [bedtime, bedtime + 1]) ? [] : [{ ...task, period: 'gece' }];
    }
    if (task.goal === 'duha') {
      const window = worshipWindow('duha', date)!;
      const start = earliest(window, task.minutes);
      if (start === undefined) return [];
      reserve([start, start + task.minutes]);
      return [{ ...task, period: 'sabah' }];
    }
    if (task.goal === 'evvabin' || task.goal === 'teheccud') {
      // Vakit yaklaşık bilindiği için aralığa değen her dolu saat, o günü elemeye yeter.
      const window = worshipWindow(task.goal, date)!;
      return overlaps(busy, window) ? [] : [{ ...task, period: task.goal === 'evvabin' ? 'aksam' : 'gece' }];
    }
    if (task.goal === 'mulk') {
      const last = within(open, [1080, 1440]).reverse().find(([from, to]) => to - from >= task.minutes);
      if (!last) return [];
      const start = Math.max(last[0], Math.floor((last[1] - task.minutes) / 5) * 5);
      reserve([start, start + task.minutes]);
      return [{ ...task, period: 'gece', startTime: toClock(start) }];
    }
    const preferred = definition?.preferredPeriod ?? 'esnek';
    const wish = task.period && task.period !== 'gun_boyu' ? task.period : preferred !== 'esnek' ? preferred : profile.period;
    const order = [...(wish === 'esnek' ? [] : [wish]), ...dayPeriods.filter(period => period !== wish)];
    for (const period of order) {
      const start = earliest(periodWindows[period], task.minutes);
      if (start === undefined) continue;
      reserve([start, start + task.minutes]);
      return [{ ...task, period, startTime: toClock(start) }];
    }
    return [];
  });
}

export function makePlan(profile: Profile, start = dateKey(new Date()), length = PLAN_DAYS): Day[] {
  const rampStart = profile.rampStart ?? start;
  const items = planItems(profile);
  const strategies = new Map(profile.strategy?.activities.map(item => [item.id as string, item]) ?? []);
  const load = clamp(profile.adaptiveLoad ?? 1, 0.6, 1);
  const weeks = new Map<string, Map<string, Set<string>>>();
  const priority = (item: PlanItem) => strategies.get(item.key)?.priority ?? (item.goal === 'habit' ? 0 : 50);
  const daily = items.filter(item => item.goal !== 'habit' && catalog[item.goal].cadence === 'daily' && !allDay(item.goal))
    .sort((a, b) => priority(b) - priority(a) || a.index - b.index);

  return Array.from({ length: Math.max(0, length) }, (_, offset): Day => {
    const date = addDays(start, offset);
    const monday = mondayOf(date);
    if (!weeks.has(monday)) weeks.set(monday, weekPlacement(profile, items, monday));
    const placement = weeks.get(monday)!;
    const level = Math.floor(Math.max(0, dayOffset(date, rampStart)) / 7);
    const limit = dayLimit(profile, date, level);
    const exam = examPhase(profile, date) === 'exam';

    const amountFor = (item: PlanItem) => {
      const { unit, amount } = item.target;
      if (!amount || item.goal === 'habit' || !scalableUnits.has(unit)) return amount;
      const strategy = strategies.get(item.key);
      const ramp = strategy ? strategy.startingPercent + strategy.weeklyIncreasePercent * level : 1;
      return amount * Math.min(targetCeiling(profile, unit), ramp) * load;
    };

    const background = items.filter(item => allDay(item.goal) && scheduledOn(item, date));
    // Günü belli görevler önce yerleşir; her gün yapılanlar kalan yeri sırayla paylaşır.
    const fixed = exam ? [] : items.filter(item => !allDay(item.goal) && !daily.includes(item) &&
      (placement.get(item.key)?.has(date) ?? scheduledOn(item, date)));
    const room = Math.max(exam ? limit.tasks : 1, limit.tasks - fixed.length);
    // Başlangıç günü sabit bir tarihe bağlıdır; plan yenilense de sıra değişmez.
    const turn = daily.length > room ? (dayOffset(date, '2026-01-05') * room) % daily.length : 0;
    const rotation = daily.map((_, index) => daily[(index + turn) % daily.length]);

    const fixedMinutes = fixed.reduce((total, item) => total + itemMinutes(item, amountFor(item)), 0);
    const chosen = rotation.slice(0, room);
    const chosenMinutes = chosen.reduce((total, item) => total + itemMinutes(item, amountFor(item)), 0);
    const flexible = [...fixed, ...chosen].filter(isScalable)
      .reduce((total, item) => total + itemMinutes(item, amountFor(item)), 0);
    const spare = limit.minutes - (fixedMinutes + chosenMinutes - flexible);
    const fit = flexible > 0 ? clamp(spare / flexible, 0.25, 1) : 1;

    let tasks: Task[] = [];
    let used = 0;
    for (const item of [...fixed, ...rotation]) {
      const isDaily = daily.includes(item);
      if (isDaily && tasks.length >= Math.max(limit.tasks, fixed.length + (exam ? 0 : 1))) break;
      const planned = amountFor(item);
      for (const amount of minuteSteps(item, isScalable(item) && planned ? planned * fit : planned)) {
        const task = buildTask(item, date, amount);
        // Bölünemeyen günlük bir görev sınırı aşıyorsa sırası gelen daha kısa görev denenir.
        if (isDaily && used > 0 && used + task.minutes > limit.minutes + 5) continue;
        if (isDaily && exam && used + task.minutes > limit.minutes) continue;
        const attempt = placeTasks(profile, date, [...tasks, task]);
        if (attempt.length !== tasks.length + 1) continue;
        tasks = attempt;
        used += task.minutes;
        break;
      }
    }
    tasks = [...tasks, ...background.map(item => ({ ...buildTask(item, date, amountFor(item)), period: 'gun_boyu' as const }))]
      .sort((a, b) => (a.startTime ?? '99').localeCompare(b.startTime ?? '99'));

    return {
      date, period: dayPeriods.find(period => tasks.some(task => task.period === period)) ?? profile.period,
      budget: tasks.reduce((total, task) => total + task.minutes, 0), tasks,
      ...(profile.seriesProtectionActive ? { cyclePaused: true } : {}),
    };
  });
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

/** Planın hiçbir gününe sığmayan seçimler. Kullanıcıya söylenir, planı engellemez. */
export function unplacedTitles(profile: Profile, days: Day[]) {
  const present = new Set(days.flatMap(day => day.tasks.map(task => task.id.slice(11))));
  return planItems(profile)
    .filter(item => item.goal === 'habit' || ['daily', 'weekly', 'fixed-weekdays'].includes(catalog[item.goal].cadence))
    .filter(item => !present.has(item.key) && !(item.target.weekdays && !item.target.weekdays.length))
    .map(item => item.habit?.title ?? catalog[item.goal as Goal].title);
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
  return [task.startTime, amount, estimate].filter(Boolean).join(' · ');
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
    const placed = placeTasks(profile, date, redistributed.filter(task => !task.done));
    // Taşınan miktar dolu bir saate denk gelecekse plan hiç değiştirilmez.
    if (placed.length !== redistributed.filter(task => !task.done).length) return;
    byDate.set(date, {
      ...day, startTime: undefined, budget, edited: true,
      tasks: [...redistributed.filter(task => task.done), ...placed],
    });
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}
