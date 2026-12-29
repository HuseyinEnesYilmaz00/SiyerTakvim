'use client';

import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarCheck,
  Check,
  Cloud,
  Feather,
  Lock,
  Moon,
  Sparkles,
  Waves,
} from 'lucide-react';
import {
  availableTasks,
  hijriLabel,
  lightenableTask,
  taskAmount,
  taskTitle,
  type Day,
} from '@/lib/planner';
import { ramadanStartFor } from '@/lib/hijri';
import type { BadgeDefinition } from '@/lib/badges';
import { glass } from '@/lib/glass';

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
    ['sabah', 'Sabah'],
    ['ogle', 'Öğle'],
    ['aksam', 'Akşam'],
    ['gece', 'Gece'],
    ['gun_boyu', 'Gün boyu'],
  ] as const;
  const lighten =
    day &&
    !day.lightened &&
    tasks.some(lightenableTask);

  const future = Boolean(day && day.date > today);
  // Not, yazıldığı günü izleyen Ramazan'da açılır; Ramazan'da yazılan not hemen okunabilir.
  const ramadanStarted = Boolean(day && today >= ramadanStartFor(day.date));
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
    <section className="max-w-3xl mx-auto space-y-5 relative">
      {/* Başlık */}
      <div className="flex items-end justify-between gap-3 px-1">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
            {hijriLabel(day?.date ?? today)}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-foreground mt-0.5">Günüm</h1>
        </div>
      </div>

      {/* Haftalık Bildirim */}
      {weeklyNotice && (
        <div className={`${glass.card} px-5 py-3.5`} role="status">
          <p className="text-sm text-foreground flex items-center gap-2">
            <Sparkles className="size-4 text-primary shrink-0" />
            <span>{weeklyNotice}</span>
          </p>
        </div>
      )}

      {/* Yapılacaklar Kartı */}
      <article className={glass.card}>
        <div className={glass.cardHead}>
          <div className="flex items-center gap-2">
            <CalendarCheck className="size-4 text-muted-foreground" />
            <h2 className="font-medium text-sm text-foreground">
              Yapılacaklar
            </h2>
          </div>
          {day?.startTime && (
            <span className="text-xs text-muted-foreground">Başlangıç: {day.startTime}</span>
          )}
        </div>

        <div className="px-5 py-4 space-y-3">
          {future && (
            <div className="rounded-xl bg-primary/10 border border-primary/20 px-3.5 py-2.5 text-xs text-primary">
              Bu gün henüz gelmedi. Planını görebilir, vakti geldiğinde işaretleyebilirsin.
            </div>
          )}

          {tasks.length > 0 ? (
            <div className="space-y-4">
              {taskGroups.map(([period, label]) => {
                const periodTasks = tasks.filter((task) => (task.period ?? 'gun_boyu') === period);
                if (!periodTasks.length) return null;
                return <section key={period} className="space-y-1.5">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-primary">{label}</h3>
                  <div className="divide-y divide-border/60">
                  {periodTasks.map((task) => (
                <label
                  key={task.id}
                  className={`flex items-center gap-3 py-3 first:pt-1 last:pb-1 cursor-pointer transition-opacity ${
                    task.done ? 'opacity-60' : ''
                  } ${saving || future ? 'cursor-default' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={task.done}
                    disabled={saving || future}
                    onChange={(event) => completeTask(task.id, event.target.checked)}
                    className="sr-only"
                  />
                  <span
                    className={`size-5 rounded-md flex items-center justify-center shrink-0 transition-all border ${
                      task.done
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'bg-card border-border'
                    }`}
                  >
                    {task.done && <Check className="size-3.5" />}
                  </span>
                  <span
                    className={`flex-1 text-sm text-foreground ${
                      task.done ? 'line-through' : ''
                    }`}
                  >
                    {taskTitle(task)}
                  </span>
                  {taskAmount(task) && <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                    {taskAmount(task)}
                  </span>}
                </label>
                  ))}
                  </div>
                </section>;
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
            <p className="text-xs text-primary font-medium" role="status">
              Yük azaltıldı. Kalan miktar sonraki dört güne dağıtıldı.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-2">
            {lighten && (
              <button
                type="button"
                disabled={saving}
                onClick={onLighten}
                className={`${glass.btnSecondary} px-3.5 py-2 inline-flex items-center gap-1.5`}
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
          <div className={glass.cardHead}>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Günün izi
              </p>
              <h2 className="font-medium text-sm text-foreground">Bugün sende nasıl kaldı?</h2>
            </div>
            <Sparkles className="size-4 text-amber-500" />
          </div>

          <div className="px-5 py-5">
            {day.reflection && ramadanStarted ? (
              <div className="rounded-xl bg-amber-50/70 border border-amber-200/70 p-4 space-y-2">
                <span className="inline-block text-xs font-semibold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">
                  {moodLabelMap[day.reflection.mood]}
                </span>
                <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                  {day.reflection.text}
                </p>
                <p className="text-xs text-muted-foreground">
                  {hijriLabel(day.date)} tarihinde yazdın.
                </p>
              </div>
            ) : reflectionSealed ? (
              <div className="rounded-xl bg-secondary border border-border p-4 flex items-center gap-3.5">
                <div className="size-10 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-200/60">
                  <Lock className="size-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Notun Ramazan&apos;a emanet.</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Ramazan geldiğinde bu güne dönüp tekrar okuyabileceksin.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={sealReflection} className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="Bugün nasıl hissediyorsun?">
                  {moodOptions.map(({ value, icon: Ikon, label }, index) => (
                    <label key={value} className="cursor-pointer">
                      <input
                        type="radio"
                        name="mood"
                        value={value}
                        defaultChecked={index === 0}
                        className="peer sr-only"
                      />
                      <span className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl border border-border bg-card text-muted-foreground transition-all peer-checked:border-primary peer-checked:bg-primary/10 peer-checked:text-primary">
                        <Ikon className="size-4" />
                        <span className="text-xs font-medium">{label}</span>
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
                    rows={4}
                    required
                    className={`${glass.input} resize-none`}
                    placeholder="Bugün nasıldı? Ne hissettin, neyi hatırlamak istersin?"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <small className="text-xs text-muted-foreground">
                    Kaydettikten sonra Ramazan&apos;a kadar açılmaz.
                  </small>
                  <button
                    type="submit"
                    disabled={saving}
                    className={`${glass.btnPrimary} px-4 py-2 inline-flex items-center justify-center gap-1.5`}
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
              <div className="mx-auto size-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center border border-amber-200 shadow-lg">
                <Sparkles className="size-8" />
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-600 mt-4">Yeni rozet</p>
              <h2 className="text-xl font-bold text-foreground mt-1">Tebrikler!</h2>
              <div className="space-y-2 mt-3">
                {badgeAwards.map(badge => <div key={badge.id} className="rounded-xl bg-primary/10 border border-primary/20 p-3">
                  <strong className="text-sm text-primary">{badge.title}</strong>
                  <p className="text-xs text-muted-foreground mt-1">{badge.description}</p>
                </div>)}
              </div>
              <button type="button" onClick={() => setBadgeAwards([])} className={`${glass.btnPrimary} w-full py-2.5 mt-5`}>
                Yolculuğa devam et
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
