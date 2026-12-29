'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import { draftProblem, repeatLabels, type CalendarEvent, type EventDraft, type Repeat } from '@/lib/events';
import { glass } from '@/lib/glass';

const label = 'block space-y-1 text-sm text-muted-foreground min-w-0';

/** Bir saat sonrası; gece yarısını geçmez. */
const hourLater = (time: string) => {
  const hour = Number(time.slice(0, 2)) + 1;
  return hour > 23 ? '23:59' : `${String(hour).padStart(2, '0')}${time.slice(2)}`;
};

export function EventDialog({
  event,
  date,
  onSave,
  onDelete,
  onClose,
}: {
  /** Düzenlenen etkinlik; yeni etkinlikte boş. */
  event?: CalendarEvent;
  date: string;
  onSave: (draft: EventDraft) => Promise<void>;
  onDelete: () => Promise<void>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<EventDraft>(event ?? {
    title: '', note: '', startDate: date, endDate: date, startTime: '09:00', endTime: '10:00', repeat: 'none',
  });
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const patch = (value: Partial<EventDraft>) => {
    setProblem('');
    setDraft((previous) => ({ ...previous, ...value }));
  };
  const allDay = draft.startTime === undefined;
  const repeats = draft.repeat !== 'none';

  useEffect(() => { dialog.current?.showModal(); }, []);

  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true);
    setProblem('');
    try {
      await action();
      onClose();
    } catch {
      setProblem(failure);
      setBusy(false);
    }
  }

  function submit(form: FormEvent) {
    form.preventDefault();
    const next = repeats ? { ...draft, endDate: draft.startDate } : { ...draft, repeatUntil: undefined };
    const found = draftProblem(next);
    if (found) setProblem(found);
    else void run(() => onSave(next), 'Etkinlik kaydedilemedi. Bağlantını kontrol edip tekrar dene.');
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="event-title"
      onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-card p-6 text-foreground shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <div className="flex items-center justify-between">
          <h2 id="event-title" className={glass.title}>{event ? 'Etkinliği düzenle' : 'Yeni etkinlik'}</h2>
          <button type="button" aria-label="Kapat" onClick={onClose} className={`${glass.btnQuiet} size-11 -mr-2 flex items-center justify-center`}>
            <X className="size-5" />
          </button>
        </div>

        <label className={label}>
          <span>Etkinliğin adı</span>
          <input autoFocus maxLength={120} value={draft.title} onChange={(input) => patch({ title: input.target.value })}
            placeholder="Örn: Diş randevusu" className={glass.input} />
        </label>

        <label className="flex items-center gap-3 min-h-11 text-base cursor-pointer">
          <input type="checkbox" checked={allDay} className="size-5 accent-primary cursor-pointer"
            onChange={(input) => patch(input.target.checked
              ? { startTime: undefined, endTime: undefined }
              : { startTime: '09:00', endTime: '10:00' })} />
          <span>Tüm gün</span>
        </label>

        <div className="grid grid-cols-2 gap-x-6 gap-y-5">
          <label className={`${label} ${repeats ? 'col-span-2' : ''}`}>
            <span>{repeats ? 'İlk gün' : 'Başlangıç'}</span>
            <input type="date" required value={draft.startDate} className={glass.input}
              onChange={(input) => {
                const startDate = input.target.value;
                patch({ startDate, ...(draft.endDate < startDate || draft.endDate === draft.startDate ? { endDate: startDate } : {}) });
              }} />
          </label>
          {!repeats && <label className={label}>
            <span>Bitiş</span>
            <input type="date" required min={draft.startDate} value={draft.endDate} className={glass.input}
              onChange={(input) => patch({ endDate: input.target.value })} />
          </label>}
          {!allDay && <>
            <label className={label}>
              <span>Başlangıç saati</span>
              <input type="time" required value={draft.startTime} className={glass.input}
                onChange={(input) => {
                  const startTime = input.target.value;
                  patch({ startTime, ...(startTime && startTime >= (draft.endTime ?? '') ? { endTime: hourLater(startTime) } : {}) });
                }} />
            </label>
            <label className={label}>
              <span>Bitiş saati</span>
              <input type="time" required value={draft.endTime} className={glass.input}
                onChange={(input) => patch({ endTime: input.target.value })} />
            </label>
          </>}
          <label className={`${label} ${repeats ? '' : 'col-span-2'}`}>
            <span>Tekrar</span>
            <select value={draft.repeat} onChange={(input) => patch({ repeat: input.target.value as Repeat })} className={glass.input}>
              {Object.entries(repeatLabels).map(([value, title]) => <option key={value} value={value}>{title}</option>)}
            </select>
          </label>
          {repeats && <label className={label}>
            <span>Son gün (isteğe bağlı)</span>
            <input type="date" min={draft.startDate} value={draft.repeatUntil ?? ''} className={glass.input}
              onChange={(input) => patch({ repeatUntil: input.target.value || undefined })} />
          </label>}
        </div>

        <label className={label}>
          <span>Not (isteğe bağlı)</span>
          <textarea rows={2} maxLength={1000} value={draft.note} onChange={(input) => patch({ note: input.target.value })}
            className={`${glass.input} resize-none`} />
        </label>

        {problem && <p role="alert" className={glass.notice}>{problem}</p>}

        <div className="flex items-center gap-2">
          <button type="submit" disabled={busy} className={`${glass.btnPrimary} flex-1 py-3`}>
            {busy ? 'Bekle…' : 'Kaydet'}
          </button>
          {event && (
            <button type="button" disabled={busy}
              onClick={() => confirming
                ? void run(onDelete, 'Etkinlik silinemedi. Tekrar dene.')
                : setConfirming(true)}
              className="inline-flex items-center gap-1.5 rounded-full px-4 min-h-11 text-sm font-medium text-destructive hover:bg-destructive/10 cursor-pointer disabled:opacity-50">
              <Trash2 className="size-4" />
              {!confirming ? 'Sil' : event.repeat === 'none' ? 'Silinsin mi?' : 'Tüm tekrarlar silinsin mi?'}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
