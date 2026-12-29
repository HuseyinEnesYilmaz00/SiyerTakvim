import { Check } from 'lucide-react';
import { prayerLabels, prayers, prayersOf, type Prayer } from '@/lib/prayers';
import type { Task } from '@/lib/planner';

/** Beş vakit, her biri kendi işaretiyle tek sırada. */
export function PrayerMarks({ task, disabled, popped, onMark }: {
  task: Task;
  disabled: boolean;
  popped?: string;
  onMark: (prayer: Prayer, done: boolean, target: HTMLElement) => void;
}) {
  const marked = prayersOf(task);
  return (
    <div role="group" aria-label="Vakitler" className="mt-1 mb-3 -ml-2.5 grid grid-cols-5 max-w-sm">
      {prayers.map((prayer) => {
        const done = marked.includes(prayer);
        return (
          <label key={prayer} className={`flex flex-col items-center gap-1.5 py-1 ${disabled ? 'cursor-default' : 'cursor-pointer'}`}>
            <input
              type="checkbox"
              checked={done}
              disabled={disabled}
              onChange={(event) => onMark(prayer, event.target.checked, event.target.nextElementSibling as HTMLElement)}
              className="peer sr-only"
            />
            <span className={`size-10 rounded-full flex items-center justify-center transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring ${
              done ? `bg-primary text-primary-foreground ${popped === prayer ? 'check-pop' : ''}` : 'border-[1.5px] border-input'
            }`}>
              {done && <Check className="size-4" strokeWidth={2.5} aria-hidden="true" />}
            </span>
            <span className={`text-[13px] ${done ? 'text-foreground' : 'text-muted-foreground'}`}>{prayerLabels[prayer]}</span>
          </label>
        );
      })}
    </div>
  );
}
