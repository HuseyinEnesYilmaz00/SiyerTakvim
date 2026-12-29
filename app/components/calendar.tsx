'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  MoonStar,
} from 'lucide-react';
import {
  addDays,
  availableTasks,
  dayDate,
  dayOffset,
  hijriLabel,
  season,
  seasonEnd,
  seasonMonth,
  seasonStart,
  taskTitle,
  type Day,
} from '@/lib/planner';
import { glass } from '@/lib/glass';
import { specialDayFor } from '@/lib/special-days';
import { Moon } from './moon';
import { Sky } from './sky';
import { arabicMonths } from '@/lib/arabic-months';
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
  const monthIndex = seasonMonth(selected);
  const month = season[monthIndex];
  const nextMonth = season[monthIndex + 1]?.start ?? addDays(seasonEnd, 3);
  const calendarLabel = (date: string) => date >= seasonEnd
    ? `${dayOffset(date, seasonEnd) + 1} Şevval 1448`
    : hijriLabel(date);
  const offset = (dayDate(month.start).getUTCDay() + 6) % 7;
  const dates = [
    ...Array<string | null>(offset).fill(null),
    ...Array.from({ length: dayOffset(nextMonth, month.start) }, (_, index) =>
      addDays(month.start, index)
    ),
  ];

  const previous = season[monthIndex - 1]?.start;
  const next = season[monthIndex + 1]?.start;
  const dayMap = new Map(days.map((day) => [day.date, day]));
  const selectedDay = dayMap.get(selected);
  const selectedTasks = selectedDay ? availableTasks(selectedDay) : [];
  const selectedSpecialDay = specialDayFor(selected);
  const todayDay = dayMap.get(today);
  const fastingToday = todayDay?.tasks.some(task => task.goal === 'pazartesi_persembe_orucu' || task.goal === 'eyyami_biyd_orucu');

  const completed = days.filter((day) => {
    const tasks = availableTasks(day);
    return tasks.length > 0 && tasks.every((task) => task.done);
  }).length;

  const ramadanStart = season[2].start;
  const totalJourneyDays = Math.max(1, dayOffset(ramadanStart, seasonStart));
  const elapsed = Math.max(0, Math.min(totalJourneyDays, dayOffset(today, seasonStart)));
  const daysLeft = Math.max(0, dayOffset(ramadanStart, today));
  const progress = Math.round((elapsed / totalJourneyDays) * 100);
  // Ayın gökteki yolu: ikinci derece eğri üzerinde bugünkü konum.
  const t = progress / 100;
  const moonX = 24 + 352 * t;
  const moonY = 104 * (1 - t) ** 2 - 80 * (1 - t) * t + 104 * t ** 2;
  const travelled = `M24 104Q${24 + 176 * t} ${104 - 144 * t} ${moonX} ${moonY}`;
  const hijriDay = parseInt(calendarLabel(today), 10) || 1;

  return (
    <section className="max-w-5xl mx-auto space-y-12" aria-label="Genel plan">
      {/* Ramazan yolculuğu */}
      <Sky>
        {fastingToday ? <ImsakiyeCard date={today} /> : <div className="flex flex-col items-center text-center">
          <div role="img" aria-label={`Ramazan yolculuğunun yüzde ${progress}'i tamamlandı`} className="w-full max-w-xl">
            <svg viewBox="0 0 400 118" className="w-full overflow-visible" fill="none" strokeLinecap="round">
              <path d="M24 104Q200 -40 376 104" stroke="#fff" strokeOpacity=".55" strokeWidth="1.5" strokeDasharray="1 7" />
              {t > 0 && (
                <motion.path
                  d={travelled}
                  stroke="#f6cf7a"
                  strokeWidth="2.5"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, ease: [0.32, 0.72, 0, 1] }}
                />
              )}
              <circle cx="24" cy="104" r="4" fill="#f6cf7a" />
              <circle cx="376" cy="104" r="4" fill={t >= 1 ? '#f6cf7a' : '#fff'} />
              <svg x={moonX - 25} y={moonY - 25} width="50" height="50" overflow="visible"><Moon day={hijriDay} /></svg>
            </svg>
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Üç Aylar</span>
              <span>Ramazan</span>
            </div>
          </div>
          <p className="mt-1 sm:-mt-20 text-base text-muted-foreground">Ramazan yolculuğu</p>
          <h1 className="mt-1 text-5xl sm:text-7xl font-semibold leading-none tracking-tight text-foreground">
            {daysLeft ? `${daysLeft} gün kaldı` : 'Ramazan geldi'}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground max-w-sm">
            {completed} günü tamamladın. Her işaret, yolculuğunun bir parçası.
          </p>
        </div>}
      </Sky>

      {/* Takvim ve seçili gün */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)] gap-14 items-start">
        <div className={glass.card} aria-label="Hicri takvim">
          <div className={glass.cardHead}>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground">
              {selected >= seasonEnd ? 'Şevval' : month.name} <span className="font-light text-muted-foreground">1448</span>
              <span lang="ar" className="block mt-1 text-lg font-normal text-[var(--gold-text)]">{arabicMonths[selected >= seasonEnd ? 'Şevval' : month.name]}</span>
            </h2>

            <div className="flex items-center gap-1 -mr-2">
              <button
                type="button"
                aria-label="Önceki ay"
                disabled={!previous}
                onClick={() => previous && setSelected(previous)}
                className={`${glass.btnQuiet} size-11 flex items-center justify-center`}
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Sonraki ay"
                disabled={!next}
                onClick={() => next && setSelected(next)}
                className={`${glass.btnQuiet} size-11 flex items-center justify-center`}
              >
                <ChevronRight className="size-5" />
              </button>
            </div>
          </div>

          <div>
            <div className="grid grid-cols-7 mb-1">
              {weekdays.map((day) => (
                <span
                  key={day}
                  className="text-center text-[13px] text-muted-foreground py-1"
                >
                  {day}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-y-1.5">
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
                    aria-label={`${calendarLabel(key)}${specialDay ? `, ${specialDay.title}` : ''}${done ? ', tamamlandı' : ''}`}
                    onClick={() => setSelected(key)}
                    className="group relative flex flex-col items-center gap-1 pb-1 cursor-pointer outline-none"
                  >
                    <span
                      className={`size-11 rounded-full flex items-center justify-center text-base tabular-nums transition-colors group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring ${
                        isSelected
                          ? 'bg-primary text-primary-foreground font-semibold'
                          : done
                            ? 'bg-[color-mix(in_srgb,var(--moon)_34%,transparent)] text-foreground font-medium'
                            : 'text-foreground group-hover:bg-primary/8'
                      } ${isToday && !isSelected ? 'ring-[1.5px] ring-primary font-semibold' : ''}`}
                    >
                      {key >= seasonEnd ? dayOffset(key, seasonEnd) + 1 : dayOffset(key, month.start) + 1}
                    </span>
                    <span className="h-2.5 flex items-center justify-center">
                      {specialDay ? (
                        <MoonStar className="size-3 text-[var(--gold-text)]" />
                      ) : partial ? (
                        <span className="h-1 w-3 rounded-full bg-primary/60" />
                      ) : tasks.length > 0 && !done ? (
                        <span className="size-1 rounded-full bg-muted-foreground/60" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-5 text-[13px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-full bg-[color-mix(in_srgb,var(--moon)_60%,transparent)]" />
                Tamamlandı
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1 w-3 rounded-full bg-primary/60" />
                Bir kısmı tamam
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1 rounded-full bg-muted-foreground/60" />
                Planlandı
              </span>
              <span className="inline-flex items-center gap-1.5"><MoonStar className="size-3 text-[var(--gold-text)]" /> Kandil / özel gün</span>
            </div>
          </div>
        </div>

        {/* Seçili gün */}
        <aside className={`${glass.card} lg:sticky lg:top-8 lg:border-l lg:border-border lg:pl-10`} aria-live="polite">
          <p className="text-sm text-muted-foreground">
            {selected === today
              ? 'Bugün'
              : selected < today
                ? 'Geçmiş gün'
                : 'Yaklaşan gün'}
          </p>
          <h2 className={`${glass.title} mt-0.5`}>{calendarLabel(selected)}</h2>

          <div className="pt-4 space-y-5">
            {selectedSpecialDay && <p className="flex items-start gap-2 text-base font-medium text-[var(--gold-text)]">
              <MoonStar className="size-5 mt-0.5 shrink-0" /> {selectedSpecialDay.title}
            </p>}
            {selectedTasks.length > 0 ? (
              <div>
                {selectedTasks.map((task) => (
                  <div
                    key={task.id}
                    className="py-2 flex items-center gap-3 text-base"
                  >
                    <span
                      className={`size-5 rounded-full flex items-center justify-center shrink-0 ${
                        task.done
                          ? 'bg-primary text-primary-foreground'
                          : 'border-[1.5px] border-input'
                      }`}
                    >
                      {task.done && <Check className="size-3" strokeWidth={2.5} />}
                    </span>
                    <span
                      className={
                        task.done ? 'text-muted-foreground' : 'text-foreground'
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
                className={`${glass.btnPrimary} w-full lg:w-auto px-6 py-3 inline-flex items-center justify-center gap-1.5`}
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
