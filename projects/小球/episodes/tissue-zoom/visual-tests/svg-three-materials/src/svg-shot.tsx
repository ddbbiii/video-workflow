import {grainPosition, grains, paperEdgeY, sample, skinY, threadAnchors} from './motion';

const anchor = {x: 360, y: 650};
const minX = -230;
const maxX = 950;
const sections = Array.from({length: 237}, (_, i) => minX + i * 5);

function random(seed: number) {
  const n = Math.sin(seed * 37.31 + 51.97) * 19743.28;
  return n - Math.floor(n);
}

function ramp(frame: number, from: number, to: number) {
  return Math.max(0, Math.min(1, (frame - from) / (to - from)));
}

function line(xs: number[], y: (x: number) => number) {
  return `M${xs.map(x => `${x} ${y(x).toFixed(2)}`).join(' L')}`;
}

const skinEdge = line(sections, skinY);
const skinBody = `${skinEdge} V1570 H${minX}Z`;
const paperEdge = line(sections, paperEdgeY);
const paperBody = `${paperEdge} V-240 H${minX}Z`;
const skinLayers = [8, 21, 40, 68, 105, 154, 218, 296, 388].map((depth, i) => {
  const top = (x: number) => skinY(x) + depth * (0.83 + .002 * Math.abs(x - 370))
    + (2.3 + i * 2.5) * Math.sin(x / (31 + i * 16) + i * .49);
  const underside = (x: number) => top(x) + 5 + i * .75 + (2 + i * .4) * Math.cos(x / (47 + 9 * i));
  return {upper: line(sections, top), area: `${line(sections, top)} L${[...sections].reverse().map(x => `${x} ${underside(x).toFixed(2)}`).join(' L')}Z`};
});

const paperLayers = [6, 17, 38, 65, 104, 156, 234, 331, 451].map((depth, i) => {
  const base = (x: number) => paperEdgeY(x) - depth * (.87 + .12 * Math.sin(x / (86 + i * 21)))
    + (1 + i * 1.88) * Math.sin(x / (47 + i * 12) + i * 1.75);
  return line(sections, base);
});

const skinPores = Array.from({length: 480}, (_, i) => {
  const x = -195 + random(i * 5 + 1) * 1100;
  const depth = 3 + 590 * random(i * 5 + 2) ** 1.75;
  return {x, y: skinY(x) + depth, size: .24 + random(i * 5 + 3) ** 1.85 * 2.15, angle: -27 + random(i * 5 + 4) * 53,
    strength: .13 + random(i * 5 + 5) * .4};
});

const skinRidges = [
  'M-94 897 C82 851 131 804 187 769 S251 749 284 718',
  'M-108 1025 C17 975 123 860 204 841 S292 808 346 780 C373 765 373 747 371 722',
  'M90 1306 C185 1145 250 1064 277 946 C296 866 344 847 372 814 S400 770 393 741',
  'M502 1287 C435 1150 425 1038 388 942 C355 856 380 846 394 802 C400 786 401 777 395 755',
  'M758 1155 C674 1053 602 1019 533 910 C479 824 432 823 394 802',
  'M965 1137 C840 953 686 916 600 865 C532 828 512 779 468 749',
  'M956 1038 C864 924 716 858 636 818 S536 774 507 741',
];

const paperFibers = Array.from({length: 158}, (_, i) => {
  const seed = i * 6 + 7000;
  const x = -185 + random(seed) * 1070;
  const depth = 5 + 480 * random(seed + 1) ** 2.35;
  return {x, y: paperEdgeY(x) - depth, span: 15 + random(seed + 2) * (depth > 75 ? 175 : 74),
    bend: -11 + random(seed + 3) * 27, rotation: -38 + random(seed + 4) * 76,
    width: .37 + random(seed + 5) * (depth > 75 ? 1.9 : 1.44)};
});

const paperFrays = Array.from({length: 127}, (_, i) => {
  const seed = i * 4 + 8000;
  const x = -152 + i * 8.1 + random(seed) * 10;
  return {x, y: paperEdgeY(x) - 2, span: 3 + random(seed + 1) * 19,
    depth: 1 + random(seed + 2) ** 1.4 * 13, weight: .38 + random(seed + 3) * 1.3};
});

const stainedEdge = sections.filter(x => x >= 16 && x <= 711);
const filmRoot = (x: number) => {
  const taper = Math.min(1, (x - 15) / 72, (711 - x) / 89);
  return skinY(x) - taper * (5.1 + 1.9 * Math.sin(x * .13) + 1.5 * Math.sin(x * .27));
};
const initialFilm = `${line(stainedEdge, filmRoot)} L${[...stainedEdge].reverse().map(x => `${x} ${(skinY(x) + 2.5).toFixed(2)}`).join(' L')}Z`;
const groove = sections.filter(x => x >= 377 && x <= 449);
const grooveFilm = `${line(groove, x => filmRoot(x) - 1.6)} L${[...groove].reverse().map(x => `${x} ${(skinY(x) + 1.5).toFixed(2)}`).join(' L')}Z`;

const dust = Array.from({length: 104}, (_, i) => {
  const band = Math.floor(i / 8);
  const x = 35 + band * 53 + random(9401 + i * 3) * 35;
  return {x, y: filmRoot(x) + 4.4 * random(9402 + i * 3), r: .35 + 1.85 * random(9403 + i * 3) ** 1.6};
});

const grainColors = ['#b28852', '#8a5d37', '#c49b62', '#a16b35', '#79482a'];

function Grain({i, x, y, radius}: {i: number; x: number; y: number; radius: number}) {
  const skew = .18 + .27 * random(i + 1001);
  const d = `M-1 .05 Q-.92 ${-.62 - skew} -.28 -.49 Q.15 ${-.68 - skew} .51 -.44 Q1.18 -.22 .94 .19 Q.7 .67 .12 .53 Q-.71 .66 -1 .05Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${(i * 29) % 58 - 29}) scale(${radius})`}>
      <ellipse rx="1.15" ry=".49" cy=".39" fill="#372218" opacity=".36"/>
      <path d={d} fill="url(#svg-grain)" stroke="#4f321e" strokeWidth=".18"/>
      <path d={d} fill={grainColors[i % grainColors.length]} opacity=".54"/>
      <path d="M-.72 -.17 Q-.29 -.55 .35 -.41" fill="none" stroke="#eed1a0" strokeWidth=".17" strokeLinecap="round" opacity=".85"/>
      {radius >= 4 && <ellipse cx=".48" cy=".12" rx=".25" ry=".165" fill="#694426" opacity=".83"/>}
    </g>
  );
}

function Threads({frame}: {frame: number}) {
  if (frame < 192) return null;
  return threadAnchors.map(({grain, rootX, breakAt}, i) => {
    if (frame > breakAt + 10) return null;
    const tip = grainPosition(grain, frame);
    const rootY = skinY(rootX) - 1.8;
    const progress = ramp(frame, 191, breakAt);
    const snap = ramp(frame, breakAt, breakAt + 10);
    const middleX = (rootX + tip.x) / 2 + 6 + i * 2;
    const middleY = (rootY + tip.y) / 2 + 4;
    const leftX = middleX + (rootX - middleX) * snap * .92;
    const leftY = middleY + (rootY - middleY) * snap * .94;
    const rightX = middleX + (tip.x - middleX) * snap * .92;
    const rightY = middleY + (tip.y - middleY) * snap * .94;
    const curve = `M${rootX} ${rootY} Q${rootX - 1.7} ${(leftY + rootY) / 2} ${leftX} ${leftY}
      M${tip.x} ${tip.y + 1} Q${tip.x + 2.6} ${(rightY + tip.y) / 2} ${rightX} ${rightY}`;
    const weight = 3.3 - 1.9 * progress;
    const alpha = ramp(frame, 192, 196) * (1 - snap);
    return (
      <g key={grain} fill="none" opacity={alpha} strokeLinecap="round">
        <path d={curve} stroke="#56341e" strokeWidth={weight + 1.35}/>
        <path d={curve} stroke="#b5854c" strokeWidth={weight}/>
        <path d={curve} stroke="#eccc8d" strokeWidth={weight * .35}/>
      </g>
    );
  });
}

function Skin({paperX, paperY, wiped}: {paperX: number; paperY: number; wiped: number}) {
  const shadow = ramp(paperY, 20, 112) * .81;
  return (
    <>
      <path d={skinBody} fill="url(#svg-skin)"/>
      <g clipPath="url(#svg-skin-clip)">
        <ellipse cx="312" cy="725" rx="520" ry="380" fill="url(#svg-skin-light)"/>
        {skinLayers.map(({upper, area}, i) => (
          <g key={i} opacity={.73 - i * .043}>
            <path d={area} fill="url(#svg-skin-crease)" opacity=".64"/>
            <path d={upper} fill="none" stroke="#75474b" strokeWidth={1 + i * .56} opacity=".42"/>
            <path d={upper} transform={`translate(0 ${2.1 + i * .42})`} fill="none" stroke="#e4a891" strokeWidth={.8 + i * .27} opacity=".54"/>
          </g>
        ))}
        {skinRidges.map((d, i) => (
          <g key={d} fill="none" strokeLinecap="round">
            <path d={d} stroke="#915353" strokeWidth={11 - i % 4 * 2} opacity=".27"/>
            <path d={d} stroke="#6f414a" strokeWidth={2.2 + i % 3} opacity=".31"/>
            <path d={d} transform="translate(-3 4)" stroke="#efae92" strokeWidth={1.4 + i % 4 * .7} opacity=".39"/>
          </g>
        ))}
        {skinPores.map(({x, y, size, angle, strength}, i) => (
          <g key={i} opacity={strength} transform={`translate(${x} ${y}) rotate(${angle})`}>
            <ellipse cy=".42" rx={size * 1.53} ry={size * .82} fill="#e8aa8a"/>
            <ellipse rx={size * 1.57} ry={size * .72} fill={i % 5 ? '#7e4b52' : '#a26762'}/>
          </g>
        ))}
        <ellipse cx={339 + paperX * .76} cy={skinY(355) - 5} rx="262" ry="105" fill="url(#svg-contact-shadow)" opacity={shadow}/>
      </g>
      <path d={skinEdge} fill="none" stroke="#ebb092" strokeWidth="2.5" opacity=".68"/>
      <path d={initialFilm} fill="url(#svg-film)" opacity={.85 - wiped * .63}/>
      <path d={grooveFilm} fill="url(#svg-film)" opacity=".62"/>
      {dust.map(({x, y, r}, i) => (
        <ellipse key={i} cx={x} cy={y} rx={r * 1.2} ry={r * .64} fill={grainColors[i % grainColors.length]}
          opacity={.67 - wiped * (x >= 383 && x <= 445 ? .19 : .58)}/>
      ))}
    </>
  );
}

function Paper({x, y, tilt, wiped}: {x: number; y: number; tilt: number; wiped: number}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt} ${anchor.x} 565)`}>
      <path d={paperBody} fill="url(#svg-paper)"/>
      <g clipPath="url(#svg-paper-clip)">
        <ellipse cx="295" cy="435" rx="530" ry="260" fill="url(#svg-paper-light)"/>
        {paperLayers.map((d, i) => (
          <g key={d} fill="none">
            <path d={d} stroke="#957d67" strokeWidth={3.2 + i * 1.44} opacity={.31 - i * .023}/>
            <path d={d} transform="translate(0 -2)" stroke="#fff1d7" strokeWidth={1.5 + i * 1.04} opacity={.49 - i * .036}/>
          </g>
        ))}
        {paperFibers.map(({x: fx, y: fy, span, bend, rotation, width}, i) => {
          const d = `q${span * .25} ${bend} ${span * .57} ${bend * .35} t${span * .43} ${bend * -.36}`;
          return (
            <g key={i} transform={`translate(${fx} ${fy}) rotate(${rotation})`} fill="none" strokeLinecap="round">
              <path d={`M0 1 ${d}`} stroke="#967c62" strokeWidth={width + .7} opacity={i % 5 ? .35 : .51}/>
              <path d={`M0 0 ${d}`} stroke={i % 4 ? '#fff4dc' : '#e1cbb0'} strokeWidth={width} opacity={i % 4 ? .72 : .89}/>
            </g>
          );
        })}
        {[244, 287, 328, 372, 410].map((center, i) => {
          const edgeY = paperEdgeY(center);
          return <path key={center} d={`M${center - 19} ${edgeY + 4} q8 -11 22 -11 q11 -1 20 9 q-24 4 -42 2Z`}
            fill="url(#svg-paper-stain)" opacity={wiped * (.61 + i % 3 * .12)}/>;
        })}
      </g>
      <path d={paperEdge} fill="none" stroke="#e7ceae" strokeWidth="1.65" opacity=".68"/>
      {paperFrays.map(({x: fx, y: fy, span, depth, weight}, i) => (
        <path key={i} d={`M${fx} ${fy} q${span * .27} ${depth + 3} ${span} ${depth * .46}`}
          fill="none" stroke={i % 4 ? '#ddc5a9' : '#f9ead1'} strokeWidth={weight} strokeLinecap="round" opacity={i % 4 ? .64 : .87}/>
      ))}
    </g>
  );
}

export function SvgShot({frame}: {frame: number}) {
  const {magnification, paperX, paperY, tilt, wiped} = sample(frame);
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 720 1280">
      <defs>
        <radialGradient id="svg-air" cx=".53" cy=".49" r=".65">
          <stop stopColor="#2a1e25"/><stop offset=".55" stopColor="#160f17"/><stop offset="1" stopColor="#0d0b11"/>
        </radialGradient>
        <linearGradient id="svg-skin" gradientUnits="userSpaceOnUse" x1="245" y1="679" x2="455" y2="1230">
          <stop stopColor="#b37269"/><stop offset=".22" stopColor="#bd7c71"/>
          <stop offset=".62" stopColor="#a06664"/><stop offset="1" stopColor="#6c444c"/>
        </linearGradient>
        <radialGradient id="svg-skin-light">
          <stop stopColor="#edaf92" stopOpacity=".39"/><stop offset="1" stopColor="#edaf92" stopOpacity="0"/>
        </radialGradient>
        <linearGradient id="svg-skin-crease" x2=".18" y2="1">
          <stop stopColor="#6c3e46" stopOpacity=".65"/><stop offset=".73" stopColor="#9c5759" stopOpacity=".1"/>
          <stop offset="1" stopColor="#eeb399" stopOpacity=".52"/>
        </linearGradient>
        <radialGradient id="svg-contact-shadow">
          <stop stopColor="#40272b" stopOpacity=".76"/><stop offset="1" stopColor="#40272b" stopOpacity="0"/>
        </radialGradient>
        <linearGradient id="svg-film" x2=".19" y2="1">
          <stop stopColor="#c59663" stopOpacity=".64"/><stop offset=".54" stopColor="#7a4e31" stopOpacity=".85"/>
          <stop offset="1" stopColor="#493127" stopOpacity=".79"/>
        </linearGradient>
        <linearGradient id="svg-paper" gradientUnits="userSpaceOnUse" x1="296" y1="120" x2="412" y2="584">
          <stop stopColor="#cbb69e"/><stop offset=".58" stopColor="#e6d5b9"/>
          <stop offset=".88" stopColor="#e0cbae"/><stop offset="1" stopColor="#a1856d"/>
        </linearGradient>
        <radialGradient id="svg-paper-light">
          <stop stopColor="#fff0d5" stopOpacity=".68"/><stop offset="1" stopColor="#fff0d5" stopOpacity="0"/>
        </radialGradient>
        <linearGradient id="svg-paper-stain" x1=".19" x2=".48" y2="1">
          <stop stopColor="#9a6b42" stopOpacity=".34"/><stop offset=".48" stopColor="#865535"/>
          <stop offset="1" stopColor="#5b3723"/>
        </linearGradient>
        <linearGradient id="svg-grain" x1=".28" x2=".69" y1=".04" y2=".94">
          <stop stopColor="#d8aa6c"/><stop offset=".47" stopColor="#936033"/><stop offset="1" stopColor="#583923"/>
        </linearGradient>
        <radialGradient id="svg-vignette" cx=".5" cy=".49" r=".74">
          <stop offset=".33" stopColor="#140c15" stopOpacity="0"/>
          <stop offset="1" stopColor="#140c15" stopOpacity=".34"/>
        </radialGradient>
        <clipPath id="svg-skin-clip"><path d={skinBody}/></clipPath>
        <clipPath id="svg-paper-clip"><path d={paperBody}/></clipPath>
      </defs>
      <rect width="720" height="1280" fill="url(#svg-air)"/>
      <g transform={`translate(${anchor.x} ${anchor.y}) scale(${magnification}) translate(${-anchor.x} ${-anchor.y})`}>
        <Skin paperX={paperX} paperY={paperY} wiped={wiped}/>
        <Threads frame={frame}/>
        <Paper x={paperX} y={paperY} tilt={tilt} wiped={wiped}/>
        {grains.map(({r}, i) => {
          const {x, y, pickup} = grainPosition(i, frame);
          return <Grain key={i} i={i} x={x} y={y} radius={r * (1 + .12 * pickup)}/>;
        })}
      </g>
      <rect width="720" height="1280" fill="url(#svg-vignette)"/>
    </svg>
  );
}
