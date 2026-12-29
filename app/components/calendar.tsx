'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  MoonStar,
  Sparkles,
} from 'lucide-react';
import {
  addDays,
  availableTasks,
  dayDate,
  dayOffset,
  hijriLabel,
  taskTitle,
  type Day,
} from '@/lib/planner';
import { fastingGoals } from '@/lib/activity-catalog';
import {
  hijriDate,
  hijriMonths,
  hijriMonthStart,
  isRamadan,
  nextHijriMonthStart,
  previousHijriMonthStart,
  ramadanStartFor,
  RECEP,
  SEVVAL,
} from '@/lib/hijri';
import { glass } from '@/lib/glass';
import { specialDayFor } from '@/lib/special-days';
import { ImsakiyeCard } from './imsakiye-card';

const weekdays = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export function Calendar({
  today,
  initialDate,
  days = [],
  onOpenDay,
}: {
  today: string;
  initialDate: string;
  days?: Day[];
  onOpenDay: (date: string) => void;
}) {
  const [selected, setSelected] = useState(initialDate);
  const monthStart = hijriMonthStart(selected);
  const nextMonth = nextHijriMonthStart(selected);
  const offset = (dayDate(monthStart).getUTCDay() + 6) % 7;
  const dates = [
    ...Array<string | null>(offset).fill(null),
    ...Array.from({ length: dayOffset(nextMonth, monthStart) }, (_, index) =>
      addDays(monthStart, index)
    ),
  ];

  const previous = previousHijriMonthStart(selected);
  const dayMap = new Map(days.map((day) => [day.date, day]));
  const selectedDay = dayMap.get(selected);
  const selectedTasks = selectedDay ? availableTasks(selectedDay) : [];
  const selectedSpecialDay = specialDayFor(selected);
  const todayDay = dayMap.get(today);
  const fastingToday = todayDay?.tasks.some(task => fastingGoals.includes(task.goal));

  const completed = days.filter((day) => {
    const tasks = availableTasks(day);
    return tasks.length > 0 && tasks.every((task) => task.done);
  }).length;

  // Üç Aylar'da Recep'ten, yılın geri kalanında Ramazan Bayramı'ndan itibaren ilerler.
  const ramadanStart = ramadanStartFor(today);
  const inThreeMonths = hijriDate(today).month >= RECEP && hijriDate(today).month < SEVVAL;
  let journeyStart = hijriMonthStart(today);
  while (hijriDate(journeyStart).month !== (inThreeMonths ? RECEP : SEVVAL)) journeyStart = previousHijriMonthStart(journeyStart);
  const totalJourneyDays = Math.max(1, dayOffset(ramadanStart, journeyStart));
  const elapsed = Math.max(0, Math.min(totalJourneyDays, dayOffset(today, journeyStart)));
  const daysLeft = Math.max(0, dayOffset(ramadanStart, today));
  const progress = Math.round((elapsed / totalJourneyDays) * 100);
  const moonAccent = Math.round(22 + progress * 0.38);
  const moonColor = `color-mix(in srgb, var(--primary) ${moonAccent}%, #fde68a)`;

  return (
    <section className="max-w-5xl mx-auto space-y-5" aria-label="Genel plan">
      {/* Ramazan Yolculuğu Kartı */}
      <header
        className="relative overflow-hidden rounded-2xl p-6 sm:p-8 text-white shadow-[0_14px_36px_-10px_rgba(var(--tema-accent-rgb),0.45)]"
        style={{ backgroundColor: 'var(--tema-accent)' }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full border border-white/15 bg-white/5 blur-sm"
        />
        {fastingToday || isRamadan(today) ? <ImsakiyeCard date={today} /> : <div className="relative z-10 grid grid-cols-1 md:grid-cols-[1fr_1.15fr] gap-6 items-center">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-200/90">
              <Sparkles className="size-3.5" />
              <span>Ramazan Yolculuğu</span>
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1.5">
              {daysLeft ? `${daysLeft} gün kaldı` : 'Ramazan geldi'}
            </h1>
            <p className="text-sm text-white/80 mt-1.5">
              {completed} günü tamamladın. Her işaret, yolculuğunun bir parçası.
            </p>
          </div>

          <div
            className="pt-4"
            aria-label={`Ramazan yolculuğunun yüzde ${progress}'i tamamlandı`}
          >
            <div className="flex items-center justify-between text-xs font-medium text-white/85 mb-2.5 -translate-y-4">
              <span>{inThreeMonths ? 'Üç Aylar' : 'Ramazan Bayramı'}</span>
              <span className="text-amber-200 font-semibold">Ramazan</span>
            </div>
            <div className="relative h-2 bg-white/20 rounded-full">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
                className="h-full rounded-full bg-amber-200"
              />
              <motion.div
                initial={{ left: 0 }}
                animate={{ left: `${progress}%` }}
                transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
                aria-hidden="true"
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 size-9 rounded-full border border-white/70 flex items-center justify-center"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--tema-accent) 68%, white)',
                  boxShadow: `0 0 ${14 + Math.round(progress / 5)}px ${moonColor}`,
                }}
              >
                <span className="ramadan-moon-mark size-7" style={{ backgroundColor: moonColor }} />
              </motion.div>
            </div>
          </div>
        </div>}
      </header>

      {/* Takvim ve Seçili Gün Düzeni */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)] gap-5 items-start">
        {/* Takvim Paneli */}
        <div className={glass.card} aria-label="Hicri takvim">
          <div className={glass.cardHead}>
            <div className="flex items-center gap-2">
              <CalendarIcon className="size-4 text-muted-foreground" />
              <h2 className="font-semibold text-sm text-foreground">
                {hijriMonths[hijriDate(selected).month - 1]} <span className="font-normal text-muted-foreground">{hijriDate(selected).year}</span>
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Önceki ay"
                onClick={() => setSelected(previous)}
                className={`${glass.btnSecondary} size-8 flex items-center justify-center p-0`}
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Sonraki ay"
                onClick={() => setSelected(nextMonth)}
                className={`${glass.btnSecondary} size-8 flex items-center justify-center p-0`}
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="grid grid-cols-7 gap-1.5 mb-2">
              {weekdays.map((day) => (
                <span
                  key={day}
                  className="text-center text-[11px] font-medium text-muted-foreground py-1"
                >
                  {day}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {dates.map((key, index) => {
                if (!key) return <span key={index} aria-hidden="true" />;

                const plannedDay = dayMap.get(key);
                const tasks = plannedDay ? availableTasks(plannedDay) : [];
                const done = tasks.length > 0 && tasks.every((task) => task.done);
                const partial = !done && tasks.some((task) => task.done);
                const isSelected = key === selected;
                const isToday = key === today;
                const specialDay = specialDayFor(key);

                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={isSelected}
                    aria-current={isToday ? 'date' : undefined}
                    aria-label={`${hijriLabel(key)}${specialDay ? `, ${specialDay.title}` : ''}${done ? ', tamamlandı' : ''}`}
                    onClick={() => setSelected(key)}
                    className={`relative h-12 sm:h-14 rounded-xl flex flex-col items-center justify-center text-sm font-medium transition-all duration-150 active:scale-95 cursor-pointer border ${
                      isSelected
                        ? 'bg-primary text-primary-foreground border-primary shadow-md'
                        : done
                          ? 'bg-emerald-50/90 text-emerald-800 border-emerald-200/80 hover:bg-emerald-100/80'
                          : partial
                            ? 'bg-primary/10 text-primary border-primary/20 hover:bg-primary/15'
                            : isToday
                              ? 'bg-card text-primary border-primary/40 hover:brightness-95'
                              : 'bg-card/70 text-foreground border-border hover:bg-card'
                    }`}
                  >
                    <span>{hijriDate(key).day}</span>
                    {specialDay && <MoonStar className={`absolute right-1 top-1 size-2.5 ${isSelected ? 'text-amber-200' : 'text-amber-500'}`} />}
                    {done ? (
                      <Check className="size-3 mt-0.5 opacity-90" />
                    ) : tasks.length > 0 ? (
                      <span
                        className={`size-1.5 rounded-full mt-0.5 ${
                          isSelected ? 'bg-white' : 'bg-amber-500'
                        }`}
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 mt-5 pt-4 border-t border-border text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-emerald-200 border border-emerald-300" />
                Tamamlandı
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-amber-500" />
                Planlandı
              </span>
              <span className="inline-flex items-center gap-1.5"><MoonStar className="size-3 text-amber-500" /> Kandil / özel gün</span>
            </div>
          </div>
        </div>

        {/* Seçili Gün Ajandası */}
        <aside className={`${glass.card} lg:sticky lg:top-5`} aria-live="polite">
          <div className={glass.cardHead}>
            <div>
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                {selected === today
                  ? 'Bugün'
                  : selected < today
                    ? 'Geçmiş gün'
                    : 'Yaklaşan gün'}
              </p>
              <h2 className="font-semibold text-sm text-foreground mt-0.5">
                {hijriLabel(selected)}
              </h2>
            </div>
          </div>

          <div className="p-5 space-y-4">
            {selectedSpecialDay && <div className="rounded-xl border border-amber-300/40 bg-amber-100/35 px-3.5 py-3 text-sm text-foreground">
              <span className="inline-flex items-center gap-2 font-semibold"><MoonStar className="size-4 text-amber-600" /> {selectedSpecialDay.title}</span>
            </div>}
            {selectedTasks.length > 0 ? (
              <div className="divide-y divide-white/50">
                {selectedTasks.map((task) => (
                  <div
                    key={task.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-2.5 text-sm"
                  >
                    <span
                      className={`size-4 rounded-full flex items-center justify-center shrink-0 ${
                        task.done
                          ? 'bg-primary text-primary-foreground'
                          : 'border border-border bg-card'
                      }`}
                    >
                      {task.done && <Check className="size-2.5" />}
                    </span>
                    <span
                      className={
                        task.done ? 'line-through text-muted-foreground' : 'text-foreground'
                      }
                    >
                      {taskTitle(task)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Bu gün için planlanmış bir görev yok.
              </p>
            )}

            {selectedDay && (
              <button
                type="button"
                onClick={() => onOpenDay(selected)}
                className={`${glass.btnPrimary} w-full py-2.5 inline-flex items-center justify-center gap-1.5`}
              >
                <span>Günü aç</span>
                <ArrowRight className="size-4" />
              </button>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
