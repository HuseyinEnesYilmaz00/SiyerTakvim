'use client';

import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, ArrowRight, Plus, Trash2 } from 'lucide-react';
import type { Profile } from '@/lib/planner';
import { gecisProps, glass } from '@/lib/glass';
import { Sky } from './sky';
import { TimeBlocks } from './time-blocks';
import { ConsentFields, type ConsentAnswers } from './consent';

type DetailFields = Pick<
  Profile,
  | 'displayName'
  | 'gender'
  | 'education'
  | 'finalsStart'
  | 'finalsEnd'
  | 'termEnd'
  | 'examDates'
  | 'workPattern'
  | 'sleepTime'
  | 'wakeTime'
>;
type Details = DetailFields & {
  role?: Profile['role'];
  classes?: Profile['classes'];
  workHours?: Profile['workHours'];
};
type Step =
  | 'name'
  | 'account'
  | 'privacy'
  | 'gender'
  | 'life'
  | 'academic'
  | 'exams'
  | 'classes'
  | 'work'
  | 'sleep'
  | 'program';

const titles: Record<Step, string> = {
  name: 'Sana nasıl hitap edelim?',
  account: 'Hesap bilgilerin',
  privacy: 'Verilerin ve iznin',
  gender: 'Seni doğru yönlendirelim',
  life: 'Hayat düzenin nasıl?',
  academic: 'Akademik takvimin',
  exams: 'Okul ve sınav dönemin',
  classes: 'Haftalık okul programın',
  work: 'Çalışma programın',
  sleep: 'Uyku düzenin',
  program: 'Hedeflerin',
};

export type Registration = { email: string; password: string; ai: boolean };
export const pendingKey = (id: string) => 'siyer-registration-' + id;

function lifeChoice(details: Details) {
  if (details.role === 'ogrenci' && details.education === 'universite') return 'universite';
  if (details.role === 'ogrenci' && details.education === 'lise') return 'lise';
  return details.role ?? '';
}

export function Onboarding({
  onExit,
  children,
}: {
  onExit: () => void;
  children: (details: Profile, credentials: Registration, back: () => void) => React.ReactNode;
}) {
  const [step, setStep] = useState<Step>('name');
  const [details, setDetails] = useState<Details>({});
  const [credentials, setCredentials] = useState<Omit<Registration, 'ai'>>({ email: '', password: '' });
  const [answers, setAnswers] = useState<ConsentAnswers>({ notice: false, special: false, ai: false });
  const [classes, setClasses] = useState<NonNullable<Profile['classes']>>([]);
  const [workHours, setWorkHours] = useState<NonNullable<Profile['workHours']>>([]);
  const [examDates, setExamDates] = useState<string[]>([]);
  const [error, setError] = useState('');

  const student = details.role === 'ogrenci' || details.role === 'ikisi';
  const worker = details.role === 'calisan' || details.role === 'ikisi';
  const university = student && details.education === 'universite';
  const highSchool = student && details.education === 'lise';

  const steps: Step[] = ['name', 'account', 'privacy', 'gender', 'life'];
  if (university) steps.push('academic');
  if (highSchool) steps.push('exams');
  if (student) steps.push('classes');
  if (worker) steps.push('work');
  steps.push('sleep', 'program');
  const index = Math.max(0, steps.indexOf(step));
  const progressPct = Math.round(((index + 1) / steps.length) * 100);

  function back() {
    setError('');
    if (step === 'name') onExit();
    else setStep(steps[index - 1]);
  }

  function chooseLife(value: string) {
    if (value === 'universite')
      setDetails((previous) => ({ ...previous, role: 'ogrenci', education: 'universite' }));
    else if (value === 'lise')
      setDetails((previous) => ({ ...previous, role: 'ogrenci', education: 'lise' }));
    else if (value === 'ikisi')
      setDetails((previous) => ({
        ...previous,
        role: 'ikisi',
        education: previous.education ?? 'universite',
      }));
    else
      setDetails((previous) => ({
        ...previous,
        role: value as Profile['role'],
        education: undefined,
      }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const read = (key: string) => String(fields.get(key) ?? '').trim();
    setError('');

    switch (step) {
      case 'name': {
        const displayName = read('displayName');
        if (!displayName) return setError('Sana nasıl hitap etmemizi istediğini yaz.');
        setDetails((previous) => ({ ...previous, displayName }));
        break;
      }
      case 'account': {
        const email = read('email').toLowerCase();
        const password = String(fields.get('password') ?? '');
        if (password.length < 8) return setError('Şifre en az 8 karakter olmalı.');
        setCredentials({ email, password });
        break;
      }
      case 'privacy':
        if (!answers.notice || !answers.special) return setError('Hesap açmak için ilk iki kutuyu işaretlemen gerekiyor.');
        break;
      case 'gender':
        if (!details.gender) return setError('Devam etmek için seçim yap.');
        break;
      case 'life':
        if (!details.role) return setError('Hayat düzenini seç.');
        if (student && !details.education) return setError('Öğrenim düzeyini seç.');
        break;
      case 'academic': {
        const finalsStart = read('finalsStart');
        const finalsEnd = read('finalsEnd');
        const termEnd = read('termEnd');
        if (Boolean(finalsStart) !== Boolean(finalsEnd) || (finalsStart && finalsEnd < finalsStart)) {
          return setError('Final başlangıcı ve bitişini birlikte ve tarih sırasıyla gir.');
        }
        setDetails((previous) => ({ ...previous, finalsStart, finalsEnd, termEnd }));
        break;
      }
      case 'exams':
        setDetails((previous) => ({ ...previous, termEnd: read('termEnd') }));
        break;
      case 'classes':
        if (classes.some((block) => block.start >= block.end))
          return setError('Bitiş saati başlangıçtan sonra olmalı.');
        break;
      case 'work':
        if (!details.workPattern) return setError('Çalışma düzenini seç.');
        if (details.workPattern !== 'degisken' && !workHours.length)
          return setError('En az bir çalışma aralığı ekle.');
        if (workHours.some((block) => block.start >= block.end))
          return setError('İş bitiş saati başlangıçtan sonra olmalı.');
        break;
      case 'sleep': {
        const sleepTime = read('sleepTime');
        const wakeTime = read('wakeTime');
        if (!sleepTime || !wakeTime) return setError('Uyku ve uyanma saatini birlikte gir.');
        setDetails((previous) => ({ ...previous, sleepTime, wakeTime }));
        break;
      }
    }
    setStep(steps[index + 1]);
  }

  const finalDetails: Profile = {
    role: details.role ?? 'diger',
    minutes: 10,
    busyMinutes: 5,
    busyDays: [],
    exam: false,
    goals: [],
    period: 'esnek',
    ...details,
    education: student ? details.education : undefined,
    finalsStart: university ? details.finalsStart : undefined,
    finalsEnd: university ? details.finalsEnd : undefined,
    examDates: highSchool ? [...new Set(examDates.filter(Boolean))] : undefined,
    termEnd: student ? details.termEnd : undefined,
    classes: student ? classes : undefined,
    workHours: worker ? workHours : undefined,
    workPattern: worker ? details.workPattern : undefined,
  };

  return (
    <section className="max-w-xl mx-auto space-y-10">
      <Sky className="!max-w-[39rem] space-y-4">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            Siyer Takvim · Hesap oluştur
          </span>
          <span>
            Adım {index + 1} / {steps.length}
          </span>
        </div>
        <div className="h-1 w-full rounded-full bg-white/25 overflow-hidden">
          <motion.div
            className="h-full bg-primary rounded-full"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
          />
        </div>
        <h1 className="text-4xl sm:text-5xl font-semibold leading-[1.1] tracking-tight text-foreground pt-5">
          {titles[step]}
        </h1>
      </Sky>

      {step === 'program' ? (
        children(finalDetails, { ...credentials, ai: answers.ai }, back)
      ) : (
        <AnimatePresence mode="wait">
          <motion.form
            key={step}
            {...gecisProps}
            onSubmit={submit}
            className={"space-y-6"}
          >
            {step === 'name' && (
              <label className="block space-y-1 text-sm text-muted-foreground">
                <span>Hitap adı</span>
                <input
                  name="displayName"
                  autoComplete="nickname"
                  maxLength={40}
                  required
                  defaultValue={details.displayName}
                  className={glass.input}
                  placeholder="Örn: Ahmet"
                />
              </label>
            )}

            {step === 'account' && (
              <div className="space-y-6">
                <label className="block space-y-1 text-sm text-muted-foreground">
                  <span>E-posta</span>
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    defaultValue={credentials.email}
                    required
                    className={glass.input}
                  />
                </label>
                <label className="block space-y-1 text-sm text-muted-foreground">
                  <span>Şifre</span>
                  <input
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    defaultValue={credentials.password}
                    required
                    className={glass.input}
                  />
                </label>
              </div>
            )}

            {step === 'privacy' && <ConsentFields value={answers} onChange={setAnswers} />}

            {step === 'gender' && (
              <label className="block space-y-1 text-sm text-muted-foreground">
                <span>Cinsiyet</span>
                <select
                  required
                  value={details.gender ?? ''}
                  onChange={(event) =>
                    setDetails((previous) => ({
                      ...previous,
                      gender: event.target.value as Profile['gender'],
                    }))
                  }
                  className={glass.input}
                >
                  <option value="" disabled>
                    Seç
                  </option>
                  <option value="kadin">Kadın</option>
                  <option value="erkek">Erkek</option>
                </select>
              </label>
            )}

            {step === 'life' && (
              <div className="space-y-6">
                <label className="block space-y-1 text-sm text-muted-foreground">
                  <span>Hangisi seni daha iyi anlatıyor?</span>
                  <select
                    required
                    value={lifeChoice(details)}
                    onChange={(event) => chooseLife(event.target.value)}
                    className={glass.input}
                  >
                    <option value="" disabled>
                      Seç
                    </option>
                    <option value="universite">Üniversite öğrencisiyim</option>
                    <option value="lise">Lise öğrencisiyim</option>
                    <option value="calisan">Çalışıyorum</option>
                    <option value="ikisi">Hem okuyorum hem çalışıyorum</option>
                    <option value="diger">Diğer</option>
                  </select>
                </label>

                {details.role === 'ikisi' && (
                  <label className="block space-y-1 text-sm text-muted-foreground">
                    <span>Öğrenim düzeyin</span>
                    <select
                      value={details.education ?? 'universite'}
                      onChange={(event) =>
                        setDetails((previous) => ({
                          ...previous,
                          education: event.target.value as Profile['education'],
                        }))
                      }
                      className={glass.input}
                    >
                      <option value="universite">Üniversite</option>
                      <option value="lise">Lise</option>
                      <option value="diger">Diğer</option>
                    </select>
                  </label>
                )}
              </div>
            )}

            {step === 'academic' && (
              <div className="space-y-6">
                <p className="text-sm text-muted-foreground">
                  Final takvimin belli değilse final alanlarını boş bırakabilirsin. Tek tek sınav tarihi istemeyeceğiz.
                </p>
                <label className="block space-y-1 text-sm text-muted-foreground">
                  <span>Dönem bitişi</span>
                  <input
                    type="date"
                    name="termEnd"
                    defaultValue={details.termEnd}
                    className={glass.input}
                  />
                </label>
                <label className="block space-y-1 text-sm text-muted-foreground">
                  <span>Finallerin başlangıcı</span>
                  <input
                    type="date"
                    name="finalsStart"
                    defaultValue={details.finalsStart}
                    className={glass.input}
                  />
                </label>
                <label className="block space-y-1 text-sm text-muted-foreground">
                  <span>Finallerin bitişi</span>
                  <input
                    type="date"
                    name="finalsEnd"
                    defaultValue={details.finalsEnd}
                    className={glass.input}
                  />
                </label>
              </div>
            )}

            {step === 'exams' && (
              <div className="space-y-6">
                <label className="block space-y-1 text-sm text-muted-foreground">
                  <span>Dönem bitişi</span>
                  <input
                    type="date"
                    name="termEnd"
                    defaultValue={details.termEnd}
                    className={glass.input}
                  />
                </label>
                <p className="text-sm text-muted-foreground">
                  Bildiğin sınav günlerini ekleyebilirsin.
                </p>
                {examDates.map((date, i) => (
                  <div key={i} className="flex items-end gap-2">
                    <label className="flex-1 block space-y-1 text-sm text-muted-foreground">
                      <span>Sınav {i + 1}</span>
                      <input
                        type="date"
                        required
                        value={date}
                        onChange={(event) =>
                          setExamDates((previous) =>
                            previous.map((entry, j) => (j === i ? event.target.value : entry))
                          )
                        }
                        className={glass.input}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setExamDates((previous) => previous.filter((_, j) => j !== i))
                      }
                      className={`${glass.btnSecondary} px-3 py-2 inline-flex items-center gap-1`}
                    >
                      <Trash2 className="size-3.5" />
                      <span>Kaldır</span>
                    </button>
                  </div>
                ))}
                {examDates.length < 30 && (
                  <button
                    type="button"
                    onClick={() => setExamDates((previous) => [...previous, ''])}
                    className={`${glass.btnSecondary} px-5 py-2.5 inline-flex items-center gap-1.5`}
                  >
                    <Plus className="size-3.5" />
                    <span>Sınav tarihi ekle</span>
                  </button>
                )}
              </div>
            )}

            {step === 'classes' && (
              <TimeBlocks
                blocks={classes}
                onChange={setClasses}
                label={highSchool ? 'Haftalık okul saatlerin' : 'Haftalık ders programın'}
                addLabel={highSchool ? 'Okul saati ekle' : 'Ders saati ekle'}
              />
            )}

            {step === 'work' && (
              <div className="space-y-6">
                <label className="block space-y-1 text-sm text-muted-foreground">
                  <span>Çalışma düzenin</span>
                  <select
                    required
                    value={details.workPattern ?? ''}
                    onChange={(event) =>
                      setDetails((previous) => ({
                        ...previous,
                        workPattern: event.target.value as Profile['workPattern'],
                      }))
                    }
                    className={glass.input}
                  >
                    <option value="" disabled>
                      Seç
                    </option>
                    <option value="duzenli">Düzenli</option>
                    <option value="vardiyali">Vardiyalı</option>
                    <option value="degisken">Her hafta değişiyor</option>
                  </select>
                </label>
                {details.workPattern !== 'degisken' && (
                  <TimeBlocks
                    blocks={workHours}
                    onChange={setWorkHours}
                    label="Haftalık çalışma saatlerin"
                    addLabel="Çalışma saati ekle"
                  />
                )}
              </div>
            )}

            {step === 'sleep' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6">
                <label className="block space-y-1 text-sm text-muted-foreground">
                  <span>Genellikle kaçta yatarsın?</span>
                  <input
                    required
                    type="time"
                    name="sleepTime"
                    defaultValue={details.sleepTime ?? '23:30'}
                    className={glass.input}
                  />
                </label>
                <label className="block space-y-1 text-sm text-muted-foreground">
                  <span>Genellikle kaçta uyanırsın?</span>
                  <input
                    required
                    type="time"
                    name="wakeTime"
                    defaultValue={details.wakeTime ?? '07:30'}
                    className={glass.input}
                  />
                </label>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="flex items-start gap-2 text-sm text-destructive"
              >
                <AlertCircle className="size-4 shrink-0" />
                <span>{error}</span>
              </p>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={back}
                className={`${glass.btnSecondary} px-5 py-3 inline-flex items-center gap-1.5`}
              >
                <ArrowLeft className="size-3.5" />
                <span>{step === 'name' ? 'Girişe dön' : 'Geri'}</span>
              </button>
              <button
                type="submit"
                className={`${glass.btnPrimary} px-7 py-3 inline-flex items-center gap-1.5`}
              >
                <span>Devam et</span>
                <ArrowRight className="size-3.5" />
              </button>
            </div>
          </motion.form>
        </AnimatePresence>
      )}
    </section>
  );
}
