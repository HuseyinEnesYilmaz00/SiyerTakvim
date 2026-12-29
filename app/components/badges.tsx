'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Award, Flame, Moon, Sparkles, Sprout } from 'lucide-react';
import {
  badgeDefinitions, badgeProgress, badgeRemaining, isEarned, upcomingBadges,
  type BadgeCategory, type BadgeDefinition, type BadgeStats,
} from '@/lib/badges';
import { glass } from '@/lib/glass';

const looks: Record<BadgeCategory, { icon: typeof Award; tone: string }> = {
  task: { icon: Sparkles, tone: 'badge-task' },
  day: { icon: Moon, tone: 'badge-day' },
  streak: { icon: Flame, tone: 'badge-streak' },
  reflection: { icon: Award, tone: 'badge-note' },
  comeback: { icon: Sprout, tone: 'badge-task' },
};

export function BadgeDisc({ badge, share, className = '' }: { badge: BadgeDefinition; share: number; className?: string }) {
  const { icon: Icon, tone } = looks[badge.category];
  const earned = share >= 1;
  return (
    <span className={`badge-disc relative ${earned ? tone : ''} ${className}`}>
      {!earned && share > 0 && (
        <svg viewBox="0 0 56 56" className="absolute -inset-[1.5px] -rotate-90" fill="none" aria-hidden="true">
          <circle cx="28" cy="28" r="27" stroke="var(--moon)" strokeWidth="2.5" strokeLinecap="round" pathLength="100" strokeDasharray={`${share * 100} 100`} />
        </svg>
      )}
      <Icon className="size-[43%]" strokeWidth={1.5} />
    </span>
  );
}

export function ProgressLine({ share, label }: { share: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}
      className="h-1.5 rounded-full bg-muted overflow-hidden">
      <div className="progress-fill h-full rounded-full bg-[var(--moon)]" style={{ width: `${share * 100}%` }} />
    </div>
  );
}

function Dialog({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);
  return (
    <motion.div className={glass.overlay.replace(' animate-overlay', '')} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label={label}
        className={`${glass.modal.replace(' animate-modal', '')} text-center`} initial={{ y: 24, scale: .9, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 16, scale: .95, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }} onClick={(event) => event.stopPropagation()}>
        {children}
      </motion.div>
    </motion.div>
  );
}

/** Yeni kazanılan rozetleri kutlar ve sıradakini gösterir. */
export function BadgeAwardDialog({ badges, stats, onClose }: { badges: BadgeDefinition[]; stats: BadgeStats; onClose: () => void }) {
  const next = upcomingBadges(stats)[0];
  return (
    <Dialog label="Yeni rozet" onClose={onClose}>
      <p className="text-sm font-medium text-[var(--gold-text)]">{badges.length > 1 ? `${badges.length} yeni rozet` : 'Yeni rozet'}</p>
      <div className="mt-5 space-y-6">
        {badges.map((badge) => (
          <div key={badge.id}>
            <BadgeDisc badge={badge} share={1} className={`mx-auto ${badges.length > 1 ? '' : '!size-24'}`} />
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">{badge.title}</h2>
            <p className="mt-1 text-base text-muted-foreground">{badge.description}</p>
          </div>
        ))}
      </div>
      {next && <p className="mt-6 text-sm text-muted-foreground">Sırada {next.title} var, {badgeRemaining(next, stats)}.</p>}
      <button type="button" autoFocus onClick={onClose} className={`${glass.btnPrimary} w-full py-3 mt-6`}>Devam et</button>
    </Dialog>
  );
}

/** Profildeki rozetler: önce kazanılanlar ve her dizinin sıradaki rozeti, istenirse hepsi. */
export function BadgeCollection({ stats }: { stats: BadgeStats }) {
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState<BadgeDefinition>();
  const upcoming = upcomingBadges(stats);
  const earned = badgeDefinitions.filter((badge) => isEarned(badge, stats));
  const visible = showAll ? badgeDefinitions : [...earned, ...upcoming];
  const next = upcoming[0];
  const progress = selected && badgeProgress(selected, stats);

  return (
    <div className={glass.card}>
      <div className={glass.cardHead}>
        <h2 className={glass.title}>Rozetlerim</h2>
        <span className="text-sm text-muted-foreground">{earned.length} / {badgeDefinitions.length}</span>
      </div>

      {next && (
        <div className="mb-8">
          <p className="mb-2.5 flex items-baseline justify-between gap-4">
            <span className="text-base text-foreground">Sırada {next.title}</span>
            <span className="text-sm text-muted-foreground shrink-0">{badgeRemaining(next, stats)}</span>
          </p>
          <ProgressLine share={badgeProgress(next, stats).share} label={`${next.title} rozetine ilerleme`} />
        </div>
      )}

      <div className="grid grid-cols-4 sm:grid-cols-6 gap-x-2 gap-y-5 -mx-1">
        {visible.map((badge) => {
          const { share } = badgeProgress(badge, stats);
          return (
            <button key={badge.id} type="button" onClick={() => setSelected(badge)} className="flex flex-col items-center gap-2 text-center cursor-pointer">
              <BadgeDisc badge={badge} share={share} />
              <span className={`text-xs leading-tight ${share >= 1 ? 'text-foreground' : 'text-muted-foreground'}`}>
                {badge.title}{share < 1 && <span className="sr-only"> (henüz kazanılmadı)</span>}
              </span>
            </button>
          );
        })}
      </div>
      {earned.length + upcoming.length < badgeDefinitions.length && (
        <button type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className={`${glass.btnQuiet} mt-4 -ml-3 px-3 min-h-11`}>
          {showAll ? 'Daha az göster' : 'Bütün rozetleri göster'}
        </button>
      )}

      {selected && progress && (
        <Dialog label={selected.title} onClose={() => setSelected(undefined)}>
          <BadgeDisc badge={selected} share={progress.share} className="mx-auto !size-24" />
          <h3 className="mt-4 text-2xl font-semibold tracking-tight text-foreground">{selected.title}</h3>
          <p className="mt-1 text-base text-muted-foreground">
            {progress.share >= 1 ? selected.description : selected.category === 'comeback'
              ? 'Ara verirsen üzülme; geri döndüğünde bu rozet seni karşılar.'
              : `${badgeRemaining(selected, stats)}.`}
          </p>
          {progress.share < 1 && selected.category !== 'comeback' && (
            <div className="mt-5">
              <ProgressLine share={progress.share} label="İlerleme" />
              <p className="mt-2 text-sm text-muted-foreground">{progress.value} / {progress.goal}</p>
            </div>
          )}
          <button type="button" autoFocus onClick={() => setSelected(undefined)} className={`${glass.btnSecondary} w-full py-3 mt-6`}>Kapat</button>
        </Dialog>
      )}
    </div>
  );
}
