import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const resendApiKey = process.env.RESEND_API_KEY;
const feedbackRecipient =
  process.env.FEEDBACK_RECIPIENT_EMAIL ?? 'huseyinenesyilmaz@gmail.com';
const feedbackFrom =
  process.env.FEEDBACK_FROM_EMAIL ??
  'Siyer Takvim <bildirim@mail.enesinsanaldefteri.com.tr>';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(request: Request) {
  try {
    const { mesaj, sayfa } = await request.json();

    if (!mesaj || typeof mesaj !== 'string' || mesaj.trim().length < 5) {
      return NextResponse.json({ hata: 'Mesaj çok kısa' }, { status: 400 });
    }

    const authorization = request.headers.get('authorization');
    const accessToken = authorization?.startsWith('Bearer ')
      ? authorization.slice('Bearer '.length)
      : null;
    if (!accessToken) {
      return NextResponse.json({ hata: 'Oturum bulunamadı' }, { status: 401 });
    }
    if (!resendApiKey) {
      return NextResponse.json(
        { hata: 'Geri bildirim servisi yapılandırılmamış' },
        { status: 503 }
      );
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(accessToken);
    if (userError || !user?.email) {
      return NextResponse.json({ hata: 'Oturum doğrulanamadı' }, { status: 401 });
    }

    const displayName =
      typeof user.user_metadata?.display_name === 'string'
        ? user.user_metadata.display_name.trim().slice(0, 100)
        : 'Hitap adı belirtilmemiş';

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: feedbackFrom,
        to: [feedbackRecipient],
        reply_to: user.email,
        subject: `Siyer Takvim · Yeni Geri Bildirim — ${sayfa || 'profil'}`,
        text: [
          `Sayfa: ${sayfa || 'profil'}`,
          `Gönderen: ${displayName} (${user.email})`,
          '',
          mesaj.trim(),
        ].join('\n'),
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error('geri-bildirim resend hatası:', res.status, errBody);
      return NextResponse.json({ hata: 'Mail gönderilemedi' }, { status: 502 });
    }

    return NextResponse.json({ basarili: true });
  } catch (err) {
    console.error('geri-bildirim mail hatası:', err);
    return NextResponse.json({ hata: 'Mail gönderilemedi' }, { status: 500 });
  }
}
