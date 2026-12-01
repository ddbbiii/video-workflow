import {memo} from 'react';
import {at, cells, roundedCell, seeded, trace, type Point} from './geometry';
import {hill, skinY} from './timeline';

const rim = [
  trace(-1200, -66, 5, skinY),
  trace(-66, 2, 1, skinY),
  trace(2, 46, 0.16, skinY),
  trace(46, 80, 1, skinY),
  trace(80, 1200, 5, skinY),
].join(' L');
const outline = `M${rim} L1200 1200 H-1200 Z`;
const foldY = skinY(22.26);
const tones = ['#9b4a41', '#b9604c', '#c36a54', '#ce795d', '#d47f62', '#dc8a6b', '#e49777', '#ebaa8e'];

function atlas(size: 'body' | 'surface' | 'detail') {
  const params = {
    body: {columns: 18, rows: 9, origin: -474, top: -12, dx: 52, dy: 22, seed: 1958, width: 0.7},
    surface: {columns: 19, rows: 10, origin: -108, top: -4, dx: 13, dy: 6, seed: 1908, width: 0.25},
    detail: {columns: 22, rows: 18, origin: 3, top: -0.7, dx: 1.65, dy: 0.94, seed: 8204, width: 0.038},
  }[size];
  const {columns, rows, origin, top, dx, dy, seed, width} = params;
  const random = seeded(seed + 13);
  const map = ([u, v]: Point): Point => {
    const x = origin + dx * (u + 0.13 * v + 0.25 * Math.sin(v * 0.7 + u * 0.3));
    const y = top + skinY(x) + dy * (v + 0.45 * Math.sin(u * 0.56 + v * 0.36));
    return [x, y];
  };
  return cells(columns, rows, seed).map(({shape, site, tone}) => {
    const drawn = shape.map(map);
    const [x, y] = map(site);
    const inset = (factor: number, up: number) => roundedCell(drawn.map(([px, py]) =>
      [x + (px - x) * factor, y + (py - y) * factor - up]));
    const marks = Array.from({length: size === 'detail' ? 6 : 3}, () => {
      const a = x + (random() - 0.6) * dx * 0.53;
      const b = y + (random() - 0.5) * dy * 0.6;
      const span = dx * (0.11 + random() * 0.25);
      const bend = dy * (0.14 + random() * 0.2);
      return `M${at(a, b)} q${at(span * 0.6, -bend)} ${at(span, -bend * 0.7)}`;
    }).join('');
    return {d: inset(0.95, 0), edge: inset(0.84, 0.05 * dy), marks, tone: tones[Math.floor(tone * tones.length)], width};
  });
}

const bodyCells = atlas('body');
const surfaceCells = atlas('surface');
const detailCells = atlas('detail');

const SkinCells = memo(({items}: {items: ReturnType<typeof atlas>}) => (
  <>
    {items.map((cell, i) => (
      <g key={i}>
        <path d={cell.d} fill={cell.tone} fillOpacity=".72" stroke="#722b37" strokeOpacity=".49" strokeWidth={cell.width} />
        <path d={cell.edge} fill="none" stroke="#ffe2b1" strokeOpacity=".33" strokeWidth={cell.width} />
        <path d={cell.marks} fill="none" stroke={i % 3 === 0 ? '#782f35' : '#ffe5ce'} strokeOpacity=".35" strokeLinecap="round" strokeWidth={cell.width * 0.52} />
      </g>
    ))}
  </>
));

function creases() {
  const random = seeded(699);
  return Array.from({length: 17}, (_, i) => {
    const x = -105 + i * 12.5 + (random() - 0.5) * 11;
    const y = skinY(x) + 2 + random() * 6;
    const dx = 10 + random() * 16;
    const dy = 11 + random() * 19;
    return `M${at(x, y)} c${at(dx * 0.28, dy * 0.09)} ${at(dx * 0.1, dy * 0.52)} ${at(dx * 0.49, dy * 0.72)}
      s${at(dx * 0.21, dy * 0.42)} ${at(dx * 0.51, dy * 0.67)}
      M${at(x + dx * 0.49, y + dy * 0.72)} q${at(dx * 0.42, dy * 0.16)} ${at(dx * 0.82, dy * 0.08)}`;
  });
}

const folds = creases();

export const Skin = memo(function Skin({body, surface, detail}: {body: number; surface: number; detail: number}) {
  return (
    <>
      <defs>
        <clipPath id="skin-cut"><path d={outline} /></clipPath>
        <linearGradient id="skin-depth" x1="0" y1="-115" x2="90" y2="480" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fcb994" />
          <stop offset=".26" stopColor="#df8468" />
          <stop offset=".57" stopColor="#aa4c4a" />
          <stop offset="1" stopColor="#5f2836" />
        </linearGradient>
        <radialGradient id="skin-light">
          <stop stopColor="#ffd4aa" stopOpacity=".56" />
          <stop offset="1" stopColor="#f6aa85" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="skin-valley" x1="0" x2="1">
          <stop stopColor="#71333b" stopOpacity="0" />
          <stop offset=".55" stopColor="#71333b" stopOpacity=".48" />
          <stop offset="1" stopColor="#71333b" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="surface-mask" gradientUnits="userSpaceOnUse" cx="24" cy={foldY} r="114" gradientTransform={`matrix(1 0 0 .52 0 ${foldY * .48})`}>
          <stop offset=".4" stopColor="white" />
          <stop offset="1" stopColor="black" />
        </radialGradient>
        <radialGradient id="detail-mask" gradientUnits="userSpaceOnUse" cx="22" cy={foldY + 3} r="19" gradientTransform={`matrix(1 0 0 .6 0 ${(foldY + 3) * .4})`}>
          <stop offset=".38" stopColor="white" />
          <stop offset="1" stopColor="black" />
        </radialGradient>
        <mask id="skin-surface"><rect x="-140" y="-45" width="330" height="154" fill="url(#surface-mask)" /></mask>
        <mask id="skin-detail"><rect x="-10" y={foldY - 20} width="68" height="43" fill="url(#detail-mask)" /></mask>
        <pattern id="skin-grain" width="62" height="62" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
          <path d="M4 7h1 M13 38h1 M17 44h1 M21 20h1 M27 2h1 M30 27h1 M39 14h1 M58 26h1 M51 40h1 M40 45h1 M38 55h1 M5 55h1 M56 59h1 M20 54h1" stroke="#7d3a35" strokeWidth="1.1" strokeLinecap="round" opacity=".48" />
          <path d="M6 30l2-1 M10 9l2-1 M25 39l2-1 M32 46l2-1 M48 16l2-1 M53 51l2-1 M13 49l2-1 M36 4l2-1 M55 33l2-1" stroke="#ffe0b9" strokeLinecap="round" opacity=".38" />
        </pattern>
      </defs>
      <path d={outline} fill="url(#skin-depth)" />
      <g clipPath="url(#skin-cut)">
        <g opacity={1 - surface * 0.9}>
          <ellipse cx="-165" cy="-94" rx="174" ry="232" fill="url(#skin-light)" />
          <ellipse cx="165" cy="-94" rx="174" ry="232" fill="url(#skin-light)" />
          <path d="M-306-12C-216-2-185 35-155 38S-88 8-31 40C-81 45-120 78-161 130S-258 252-325 428C-291 288-255 184-210 114S-174 63-202 55-265 25-306-12Z" fill="#66303a" opacity=".16" />
          <path d="M-270-185C-224-222-154-235-105-212C-150-222-210-193-237-158Z M96-212C153-240 226-214 269-170C221-203 164-219 96-212Z" fill="#fff0cb" opacity=".13" />
          <path d="M-9 58C-16 106-4 148-8 197C-15 266-5 325 0 418C8 325 18 264 9 196C3 146 15 105 8 58Z" fill="#642f3b" opacity=".43" />
          <path d="M-15 65C-19 112-10 153-13 193M15 65C19 112 10 153 13 193" fill="none" stroke="#f5bf9b" strokeWidth="3.1" strokeLinecap="round" opacity=".44" />
          <path d="M-190 82C-150 93-131 74-96 57M-209 118C-167 119-135 91-108 84M155 69C187 57 210 65 239 84M170 104C202 85 225 98 255 122" fill="none" stroke="#ffd9a4" strokeWidth="2.3" strokeLinecap="round" opacity=".25" />
          <path d="M-276-5C-221 15-201 47-169 54C-128 63-108 25-57 41S-32 59-5 61 M5 61C33 57 48 39 80 39S137 64 169 54C203 42 225 17 276-5" fill="none" stroke="#6f2837" strokeWidth="1.7" opacity=".40" />
          <path d="M206-14C251-68 349-48 406-9M225 8C258-34 329-41 376-14M-424-14C-390-32-324-33-301-13" fill="none" stroke="#ffe0b6" strokeWidth="1.6" opacity=".28" strokeLinecap="round" />
          <rect x="-1120" y="-170" width="2240" height="1150" fill="url(#skin-grain)" opacity=".85" />
        </g>
        {body > 0 && <g opacity={body * 0.46}><SkinCells items={bodyCells} /></g>}
        {surface > 0 && (
          <g mask="url(#skin-surface)" opacity={surface * (1 - detail * 0.72)}>
            <SkinCells items={surfaceCells} />
            {folds.map((d, i) => (
              <g key={i} fill="none" strokeLinecap="round">
                <path d={d} transform="translate(.35 .5)" stroke="#ffe2b7" strokeWidth="1.3" opacity=".35" />
                <path d={d} stroke="#76333b" strokeWidth="1.05" opacity=".50" />
                <path d={d} transform="translate(-.2 -.18)" stroke="#79333a" strokeWidth=".38" opacity=".66" />
              </g>
            ))}
          </g>
        )}
        {detail > 0 && (
          <g mask="url(#skin-detail)" opacity={detail}>
            <SkinCells items={detailCells} />
            {[17.1, 22.2, 28].map((x, i) => {
              const y = skinY(x);
              return <ellipse key={x} cx={x + 0.15} cy={y + 1.6} rx={i === 1 ? 1.45 : 0.85} ry="2.6" transform={`rotate(-17 ${x} ${y})`} fill="url(#skin-valley)" />;
            })}
            <path d="M21.14 8.69 C21.40 9.71 21.18 10.27 21.71 10.90 S22.63 11.64 22.58 12.14 22.16 13.36 22.41 14.20 M22.54 11.99 C23.03 11.94 23.66 12.22 24.39 12.71" transform={`translate(0 ${foldY - 8.5})`} fill="none" stroke="#75303e" strokeWidth=".065" opacity=".57" strokeLinecap="round" />
          </g>
        )}
        <path d={`M${rim}`} transform="translate(0 .85)" fill="none" stroke="#ffdab0" strokeWidth="3.9" opacity={0.43 * (1 - surface)} />
        {surface > 0 && <path d={`M${rim}`} fill="none" stroke="#f7bb90" strokeWidth=".26" opacity={surface * (1 - detail * 0.74) * 0.72} />}
        {detail > 0 && <path d={`M${trace(4, 39, .105, x => skinY(x) + 0.06 + 0.038 * hill(x, 22.2, 1.3))}`} fill="none" stroke="#ffc69b" strokeWidth=".075" opacity={detail * 0.83} />}
      </g>
    </>
  );
});
