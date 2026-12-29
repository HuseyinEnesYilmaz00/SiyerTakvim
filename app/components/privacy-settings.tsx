'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { ChevronRight, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { deleteAccount } from '@/lib/account-client';
import { glass } from '@/lib/glass';
import type { ConsentAccess } from './consent';

export function PrivacySettings({ user, consent }: { user: User; consent: ConsentAccess }) {
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function changeAi(granted: boolean) {
    setSaving(true);
    try {
      await consent.setAi(granted);
      toast.success(granted ? 'Yapay zekâ önerisi açıldı.' : 'Yapay zekâ önerisi kapatıldı. Bilgilerin artık Gemini’ye gönderilmez.');
    } catch { toast.error('Tercihin kaydedilemedi. Tekrar dene.'); }
    finally { setSaving(false); }
  }

  return (
    <div className={glass.card}>
      <h2 className={`${glass.title} mb-4`}>Gizlilik ve hesap</h2>
      <label className="flex items-start gap-3 pb-4 cursor-pointer">
        <input type="checkbox" checked={Boolean(consent.ai)} disabled={saving || consent.ai === undefined}
          onChange={(event) => void changeAi(event.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-primary cursor-pointer" />
        <span>
          <span className="text-base text-foreground block">Yapay zekâ önerisi</span>
          <span className="text-sm text-muted-foreground block mt-1 leading-relaxed">
            18 yaşında veya daha büyüğüm. Seçtiğim ibadet ve hedeflerin, yazdığım alışkanlık adlarının, öğrenim ve çalışma durumumun, ders, iş, sınav, uyku
            ve diğer dolu saatlerimin yurt dışındaki Google Gemini’ye gönderilmesine açık rıza veriyorum. Kapalıyken planını uygulama kendisi hazırlar.
          </span>
        </span>
      </label>
      <div className="divide-y divide-border">
        <a href="/gizlilik" className="flex w-full items-center gap-3.5 min-h-14 text-base text-foreground">
          <ShieldCheck className="size-5 text-muted-foreground" /> Gizlilik ve aydınlatma metni
          <ChevronRight className="size-4 ml-auto text-muted-foreground" />
        </a>
        <button type="button" onClick={() => setDeleting(true)} className="flex w-full items-center gap-3.5 min-h-14 text-base text-left cursor-pointer text-destructive">
          <Trash2 className="size-5" /> Hesabımı ve bütün verilerimi sil
        </button>
      </div>
      {deleting && <DeleteAccountDialog user={user} onClose={() => setDeleting(false)} />}
    </div>
  );
}

export function DeleteAccountDialog({ user, onClose }: { user: User; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { dialog.current?.showModal(); }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!password) return setProblem('Silmek için şifreni yaz.');
    setBusy(true);
    setProblem('');
    try {
      const { googleRevoked } = await deleteAccount(user, password);
      toast.success('Hesabın ve verilerin silindi.');
      if (!googleRevoked) toast.warning('Google izni geri verilemedi. myaccount.google.com/connections adresinden Siyer Takvim’i kaldırabilirsin.', { duration: 20_000 });
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Hesap silinemedi. Tekrar dene.');
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="delete-title" onClose={onClose} onCancel={(event) => { if (busy) event.preventDefault(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-card p-6 text-foreground shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <h2 id="delete-title" className={glass.title}>Hesabın kalıcı olarak silinsin mi?</h2>
        <div className="space-y-3 text-base leading-relaxed text-muted-foreground">
          <p>Planın, işaretlediğin görevler, notların, rozetlerin, etkinliklerin, bildirim kayıtların ve Google Takvim bağlantın silinir. <strong className="font-semibold text-foreground">Bu işlem geri alınamaz.</strong></p>
          <p>Google Takvim’indeki etkinliklere dokunulmaz.</p>
        </div>
        <input type="email" name="username" autoComplete="username" value={user.email ?? ''} readOnly hidden />
        <label className="block space-y-1 text-sm text-muted-foreground">
          <span>Onaylamak için şifreni yaz</span>
          <input type="password" name="password" autoComplete="current-password" value={password} disabled={busy}
            onChange={(event) => { setPassword(event.target.value); setProblem(''); }} className={glass.input} />
        </label>
        {problem && <p role="alert" className={glass.notice}>{problem}</p>}
        <div className="space-y-2">
          <button type="submit" disabled={busy || !password}
            className="w-full rounded-full bg-destructive py-3.5 text-sm font-medium text-background transition hover:opacity-90 disabled:opacity-50 cursor-pointer disabled:cursor-default">
            {busy ? 'Siliniyor…' : 'Hesabımı kalıcı olarak sil'}
          </button>
          <button type="button" autoFocus disabled={busy} onClick={onClose} className={`${glass.btnSecondary} w-full py-3.5`}>Vazgeç</button>
        </div>
      </form>
    </dialog>
  );
}
