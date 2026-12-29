'use client';

import { useMemo, useState } from 'react';
import { ArrowLeft, CalendarPlus, Download, Plus, Save, Trash2 } from 'lucide-react';
import { addDays, dayDate, hijriLabel, taskTitle, type Day, type Task } from '@/lib/planner';
import { glass } from '@/lib/glass';
import { longDate } from '@/lib/month-grid';
import { Sky } from './sky';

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

  return <section className="max-w-6xl mx-auto space-y-10">
    <Sky className="space-y-7">
      <div>
        <p className="text-sm text-muted-foreground">İki haftalık takvim</p>
        <h1 className="mt-1 text-4xl sm:text-5xl font-semibold leading-[1.08] tracking-tight text-foreground">Planını istediğin gibi düzenle</h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground max-w-xl">Görev ekleyebilir, silebilir, zaman bloğunu veya gününü değiştirebilirsin.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onBack} className={`${glass.btnSecondary} px-5 py-2.5 inline-flex items-center gap-1.5`}>
          <ArrowLeft className="size-3.5" /> Geri
        </button>
        <button type="button" onClick={() => exportCalendar(visible)} className={`${glass.btnSecondary} px-5 py-2.5 inline-flex items-center gap-1.5`}>
          <Download className="size-3.5" /> Google Takvim’e aktar
        </button>
        <button type="button" disabled={saving} onClick={() => onSave(draft)} className={`${glass.btnPrimary} px-5 py-2.5 inline-flex items-center gap-1.5`}>
          <Save className="size-3.5" /> Değişiklikleri kaydet
        </button>
      </div>
    </Sky>

    <div className="text-sm leading-relaxed text-muted-foreground flex items-start gap-2.5 max-w-2xl">
      <CalendarPlus className="size-4 text-primary shrink-0" />
      <span>Google Takvim düğmesi iki haftalık planı <strong>.ics</strong> olarak indirir. Dosyayı Google Takvim’de içe aktarabilirsin; Google hesabı erişimini uygulamayla paylaşman gerekmez.</span>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(360px,1.2fr)] gap-12 lg:gap-16 items-start">
      <div className={glass.card}>
        <div className="grid grid-cols-7 mb-1">
          {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(label => <span key={label} className="py-1 text-center text-[13px] text-muted-foreground">{label}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-y-2">
          {Array.from({ length: calendarOffset }).map((_, index) => <span key={`empty-${index}`} />)}
          {visible.map(day => {
            const selected = day.date === selectedDay?.date;
            const complete = day.tasks.length > 0 && day.tasks.every(task => task.done);
            return <button key={day.date} type="button" onClick={() => setSelectedDate(day.date)} aria-pressed={selected}
              className="group flex flex-col items-center gap-1 cursor-pointer outline-none">
              <span className={`size-11 rounded-full flex items-center justify-center text-base tabular-nums transition-colors group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring ${selected ? 'bg-primary text-primary-foreground font-semibold' : complete ? 'bg-primary/14 text-primary font-medium' : 'text-foreground group-hover:bg-primary/8'}`}>{dayDate(day.date).getDate()}</span>
              <span className="text-xs text-muted-foreground"><span aria-hidden="true">{day.tasks.length}</span><span className="sr-only">{day.tasks.length} görev{complete ? ', tamamlandı' : ''}</span></span>
            </button>;
          })}
        </div>
        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">Günün altındaki sayı görev adedidir. Düzenlemek istediğin güne dokun.</p>
      </div>

      {selectedDay && <article key={selectedDay.date} className={glass.card}>
        <div className={glass.cardHead}>
          <div><h2 className="text-xl font-semibold tracking-tight text-foreground">{longDate(selectedDay.date, { day: 'numeric', month: 'long', weekday: 'long' })}</h2><p className="text-sm text-muted-foreground mt-0.5">{hijriLabel(selectedDay.date)}</p></div>
          <button type="button" onClick={() => addTask(selectedDay.date)} className={`${glass.btnSecondary} px-4 py-2.5 inline-flex items-center gap-1.5 shrink-0`}>
            <Plus className="size-3.5" /> Görev ekle
          </button>
        </div>
        <div className="divide-y divide-border">
          {selectedDay.tasks.map(task => <div key={task.id} className="py-5 first:pt-0 space-y-3">
            <div className="flex gap-2">
              <input aria-label="Görev adı" value={task.title ?? taskTitle(task)} onChange={event => updateTask(selectedDay.date, task.id, { title: event.target.value })} className={`${glass.input} flex-1 !font-medium`} />
              <button type="button" aria-label="Görevi sil" onClick={() => removeTask(selectedDay.date, task.id)} className="size-11 shrink-0 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition cursor-pointer inline-flex items-center justify-center">
                <Trash2 className="size-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
              <label className="block text-[13px] text-muted-foreground"><span>Zaman</span>
                <select value={task.period ?? 'gun_boyu'} onChange={event => updateTask(selectedDay.date, task.id, { period: event.target.value as Task['period'] })} className={glass.input}>
                  {Object.entries(periodLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <label className="block text-[13px] text-muted-foreground"><span>Tahmini süre (dk)</span>
                <input type="number" min="1" max="360" value={task.minutes} onChange={event => updateTask(selectedDay.date, task.id, { minutes: Math.max(1, Number(event.target.value)) })} className={glass.input} />
              </label>
              <label className="block text-[13px] text-muted-foreground"><span>Tarih</span>
                <select value={selectedDay.date} onChange={event => { moveTask(selectedDay.date, task.id, event.target.value); setSelectedDate(event.target.value); }} className={glass.input}>
                  {visibleDates.filter(date => draft.some(item => item.date === date)).map(date => <option key={date} value={date}>{date}</option>)}
                </select>
              </label>
            </div>
          </div>)}
          {!selectedDay.tasks.length && <p className="text-base text-muted-foreground">Bu güne henüz görev eklenmedi.</p>}
        </div>
      </article>}
    </div>

    <button type="button" onClick={onPreferences} className={`${glass.btnSecondary} px-5 py-3`}>Hedef ve tercihleri değiştir</button>
  </section>;
}
