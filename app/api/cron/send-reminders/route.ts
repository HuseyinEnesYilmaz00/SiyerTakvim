import { NextResponse } from 'next/server';
import { pushConfigured, sendDueReminders, serviceKey } from '@/lib/push-server';

export const dynamic = 'force-dynamic';

// Yalnızca worker.ts içindeki zamanlayıcı çağırır; anahtar Worker dışına çıkmaz.
export async function POST(request: Request) {
  if (!serviceKey() || request.headers.get('authorization') !== `Bearer ${serviceKey()}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!pushConfigured()) return NextResponse.json({ error: 'VAPID_PRIVATE_KEY eksik veya geçersiz' }, { status: 503 });
  try {
    return NextResponse.json(await sendDueReminders());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed' }, { status: 502 });
  }
}
