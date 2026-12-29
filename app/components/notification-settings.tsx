'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff, Clock, Send } from 'lucide-react';
import { toast } from 'sonner';
import {
  connectPush, deviceConnected, disconnectPush, needsIosInstall, pushStatus, pushSupported, sendTestPush,
} from '@/lib/push-client';
import { glass } from '@/lib/glass';

export function NotificationSettings() {
  const [enabled, setEnabled] = useState(false);
  const [time, setTime] = useState('21:30');
  const [savedTime, setSavedTime] = useState('21:30');
  const [publicKey, setPublicKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    if (!pushSupported()) {
      setProblem(needsIosInstall()
        ? 'iPhone ve iPad’de bildirim almak için önce Paylaş menüsünden Ana Ekrana Ekle’yi seç, sonra uygulamayı ana ekrandan aç.'
        : 'Bu tarayıcı bildirimleri desteklemiyor.');
      return;
    }
    void (async () => {
      try {
        const status = await pushStatus();
        if (!status.configured || !status.publicKey) {
          setProblem('Bildirim sunucusu henüz yapılandırılmamış.');
          return;
        }
        setPublicKey(status.publicKey);
        setEnabled(Boolean(status.active) && await deviceConnected());
        if (status.reminderTime) {
          setTime(status.reminderTime.slice(0, 5));
          setSavedTime(status.reminderTime.slice(0, 5));
        }
      } catch (error) {
        setProblem(error instanceof Error ? error.message : 'Bildirim durumu okunamadı.');
      }
    })();
  }, []);

  async function run(action: () => Promise<string>) {
    setSaving(true);
    try { toast.success(await action()); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Bildirim ayarı değiştirilemedi.'); }
    finally { setSaving(false); }
  }

  const enable = () => run(async () => {
    if (await Notification.requestPermission() !== 'granted') throw new Error('Bildirim izni verilmedi. Tarayıcı ayarlarından izin verebilirsin.');
    await connectPush(publicKey, time);
    setEnabled(true);
    setSavedTime(time);
    return `Günlük hatırlatıcı ${time} için açıldı.`;
  });

  const disable = () => run(async () => {
    await disconnectPush();
    setEnabled(false);
    return 'Günlük hatırlatıcı kapatıldı.';
  });

  const testNotification = () => run(async () => {
    await sendTestPush();
    return 'Test bildirimi yola çıktı. Birkaç saniye içinde gelmeli.';
  });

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
          Seçtiğin saatte kısa bir bildirim gönderir. Uygulamayı günlerce açmasan da, yıl boyunca gelir.
        </p>
        {!problem ? <>
          <label className="flex items-center gap-3">
            <Clock className="size-4 text-primary" />
            <span className="text-sm text-foreground">Hatırlatma saati</span>
            <input type="time" value={time} disabled={saving}
              onChange={event => setTime(event.target.value)}
              className={`${glass.input} ml-auto !w-auto min-w-28`} />
          </label>
          <button type="button" disabled={saving || !publicKey} onClick={enabled ? disable : enable}
            className={`${enabled ? glass.btnSecondary : glass.btnPrimary} w-full py-2.5 inline-flex items-center justify-center gap-2`}>
            {enabled ? <BellOff className="size-4" /> : <Bell className="size-4" />}
            {saving ? 'Kaydediliyor…' : enabled ? 'Bildirimleri kapat' : 'Bildirimleri aç'}
          </button>
          {enabled && time !== savedTime && time && <button type="button" disabled={saving} onClick={enable} className={`${glass.btnPrimary} w-full py-2.5`}>
            Yeni saati kaydet
          </button>}
          {enabled && <button type="button" disabled={saving} onClick={testNotification} className={`${glass.btnSecondary} w-full py-2.5 inline-flex items-center justify-center gap-2`}>
            <Send className="size-4" /> Test bildirimi gönder
          </button>}
        </> : <p className="rounded-xl bg-secondary border border-border px-3.5 py-3 text-xs text-muted-foreground">
          {problem}
        </p>}
      </div>
    </div>
  );
}

