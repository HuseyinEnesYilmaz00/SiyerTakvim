import { eventSpans } from './events';
import { addDays, dayOffset, weekdayOf } from './hijri';
import type { Profile } from './planner';

/** Gün içi dakika aralığı: [başlangıç, bitiş). */
export type Span = readonly [number, number];

export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const toClock = (minute: number) =>
  [Math.floor(minute / 60), minute % 60].map(value => String(value).padStart(2, '0')).join(':');

const isStudent = (profile: Profile) => profile.role === 'ogrenci' || profile.role === 'ikisi';

/** Kullanıcının dolu olduğu saatler: ders, iş, diğer program ve takvimdeki saatli etkinlikler. */
export function busySpans(profile: Profile, date: string): Span[] {
  const worker = profile.role === 'calisan' || profile.role === 'ikisi';
  const classes = isStudent(profile) && (!profile.termEnd || date <= profile.termEnd) ? profile.classes ?? [] : [];
  const work = worker ? profile.workHours ?? [] : [];
  const weekday = weekdayOf(date);
  const blocks = [...classes, ...work, ...(profile.commitments ?? [])]
    .filter(block => block.weekday === weekday)
    .map((block): Span => [toMinutes(block.start), toMinutes(block.end)]);
  return [...blocks, ...eventSpans(profile.busyEvents ?? [], date)].sort((a, b) => a[0] - b[0]);
}

export const overlaps = (spans: Span[], [start, end]: Span) => spans.some(([from, to]) => from < end && to > start);
export const within = (spans: Span[], [start, end]: Span) => spans
  .map(([from, to]): Span => [Math.max(from, start), Math.min(to, end)])
  .filter(([from, to]) => to > from);
export const spanMinutes = (spans: Span[]) => spans.reduce((total, [from, to]) => total + to - from, 0);

/** Uyanık ve boş saatler. Gece yarısından sonrası ertesi güne ait olduğu için sayılmaz. */
export function freeSpans(profile: Profile, date: string): Span[] {
  const wake = toMinutes(profile.wakeTime || '07:30');
  const sleep = toMinutes(profile.sleepTime || '23:30');
  const end = sleep <= wake ? 1440 : sleep;
  const spans: Span[] = [];
  let cursor = wake;
  for (const [from, to] of busySpans(profile, date)) {
    if (from > cursor) spans.push([cursor, Math.min(from, end)]);
    cursor = Math.max(cursor, to);
  }
  if (cursor < end) spans.push([cursor, end]);
  return spans.filter(([from, to]) => to > from);
}

/**
 * 'exam': sınav günü, sınavdan önceki gün ya da final dönemi; plan neredeyse boşalır.
 * 'prep': finallerden önceki hafta ya da elle yoğun işaretlenmiş gün; plan azalır.
 */
export function examPhase(profile: Profile, date: string): 'exam' | 'prep' | undefined {
  if (isStudent(profile)) {
    const { examDates = [], finalsStart, finalsEnd } = profile;
    if (examDates.includes(date) || examDates.includes(addDays(date, 1))) return 'exam';
    if (finalsStart && finalsEnd) {
      if (date >= addDays(finalsStart, -1) && date <= finalsEnd) return 'exam';
      if (date >= addDays(finalsStart, -7) && date < finalsStart) return 'prep';
    }
  }
  return profile.exam || profile.busyDays?.includes(weekdayOf(date)) ? 'prep' : undefined;
}

/**
 * Türkiye'nin ortası için yaklaşık gün doğumu, öğle ve gün batımı (UTC+3, dakika).
 * Yalnızca görevleri dolu saatlerden uzak tutmak için kullanılır; namaz vakti olarak gösterilmez.
 */
function approximateSun(date: string) {
  const dayOfYear = dayOffset(date, `${date.slice(0, 4)}-01-01`) + 1;
  const angle = (2 * Math.PI * (dayOfYear - 81)) / 364;
  const equation = 9.87 * Math.sin(2 * angle) - 7.53 * Math.cos(angle) - 1.5 * Math.sin(angle);
  const declination = 0.4093 * Math.sin(angle);
  const latitude = (39.5 * Math.PI) / 180;
  const halfDay = (Math.acos(-Math.tan(latitude) * Math.tan(declination)) * 720) / Math.PI;
  const noon = 720 + (45 - 33) * 4 - equation;
  return { sunrise: Math.round(noon - halfDay), noon: Math.round(noon), sunset: Math.round(noon + halfDay) };
}

/** Vakti ibadetin kendisine bağlı olan nafilelerin yaklaşık aralığı. */
export function worshipWindow(goal: string, date: string): Span | undefined {
  const { sunrise, noon, sunset } = approximateSun(date);
  if (goal === 'duha') return [sunrise + 60, noon - 45];
  if (goal === 'evvabin') return [sunset, sunset + 80];
  if (goal === 'teheccud') return [180, 330];
  return undefined;
}
