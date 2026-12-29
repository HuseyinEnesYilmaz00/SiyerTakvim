import {
  availableTasks, makePlan, mergePlan, PLAN_DAYS, PLAN_VERSION,
  type Day, type Profile, type WeeklyReview,
} from './planner';
import { addDays, mondayOf } from './hijri';
import { hasProgress, taskShare } from './prayers';

export type AdaptedPlan = { profile: Profile; days: Day[]; review?: WeeklyReview };

const roundRate = (value: number) => Math.round(value * 1000) / 1000;
/** Kullanıcının önünde en az bu kadar planlı gün kalır. */
const MIN_DAYS_AHEAD = 28;
const AWAY_DAYS = 14;

function reviewWeek(profile: Profile, days: Day[], today: string): WeeklyReview | undefined {
  const weekStart = mondayOf(today);
  const previousWeekStart = addDays(weekStart, -7);
  const last = profile.weeklyReviews?.at(-1);
  const taskGroups = days.filter(day => day.date >= previousWeekStart && day.date < weekStart).map(availableTasks);
  const totalTasks = taskGroups.reduce((total, tasks) => total + tasks.length, 0);
  const completedTasks = taskGroups.reduce((total, tasks) => total + tasks.filter(task => task.done).length, 0);
  const scheduledDays = taskGroups.filter(tasks => tasks.length > 0).length;
  const activeDays = taskGroups.filter(tasks => tasks.some(hasProgress)).length;
  // Beş vaktin işaretlenen kısmı da emeğe sayılır.
  const completionRate = totalTasks
    ? taskGroups.flat().reduce((total, task) => total + taskShare(task), 0) / totalTasks : 0;
  const consistencyRate = scheduledDays ? activeDays / scheduledDays : 0;
  const score = completionRate * 0.7 + consistencyRate * 0.3;

  const firstDay = days.reduce((first, day) => day.date < first ? day.date : first, today);
  const lastDone = days.reduce((latest, day) =>
    day.date > latest && day.tasks.some(hasProgress) ? day.date : latest, '');
  const away = firstDay <= addDays(today, -AWAY_DAYS) && lastDone < addDays(today, -AWAY_DAYS);
  const alreadyRestarted = last?.action === 'restart' && last.weekStart > lastDone;
  const restart = away && !alreadyRestarted;
  // Daha önce değerlendirilmiş günler ikinci kez sayılmaz.
  const due = totalTasks > 0 && (!last || last.weekStart <= previousWeekStart);
  if (!restart && !due) return undefined;

  // Birkaç günlük ilk hafta, yükü değiştirmek için yeterli bilgi vermez.
  const action: WeeklyReview['action'] = restart ? 'restart' : scheduledDays < 4 ? 'maintain' :
    score >= 0.8 ? 'increase' : score >= 0.5 ? 'maintain' : 'ease';
  const factor = { increase: 1.1, maintain: 1, ease: 0.85, restart: 0.7 }[action];
  const previousLoad = Math.min(1, profile.adaptiveLoad ?? 1);
  return {
    weekStart, previousWeekStart, completedTasks, totalTasks, activeDays, scheduledDays,
    completionRate: roundRate(completionRate), consistencyRate: roundRate(consistencyRate), score: roundRate(score),
    action, loadFactor: roundRate(Math.min(1, Math.max(0.6, previousLoad * factor))),
  };
}

/**
 * Uygulama açıldığında planı günceller: geçen haftayı değerlendirir, planı ileriye uzatır ve
 * eski motorla üretilmiş planları yeniler. Yapılacak bir şey yoksa null döner.
 */
export function weeklyAdaptation(profile: Profile, days: Day[], today: string): AdaptedPlan | null {
  if (!days.length) return null;
  const review = reviewWeek(profile, days, today);
  const outdated = profile.planVersion !== PLAN_VERSION;
  const lastDay = days.reduce((latest, day) => day.date > latest ? day.date : latest, days[0].date);
  if (!review && !outdated && lastDay >= addDays(today, MIN_DAYS_AHEAD)) return null;

  const completedToday = days.some(day => day.date === today && day.tasks.some(hasProgress));
  const regenerateFrom = completedToday ? addDays(today, 1) : today;
  const rampStart = profile.rampStart ?? days[0].date;
  // Artış haftaya bağlıdır: iyi hafta bir adım öne alır, zor hafta bekletir, uzun ara baştan başlatır.
  const nextRampStart = review?.action === 'restart' ? regenerateFrom :
    review?.action === 'increase' ? addDays(rampStart, -7) :
    review?.action === 'ease' ? addDays(rampStart, 7) : rampStart;
  const nextProfile: Profile = {
    ...profile, planVersion: PLAN_VERSION, rampStart: nextRampStart,
    adaptiveLoad: review?.loadFactor ?? Math.min(1, profile.adaptiveLoad ?? 1),
    weeklyReviews: review ? [...(profile.weeklyReviews ?? []), review].slice(-26) : profile.weeklyReviews,
  };

  const history = days.filter(day => day.date < regenerateFrom);
  const planned = days.filter(day => day.date >= regenerateFrom);
  const fresh = makePlan(nextProfile, regenerateFrom, PLAN_DAYS);
  const kept = new Map(planned.map(day => [day.date, day]));
  const future = review || outdated
    ? mergePlan(planned, fresh)
    : fresh.map(day => kept.get(day.date) ?? day);
  return { profile: nextProfile, days: [...history, ...future], review };
}

export function weeklyReviewMessage(review: WeeklyReview) {
  if (review.action === 'restart') return 'Tekrar hoş geldin. Planın bugünden, daha hafif bir başlangıçla yenilendi. Geçmiş ilerlemen duruyor.';
  if (review.totalTasks === 0) return 'Geçen hafta değerlendirmeye yetecek planlı görev yoktu. Bu hafta mevcut düzen korunuyor.';
  const percentage = Math.round(review.score * 100);
  if (review.action === 'increase') return `Geçen haftaki devamın %${percentage}. Planın hedeflerine doğru bir adım daha ilerledi.`;
  if (review.action === 'maintain') return `Geçen haftaki devamın %${percentage}. Bu hafta mevcut düzen korunuyor.`;
  return `Geçen haftaki devamın %${percentage}. Bu hafta program biraz hafifletildi; geçmiş ilerlemen korunuyor.`;
}
