'use client';

import { useEffect, useState } from 'react';
import { isRamadan } from '@/lib/hijri';
import { LocateFixed, MoonStar, Sunrise } from 'lucide-react';
import { glass } from '@/lib/glass';

type StoredLocation = { lat: number; lon: number };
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
      if (Number.isFinite(saved?.lat) && Number.isFinite(saved?.lon)) setLocation(saved);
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
      const next = { lat: Number(position.coords.latitude.toFixed(4)), lon: Number(position.coords.longitude.toFixed(4)) };
      localStorage.setItem(locationKey, JSON.stringify(next));
      setLocation(next);
    }, () => { setLoading(false); setError('Konum izni verilmedi. Tarayıcı ayarlarından açabilirsin.'); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 86_400_000 });
  }

  return <div>
    <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><MoonStar className="size-4 text-[var(--gold-text)]" /> {isRamadan(date) ? 'Ramazan' : 'Bugün oruç günü'}</p>
    <h1 className="mt-1 text-[2.5rem] sm:text-6xl font-semibold leading-[1.05] tracking-tight text-foreground">İmsakiye</h1>
    {times ? <dl className="mt-7 flex flex-wrap gap-x-14 gap-y-5">
      <div><dt className="flex items-center gap-1.5 text-sm text-muted-foreground"><Sunrise className="size-4" /> İmsak</dt><dd className="mt-1 text-4xl font-light tabular-nums text-foreground">{times.imsak}</dd></div>
      <div><dt className="flex items-center gap-1.5 text-sm text-muted-foreground"><MoonStar className="size-4" /> Akşam ezanı</dt><dd className="mt-1 text-4xl font-light tabular-nums text-foreground">{times.aksam}</dd></div>
    </dl> : <div className="mt-3">
      <p className="max-w-md text-base leading-relaxed text-muted-foreground">Bulunduğun konuma göre imsak ve akşam ezanı saatlerini gösterelim.</p>
      <button type="button" disabled={loading} onClick={requestLocation} className={`${glass.btnPrimary} mt-5 inline-flex items-center gap-2 px-5 py-3`}><LocateFixed className="size-4" /> {loading ? 'Vakitler alınıyor…' : 'Konumumu kullan'}</button>
    </div>}
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    <p className="mt-4 text-[13px] text-muted-foreground">Vakitler Diyanet hesaplama yöntemiyle yaklaşık olarak hesaplanır.</p>
  </div>;
}
