import {at, seeded, trace} from './geometry';
import {contactX, ease, finalClear, residueFloor} from './timeline';

type Sphere = {x: number; y: number; r: number; tone: number};
const floor = (x: number) => residueFloor(x, finalClear);
const pitch = .0108;
const left = contactX - 23 * pitch;
const right = contactX + 23 * pitch;
const span = .62;
const originY = floor(contactX);
const unit = 10000;
const localX = (x: number) => (x - contactX) * unit;
const localY = (y: number) => (y - originY) * unit;

const palettes = {
  skin: [
    ['#ffd5b9', '#d48b7d', '#a6555b', '#602b43'],
    ['#ffe6cf', '#df9b8e', '#ac5c68', '#6f3b52'],
    ['#ffcbb3', '#c57976', '#924456', '#57273d'],
  ],
  film: [
    ['#fff1bb', '#df9b41', '#a86026', '#683021'],
    ['#fff2d3', '#e9b561', '#b57a36', '#684021'],
    ['#ffe7ac', '#cc8b47', '#99512a', '#542521'],
  ],
} as const;

function makeSkin() {
  const random = seeded(51072);
  return Array.from({length: 18}, (_, row) =>
    Array.from({length: 46}, (_, col) => {
      const x = left + pitch * (col + (row % 2 ? 1 : .5)) + (row > 0 ? (random() - .5) * .0022 : 0);
      const y = floor(x) + .0043 + row * .009 + (random() - .5) * .0018;
      const r = .0059 + random() * .0012;
      return {x, y, r, tone: col % 11 === 0 ? 2 : Math.floor(random() * 3)};
    }));
}

const skin = makeSkin();

// Place the focal amber beads tangent to two adjacent skin beads.
function nestled(a: Sphere, b: Sphere, r: number, tone: number): Sphere {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const ra = a.r + r;
  const rb = b.r + r;
  const along = (ra * ra - rb * rb + d * d) / (2 * d);
  const height = Math.sqrt(ra * ra - along * along);
  return {x: a.x + (along * dx + height * dy) / d, y: a.y + (along * dy - height * dx) / d, r, tone};
}

function makeResidue() {
  const random = seeded(14829);
  return Array.from({length: 17}, (_, row) =>
    Array.from({length: 40}, (_, col) => {
      const x = left + pitch * 1.18 * (col + (row % 2 ? .5 : 0)) + (random() - .5) * .006;
      const y = floor(x) - .026 - row * .012 + (random() - .5) * .009;
      const r = .0033 + random() * .00365;
      return {x, y, r, tone: Math.floor(random() * 3)};
    }));
}

const residue = makeResidue();
const contact = [
  nestled(skin[0][20], skin[0][21], .0048, 2),
  nestled(skin[0][22], skin[0][23], .0071, 0),
  nestled(skin[0][24], skin[0][25], .0050, 1),
];

const boundary = (start: number, end: number, depth: number) =>
  trace(localX(start), localX(end), 20, (x) => localY(floor(contactX + x / unit) + depth));
const backdrop = (top: number, bottom: number) =>
  `M${boundary(left, right, top)} L${boundary(right, left, bottom)}Z`;
const bedding = backdrop(0, span);
const amberMatrix = backdrop(-span, 0);

function Bead({sphere, kind, depth}: {sphere: Sphere; kind: keyof typeof palettes; depth: number}) {
  const {x, y, r, tone} = sphere;
  return (
    <g transform={`translate(${at(localX(x), localY(y))}) scale(${r * unit})`}>
      <circle cx=".09" cy=".16" r="1.025" fill={palettes[kind][tone][3]} fillOpacity={depth * .59} />
      <circle r="1" fill={`url(#molecular-${kind}-${tone})`} fillOpacity={depth} />
      <path d="M-.66 .53 Q-.35 .9 .17 .89" fill="none" stroke={palettes[kind][tone][1]}
        strokeWidth=".045" strokeLinecap="round" strokeOpacity={depth * .41} />
      <ellipse cx="-.31" cy="-.38" rx=".29" ry=".12" transform="rotate(-31 -.31 -.38)"
        fill={palettes[kind][tone][0]} fillOpacity={depth * .25} />
    </g>
  );
}

export function MolecularContact({x, y, rotation, zoom, opacity, time}: {
  x: number; y: number; rotation: number; zoom: number; opacity: number; time: number;
}) {
  const reach = 770 / zoom + .015;
  const visible = (sphere: Sphere) => Math.abs(sphere.x - x) < reach && Math.abs(sphere.y - y) < reach;
  const cloth = ease(24.8, 27.45, time);
  const settle = ease(27.25, 28.45, time) * .0022;
  const hero = contact[1];
  const clothAtContact = hero.y - hero.r - settle;
  const clothY = (worldX: number) => clothAtContact + (floor(worldX) - floor(hero.x)) * .70
    - .16 * (1 - cloth) - .007 * (1 - Math.exp(-(((worldX - hero.x) / .048) ** 2)));
  const textileEdge = (sample: number) => localY(clothY(contactX + sample / unit));
  const textilePath = `M${at(localX(left), -2400)} H${at(localX(right), -2400)}
    L${trace(localX(right), localX(left), 110, (sample) => textileEdge(sample))}Z`;
  return (
    <svg width="100%" height="100%" viewBox="-360 -640 720 1280" style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      <defs>
        <linearGradient id="molecular-matrix" x1="0" x2=".16" y1="0" y2="1">
          <stop stopColor="#9c6237" /><stop offset="1" stopColor="#593527" />
        </linearGradient>
        <linearGradient id="underwear-knit" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#d7ddd9" /><stop offset=".52" stopColor="#9baeb4" /><stop offset="1" stopColor="#657d87" />
        </linearGradient>
        <pattern id="underwear-weave" width="180" height="145" patternUnits="userSpaceOnUse">
          <path d="M0 30 Q45 9 90 30T180 30 M0 106Q45 85 90 106T180 106"
            fill="none" stroke="#e6e7df" strokeWidth="15" opacity=".65" />
          <path d="M30 0Q8 36 30 72T30 145 M120 0Q98 36 120 72T120 145"
            fill="none" stroke="#526b77" strokeWidth="14" opacity=".50" />
          <path d="M3 45Q45 25 87 45T177 45 M3 120Q45 100 87 120T177 120"
            fill="none" stroke="#f5f0df" strokeWidth="5" opacity=".69" />
        </pattern>
        {(['skin', 'film'] as const).flatMap((kind) => palettes[kind].map(([specular, mid, shadow, edge], i) => (
          <radialGradient key={kind + i} id={`molecular-${kind}-${i}`} cx=".32" cy=".25" r=".83">
            <stop stopColor={specular} /><stop offset=".33" stopColor={mid} />
            <stop offset=".74" stopColor={shadow} /><stop offset="1" stopColor={edge} />
          </radialGradient>
        )))}
      </defs>
      <g transform={`rotate(${rotation}) scale(${zoom / unit}) translate(${at(-localX(x), -localY(y))})`}>
        <path d={bedding} fill="#783d50" fillOpacity={opacity} />
        <path d={amberMatrix} fill="url(#molecular-matrix)" fillOpacity={opacity} />
        {cloth > 0 && (
          <g>
            <path d={textilePath} fill="url(#underwear-knit)" fillOpacity={opacity} />
            <path d={textilePath} fill="url(#underwear-weave)" fillOpacity={opacity * .76} />
            <path d={`M${trace(localX(left), localX(right), 100, (sample) => textileEdge(sample))}`}
              fill="none" stroke="#f4f0e4" strokeWidth="23" strokeLinecap="round" strokeOpacity={opacity * .9} />
            <path d={`M${trace(localX(left), localX(right), 100, (sample) => textileEdge(sample) - 22)}`}
              fill="none" stroke="#49616d" strokeWidth="8" strokeLinecap="round" strokeOpacity={opacity * .74} />
          </g>
        )}
        {residue.map((row, i) => row.map((sphere, j) => visible(sphere) && (
          <Bead key={`film-${i}-${j}`} sphere={{...sphere, y: sphere.y + Math.sin(time * 2.5 + j + i * .61) * .0009}}
            kind="film" depth={opacity * Math.max(.55, .91 - i * .035) *
              (cloth > 0 ? ease(-sphere.r, sphere.r, sphere.y - clothY(sphere.x)) : 1)} />
        )))}
        {skin.slice().reverse().map((row, i) => row.map((sphere, j) => visible(sphere) && (
          <Bead key={`skin-${i}-${j}`} sphere={sphere} kind="skin" depth={opacity * Math.min(1, .57 + i * .03)} />
        )))}
        {contact.map((sphere, i) => (
          <g key={i}>
            <ellipse cx={localX(sphere.x)} cy={localY(sphere.y + sphere.r * 1.04)}
              rx={sphere.r * unit * .78} ry={sphere.r * unit * .27} fill="#512c38" fillOpacity={opacity * .58} />
            <Bead sphere={i === 1 ? {...sphere, y: sphere.y - settle} : sphere} kind="film" depth={opacity} />
          </g>
        ))}
      </g>
    </svg>
  );
}
