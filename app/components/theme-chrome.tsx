'use client';

import { useEffect, useState } from 'react';
import { Check, Moon, Sun } from 'lucide-react';
import { defaultSkyline, skylineKey, skylines, type Skyline } from '@/lib/skyline';
import { SkylineArt } from './skyline';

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

/** Sayfa başlarındaki silüet: üç şehir ya da yalnızca gökyüzü. */
export function SkylinePicker() {
  const [value, setValue] = useState<Skyline>(defaultSkyline);

  useEffect(() => {
    const current = skylines.find(({ id }) => id === document.documentElement.dataset.skyline);
    if (current) setValue(current.id);
  }, []);

  function choose(next: Skyline) {
    document.documentElement.dataset.skyline = next;
    try { localStorage.setItem(skylineKey, next); } catch { /* Seçim bu oturumda geçerli kalır. */ }
    setValue(next);
  }

  return <fieldset className="border-0 m-0 p-0 py-5 min-w-0">
    <legend className="sr-only">Silüet</legend>
    <p aria-hidden="true" className="text-base text-foreground">Silüet</p>
    <p className="mt-0.5 text-sm text-muted-foreground">Sayfaların başındaki manzara. Seçimin bu cihazda kalır.</p>
    <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-5">
      {skylines.map(({ id, title }) => <label key={id} className="cursor-pointer">
        <input type="radio" name="skyline" value={id} checked={value === id} onChange={() => choose(id)} className="peer sr-only" />
        <span className="skyline-swatch peer-focus-visible:ring-4 peer-focus-visible:ring-ring/40">
          {id !== 'yok' && <SkylineArt name={id} crop />}
        </span>
        <span className="mt-2.5 flex items-center gap-1.5 text-sm text-muted-foreground peer-checked:text-foreground peer-checked:font-medium">
          {value === id && <Check className="size-4 text-primary" strokeWidth={2.5} />} {title}
        </span>
      </label>)}
    </div>
  </fieldset>;
}
