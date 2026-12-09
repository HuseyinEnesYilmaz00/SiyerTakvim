'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type ColorMode = 'light' | 'dark';

export function ThemeChrome() {
  return <div className="ramadan-ambience" aria-hidden="true">
    <span className="ambient-crescent">☾</span>
    <span className="ambient-star star-one">✦</span><span className="ambient-star star-two">·</span>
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

  return <button type="button" onClick={toggle} className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-secondary/60 px-4 py-3 text-left" aria-label={mode === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}>
    <span className="flex items-center gap-2.5 text-sm font-medium text-foreground">{mode === 'dark' ? <Moon className="size-4 text-primary" /> : <Sun className="size-4 text-primary" />} Görünüm</span>
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">{mode === 'dark' ? 'Koyu' : 'Açık'} {mode === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}</span>
  </button>;
}
