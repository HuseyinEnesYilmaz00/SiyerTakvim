import { specialDayFor } from './special-days';

/** 2429 sayılı Kanun'daki sabit tarihli resmî tatiller (ay-gün). Bayram günleri special-days.ts içindedir. */
const publicHolidays: Record<string, string> = {
  '01-01': 'Yılbaşı',
  '04-23': 'Ulusal Egemenlik ve Çocuk Bayramı',
  '05-01': 'Emek ve Dayanışma Günü',
  '05-19': "Atatürk'ü Anma, Gençlik ve Spor Bayramı",
  '07-15': 'Demokrasi ve Millî Birlik Günü',
  '08-30': 'Zafer Bayramı',
  '10-29': 'Cumhuriyet Bayramı',
};

export type CalendarMark = { title: string; kind: 'resmi' | 'dini' };

/** Takvimde o güne düşen resmî tatil ve dinî günler. */
export function marksFor(date: string): CalendarMark[] {
  const holiday = publicHolidays[date.slice(5)];
  const special = specialDayFor(date);
  return [
    ...(holiday ? [{ title: holiday, kind: 'resmi' as const }] : []),
    ...(special ? [{ title: special.title, kind: 'dini' as const }] : []),
  ];
}
