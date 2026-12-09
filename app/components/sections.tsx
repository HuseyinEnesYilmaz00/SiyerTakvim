'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Award,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  CircleHelp,
  Flame,
  LogIn,
  LogOut,
  MessageSquare,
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
import { ThemeToggle } from './theme-chrome';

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
          border: '1px solid var(--dock-border)',
          boxShadow: 'var(--dock-shadow)',
        }}
      >
        <div className="relative flex items-center w-full h-[44px]">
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
                      backgroundColor: 'rgba(var(--tema-accent-rgb), 0.20)',
                      border: '1px solid rgba(var(--tema-accent-rgb), 0.35)',
                      boxShadow:
                        '0 2px 8px rgba(0, 0, 0, 0.10), inset 0 1px 1px rgba(255, 255, 255, 0.45)',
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
                    className={`text-[10px] tracking-tight leading-none text-center whitespace-nowrap transition-all duration-200 ${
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
}: {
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
    renk: badge.category === 'task' ? 'text-emerald-600 bg-emerald-50 border-emerald-200/70' :
      badge.category === 'day' ? 'text-amber-600 bg-amber-50 border-amber-200/70' :
      badge.category === 'streak' ? 'text-orange-500 bg-orange-50 border-orange-200/70' :
      'text-violet-600 bg-violet-50 border-violet-200/70',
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
    <section className="max-w-3xl mx-auto space-y-5">
      {/* Profil Üst Kartı */}
      <div className={glass.card}>
        <div className="px-5 py-5 flex items-center gap-4">
          
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Yolculuğum
            </p>
            <h1 className="text-base font-semibold text-foreground truncate">
              {email ? name || 'Hesabım' : 'Misafir'}
            </h1>
            <p className="text-xs text-muted-foreground truncate mt-0.5">
              {email || 'Planını ve rozetlerini kaydetmek için giriş yap.'}
            </p>
          </div>
          {(onSignOut || onSignIn) && (
            <button
              type="button"
              onClick={onSignOut ?? onSignIn}
              className={`${glass.btnSecondary} px-3.5 py-2 inline-flex items-center gap-1.5 shrink-0`}
            >
              {email ? <LogOut className="size-3.5" /> : <LogIn className="size-3.5" />}
              <span>{email ? 'Çıkış yap' : 'Giriş yap'}</span>
            </button>
          )}
        </div>
      </div>

      <div className={glass.card}>
        <div className={glass.cardHead}>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-muted-foreground" />
            <h2 className="font-medium text-sm text-foreground">Plan ve görünüm</h2>
          </div>
        </div>
        <div className="px-5 py-4 space-y-3">
          <ThemeToggle />
          {planActions && <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button type="button" disabled={planActions.saving} onClick={planActions.onEdit} className={`${glass.btnSecondary} px-3.5 py-2.5 inline-flex items-center justify-center gap-1.5`}>
              <SlidersHorizontal className="size-3.5" /> Planı düzenle
            </button>
            <button type="button" disabled={planActions.saving} onClick={planActions.onRebuild} className={`${glass.btnSecondary} px-3.5 py-2.5 inline-flex items-center justify-center gap-1.5`}>
              <RotateCcw className="size-3.5" /> Yeniden oluştur
            </button>
            <button type="button" disabled={planActions.saving} onClick={planActions.onDelete} className="sm:col-span-2 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-xs font-medium text-destructive inline-flex items-center justify-center gap-1.5 hover:bg-destructive/10">
              <Trash2 className="size-3.5" /> Planı tamamen sil
            </button>
          </div>}
        </div>
      </div>

      {/* İstatistikler */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Tamamlanan', value: stats.completedTasks },
          { label: 'Devam Zinciri', value: stats.streak },
          { label: 'Rozetler', value: earnedCount },
        ].map((stat) => (
          <div key={stat.label} className={`${glass.card} px-4 py-4 text-center`}>
            <p className="text-2xl font-semibold text-primary leading-none">{stat.value}</p>
            <p className="text-xs text-muted-foreground mt-1.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Rozetlerim */}
      <div className={glass.card}>
        <div className={glass.cardHead}>
          <div className="flex items-center gap-2">
            <Award className="size-4 text-muted-foreground" />
            <h2 className="font-medium text-sm text-foreground">Rozetlerim</h2>
          </div>
          <span className="text-xs text-muted-foreground">
            {earnedCount} / {badges.length}
          </span>
        </div>
        <div className="px-5 py-4 flex flex-wrap gap-2.5">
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
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border backdrop-blur-sm transition-all duration-200 active:scale-95 hover:opacity-85 cursor-pointer ${
                  badge.earned
                    ? badge.renk
                    : 'text-muted-foreground bg-secondary border-border'
                }`}
              >
                <Ikon className="size-3.5" />
                <span>{badge.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Kadınlara özel seri koruma tercihi */}
      {cycleMode && (
        <div className={glass.card}>
          <div className={glass.cardHead}>
            <div className="flex items-center gap-2">
              <Moon className="size-4 text-muted-foreground" />
              <h2 className="font-medium text-sm text-foreground">Plan Tercihleri</h2>
            </div>
          </div>
          <div className="px-5 py-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={cycleMode.active}
                disabled={cycleMode.saving}
                onChange={(event) => cycleMode.onChange(event.target.checked)}
                className="mt-0.5 size-4 rounded accent-primary cursor-pointer"
              />
              <div>
                <span className="text-sm font-medium text-foreground block">Seri Koruma Modu</span>
                <span className="text-xs text-muted-foreground block mt-0.5 leading-relaxed">
                  Kadınlara özel dönemlerde uygulanmayan namaz, Kur&apos;an tilaveti ve oruç gibi
                  görevleri geçici olarak durdurur; devam zincirini korur. Delâilü&apos;l-Hayrât,
                  istiğfar, kitap, sohbet ve diğer uygun görevlerin devam eder. Sen kapatana kadar açık kalır.
                </span>
              </div>
            </label>
          </div>
        </div>
      )}

      {/* Geri Bildirim */}
      <div className={glass.card}>
        <div className="px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CircleHelp className="size-4 text-primary" />
            <div><p className="text-sm font-medium text-foreground">Uygulama tanıtımı</p><p className="text-xs text-muted-foreground mt-0.5">Günüm, takvim, rozet ve bildirimleri yeniden göster.</p></div>
          </div>
          <button type="button" onClick={() => window.dispatchEvent(new Event('siyer:tour-open'))} className={`${glass.btnSecondary} px-3.5 py-2 shrink-0`}>Turu aç</button>
        </div>
      </div>

      {/* Bildirimler */}
      <NotificationSettings />

      {/* Geri Bildirim */}
      <GeriBildirimKarti />

      {secilenRozet && (
        <div className={glass.overlay} onClick={() => setSecilenRozet(null)}>
          <div className={glass.modal} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-medium text-sm text-foreground">{secilenRozet.title}</h3>
              <button
                type="button"
                onClick={() => setSecilenRozet(null)}
                className="text-muted-foreground hover:text-foreground text-sm transition cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-sm text-muted-foreground">{secilenRozet.description}</p>
            <p className="text-xs font-medium mt-3 text-primary">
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
      <div className={glass.cardHead}>
        <div className="flex items-center gap-2">
          <MessageSquare className="size-4 text-muted-foreground" />
          <h2 className="font-medium text-sm text-foreground">Geri Bildirim</h2>
        </div>
      </div>
      <div className="px-5 py-5">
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
            <p className="text-sm text-muted-foreground mb-3">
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
