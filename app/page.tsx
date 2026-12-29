'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User } from '@supabase/supabase-js';
import { toast } from 'sonner';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  MailCheck,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  catalog,
  dateKey,
  dayDate,
  makePlan,
  unplacedTitles,
  addDays,
  markEditedDays,
  mergePlan,
  PLAN_VERSION,
  periods,
  avoidBusyHours,
  lightenDay,
  taskTitle,
  taskAmount,
  type Day,
  type Goal,
  type Habit,
  type PlanStrategy,
  type Profile as PlanProfile,
} from '@/lib/planner';
import { hasProgress, markTask } from '@/lib/prayers';
import { selectableGoals, targetUnitLabels, type ActivityTarget, type TargetUnit } from '@/lib/activity-catalog';
import { buildPlanningInput } from '@/lib/planning-input';
import { buildRuleStrategy } from '@/lib/plan-strategy';
import { pendingEmailDraftKey, signupError } from '@/lib/registration';
import { weeklyAdaptation, weeklyReviewMessage } from '@/lib/weekly-adaptation';
import { newlyEarnedBadges } from '@/lib/badges';
import { supabase } from '@/lib/supabase';
import { clearBadge, showBadge } from '@/lib/app-badge';
import { takeShortcut } from '@/lib/shortcuts';
import { gecisProps, glass } from '@/lib/glass';
import { CONSENT_VERSION } from '@/lib/consent';
import { ConsentGate, type ConsentAccess } from './components/consent';
import { PrivacySettings } from './components/privacy-settings';
import { Onboarding, pendingKey, type Registration } from './components/onboarding';
import { examPhase, toMinutes } from '@/lib/availability';
import { AcademicCalendar, type AcademicFields } from './components/academic-fields';
import { TimeBlocks } from './components/time-blocks';
import { Calendar } from './components/calendar';
import { MyDay } from './components/my-day';
import { PlanEditor } from './components/plan-editor';
import { AppTour } from './components/app-tour';
import { NotificationPermissionPrompt } from './components/notification-permission-prompt';
import { BrandVideo, LoadingVideo } from './components/loading-video';
import { longDate, monthOf } from '@/lib/month-grid';
import type { CalendarEvent } from '@/lib/events';
import { useEvents } from '@/lib/use-events';
import { EventDialog } from './components/event-dialog';
import { GoogleCalendarSettings } from './components/google-calendar-settings';
import { Sky } from './components/sky';
import { Dock, Profile, type Section } from './components/sections';

const defaults: PlanProfile = {
  role: 'ogrenci',
  minutes: 30,
  busyMinutes: 30,
  busyDays: [],
  exam: false,
  goals: ['kuran', 'kitap'],
  period: 'esnek',
};
type Journey = { profile: PlanProfile; days: Day[]; revision: number };
type Draft = { profile: PlanProfile; days: Day[] };
type View = Section | 'survey' | 'preview' | 'editor';
const mondayThursday = [
  [1, 'Pazartesi'],
  [4, 'Perşembe'],
] as const;

function proposedPlan(profile: PlanProfile, start: string) {
  return makePlan(profile, start);
}

async function withPlanStrategy(input: PlanProfile): Promise<PlanProfile> {
  // Sunucu yanıt vermezse plan yine kullanıcının düzenine göre kurallı stratejiyle başlar.
  const profile = { ...input, planVersion: PLAN_VERSION, strategy: buildRuleStrategy(buildPlanningInput(input)) };
  if (!supabase) return profile;
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return profile;
    const response = await fetch('/api/plan-strategy', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ profile }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) return profile;
    const result = (await response.json()) as { strategy?: PlanStrategy; limited?: boolean };
    if (result.limited) toast.info('Yapay zekâ önerisi hakkın şimdilik doldu. Planını uygulamanın kendi planlayıcısı hazırladı.');
    return result.strategy ? { ...profile, strategy: result.strategy } : profile;
  } catch {
    return profile;
  }
}

function Hero({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="mb-10">
      <Sky>
        <h1 className="text-5xl sm:text-7xl font-semibold leading-[1.04] tracking-tight text-foreground">{title}</h1>
        <p className="mt-4 text-base sm:text-lg leading-relaxed text-muted-foreground max-w-xl">{detail}</p>
      </Sky>
    </div>
  );
}

function Week({ days }: { days: Day[] }) {
  return (
    <div className="mt-12 divide-y divide-border">
      {days.map((day) => {
        return (
          <article className="grid grid-cols-[4.5rem_minmax(0,1fr)] sm:grid-cols-[8rem_minmax(0,1fr)] gap-4 py-6 first:pt-0" key={day.date}>
            <h3 className="text-foreground">
              <span className="block text-3xl sm:text-4xl font-light tabular-nums leading-none">{Number(day.date.slice(8))}</span>
              <span className="block text-sm mt-1.5">{longDate(day.date, { month: 'long' })}, {longDate(day.date, { weekday: 'short' })}</span>
              <span className="block text-[13px] font-normal text-muted-foreground mt-0.5">
                {periods[day.period]}{day.startTime ? ' · ' + day.startTime : ''}
              </span>
            </h3>
            {day.tasks.length ? (
              <ul>
                {day.tasks.map((task) => (
                  <li className="py-1.5 first:pt-0 flex items-baseline justify-between gap-4 text-base" key={task.id}>
                    <span className="inline-flex items-baseline gap-2 text-foreground">
                      {task.done && <Check className="size-4 text-primary shrink-0 self-center" />}
                      <span className={task.done ? 'text-muted-foreground' : ''}>{taskTitle(task)}</span>
                    </span>
                    {taskAmount(task) && <span className="text-[13px] text-muted-foreground text-right shrink-0 max-w-[45%]">
                      {taskAmount(task)}
                    </span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-base text-muted-foreground">Mola günü</p>
            )}
          </article>
        );
      })}
    </div>
  );
}

function Survey({
  initial,
  onPreview,
  registering = false,
  disabled = false,
}: {
  initial: PlanProfile;
  onPreview: (profile: PlanProfile) => void | Promise<void>;
  registering?: boolean;
  disabled?: boolean;
}) {
  const [error, setError] = useState('');
  const [habits, setHabits] = useState<Habit[]>(initial.habits ?? []);
  const [blocks, setBlocks] = useState(initial.commitments ?? []);
  const student = initial.role === 'ogrenci' || initial.role === 'ikisi';
  const worker = initial.role === 'calisan' || initial.role === 'ikisi';
  const [academic, setAcademic] = useState<AcademicFields>({
    termEnd: initial.termEnd, finalsStart: initial.finalsStart, finalsEnd: initial.finalsEnd,
    examDates: initial.examDates, classes: initial.classes,
  });
  const [workHours, setWorkHours] = useState(initial.workHours ?? []);
  const [ramadanFast, setRamadanFast] = useState(initial.ramadanFast !== false);
  const [selectedGoals, setSelectedGoals] = useState<Goal[]>(initial.goals);
  const [targets, setTargets] = useState<NonNullable<PlanProfile['targets']>>(
    initial.targets ?? {}
  );
  const targetFor = (goal: Goal): ActivityTarget => targets[goal] ?? catalog[goal].defaultTarget;
  const updateTarget = (goal: Goal, patch: Partial<ActivityTarget>) =>
    setTargets((previous) => ({
      ...previous,
      [goal]: { ...targetFor(goal), ...patch },
    }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const goals = selectedGoals;
    const cleaned = habits.map((habit) => ({ ...habit, title: habit.title.trim() }));
    if ((!goals.length && !cleaned.length) || cleaned.some((habit) => !habit.title)) {
      setError('En az bir etkinlik seç veya adını yazarak bir alışkanlık ekle.');
      return;
    }
    if ([...blocks, ...(academic.classes ?? []), ...workHours].some((block) => block.start >= block.end)) {
      setError('Dolu saatlerde bitiş, başlangıçtan sonra olmalı.');
      return;
    }
    const { finalsStart, finalsEnd } = academic;
    if (Boolean(finalsStart) !== Boolean(finalsEnd) || (finalsStart && finalsEnd && finalsEnd < finalsStart)) {
      setError('Final başlangıcı ve bitişini birlikte ve tarih sırasıyla gir.');
      return;
    }
    if (
      goals.some(
        (goal) =>
          targetFor(goal).unit !== 'time' &&
          targetFor(goal).unit !== 'completion' &&
          (!targetFor(goal).amount || targetFor(goal).amount! < 1)
      )
    ) {
      setError('Seçtiğin alışkanlıkların hedef miktarı en az 1 olmalı.');
      return;
    }
    const selectedTargets = Object.fromEntries(
      goals.map((goal) => [goal, goal === 'farz_namaz'
        ? { ...targetFor(goal), unit: 'prayers', amount: 5 }
        : { ...targetFor(goal) }])
    ) as PlanProfile['targets'];
    const profile: PlanProfile = {
      ...initial,
      goals,
      targets: selectedTargets,
      habits: cleaned,
      ramadanFast,
      commitments: blocks,
      ...(student ? { ...academic, examDates: [...new Set((academic.examDates ?? []).filter(Boolean))].sort() } : {}),
      ...(worker ? { workHours } : {}),
      gender: (data.get('gender') || initial.gender) as PlanProfile['gender'],
      currentRoutine: data.get('routine') as PlanProfile['currentRoutine'],
      intention: data.get('intention') as PlanProfile['intention'],
      period: data.get('period') as PlanProfile['period'],
    };
    void onPreview(profile);
  }

  return (
    <form className={glass.card} onSubmit={submit}>
      <h2 className={`${glass.title} mb-6`}>Planın</h2>

      <div className="space-y-10">
        {!initial.gender || initial.gender === 'belirtmem' ? (
          <label className="block space-y-1 text-sm text-muted-foreground">
            <span>Cinsiyet</span>
            <select name="gender" required defaultValue="" className={glass.input}>
              <option value="" disabled>
                Seç
              </option>
              <option value="kadin">Kadın</option>
              <option value="erkek">Erkek</option>
            </select>
          </label>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6">
          <label className="block space-y-1 text-sm text-muted-foreground">
            <span>Bu planla ne yapmak istiyorsun?</span>
            <select
              name="intention"
              defaultValue={initial.intention ?? 'devam'}
              className={glass.input}
            >
              <option value="basla">Küçük adımlarla yeni bir düzen kurmak</option>
              <option value="devam">Mevcut alışkanlıklarımı sürdürmek</option>
              <option value="gelistir">Alışkanlıklarımı geliştirmek</option>
            </select>
          </label>

          <label className="block space-y-1 text-sm text-muted-foreground">
            <span>Şu anda manevi alışkanlıkların nasıl?</span>
            <select
              name="routine"
              defaultValue={initial.currentRoutine ?? 'yeni'}
              className={glass.input}
            >
              <option value="yeni">Yeni başlıyorum</option>
              <option value="ara-sira">Ara sıra uyguluyorum</option>
              <option value="duzenli">Düzenli uyguluyorum</option>
            </select>
          </label>
        </div>

        {/* Kayıt sırasında bu bilgiler önceki adımlarda alınır. */}
        {!registering && student && <AcademicCalendar value={academic} onChange={setAcademic} />}
        {!registering && worker && (
          <TimeBlocks blocks={workHours} onChange={setWorkHours} label="Haftalık çalışma saatlerin" addLabel="Çalışma saati ekle" />
        )}

        <TimeBlocks
          blocks={blocks}
          onChange={setBlocks}
          label="Dolu olduğun saatler"
          addLabel="Dolu saat ekle"
        />

        {/* Programa eklemek istediklerin */}
        <fieldset className="space-y-3 border-0 p-0 min-w-0">
          <legend className="text-xl font-semibold tracking-tight text-foreground mb-3">
            Programa eklemek istediklerin
          </legend>
          <div className="flex flex-wrap gap-2">
            {selectableGoals.map((goal) => {
              const checked = selectedGoals.includes(goal);
              return (
                <label
                  key={goal}
                  className={`inline-flex items-center gap-1.5 px-4 min-h-11 rounded-full text-sm cursor-pointer transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
                    checked
                      ? 'bg-primary text-primary-foreground font-medium'
                      : 'bg-secondary text-secondary-foreground hover:brightness-95'
                  }`}
                >
                  <input
                    type="checkbox"
                    name="goals"
                    value={goal}
                    checked={checked}
                    onChange={(event) =>
                      setSelectedGoals((previous) =>
                        event.target.checked
                          ? [...previous, goal]
                          : previous.filter((entry) => entry !== goal)
                      )
                    }
                    className="sr-only"
                  />
                  {checked && <Check className="size-4" />}
                  <span>{catalog[goal].title}</span>
                </label>
              );
            })}
          </div>

          <label className="flex items-center gap-3 min-h-11 text-base text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={ramadanFast}
              onChange={(event) => setRamadanFast(event.target.checked)}
              className="size-5 rounded accent-primary cursor-pointer"
            />
            <span>Ramazan gelince oruç takibini plana ekle</span>
          </label>

          <div className="divide-y divide-border pt-4">
            {selectedGoals.map((goal) => {
              const definition = catalog[goal];
              const target = targetFor(goal);
              return (
                <div
                  className="py-6 space-y-3"
                  key={'target-' + goal}
                >
                  <p className="text-base font-medium text-foreground">{definition.title} hedefi</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-4">
                    {definition.allowedUnits.length > 1 && (
                      <label className="block space-y-1 text-sm text-muted-foreground">
                        <span>Hedef türü</span>
                        <select
                          value={target.unit}
                          onChange={(event) =>
                            updateTarget(goal, { unit: event.target.value as TargetUnit })
                          }
                          className={glass.input}
                        >
                          {definition.allowedUnits.map((unit) => (
                            <option value={unit} key={unit}>
                              {targetUnitLabels[unit] || 'Saat'}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    {goal === 'farz_namaz' ? (
                      <p className="text-sm text-muted-foreground">
                        Her gün 5 vakit olarak plana eklenir. Her vakti ayrı ayrı işaretleyebilirsin.
                      </p>
                    ) : target.unit === 'time' ? (
                      <label className="block space-y-1 text-sm text-muted-foreground">
                        <span>Hedef saat</span>
                        <input
                          type="time"
                          value={target.time ?? '23:00'}
                          onChange={(event) => updateTarget(goal, { time: event.target.value })}
                          className={glass.input}
                        />
                      </label>
                    ) : (
                      target.unit !== 'completion' && (
                        <label className="block space-y-1 text-sm text-muted-foreground">
                        <span>Hedef miktarı{targetUnitLabels[target.unit] ? ` (${targetUnitLabels[target.unit]})` : ''}</span>
                          <input
                            type="number"
                            min="1"
                            max="100000"
                            value={target.amount ?? 1}
                            onChange={(event) =>
                              updateTarget(goal, { amount: Number(event.target.value) })
                            }
                            className={glass.input}
                          />
                        </label>
                      )
                    )}

                    {definition.cadence === 'weekly' && (
                      <label className="block space-y-1 text-sm text-muted-foreground">
                        <span>Haftada kaç gün?</span>
                        <input
                          type="number"
                          min="1"
                          max="7"
                          value={target.frequencyPerWeek ?? 1}
                          onChange={(event) =>
                            updateTarget(goal, { frequencyPerWeek: Number(event.target.value) })
                          }
                          className={glass.input}
                        />
                      </label>
                    )}
                  </div>

                  {goal === 'pazartesi_persembe_orucu' && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {mondayThursday.map(([weekday, title]) => {
                        const isChecked = (target.weekdays ?? [1, 4]).includes(weekday);
                        return (
                          <label
                            key={weekday}
                            className={`inline-flex items-center gap-1.5 px-4 min-h-11 rounded-full text-sm cursor-pointer transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
                              isChecked
                                ? 'bg-primary text-primary-foreground font-medium'
                                : 'bg-secondary text-secondary-foreground'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(event) =>
                                updateTarget(goal, {
                                  weekdays: event.target.checked
                                    ? [...new Set([...(target.weekdays ?? [1, 4]), weekday])]
                                    : (target.weekdays ?? [1, 4]).filter((day) => day !== weekday),
                                })
                              }
                              className="sr-only"
                            />
                            <span>{title}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </fieldset>

        {/* Kendi alışkanlıkların */}
        <fieldset className="space-y-3 border-0 p-0 min-w-0">
          <legend className="text-xl font-semibold tracking-tight text-foreground mb-3">
            Kendi alışkanlıkların
          </legend>

          {habits.map((habit) => (
            <div
              key={habit.id}
              className="py-5 space-y-4 border-b border-border"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-base font-medium text-foreground">Özel Alışkanlık</span>
                <button
                  type="button"
                  onClick={() =>
                    setHabits((previous) => previous.filter((item) => item.id !== habit.id))
                  }
                  className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-destructive transition cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  <span>Kaldır</span>
                </button>
              </div>

              <label className="block space-y-1 text-sm text-muted-foreground">
                <span>Alışkanlığın adı</span>
                <input
                  type="text"
                  required
                  maxLength={70}
                  value={habit.title}
                  onChange={(event) =>
                    setHabits((previous) =>
                      previous.map((item) =>
                        item.id === habit.id ? { ...item, title: event.target.value } : item
                      )
                    )
                  }
                  className={glass.input}
                  placeholder="Örn: Her gün tefekkür"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-4">
                <label className="block space-y-1 text-sm text-muted-foreground">
                  <span>Hedef türü</span>
                  <select
                    value={habit.target?.unit ?? 'completion'}
                    onChange={(event) =>
                      setHabits((previous) =>
                        previous.map((item) =>
                          item.id === habit.id
                            ? {
                                ...item,
                                target: {
                                  ...(item.target ?? { unit: 'completion' }),
                                  unit: event.target.value as TargetUnit,
                                },
                              }
                            : item
                        )
                      )
                    }
                    className={glass.input}
                  >
                    <option value="completion">Tamamlandı</option>
                    <option value="count">Adet</option>
                    <option value="pages">Sayfa</option>
                    <option value="minutes">Dakika</option>
                    <option value="glasses">Bardak</option>
                    <option value="time">Saat</option>
                  </select>
                </label>

                {habit.target?.unit === 'time' ? (
                  <label className="block space-y-1 text-sm text-muted-foreground">
                    <span>Hedef saat</span>
                    <input
                      type="time"
                      value={habit.target.time ?? '23:00'}
                      onChange={(event) =>
                        setHabits((previous) =>
                          previous.map((item) =>
                            item.id === habit.id
                              ? { ...item, target: { ...item.target!, time: event.target.value } }
                              : item
                          )
                        )
                      }
                      className={glass.input}
                    />
                  </label>
                ) : (
                  habit.target?.unit &&
                  habit.target.unit !== 'completion' && (
                    <label className="block space-y-1 text-sm text-muted-foreground">
                      <span>Hedef miktarı</span>
                      <input
                        type="number"
                        min="1"
                        max="100000"
                        value={habit.target.amount ?? 1}
                        onChange={(event) =>
                          setHabits((previous) =>
                            previous.map((item) =>
                              item.id === habit.id
                                ? {
                                    ...item,
                                    target: {
                                      ...item.target!,
                                      amount: Number(event.target.value),
                                    },
                                  }
                                : item
                            )
                          )
                        }
                        className={glass.input}
                      />
                    </label>
                  )
                )}

                <label className="block space-y-1 text-sm text-muted-foreground">
                  <span>Haftada kaç gün?</span>
                  <input
                    type="number"
                    min="1"
                    max="7"
                    value={habit.target?.frequencyPerWeek ?? 3}
                    onChange={(event) =>
                      setHabits((previous) =>
                        previous.map((item) =>
                          item.id === habit.id
                            ? {
                                ...item,
                                target: {
                                  ...(item.target ?? { unit: 'completion' }),
                                  frequencyPerWeek: Number(event.target.value),
                                },
                              }
                            : item
                        )
                      )
                    }
                    className={glass.input}
                  />
                </label>
              </div>

              {initial.gender === 'kadin' && (
                <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={habit.pauseInMode}
                    onChange={(event) =>
                      setHabits((previous) =>
                        previous.map((item) =>
                          item.id === habit.id
                            ? { ...item, pauseInMode: event.target.checked }
                            : item
                        )
                      )
                    }
                    className="size-4 rounded accent-primary cursor-pointer"
                  />
                  <span>Seri Koruma Modu açıkken ara ver</span>
                </label>
              )}
            </div>
          ))}

          {habits.length < 12 && (
            <button
              type="button"
              onClick={() =>
                setHabits((previous) => [
                  ...previous,
                  {
                    id: crypto.randomUUID(),
                    title: '',
                    pauseInMode: false,
                    target: { unit: 'completion', amount: 1, frequencyPerWeek: 3 },
                  },
                ])
              }
              className={`${glass.btnSecondary} px-5 py-2.5 inline-flex items-center gap-1.5`}
            >
              <Plus className="size-3.5" />
              <span>Alışkanlık ekle</span>
            </button>
          )}
        </fieldset>

        <label className="block space-y-1 text-sm text-muted-foreground">
          <span>Tercih ettiğin zaman</span>
          <select name="period" defaultValue={initial.period} className={glass.input}>
            {Object.entries(periods).map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
          </select>
        </label>

        {error && (
          <p
            role="alert"
            className="flex items-start gap-2 text-sm text-destructive"
          >
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <button
            type="submit"
            disabled={disabled}
            className={`${glass.btnPrimary} px-6 py-3 inline-flex items-center gap-1.5`}
          >
            <Sparkles className="size-3.5" />
            <span>{registering ? 'Hesabı oluştur' : 'Planı önizle'}</span>
          </button>

        </div>
      </div>
    </form>
  );
}

function Account() {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset' | 'verify'>('login');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || submitting) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');
    setSubmitting(true);
    setMessage('');
    try {
      const redirectTo = window.location.origin;
      if (mode === 'reset') {
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: redirectTo + '/?recover=1',
        });
        setMessage(
          result.error
            ? 'İstek gönderilemedi. Tekrar dene.'
            : 'Hesabın varsa şifre yenileme bağlantısı e-posta adresine gönderildi.'
        );
      } else {
        const result = await supabase.auth.signInWithPassword({ email, password });
        if (result.error)
          setMessage('Giriş yapılamadı. Bilgilerini ve e-posta doğrulamasını kontrol et.');
      }
    } catch {
      setMessage('Bağlantı kurulamadı. Tekrar dene.');
    } finally {
      setSubmitting(false);
    }
  }

  async function register(profile: PlanProfile, credentials: Registration) {
    if (!supabase || submitting) return;
    setSubmitting(true);
    setMessage('');
    try {
      const result = await supabase.auth.signUp({
        email: credentials.email,
        password: credentials.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            display_name: profile.displayName, pending_profile: profile,
            consent: { version: CONSENT_VERSION, ai: credentials.ai },
          },
        },
      });
      if (result.error || !result.data.user) {
        setMessage(signupError(result.error?.code, result.error?.status));
        return;
      }
      try {
        localStorage.setItem(
          pendingKey(result.data.user.id),
          JSON.stringify({ profile, expires: Date.now() + 7 * 86400000 })
        );
        localStorage.setItem(
          pendingEmailDraftKey(credentials.email),
          JSON.stringify({ profile, expires: Date.now() + 7 * 86400000 })
        );
      } catch {
        setMessage(
          'Anket bu tarayıcıda saklanamadı. Girişten sonra plan tercihlerini tekrar girebilirsin.'
        );
      }
      setMode('verify');
    } catch {
      setMessage('Bağlantı kurulamadı. Tekrar dene.');
    } finally {
      setSubmitting(false);
    }
  }

  if (mode === 'signup') {
    return (
      <div className="min-h-svh bg-transparent px-5 pb-12">
        <Onboarding
          onExit={() => {
            setMode('login');
            setMessage('');
          }}
        >
          {(details, credentials, back) => (
            <div className="space-y-4">
              <Survey
                initial={{ ...defaults, ...details }}
                onPreview={(profile) => void register(profile, credentials)}
                registering
                disabled={submitting || !supabase}
              />
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  className={`${glass.btnSecondary} px-5 py-3 inline-flex items-center gap-1.5`}
                  onClick={back}
                  disabled={submitting}
                >
                  <ArrowLeft className="size-3.5" />
                  <span>Geri</span>
                </button>
                {message && (
                  <p role="status" className="text-sm text-muted-foreground">
                    {message}
                  </p>
                )}
              </div>
            </div>
          )}
        </Onboarding>
      </div>
    );
  }

  if (mode === 'verify') {
    return (
      <main className="min-h-svh bg-transparent flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm text-center space-y-6">
          <div className="text-primary flex justify-center">
            <MailCheck className="size-12" strokeWidth={1.25} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">E-postanı doğrula</h1>
            <p className="text-sm text-muted-foreground">
              E-posta kutundaki bağlantıyı bu tarayıcıda aç.
            </p>
          </div>
          {message && (
            <p role="status" className="text-sm text-muted-foreground">
              {message}
            </p>
          )}
          <button
            type="button"
            className={`${glass.btnSecondary} w-full py-3.5`}
            onClick={() => {
              setMode('login');
              setMessage('');
            }}
          >
            Girişe dön
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-svh bg-transparent px-5 pb-16">
      <Sky className="flex flex-col items-center text-center !pt-12 sm:!pt-16">
        <BrandVideo className="brand-video-login" />
        <p className="text-base text-muted-foreground">
          Yıl boyu kişisel manevi gelişim planın.
        </p>
      </Sky>
      <div className="w-full max-w-sm mx-auto pt-6">
        <form className="space-y-6" onSubmit={submit}>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            {mode === 'reset' ? 'Şifreni yenile' : 'Hesabına giriş yap'}
          </h2>

          <label className="block space-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="size-3.5" />
              <span>E-posta</span>
            </span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              placeholder="ornek@eposta.com"
              className={glass.input}
            />
          </label>

          {mode !== 'reset' && (
            <label className="block space-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <KeyRound className="size-3.5" />
                <span>Şifre</span>
              </span>
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                minLength={8}
                required
                placeholder="••••••••"
                className={glass.input}
              />
            </label>
          )}

          {(!supabase || message) && (
            <p
              role="status"
              className="text-sm text-destructive"
            >
              {!supabase
                ? 'Bağlantıyı etkinleştirmek için Siyer Takvim Supabase projesinin ayarları gerekli.'
                : message}
            </p>
          )}

          <button
            type="submit"
            disabled={!supabase || submitting}
            className={`${glass.btnPrimary} w-full py-3.5 inline-flex items-center justify-center gap-2`}
          >
            <LogIn className="size-4" />
            <span>{mode === 'reset' ? 'Bağlantı gönder' : 'Giriş yap'}</span>
          </button>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setMessage('');
              }}
              className={`${glass.btnSecondary} flex-1 py-3 inline-flex items-center justify-center gap-1.5`}
            >
              {mode === 'login' ? (
                <>
                  <UserPlus className="size-3.5" />
                  <span>Hesap oluştur</span>
                </>
              ) : (
                <>
                  <ArrowLeft className="size-3.5" />
                  <span>Girişe dön</span>
                </>
              )}
            </button>

            {mode === 'login' && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setMode('reset');
                  setMessage('');
                }}
                className="text-sm text-muted-foreground hover:text-primary px-3 py-3 transition cursor-pointer"
              >
                Şifremi unuttum
              </button>
            )}
          </div>
        </form>
        <p className="mt-10 text-center text-sm">
          <a href="/gizlilik" className="inline-flex items-center min-h-11 text-muted-foreground underline underline-offset-4 hover:text-primary">Gizlilik ve verilerin</a>
        </p>
      </div>
    </main>
  );
}

function JourneyScreen({ user, onSignOut, consent }: { user: User; onSignOut: () => void; consent: ConsentAccess }) {
  const [journey, setJourney] = useState<Journey | null>();
  const [view, setView] = useState<View>('day');
  const [draft, setDraft] = useState<Draft>();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [weeklyNotice, setWeeklyNotice] = useState('');
  const [reload, setReload] = useState(0);
  const celebrated = useRef(new Set<string>());
  const today = dateKey(new Date());
  const journeyToday = today;
  const [selectedDate, setSelectedDate] = useState(journeyToday);
  const calendar = useEvents(user.id);
  const { showMonth } = calendar;
  const [eventForm, setEventForm] = useState<{ date: string; event?: CalendarEvent }>();
  const addEvent = (date: string) => setEventForm({ date });
  const editEvent = (event: CalendarEvent) => setEventForm({ date: event.startDate, event });
  useEffect(() => {
    if (view === 'day') showMonth(monthOf(selectedDate));
  }, [view, selectedDate, showMonth]);

  useEffect(() => {
    if (journey) void showBadge(journey.days, today);
  }, [journey, today]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const result = await supabase!
          .from('journeys')
          .select('profile,days,revision')
          .eq('user_id', user.id)
          .maybeSingle();
        if (cancelled) return;
        if (result.error) setError('Plan yüklenemedi. Bağlantıyı kontrol edip tekrar dene.');
        else {
          setJourney(result.data as Journey | null);
          if (result.data) {
            const shortcut = takeShortcut();
            if (shortcut === 'takvim') setView('calendar');
            if (shortcut === 'etkinlik') setEventForm({ date: dateKey(new Date()) });
          } else {
            try {
              const keys = [pendingKey(user.id), ...(user.email ? [pendingEmailDraftKey(user.email)] : [])];
              const localPending = keys
                .map((key) => {
                  const entry = JSON.parse(localStorage.getItem(key) ?? 'null');
                  if (entry?.expires > Date.now()) return entry;
                  if (entry) localStorage.removeItem(key);
                  return null;
                })
                .find((entry) => entry?.profile);
              const metadataProfile = user.user_metadata?.pending_profile;
              const pending = localPending ?? (
                metadataProfile && typeof metadataProfile === 'object'
                  ? { profile: metadataProfile }
                  : null
              );
              if (pending?.profile) {
                const start = dateKey(new Date());
                const profile = await withPlanStrategy({
                  ...pending.profile,
                  rampStart: start,
                });
                const days = proposedPlan(profile, start);
                if (days.length) {
                  setDraft({ profile, days });
                  setView('preview');
                } else setView('survey');
              } else {
                setView('survey');
              }
            } catch {
              setView('survey');
            }
          }
        }
      } catch {
        if (!cancelled) setError('Plan yüklenemedi. Tekrar dene.');
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [user.id, user.email, user.email_confirmed_at, reload]);

  async function save({ days, profile }: Draft) {
    if (!supabase || saving || journey === undefined) return false;
    // Takvim etkinlikleri plana yalnızca hesap sırasında katılır; Google verisi asla kaydedilmez.
    const next = { days, profile: { ...profile, busyEvents: undefined } };
    setSaving(true);
    setError('');
    try {
      const table = supabase.from('journeys');
      const write = journey
        ? table
            .update({ ...next, revision: journey.revision + 1 })
            .eq('user_id', user.id)
            .eq('revision', journey.revision)
        : table.insert({ ...next, user_id: user.id });
      const result = await write.select('profile,days,revision').maybeSingle();
      if (result.error?.code === '23505' || (!result.error && !result.data)) {
        setError(
          'Plan başka bir oturumda güncellendi. Son sürüm yükleniyor. İşlemi yeniden yapabilirsin.'
        );
        setJourney(undefined);
        setView('day');
        setReload((value) => value + 1);
        return false;
      }
      if (result.error) throw result.error;
      setJourney(result.data as Journey);
      return true;
    } catch {
      setError('Değişiklik kaydedilemedi. Tekrar dene.');
      return false;
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!journey || saving || !calendar.settled) return;
    const profile = { ...journey.profile, busyEvents: calendar.events };
    const adapted = weeklyAdaptation(profile, journey.days, today);
    const clock = new Date().toLocaleTimeString('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });
    const freed = avoidBusyHours(profile, adapted?.days ?? journey.days, today, toMinutes(clock));
    if (!adapted && !freed) return;
    void (async () => {
      if (!await save({ profile: adapted?.profile ?? journey.profile, days: freed?.days ?? adapted!.days })) return;
      if (adapted) setWeeklyNotice(adapted.review ? weeklyReviewMessage(adapted.review) : '');
      if (freed) toast.info(freed.dropped.length
        ? `Takvimindeki dolu saatler boşaltıldı. Yer kalmayan günlerden çıkarıldı: ${freed.dropped.join(', ')}.`
        : 'Takvimindeki dolu saatlere denk gelen görevler boş saatlere taşındı.');
    })();
    // A saved weekly review makes the next revision a no-op for this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journey?.revision, today, calendar.settled, calendar.events]);

  async function preview(profile: PlanProfile) {
    if (planning) return;
    setPlanning(true);
    const planningStartedAt = Date.now();
    const keepLoaderVisible = async () => {
      const remaining = 500 - (Date.now() - planningStartedAt);
      if (remaining > 0) await new Promise((resolve) => window.setTimeout(resolve, remaining));
    };
    const completedToday = journey?.days.some(
      (day) => day.date === today && day.tasks.some(hasProgress)
    );
    const start = dayDate(today);
    if (completedToday) start.setUTCDate(start.getUTCDate() + 1);
    const key = dateKey(start);
    const revisedProfile = await withPlanStrategy({
      ...profile,
      rampStart: profile.rampStart ?? key,
    });
    // Yeniden oluşturma elle yapılan değişiklikleri bırakır ama günün notunu korur.
    const days = mergePlan(journey?.days ?? [], proposedPlan({ ...revisedProfile, busyEvents: calendar.events }, key), false);
    const unplaced = unplacedTitles(revisedProfile, days);
    if (unplaced.length) toast.warning(`Dolu saatlerin dışında yer bulunamadı, plana eklenmedi: ${unplaced.join(', ')}.`);
    await keepLoaderVisible();
    setError('');
    setDraft({ profile: revisedProfile, days });
    setView('preview');
    setPlanning(false);
  }

  /** Rozet, kayıt başarılı olunca ve bu oturumda bir kez kutlanır. Kayıt başarısızsa null döner. */
  async function saveWithAwards(days: Day[]) {
    if (!journey || !(await save({ profile: journey.profile, days }))) return null;
    const awards = newlyEarnedBadges(journey.days, days, today).filter((badge) => !celebrated.current.has(badge.id));
    awards.forEach((badge) => celebrated.current.add(badge.id));
    return awards;
  }

  async function deleteJourney() {
    if (!journey || !supabase || saving) return;
    if (!window.confirm('Planın ve bugüne kadarki işaretlerin tamamen silinecek. Bu işlem geri alınamaz. Devam edilsin mi?')) return;
    setSaving(true);
    setError('');
    try {
      const result = await supabase.from('journeys').delete().eq('user_id', user.id);
      if (result.error) throw result.error;
      setJourney(null);
      setDraft(undefined);
      setView('survey');
      toast.success('Planın tamamen silindi.');
    } catch {
      setError('Plan silinemedi. Veritabanı yetkisini uyguladıktan sonra tekrar dene.');
    } finally {
      setSaving(false);
    }
  }

  const currentDate = journeyToday;
  const currentDay = journey?.days.find((day) => day.date === selectedDate);
  const actualCurrentDay = journey?.days.find((day) => day.date === currentDate);
  const latestWeeklyReview = journey?.profile.weeklyReviews?.at(-1);
  const examNotice = journey && examPhase(journey.profile, today) === 'exam'
    ? 'Sınav dönemindesin; planın bilerek hafif tutuldu. Rabbim zihin açıklığı ve kolaylık versin.' : '';
  const currentWeeklyNotice = examNotice ||
    weeklyNotice ||
    (latestWeeklyReview &&
    today >= latestWeeklyReview.weekStart &&
    today < addDays(latestWeeklyReview.weekStart, 7)
      ? weeklyReviewMessage(latestWeeklyReview)
      : '');
  const gender = journey?.profile.gender;
  useEffect(() => {
    document.documentElement.dataset.palette = gender === 'kadin' ? 'warm' : 'cool';
    return () => { delete document.documentElement.dataset.palette; };
  }, [gender]);
  const displayName =
    journey?.profile.displayName ??
    (typeof user.user_metadata.display_name === 'string'
      ? user.user_metadata.display_name
      : undefined);
  const initials = displayName
    ? displayName
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'ST';

  return (
    <div
      className="journey min-h-svh bg-transparent relative"
      data-theme={gender === 'kadin' ? 'esmalar' : gender === 'erkek' ? 'musablar' : undefined}
    >
      

      {/* Ana Gövde */}
      {journey && <AppTour userId={user.id} onNavigate={setView} />}
      {journey && <NotificationPermissionPrompt userId={user.id} />}
      <main className={`${view === 'calendar' ? 'max-w-5xl' : 'max-w-4xl'} mx-auto px-5 sm:px-6 py-5 has-dock`}>
        {error && (
          <p
            role="alert"
            className="fixed top-4 inset-x-4 z-[70] mx-auto max-w-md flex items-start gap-2 rounded-2xl bg-card p-4 text-sm text-destructive shadow-2xl"
          >
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </p>
        )}

        {calendar.ownFailed && (view === 'day' || view === 'calendar') && (
          <p role="alert" className={`${glass.notice} items-center`}>
            Etkinliklerin yüklenemedi.
            <button type="button" onClick={calendar.retry} className={`${glass.btnQuiet} px-3 min-h-11`}>Tekrar dene</button>
          </p>
        )}

        <AnimatePresence mode="wait">
          <motion.div key={journey === undefined ? 'loading' : planning ? 'planning' : view} {...gecisProps}>
            {journey === undefined ? (
              error ? (
                <section className="py-24 text-center space-y-4 max-w-md mx-auto">
                  <p className="text-sm text-muted-foreground">Plan okunamadı.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setReload((value) => value + 1);
                    }}
                    className={`${glass.btnPrimary} px-5 py-3 inline-flex items-center gap-1.5`}
                  >
                    <RotateCcw className="size-3.5" />
                    <span>Tekrar dene</span>
                  </button>
                </section>
              ) : (
                <LoadingVideo message="Planın hazırlanıyor…" />
              )
            ) : planning ? (
              <LoadingVideo message="Sana uygun plan hazırlanıyor…" />
            ) : view === 'survey' ? (
              <>
                <Hero
                  title="Kendi ritmini bul."
                  detail="Hayatına uygun bir program için zamanını ve hedeflerini seç."
                />
                <Survey
                  initial={
                    draft?.profile ??
                    journey?.profile ?? {
                      ...defaults,
                      displayName:
                        typeof user.user_metadata.display_name === 'string'
                          ? user.user_metadata.display_name
                          : undefined,
                    }
                  }
                  onPreview={preview}
                  disabled={planning}
                />
              </>
            ) : view === 'preview' && draft ? (
              <>
                <Hero
                  title="Planını gözden geçir."
                  detail="Planı onayladıktan sonra günlük görevlerin görünür."
                />
                <div className="flex flex-wrap items-center gap-2.5 mt-4">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      const history =
                        journey?.days.filter((day) => day.date < draft.days[0].date) ?? [];
                      if (
                        await save({
                          profile: draft.profile,
                          days: [...history, ...draft.days],
                        })
                      ) {
                        try {
                          localStorage.removeItem(pendingKey(user.id));
                          if (user.email) localStorage.removeItem(pendingEmailDraftKey(user.email));
                          void supabase?.auth.updateUser({ data: { pending_profile: null } });
                        } catch {
                          /* Plan is saved on the account. */
                        }
                        setDraft(undefined);
                        setView('day');
                        toast.success('Planın kaydedildi!');
                      }
                    }}
                    className={`${glass.btnPrimary} px-6 py-3 inline-flex items-center gap-1.5`}
                  >
                    <Check className="size-4" />
                    <span>Planı onayla</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('survey')}
                    className={`${glass.btnSecondary} px-5 py-3`}
                  >
                    Yanıtları düzenle
                  </button>
                  <button
                    type="button"
                    disabled={planning}
                    onClick={() => void preview(draft.profile)}
                    className={`${glass.btnSecondary} px-5 py-3 inline-flex items-center gap-1.5`}
                  >
                    <RotateCcw className="size-3.5" />
                    Planı yeniden yap
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('editor')}
                    className={`${glass.btnSecondary} px-5 py-3 inline-flex items-center gap-1.5`}
                  >
                    <SlidersHorizontal className="size-3.5" />
                    Planı düzenle
                  </button>
                </div>
                <Week days={draft.days.slice(0, 7)} />
              </>
            ) : view === 'profile' ? (
              <Profile
                name={displayName}
                email={user.email}
                days={journey?.days ?? []}
                onSignOut={onSignOut}
                privacy={<PrivacySettings user={user} consent={consent} />}
                planActions={journey ? {
                  saving,
                  onEdit: () => setView('editor'),
                  onRebuild: () => void preview(journey.profile),
                  onDelete: () => void deleteJourney(),
                } : undefined}
                cycleMode={
                  gender === 'kadin' && actualCurrentDay
                    ? {
                        active: Boolean(journey?.profile.seriesProtectionActive ?? actualCurrentDay.cyclePaused),
                        saving,
                        onChange: (seriesProtectionActive) => {
                          if (!journey) return;
                          const days = journey.days.map((day) =>
                            day.date >= currentDate ? { ...day, cyclePaused: seriesProtectionActive } : day
                          );
                          void save({
                            profile: { ...journey.profile, seriesProtectionActive },
                            days,
                          });
                        },
                      }
                    : undefined
                }
              >
                <GoogleCalendarSettings link={calendar.link} onConnect={calendar.connect}
                  onDisconnect={calendar.disconnect} onRetry={calendar.retry} />
              </Profile>
            ) : view === 'editor' && (draft || journey) ? (
              <PlanEditor
                days={draft?.days ?? journey!.days}
                start={draft?.days[0]?.date ?? (selectedDate < today ? today : selectedDate)}
                saving={saving}
                onBack={() => setView(draft ? 'preview' : 'day')}
                onPreferences={() => setView('survey')}
                onSave={(edited) => {
                  const days = markEditedDays(draft?.days ?? journey!.days, edited);
                  if (draft) {
                    setDraft({ ...draft, days });
                    setView('preview');
                    toast.success('Önizlemedeki planın düzenlendi.');
                    return;
                  }
                  void (async () => {
                    if (journey && await save({ profile: journey.profile, days })) {
                      toast.success('İki haftalık planın güncellendi.');
                      setView('calendar');
                    }
                  })();
                }}
              />
            ) : view === 'calendar' ? (
              <Calendar
                today={today}
                initialDate={currentDate}
                days={journey?.days}
                events={calendar.events}
                onMonth={showMonth}
                onAddEvent={addEvent}
                onEditEvent={editEvent}
                onOpenDay={(date) => {
                  setSelectedDate(date);
                  setView('day');
                }}
              />
            ) : (
              <MyDay
                key={selectedDate}
                today={today}
                date={selectedDate}
                days={journey?.days ?? []}
                events={calendar.events}
                onAddEvent={addEvent}
                onEditEvent={editEvent}
                onSelectDate={setSelectedDate}
                day={currentDay}
                saving={saving}
                weeklyNotice={currentWeeklyNotice}
                onLighten={() => {
                  if (!journey) return;
                  const days = lightenDay({ ...journey.profile, busyEvents: calendar.events }, journey.days, selectedDate);
                  if (days) void save({ profile: journey.profile, days });
                }}
                onTask={async (id, done, prayer) => {
                  if (!journey) return null;
                  const days = journey.days.map((day) =>
                    day.date !== selectedDate
                      ? day
                      : {
                          ...day,
                          tasks: day.tasks.map((task) =>
                            task.id === id ? markTask(task, done, prayer) : task
                          ),
                        }
                  );
                  return saveWithAwards(days);
                }}
                onReflection={async (reflection) => {
                  if (!journey) return null;
                  const days = journey.days.map((day) =>
                    day.date === selectedDate && !day.reflection ? { ...day, reflection } : day
                  );
                  return saveWithAwards(days);
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {eventForm && (
        <EventDialog
          event={eventForm.event}
          date={eventForm.date}
          onClose={() => setEventForm(undefined)}
          onSave={async (draft) => {
            await calendar.save(draft, eventForm.event?.id);
            toast.success(eventForm.event ? 'Etkinlik güncellendi.' : 'Etkinlik eklendi.');
          }}
          onDelete={async () => {
            await calendar.remove(eventForm.event!.id);
            toast.success('Etkinlik silindi.');
          }}
        />
      )}

      <Dock
        selected={view === 'survey' || view === 'preview' || view === 'editor' ? 'day' : view}
        onSelect={(section) => {
          if (section === 'day') setSelectedDate(journeyToday);
          setView(section);
        }}
      />
    </div>
  );
}

export default function Home() {
  const [user, setUser] = useState<User | null | undefined>(supabase ? undefined : null);
  const [opening, setOpening] = useState(true);
  const [recovering, setRecovering] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setOpening(false), 1600);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (
        event === 'PASSWORD_RECOVERY' ||
        (session && new URLSearchParams(window.location.search).has('recover'))
      ) {
        setRecovering(true);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user === null) void clearBadge();
  }, [user]);

  if (user === undefined || opening) {
    return (
      <main className="min-h-svh bg-transparent flex items-center justify-center px-4">
        <LoadingVideo message="Siyer Takvim açılıyor…" />
      </main>
    );
  }

  if (user && recovering) {
    return (
      <main className="min-h-svh bg-transparent flex items-center justify-center px-4 py-12">
        <form
          className="w-full max-w-sm space-y-6"
          onSubmit={async (event) => {
            event.preventDefault();
            const password = String(new FormData(event.currentTarget).get('password'));
            const result = await supabase!.auth.updateUser({ password });
            if (result.error) setNotice('Şifre güncellenemedi. Tekrar dene.');
            else {
              window.history.replaceState(null, '', '/');
              setRecovering(false);
              setNotice('Şifren güncellendi.');
              toast.success('Şifren güncellendi.');
            }
          }}
        >
          <div className="flex items-center gap-2">
            <KeyRound className="size-4 text-primary" />
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Yeni şifre belirle</h2>
          </div>
          {notice && (
            <p role="status" className="text-sm text-muted-foreground">
              {notice}
            </p>
          )}
          <label className="block space-y-1 text-sm text-muted-foreground">
            <span>Yeni şifre</span>
            <input
              type="password"
              name="password"
              minLength={8}
              autoComplete="new-password"
              required
              className={glass.input}
            />
          </label>
          <button type="submit" className={`${glass.btnPrimary} w-full py-3.5`}>
            Şifreyi kaydet
          </button>
        </form>
      </main>
    );
  }

  if (user) {
    const signOut = async () => {
      const result = await supabase!.auth.signOut();
      if (result.error) {
        setNotice('Çıkış yapılamadı. Tekrar dene.');
        toast.error('Çıkış yapılamadı. Tekrar dene.');
      } else {
        setRecovering(false);
        setNotice('');
      }
    };
    return (
      <ConsentGate key={user.id} user={user} onSignOut={signOut}>
        {(consent) => <JourneyScreen user={user} onSignOut={signOut} consent={consent} />}
      </ConsentGate>
    );
  }

  return <Account />;
}
