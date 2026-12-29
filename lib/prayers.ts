import type { Task } from './planner';

export const prayers = ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi'] as const;
export type Prayer = typeof prayers[number];
export const prayerLabels: Record<Prayer, string> = {
  sabah: 'Sabah', ogle: 'Öğle', ikindi: 'İkindi', aksam: 'Akşam', yatsi: 'Yatsı',
};

type Progress = Pick<Task, 'done' | 'prayers'>;
export const isPrayerTask = (task: Pick<Task, 'goal'>) => task.goal === 'farz_namaz';

/** İşaretli vakitler. Vakitler ayrılmadan önce tamamlanan günlerde beşi de kılınmış sayılır. */
export const prayersOf = (task: Progress): Prayer[] =>
  task.prayers ? prayers.filter(prayer => task.prayers!.includes(prayer)) : task.done ? [...prayers] : [];

/** Zincir ve etkin gün için tek vakit de yeter. */
export const hasProgress = (task: Progress) => task.done || prayersOf(task).length > 0;

/** Görevin 0 ile 1 arasındaki tamamlanma payı. */
export const taskShare = (task: Progress) => task.done ? 1 : prayersOf(task).length / prayers.length;
export const tasksShare = (tasks: Progress[]) =>
  tasks.length ? tasks.reduce((total, task) => total + taskShare(task), 0) / tasks.length : 0;

/** Görevi işaretler; vakit verilirse yalnızca o vakti. Görev, beş vakit tamamlanınca tamam olur. */
export function markTask(task: Task, done: boolean, prayer?: Prayer): Task {
  if (!isPrayerTask(task)) return { ...task, done };
  const current = prayersOf(task);
  const marked = prayers.filter(item => prayer && item !== prayer ? current.includes(item) : done);
  return { ...task, prayers: marked, done: marked.length === prayers.length };
}
