import {at, seeded, trace} from './geometry';
import {contactX, ease, hill, lerp, skinY, stainColors, wipeCycles} from './timeline';

function paperNose(time: number, paperX: number) {
  if (time < 7.5) return null;
  const close = time >= 12.65;
  return {x: contactX + paperX, width: close ? .56 : 4.1, relief: close ? 1.40 : 6.4, grain: close ? .07 : .38};
}

export function paperEdge(localX: number, offsetX: number, gap: number, time: number) {
  const x = localX + offsetX;
  const edgeCurl = 88 * (Math.abs(localX) / 305) ** 4;
  const freeEdge = -179 + 26 * hill(localX, -24, 107) + .09 * localX;
  const contactEdge = skinY(x) - .32 - edgeCurl * (1 - hill(x, 22.26, 77));
  const drape = 1 - ease(10, 105, gap);
  const nose = paperNose(time, offsetX);
  const grain = .19 * Math.sin(localX * 1.82) + .13 * Math.sin(localX * 4.7 + 1.8);
  if (!nose) return lerp(freeEdge - edgeCurl, contactEdge, drape) - gap + grain;

  const lift = nose.relief * (1 - hill(x, nose.x, nose.width));
  return lerp(freeEdge - edgeCurl, contactEdge + .29 - lift, drape) - gap + grain * nose.grain;
}

function makeFibers(seed: number, count: number, from: number, to: number, depth: number, scale: number) {
  const random = seeded(seed);
  return Array.from({length: count}, (_, i) => ({
    x: from + random() * (to - from),
    depth: (random() ** 1.24) * depth,
    span: (0.48 + random() * 1.47) * scale * (i % 3 === 0 ? -0.8 : 1),
    arc: (random() - 0.45) * 1.7 * scale,
    end: (random() - 0.46) * 1.18 * scale * (i % 4 === 0 ? 2.1 : 1),
    curl: (random() - 0.5) * 1.83 * scale,
    width: (0.086 + random() * 0.112) * scale,
    palette: i % 5,
  }));
}

const mediumFiber = makeFibers(9383, 660, -124, 124, 41, 7.1);
const fineFiber = makeFibers(2177, 365, -20, 12, 11, 1.06);
const fineUnderlay = makeFibers(3894, 415, -20, 12, 9.4, .58);
const looseFiber = makeFibers(3927, 36, -15, 7, 0.22, 0.83);
const fiberColors = ['#fef7de', '#e8d7b6', '#d1bfa7', '#fff8dd', '#f2e5cb'];

function underlyingFibers(edge: (x: number) => number) {
  return fineUnderlay.map(({x, depth, span, arc, end}) => {
    const y = edge(x) - depth;
    return `M${at(x, y)} q${at(span * .25, arc)} ${at(span, end)}`;
  }).join('');
}

function fiberPaths(fibers: typeof mediumFiber, edge: (x: number) => number) {
  const batches = fiberColors.map(() => ({shadow: '', face: '', ink: '', gleam: ''}));
  for (const f of fibers) {
    const y = edge(f.x) - f.depth;
    const x1 = f.x + f.span;
    const y1 = edge(x1) - f.depth + f.end;
    const start = at(f.x, y);
    const handleA = at(f.x + f.span * 0.32, y + f.arc);
    const handleB = at(f.x + f.span * 0.7, y1 + f.curl);
    const end = at(x1, y1);
    const bottom = f.width * 1.5;
    const batch = batches[f.palette];
    batch.shadow += `M${start}C${handleA} ${handleB} ${end}
      Q${at(x1 + f.width * 0.22, y1 + bottom * 0.65)} ${at(x1 - f.span * 0.05, y1 + bottom * 1.15)}
      C${at(f.x + f.span * 0.68, y1 + f.curl + bottom * 1.4)}
       ${at(f.x + f.span * 0.3, y + f.arc + bottom * 1.4)} ${start}Z`;
    batch.face += `M${start}C${handleA} ${handleB} ${end}
      C${at(f.x + f.span * 0.68, y1 + f.curl + bottom * .73)}
       ${at(f.x + f.span * 0.3, y + f.arc + bottom * .83)} ${start}Z`;
    batch.ink += `M${start}C${handleA} ${handleB} ${end}`;
    batch.gleam += `M${at(f.x + f.span * .12, y + f.arc * .28)}
      Q${at(f.x + f.span * .48, (y + y1) * .5 + f.arc * .60 + f.curl * .47)}
       ${at(f.x + f.span * .8, y1 + f.curl * .46)}`;
  }
  return batches;
}

function Fibers({paths, width, loose = false}: {paths: ReturnType<typeof fiberPaths>; width: number; loose?: boolean}) {
  return (
    <>
      {paths.map((batch, i) => (
        <g key={i}>
          <path d={batch.shadow} fill="#7d523d" opacity={loose ? '.30' : '.40'} />
          <path d={batch.face} fill={fiberColors[i]} />
          <path d={batch.ink} stroke="#997b5e" strokeWidth={width} opacity=".43" fill="none" />
          <path d={batch.gleam} stroke="#fff8e9" strokeWidth={width * .67} strokeLinecap="round" opacity=".58" fill="none" />
        </g>
      ))}
    </>
  );
}

function Hand() {
  return (
    <g transform="translate(49 -4)">
      <path d="M410-448 C353-444 306-411 280-364 C249-331 207-331 157-317
        C110-306 70-292 66-275 C62-262 74-250 96-253 L153-262
        C133-251 104-242 102-227 C101-211 114-207 139-211 L182-224
        C167-216 150-205 153-192 C155-181 169-178 191-187 L221-199
        C209-188 205-181 207-172 C209-159 225-159 243-168
        C279-186 297-196 324-200 C376-210 398-244 423-274 L441-307 L618-347 L598-519Z"
        fill="url(#hand-body)" stroke="#a25949" strokeWidth="1.6" />
      <path d="M180-271C214-299 259-305 289-326 M185-226C215-235 239-243 261-257
        M223-199C243-209 266-216 283-229 M277-194C313-207 332-213 353-230"
        stroke="#9d5547" strokeWidth="2.1" strokeLinecap="round" fill="none" opacity=".77" />
      <path d="M96-286 C126-290 141-291 166-302 M234-285C257-294 272-302 293-317
        M244-243C262-250 286-261 299-267 M332-228C366-244 372-264 389-282"
        stroke="#f5b28b" strokeWidth="2.9" strokeLinecap="round" fill="none" opacity=".53" />
      <path d="M91-281C81-281 73-274 73-269 C74-261 86-260 100-264 L120-269 C120-275 117-281 110-283Z" fill="#e9a786" stroke="#f8caac" strokeWidth="1.1" />
    </g>
  );
}

function Pinch() {
  return (
    <g transform="translate(49 -4)">
      <path d="M352-294 C320-275 301-265 275-238 L229-171
        C212-144 189-131 167-131 C151-132 147-146 156-160
        C169-180 181-191 198-218 C214-243 223-268 254-281
        C273-290 307-299 314-319Z" fill="url(#hand-body)" stroke="#9f5948" strokeWidth="1.55" />
      <path d="M172-159 C184-174 196-179 205-194M181-151C195-156 204-164 210-177" stroke="#f0ac86" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity=".54" />
      <path d="M153-147 C154-156 162-165 170-166 C178-166 182-160 179-153 C174-145 166-139 158-139Z" fill="#f0b598" opacity=".84" />
    </g>
  );
}

export function Paper({x, gap, zoom, time}: {
  x: number; gap: number; zoom: number; time: number;
}) {
  const surface = ease(1.9, 6.3, zoom);
  const detail = ease(12, 38, zoom);
  const body = 1 - ease(1.5, 2.7, zoom);
  const edge = (p: number) => paperEdge(p, x, gap, time) + gap;
  const focus = paperNose(time, x) ? contactX : contactX - x;
  const fiberEdge = (p: number) => edge(p + focus);
  const rimFocus = contactX - x;
  const rim = [
    trace(294, rimFocus + 15, 2.6, edge),
    trace(rimFocus + 15, rimFocus + 3, .22, edge),
    trace(rimFocus + 3, rimFocus - 3, .04, edge),
    trace(rimFocus - 3, rimFocus - 15, .22, edge),
    trace(rimFocus - 15, -269, 2.6, edge),
  ].join(' L');
  const base = `M-269 ${edge(-269)} C-262 ${edge(-269) - 22} -247 ${edge(-247) - 36} -225 ${Math.min(-195, edge(-225) - 34)}
    C-198 ${Math.min(-203, edge(-198) - 37)} -176-216-140-222 C-83-230-48-212-12-223
    C55-244 89-279 142-274 C208-271 230-233 248-239 C257-211 254-168 277-141
    C295 -118 302 ${edge(294) - 53} 294 ${edge(294)} L${rim} Z`;
  return (
    <>
      <defs>
        <linearGradient id="paper-base" x1="0" x2=".24" y1="0" y2="1">
          <stop stopColor="#f9f0d3" />
          <stop offset=".40" stopColor="#fff7df" />
          <stop offset=".72" stopColor="#e9ddbf" />
          <stop offset="1" stopColor="#c3ac87" />
        </linearGradient>
        <linearGradient id="hand-body" x1="0" y1="1" x2=".66" y2="0">
          <stop stopColor="#d48b68" /><stop offset=".42" stopColor="#e7a47d" /><stop offset="1" stopColor="#803f42" />
        </linearGradient>
        <radialGradient id="paper-fiber-pool">
          <stop offset=".4" stopColor="white" /><stop offset="1" stopColor="black" />
        </radialGradient>
        <mask id="paper-fiber-mask"><ellipse cx="0" cy={edge(0) - 12} rx="135" ry="54" fill="url(#paper-fiber-pool)" /></mask>
        <mask id="paper-fine-mask"><ellipse cx="-5" cy={fiberEdge(-5) - 2.1} rx="19" ry="16" fill="url(#paper-fiber-pool)" /></mask>
        <clipPath id="paper-cut"><path d={base} /></clipPath>
        <pattern id="paper-emboss" width="38" height="33" patternUnits="userSpaceOnUse" patternTransform="rotate(-13)">
          <ellipse cx="19" cy="16.5" rx="3.2" ry="2.05" fill="#986f51" opacity=".22" />
          <path d="M15.3 17.4q3.4 3.2 7.3 0 M-3.6.9q3.4 3.2 7.3 0 M34.4.9q3.4 3.2 7.3 0 M-3.6 33.9q3.4 3.2 7.3 0 M34.4 33.9q3.4 3.2 7.3 0"
            fill="none" stroke="#fff8e5" strokeWidth="1" opacity=".64" />
        </pattern>
      </defs>
      <g transform={`translate(${x} ${-gap})`}>
        {body > 0 && <g opacity={body}><Hand /></g>}
        <g>
          <path d={base} fill="url(#paper-base)" />
          <g clipPath="url(#paper-cut)">
            <rect x="-270" y="-290" width="590" height="425" fill="url(#paper-emboss)" opacity={.63 * (1 - body) * (1 - surface)} />
            {body > 0 && (
              <g opacity={body}>
                <path d="M-250-154 C-146-120-105-144-32-181 C43-219 121-243 159-243
                  C119-237 59-196 10-146 C-58-86-156-87-250-111Z" fill="#fdf5dc" opacity=".83" />
                <path d="M-251-108 C-165-123-105-82-42-101 C27-123 47-177 111-195
                  C154-205 202-196 239-210 C205-183 151-177 115-161
                  C42-129 41-86-35-73 C-118-53-182-87-251-65Z" fill="#a88969" opacity=".25" />
                <path d="M-260-93 C-182-98-112-62-37-83 C32-100 40-154 125-180 C165-192 206-185 253-213
                  M-208-179 C-131-158-80-169-29-195 C31-222 53-246 103-255
                  M-249-47 C-154-63-105-27-50-41 C33-63 104-96 163-89 C208-85 240-111 265-128"
                  fill="none" stroke="#ae9270" strokeWidth="2.4" strokeLinecap="round" opacity=".55" />
                <path d="M-260-87 C-184-95-116-56-38-76 C39-94 47-148 127-174 C165-184 214-178 258-211
                  M-249-42 C-154-56-104-21-47-35 S100-90 160-84 C209-81 246-112 270-126"
                  fill="none" stroke="#fff4d8" strokeWidth="4.7" strokeLinecap="round" opacity=".65" />
                <path d="M-245-22 C-142-66-114-4-13-23 C48-35 96-84 172-58 C220-43 255-72 293-76
                  L316 61 H-294Z" fill="#f8efd7" opacity=".68" />
                <path d="M-258-15 C-171-48-119-2-43-11 C48-22 84-64 145-58 C221-45 247-70 302-71
                  M-241-1 C-151-29-102 14-42 2 C58-16 92-50 146-47 C211-38 262-64 300-61" fill="none" stroke="#a48b68" strokeWidth="2.5" opacity=".46" />
                <rect x="-270" y="-288" width="590" height="425" fill="url(#paper-emboss)" />
              </g>
            )}
            {[contactX + 2.5, contactX - .7 + x, contactX + .22 + x].map((worldX, i) => {
              const markX = worldX - x;
              const markY = edge(markX) - [4.8, 1.65, .40][i];
              const cycle = wipeCycles[i];
              const amount = ease(cycle.end - .22, cycle.lift + .09, time) * (1 - ease(cycle.release + .25, cycle.release + .6, time));
              const size = [1, .205, .053][i];
              return amount > 0 ? (
                <g key={i} transform={`translate(${at(markX, markY)}) scale(${size})`} opacity={amount}>
                  <path d="M-23 1.2Q-12-5 -1-2T24-1Q13 5 0 4Q-14 5-23 1.2Z"
                    fill={stainColors[i]} opacity=".83" />
                  <path d="M-18 0Q-6-3 8 0"
                    fill="none" stroke={i === 0 ? '#ae7a5a' : i === 1 ? '#d0ae89' : '#fff0c2'}
                    strokeWidth="1.3" strokeLinecap="round" opacity=".84" />
                  {[-15, -6, 8, 17].map((dx, dot) => (
                    <ellipse key={dx} cx={dx} cy={dot % 2 ? 3.2 : -1.4}
                      rx={dot % 2 ? 1.8 : 2.6} ry="1.1" fill={stainColors[i]} opacity=".82" />
                  ))}
                </g>
              ) : null;
            })}
            <path d={`M${rim}`} fill="none" stroke="#9d795b" strokeWidth={10 * (1 - surface) + 0.45} opacity={0.38 * (1 - detail * 0.75)} />
            {surface > 0 && (
              <g mask="url(#paper-fiber-mask)" opacity={surface * (1 - detail * 0.89)}>
                <Fibers paths={fiberPaths(mediumFiber, edge)} width={0.18} />
              </g>
            )}
            {detail > 0 && (
              <g transform={`translate(${focus} 0)`} mask="url(#paper-fine-mask)" opacity={detail}>
                <path d={underlyingFibers(fiberEdge)} fill="none" stroke="#8f775b" strokeWidth=".031" strokeLinecap="round" opacity=".33" />
                <Fibers paths={fiberPaths(fineFiber, fiberEdge)} width={0.022} />
              </g>
            )}
          </g>
          <path d={`M${rim}`} fill="none" stroke="#fff2ce" strokeWidth={0.04 + (1 - surface) * .78} opacity={0.8 - 0.45 * surface} />
          {detail > 0 && <g opacity={detail * .88} transform={`translate(${focus} 0)`}><Fibers paths={fiberPaths(looseFiber, fiberEdge)} width={0.017} loose /></g>}
        </g>
        {body > 0 && <g opacity={body}><Pinch /></g>}
      </g>
    </>
  );
}
