import { addDays, availableTasks, type Day } from './planner';
import { hasProgress } from './prayers';

export type Runs = { current: number; longest: number; comebacks: number };
/** Bu kadar planlı gün boş geçtikten sonra atılan ilk adım, geri dönüş sayılır. */
export const COMEBACK_AFTER = 3;

/**
 * Devam zincirini ilk günden bugüne yürür. En az bir görevin tamamlandığı ya da bir vaktin işaretlendiği gün zincire eklenir;
 * mola günleri ve Seri Koruma Modu günleri zinciri ne uzatır ne kırar. Bugün bitmeden zincir kırılmaz.
 */
export function journeyRuns(days: Day[], today: string): Runs {
  const byDate = new Map(days.map(day => [day.date, day]));
  const first = days.reduce((earliest, day) => day.date < earliest ? day.date : earliest, today);
  let current = 0, longest = 0, comebacks = 0, missed = 0, started = false;
  for (let date = first; date <= today; date = addDays(date, 1)) {
    const day = byDate.get(date);
    if (day && availableTasks(day).some(hasProgress)) {
      if (started && missed >= COMEBACK_AFTER) comebacks++;
      started = true;
      missed = 0;
      longest = Math.max(longest, ++current);
    } else if (date === today || (day && (!day.tasks.length || day.cyclePaused))) continue;
    else { current = 0; missed++; }
  }
  return { current, longest, comebacks };
}

export const streakLength = (days: Day[], today: string) => journeyRuns(days, today).current;
/** Bugünden hemen önce, ilk adımdan beri kaç planlı gün boş geçti. */
export function missedBefore(days: Day[], today: string) {
  const past = days.filter(day => day.date < today && availableTasks(day).length && !day.cyclePaused)
    .sort((a, b) => b.date.localeCompare(a.date));
  const index = past.findIndex(day => day.tasks.some(hasProgress));
  return index < 0 ? 0 : index;
}
