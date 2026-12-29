'use client';

import { useEffect, useRef } from 'react';

export type CelebrateDetail = { kind: 'task' | 'day' | 'badge'; x?: number; y?: number };
type Piece = { x: number; y: number; vx: number; vy: number; size: number; spin: number; color: string; round: boolean };

/** Kutlamayı başlatır: telefonda kısa bir titreşim ve ekranda kâğıt parçaları. */
export function celebrate(detail: CelebrateDetail) {
  try { navigator.vibrate?.(detail.kind === 'task' ? 15 : [20, 60, 30]); } catch { /* Titreşim isteğe bağlıdır. */ }
  window.dispatchEvent(new CustomEvent('siyer:celebrate', { detail }));
}

const amounts = { task: 16, day: 80, badge: 120 };
const lifetimes = { task: 800, day: 2200, badge: 2600 };

/** Uygulamanın kendi kutlaması; dış dosya yüklemez ve hareket azaltma tercihinde çalışmaz. */
export function Celebration() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let frame = 0;

    const start = (event: Event) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const { kind, x = innerWidth / 2, y = innerHeight / 3 } = (event as CustomEvent<CelebrateDetail>).detail;
      const styles = getComputedStyle(document.documentElement);
      const colors = [styles.getPropertyValue('--primary').trim(), styles.getPropertyValue('--moon').trim(), '#1f9d74', '#e2703a', '#7d6ad6'];
      const ratio = Math.min(devicePixelRatio || 1, 2);
      canvas.width = innerWidth * ratio;
      canvas.height = innerHeight * ratio;
      const small = kind === 'task';
      const pieces = Array.from({ length: amounts[kind] }, (_, index): Piece => {
        const angle = small ? Math.random() * Math.PI * 2 : -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
        const speed = small ? 60 + Math.random() * 90 : 220 + Math.random() * 420;
        return {
          x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          size: small ? 3 + Math.random() * 3 : 5 + Math.random() * 5,
          spin: Math.random() * 6, color: colors[index % colors.length], round: small || index % 3 === 0,
        };
      });
      const gravity = small ? 140 : 620;
      const begun = performance.now();
      cancelAnimationFrame(frame);
      const draw = (now: number) => {
        const elapsed = Math.max(0, now - begun);
        const time = elapsed / 1000;
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, innerWidth, innerHeight);
        if (elapsed >= lifetimes[kind]) return;
        context.globalAlpha = Math.min(1, (1 - elapsed / lifetimes[kind]) * 2);
        for (const piece of pieces) {
          context.save();
          context.translate(piece.x + piece.vx * time, piece.y + piece.vy * time + gravity * time * time / 2);
          context.rotate(piece.spin * (1 + time * 2));
          context.fillStyle = piece.color;
          context.beginPath();
          if (piece.round) context.arc(0, 0, piece.size / 2, 0, Math.PI * 2);
          else context.rect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
          context.fill();
          context.restore();
        }
        frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);
    };

    window.addEventListener('siyer:celebrate', start);
    return () => {
      window.removeEventListener('siyer:celebrate', start);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="fixed inset-0 z-[80] size-full pointer-events-none" />;
}
