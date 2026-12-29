'use client';

import { useMemo, useState } from 'react';
import { ArrowLeft, CalendarPlus, Check, Download, Plus, Save, Trash2 } from 'lucide-react';
import { addDays, dayDate, hijriLabel, taskTitle, type Day, type Task } from '@/lib/planner';
import { glass } from '@/lib/glass';

const periodLabels = { sabah: 'Sabah', ogle: 'Öğle', aksam: 'Akşam', gece: 'Gece', gun_boyu: 'Gün boyu' } as const;

function escapeIcs(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

function icsInstant(date: string, time: string, plusMinutes: number) {
  const instant = new Date(new Date(`${date}T${time}:00+03:00`).getTime() + plusMinutes * 60_000);
  return instant.toISOString().replace(/[-:]|\.\d{3}/g, '');
}

function exportCalendar(days: Day[]) {
  const events = days.flatMap(day => day.tasks.map(task => [
    'BEGIN:VEVENT',
    `UID:${escapeIcs(task.id)}@siyer-takvim`,
    ...(task.startTime ? [
      `DTSTART:${icsInstant(day.date, task.startTime, 0)}`,
      `DTEND:${icsInstant(day.date, task.startTime, task.minutes)}`,
    ] : [
      `DTSTART;VALUE=DATE:${day.date.replaceAll('-', '')}`,
      `DTEND;VALUE=DATE:${addDays(day.date, 1).replaceAll('-', '')}`,
    ]),
    `SUMMARY:${escapeIcs(taskTitle(task))}`,
    `DESCRIPTION:${escapeIcs(`Tahmini süre: ${task.minutes} dakika`)}`,
    'END:VEVENT',
  ].join('\r\n')));
  const content = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Siyer Takvim//TR', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'siyer-takvim-iki-haftalik-plan.ics';
  anchor.click();
  URL.revokeObjectURL(url);
}

export function PlanEditor({
  days,
  start,
  saving,
  onSave,
  onBack,
  onPreferences,
}: {
  days: Day[];
  start: string;
  saving: boolean;
  onSave: (days: Day[]) => void;
  onBack: () => void;
  onPreferences: () => void;
}) {
  const [draft, setDraft] = useState(() => days.map(day => ({ ...day, tasks: day.tasks.map(task => ({ ...task })) })));
  const visibleDates = useMemo(() => Array.from({ length: 14 }, (_, index) => addDays(start, index)), [start]);
  const visible = visibleDates.map(date => draft.find(day => day.date === date)).filter((day): day is Day => Boolean(day));
  const [selectedDate, setSelectedDate] = useState(visibleDates[0]);
  const selectedDay = draft.find(day => day.date === selectedDate) ?? visible[0];
  const calendarOffset = visibleDates[0] ? (dayDate(visibleDates[0]).getUTCDay() + 6) % 7 : 0;

  function updateTask(date: string, id: string, patch: Partial<Task>) {
    setDraft(current => current.map(day => day.date === date ? {
      ...day,
      tasks: day.tasks.map(task => task.id === id
        // Zamanı ya da süresi değişen görevin önerilen saati artık geçerli değildir.
        ? { ...task, ...('period' in patch || 'minutes' in patch ? { startTime: undefined } : {}), ...patch } : task),
    } : day));
  }

  function moveTask(from: string, id: string, to: string) {
    if (from === to) return;
    setDraft(current => {
      const task = current.find(day => day.date === from)?.tasks.find(item => item.id === id);
      if (!task) return current;
      return current.map(day => day.date === from ? { ...day, tasks: day.tasks.filter(item => item.id !== id) } :
        day.date === to ? { ...day, tasks: [...day.tasks, { ...task, startTime: undefined, id: `${to}-manual-${crypto.randomUUID()}` }] } : day);
    });
  }

  function addTask(date: string) {
    setDraft(current => current.map(day => day.date === date ? {
      ...day,
      tasks: [...day.tasks, {
        id: `${date}-manual-${crypto.randomUUID()}`,
        goal: 'habit', title: 'Yeni görev', minutes: 10, loadPoints: 8,
        targetUnit: 'completion', targetAmount: 1, period: 'aksam', pauseInMode: false, done: false,
      }],
    } : day));
  }

  function removeTask(date: string, id: string) {
    setDraft(current => current.map(day => day.date === date
      ? { ...day, tasks: day.tasks.filter(task => task.id !== id) } : day));
  }

  return <section className="max-w-6xl mx-auto space-y-5">
    <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">İki haftalık takvim</p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground mt-0.5">Planını istediğin gibi düzenle</h1>
        <p className="text-sm text-muted-foreground mt-1">Görev ekleyebilir, silebilir, zaman bloğunu veya gününü değiştirebilirsin.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onBack} className={`${glass.btnSecondary} px-3.5 py-2 inline-flex items-center gap-1.5`}>
          <ArrowLeft className="size-3.5" /> Geri
        </button>
        <button type="button" onClick={() => exportCalendar(visible)} className={`${glass.btnSecondary} px-3.5 py-2 inline-flex items-center gap-1.5`}>
          <Download className="size-3.5" /> Google Takvim’e aktar
        </button>
        <button type="button" disabled={saving} onClick={() => onSave(draft)} className={`${glass.btnPrimary} px-4 py-2 inline-flex items-center gap-1.5`}>
          <Save className="size-3.5" /> Değişiklikleri kaydet
        </button>
      </div>
    </header>

    <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs text-foreground flex items-start gap-2">
      <CalendarPlus className="size-4 text-primary shrink-0" />
      <span>Google Takvim düğmesi iki haftalık planı <strong>.ics</strong> olarak indirir. Dosyayı Google Takvim’de içe aktarabilirsin; Google hesabı erişimini uygulamayla paylaşman gerekmez.</span>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(360px,1.2fr)] gap-4 items-start">
      <div className={`${glass.card} p-4 sm:p-5`}>
        <div className="grid grid-cols-7 gap-1.5 mb-2">
          {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(label => <span key={label} className="py-1 text-center text-[11px] font-medium text-muted-foreground">{label}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: calendarOffset }).map((_, index) => <span key={`empty-${index}`} />)}
          {visible.map(day => {
            const selected = day.date === selectedDay?.date;
            const complete = day.tasks.length > 0 && day.tasks.every(task => task.done);
            return <button key={day.date} type="button" onClick={() => setSelectedDate(day.date)} aria-pressed={selected}
              className={`relative min-h-16 rounded-xl border px-1 py-2 text-center transition active:scale-95 ${selected ? 'border-primary bg-primary text-primary-foreground shadow-md' : 'border-border bg-card text-foreground hover:border-primary/40'}`}>
              <span className="block text-sm font-semibold">{dayDate(day.date).getDate()}</span>
              <span className={`mt-0.5 block text-[9px] ${selected ? 'text-primary-foreground/75' : 'text-muted-foreground'}`}>{day.tasks.length} görev</span>
              {complete && <Check className="mx-auto mt-1 size-3" />}
            </button>;
          })}
        </div>
        <p className="mt-4 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">Düzenlemek istediğin güne dokun. Görevler yan tarafta açılır.</p>
      </div>

      {selectedDay && <article key={selectedDay.date} className={`${glass.card} lg:sticky lg:top-5`}>
        <div className={glass.cardHead}>
          <div><h2 className="font-semibold text-sm text-foreground">{hijriLabel(selectedDay.date)}</h2><p className="text-[11px] text-muted-foreground">{selectedDay.date}</p></div>
          <button type="button" onClick={() => addTask(selectedDay.date)} className={`${glass.btnSecondary} px-2.5 py-1.5 inline-flex items-center gap-1 text-xs`}>
            <Plus className="size-3.5" /> Görev ekle
          </button>
        </div>
        <div className="p-4 space-y-3">
          {selectedDay.tasks.map(task => <div key={task.id} className="rounded-xl border border-border bg-card p-3 space-y-2.5">
            <div className="flex gap-2">
              <input aria-label="Görev adı" value={task.title ?? taskTitle(task)} onChange={event => updateTask(selectedDay.date, task.id, { title: event.target.value })} className={`${glass.input} flex-1`} />
              <button type="button" aria-label="Görevi sil" onClick={() => removeTask(selectedDay.date, task.id)} className="size-9 rounded-lg border border-border text-muted-foreground hover:text-destructive inline-flex items-center justify-center">
                <Trash2 className="size-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <label className="text-[11px] text-muted-foreground space-y-1"><span>Zaman</span>
                <select value={task.period ?? 'gun_boyu'} onChange={event => updateTask(selectedDay.date, task.id, { period: event.target.value as Task['period'] })} className={glass.input}>
                  {Object.entries(periodLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <label className="text-[11px] text-muted-foreground space-y-1"><span>Tahmini süre (dk)</span>
                <input type="number" min="1" max="360" value={task.minutes} onChange={event => updateTask(selectedDay.date, task.id, { minutes: Math.max(1, Number(event.target.value)) })} className={glass.input} />
              </label>
              <label className="text-[11px] text-muted-foreground space-y-1"><span>Tarih</span>
                <select value={selectedDay.date} onChange={event => { moveTask(selectedDay.date, task.id, event.target.value); setSelectedDate(event.target.value); }} className={glass.input}>
                  {visibleDates.filter(date => draft.some(item => item.date === date)).map(date => <option key={date} value={date}>{date}</option>)}
                </select>
              </label>
            </div>
          </div>)}
          {!selectedDay.tasks.length && <p className="text-xs text-muted-foreground py-2">Bu güne henüz görev eklenmedi.</p>}
        </div>
      </article>}
    </div>

    <button type="button" onClick={onPreferences} className={`${glass.btnSecondary} px-4 py-2`}>Hedef ve tercihleri değiştir</button>
  </section>;
}
