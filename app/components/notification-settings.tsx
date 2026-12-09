'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff, Clock, Send } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { glass } from '@/lib/glass';

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';

function vapidBytes(value: string) {
  const padded = value + '='.repeat((4 - value.length % 4) % 4);
  const raw = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, character => character.charCodeAt(0));
}

async function accessToken() {
  const { data } = await supabase!.auth.getSession();
  return data.session?.access_token;
}

export function NotificationSettings() {
  const [enabled, setEnabled] = useState(false);
  const [time, setTime] = useState('21:30');
  const [saving, setSaving] = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    const available = Boolean(
      supabase && vapidPublicKey && 'serviceWorker' in navigator &&
      'PushManager' in window && 'Notification' in window
    );
    setSupported(available);
    if (!available) return;
    void (async () => {
      const token = await accessToken();
      if (!token) return;
      const response = await fetch('/api/push-subscription', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) return;
      const result = await response.json() as { active?: boolean; reminderTime?: string };
      setEnabled(Boolean(result.active));
      if (result.reminderTime) setTime(result.reminderTime.slice(0, 5));
    })();
  }, []);

  async function enable() {
    if (!supported || !supabase) return;
    setSaving(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') throw new Error('Bildirim izni verilmedi. Tarayıcı ayarlarından izin verebilirsin.');
      await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const subscription = existing ?? await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapidBytes(vapidPublicKey),
      });
      const token = await accessToken();
      if (!token) throw new Error('Oturum sona ermiş. Tekrar giriş yapmalısın.');
      const response = await fetch('/api/push-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          subscription: subscription.toJSON(),
          reminderTime: time,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul',
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Bildirim ayarı kaydedilemedi.');
      setEnabled(true);
      toast.success(`Günlük hatırlatıcı ${time} için açıldı.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Bildirim açılamadı.');
    } finally {
      setSaving(false);
    }
  }

  async function testNotification() {
    try {
      const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (permission !== 'granted') throw new Error('Bildirim izni verilmedi.');
      await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification('Siyer Takvim', {
        body: 'Bildirimler çalışıyor. Gününü işaretlemeyi ve notunu yazmayı unutma.',
        icon: '/siyer-takvim-icon-192.png',
        badge: '/siyer-takvim-icon-192.png',
        tag: 'siyer-test',
      });
      toast.success('Test bildirimi gönderildi.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Test bildirimi gönderilemedi.');
    }
  }

  async function disable() {
    if (!supabase) return;
    setSaving(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration('/');
      const subscription = await registration?.pushManager.getSubscription();
      const token = await accessToken();
      if (!token) throw new Error('Oturum sona ermiş.');
      const response = await fetch('/api/push-subscription', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ endpoint: subscription?.endpoint }),
      });
      if (!response.ok) throw new Error('Bildirim kapatılamadı.');
      await subscription?.unsubscribe();
      setEnabled(false);
      toast.success('Günlük hatırlatıcı kapatıldı.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Bildirim kapatılamadı.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={glass.card}>
      <div className={glass.cardHead}>
        <div className="flex items-center gap-2">
          <Bell className="size-4 text-muted-foreground" />
          <h2 className="font-medium text-sm text-foreground">Günlük Hatırlatıcı</h2>
        </div>
        <span className={`text-xs font-medium ${enabled ? 'text-primary' : 'text-muted-foreground'}`}>
          {enabled ? 'Açık' : 'Kapalı'}
        </span>
      </div>
      <div className="px-5 py-5 space-y-4">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Bugünün planını unutmaman için seçtiğin saatte kısa bir bildirim gönderir.
        </p>
        {supported ? <>
          <label className="flex items-center gap-3">
            <Clock className="size-4 text-primary" />
            <span className="text-sm text-foreground">Hatırlatma saati</span>
            <input type="time" value={time} disabled={saving}
              onChange={event => setTime(event.target.value)}
              className={`${glass.input} ml-auto !w-auto min-w-28`} />
          </label>
          <button type="button" disabled={saving} onClick={enabled ? disable : enable}
            className={`${enabled ? glass.btnSecondary : glass.btnPrimary} w-full py-2.5 inline-flex items-center justify-center gap-2`}>
            {enabled ? <BellOff className="size-4" /> : <Bell className="size-4" />}
            {saving ? 'Kaydediliyor…' : enabled ? 'Bildirimleri kapat' : 'Bildirimleri aç'}
          </button>
          <button type="button" disabled={saving} onClick={testNotification} className={`${glass.btnSecondary} w-full py-2.5 inline-flex items-center justify-center gap-2`}>
            <Send className="size-4" /> Test bildirimi gönder
          </button>
          {enabled && <p className="text-[11px] text-muted-foreground text-center">
            Saati değiştirirsen yeni saati kaydetmek için bildirimleri kapatıp yeniden aç.
          </p>}
        </> : <p className="rounded-xl bg-secondary border border-border px-3.5 py-3 text-xs text-muted-foreground">
          Bu tarayıcı bildirimleri desteklemiyor veya bildirim anahtarı henüz yapılandırılmamış.
        </p>}
      </div>
    </div>
  );
}

