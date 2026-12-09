import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const latitude = Number(url.searchParams.get('lat'));
  const longitude = Number(url.searchParams.get('lon'));
  const date = url.searchParams.get('date') ?? '';
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'Geçersiz konum veya tarih.' }, { status: 400 });
  }
  const [year, month, day] = date.split('-');
  const endpoint = new URL(`https://api.aladhan.com/v1/timings/${day}-${month}-${year}`);
  endpoint.searchParams.set('latitude', String(latitude));
  endpoint.searchParams.set('longitude', String(longitude));
  endpoint.searchParams.set('method', '13');
  try {
    const response = await fetch(endpoint, { next: { revalidate: 21600 } });
    if (!response.ok) throw new Error('Prayer service failed');
    const result = await response.json() as { data?: { timings?: { Imsak?: string; Fajr?: string; Maghrib?: string }; meta?: { timezone?: string } } };
    const timings = result.data?.timings;
    if (!timings?.Maghrib || !(timings.Imsak || timings.Fajr)) throw new Error('Missing timings');
    return NextResponse.json({
      imsak: (timings.Imsak || timings.Fajr)!.slice(0, 5),
      aksam: timings.Maghrib.slice(0, 5),
      timezone: result.data?.meta?.timezone,
    });
  } catch {
    return NextResponse.json({ error: 'Vakitler alınamadı.' }, { status: 502 });
  }
}
