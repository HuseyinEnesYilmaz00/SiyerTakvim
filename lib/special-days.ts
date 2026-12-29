import { addDays, hijriDate, RAMAZAN, RECEP, SABAN, SEVVAL, weekdayOf, ZILHICCE } from './hijri';

export type SpecialDay = {
  title: string;
  kind: 'kandil' | 'baslangic' | 'bayram' | 'arefe';
};

/** Kandiller, gecesi idrak edilen günün tarihinde gösterilir. */
export function specialDayFor(date: string): SpecialDay | undefined {
  const { day, month } = hijriDate(date);
  if (month === 1 && day === 1) return { title: 'Hicrî Yılbaşı', kind: 'baslangic' };
  if (month === 1 && day === 10) return { title: 'Aşure Günü', kind: 'baslangic' };
  if (month === 3 && day === 11) return { title: 'Mevlid Kandili', kind: 'kandil' };
  if (month === RECEP) {
    const regaib = day <= 7 && weekdayOf(date) === 4;
    if (day === 1) return regaib
      ? { title: 'Üç Ayların Başlangıcı · Regaib Kandili', kind: 'kandil' }
      : { title: 'Üç Ayların Başlangıcı', kind: 'baslangic' };
    if (regaib) return { title: 'Regaib Kandili', kind: 'kandil' };
    if (day === 26) return { title: 'Miraç Kandili', kind: 'kandil' };
  }
  if (month === SABAN && day === 14) return { title: 'Berat Kandili', kind: 'kandil' };
  if (month === RAMAZAN) {
    if (day === 1) return { title: 'Ramazan Başlangıcı', kind: 'baslangic' };
    if (day === 26) return { title: 'Kadir Gecesi', kind: 'kandil' };
    if (hijriDate(addDays(date, 1)).month === SEVVAL) return { title: 'Arefe Günü', kind: 'arefe' };
  }
  if (month === SEVVAL && day <= 3) return { title: `Ramazan Bayramı ${day}. Gün`, kind: 'bayram' };
  if (month === ZILHICCE && day === 9) return { title: 'Arefe Günü', kind: 'arefe' };
  if (month === ZILHICCE && day >= 10 && day <= 13) return { title: `Kurban Bayramı ${day - 9}. Gün`, kind: 'bayram' };
  return undefined;
}
