'use client';

import { useEffect } from 'react';
import { dateKey, isRamadan } from '@/lib/hijri';

type OverlayConfig = {
  variant: 'lanterns' | 'sparkles' | 'eid-fitr';
  theme?: 'midnight' | 'desert-dusk' | 'rose-sahara';
  shadows?: 'soft' | 'deep';
  position?: 'top' | 'full';
  layer?: 'foreground';
  zIndex?: number;
  opacity?: number;
  previewMode?: boolean;
  autoTrigger?: boolean;
  confetti?: 'on' | 'off';
  ropeStyle?: 'u-shaped';
  ropeSag?: number;
  lanternZIndex?: number;
};

type OverlayInstance = { destroy: () => void };
type RamadanOverlayApi = { init: (config: OverlayConfig) => OverlayInstance };
type CelebrateDetail = { kind?: 'task' | 'day' | 'badge' };

declare global {
  interface Window {
    RamadanOverlay?: RamadanOverlayApi;
  }
}

const packageUrl = 'https://cdn.jsdelivr.net/npm/ramadan-overlay@0.8.0/dist/ramadan-overlay.min.js';

function preferredTheme() {
  const warm = document.documentElement.dataset.palette === 'warm';
  if (warm) return 'desert-dusk';
  return 'midnight';
}

export function RamadanEffects() {
  useEffect(() => {
    let ambience: OverlayInstance | undefined;
    let celebration: OverlayInstance | undefined;
    let celebrationTimer: number | undefined;
    let disposed = false;

    // Kandiller Ramazan'da asılır; kutlamalar yıl boyu çalışır.
    const ramadan = isRamadan(dateKey(new Date()));
    document.documentElement.toggleAttribute('data-ramadan', ramadan);

    const mountAmbience = () => {
      if (!ramadan || !window.RamadanOverlay || disposed) return;
      ambience?.destroy();
      ambience = window.RamadanOverlay.init({
        variant: 'lanterns',
        theme: preferredTheme(),
        shadows: document.documentElement.dataset.colorMode === 'dark' ? 'deep' : 'soft',
        ropeStyle: 'u-shaped',
        ropeSag: 24,
        lanternZIndex: 1,
        position: 'top',
        layer: 'foreground',
        zIndex: 1,
        opacity: 0.82,
        previewMode: true,
        autoTrigger: false,
        confetti: 'off',
      });
      document.documentElement.dataset.ramadanOverlay = 'ready';
    };

    const celebrate = (event: Event) => {
      if (!window.RamadanOverlay) return;
      const kind = (event as CustomEvent<CelebrateDetail>).detail?.kind ?? 'task';
      celebration?.destroy();
      window.clearTimeout(celebrationTimer);
      celebration = window.RamadanOverlay.init({
        variant: kind === 'badge' ? 'eid-fitr' : 'sparkles',
        theme: preferredTheme(),
        shadows: 'soft',
        position: 'full',
        layer: 'foreground',
        zIndex: 70,
        opacity: kind === 'task' ? 0.72 : 0.94,
        previewMode: true,
        autoTrigger: false,
        confetti: 'on',
      });
      celebrationTimer = window.setTimeout(() => {
        celebration?.destroy();
        celebration = undefined;
      }, kind === 'badge' ? 3600 : kind === 'day' ? 2800 : 1900);
    };

    const existing = document.querySelector<HTMLScriptElement>('script[data-ramadan-overlay]');
    if (window.RamadanOverlay) mountAmbience();
    else if (existing) existing.addEventListener('load', mountAmbience, { once: true });
    else {
      const script = document.createElement('script');
      script.src = packageUrl;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.dataset.ramadanOverlay = 'true';
      script.addEventListener('load', mountAmbience, { once: true });
      document.head.appendChild(script);
    }

    const themeObserver = new MutationObserver(() => {
      if (window.RamadanOverlay) mountAmbience();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-color-mode', 'data-palette'],
    });
    window.addEventListener('siyer:celebrate', celebrate);

    return () => {
      disposed = true;
      themeObserver.disconnect();
      window.removeEventListener('siyer:celebrate', celebrate);
      window.clearTimeout(celebrationTimer);
      ambience?.destroy();
      celebration?.destroy();
      delete document.documentElement.dataset.ramadanOverlay;
    };
  }, []);

  return null;
}

