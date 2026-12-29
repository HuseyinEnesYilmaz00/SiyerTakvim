import { availableTasks, dateKey, type Day } from './planner';
import { hasProgress } from './prayers';
import { journeyRuns } from './streak';

export type BadgeCategory = 'task' | 'day' | 'streak' | 'reflection' | 'comeback';
export type BadgeStats = {
  completedTasks: number;
  activeDays: number;
  completedDays: number;
  /** Süren zincir; zincir koparsa sıfırlanır. */
  streak: number;
  /** Bugüne kadarki en uzun zincir; kazanılan rozet bununla korunur. */
  longestStreak: number;
  comebacks: number;
  reflections: number;
};
export type BadgeDefinition = {
  id: string;
  title: string;
  description: string;
  category: BadgeCategory;
  stat: 'completedTasks' | 'activeDays' | 'completedDays' | 'longestStreak' | 'reflections' | 'comebacks';
  goal: number;
};

export const badgeDefinitions: BadgeDefinition[] = [
  { id: 'first-step', title: 'İlk Adım', description: 'İlk etkinliğini tamamladın.', category: 'task', stat: 'completedTasks', goal: 1 },
  { id: 'three-tasks', title: 'Güzel Başlangıç', description: '3 etkinliği tamamladın.', category: 'task', stat: 'completedTasks', goal: 3 },
  { id: 'ten-tasks', title: 'Kararlı Adımlar', description: '10 etkinliği tamamladın.', category: 'task', stat: 'completedTasks', goal: 10 },
  { id: 'twenty-tasks', title: 'Ritmini Buldun', description: '20 etkinliği tamamladın.', category: 'task', stat: 'completedTasks', goal: 20 },
  { id: 'fifty-tasks', title: 'Bereketli Emek', description: '50 etkinliği tamamladın.', category: 'task', stat: 'completedTasks', goal: 50 },
  { id: 'hundred-tasks', title: 'Yüz Güzel Adım', description: '100 etkinliği tamamladın.', category: 'task', stat: 'completedTasks', goal: 100 },
  { id: 'two-fifty-tasks', title: 'Azim Yolcusu', description: '250 etkinliği tamamladın.', category: 'task', stat: 'completedTasks', goal: 250 },
  { id: 'xyedh', title: 'XYEDH', description: 'Allah birdir kapı bin. bin görev tamamladınız, Tebrikler!', category: 'task', stat: 'completedTasks', goal: 1000 },
  { id: 'complete-day', title: 'Gün Tamam', description: 'Bir günün bütün etkinliklerini tamamladın.', category: 'day', stat: 'completedDays', goal: 1 },
  { id: 'three-complete-days', title: 'Üç Bereketli Gün', description: '3 günün bütün etkinliklerini tamamladın.', category: 'day', stat: 'completedDays', goal: 3 },
  { id: 'three-days', title: 'Üç Gün', description: '3 farklı günde yolculuğuna devam ettin.', category: 'day', stat: 'activeDays', goal: 3 },
  { id: 'seven-days', title: 'Bir Haftalık Yol', description: '7 farklı günde etkinlik tamamladın.', category: 'day', stat: 'activeDays', goal: 7 },
  { id: 'seven-complete-days', title: 'Dolu Dolu Bir Hafta', description: '7 günün bütün etkinliklerini tamamladın.', category: 'day', stat: 'completedDays', goal: 7 },
  { id: 'fourteen-days', title: 'İstikrar', description: '14 farklı günde etkinlik tamamladın.', category: 'day', stat: 'activeDays', goal: 14 },
  { id: 'thirty-days', title: 'Bir Aylık Sadakat', description: '30 farklı günde etkinlik tamamladın.', category: 'day', stat: 'activeDays', goal: 30 },
  { id: 'hundred-days', title: 'Yüz Günün İzi', description: '100 farklı günde etkinlik tamamladın.', category: 'day', stat: 'activeDays', goal: 100 },
  { id: 'three-streak', title: 'Devam Ateşi', description: '3 günlük devam zinciri kurdun.', category: 'streak', stat: 'longestStreak', goal: 3 },
  { id: 'seven-streak', title: 'Sağlam Zincir', description: '7 gün boyunca devam ettin.', category: 'streak', stat: 'longestStreak', goal: 7 },
  { id: 'fourteen-streak', title: 'İki Haftalık Seri', description: '14 gün boyunca devam ettin.', category: 'streak', stat: 'longestStreak', goal: 14 },
  { id: 'twenty-one-streak', title: 'Alışkanlığa Dönüştü', description: '21 gün boyunca devam ettin.', category: 'streak', stat: 'longestStreak', goal: 21 },
  { id: 'thirty-streak', title: 'Sarsılmaz Devam', description: '30 gün boyunca devam ettin.', category: 'streak', stat: 'longestStreak', goal: 30 },
  { id: 'sixty-streak', title: 'İki Aylık Yol', description: '60 gün boyunca devam ettin.', category: 'streak', stat: 'longestStreak', goal: 60 },
  { id: 'hundred-streak', title: 'Yüz Gün Yan Yana', description: '100 gün boyunca devam ettin.', category: 'streak', stat: 'longestStreak', goal: 100 },
  { id: 'comeback', title: 'Yeniden Başladın', description: 'Ara verdikten sonra geri döndün. En kıymetli adım bu.', category: 'comeback', stat: 'comebacks', goal: 1 },
  { id: 'three-comebacks', title: 'Vazgeçmeyen', description: '3 kez ara verip 3 kez geri döndün.', category: 'comeback', stat: 'comebacks', goal: 3 },
  { id: 'first-reflection', title: 'Günün İzi', description: 'İlk mühürlü günlük notunu yazdın.', category: 'reflection', stat: 'reflections', goal: 1 },
  { id: 'three-reflections', title: 'Kalbinin Sesleri', description: '3 günün hissini Ramazan’a emanet ettin.', category: 'reflection', stat: 'reflections', goal: 3 },
  { id: 'seven-reflections', title: 'Kalbe Dönüş', description: '7 günün hissini Ramazan’a emanet ettin.', category: 'reflection', stat: 'reflections', goal: 7 },
  { id: 'fourteen-reflections', title: 'İç Dünyanın Haritası', description: '14 mühürlü günlük notu yazdın.', category: 'reflection', stat: 'reflections', goal: 14 },
  { id: 'thirty-reflections', title: 'Ramazan’a Mektuplar', description: '30 günün hissini Ramazan’a emanet ettin.', category: 'reflection', stat: 'reflections', goal: 30 },
];

export function badgeStats(days: Day[], today = dateKey(new Date())): BadgeStats {
  const runs = journeyRuns(days, today);
  const completedTasks = days.flatMap(day => day.tasks).filter(task => task.done).length;
  const activeDays = days.filter(day => day.tasks.some(hasProgress)).length;
  const completedDays = days.filter(day => {
    const tasks = availableTasks(day);
    return tasks.length > 0 && tasks.every(task => task.done);
  }).length;
  return {
    completedTasks,
    activeDays,
    completedDays,
    streak: runs.current,
    longestStreak: runs.longest,
    comebacks: runs.comebacks,
    reflections: days.filter(day => day.reflection).length,
  };
}

export const isEarned = (badge: BadgeDefinition, stats: BadgeStats) => stats[badge.stat] >= badge.goal;

export function earnedBadges(days: Day[], today?: string) {
  const stats = badgeStats(days, today);
  return badgeDefinitions.filter(badge => isEarned(badge, stats));
}

export function newlyEarnedBadges(previous: Day[], next: Day[], today?: string) {
  const previousIds = new Set(earnedBadges(previous, today).map(badge => badge.id));
  return earnedBadges(next, today).filter(badge => !previousIds.has(badge.id));
}

/** Rozete ne kadar yaklaşıldığı. Zincir rozetlerinde süren zincir sayılır, çünkü günler art arda gelmelidir. */
export function badgeProgress(badge: BadgeDefinition, stats: BadgeStats) {
  if (isEarned(badge, stats)) return { value: badge.goal, goal: badge.goal, share: 1 };
  const value = badge.stat === 'longestStreak' ? stats.streak : stats[badge.stat];
  return { value, goal: badge.goal, share: value / badge.goal };
}

const remainingLabels: Record<BadgeDefinition['stat'], string> = {
  completedTasks: 'görev', activeDays: 'gün', completedDays: 'tam gün', longestStreak: 'gün art arda',
  reflections: 'not', comebacks: 'dönüş',
};
export function badgeRemaining(badge: BadgeDefinition, stats: BadgeStats) {
  const { value, goal } = badgeProgress(badge, stats);
  return `${goal - value} ${remainingLabels[badge.stat]} kaldı`;
}

/** Her dizinin sıradaki rozeti. Geri dönüş rozetleri hedef gösterilmez; ara vermeye teşvik etmemeli. */
export function upcomingBadges(stats: BadgeStats) {
  const series = new Set<string>();
  return badgeDefinitions.filter(badge => {
    if (badge.category === 'comeback' || isEarned(badge, stats) || series.has(badge.stat)) return false;
    series.add(badge.stat);
    return true;
  }).sort((a, b) => badgeProgress(b, stats).share - badgeProgress(a, stats).share || a.goal - b.goal);
}
