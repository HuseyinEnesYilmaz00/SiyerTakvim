'use client';

import { Fragment, useCallback, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  Feather,
  Flame,
  Lock,
  Moon,
  MoonStar,
  Plus,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Waves,
} from 'lucide-react';
import {
  availableTasks,
  lightenableTask,
  taskAmount,
  taskTitle,
  type Day,
  type Task,
} from '@/lib/planner';
import { addDays, hijriDate, hijriMonths, mondayOf, ramadanStartFor } from '@/lib/hijri';
import { badgeRemaining, badgeStats, upcomingBadges, type BadgeDefinition } from '@/lib/badges';
import { dayEncouragement, prayerPraise, taskPraise } from '@/lib/encouragement';
import { hasProgress, isPrayerTask, markTask, prayersOf, tasksShare, type Prayer } from '@/lib/prayers';
import { missedBefore, streakLength } from '@/lib/streak';
import { BadgeAwardDialog, ProgressLine } from './badges';
import { PrayerMarks } from './prayer-marks';
import { celebrate } from './celebration';
import { glass } from '@/lib/glass';
import { Moon as MoonPhase } from './moon';
import { DualDate } from './dual-date';
import { Sky } from './sky';
import { longDate } from '@/lib/month-grid';
import { marksFor } from '@/lib/public-holidays';
import { eventsOn, type CalendarEvent } from '@/lib/events';
import { EventList } from './event-list';

export function MyDay({
  today,
  date,
  days,
  day,
  onSelectDate,
  saving,
  onTask,
  onLighten,
  onReflection,
  weeklyNotice,
  events,
  onAddEvent,
  onEditEvent,
}: {
  today: string;
  date: string;
  days: Day[];
  day?: Day;
  onSelectDate: (date: string) => void;
  saving: boolean;
  /** Kayıt başarısızsa null döner. */
  onTask: (id: string, done: boolean, prayer?: Prayer) => Promise<BadgeDefinition[] | null>;
  onLighten: () => void;
  onReflection: (reflection: NonNullable<Day['reflection']>) => Promise<BadgeDefinition[] | null>;
  weeklyNotice?: string;
  events: CalendarEvent[];
  onAddEvent: (date: string) => void;
  onEditEvent: (event: CalendarEvent) => void;
}) {
  const [celebration, setCelebration] = useState<{ id: number; message: string }>();
  const [badgeAwards, setBadgeAwards] = useState<BadgeDefinition[]>([]);
  const [pending, setPending] = useState<Task>();
  const [popped, setPopped] = useState<string>();
  const closeAwards = useCallback(() => setBadgeAwards([]), []);
  // Kaydedilmekte olan işaret, yanıt beklenmeden görünür.
  const tasks = (day ? availableTasks(day) : []).map((task) => pending?.id === task.id ? pending : task);
  const taskGroups = [
    ['sabah', 'Sabah', Sunrise],
    ['ogle', 'Öğle', Sun],
    ['aksam', 'Akşam', Sunset],
    ['gece', 'Gece', MoonStar],
    ['gun_boyu', 'Gün boyu', Clock],
  ] as const;
  const lighten =
    day &&
    !day.lightened &&
    tasks.some(lightenableTask);

  const future = Boolean(day && day.date > today);
  // Not, yazıldığı günü izleyen Ramazan'da açılır; Ramazan'da yazılan not hemen okunabilir.
  const ramadanStarted = Boolean(day && today >= ramadanStartFor(day.date));
  const reflectionSealed = Boolean(day?.reflection);

  const doneCount = tasks.filter((task) => task.done).length;
  const isToday = date === today;
  const stats = useMemo(() => badgeStats(days, today), [days, today]);
  const missed = useMemo(() => missedBefore(days, today), [days, today]);
  const nextBadge = upcomingBadges(stats)[0];

  function praise(message: string) {
    const id = Date.now();
    setCelebration({ id, message });
    window.setTimeout(() => setCelebration((current) => (current?.id === id ? undefined : current)), 2600);
  }

  async function completeTask(task: Task, done: boolean, target: HTMLElement, prayer?: Prayer) {
    if (!day || saving || pending) return;
    // İşaret hemen görünür; övgü, kayıt gerçekten tamamlanınca gelir.
    const marked = markTask(task, done, prayer);
    const firstStep = !tasks.some(hasProgress);
    setPending(marked);
    setPopped(done ? prayer ?? task.id : undefined);
    const awards = await onTask(task.id, done, prayer);
    setPending(undefined);
    if (!awards || !done) return;
    const complete = marked.done && tasks.every((item) => item.id === task.id || item.done);
    const nextDays = days.map((item) => item.date !== date ? item : {
      ...item, tasks: item.tasks.map((entry) => entry.id === task.id ? marked : entry),
    });
    if (awards.length) setBadgeAwards(awards);
    else if (prayer && !marked.done) praise(prayerPraise(prayer, firstStep, isToday ? streakLength(nextDays, today) : 0));
    else praise(taskPraise(task, tasks.filter((item) => item.done && item.id !== task.id).length + 1, tasks.length,
      isToday && firstStep ? streakLength(nextDays, today) : 0, stats.completedTasks));
    const box = target.getBoundingClientRect();
    if (awards.length || complete) celebrate({ kind: awards.length ? 'badge' : 'day' });
    else celebrate({ kind: 'task', x: box.left + box.width / 2, y: box.top + box.height / 2 });
  }

  async function sealReflection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!day || reflectionSealed) return;
    const data = new FormData(event.currentTarget);
    const text = String(data.get('reflection') ?? '').trim();
    if (!text) return;
    const awards = await onReflection({
      mood: String(data.get('mood')) as NonNullable<Day['reflection']>['mood'],
      text,
      sealedAt: new Date().toISOString(),
    });
    if (!awards) return;
    if (awards.length) {
      setBadgeAwards(awards);
      celebrate({ kind: 'badge' });
    } else praise('Güne bir iz bıraktın. Yazdığın için eline sağlık.');
  }

  const week = Array.from({ length: 7 }, (_, index) => addDays(mondayOf(date), index));
  const marks = marksFor(date);
  const dayEvents = eventsOn(events, date);
  const hijri = hijriDate(date);
  const weekLabel = week.includes(today) ? 'Bu hafta' : `${longDate(week[0], { day: 'numeric', month: 'short' })} – ${longDate(week[6], { day: 'numeric', month: 'short' })}`;

  const moodOptions = [
    { value: 'huzurlu', icon: Moon, label: 'Huzurlu' },
    { value: 'iyi', icon: Sparkles, label: 'İyi' },
    { value: 'yorgun', icon: Cloud, label: 'Yorgun' },
    { value: 'zor', icon: Waves, label: 'Zorlandım' },
  ] as const;

  const moodLabelMap: Record<NonNullable<Day['reflection']>['mood'], string> = {
    huzurlu: 'Huzurlu',
    iyi: 'İyi',
    yorgun: 'Yorgun',
    zor: 'Zorlandım',
  };

  return (
    <section className="max-w-2xl mx-auto space-y-12 relative">
      {/* Gün başlığı ve hafta şeridi */}
      <Sky className="!max-w-[45rem]">
        <DualDate
          main={longDate(date, { day: 'numeric', month: 'long' })}
          mainNote={`${longDate(date, { weekday: 'long' })}${date === today ? ', bugün' : ''}`}
          hijri={`${hijri.day} ${hijriMonths[hijri.month - 1]}`}
          hijriNote={<><MoonPhase day={hijri.day} className="size-4 sm:size-5" /> {hijri.year}</>}
        />

        {marks.map((mark) => (
          <p key={mark.title} className="mt-3 text-base font-medium text-[var(--gold-text)]">{mark.title}</p>
        ))}

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">{weekLabel}</p>
          <div className="flex items-center -mr-2">
            <button type="button" aria-label="Önceki hafta" onClick={() => onSelectDate(addDays(date, -7))} className={`${glass.btnQuiet} size-11 flex items-center justify-center`}><ChevronLeft className="size-5" /></button>
            <button type="button" aria-label="Sonraki hafta" onClick={() => onSelectDate(addDays(date, 7))} className={`${glass.btnQuiet} size-11 flex items-center justify-center`}><ChevronRight className="size-5" /></button>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-7 -mx-1.5">
          {week.map((key) => {
            const planned = days.find((item) => item.date === key);
            const weekTasks = planned ? availableTasks(planned) : [];
            const share = tasksShare(weekTasks);
            const active = key === date;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                aria-current={key === today ? 'date' : undefined}
                aria-label={`${longDate(key, { day: 'numeric', month: 'long', weekday: 'long' })}${weekTasks.length ? `, yüzde ${Math.round(share * 100)} tamam` : ''}`}
                onClick={() => onSelectDate(key)}
                className="group flex flex-col items-center gap-2 cursor-pointer outline-none"
              >
                <span className={`text-[13px] ${active ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>{longDate(key, { weekday: 'short' })}</span>
                <span className="relative size-11 flex items-center justify-center rounded-full group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring">
                  <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" fill="none" aria-hidden="true">
                    <circle cx="22" cy="22" r="20.5" stroke="currentColor" strokeOpacity=".14" strokeWidth="2" />
                    {share > 0 && <circle className="day-ring" cx="22" cy="22" r="20.5" stroke={share === 1 ? 'var(--moon)' : 'var(--primary)'} strokeWidth="2.5" strokeLinecap="round" pathLength="100" strokeDasharray={`${share * 100} 100`} />}
                  </svg>
                  <span className={`size-9 rounded-full flex items-center justify-center text-base tabular-nums ${active ? 'bg-primary text-primary-foreground font-semibold' : key === today ? 'text-primary font-semibold' : 'text-foreground group-hover:bg-primary/8'}`}>{Number(key.slice(8))}</span>
                </span>
              </button>
            );
          })}
        </div>
      </Sky>

      <article className={glass.card}>
        <div className="flex items-center justify-between gap-4">
          <h2 className={glass.title}>Etkinlikler</h2>
          <button type="button" onClick={() => onAddEvent(date)} className={`${glass.btnQuiet} -mr-3 px-3 min-h-11 inline-flex items-center gap-1.5`}>
            <Plus className="size-4" /> Etkinlik ekle
          </button>
        </div>
        {dayEvents.length > 0 && <div className="mt-2"><EventList events={dayEvents} date={date} onEdit={onEditEvent} /></div>}
      </article>

      {/* Yapılacaklar: sabahtan akşama tek bir akış */}
      <article className={glass.card}>
        <div className={`flex items-baseline justify-between gap-4 ${isToday && tasks.length ? 'mb-2' : 'mb-6'}`}>
          <h2 className={glass.title}>Yapılacaklar</h2>
          {tasks.length > 0 && <span className="text-sm text-muted-foreground">
            {day?.startTime ? `Başlangıç: ${day.startTime}, ` : ''}{doneCount} / {tasks.length} tamam
          </span>}
        </div>

        {isToday && tasks.length > 0 && (
          <div className="mb-8">
            <p className="mb-3 text-base text-foreground">
              {dayEncouragement({ done: doneCount, total: tasks.length, streak: stats.streak, missed, started: tasks.some(hasProgress) })}
            </p>
            <ProgressLine share={tasksShare(tasks)} label="Bugünün ilerlemesi" />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm text-muted-foreground">
              {stats.streak > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="size-4 text-[#e2703a]" strokeWidth={1.75} aria-hidden="true" /> {stats.streak} günlük zincir
                </span>
              )}
              {nextBadge && <span>{nextBadge.title} rozetine {badgeRemaining(nextBadge, stats)}</span>}
            </div>
          </div>
        )}

        <div className="space-y-4">
          {future && (
            <p className="text-sm leading-relaxed text-muted-foreground pb-2">
              Bu gün henüz gelmedi. Planını görebilir, vakti geldiğinde işaretleyebilirsin.
            </p>
          )}

          {tasks.length > 0 ? (
            <div>
              {taskGroups.map(([period, label, Icon]) => {
                const periodTasks = tasks.filter((task) => (task.period ?? 'gun_boyu') === period);
                if (!periodTasks.length) return null;
                return (
                  <section key={period} className="group/period relative pl-10 pb-7 last:pb-0">
                    <span aria-hidden="true" className="absolute left-[9px] top-8 bottom-1 w-px bg-input/60 group-last/period:hidden" />
                    <Icon aria-hidden="true" className="absolute left-0 top-0.5 size-5 text-[var(--gold-text)]" strokeWidth={1.75} />
                    <h3 className="text-sm font-medium leading-6 text-muted-foreground">{label}</h3>
                    <div className="mt-1">
                      {periodTasks.map((task) => (
                        <Fragment key={task.id}>
                        <label
                          className={`flex items-center gap-3.5 min-h-12 py-2 rounded-lg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-ring ${
                            saving || future ? 'cursor-default' : 'cursor-pointer'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={task.done}
                            disabled={saving || future}
                            onChange={(event) => void completeTask(task, event.target.checked, event.target.nextElementSibling as HTMLElement)}
                            className="sr-only"
                          />
                          <span
                            className={`size-6 rounded-full flex items-center justify-center shrink-0 transition-colors border-[1.5px] ${
                              task.done
                                ? `bg-primary border-primary text-primary-foreground ${popped === task.id ? 'check-pop' : ''}`
                                : 'border-input'
                            }`}
                          >
                            {task.done && <Check className="size-3.5" strokeWidth={2.5} />}
                          </span>
                          <span className={`flex-1 text-base leading-snug ${task.done ? 'text-muted-foreground' : 'text-foreground'}`}>
                            {taskTitle(task)}
                          </span>
                          {taskAmount(task) && (
                            <span className="text-[13px] text-muted-foreground text-right shrink-0 max-w-[45%]">
                              {isPrayerTask(task) ? `${prayersOf(task).length} / 5 vakit` : taskAmount(task)}
                            </span>
                          )}
                        </label>
                        {isPrayerTask(task) && (
                          <PrayerMarks task={task} disabled={saving || future} popped={popped}
                            onMark={(prayer, done, target) => void completeTask(task, done, target, prayer)} />
                        )}
                        </Fragment>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-2">
              {day?.cyclePaused
                ? 'Seri Koruma Modu açık. Bu gün için uygun olmayan görevler durduruldu.'
                : day
                  ? 'Mola günü.'
                  : 'Bu güne ait görev yok.'}
            </p>
          )}

          {day?.lightened && (
            <p className="text-sm text-primary" role="status">
              Yükün hafifledi. Kalan miktar, yalnızca yeri olan sonraki günlere eklendi. Tek bir görev bile zincirini sürdürür.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-2">
            {lighten && (
              <button
                type="button"
                disabled={saving}
                onClick={onLighten}
                className={`${glass.btnSecondary} px-4 py-2.5 inline-flex items-center gap-1.5`}
              >
                <Feather className="size-3.5" />
                <span>Yükümü hafiflet</span>
              </button>
            )}
          </div>
        </div>
      </article>

      {weeklyNotice && (
        <p role="status" className="flex items-start gap-3 text-base leading-relaxed text-foreground">
          <Sparkles className="size-5 mt-0.5 text-[var(--gold-text)] shrink-0" />
          <span>{weeklyNotice}</span>
        </p>
      )}

      {/* Günün İzi (Mühürlü Not) */}
      {day && !future && (
        <article className={glass.card}>
          <h2 className={glass.title}>Bugün sende nasıl kaldı?</h2>

          <div className="pt-5">
            {day.reflection && ramadanStarted ? (
              <div className="space-y-2">
                <p className="text-sm font-medium text-[var(--gold-text)]">{moodLabelMap[day.reflection.mood]}</p>
                <p className="text-lg text-foreground whitespace-pre-wrap leading-relaxed">
                  {day.reflection.text}
                </p>
                <p className="text-sm text-muted-foreground">
                  {longDate(day.date, { day: 'numeric', month: 'long', year: 'numeric' })} tarihinde yazdın.
                </p>
              </div>
            ) : reflectionSealed ? (
              <div className="flex items-start gap-3.5">
                <Lock className="size-5 mt-0.5 text-[var(--gold-text)] shrink-0" strokeWidth={1.75} />
                <div>
                  <p className="text-base text-foreground">Notun Ramazan&apos;a emanet.</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Ramazan geldiğinde bu güne dönüp tekrar okuyabileceksin.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={sealReflection} className="space-y-5">
                <div className="grid grid-cols-4 max-w-md" role="group" aria-label="Bugün nasıl hissediyorsun?">
                  {moodOptions.map(({ value, icon: Ikon, label }, index) => (
                    <label key={value} className="cursor-pointer">
                      <input
                        type="radio"
                        name="mood"
                        value={value}
                        defaultChecked={index === 0}
                        className="peer sr-only"
                      />
                      <span className="group flex flex-col items-center gap-2 py-1 text-muted-foreground transition-colors peer-checked:text-primary peer-checked:[&>i]:bg-primary peer-checked:[&>i]:text-primary-foreground peer-focus-visible:[&>i]:outline-2 peer-focus-visible:[&>i]:outline-offset-2 peer-focus-visible:[&>i]:outline-ring">
                        <i className="size-12 rounded-full bg-secondary flex items-center justify-center transition-colors"><Ikon className="size-5" strokeWidth={1.75} /></i>
                        <span className="text-[13px]">{label}</span>
                      </span>
                    </label>
                  ))}
                </div>

                <div>
                  <label className="sr-only" htmlFor="reflection">
                    Günlük notun
                  </label>
                  <textarea
                    id="reflection"
                    name="reflection"
                    maxLength={1200}
                    rows={3}
                    required
                    className={`${glass.input} resize-none`}
                    placeholder="Bugün nasıldı? Ne hissettin, neyi hatırlamak istersin?"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <small className="text-sm text-muted-foreground">
                    Kaydettikten sonra Ramazan&apos;a kadar açılmaz.
                  </small>
                  <button
                    type="submit"
                    disabled={saving}
                    className={`${glass.btnPrimary} px-5 py-3 inline-flex items-center justify-center gap-1.5`}
                  >
                    <Lock className="size-3.5" />
                    <span>Notu mühürle</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </article>
      )}

      {/* Kutlama Bildirimi */}
      <AnimatePresence>
        {celebration && (
          <motion.div
            key={celebration.id}
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
            role="status"
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-primary text-primary-foreground shadow-xl text-sm font-medium text-center w-max max-w-[calc(100vw-2.5rem)]"
          >
            {celebration.message}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {badgeAwards.length > 0 && <BadgeAwardDialog badges={badgeAwards} stats={stats} onClose={closeAwards} />}
      </AnimatePresence>
    </section>
  );
}
