/**
 * Tarih yardımcıları ve yıl boyu Hicrî takvim.
 * Ay başları Ümmü'l-Kurâ takviminden gelir. Testler, 1448–1449 yıllarının dinî günlerini
 * yayımlanmış 2026–2027 listesiyle karşılaştırır; yeni yılın listesi çıkınca testi genişlet.
 */
export const dateKey = (date: Date) => date.toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
export const dayDate = (key: string) => new Date(key + 'T12:00:00+03:00');
export const dayOffset = (date: string, start: string) =>
  Math.round((dayDate(date).getTime() - dayDate(start).getTime()) / 86_400_000);
export const addDays = (key: string, amount: number) => {
  const date = dayDate(key);
  date.setUTCDate(date.getUTCDate() + amount);
  return dateKey(date);
};
export const weekdayOf = (key: string) => dayDate(key).getUTCDay();
/** Haftalar pazartesi başlar. */
export const mondayOf = (key: string) => addDays(key, -((weekdayOf(key) + 6) % 7));

export const hijriMonths = [
  'Muharrem', 'Safer', 'Rebiülevvel', 'Rebiülahir', 'Cemaziyelevvel', 'Cemaziyelahir',
  'Recep', 'Şaban', 'Ramazan', 'Şevval', 'Zilkade', 'Zilhicce',
] as const;
export const RECEP = 7;
export const SABAN = 8;
export const RAMAZAN = 9;
export const SEVVAL = 10;
export const ZILHICCE = 12;

export type HijriDate = { day: number; month: number; year: number };
const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC',
});
const cache = new Map<string, HijriDate>();

export function hijriDate(key: string): HijriDate {
  const known = cache.get(key);
  if (known) return known;
  const parts = Object.fromEntries(formatter.formatToParts(dayDate(key)).map(part => [part.type, part.value]));
  const value = { day: Number(parts.day), month: Number(parts.month), year: Number(parts.year) };
  cache.set(key, value);
  return value;
}

export function hijriLabel(key: string) {
  const { day, month, year } = hijriDate(key);
  return `${day} ${hijriMonths[month - 1]} ${year}`;
}

export const hijriMonthStart = (key: string) => addDays(key, 1 - hijriDate(key).day);
export function nextHijriMonthStart(key: string) {
  const candidate = addDays(hijriMonthStart(key), 29);
  return hijriDate(candidate).day === 1 ? candidate : addDays(candidate, 1);
}
export const previousHijriMonthStart = (key: string) => hijriMonthStart(addDays(hijriMonthStart(key), -1));
export const isRamadan = (key: string) => hijriDate(key).month === RAMAZAN;

/** Tarih Ramazan içindeyse o Ramazan'ın, değilse sıradaki Ramazan'ın ilk günü. */
export function ramadanStartFor(key: string) {
  let start = hijriMonthStart(key);
  while (hijriDate(start).month !== RAMAZAN) start = nextHijriMonthStart(start);
  return start;
}

/** Nafile orucun plana yazılmadığı günler: Ramazan, Ramazan Bayramı'nın ilk günü ve Kurban Bayramı günleri. */
export function voluntaryFastAllowed(key: string) {
  const { day, month } = hijriDate(key);
  if (month === RAMAZAN) return false;
  if (month === SEVVAL && day === 1) return false;
  return !(month === ZILHICCE && day >= 10 && day <= 13);
}
