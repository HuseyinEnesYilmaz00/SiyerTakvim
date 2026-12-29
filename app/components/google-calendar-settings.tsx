'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { GoogleLink } from '@/lib/use-events';
import { glass } from '@/lib/glass';

export function GoogleCalendarSettings({ link, onConnect, onDisconnect, onRetry }: {
  link: GoogleLink; onConnect: () => Promise<void>; onDisconnect: () => Promise<void>; onRetry: () => void;
}) {
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    try { await action(); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Google Takvim ayarı değiştirilemedi.'); }
    finally { setBusy(false); }
  }

  return (
    <div className={glass.card}>
      <div className={glass.cardHead}>
        <h2 className={glass.title}>Google Takvim</h2>
        {link.state === 'on' && <span className="text-sm text-primary">Bağlı</span>}
      </div>
      <div className="space-y-5">
        <p className="text-base leading-relaxed text-muted-foreground break-words">
          {link.state === 'on'
            ? `${link.email || 'Google hesabın'} bağlı. Google Takvim’inde yaptığın değişiklikler buraya kendiliğinden gelir.${
                link.partial ? ' Bazı takvimlerin şu an okunamadı.' : ''}`
            : link.state === 'loading' ? 'Bağlantı kontrol ediliyor…'
            : link.state === 'unavailable' ? 'Google Takvim bağlantısı henüz açılmadı.'
            : link.state === 'error' ? 'Google Takvim şu an okunamadı.'
            : link.state === 'expired' ? 'Google bağlantının süresi doldu. Etkinliklerini görmek için yeniden bağla.'
            : 'Hesabını bağlarsan Google Takvim’indeki etkinlikler burada da görünür. Uygulama yalnızca okur, takviminde hiçbir şeyi değiştirmez.'}
        </p>
        {(link.state === 'off' || link.state === 'expired') && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            Etkinliklerinin adı, saati ve katılım durumun okunur; sunucuda saklanmaz, yapay zekâya gönderilmez.
            Yalnızca hesap adresin ve şifrelenmiş bağlantı anahtarı saklanır. <a href="/gizlilik#google" className="text-primary underline underline-offset-4">Ayrıntılar</a>
          </p>
        )}
        {(link.state === 'off' || link.state === 'expired') && (
          <button type="button" disabled={busy} onClick={() => void run(onConnect)} className={`${glass.btnPrimary} w-full sm:w-auto px-6 py-3`}>
            {busy ? 'Google açılıyor…' : 'Google Takvim’i bağla'}
          </button>
        )}
        {link.state === 'error' && (
          <button type="button" onClick={onRetry} className={`${glass.btnSecondary} w-full sm:w-auto px-6 py-3 sm:mr-2`}>Tekrar dene</button>
        )}
        {(link.state === 'on' || (link.state === 'error' && link.email)) && (
          <button type="button" disabled={busy} onClick={() => void run(onDisconnect)} className={`${glass.btnSecondary} w-full sm:w-auto px-6 py-3`}>
            Bağlantıyı kes
          </button>
        )}
      </div>
    </div>
  );
}
