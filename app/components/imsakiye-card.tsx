'use client';

import { useEffect, useState } from 'react';
import { isRamadan } from '@/lib/hijri';
import { LocateFixed, MoonStar } from 'lucide-react';
import { glass } from '@/lib/glass';

type StoredLocation = { lat: number; lon: number };
/** Yaklaşık 1 km; vakit hesabına yeter, tam konum cihazdan çıkmaz. */
const coarse = (value: number) => Number(value.toFixed(2));
type Times = { imsak: string; aksam: string; timezone?: string };
const locationKey = 'siyer-prayer-location-v1';

export function ImsakiyeCard({ date }: { date: string }) {
  const [location, setLocation] = useState<StoredLocation>();
  const [times, setTimes] = useState<Times>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(locationKey) ?? 'null');
      if (Number.isFinite(saved?.lat) && Number.isFinite(saved?.lon)) setLocation({ lat: coarse(saved.lat), lon: coarse(saved.lon) });
    } catch { /* Konum tekrar istenir. */ }
  }, []);

  useEffect(() => {
    if (!location) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/prayer-times?lat=${location.lat}&lon=${location.lon}&date=${date}`)
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Vakitler alınamadı.');
        if (!cancelled) { setTimes(result); setError(''); }
      })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Vakitler alınamadı.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [date, location]);

  function requestLocation() {
    if (!navigator.geolocation) { setError('Bu cihaz konum bilgisini desteklemiyor.'); return; }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(position => {
      const next = { lat: coarse(position.coords.latitude), lon: coarse(position.coords.longitude) };
      localStorage.setItem(locationKey, JSON.stringify(next));
      setLocation(next);
    }, () => { setLoading(false); setError('Konum izni verilmedi. Tarayıcı ayarlarından açabilirsin.'); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 86_400_000 });
  }

  return <section aria-label="İmsakiye" className="flex flex-wrap items-center gap-x-10 gap-y-3">
    <p className="inline-flex items-center gap-2 text-base font-medium text-foreground"><MoonStar className="size-5 text-[var(--gold-text)]" strokeWidth={1.75} /> {isRamadan(date) ? 'Ramazan' : 'Bugün oruç günü'}</p>
    {times ? <dl className="flex gap-x-8">
      <div className="flex items-baseline gap-2"><dt className="text-sm text-muted-foreground">İmsak</dt><dd className="text-2xl tabular-nums text-foreground">{times.imsak}</dd></div>
      <div className="flex items-baseline gap-2"><dt className="text-sm text-muted-foreground">Akşam ezanı</dt><dd className="text-2xl tabular-nums text-foreground">{times.aksam}</dd></div>
    </dl> : <button type="button" disabled={loading} onClick={requestLocation} className={`${glass.btnSecondary} inline-flex items-center gap-2 px-5 min-h-11`}><LocateFixed className="size-4" /> {loading ? 'Vakitler alınıyor…' : 'Konumuma göre vakitleri göster'}</button>}
    {error && <p role="alert" className="w-full text-sm text-destructive">{error}</p>}
    {times && <p className="w-full text-[13px] text-muted-foreground">Vakitler Diyanet hesaplama yöntemiyle yaklaşık olarak hesaplanır.</p>}
  </section>;
}
