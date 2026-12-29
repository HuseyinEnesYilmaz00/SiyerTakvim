import type { ReactNode } from 'react';
import type { Skyline as SkylineName } from '@/lib/skyline';

/* Çizimlerin hepsi bu uygulama için yapıldı. Ufuk çizgisi y=144, telefonda x=370–1070 arası görünür. */

const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const dome = (x: number, y: number, r: number, h: number) =>
  `M${x - r} ${y}C${x - r} ${y - h * 0.62} ${x - r * 0.5} ${y - h * 0.94} ${x} ${y - h}C${x + r * 0.5} ${y - h * 0.94} ${x + r} ${y - h * 0.62} ${x + r} ${y}Z`;
const finial = (x: number, y: number, h = 8) => `M${x - 0.6} ${y}V${y - h}h1.2V${y}Z`;
/** İçi boş kemer; evenodd ile gövdeden oyulur. */
const arch = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${-h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w / 2}Z`;
const arcade = (x: number, y: number, w: number, h: number, step: number, count: number) =>
  Array.from({ length: count }, (_, i) => arch(x + i * step, y, w, h)).join('');
const cypress = (x: number, y: number, h: number) =>
  `M${x} ${y - h}C${x + h * 0.16} ${y - h * 0.55} ${x + h * 0.14} ${y - h * 0.1} ${x + 1} ${y - 2}V${y + 4}H${x - 1}V${y - 2}C${x - h * 0.14} ${y - h * 0.1} ${x - h * 0.16} ${y - h * 0.55} ${x} ${y - h}Z`;
const house = (x: number, y: number, w: number, roof = 5) => `M${x} 146V${y}L${x + w / 2} ${y - roof}L${x + w} ${y}V146Z`;
const gull = (x: number, y: number, s: number) => `M${x - s} ${y - s * 0.35}Q${x - s * 0.45} ${y - s * 0.6} ${x} ${y}Q${x + s * 0.45} ${y - s * 0.6} ${x + s} ${y - s * 0.35}`;

/** Osmanlı minaresi: ince gövde, tek şerefe, sivri külah. */
const pencil = (x: number, top: number, bottom: number, w = 1.6) =>
  `M${x - w} ${bottom}V${top + 13}L${x} ${top}L${x + w} ${top + 13}V${bottom}Z${box(x - w - 1.2, top + 19, 2 * w + 2.4, 1.6)}`;

function Istanbul() {
  const hangers = Array.from({ length: 13 }, (_, i) => {
    const x = 836 + i * 13;
    const t = (x - 914) / 94;
    return `M${x} ${(67 + 47.5 * (1 - t * t)).toFixed(1)}V118`;
  }).join('');
  return <>
    <g className="far">
      <path d="M0 160V134Q110 116 240 126T470 132T640 122T820 138T1010 134T1200 116T1440 128V160Z" />
      <path d={`${dome(618, 118, 13, 13)}${box(603, 117, 30, 14)}${dome(601, 124, 6, 6)}${dome(635, 124, 6, 6)}${finial(618, 106, 5)}${pencil(594, 88, 130, 1.1)}${pencil(642, 88, 130, 1.1)}${pencil(585, 98, 130, 1)}${pencil(651, 98, 130, 1)}`} />
      <path d={`${box(1146, 84, 12, 40)}${box(1164, 66, 10, 56)}${box(1180, 92, 14, 30)}M1202 122V74L1213 66V122Z${box(1222, 88, 11, 34)}${box(1240, 100, 14, 22)}`} />
      <path d={`M322 130L324 60H328L330 130Z${dome(326, 66, 7, 9)}M319 66h14l-3 7h-8Z${finial(326, 58, 20)}`} />
    </g>
    <g className="near">
      <path d="M0 160V147Q200 138 380 140Q500 136 556 146H1130Q1240 140 1440 142V160Z" />
      <path fillRule="evenodd" d={`${box(96, 104, 178, 42)}${arcade(102, 146, 10, 18, 17, 10)}${arcade(103, 121, 8, 12, 17, 10)}`} />
      <path d={[house(398, 130, 16), house(415, 124, 14), house(430, 129, 18), house(492, 126, 16), house(509, 131, 15), house(525, 135, 17, 4), house(376, 135, 20, 4)].join('')} />
      {/* Galata Kulesi */}
      <path fillRule="evenodd" d={`M458 146V88H484V146Z${box(455, 84, 32, 5)}M459 84V72H483V84ZM456 72L471 42L486 72Z${finial(471, 44, 9)}${arcade(461.5, 82, 3, 7, 5.3, 4)}${arch(469, 112, 4, 8)}${arch(469, 130, 4, 8)}`} />
      {/* Kız Kulesi */}
      <path fillRule="evenodd" d={`M694 147Q716 139 744 147Z${box(702, 134, 32, 10)}M702 134L707 129H729L734 134Z${box(713, 112, 11, 20)}${box(711, 110, 15, 2.4)}${box(714.5, 103, 8, 8)}${dome(718.5, 103, 5.5, 8)}${finial(718.5, 96, 12)}M719 84l8 2.4l-8 2.4Z${arch(717, 126, 3, 7)}`} />
      {/* Vapur */}
      <path d="M842 146L838 140H884L878 146ZM846 140V136H876V140ZM852 136V132H868V136ZM858 132V126H862V132Z" />
      <path d="M1070 160V147Q1160 136 1300 140V160Z" />
    </g>
    <g className="near line">
      <path strokeWidth="2.4" d="M820 146V66M826 146V66M1002 146V66M1008 146V66M820 74H826M820 96H826M1002 74H1008M1002 96H1008" />
      <path strokeWidth="1.8" d="M744 124Q914 112 1086 124" />
      <path strokeWidth="1.1" d="M748 124L823 67Q914 162 1005 67L1082 124" />
      <path strokeWidth=".5" d={hangers} />
      <path strokeWidth="1.3" d={`${gull(566, 46, 9)}${gull(590, 58, 6)}${gull(778, 40, 7)}${gull(260, 60, 8)}${gull(1120, 44, 8)}`} />
    </g>
  </>;
}

/** Mescid-i Nebevî minaresi: kademeli gövde, üç şerefe, hilal. */
const nebevi = (x: number, top: number, s = 1) => [
  box(x - 4.4 * s, top + 74 * s, 8.8 * s, 146 - top - 74 * s),
  box(x - 6 * s, top + 72 * s, 12 * s, 2.6 * s),
  box(x - 3.4 * s, top + 42 * s, 6.8 * s, 31 * s),
  box(x - 5 * s, top + 40 * s, 10 * s, 2.4 * s),
  box(x - 2.4 * s, top + 20 * s, 4.8 * s, 21 * s),
  box(x - 3.8 * s, top + 18.5 * s, 7.6 * s, 2 * s),
  `M${x - 1.7 * s} ${top + 19 * s}V${top + 11 * s}L${x} ${top}L${x + 1.7 * s} ${top + 11 * s}V${top + 19 * s}Z`,
].join('');
const umbrella = (x: number, y: number, w: number) =>
  `M${x - 0.8} 146V${y + 9}Q${x - w * 0.2} ${y + 3} ${x - w / 2} ${y}H${x + w / 2}Q${x + w * 0.2} ${y + 3} ${x + 0.8} ${y + 9}V146Z`;
function Palm({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <g className="line" transform={`translate(${x} ${y}) scale(${s})`}>
    <path strokeWidth="2" d={`M0 0Q2.5 ${(146 - y) / s / 2} 0 ${(146 - y) / s}`} />
    <path strokeWidth="1.7" d="M0 0Q-8-9-18 1M0 0Q-7-3-13 9M0 0Q8-9 18 1M0 0Q7-3 13 9M0 0Q-4-12-11-12M0 0Q4-12 11-12" />
  </g>;
}

function Medine() {
  return <>
    <g className="far">
      <path d="M0 160V124L70 112L118 117L190 101L236 106L300 94L372 108L430 103L520 118L610 112L700 122L800 115L880 119L968 106L1020 110L1104 92L1160 98L1224 88L1310 104L1360 100L1440 112V160Z" />
    </g>
    <g className="near">
      <path d="M0 160V148Q360 142 720 146T1440 146V160Z" />
      <path fillRule="evenodd" d={`${box(572, 124, 330, 24)}${box(570, 122, 334, 2.4)}${arcade(580, 148, 9, 17, 14, 23)}`} />
      <path d={[dome(610, 122, 9, 8), dome(634, 122, 9, 8), dome(658, 122, 9, 8), dome(842, 122, 9, 8), dome(866, 122, 9, 8)].join('')} />
      <path d={`${nebevi(572, 44, .92)}${nebevi(902, 44, .92)}${nebevi(690, 62, .74)}${nebevi(1052, 70, .66)}${nebevi(414, 70, .66)}`} />
      <path d={[umbrella(462, 122, 34), umbrella(500, 122, 34), umbrella(538, 122, 34), umbrella(938, 122, 34), umbrella(976, 122, 34), umbrella(1014, 122, 34)].join('')} />
      <path d={`${box(744, 106, 48, 18)}${box(741, 104, 54, 2.6)}`} />
      <path fillRule="evenodd" d={`${box(748, 95, 40, 10)}${arcade(751, 104, 3, 6, 6.2, 6)}`} />
    </g>
    {/* Kubbe-i Hadrâ */}
    <path className="green" d={`${dome(768, 95, 22, 33)}${finial(768, 64, 12)}`} />
    <g className="near">
      <Palm x={376} y={112} s={.9} /><Palm x={1092} y={108} /><Palm x={250} y={106} s={1.05} /><Palm x={286} y={118} s={.8} /><Palm x={1210} y={110} /><Palm x={1246} y={122} s={.72} /><Palm x={110} y={120} s={.8} /><Palm x={1360} y={118} s={.85} />
    </g>
  </>;
}

const battlement = (from: number, to: number, y: number) => {
  let path = `M${from} 160V${y}`;
  for (let x = from; x < to; x += 12) path += `h6v-3.4h6v3.4`;
  return `${path}V160Z`;
};

function Aksa() {
  return <>
    <g className="far">
      <path d="M0 160V132Q160 118 330 124T610 110T860 104T1080 114T1260 112T1440 126V160Z" />
      <path d={`${box(927, 68, 7, 40)}M925 69L930.5 56L936 69Z`} />
      <path d={[cypress(960, 106, 18), cypress(970, 107, 14), cypress(470, 118, 16), cypress(480, 118, 20)].join('')} />
      <path d={`${box(250, 112, 22, 14)}${box(280, 106, 14, 18)}${dome(287, 106, 6, 6)}${box(1160, 98, 20, 16)}${box(1186, 104, 26, 10)}`} />
    </g>
    <g className="near">
      <path d={battlement(0, 1440, 147)} />
      {/* Kubbetü's-Sahra */}
      <path d={`${box(618, 142, 204, 6)}`} />
      <path fillRule="evenodd" d={`M648 142V114L656 112H784L792 114V142Z${arcade(655, 138, 9, 17, 15.2, 2)}${arcade(689, 138, 10, 18, 17.3, 4)}${arcade(761, 138, 9, 17, 15.2, 2)}`} />
      <path fillRule="evenodd" d={`${box(684, 95, 72, 17)}${arcade(689, 109, 4, 9, 9.7, 7)}`} />
      {/* Kemerler */}
      <path fillRule="evenodd" d={`${box(830, 124, 46, 20)}${box(828, 122, 50, 2.6)}${arcade(834, 144, 10, 16, 14, 3)}`} />
      <path fillRule="evenodd" d={`${box(566, 124, 46, 20)}${box(564, 122, 50, 2.6)}${arcade(570, 144, 10, 16, 14, 3)}`} />
      {/* Kıble Mescidi */}
      <path fillRule="evenodd" d={`M920 147V126H948L966 116L984 126H1046V147Z${arcade(926, 147, 8, 14, 13.5, 2)}${arch(960, 147, 12, 20)}${arcade(987, 147, 8, 14, 13.5, 4)}`} />
      <path d={`${box(1006, 118, 26, 8)}${dome(1019, 118, 13, 16)}${finial(1019, 103, 8)}`} />
      {/* Minare */}
      <path fillRule="evenodd" d={`${box(505, 84, 13, 63)}${box(502, 80, 19, 4)}${box(506.5, 68, 10, 12)}${dome(511.5, 68, 5.5, 8)}${finial(511.5, 61, 8)}${arch(509, 98, 5, 9)}${arch(509, 118, 5, 9)}`} />
      <path d={[cypress(540, 144, 34), cypress(552, 144, 26), cypress(893, 145, 36), cypress(906, 145, 28), cypress(440, 146, 28), cypress(426, 146, 20), cypress(1072, 146, 30), cypress(1086, 146, 22), cypress(330, 146, 26), cypress(1200, 146, 30), cypress(1214, 146, 22), cypress(190, 146, 24)].join('')} />
    </g>
    <path className="gold" d={`${dome(720, 95, 34, 39)}${finial(720, 58, 12)}`} />
  </>;
}

const drawings: Record<Exclude<SkylineName, 'yok'>, () => ReactNode> = { istanbul: Istanbul, medine: Medine, aksa: Aksa };

/** Tek bir silüet; `crop` verilirse ayarlardaki küçük önizleme için ortası alınır. */
export function SkylineArt({ name, crop, className = '' }: { name: Exclude<SkylineName, 'yok'>; crop?: boolean; className?: string }) {
  const Drawing = drawings[name];
  return (
    <svg className={`skyline ${className}`} viewBox={crop ? { istanbul: '690 24 320 136', medine: '600 24 320 136', aksa: '560 24 320 136' }[name] : '0 0 1440 160'} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <Drawing />
    </svg>
  );
}
