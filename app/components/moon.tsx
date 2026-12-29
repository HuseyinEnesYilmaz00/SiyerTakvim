/** Hicri güne göre ayın görünen evresi. Hilalden dolunaya, dolunaydan hilale. */
export function Moon({ day, className = '' }: { day: number; className?: string }) {
  const age = Math.min(Math.max(day, 1), 29);
  const angle = (age / 29.53) * 2 * Math.PI;
  const waxing = angle <= Math.PI;
  const curve = 46 * Math.abs(Math.cos(angle));
  const crescent = Math.cos(angle) > 0;

  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <circle cx="50" cy="50" r="46" fill="var(--moon)" opacity=".16" />
      <path
        d={`M50 4A46 46 0 0 1 50 96A${curve.toFixed(2)} 46 0 0 ${crescent ? 0 : 1} 50 4Z`}
        fill="var(--moon)"
        transform={waxing ? undefined : 'translate(100 0) scale(-1 1)'}
      />
    </svg>
  );
}
