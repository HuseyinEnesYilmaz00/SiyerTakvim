'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type ColorMode = 'light' | 'dark';

/** Sınırlar layout.tsx içindeki ilk boyama betiğiyle aynı olmalı. */
function skyFor(hour: number) {
  return hour < 5 ? 'night' : hour < 8 ? 'dawn' : hour < 16 ? 'day' : hour < 19 ? 'dusk' : 'night';
}

export function ThemeChrome() {
  useEffect(() => {
    const paint = () => { document.documentElement.dataset.sky = skyFor(new Date().getHours()); };
    const timer = window.setInterval(paint, 5 * 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return <div className="ramadan-ambience" aria-hidden="true">
    <span className="hanging-lantern lantern-left"><i className="lantern-cord" /><i className="lantern-cap" /><i className="lantern-lamp" /><i className="lantern-base" /></span>
    <span className="hanging-lantern lantern-center"><i className="lantern-cord" /><i className="lantern-cap" /><i className="lantern-lamp" /><i className="lantern-base" /></span>
    <span className="hanging-lantern lantern-right"><i className="lantern-cord" /><i className="lantern-cap" /><i className="lantern-lamp" /><i className="lantern-base" /></span>
  </div>;
}

export function ThemeToggle() {
  const [mode, setMode] = useState<ColorMode>('light');

  useEffect(() => {
    const current = document.documentElement.dataset.colorMode === 'dark' ? 'dark' : 'light';
    setMode(current);
  }, []);

  function toggle() {
    const next = mode === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.colorMode = next;
    document.documentElement.style.colorScheme = next;
    localStorage.setItem('siyer-color-mode', next);
    setMode(next);
  }

  return <button type="button" onClick={toggle} className="flex w-full items-center justify-between gap-3 min-h-14 text-left cursor-pointer" aria-label={mode === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}>
    <span className="flex items-center gap-3.5 text-base text-foreground">{mode === 'dark' ? <Moon className="size-5 text-muted-foreground" /> : <Sun className="size-5 text-muted-foreground" />} Görünüm</span>
    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">{mode === 'dark' ? 'Koyu' : 'Açık'} {mode === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}</span>
  </button>;
}
