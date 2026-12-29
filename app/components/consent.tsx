'use client';

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { consentState, readConsents, signupConsent, writeConsents } from '@/lib/consent';
import { glass } from '@/lib/glass';
import { supabase } from '@/lib/supabase';
import { DeleteAccountDialog } from './privacy-settings';
import { LoadingVideo } from './loading-video';
import { Sky } from './sky';

export type ConsentAnswers = { notice: boolean; special: boolean; ai: boolean };
/** ai: undefined ise tercih okunamadı. */
export type ConsentAccess = { ai?: boolean; setAi: (granted: boolean) => Promise<void> };

const link = 'text-primary underline underline-offset-4';

function Choice({ checked, onChange, children, detail }: {
  checked: boolean; onChange: (checked: boolean) => void; children: ReactNode; detail?: ReactNode;
}) {
  return (
    <div>
      <label className="flex items-start gap-3.5 cursor-pointer">
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)}
          className="mt-0.5 size-6 shrink-0 accent-primary cursor-pointer" />
        <span className="text-base leading-relaxed text-foreground">{children}</span>
      </label>
      {detail && <p className="mt-2 pl-[2.375rem] text-sm leading-relaxed text-muted-foreground">{detail}</p>}
    </div>
  );
}

/** Aydınlatma teyidi ile iki açık rıza ayrı başlıklarda ve ayrı kutularda sorulur; hiçbiri önceden işaretli gelmez. */
export function ConsentFields({ value, onChange }: { value: ConsentAnswers; onChange: (value: ConsentAnswers) => void }) {
  const set = (patch: Partial<ConsentAnswers>) => onChange({ ...value, ...patch });
  return (
    <div className="space-y-9">
      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Aydınlatma</h2>
        <p className="text-base leading-relaxed text-muted-foreground">
          Hesap bilgilerini, planını, notlarını ve etkinliklerini yalnızca uygulamayı çalıştırmak için saklarız. Satmayız, reklamda kullanmayız.
        </p>
        <Choice checked={value.notice} onChange={(notice) => set({ notice })}>
          <a href="/gizlilik" target="_blank" className={link}>Aydınlatma metnini</a> okudum ve anladım.
        </Choice>
      </section>
      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Açık rıza: ibadet ve özel hâl bilgilerin</h2>
        <Choice checked={value.special} onChange={(special) => set({ special })}
          detail="Uygulama bu bilgiler olmadan plan hazırlayamaz. Rızanı istediğin an, hesabını Profil sayfasından silerek geri alabilirsin.">
          Seçtiğim ibadetlerin, işaretlediğim görevlerin, notlarımın ve Seri Koruma Modu’nu açarsam bunun gösterdiği
          özel hâl bilgimin, planımı hazırlamak ve göstermek için işlenmesine açık rıza veriyorum.
        </Choice>
      </section>
      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Açık rıza: yapay zekâ önerisi <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></h2>
        <Choice checked={value.ai} onChange={(ai) => set({ ai })}
          detail="İşaretlemezsen planını uygulamanın kendi planlayıcısı hazırlar. Adın, e-postan, cinsiyetin ve notların gönderilmez. Tercihini Profil’den değiştirebilirsin.">
          18 yaşında veya daha büyüğüm. Seçtiğim ibadet ve hedeflerin, yazdığım alışkanlık adlarının, öğrenim ve çalışma durumumun, ders, iş,
          sınav, uyku ve diğer dolu saatlerimin plan önerisi için yurt dışındaki Google Gemini hizmetine gönderilmesine açık rıza veriyorum.
        </Choice>
      </section>
    </div>
  );
}

/** Geçerli rızası olmayan hesaplara, uygulama verilerini kullanmadan önce sorar. Mevcut kullanıcılar da buradan geçer. */
export function ConsentGate({ user, onSignOut, children }: {
  user: User; onSignOut: () => void; children: (consent: ConsentAccess) => ReactNode;
}) {
  const [state, setState] = useState<{ required: boolean; ai?: boolean }>();
  const [answers, setAnswers] = useState<ConsentAnswers>({ notice: false, special: false, ai: false });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      let next: { required: boolean; ai?: boolean };
      try {
        const rows = await readConsents(supabase!);
        const given = rows.length ? null : signupConsent(user.user_metadata);
        if (given) await writeConsents(supabase!, { notice: true, special: true, ai: given.ai });
        next = given ? { required: true, ai: given.ai } : consentState(rows);
      } catch (failure) {
        // Rıza okunamadı diye kimse planından olmasın; bir sonraki açılışta yeniden bakılır. Gemini'yi sunucu ayrıca denetler.
        console.error('Rıza kaydı okunamadı', failure);
        next = { required: true };
      }
      if (!cancelled) setState(next);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  const setAi = useCallback(async (ai: boolean) => {
    await writeConsents(supabase!, { ai });
    setState({ required: true, ai });
  }, []);

  if (!state) {
    return <main className="min-h-svh flex items-center justify-center px-4"><LoadingVideo message="Planın hazırlanıyor…" /></main>;
  }
  if (state.required) return children({ ai: state.ai, setAi });

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!answers.notice || !answers.special) return setError('Devam etmek için ilk iki kutuyu işaretlemen gerekiyor.');
    setSaving(true);
    setError('');
    try {
      await writeConsents(supabase!, answers);
      setState({ required: true, ai: answers.ai });
    } catch {
      setError('Tercihin kaydedilemedi. Bağlantını kontrol edip tekrar dene.');
      setSaving(false);
    }
  }

  return (
    <main className="px-5 pb-16">
      <Sky className="!max-w-[39rem]">
        <h1 className="text-4xl sm:text-5xl font-semibold leading-[1.1] tracking-tight text-foreground">Devam etmeden önce iznin gerekiyor</h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">Planın ve kayıtların yerinde duruyor. Verilerini nasıl kullandığımızı artık açıkça soruyoruz.</p>
      </Sky>
      <form onSubmit={submit} className="max-w-xl mx-auto pt-4 space-y-9">
        <ConsentFields value={answers} onChange={setAnswers} />
        {error && <p role="alert" className={glass.notice}>{error}</p>}
        <div className="space-y-3">
          <button type="submit" disabled={saving} className={`${glass.btnPrimary} w-full py-3.5`}>{saving ? 'Kaydediliyor…' : 'Kaydet ve devam et'}</button>
          <div className="flex justify-between">
            <button type="button" onClick={onSignOut} className={`${glass.btnQuiet} px-4 min-h-11`}>Çıkış yap</button>
            <button type="button" onClick={() => setDeleting(true)} className="rounded-full px-4 min-h-11 text-sm font-medium text-destructive hover:bg-destructive/10 cursor-pointer">İzin vermiyorum, hesabımı sil</button>
          </div>
        </div>
      </form>
      {deleting && <DeleteAccountDialog user={user} onClose={() => setDeleting(false)} />}
    </main>
  );
}
