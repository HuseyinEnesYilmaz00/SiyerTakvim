'use client';

import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Clock,
  Cloud,
  Feather,
  Lock,
  Moon,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Waves,
} from 'lucide-react';
import {
  addDays,
  availableTasks,
  dayDate,
  hijriLabel,
  lightenableTask,
  season,
  seasonEnd,
  seasonStart,
  taskAmount,
  taskTitle,
  type Day,
} from '@/lib/planner';
import type { BadgeDefinition } from '@/lib/badges';
import { glass } from '@/lib/glass';
import { Moon as MoonPhase } from './moon';

export function MyDay({
  today,
  day,
  saving,
  onTask,
  onLighten,
  onReflection,
  weeklyNotice,
}: {
  today: string;
  day?: Day;
  saving: boolean;
  onTask: (id: string, done: boolean) => BadgeDefinition[];
  onLighten: () => void;
  onReflection: (reflection: NonNullable<Day['reflection']>) => BadgeDefinition[];
  weeklyNotice?: string;
}) {
  const [celebration, setCelebration] = useState<{ id: number; message: string }>();
  const [badgeAwards, setBadgeAwards] = useState<BadgeDefinition[]>([]);
  const tasks = day ? availableTasks(day) : [];
  const taskGroups = [
    ['sabah', 'Sabah', Sunrise],
    ['ogle', 'Öğle', Sun],
    ['aksam', 'Akşam', Sunset],
    ['gun_boyu', 'Gün boyu', Clock],
  ] as const;
  const upcoming = today < seasonStart;
  const lighten =
    day &&
    !day.lightened &&
    addDays(day.date, 4) < seasonEnd &&
    tasks.some(lightenableTask);

  const future = Boolean(day && day.date > today);
  const ramadanStarted = today >= season[2].start;
  const reflectionSealed = Boolean(day?.reflection);

  function completeTask(id: string, done: boolean) {
    const awards = onTask(id, done);
    if (!done) return;
    if (awards.length) setBadgeAwards(awards);
    const allDone = tasks.every((task) => task.id === id || task.done);
    window.dispatchEvent(new CustomEvent('siyer:celebrate', {
      detail: { kind: awards.length ? 'badge' : allDone ? 'day' : 'task' },
    }));
    const idStamp = Date.now();
    setCelebration({
      id: idStamp,
      message: allDone ? 'Bugünü güzellikle tamamladın ✨' : 'Bir adım daha tamam ✦',
    });
    window.setTimeout(
      () => setCelebration((current) => (current?.id === idStamp ? undefined : current)),
      2600
    );
  }

  function sealReflection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!day || reflectionSealed) return;
    const data = new FormData(event.currentTarget);
    const text = String(data.get('reflection') ?? '').trim();
    if (!text) return;
    const awards = onReflection({
      mood: String(data.get('mood')) as NonNullable<Day['reflection']>['mood'],
      text,
      sealedAt: new Date().toISOString(),
    });
    if (awards.length) {
      setBadgeAwards(awards);
      window.dispatchEvent(new CustomEvent('siyer:celebrate', { detail: { kind: 'badge' } }));
    }
  }

  const doneCount = tasks.filter((task) => task.done).length;
  const hijri = day ? hijriLabel(day.date).split(' ') : undefined;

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
    <section className="max-w-2xl mx-auto space-y-14 relative">
      {/* Gün başlığı: tarih ve o gecenin ayı */}
      <header className="page-top">
        <div className="flex items-center justify-between gap-5">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">
              {day
                ? dayDate(day.date).toLocaleDateString('tr-TR', {
                    day: 'numeric', month: 'long', weekday: 'long', timeZone: 'Europe/Istanbul',
                  })
                : 'Üç Aylar'}
            </p>
            <h1 className="mt-1 text-[2.5rem] sm:text-6xl font-semibold leading-[1.05] tracking-tight text-foreground">
              {hijri ? hijri.slice(0, -1).join(' ') : 'Günüm'}
            </h1>
            {hijri && <p className="mt-1.5 text-sm text-muted-foreground">Hicri {hijri.at(-1)}</p>}
          </div>
          {hijri && <MoonPhase day={Number(hijri[0])} className="size-24 sm:size-32 shrink-0" />}
        </div>

        {tasks.length > 0 && (
          <div className="mt-7">
            <div className="h-1 rounded-full bg-primary/15 overflow-hidden" aria-hidden="true">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500"
                style={{ width: `${(doneCount / tasks.length) * 100}%` }}
              />
            </div>
            <p className="mt-2.5 flex justify-between gap-3 text-sm text-muted-foreground">
              <span>{tasks.length} görev, {doneCount} tamamlandı</span>
              {day?.startTime && <span>Başlangıç: {day.startTime}</span>}
            </p>
          </div>
        )}

        {weeklyNotice && (
          <p role="status" className="mt-5 flex items-start gap-2.5 text-sm leading-relaxed text-foreground">
            <Sparkles className="size-4 mt-0.5 text-[var(--gold-text)] shrink-0" />
            <span>{weeklyNotice}</span>
          </p>
        )}
      </header>

      {/* Yapılacaklar: sabahtan akşama tek bir akış */}
      <article className={glass.card}>
        <h2 className={`${glass.title} mb-5`}>{upcoming ? 'İlk günün planı' : 'Yapılacaklar'}</h2>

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
                        <label
                          key={task.id}
                          className={`flex items-center gap-3.5 min-h-12 py-2 rounded-lg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-ring ${
                            saving || future ? 'cursor-default' : 'cursor-pointer'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={task.done}
                            disabled={saving || future}
                            onChange={(event) => completeTask(task.id, event.target.checked)}
                            className="sr-only"
                          />
                          <span
                            className={`size-6 rounded-full flex items-center justify-center shrink-0 transition-colors border-[1.5px] ${
                              task.done
                                ? 'bg-primary border-primary text-primary-foreground'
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
                              {taskAmount(task)}
                            </span>
                          )}
                        </label>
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
                  : 'Bu güne ait etkinlik yok.'}
            </p>
          )}

          {day?.lightened && (
            <p className="text-sm text-primary" role="status">
              Yük azaltıldı. Kalan miktar sonraki dört güne dağıtıldı.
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
                  {hijriLabel(day.date)} tarihinde yazdın.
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
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-primary text-primary-foreground shadow-xl text-sm font-medium whitespace-nowrap"
          >
            {celebration.message}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {badgeAwards.length > 0 && (
          <motion.div className={glass.overlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setBadgeAwards([])}>
            <motion.div className={`${glass.modal} text-center max-w-sm`} initial={{ y: 24, scale: .9, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 16, scale: .95, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }} onClick={event => event.stopPropagation()}>
              <div className="mx-auto size-20"><MoonPhase day={15} className="size-20" /></div>
              <p className="text-sm font-medium text-[var(--gold-text)] mt-4">Yeni rozet</p>
              <h2 className="text-xl font-bold text-foreground mt-1">Tebrikler!</h2>
              <div className="space-y-4 mt-4">
                {badgeAwards.map(badge => <div key={badge.id}>
                  <strong className="text-base font-semibold text-foreground">{badge.title}</strong>
                  <p className="text-sm text-muted-foreground mt-1">{badge.description}</p>
                </div>)}
              </div>
              <button type="button" onClick={() => setBadgeAwards([])} className={`${glass.btnPrimary} w-full py-3 mt-6`}>
                Yolculuğa devam et
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
