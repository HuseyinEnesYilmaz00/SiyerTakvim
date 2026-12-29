'use client';

import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Award,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  Flame,
  LogIn,
  LogOut,
  Moon,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import type { Day } from '@/lib/planner';
import { badgeDefinitions, badgeStats } from '@/lib/badges';
import { supabase } from '@/lib/supabase';
import { glass } from '@/lib/glass';
import { NotificationSettings } from './notification-settings';
import { SkylinePicker, ThemeToggle } from './theme-chrome';
import { JourneyMap } from './journey-map';
import { Sky } from './sky';

export const tabs = [
  { id: 'calendar', title: 'Takvim', icon: Calendar },
  { id: 'day', title: 'Günüm', icon: CalendarCheck },
  { id: 'profile', title: 'Profil', icon: User },
] as const;

export type Section = (typeof tabs)[number]['id'];

export function Dock({
  selected,
  onSelect,
}: {
  selected: Section;
  onSelect: (section: Section) => void;
}) {
  return (
    <div className="fixed bottom-5 inset-x-0 mx-auto z-50 w-[92vw] max-w-[340px] pointer-events-auto">
      <motion.nav
        aria-label="Ana gezinme"
        className="relative p-1.5 select-none overflow-hidden rounded-full"
        style={{
          backgroundColor: 'var(--dock-bg)',
          backdropFilter: 'blur(10px) saturate(210%) contrast(105%)',
          WebkitBackdropFilter: 'blur(24px) saturate(210%) contrast(105%)',
          boxShadow: 'var(--dock-shadow)',
        }}
      >
        <div className="relative flex items-center w-full h-12">
          {tabs.map((item) => {
            const aktif = selected === item.id;
            const Ikon = item.icon;

            return (
              <button
                key={item.id}
                type="button"
                aria-current={aktif ? 'page' : undefined}
                onClick={() => onSelect(item.id)}
                className="relative z-10 flex-1 h-full flex flex-col items-center justify-center rounded-full cursor-pointer transition-transform duration-150 active:scale-95"
              >
                {aktif && (
                  <motion.div
                    layoutId="siyer-active-mercury"
                    className="absolute inset-0 rounded-full z-0"
                    style={{
                      backgroundColor: 'rgba(var(--tema-accent-rgb), 0.14)',
                    }}
                    transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                  />
                )}

                <div className="relative z-10 flex flex-col items-center justify-center gap-0.5">
                  <Ikon
                    className={`size-4.5 transition-transform duration-200 ${
                      aktif ? 'scale-105' : 'scale-100'
                    }`}
                    style={{
                      color: aktif ? 'var(--primary)' : 'var(--dock-muted)',
                      strokeWidth: aktif ? 2.3 : 1.85,
                    }}
                  />
                  <span
                    className={`text-[11px] leading-none text-center whitespace-nowrap transition-all duration-200 ${
                      aktif ? 'font-semibold' : 'font-medium'
                    }`}
                    style={{
                      color: aktif ? 'var(--primary)' : 'var(--dock-muted)',
                    }}
                  >
                    {item.title}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </motion.nav>
    </div>
  );
}

export function Profile({
  name,
  email,
  days,
  onSignOut,
  onSignIn,
  cycleMode,
  planActions,
  children,
}: {
  /** Bildirimlerin üstünde yer alan ek ayarlar. */
  children?: ReactNode;
  cycleMode?: { active: boolean; saving: boolean; onChange: (active: boolean) => void };
  planActions?: { saving: boolean; onEdit: () => void; onRebuild: () => void; onDelete: () => void };
  name?: string;
  email?: string;
  days: Day[];
  onSignOut?: () => void;
  onSignIn?: () => void;
}) {
  const stats = badgeStats(days);
  const badges = badgeDefinitions.map((badge) => ({
    ...badge,
    earned: badge.earned(stats),
    icon: badge.category === 'task' ? Sparkles : badge.category === 'day' ? Moon :
      badge.category === 'streak' ? Flame : Award,
    renk: badge.category === 'task' ? 'badge-task' : badge.category === 'day' ? 'badge-day' :
      badge.category === 'streak' ? 'badge-streak' : 'badge-note',
  }));

  const earnedCount = badges.filter((badge) => badge.earned).length;
  const [secilenRozet, setSecilenRozet] = useState<{
    title: string;
    description: string;
    earned: boolean;
  } | null>(null);

  const initials = name
    ? name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'ST';

  return (
    <section className="max-w-2xl mx-auto space-y-14">
      <Sky className="!max-w-[45rem]">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Yolculuğum</p>
            <h1 className="mt-1 text-[2.5rem] sm:text-6xl font-semibold leading-[1.1] tracking-tight text-foreground break-words">
              {email ? name || 'Hesabım' : 'Misafir'}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground break-words">
              {email || 'Planını ve rozetlerini kaydetmek için giriş yap.'}
            </p>
          </div>
          {(onSignOut || onSignIn) && (
            <button
              type="button"
              onClick={onSignOut ?? onSignIn}
              className={`${glass.btnQuiet} -mt-3 -mr-3 px-3 min-h-11 inline-flex items-center gap-1.5 shrink-0`}
            >
              {email ? <LogOut className="size-4" /> : <LogIn className="size-4" />}
              <span>{email ? 'Çıkış yap' : 'Giriş yap'}</span>
            </button>
          )}
        </div>

        {/* İstatistikler */}
        <dl className="mt-9 flex flex-wrap gap-x-10 sm:gap-x-16 gap-y-5">
          {[
            { label: 'Tamamlanan', value: stats.completedTasks },
            { label: 'Devam zinciri', value: stats.streak },
            { label: 'Rozet', value: earnedCount },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse justify-end">
              <dt className="text-sm text-muted-foreground mt-1.5">{stat.label}</dt>
              <dd className="text-4xl font-light tabular-nums text-foreground leading-none">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </Sky>

      <JourneyMap days={days} />

      <div className={glass.card}>
        <h2 className={`${glass.title} mb-2`}>Plan ve görünüm</h2>
        <div className="divide-y divide-border">
          <ThemeToggle />
          <SkylinePicker />
          {planActions && <>
            <button type="button" disabled={planActions.saving} onClick={planActions.onEdit} className="flex w-full items-center gap-3.5 min-h-14 text-base text-left cursor-pointer disabled:opacity-50 text-foreground">
              <SlidersHorizontal className="size-5 text-muted-foreground" /> Planı düzenle
              <ChevronRight className="size-4 ml-auto text-muted-foreground" />
            </button>
            <button type="button" disabled={planActions.saving} onClick={planActions.onRebuild} className="flex w-full items-center gap-3.5 min-h-14 text-base text-left cursor-pointer disabled:opacity-50 text-foreground">
              <RotateCcw className="size-5 text-muted-foreground" /> Yeniden oluştur
              <ChevronRight className="size-4 ml-auto text-muted-foreground" />
            </button>
            <button type="button" disabled={planActions.saving} onClick={planActions.onDelete} className="flex w-full items-center gap-3.5 min-h-14 text-base text-left cursor-pointer disabled:opacity-50 text-destructive">
              <Trash2 className="size-5" /> Planı tamamen sil
            </button>
          </>}
        </div>
      </div>

      {/* Rozetlerim */}
      <div className={glass.card}>
        <div className={glass.cardHead}>
          <h2 className={glass.title}>Rozetlerim</h2>
          <span className="text-sm text-muted-foreground">
            {earnedCount} / {badges.length}
          </span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-x-2 gap-y-5 -mx-1">
          {badges.map((badge) => {
            const Ikon = badge.icon;
            return (
              <button
                key={badge.title}
                type="button"
                onClick={() =>
                  setSecilenRozet({
                    title: badge.title,
                    description: badge.description,
                    earned: badge.earned,
                  })
                }
                className="flex flex-col items-center gap-2 text-center cursor-pointer"
              >
                <span className={`badge-disc ${badge.earned ? badge.renk : ''}`}>
                  <Ikon className="size-6" strokeWidth={1.5} />
                </span>
                <span className={`text-xs leading-tight ${badge.earned ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {badge.title}{!badge.earned && <span className="sr-only"> (henüz kazanılmadı)</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Kadınlara özel seri koruma tercihi */}
      {cycleMode && (
        <div className={glass.card}>
          <h2 className={`${glass.title} mb-4`}>Plan Tercihleri</h2>
          <div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={cycleMode.active}
                disabled={cycleMode.saving}
                onChange={(event) => cycleMode.onChange(event.target.checked)}
                className="mt-0.5 size-5 shrink-0 accent-primary cursor-pointer"
              />
              <div>
                <span className="text-base text-foreground block">Seri Koruma Modu</span>
                <span className="text-sm text-muted-foreground block mt-1 leading-relaxed">
                  Kadınlara özel dönemlerde uygulanmayan namaz, Kur&apos;an tilaveti ve oruç gibi
                  görevleri geçici olarak durdurur; devam zincirini korur. Delâilü&apos;l-Hayrât,
                  istiğfar, kitap, sohbet ve diğer uygun görevlerin devam eder. Sen kapatana kadar açık kalır.
                </span>
              </div>
            </label>
          </div>
        </div>
      )}

      {/* Uygulama tanıtımı */}
      <div className="flex items-center justify-between gap-5">
        <div>
          <h2 className={glass.title}>Uygulama tanıtımı</h2>
          <p className="text-sm leading-relaxed text-muted-foreground mt-1">Günüm, takvim, rozet ve bildirimleri yeniden göster.</p>
        </div>
        <button type="button" onClick={() => window.dispatchEvent(new Event('siyer:tour-open'))} className={`${glass.btnSecondary} px-5 py-2.5 shrink-0`}>Turu aç</button>
      </div>

      {children}

      {/* Bildirimler */}
      <NotificationSettings />

      {/* Geri Bildirim */}
      <GeriBildirimKarti />

      {secilenRozet && (
        <div className={glass.overlay} onClick={() => setSecilenRozet(null)}>
          <div className={glass.modal} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xl font-semibold tracking-tight text-foreground">{secilenRozet.title}</h3>
              <button
                type="button"
                onClick={() => setSecilenRozet(null)}
                className="text-muted-foreground hover:text-foreground size-11 -m-2 text-sm transition cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-base text-muted-foreground">{secilenRozet.description}</p>
            <p className="text-sm font-medium mt-4 text-primary">
              {secilenRozet.earned ? '✓ Bu rozeti kazandın' : 'Henüz kazanılmadı'}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

function GeriBildirimKarti() {
  const [mesaj, setMesaj] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [gonderildi, setGonderildi] = useState(false);

  async function gonder() {
    if (mesaj.trim().length < 5) {
      toast.error('Lütfen biraz daha detay yaz (en az 5 karakter)');
      return;
    }
    if (!supabase) {
      toast.error('Bağlantı şu an kullanılamıyor');
      return;
    }

    setGonderiliyor(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error('Oturumunuz sona ermiş. Lütfen tekrar giriş yapın.');
        return;
      }

      const response = await fetch('/api/geri-bildirim', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ mesaj: mesaj.trim(), sayfa: 'siyer-takvim' }),
      });
      const sonuc = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(sonuc.hata || 'Geri bildirim gönderilemedi.');
      }

      setMesaj('');
      setGonderildi(true);
      toast.success('Geri bildirimin iletildi!');
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Geri bildirim gönderilemedi.';
      toast.error(msg);
    } finally {
      setGonderiliyor(false);
    }
  }

  return (
    <div className={glass.card}>
      <h2 className={`${glass.title} mb-4`}>Geri Bildirim</h2>
      <div>
        {gonderildi ? (
          <div className="flex flex-col items-center text-center gap-3 py-6">
            <CheckCircle2 className="size-9 text-primary" />
            <p className="text-sm font-medium text-foreground">Teşekkürler, ilettik!</p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Mesajın iletildi, en kısa sürede kontrol edilecek.
            </p>
            <button
              type="button"
              onClick={() => setGonderildi(false)}
              className={`${glass.btnSecondary} px-4 py-1.5 mt-1`}
            >
              Yeni mesaj gönder
            </button>
          </div>
        ) : (
          <>
            <p className="text-base leading-relaxed text-muted-foreground mb-3">
              Bir hata mı gördün, bir şey mi çalışmıyor, ya da aklına bir öneri mi geldi? Anonim bir şekilde rahatça yaz.
            </p>
            <textarea
              value={mesaj}
              onChange={(e) => setMesaj(e.target.value)}
              rows={5}
              className={`${glass.input} resize-none`}
              placeholder="Örn: Takvimim yüklenirken hata alıyorum..."
            />
            <div className="flex justify-end mt-3">
              <button
                type="button"
                onClick={gonder}
                disabled={gonderiliyor || mesaj.trim().length === 0}
                className={`${glass.btnPrimary} px-4 py-2 inline-flex items-center gap-2`}
              >
                <Send className="size-3.5" />
                {gonderiliyor ? 'Gönderiliyor...' : 'Gönder'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
