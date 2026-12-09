import {
  addDays, availableTasks, dayOffset, makePlan, seasonEnd, seasonStart,
  type Day, type Profile, type WeeklyReview,
} from './planner';

export type AdaptedPlan = { profile: Profile; days: Day[]; review: WeeklyReview };

const roundRate = (value: number) => Math.round(value * 1000) / 1000;

export function weeklyAdaptation(profile: Profile, days: Day[], today: string): AdaptedPlan | null {
  if (today < addDays(seasonStart, 7) || today >= seasonEnd) return null;
  const weekIndex = Math.floor(dayOffset(today, seasonStart) / 7);
  const weekStart = addDays(seasonStart, weekIndex * 7);
  if (profile.weeklyReviews?.some(review => review.weekStart === weekStart)) return null;

  const previousWeekStart = addDays(weekStart, -7);
  const previousDays = days.filter(day => day.date >= previousWeekStart && day.date < weekStart);
  const taskGroups = previousDays.map(day => availableTasks(day));
  const totalTasks = taskGroups.reduce((total, tasks) => total + tasks.length, 0);
  const completedTasks = taskGroups.reduce((total, tasks) => total + tasks.filter(task => task.done).length, 0);
  const scheduledDays = taskGroups.filter(tasks => tasks.length > 0).length;
  const activeDays = taskGroups.filter(tasks => tasks.some(task => task.done)).length;
  const completionRate = totalTasks ? completedTasks / totalTasks : 0;
  const consistencyRate = scheduledDays ? activeDays / scheduledDays : 0;
  const score = completionRate * 0.7 + consistencyRate * 0.3;
  const performanceFactor = totalTasks === 0 ? 1 : score >= 0.95 ? 1.4 :
    score >= 0.8 ? 1.25 : score >= 0.65 ? 1.12 : score >= 0.5 ? 1 : 0.85;
  const action: WeeklyReview['action'] = performanceFactor > 1 ? 'increase' :
    performanceFactor < 1 ? 'ease' : 'maintain';
  const previousLoad = profile.adaptiveLoad ?? 1;
  const loadFactor = Math.min(2.5, Math.max(0.6, previousLoad * performanceFactor));
  const review: WeeklyReview = {
    weekStart, previousWeekStart, completedTasks, totalTasks, activeDays, scheduledDays,
    completionRate: roundRate(completionRate), consistencyRate: roundRate(consistencyRate), score: roundRate(score),
    action, loadFactor: roundRate(loadFactor),
  };
  const nextProfile: Profile = {
    ...profile, adaptiveLoad: review.loadFactor, weeklyReviews: [...(profile.weeklyReviews ?? []), review],
  };
  const completedToday = days.some(day => day.date === today && day.tasks.some(task => task.done));
  const regenerateFrom = completedToday ? addDays(today, 1) : today;
  if (regenerateFrom >= seasonEnd) return { profile: nextProfile, days, review };
  const history = days.filter(day => day.date < regenerateFrom);
  const future = makePlan(nextProfile, regenerateFrom, dayOffset(seasonEnd, regenerateFrom));
  return { profile: nextProfile, days: [...history, ...future], review };
}

export function weeklyReviewMessage(review: WeeklyReview) {
  if (review.totalTasks === 0) return 'Geçen hafta değerlendirmeye yetecek planlı görev yoktu. Bu hafta mevcut düzen korunuyor.';
  const percentage = Math.round(review.score * 100);
  if (review.action === 'increase') return `Geçen haftaki devamın %${percentage}. Bu haftanın yükü başarına göre ×${review.loadFactor.toFixed(2)} seviyesine çıktı.`;
  if (review.action === 'maintain') return `Geçen haftaki devamın %${percentage}. Bu hafta mevcut düzen korunuyor.`;
  return `Geçen haftaki devamın %${percentage}. Bu hafta program biraz hafifletildi; geçmiş ilerlemen korunuyor.`;
}
