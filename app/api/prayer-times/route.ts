import { NextResponse } from 'next/server';
import { fastingTimes, type ServiceTimings } from '@/lib/fasting-times';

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
    const result = await response.json() as { data?: { timings?: ServiceTimings; meta?: { timezone?: string } } };
    const times = fastingTimes(result.data?.timings);
    if (!times) throw new Error('Missing timings');
    return NextResponse.json({
      ...times,
      timezone: result.data?.meta?.timezone,
    });
  } catch {
    return NextResponse.json({ error: 'Vakitler alınamadı.' }, { status: 502 });
  }
}
