import { availableTasks, type Day } from './planner';

/** public/sw.js bildirim gelince o günün sayısını buradan okur. */
const cacheName = 'siyer-push';
const cacheKey = '/__badge';

export const remainingTasks = (day: Day) => availableTasks(day).filter((task) => !task.done).length;

/** Bugünden sonraki her gün için kalan görev sayısı. Görev adları yazılmaz. */
export const badgeCounts = (days: Day[], today: string): Record<string, number> =>
  Object.fromEntries(days.filter((day) => day.date >= today).map((day) => [day.date, remainingTasks(day)]));

const supported = () => 'setAppBadge' in navigator;

/** Uygulama simgesinde bugün kalan görev sayısını gösterir. Android desteklemez; orada hiçbir şey yapmaz. */
export async function showBadge(days: Day[], today: string) {
  if (!supported()) return;
  const counts = badgeCounts(days, today);
  try {
    // 0, sayıyı simgeden kaldırır.
    await navigator.setAppBadge(counts[today] ?? 0);
    await (await caches.open(cacheName)).put(cacheKey, Response.json(counts));
  } catch { /* Bildirim izni yoksa veya depolama kapalıysa simge sayısız kalır. */ }
}

/** Oturum kapalıyken simgede önceki hesabın sayısı kalmaz. */
export async function clearBadge() {
  if (!supported()) return;
  try {
    await navigator.clearAppBadge();
    await (await caches.open(cacheName)).delete(cacheKey);
  } catch { /* Gösterilen bir sayı da yoktur. */ }
}
