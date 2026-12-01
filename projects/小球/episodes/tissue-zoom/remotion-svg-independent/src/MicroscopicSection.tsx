import {memo} from 'react';
import {at, roundedCell, seeded, trace, type Point} from './geometry';
import {finalClear, residueFloor} from './timeline';

const left = 21.28;
const right = 23.25;
const focus = 22.27;
const floor = (x: number) => residueFloor(x, finalClear);
const focusY = floor(focus);

function layer(top: (x: number) => number, bottom: (x: number) => number) {
  return `M${trace(left, right, .004, top)} L${trace(right, left, .004, bottom)}Z`;
}

function makeGranules() {
  const random = seeded(27747);
  const sample = (x: number, depth: number, r: number, i: number) => {
    const y = floor(x) - depth;
    const height = r * (.53 + random() * .37);
    const angle = (random() - .5) * 54;
    const contour: Point[] = Array.from({length: 9}, (_, j) => {
      const a = (j * 2 * Math.PI) / 9;
      const shape = .82 + random() * .34;
      return [r * shape * Math.cos(a), height * shape * Math.sin(a)];
    });
    return {
      x, y, angle, outline: roundedCell(contour), shade: i % 3,
      rim: `M${at(-r * .69, -height * .24)} Q${at(-r * .42, -height * .92)} ${at(r * .24, -height * .74)}`,
      specks: Array.from({length: 4}, () => ({
        x: (random() - .55) * r * 1.05,
        y: (random() - .5) * height * .9,
        r: r * (.036 + random() * .065),
      })),
    };
  };

  const grains = Array.from({length: 96}, (_, i) => {
    const x = left + random() * (right - left);
    const depth = .028 + .53 * random() ** 1.6;
    return sample(x, depth, (.006 + .024 * random() ** 2), i);
  });
  const aggregate = [
    [22.184, .148, .034], [22.227, .205, .027], [22.247, .103, .028],
    [22.269, .162, .038], [22.318, .135, .026], [22.351, .211, .033],
    [22.331, .069, .024], [22.291, .054, .016], [22.205, .081, .018],
  ].map(([x, depth, r], i) => sample(x, depth, r, i));
  return [...grains, ...aggregate].sort((a, b) => a.y - b.y);
}

function makeFibrousMarks(seed: number, count: number, side: 'film' | 'skin') {
  const random = seeded(seed);
  const marks = ['', '', ''];
  for (let i = 0; i < count; i++) {
    const x = left + random() * (right - left);
    const depth = .012 + (side === 'film' ? -.48 : .46) * random();
    const length = .007 + .074 * random() ** 1.7;
    const flow = (random() - .5) * .022;
    const y = floor(x) + depth;
    const end = floor(x + length) + depth + flow;
    marks[i % 3] += `M${at(x, y)} Q${at(x + length * .54, (y + end) / 2 + flow * .8)} ${at(x + length, end)}`;
  }
  return marks;
}

const granules = makeGranules();
const filmMarks = makeFibrousMarks(1907, 260, 'film');
const skinMarks = makeFibrousMarks(1983, 390, 'skin');

const filmBands = [.043, .095, .18, .32, .49].map((depth, i) => {
  const crest = (x: number) => floor(x) - depth
    + (.019 + i * .007) * Math.sin(x * (14 - i) + i * 1.7)
    + .026 * Math.cos(x * 17 + i * 2);
  return layer(crest, (x) => crest(x) + .024 + i * .009);
});

const skinBands = [.019, .056, .111, .176, .244, .32, .42, .54].map((depth, i) => {
  const crest = (x: number) => floor(x) + depth
    + (.018 + i * .004) * Math.sin(x * (19 - i) + i * .91)
    + .012 * Math.cos(x * 33 + i * .73);
  return {
    shape: layer(crest, (x) => crest(x) + .04 + i * .004),
    edge: `M${trace(left, right, .004, crest)}`,
  };
});

const contactFilm = layer((x) => floor(x) - .064, floor);
const skinOutline = layer(floor, (x) => floor(x) + .72);
const contactLine = `M${trace(left, right, .004, (x) => floor(x) - .009)}`;

export const SkinSection = memo(function SkinSection({opacity}: {opacity: number}) {
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id="micro-skin-mask-gradient" cx={focus} cy={focusY + .18} r=".99" gradientUnits="userSpaceOnUse">
          <stop offset=".46" stopColor="white" />
          <stop offset="1" stopColor="black" />
        </radialGradient>
        <mask id="micro-skin-mask">
          <rect x={left} y={focusY - .63} width={right - left} height="1.95" fill="url(#micro-skin-mask-gradient)" />
        </mask>
        <clipPath id="micro-skin-outline"><path d={skinOutline} /></clipPath>
        <linearGradient id="micro-dermis" gradientUnits="userSpaceOnUse" x1={focus} x2={focus - .04} y1={focusY - .05} y2={focusY + .62}>
          <stop stopColor="#9c4640" /><stop offset=".48" stopColor="#da8a71" /><stop offset="1" stopColor="#b15c54" />
        </linearGradient>
      </defs>
      <g mask="url(#micro-skin-mask)" clipPath="url(#micro-skin-outline)">
        <path d={skinOutline} fill="url(#micro-dermis)" />
        {skinBands.map(({shape, edge}, i) => (
          <g key={i}>
            <path d={shape} fill={i % 2 === 0 ? '#e9a38a' : '#97483e'} opacity={i % 2 === 0 ? '.46' : '.40'} />
            <path d={edge} fill="none" stroke="#ffbb9a" strokeWidth=".0035" opacity=".64" />
          </g>
        ))}
        {skinMarks.map((d, i) => (
          <path key={i} d={d} fill="none" stroke={i === 1 ? '#ffd1af' : '#7d3539'} strokeWidth={.0016 + i * .00055} strokeLinecap="round" opacity=".49" />
        ))}
      </g>
    </g>
  );
});

export function ResidueSection({outline, opacity}: {outline: string; opacity: number}) {
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id="micro-film-outline"><path d={outline} /></clipPath>
        <radialGradient id="micro-film-mask-gradient" cx={focus} cy={focusY - .26} r="1.10" gradientUnits="userSpaceOnUse">
          <stop offset=".46" stopColor="white" />
          <stop offset="1" stopColor="black" />
        </radialGradient>
        <mask id="micro-film-mask">
          <rect x={left} y={focusY - 1.4} width={right - left} height="2.3" fill="url(#micro-film-mask-gradient)" />
        </mask>
        <linearGradient id="micro-film-base" x1={focus - .26} y1={focusY - 1} x2={focus + .05} y2={focusY + .01} gradientUnits="userSpaceOnUse">
          <stop stopColor="#ecb775" /><stop offset=".35" stopColor="#bf7c42" />
          <stop offset=".68" stopColor="#956035" /><stop offset=".92" stopColor="#663b2a" /><stop offset="1" stopColor="#aa6641" />
        </linearGradient>
        {[
          ['#ffe3a7', '#c78c51', '#633827'],
          ['#f8cc8e', '#ac743e', '#512a25'],
          ['#eed7a3', '#b39565', '#644630'],
        ].map(([light, middle, dark], i) => (
          <radialGradient id={`micro-grain-${i}`} key={i} cx=".31" cy=".24" r=".80">
            <stop stopColor={light} /><stop offset=".49" stopColor={middle} /><stop offset="1" stopColor={dark} />
          </radialGradient>
        ))}
      </defs>
      <g mask="url(#micro-film-mask)" clipPath="url(#micro-film-outline)">
        <rect x={left} y={focusY - 1.4} width={right - left} height="2.3" fill="url(#micro-film-base)" />
        <path d={contactFilm} fill="#522627" opacity=".65" />
        {filmBands.map((d, i) => <path key={i} d={d} fill={i % 2 ? '#734833' : '#edbb77'} opacity=".23" />)}
        {filmMarks.map((d, i) => (
          <path key={i} d={d} fill="none" stroke={i === 0 ? '#efc384' : '#4f2922'} strokeWidth={.0018 + i * .00055} strokeLinecap="round" opacity=".36" />
        ))}
        {granules.map(({x, y, angle, outline: shape, rim, shade, specks}, i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${angle})`}>
            <path d={shape} transform="translate(.003 .005)" fill="#4d2c20" opacity=".48" />
            <path d={shape} fill={`url(#micro-grain-${shade})`} stroke="#6b422d" strokeWidth=".0012" />
            <path d={rim} fill="none" stroke="#ffe4ad" strokeWidth=".0018" strokeLinecap="round" opacity=".67" />
            {specks.map((p, j) => <circle key={j} cx={p.x} cy={p.y} r={p.r} fill={j % 2 ? '#fff0b8' : '#693b26'} opacity=".40" />)}
          </g>
        ))}
        <path d={contactLine} fill="none" stroke="#f2b879" strokeWidth=".0036" opacity=".69" />
      </g>
    </g>
  );
}
