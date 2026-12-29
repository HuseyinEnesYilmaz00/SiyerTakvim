type Task = { done?: boolean; prayers?: string[] };
export type WeekDay = { tasks: Task[]; noted: boolean };

/** Beş vaktin tek biri bile kılındıysa o gün boş sayılmaz. */
const hasProgress = (task: Task) => task.done || Boolean(task.prayers?.length);

/**
 * Pazar akşamı haftanın güzel yanlarını anlatır. Yapılmayanı ne sayar ne ima eder:
 * boş geçen haftada da eksikten değil, yeni haftadan söz eder.
 */
export function weeklySummary(days: WeekDay[]): { title: string; body: string } {
  const done = days.map(day => day.tasks.filter(hasProgress).length);
  const steps = done.reduce((total, count) => total + count, 0);
  const active = done.filter(count => count > 0).length;
  const notes = days.filter(day => day.noted).length;
  const title = 'Haftanın güzel yanları';

  if (!steps && !notes) return {
    title: 'Yeni bir hafta başlıyor',
    body: 'Önünde tertemiz bir sayfa var. Küçük bir niyet, güzel bir başlangıca yeter.',
  };
  if (!steps) return {
    title,
    body: notes === 1
      ? 'Bu hafta bir gününü yazıya döktün. Kendini dinlediğin o an da kıymetlidir.'
      : `Bu hafta ${notes} gününü yazıya döktün. Kendini dinlediğin o anlar da kıymetlidir.`,
  };
  const praise = active >= 7 ? `Bu hafta her güne güzel bir iz bıraktın, toplam ${steps} adım attın. Rabbim istikrarını daim eylesin.`
    : active >= 4 ? `Bu hafta ${active} güne güzel bir iz bıraktın, toplam ${steps} adım attın. Emeğin bereketlensin.`
      : active >= 2 ? `Bu hafta ${active} gün gönlüne vakit ayırdın. Amellerin en sevimlisi, az da olsa devamlı olanıdır.`
        : 'Bu hafta güzel bir adım attın. Uzun yollar böyle adımlarla başlar.';
  const noted = notes === 1 ? ' Bir gününü de yazıya döktün.' : notes > 1 ? ` ${notes} gününü de yazıya döktün.` : '';
  return { title, body: praise + noted };
}
