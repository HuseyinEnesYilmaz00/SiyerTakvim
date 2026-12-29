export const defaultTimezone = 'Europe/Istanbul';
export const defaultReminderTime = '21:30';
/** Kesinti sonrası çok geç kalan hatırlatma gönderilmez, sıradaki güne bırakılır. */
export const lateLimitMs = 2 * 60 * 60 * 1000;

export function validTimezone(value: unknown): string {
  if (typeof value !== 'string' || !value || value.length > 80) return defaultTimezone;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return value;
  } catch { return defaultTimezone; }
}

function wallClock(at: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(at);
  const read = (type: string) => Number(parts.find(part => part.type === type)!.value);
  return Date.UTC(read('year'), read('month') - 1, read('day'), read('hour'), read('minute'), read('second'));
}

/** Yerel günün verilen saatini UTC'ye çevirir; yaz saati geçişlerini hesaba katar. */
function slotOn(localDay: number, hours: number, minutes: number, timezone: string) {
  const wanted = localDay + (hours * 60 + minutes) * 60_000;
  let guess = wanted;
  for (let step = 0; step < 2; step++) guess += wanted - wallClock(new Date(guess), timezone);
  return guess;
}

/** Haftalık özet pazar akşamı gelir. Hatırlatması daha erken olanlara o gün bir kez de bu saatte gönderilir. */
const eveningStart = 17;
const weeklyHour = 20;

function slotsAround(reminderTime: string, timezone: string, now: Date) {
  const zone = validTimezone(timezone);
  const [hours, minutes] = reminderTime.split(':').map(Number);
  const local = new Date(wallClock(now, zone));
  const today = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  return [-1, 0, 1, 2].flatMap(offset => {
    const day = today + offset * 86_400_000;
    const sunday = new Date(day).getUTCDay() === 0;
    const daily = { at: slotOn(day, hours, minutes, zone), hour: hours, weekly: sunday && hours >= eveningStart };
    return sunday && !daily.weekly
      ? [daily, { at: slotOn(day, weeklyHour, 0, zone), hour: weeklyHour, weekly: true }] : [daily];
  });
}

/** Hatırlatma saatinin şu andan sonraki ilk karşılığı. */
export function nextReminderAt(reminderTime: string, timezone: string, now: Date): Date {
  return new Date(slotsAround(reminderTime, timezone, now).find(slot => slot.at > now.getTime())!.at);
}

/** Şu an gönderilmesi gereken hatırlatma; vakti çoktan geçtiyse null. */
export function currentSlot(reminderTime: string, timezone: string, now: Date) {
  const last = slotsAround(reminderTime, timezone, now).filter(slot => slot.at <= now.getTime()).pop()!;
  return now.getTime() - last.at < lateLimitMs ? last : null;
}

export function localDate(at: Date, timezone: string, addDays = 0): string {
  const shifted = new Date(wallClock(at, validTimezone(timezone)) + addDays * 86_400_000);
  return shifted.toISOString().slice(0, 10);
}
