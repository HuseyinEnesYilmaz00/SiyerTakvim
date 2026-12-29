import { taskTitle, type Task } from './planner';
import { isPrayerTask, prayerLabels, type Prayer } from './prayers';

/** Metinler hazırdır; hiçbir servise bağlanmaz. Kaçırılan gün için suçlayan dil kullanılmaz. */
const praise = [
  'Eline sağlık.', 'Güzel gidiyorsun.', 'Bir adım daha tamam.', 'Bunu da yaptın.',
  'Az ama sürekli, işte böyle.', 'Kendine verdiğin sözü tuttun.', 'Emeğin boşa gitmez.',
];
const dayPraise = [
  'Bugünün hepsi tamam. Eline sağlık.', 'Bugünü güzelce tamamladın.', 'Bugünlük bu kadar. Gönül rahatlığıyla dinlen.',
];
const pick = (list: string[], seed: number) => list[Math.abs(seed) % list.length];

/** Yapılan işi adıyla anan kısa övgü; genel övgüden daha inandırıcıdır. */
function specificPraise(task: Task) {
  const amount = task.pages ?? task.targetAmount;
  if (task.targetUnit === 'pages' && amount) return `${taskTitle(task)}: ${amount} sayfa tamam. Eline sağlık.`;
  if (task.targetUnit === 'minutes' && amount) return `${taskTitle(task)}: ${amount} dakikanı ayırdın. Ne güzel.`;
  if (isPrayerTask(task)) return 'Beş vaktin beşi de tamam. Allah kabul etsin.';
  if (task.targetUnit === 'glasses') return 'Suyunu içtin, bedenine iyi baktın.';
  return undefined;
}

/** `done`, az önce tamamlanan görev dahil sayıdır. */
export function taskPraise(task: Task, done: number, total: number, streak: number, seed: number) {
  if (done >= total) return pick(dayPraise, seed);
  if (done === 1 && streak > 1) return `Zincirin ${streak} güne çıktı.`;
  if (total - done === 1) return 'Harika, son bir adım kaldı.';
  return specificPraise(task) ?? pick(praise, seed);
}

/** Tek bir vakit işaretlendiğinde söylenir; kalan vakitler hatırlatılmaz. */
export function prayerPraise(prayer: Prayer, firstToday: boolean, streak: number) {
  if (firstToday && streak > 1) return `Zincirin ${streak} güne çıktı.`;
  return `${prayerLabels[prayer]} namazın kabul olsun.`;
}

/** Bugünün listesinin üstünde duran tek cümle. */
export function dayEncouragement({ done, total, streak, missed, started = done > 0 }: {
  done: number; total: number; streak: number; missed: number;
  /** Tamamlanan görev olmasa da bir vakit işaretlendiyse true. */
  started?: boolean;
}) {
  if (!total) return '';
  if (done >= total) return 'Bugünün hepsi tamam. Eline sağlık.';
  if (!started) {
    if (missed > 0) return 'Ara vermek yolun parçası. Bugün tek bir adım yeter.';
    if (streak > 1) return `${streak} gündür devam ediyorsun. Bugün de tek bir adım yeter.`;
    return 'Küçük bir adımla başla, gerisi gelir.';
  }
  if (done && total - done === 1) return 'Son bir adım kaldı.';
  if (done * 2 >= total) return 'Yarısı tamam, ritmin güzel.';
  return 'Güzel başladın, bugün de devam ettin.';
}
