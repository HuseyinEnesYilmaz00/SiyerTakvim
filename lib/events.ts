import { addDays, dateKey, weekdayOf } from './hijri';

export const repeatLabels = {
  none: 'Tekrarlanmaz',
  daily: 'Her gün',
  weekly: 'Her hafta',
  monthly: 'Her ay',
  yearly: 'Her yıl',
} as const;
export type Repeat = keyof typeof repeatLabels;

export type CalendarEvent = {
  id: string;
  source: 'own' | 'google';
  title: string;
  note: string;
  startDate: string;
  /** Etkinliğin sürdüğü son gün (dahil). */
  endDate: string;
  /** "14:30"; yoksa etkinlik tüm gün sürer. */
  startTime?: string;
  endTime?: string;
  repeat: Repeat;
  repeatUntil?: string;
  /** Google'daki takvimin adı, rengi ve etkinliğin adresi. */
  calendar?: string;
  color?: string;
  link?: string;
  /** Google'da "müsait" işaretli etkinlik; saatini doldurmaz. */
  free?: boolean;
};
export type EventDraft = Omit<CalendarEvent, 'id' | 'source' | 'calendar' | 'color' | 'link' | 'free'>;

const lastDayOfMonth = (date: string) =>
  new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)), 0)).getUTCDate();

/** 31'inde veya 29 Şubat'ta başlayan tekrarlar, kısa aylarda ayın son gününe düşer. */
const sameDayOfMonth = (date: string, start: string) =>
  Number(date.slice(8)) === Math.min(Number(start.slice(8)), lastDayOfMonth(date));

export function occursOn(event: EventDraft, date: string) {
  if (date < event.startDate) return false;
  if (event.repeat === 'none') return date <= event.endDate;
  if (event.repeatUntil && date > event.repeatUntil) return false;
  if (event.repeat === 'daily') return true;
  if (event.repeat === 'weekly') return weekdayOf(date) === weekdayOf(event.startDate);
  if (event.repeat === 'yearly' && date.slice(5, 7) !== event.startDate.slice(5, 7)) return false;
  return sameDayOfMonth(date, event.startDate);
}

/** Etkinliğin o gün başladığı saat; tüm gün sürüyorsa veya önceki günden devam ediyorsa boş. */
const startsAt = (event: EventDraft, date: string) =>
  event.repeat !== 'none' || date === event.startDate ? event.startTime ?? '' : '';

/** O günün etkinlikleri: önce tüm gün sürenler, sonra saat sırasıyla. */
export const eventsOn = (events: CalendarEvent[], date: string) =>
  events.filter((event) => occursOn(event, date)).sort((a, b) =>
    startsAt(a, date).localeCompare(startsAt(b, date)) || a.title.localeCompare(b.title, 'tr'));

/**
 * Saatli etkinliklerin o gün doldurduğu dakikalar. Doğum günü veya tatil gibi tüm gün süren
 * etkinlikler günü doldurmaz.
 */
export function eventSpans(events: CalendarEvent[], date: string): [number, number][] {
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  return events.flatMap((event): [number, number][] => {
    if (!event.startTime || !event.endTime || event.free || !occursOn(event, date)) return [];
    const single = event.repeat !== 'none' || event.startDate === event.endDate;
    const start = single || date === event.startDate ? minutes(event.startTime) : 0;
    const last = minutes(event.endTime);
    // Gece yarısı biten etkinliğin bitiş saati 00:00 olarak gelir.
    const end = single ? (last < start || last === 0 ? 1440 : last) : date === event.endDate ? last : 1440;
    return end > start ? [[start, end]] : [];
  });
}

export function timeLabel(event: EventDraft, date: string) {
  if (!event.startTime || !event.endTime) return 'Tüm gün';
  if (event.repeat !== 'none' || event.startDate === event.endDate) {
    return event.startTime === event.endTime ? event.startTime : `${event.startTime} – ${event.endTime}`;
  }
  if (date === event.startDate) return `${event.startTime}, başlıyor`;
  if (date === event.endDate) return `${event.endTime}, bitiyor`;
  return 'Tüm gün';
}

/** Kaydetmeden önce kontrol eder; sorun yoksa boş metin döner. */
export function draftProblem(draft: EventDraft) {
  if (!draft.title.trim()) return 'Etkinliğin adını yaz.';
  if (!draft.startDate || !draft.endDate) return 'Etkinliğin tarihini seç.';
  if (draft.endDate < draft.startDate) return 'Bitiş tarihi başlangıçtan önce olamaz.';
  if (Boolean(draft.startTime) !== Boolean(draft.endTime)) return 'Başlangıç ve bitiş saatini seç.';
  if (draft.startTime && draft.endTime && draft.startDate === draft.endDate && draft.endTime <= draft.startTime) {
    return 'Bitiş saati başlangıçtan sonra olmalı.';
  }
  if (draft.repeatUntil && draft.repeatUntil < draft.startDate) return 'Tekrarın son günü başlangıçtan önce olamaz.';
  return '';
}

export type EventRow = {
  id: string; title: string; note: string; start_date: string; end_date: string;
  start_time: string | null; end_time: string | null; repeat: Repeat; repeat_until: string | null;
};
export const eventColumns = 'id,title,note,start_date,end_date,start_time,end_time,repeat,repeat_until';

export const fromRow = (row: EventRow): CalendarEvent => ({
  id: row.id, source: 'own', title: row.title, note: row.note,
  startDate: row.start_date, endDate: row.end_date,
  startTime: row.start_time?.slice(0, 5), endTime: row.end_time?.slice(0, 5),
  repeat: row.repeat, repeatUntil: row.repeat_until ?? undefined,
});

export const toRow = (draft: EventDraft): Omit<EventRow, 'id'> => ({
  title: draft.title.trim(), note: draft.note.trim(),
  start_date: draft.startDate,
  end_date: draft.repeat === 'none' ? draft.endDate : draft.startDate,
  start_time: draft.startTime || null, end_time: draft.endTime || null,
  repeat: draft.repeat, repeat_until: draft.repeat === 'none' ? null : draft.repeatUntil || null,
});

export type GoogleEvent = {
  id: string; status?: string; summary?: string; description?: string; htmlLink?: string; eventType?: string;
  start?: { date?: string; dateTime?: string }; end?: { date?: string; dateTime?: string };
  transparency?: string;
  attendees?: { self?: boolean; responseStatus?: string }[];
};

const istanbulTime = (date: Date) =>
  date.toLocaleTimeString('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });

/** Google etkinliğini takvimin diline çevirir; iptal edilen ve reddedilenler gösterilmez. */
export function fromGoogle(item: GoogleEvent, calendar: { id: string; name: string; color?: string }): CalendarEvent | null {
  if (item.status === 'cancelled' || item.eventType === 'workingLocation') return null;
  if (item.attendees?.some((person) => person.self && person.responseStatus === 'declined')) return null;
  const base = {
    id: `google:${calendar.id}:${item.id}`, source: 'google' as const, repeat: 'none' as const,
    title: item.summary?.trim() || 'Başlıksız etkinlik', note: '',
    calendar: calendar.name, color: calendar.color, link: item.htmlLink,
    ...(item.transparency === 'transparent' ? { free: true } : {}),
  };
  if (item.start?.date) {
    // Google'da tüm gün süren etkinliğin bitiş tarihi, son günün ertesidir.
    const last = item.end?.date ? addDays(item.end.date, -1) : item.start.date;
    return { ...base, startDate: item.start.date, endDate: last < item.start.date ? item.start.date : last };
  }
  if (!item.start?.dateTime) return null;
  const start = new Date(item.start.dateTime);
  const end = new Date(item.end?.dateTime ?? item.start.dateTime);
  // Gece yarısı biten etkinlik ertesi güne taşmaz.
  const lastMoment = end > start ? new Date(end.getTime() - 1) : end;
  return {
    ...base, startDate: dateKey(start), endDate: dateKey(lastMoment),
    startTime: istanbulTime(start), endTime: istanbulTime(end),
  };
}
