import { useId } from 'react';

const craters = [[34, 34, 8], [58, 26, 5], [64, 52, 10], [40, 62, 6], [54, 76, 5], [26, 52, 4], [74, 36, 4]] as const;

/** Hicri güne göre ayın görünen evresi. Hilalden dolunaya, dolunaydan hilale. */
export function Moon({ day, className = '' }: { day: number; className?: string }) {
  const id = useId();
  const age = Math.min(Math.max(day, 1), 29);
  const angle = (age / 29.53) * 2 * Math.PI;
  const waxing = angle <= Math.PI;
  const curve = 46 * Math.abs(Math.cos(angle));
  const crescent = Math.cos(angle) > 0;

  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id={`${id}l`} cx="40%" cy="35%" r="75%">
          <stop offset="0" stopColor="#fffaf0" /><stop offset=".6" stopColor="#f8e3b4" /><stop offset="1" stopColor="#e2b968" />
        </radialGradient>
        <clipPath id={`${id}c`}>
          <path
            d={`M50 4A46 46 0 0 1 50 96A${curve.toFixed(2)} 46 0 0 ${crescent ? 0 : 1} 50 4Z`}
            transform={waxing ? undefined : 'translate(100 0) scale(-1 1)'}
          />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="46" fill="currentColor" fillOpacity=".14" />
      <g clipPath={`url(#${id}c)`}>
        <circle cx="50" cy="50" r="46" fill={`url(#${id}l)`} />
        {craters.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#c99a4b" fillOpacity=".2" />)}
      </g>
    </svg>
  );
}
