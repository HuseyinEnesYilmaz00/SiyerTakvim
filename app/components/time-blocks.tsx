'use client';

import { Clock, Plus, Trash2 } from 'lucide-react';
import { weekdays, type TimeBlock } from '@/lib/planner';
import { glass } from '@/lib/glass';

export function TimeBlocks({
  blocks,
  onChange,
  label,
  addLabel,
}: {
  blocks: TimeBlock[];
  onChange: (blocks: TimeBlock[]) => void;
  label: string;
  addLabel: string;
}) {
  function update(index: number, value: Partial<TimeBlock>) {
    onChange(blocks.map((block, i) => (i === index ? { ...block, ...value } : block)));
  }

  return (
    <fieldset className="space-y-3 my-4 border-0 p-0 min-w-0">
      <legend className="text-xl font-semibold tracking-tight text-foreground flex items-center gap-2 mb-2">
        <Clock className="size-5 text-muted-foreground" />
        <span>{label}</span>
      </legend>

      {blocks.map((block, index) => (
        <div
          key={index}
          className="py-4 space-y-2 border-b border-border"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              {index + 1}. zaman aralığı
            </span>
            <button
              type="button"
              onClick={() => onChange(blocks.filter((_, i) => index !== i))}
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-destructive transition cursor-pointer"
            >
              <Trash2 className="size-3.5" />
              <span>Kaldır</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-3 [&>label:first-child]:col-span-2 sm:[&>label:first-child]:col-span-1">
            <label className="block space-y-1 text-sm text-muted-foreground">
              <span>Gün</span>
              <select
                value={block.weekday}
                onChange={(event) => update(index, { weekday: Number(event.target.value) })}
                className={glass.input}
              >
                {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                  <option key={day} value={day}>
                    {weekdays[day]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-sm text-muted-foreground">
              <span>Başlangıç</span>
              <input
                required
                type="time"
                value={block.start}
                onChange={(event) => update(index, { start: event.target.value })}
                className={glass.input}
              />
            </label>

            <label className="block space-y-1 text-sm text-muted-foreground">
              <span>Bitiş</span>
              <input
                required
                type="time"
                value={block.end}
                onChange={(event) => update(index, { end: event.target.value })}
                className={glass.input}
              />
            </label>
          </div>
        </div>
      ))}

      {blocks.length < 30 && (
        <button
          type="button"
          onClick={() =>
            onChange([...blocks, { weekday: 1, start: '09:00', end: '10:00' }])
          }
          className={`${glass.btnSecondary} px-5 py-2.5 inline-flex items-center gap-1.5`}
        >
          <Plus className="size-3.5" />
          <span>{addLabel}</span>
        </button>
      )}
    </fieldset>
  );
}
