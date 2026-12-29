import { useId } from 'react';

const craters = [[34, 34, 8], [58, 26, 5], [64, 52, 10], [40, 62, 6], [54, 76, 5], [26, 52, 4], [74, 36, 4]] as const;

/** Hicri güne göre ayın görünen evresi. Hilalden dolunaya, dolunaydan hilale. */
export function Moon({ day, progress, className = '' }: {
  day: number;
  /** 0–1 arası; verilirse ayın çevresinde günün ilerleme halkası çizilir. */
  progress?: number;
  className?: string;
}) {
  const id = useId();
  const age = Math.min(Math.max(day, 1), 29);
  const angle = (age / 29.53) * 2 * Math.PI;
  const waxing = angle <= Math.PI;
  const curve = 46 * Math.abs(Math.cos(angle));
  const crescent = Math.cos(angle) > 0;
  const ring = progress !== undefined;

  return (
    <svg viewBox={ring ? '-14 -14 128 128' : '0 0 100 100'} aria-hidden="true" className={`moon ${className}`}>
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
      {ring && <>
        <circle cx="50" cy="50" r="60" fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="3" />
        {progress > 0 && <circle
          className="moon-ring" cx="50" cy="50" r="60" fill="none" stroke="#f6cf7a" strokeWidth="4" strokeLinecap="round"
          pathLength="100" strokeDasharray={`${progress * 100} 100`} transform="rotate(-90 50 50)"
        />}
      </>}
      <circle cx="50" cy="50" r="46" fill="#fff" fillOpacity=".12" />
      <g clipPath={`url(#${id}c)`}>
        <circle cx="50" cy="50" r="46" fill={`url(#${id}l)`} />
        {craters.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#c99a4b" fillOpacity=".2" />)}
      </g>
    </svg>
  );
}
