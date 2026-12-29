import type { ReactNode } from 'react';
import { SkylineArt } from './skyline';

const stars = [
  [6, 22, 1.6], [13, 48, 1.1], [19, 12, 1.2], [31, 30, 1], [36, 14, 1.3], [58, 9, 1.5],
  [69, 26, 1.8], [76, 50, 1.2], [82, 18, 1.1], [88, 40, 1.6], [94, 24, 1.2],
] as const;

/**
 * Her sayfanın üstündeki ferah gökyüzü. Rengi günün saatine göre değişir, aşağıda sayfaya karışır.
 * Silüetlerin hepsi basılır; hangisinin görüneceğini <html data-skyline> belirler, böylece ilk açılışta sıçrama olmaz.
 */
export function Sky({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <header className="sky">
      <div className="sky-stars" aria-hidden="true">
        {stars.map(([x, y, size]) => (
          <i key={x} style={{ left: `${x}%`, top: `${y}%`, width: size * 2, height: size * 2, animationDelay: `${(x % 7) * -0.9}s` }} />
        ))}
      </div>
      <div className={`sky-content ${className}`}>{children}</div>
      <div className="sky-line">
        <SkylineArt name="istanbul" className="is-istanbul" />
        <SkylineArt name="medine" className="is-medine" />
        <SkylineArt name="aksa" className="is-aksa" />
      </div>
    </header>
  );
}
