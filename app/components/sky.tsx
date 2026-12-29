import type { ReactNode } from 'react';

/** Sekiz köşeli yıldız (hatem): iç içe iki kareden kurulan geleneksel örgü. */
function Lattice() {
  return (
    <svg className="sky-lattice" aria-hidden="true">
      <defs>
        <pattern id="hatem" width="96" height="96" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#fff" strokeWidth="1">
            <path d="M27.8 27.8H68.2V68.2H27.8Z" />
            <path d="M48 19.4 76.6 48 48 76.6 19.4 48Z" />
            <path d="M48 0V19.4M48 76.6V96M0 48H19.4M76.6 48H96M0 0 27.8 27.8M68.2 68.2 96 96M96 0 68.2 27.8M27.8 68.2 0 96" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#hatem)" />
    </svg>
  );
}

const stars = [
  [6, 22, 1.6], [13, 58, 1.1], [19, 12, 1.2], [24, 40, 1.8], [31, 66, 1], [36, 20, 1.3], [43, 8, 1],
  [58, 14, 1.5], [64, 48, 1.1], [69, 26, 1.8], [76, 62, 1.2], [82, 18, 1.1], [88, 44, 1.6], [94, 28, 1.2],
] as const;

const minaret = (x: number, top: number, w: number) =>
  `M${x - w} 160V${top + 34}H${x - w - 2}V${top + 30}H${x - w}V${top + 14}L${x} ${top}L${x + w} ${top + 14}V${top + 30}H${x + w + 2}V${top + 34}H${x + w}V160Z`;
const dome = (x: number, y: number, r: number, h = r) => `M${x - r} ${y}C${x - r} ${y - h * 0.8} ${x - r * 0.4} ${y - h} ${x} ${y - h * 1.12}C${x + r * 0.4} ${y - h} ${x + r} ${y - h * 0.8} ${x + r} ${y}V160H${x - r}Z`;

/** Ufuktaki cami silüeti. Sayfa zemini buradan başlar. */
function Skyline() {
  return (
    <svg className="sky-line" viewBox="0 0 1440 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path
        opacity=".38"
        d={`M0 160V118Q120 96 250 112T470 104T720 112T980 102T1200 112T1440 104V160Z${dome(330, 104, 26)}${dome(1112, 104, 28)}${minaret(292, 58, 3)}${minaret(1152, 56, 3)}${dome(452, 110, 17)}${dome(1002, 108, 18)}`}
      />
      <path
        d={[
          'M0 160V146Q180 132 360 142T720 146T1080 142T1440 146V160Z',
          dome(720, 88, 54, 48), 'M662 86H778V160H662Z', 'M719 14H721V38H719Z',
          dome(648, 114, 32, 28), dome(792, 114, 32, 28),
          dome(604, 132, 18), dome(836, 132, 18), dome(570, 138, 13), dome(870, 138, 13),
          minaret(588, 26, 4.5), minaret(852, 26, 4.5), minaret(536, 62, 3.5), minaret(904, 62, 3.5),
          dome(470, 142, 14), dome(972, 142, 14), dome(420, 144, 10), dome(1020, 144, 10),
          dome(200, 142, 20), minaret(170, 92, 3), dome(1240, 142, 20), minaret(1270, 92, 3),
        ].join('')}
      />
      <path d="M724.5 4.5A7 7 0 1 0 724.5 15.5A5.6 5.6 0 1 1 724.5 4.5Z" />
    </svg>
  );
}

/** Her sayfanın üstündeki gökyüzü. Rengi günün saatine göre değişir. */
export function Sky({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <header className="sky">
      <Lattice />
      <div className="sky-stars" aria-hidden="true">
        {stars.map(([x, y, size]) => (
          <i key={x} style={{ left: `${x}%`, top: `${y}%`, width: size * 2, height: size * 2, animationDelay: `${(x % 7) * -0.9}s` }} />
        ))}
      </div>
      <div className={`sky-content ${className}`}>{children}</div>
      <Skyline />
    </header>
  );
}
