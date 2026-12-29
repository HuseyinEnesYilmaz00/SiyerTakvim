import { addDays, dayOffset, hijriDate, hijriMonths, mondayOf } from './hijri';

export const monthOf = (key: string) => key.slice(0, 7);

/** "2026-12" biçimindeki aydan ileri veya geri gider. */
export function shiftMonth(month: string, amount: number) {
  const [year, index] = month.split('-').map(Number);
  const total = year * 12 + index - 1 + amount;
  return `${Math.floor(total / 12)}-${String(total % 12 + 1).padStart(2, '0')}`;
}

/** Ayın pazartesiden başlayan tam haftaları; komşu ayların günleri de yer alır. */
export function monthGrid(month: string) {
  const first = `${month}-01`;
  const last = addDays(`${shiftMonth(month, 1)}-01`, -1);
  const start = mondayOf(first);
  return Array.from({ length: Math.ceil((dayOffset(last, start) + 1) / 7) * 7 }, (_, index) => addDays(start, index));
}

/** Miladi aya denk gelen Hicrî aylar: "Cemaziyelahir – Recep 1448". */
export function hijriSpan(month: string) {
  const from = hijriDate(`${month}-01`);
  const to = hijriDate(addDays(`${shiftMonth(month, 1)}-01`, -1));
  const name = (value: typeof from) => hijriMonths[value.month - 1];
  if (from.year !== to.year) return `${name(from)} ${from.year} – ${name(to)} ${to.year}`;
  // 29 veya 30 günlük Hicrî ay, 31 günlük bir ayın içinde kalıp üç aya yayılabilir.
  const middle = hijriDate(addDays(`${month}-01`, 15));
  const names = [...new Set([name(from), name(middle), name(to)])];
  return `${names.join(' – ')} ${to.year}`;
}

export const longDate = (key: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString('tr-TR', { timeZone: 'UTC', ...options });
