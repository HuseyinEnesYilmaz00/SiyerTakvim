'use client';

import { useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { toast } from 'sonner';
import { connectPush, hasOptedOut, pushStatus, pushSupported } from '@/lib/push-client';
import { glass } from '@/lib/glass';

export function NotificationPermissionPrompt({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publicKey, setPublicKey] = useState('');

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      if (!pushSupported() || Notification.permission === 'denied' || hasOptedOut(userId)) return;
      const status = await pushStatus();
      if (cancelled || !status.configured || !status.publicKey) return;
      if (Notification.permission === 'granted') {
        // Her açılışta bu cihazın kaydını tazele; süresi dolan adres böylece kendini onarır.
        await connectPush(status.publicKey);
        return;
      }
      let later = false;
      try { later = sessionStorage.getItem(`siyer-notification-asked-${userId}`) === 'later'; } catch { /* Yine sorulur. */ }
      if (!later) { setPublicKey(status.publicKey); setOpen(true); }
    };
    const start = () => void check().catch(error => console.error('Bildirim kaydı tazelenemedi', error));
    try {
      if (localStorage.getItem(`siyer-tour-v1-${userId}`) === 'done') start();
      else window.addEventListener('siyer:tour-finished', start, { once: true });
    } catch { start(); }
    return () => { cancelled = true; window.removeEventListener('siyer:tour-finished', start); };
  }, [userId]);

  async function allow() {
    setSaving(true);
    try {
      if (await Notification.requestPermission() !== 'granted') throw new Error('Bildirim izni verilmedi. İstersen daha sonra Profil sayfasından açabilirsin.');
      const time = await connectPush(publicKey);
      setOpen(false);
      toast.success(`Günlük hatırlatıcı ${time} için açıldı.`);
    }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Bildirim açılamadı.'); setOpen(false); }
    finally { setSaving(false); }
  }

  function later() {
    try { sessionStorage.setItem(`siyer-notification-asked-${userId}`, 'later'); } catch { /* Bu oturumda kapanır. */ }
    setOpen(false);
  }

  if (!open) return null;
  return <aside className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[95] w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-border bg-card/95 backdrop-blur-xl shadow-2xl p-5" role="dialog" aria-label="Bildirim izni">
    <button type="button" onClick={later} aria-label="Şimdilik kapat" className="absolute right-3 top-3 size-8 inline-flex items-center justify-center rounded-full text-muted-foreground"><X className="size-4" /></button>
    <div className="size-11 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center"><Bell className="size-5" /></div>
    <h2 className="text-base font-semibold text-foreground mt-3">Gününü kapatmayı unutma</h2>
    <p className="text-xs leading-relaxed text-muted-foreground mt-1.5">Saat 21.30’da kısa bir hatırlatma gönderebiliriz. Uygulamayı günlerce açmasan da, yıl boyunca gelir.</p>
    <div className="flex gap-2 mt-4">
      <button type="button" onClick={later} className={`${glass.btnSecondary} flex-1 py-2`}>Daha sonra</button>
      <button type="button" disabled={saving} onClick={allow} className={`${glass.btnPrimary} flex-1 py-2`}>{saving ? 'Açılıyor…' : 'İzin ver'}</button>
    </div>
  </aside>;
}
