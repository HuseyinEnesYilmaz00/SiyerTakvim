import { addDays, availableTasks, dateKey, dayDate, type Day } from '@/lib/planner';
import { glass } from '@/lib/glass';

const weeks = 16;

/** Son haftaların haritası: her gün bir ay, tamamlandıkça dolar. */
export function JourneyMap({ days }: { days: Day[] }) {
  const today = dateKey(new Date());
  const monday = addDays(today, -((dayDate(today).getUTCDay() + 6) % 7));
  const start = addDays(monday, -7 * (weeks - 1));
  const byDate = new Map(days.map((day) => [day.date, day]));
  const cells = Array.from({ length: weeks * 7 }, (_, index) => {
    const date = addDays(start, index);
    const day = byDate.get(date);
    const tasks = day ? availableTasks(day) : [];
    return { date, share: tasks.length ? tasks.filter((task) => task.done).length / tasks.length : 0 };
  });
  const active = cells.filter((cell) => cell.share > 0).length;

  return (
    <div className={glass.card}>
      <div className={glass.cardHead}>
        <h2 className={glass.title}>Yolculuk haritan</h2>
        <span className="text-sm text-muted-foreground">Son {weeks} hafta</span>
      </div>
      <div
        role="img"
        aria-label={`Son ${weeks} haftada ${active} gün görev işaretledin.`}
        className="grid grid-flow-col grid-rows-7 gap-1.5 sm:gap-2"
        style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}
      >
        {cells.map(({ date, share }) => (
          <span
            key={date}
            title={date <= today ? `${dayDate(date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' })}: %${Math.round(share * 100)}` : undefined}
            className={`aspect-square w-full max-w-7 mx-auto rounded-full ${date > today ? 'opacity-0' : ''} ${date === today ? 'ring-[1.5px] ring-primary ring-offset-2 ring-offset-background' : ''}`}
            style={{
              background: share
                ? `color-mix(in srgb, var(--moon) ${Math.round(25 + share * 75)}%, var(--muted))`
                : 'var(--muted)',
            }}
          />
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Bir günün bütün görevleri tamamlandıkça ayı parlar.</p>
    </div>
  );
}
