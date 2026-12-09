'use client';

import { useEffect, useState } from 'react';
import { Download, RefreshCw, Share2, X } from 'lucide-react';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

export function PwaInstall() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [showIosHelp, setShowIosHelp] = useState(false);
  const [updateWorker, setUpdateWorker] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    setDismissed(sessionStorage.getItem('pwa-install-dismissed') === '1' || standalone);
    const appleMobile = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setIos(appleMobile && !standalone);

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPromptEvent);
      if (!standalone) setDismissed(false);
    };
    const onInstalled = () => { setPrompt(null); setIos(false); setDismissed(true); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(registration => {
        const watch = (worker: ServiceWorker | null) => {
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) setUpdateWorker(worker);
          });
        };
        watch(registration.installing);
        registration.addEventListener('updatefound', () => watch(registration.installing));
      }).catch(() => { /* The web app continues normally when registration fails. */ });
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading) return;
        reloading = true;
        window.location.reload();
      });
    }
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function install() {
    if (!prompt) { setShowIosHelp(true); return; }
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === 'accepted') setDismissed(true);
    setPrompt(null);
  }

  function dismiss() {
    sessionStorage.setItem('pwa-install-dismissed', '1');
    setDismissed(true);
  }

  if (updateWorker) return <aside className="pwa-prompt" role="status">
    <div><strong>Yeni sürüm hazır</strong><span>Güncelleyerek devam edebilirsin.</span></div>
    <button className="pwa-action" onClick={() => updateWorker.postMessage({ type: 'SKIP_WAITING' })}><RefreshCw />Güncelle</button>
  </aside>;

  if (dismissed || (!prompt && !ios)) return null;
  return <>
    <aside className="pwa-prompt" aria-label="Uygulamayı yükle">
      <img src="/siyer-takvim-icon-192.png" alt="" />
      <div><strong>Siyer Takvim’i yükle</strong><span>Ana ekranından uygulama gibi aç.</span></div>
      <button className="pwa-action" onClick={install}><Download />Yükle</button>
      <button className="pwa-close" onClick={dismiss} aria-label="Kurulum önerisini kapat"><X /></button>
    </aside>
    {showIosHelp && <div className="pwa-help-backdrop" onClick={() => setShowIosHelp(false)}>
      <div className="pwa-help" onClick={event => event.stopPropagation()}>
        <Share2 /><h2>iPhone veya iPad’e yükle</h2>
        <ol><li>Tarayıcıdaki <strong>Paylaş</strong> simgesine dokun.</li><li><strong>Ana Ekrana Ekle</strong> seçeneğini aç.</li><li>Sağ üstten <strong>Ekle</strong> diyerek onayla.</li></ol>
        <button className="pwa-action" onClick={() => setShowIosHelp(false)}>Anladım</button>
      </div>
    </div>}
  </>;
}
