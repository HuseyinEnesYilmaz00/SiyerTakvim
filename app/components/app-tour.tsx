'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, Bell, Calendar, CalendarCheck, ChevronRight, X } from 'lucide-react';
import type { Section } from './sections';
import { glass } from '@/lib/glass';

const steps = [
  {
    title: 'Günüm',
    detail: 'Bugünün görevlerini sabah, öğle, akşam, gece ve gün boyu bloklarında burada görürsün. Tamamladıkça işaretle; görev ve gün kutlamaları burada çıkar.',
    section: 'day' as Section,
    icon: CalendarCheck,
  },
  {
    title: 'Takvim',
    detail: 'Ramazan’a kalan süreyi, yolculuk ilerlemeni ve tamamladığın günleri tek bakışta görürsün. Bir güne dokunarak ayrıntısını açabilirsin.',
    section: 'calendar' as Section,
    icon: Calendar,
  },
  {
    title: 'Rozetler ve seri',
    detail: 'Görev, tamamlanan gün, devam zinciri ve günlük not hedeflerinden rozet kazanırsın. Yeni rozet kazandığında anında kutlama ekranı açılır.',
    section: 'profile' as Section,
    icon: Award,
  },
  {
    title: 'Bildirimler ve tercihler',
    detail: 'Profil sayfasından günlük hatırlatma saatini seçebilir, rozetlerini inceleyebilir ve uygun olduğunda Seri Koruma Modu’nu yönetebilirsin.',
    section: 'profile' as Section,
    icon: Bell,
  },
] as const;

export function AppTour({ userId, onNavigate }: { userId: string; onNavigate: (section: Section) => void }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const storageKey = `siyer-tour-v1-${userId}`;

  useEffect(() => {
    try { setOpen(localStorage.getItem(storageKey) !== 'done'); } catch { setOpen(true); }
    const reopen = () => { setIndex(0); setOpen(true); };
    window.addEventListener('siyer:tour-open', reopen);
    return () => window.removeEventListener('siyer:tour-open', reopen);
  }, [storageKey]);

  useEffect(() => {
    if (open) onNavigate(steps[index].section);
  }, [index, open, onNavigate]);

  function finish() {
    try { localStorage.setItem(storageKey, 'done'); } catch { /* Tur bu oturumda kapanır. */ }
    setOpen(false);
    window.dispatchEvent(new Event('siyer:tour-finished'));
  }

  const step = steps[index];
  const Icon = step.icon;
  return <AnimatePresence>{open && <motion.div className="fixed inset-0 z-[100] pointer-events-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <motion.section className={`${glass.modal} pointer-events-auto fixed bottom-24 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-6 w-[calc(100vw-2rem)] sm:w-full max-w-sm bg-card/97 shadow-[0_20px_70px_rgba(0,0,0,.28)]`} initial={{ y: 30, scale: .94, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 20, scale: .96, opacity: 0 }}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-primary">Kısa uygulama turu · {index + 1}/{steps.length}</span>
        <button type="button" onClick={finish} aria-label="Tanıtımı kapat" className="size-8 rounded-full border border-border inline-flex items-center justify-center text-muted-foreground"><X className="size-4" /></button>
      </div>
      <div className="size-14 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center mt-5"><Icon className="size-7" /></div>
      <h2 className="text-xl font-bold text-foreground mt-4">{step.title}</h2>
      <p className="text-sm leading-relaxed text-muted-foreground mt-2">{step.detail}</p>
      <div className="flex items-center gap-1.5 mt-5" aria-hidden="true">{steps.map((_, position) => <span key={position} className={`h-1.5 rounded-full transition-all ${position === index ? 'w-8 bg-primary' : 'w-2 bg-border'}`} />)}</div>
      <div className="flex justify-between gap-2 mt-5">
        <button type="button" onClick={finish} className={`${glass.btnSecondary} px-3.5 py-2`}>Geç</button>
        <button type="button" onClick={() => index === steps.length - 1 ? finish() : setIndex(value => value + 1)} className={`${glass.btnPrimary} px-4 py-2 inline-flex items-center gap-1.5`}>
          {index === steps.length - 1 ? 'Başlayalım' : 'Sonraki'}{index < steps.length - 1 && <ChevronRight className="size-4" />}
        </button>
      </div>
    </motion.section>
  </motion.div>}</AnimatePresence>;
}
