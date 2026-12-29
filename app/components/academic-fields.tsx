'use client';

import { Plus, Trash2 } from 'lucide-react';
import type { Profile } from '@/lib/planner';
import { glass } from '@/lib/glass';
import { TimeBlocks } from './time-blocks';

export type AcademicFields = Pick<Profile, 'termEnd' | 'finalsStart' | 'finalsEnd' | 'examDates' | 'classes'>;

/** Dönem değiştikçe akademik takvimi günceller; plan bu tarihlere göre boşalır. */
export function AcademicCalendar({ value, onChange }: { value: AcademicFields; onChange: (value: AcademicFields) => void }) {
  const exams = value.examDates ?? [];
  const dateField = (label: string, key: 'termEnd' | 'finalsStart' | 'finalsEnd') => (
    <label className="block space-y-1 text-sm text-muted-foreground">
      <span>{label}</span>
      <input
        type="date"
        value={value[key] ?? ''}
        onChange={(event) => onChange({ ...value, [key]: event.target.value })}
        className={glass.input}
      />
    </label>
  );

  return (
    <fieldset className="space-y-3 border-0 p-0 min-w-0">
      <legend className="text-xl font-semibold tracking-tight text-foreground mb-3">Akademik takvimin</legend>
      <p className="text-sm text-muted-foreground">
        Final döneminde, sınav günlerinde ve bir gün öncesinde planın neredeyse boşalır. Finallerden önceki hafta da hafifler.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {dateField('Finallerin başlangıcı', 'finalsStart')}
        {dateField('Finallerin bitişi', 'finalsEnd')}
        {dateField('Dönem bitişi', 'termEnd')}
      </div>
      {exams.map((date, index) => (
        <div key={index} className="flex items-end gap-2">
          <label className="flex-1 block space-y-1 text-sm text-muted-foreground">
            <span>{index + 1}. sınav günü</span>
            <input
              type="date"
              required
              value={date}
              onChange={(event) => onChange({ ...value, examDates: exams.map((entry, i) => i === index ? event.target.value : entry) })}
              className={glass.input}
            />
          </label>
          <button
            type="button"
            aria-label={`${index + 1}. sınav gününü kaldır`}
            onClick={() => onChange({ ...value, examDates: exams.filter((_, i) => i !== index) })}
            className={`${glass.btnSecondary} min-h-11 min-w-11 px-3 py-2.5 inline-flex items-center justify-center`}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ))}
      {exams.length < 30 && (
        <button
          type="button"
          onClick={() => onChange({ ...value, examDates: [...exams, ''] })}
          className={`${glass.btnSecondary} min-h-11 px-3.5 py-2 inline-flex items-center gap-1.5`}
        >
          <Plus className="size-3.5" />
          <span>Vize veya sınav günü ekle</span>
        </button>
      )}
      <TimeBlocks
        blocks={value.classes ?? []}
        onChange={(classes) => onChange({ ...value, classes })}
        label="Haftalık ders saatlerin"
        addLabel="Ders saati ekle"
      />
    </fieldset>
  );
}
