import { availableTasks, dateKey, streakLength, type Day } from './planner';

export type BadgeCategory = 'task' | 'day' | 'streak' | 'reflection';
export type BadgeStats = {
  completedTasks: number;
  activeDays: number;
  completedDays: number;
  streak: number;
  reflections: number;
};
export type BadgeDefinition = {
  id: string;
  title: string;
  description: string;
  category: BadgeCategory;
  earned: (stats: BadgeStats) => boolean;
};

export const badgeDefinitions: BadgeDefinition[] = [
  { id: 'first-step', title: 'İlk Adım', description: 'İlk etkinliğini tamamladın.', category: 'task', earned: s => s.completedTasks >= 1 },
  { id: 'three-tasks', title: 'Güzel Başlangıç', description: '3 etkinliği tamamladın.', category: 'task', earned: s => s.completedTasks >= 3 },
  { id: 'ten-tasks', title: 'Kararlı Adımlar', description: '10 etkinliği tamamladın.', category: 'task', earned: s => s.completedTasks >= 10 },
  { id: 'twenty-tasks', title: 'Ritmini Buldun', description: '20 etkinliği tamamladın.', category: 'task', earned: s => s.completedTasks >= 20 },
  { id: 'fifty-tasks', title: 'Bereketli Emek', description: '50 etkinliği tamamladın.', category: 'task', earned: s => s.completedTasks >= 50 },
  { id: 'hundred-tasks', title: 'Yüz Güzel Adım', description: '100 etkinliği tamamladın.', category: 'task', earned: s => s.completedTasks >= 100 },
  { id: 'two-fifty-tasks', title: 'Azim Yolcusu', description: '250 etkinliği tamamladın.', category: 'task', earned: s => s.completedTasks >= 250 },
  { id: 'xyedh', title: 'XYEDH', description: 'Allah birdir kapı bin. bin görev tamamladınız, Tebrikler!', category: 'task', earned: s => s.completedTasks >= 1000 },
  { id: 'complete-day', title: 'Gün Tamam', description: 'Bir günün bütün etkinliklerini tamamladın.', category: 'day', earned: s => s.completedDays >= 1 },
  { id: 'three-complete-days', title: 'Üç Bereketli Gün', description: '3 günün bütün etkinliklerini tamamladın.', category: 'day', earned: s => s.completedDays >= 3 },
  { id: 'three-days', title: 'Üç Gün', description: '3 farklı günde yolculuğuna devam ettin.', category: 'day', earned: s => s.activeDays >= 3 },
  { id: 'seven-days', title: 'Bir Haftalık Yol', description: '7 farklı günde etkinlik tamamladın.', category: 'day', earned: s => s.activeDays >= 7 },
  { id: 'seven-complete-days', title: 'Dolu Dolu Bir Hafta', description: '7 günün bütün etkinliklerini tamamladın.', category: 'day', earned: s => s.completedDays >= 7 },
  { id: 'fourteen-days', title: 'İstikrar', description: '14 farklı günde etkinlik tamamladın.', category: 'day', earned: s => s.activeDays >= 14 },
  { id: 'thirty-days', title: 'Bir Aylık Sadakat', description: '30 farklı günde etkinlik tamamladın.', category: 'day', earned: s => s.activeDays >= 30 },
  { id: 'three-streak', title: 'Devam Ateşi', description: '3 günlük devam zinciri kurdun.', category: 'streak', earned: s => s.streak >= 3 },
  { id: 'seven-streak', title: 'Sağlam Zincir', description: '7 gün boyunca devam ettin.', category: 'streak', earned: s => s.streak >= 7 },
  { id: 'fourteen-streak', title: 'İki Haftalık Seri', description: '14 gün boyunca devam ettin.', category: 'streak', earned: s => s.streak >= 14 },
  { id: 'twenty-one-streak', title: 'Alışkanlığa Dönüştü', description: '21 gün boyunca devam ettin.', category: 'streak', earned: s => s.streak >= 21 },
  { id: 'thirty-streak', title: 'Sarsılmaz Devam', description: '30 gün boyunca devam ettin.', category: 'streak', earned: s => s.streak >= 30 },
  { id: 'first-reflection', title: 'Günün İzi', description: 'İlk mühürlü günlük notunu yazdın.', category: 'reflection', earned: s => s.reflections >= 1 },
  { id: 'three-reflections', title: 'Kalbinin Sesleri', description: '3 günün hissini Ramazan’a emanet ettin.', category: 'reflection', earned: s => s.reflections >= 3 },
  { id: 'seven-reflections', title: 'Kalbe Dönüş', description: '7 günün hissini Ramazan’a emanet ettin.', category: 'reflection', earned: s => s.reflections >= 7 },
  { id: 'fourteen-reflections', title: 'İç Dünyanın Haritası', description: '14 mühürlü günlük notu yazdın.', category: 'reflection', earned: s => s.reflections >= 14 },
  { id: 'thirty-reflections', title: 'Ramazan’a Mektuplar', description: '30 günün hissini Ramazan’a emanet ettin.', category: 'reflection', earned: s => s.reflections >= 30 },
];

export function badgeStats(days: Day[], today = dateKey(new Date())): BadgeStats {
  const completedTasks = days.flatMap(day => day.tasks).filter(task => task.done).length;
  const activeDays = days.filter(day => day.tasks.some(task => task.done)).length;
  const completedDays = days.filter(day => {
    const tasks = availableTasks(day);
    return tasks.length > 0 && tasks.every(task => task.done);
  }).length;
  return {
    completedTasks,
    activeDays,
    completedDays,
    streak: streakLength(days, today),
    reflections: days.filter(day => day.reflection).length,
  };
}

export function earnedBadges(days: Day[], today?: string) {
  const stats = badgeStats(days, today);
  return badgeDefinitions.filter(badge => badge.earned(stats));
}

export function newlyEarnedBadges(previous: Day[], next: Day[], today?: string) {
  const previousIds = new Set(earnedBadges(previous, today).map(badge => badge.id));
  return earnedBadges(next, today).filter(badge => !previousIds.has(badge.id));
}
