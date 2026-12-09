'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { glass } from '@/lib/glass';

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';
const defaultReminderTime = '21:30';

function vapidBytes(value: string) {
  const padded = value + '='.repeat((4 - value.length % 4) % 4);
  const raw = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, character => character.charCodeAt(0));
}

export function NotificationPermissionPrompt({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const subscribe = useCallback(async (askPermission: boolean) => {
    if (!supabase || !vapidPublicKey || !('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
    if (askPermission) {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') throw new Error('Bildirim izni verilmedi. İstersen daha sonra Profil sayfasından açabilirsin.');
    }
    if (Notification.permission !== 'granted') return;
    await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    const registration = await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    const subscription = existing ?? await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: vapidBytes(vapidPublicKey),
    });
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error('Oturum sona ermiş. Tekrar giriş yapmalısın.');
    const response = await fetch('/api/push-subscription', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        subscription: subscription.toJSON(),
        reminderTime: defaultReminderTime,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul',
      }),
    });
    if (!response.ok) throw new Error('Bildirim ayarı kaydedilemedi.');
    setOpen(false);
    toast.success('Gün sonu hatırlatıcısı açıldı.');
  }, []);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      if (!supabase || !vapidPublicKey || !('Notification' in window) || Notification.permission === 'denied') return;
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return;
      const response = await fetch('/api/push-subscription', { headers: { Authorization: `Bearer ${token}` } });
      const result = response.ok ? await response.json() as { active?: boolean } : {};
      if (cancelled || result.active) return;
      if (Notification.permission === 'granted') {
        try { await subscribe(false); } catch { /* Profil sayfasından tekrar denenebilir. */ }
      } else if (sessionStorage.getItem(`siyer-notification-asked-${userId}`) !== 'later') {
        setOpen(true);
      }
    };
    const start = () => void check();
    try {
      if (localStorage.getItem(`siyer-tour-v1-${userId}`) === 'done') start();
      else window.addEventListener('siyer:tour-finished', start, { once: true });
    } catch { start(); }
    return () => { cancelled = true; window.removeEventListener('siyer:tour-finished', start); };
  }, [subscribe, userId]);

  async function allow() {
    setSaving(true);
    try { await subscribe(true); }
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
    <p className="text-xs leading-relaxed text-muted-foreground mt-1.5">Saat 21.30’da bugünkü görevlerini işaretlemen ve günün izini yazman için kısa bir hatırlatma gönderebiliriz.</p>
    <div className="flex gap-2 mt-4">
      <button type="button" onClick={later} className={`${glass.btnSecondary} flex-1 py-2`}>Daha sonra</button>
      <button type="button" disabled={saving} onClick={allow} className={`${glass.btnPrimary} flex-1 py-2`}>{saving ? 'Açılıyor…' : 'İzin ver'}</button>
    </div>
  </aside>;
}
