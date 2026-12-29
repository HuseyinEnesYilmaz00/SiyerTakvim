'use client';

import { useEffect, useState } from 'react';
import { isRamadan } from '@/lib/hijri';
import { LocateFixed, MoonStar, Sunrise } from 'lucide-react';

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

  return <div className="relative z-10">
    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-200/90"><MoonStar className="size-3.5" /> {isRamadan(date) ? 'Ramazan' : 'Bugün oruç günü'}</p>
    <h1 className="mt-1.5 text-2xl font-bold tracking-tight">İmsakiye</h1>
    {times ? <div className="mt-4 grid max-w-sm grid-cols-2 gap-3">
      <div className="rounded-xl border border-white/20 bg-white/10 p-3"><span className="flex items-center gap-1.5 text-xs text-white/75"><Sunrise className="size-3.5" /> İmsak</span><strong className="mt-1 block text-xl">{times.imsak}</strong></div>
      <div className="rounded-xl border border-white/20 bg-white/10 p-3"><span className="flex items-center gap-1.5 text-xs text-white/75"><MoonStar className="size-3.5" /> Akşam ezanı</span><strong className="mt-1 block text-xl">{times.aksam}</strong></div>
    </div> : <div className="mt-3">
      <p className="max-w-md text-sm text-white/80">Bulunduğun konuma göre imsak ve akşam ezanı saatlerini gösterelim.</p>
      <button type="button" disabled={loading} onClick={requestLocation} className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"><LocateFixed className="size-3.5" /> {loading ? 'Vakitler alınıyor…' : 'Konumumu kullan'}</button>
    </div>}
    {error && <p className="mt-2 text-xs text-amber-100">{error}</p>}
    <p className="mt-2 text-[10px] text-white/60">Vakitler Diyanet hesaplama yöntemiyle yaklaşık olarak hesaplanır.</p>
  </div>;
}
