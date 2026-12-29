'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { addDays, availableTasks, dayOffset, hijriLabel, taskTitle, type Day } from '@/lib/planner';
import { prayersOf } from '@/lib/prayers';
import { fastingGoals } from '@/lib/activity-catalog';
import { hijriDate, hijriMonths, isRamadan, ramadanStartFor } from '@/lib/hijri';
import { hijriSpan, longDate, monthGrid, monthOf, shiftMonth } from '@/lib/month-grid';
import { marksFor, type CalendarMark } from '@/lib/public-holidays';
import { eventsOn, timeLabel, type CalendarEvent } from '@/lib/events';
import { glass } from '@/lib/glass';
import { EventList, eventColor } from './event-list';
import { DualDate } from './dual-date';
import { Sky } from './sky';
import { ImsakiyeCard } from './imsakiye-card';

const weekdays = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const markColor: Record<CalendarMark['kind'], string> = { resmi: 'bg-[var(--mark-holiday)]', dini: 'bg-[var(--moon)]' };

/** Bugünden sonraki özel günler; Ramazan uzaktaysa da listenin sonunda yer alır. */
function upcomingMarks(today: string) {
  const found: { date: string; mark: CalendarMark }[] = [];
  for (let i = 0; i < 370 && found.length < 5; i += 1) {
    const date = addDays(today, i);
    // Çok günlü bayramların yalnızca ilk günü listelenir.
    for (const mark of marksFor(date)) if (!/ [2-4]\. Gün$/.test(mark.title)) found.push({ date, mark });
  }
  const ramadan = ramadanStartFor(today);
  if (ramadan > today && !found.some(({ date }) => date === ramadan)) {
    found.splice(4, Infinity, { date: ramadan, mark: { title: 'Ramazan Başlangıcı', kind: 'dini' } });
  }
  return found;
}

const distance = (days: number) => (days === 0 ? 'Bugün' : days === 1 ? 'Yarın' : `${days} gün sonra`);

export function Calendar({
  today,
  initialDate,
  days = [],
  events,
  onOpenDay,
  onMonth,
  onAddEvent,
  onEditEvent,
}: {
  today: string;
  initialDate: string;
  days?: Day[];
  events: CalendarEvent[];
  onOpenDay: (date: string) => void;
  onMonth: (month: string) => void;
  onAddEvent: (date: string) => void;
  onEditEvent: (event: CalendarEvent) => void;
}) {
  const [selected, setSelected] = useState(initialDate);
  const [month, setMonth] = useState(monthOf(initialDate));

  const dayMap = new Map(days.map((day) => [day.date, day]));
  const selectedDay = dayMap.get(selected);
  const selectedTasks = selectedDay ? availableTasks(selectedDay) : [];
  const selectedMarks = marksFor(selected);
  const selectedEvents = eventsOn(events, selected);
  const fastingToday = dayMap.get(today)?.tasks.some((task) => fastingGoals.includes(task.goal));

  useEffect(() => onMonth(month), [month, onMonth]);
  // Ay iki hicri aya yayılır; başlık seçili günün, başka aydaysak ay ortasının hicri ayını gösterir.
  const headingHijri = hijriDate(monthOf(selected) === month ? selected : `${month}-15`);

  function select(date: string) {
    setSelected(date);
    setMonth(monthOf(date));
  }

  return (
    <section className="max-w-5xl mx-auto space-y-8" aria-label="Takvim">
      <Sky className="!max-w-5xl">
        <div aria-live="polite">
          <DualDate
            main={longDate(`${month}-01`, { month: 'long' })}
            mainNote={month.slice(0, 4)}
            hijri={hijriMonths[headingHijri.month - 1]}
            hijriNote={headingHijri.year}
          />
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-sm sm:text-base text-muted-foreground">{hijriSpan(month)}</p>
          <div className="flex items-center -mr-2">
            <button type="button" aria-label="Önceki ay" onClick={() => setMonth(shiftMonth(month, -1))} className={`${glass.btnQuiet} size-11 flex items-center justify-center`}>
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" aria-label="Sonraki ay" onClick={() => setMonth(shiftMonth(month, 1))} className={`${glass.btnQuiet} size-11 flex items-center justify-center`}>
              <ChevronRight className="size-5" />
            </button>
            <button type="button" aria-label="Etkinlik ekle" onClick={() => onAddEvent(selected)} className={`${glass.btnPrimary} ml-1 mr-2 size-11 flex items-center justify-center`}>
              <Plus className="size-5" />
            </button>
          </div>
        </div>
        {(month !== monthOf(today) || selected !== today) && (
          <button type="button" onClick={() => select(today)} className={`${glass.btnSecondary} mt-4 px-5 min-h-11`}>
            Bugüne dön
          </button>
        )}
      </Sky>

      {(fastingToday || isRamadan(today)) && <ImsakiyeCard date={today} />}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_260px] gap-12 lg:gap-12 items-start">
        <div>
          <div className="grid grid-cols-7">
            {weekdays.map((day, index) => (
              <span key={day} className={`pb-2 text-center sm:text-left sm:pl-2 text-[13px] ${index > 4 ? 'text-muted-foreground/75' : 'text-muted-foreground'}`}>
                {day}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {monthGrid(month).map((key) => {
              const plannedDay = dayMap.get(key);
              const tasks = plannedDay ? availableTasks(plannedDay) : [];
              const doneCount = tasks.filter((task) => task.done).length;
              const done = tasks.length > 0 && doneCount === tasks.length;
              const isSelected = key === selected;
              const isToday = key === today;
              const outside = monthOf(key) !== month;
              const marks = marksFor(key);
              const dayEvents = eventsOn(events, key);
              const hijri = hijriDate(key);

              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={isSelected}
                  aria-current={isToday ? 'date' : undefined}
                  aria-label={[
                    longDate(key, { day: 'numeric', month: 'long', weekday: 'long' }),
                    hijriLabel(key),
                    ...marks.map((mark) => mark.title),
                    ...dayEvents.map((event) => event.title),
                    tasks.length ? (done ? 'tamamlandı' : `${tasks.length} görevden ${doneCount} tamam`) : '',
                  ].filter(Boolean).join(', ')}
                  onClick={() => select(key)}
                  className={`group min-w-0 border-t border-border pt-1.5 pb-2 sm:px-1 min-h-[4.5rem] sm:min-h-[6.25rem] flex flex-col items-center sm:items-stretch text-left cursor-pointer outline-none ${outside ? 'opacity-40' : ''}`}
                >
                  <span className="flex flex-col sm:flex-row items-center sm:justify-between">
                    <span
                      className={`size-9 rounded-full flex items-center justify-center text-base tabular-nums transition-colors group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring ${
                        isSelected
                          ? 'bg-primary text-primary-foreground font-semibold'
                          : isToday
                            ? 'ring-[1.5px] ring-inset ring-primary text-primary font-semibold'
                            : 'text-foreground group-hover:bg-primary/8'
                      }`}
                    >
                      {Number(key.slice(8))}
                    </span>
                    <span className="text-[11px] leading-4 tabular-nums text-muted-foreground sm:pr-1">
                      {hijri.day === 1 ? <><span className="sm:hidden">{hijriMonths[hijri.month - 1].slice(0, 3)}</span><span className="hidden sm:inline">{hijriMonths[hijri.month - 1]}</span></> : hijri.day}
                    </span>
                  </span>

                  {/* Telefonda nokta, geniş ekranda adıyla */}
                  <span className="mt-1 flex sm:hidden items-center justify-center gap-1 h-2">
                    {marks.map((mark) => <span key={mark.title} className={`size-1.5 rounded-full ${markColor[mark.kind]}`} />)}
                    {dayEvents.slice(0, 3).map((event) => <span key={event.id} className="size-1.5 rounded-full" style={{ backgroundColor: eventColor(event) }} />)}
                    {doneCount > 0 && <span className={`h-1 rounded-full bg-primary ${done ? 'w-4' : 'w-2 opacity-50'}`} />}
                  </span>
                  <span className="hidden sm:block mt-1 px-1.5 space-y-0.5">
                    {marks.map((mark) => (
                      <span key={mark.title} className="flex items-start gap-1.5 text-[11.5px] leading-[1.3] text-foreground">
                        <span className={`mt-1 size-1.5 shrink-0 rounded-full ${markColor[mark.kind]}`} />
                        <span className="line-clamp-3 hyphens-auto break-words min-w-0">{mark.title}</span>
                      </span>
                    ))}
                    {dayEvents.slice(0, 3).map((event) => (
                      <span key={event.id} className="flex items-start gap-1.5 text-[11.5px] leading-[1.3] text-foreground">
                        <span className="mt-1 size-1.5 shrink-0 rounded-full" style={{ backgroundColor: eventColor(event) }} />
                        <span className="line-clamp-2 break-words min-w-0">
                          {event.startTime && <span className="tabular-nums text-muted-foreground">{timeLabel(event, key).slice(0, 5)} </span>}
                          {event.title}
                        </span>
                      </span>
                    ))}
                    {dayEvents.length > 3 && <span className="block pl-3 text-[11.5px] text-muted-foreground">{dayEvents.length - 3} etkinlik daha</span>}
                    {doneCount > 0 && (
                      <span className="flex items-center gap-1 text-[11.5px] text-muted-foreground">
                        {done && <Check className="size-3 text-primary" strokeWidth={2.5} />} {doneCount}/{tasks.length}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-4 text-[13px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><span className={`size-1.5 rounded-full ${markColor.resmi}`} /> Resmî tatil</span>
            <span className="inline-flex items-center gap-1.5"><span className={`size-1.5 rounded-full ${markColor.dini}`} /> Dinî gün</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-[var(--mark-event)]" /> Etkinlik</span>
            <span className="inline-flex items-center gap-1.5 sm:hidden"><span className="h-1 w-4 rounded-full bg-primary" /> Tamamlanan gün</span>
          </div>
        </div>

        <div className="space-y-12 lg:sticky lg:top-8">
          <aside aria-live="polite">
            <p className="text-sm text-muted-foreground">
              {selected === today ? 'Bugün' : longDate(selected, { weekday: 'long' })}
            </p>
            <h2 className={`${glass.title} mt-0.5`}>{longDate(selected, { day: 'numeric', month: 'long', year: 'numeric' })}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{hijriLabel(selected)}</p>

            <div className="pt-4 space-y-4">
              {selectedMarks.map((mark) => (
                <p key={mark.title} className="flex items-center gap-2.5 text-base font-medium text-foreground">
                  <span className={`size-2 shrink-0 rounded-full ${markColor[mark.kind]}`} /> {mark.title}
                </p>
              ))}
              {selectedEvents.length > 0 && <EventList events={selectedEvents} date={selected} onEdit={onEditEvent} />}
              {selectedTasks.length > 0 ? (
                <ul>
                  {selectedTasks.map((task) => (
                    <li key={task.id} className="py-1.5 flex items-center gap-3 text-base">
                      <span className={`size-5 rounded-full flex items-center justify-center shrink-0 ${task.done ? 'bg-primary text-primary-foreground' : 'border-[1.5px] border-input'}`}>
                        {task.done && <Check className="size-3" strokeWidth={2.5} />}
                      </span>
                      <span className={task.done ? 'text-muted-foreground' : 'text-foreground'}>{taskTitle(task)}</span>
                      {!task.done && prayersOf(task).length > 0 && (
                        <span className="ml-auto shrink-0 text-[13px] text-muted-foreground">{prayersOf(task).length} vakit kılındı</span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : selectedEvents.length === 0 && (
                <p className="text-sm text-muted-foreground">Bu gün için planlanmış bir şey yok.</p>
              )}
              <button type="button" onClick={() => onAddEvent(selected)} className={`${glass.btnQuiet} -ml-3 px-3 min-h-11 flex items-center gap-1.5`}>
                <Plus className="size-4" /> Etkinlik ekle
              </button>
              {selectedDay && (
                <button type="button" onClick={() => onOpenDay(selected)} className={`${glass.btnPrimary} w-full lg:w-auto px-6 py-3 inline-flex items-center justify-center gap-1.5`}>
                  <span>Günü aç</span>
                  <ArrowRight className="size-4" />
                </button>
              )}
            </div>
          </aside>

          <section>
            <h2 className="text-lg font-semibold tracking-tight text-foreground">Yaklaşan günler</h2>
            <ul className="mt-2 divide-y divide-border">
              {upcomingMarks(today).map(({ date, mark }) => (
                <li key={date + mark.title}>
                  <button type="button" onClick={() => select(date)} className="w-full py-3 grid grid-cols-[2.75rem_minmax(0,1fr)] gap-3 items-center text-left cursor-pointer">
                    <span className="text-center">
                      <span className="block text-xl leading-none tabular-nums text-foreground">{Number(date.slice(8))}</span>
                      <span className="block mt-1 text-xs text-muted-foreground">{longDate(date, { month: 'short' })}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-start gap-2 text-[15px] leading-snug text-foreground">
                        <span className={`mt-[7px] size-1.5 shrink-0 rounded-full ${markColor[mark.kind]}`} /> {mark.title}
                      </span>
                      <span className="block pl-3.5 text-[13px] text-muted-foreground">{distance(dayOffset(date, today))}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </section>
  );
}
