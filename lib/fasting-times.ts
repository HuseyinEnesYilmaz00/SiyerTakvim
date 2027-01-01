export type ServiceTimings = { Fajr?: string; Maghrib?: string };

/**
 * Oruç vakitleri. Diyanet'in imsak vakti, servisin `Fajr` alanıdır.
 * Servisin `Imsak` alanı bundan 10 dakika erkendir; Diyanet takviminde karşılığı yoktur, kullanma.
 */
export function fastingTimes(timings?: ServiceTimings) {
  if (!timings?.Fajr || !timings.Maghrib) return undefined;
  return { imsak: timings.Fajr.slice(0, 5), aksam: timings.Maghrib.slice(0, 5) };
}
