// Coordinates are relative to the pelvis. Angles are absolute, measured from
// vertical toward screen right. Bone lengths are shared by every pose.
const defaults = {upperArm: 59, forearm: 55, thigh: 80, shin: 78, handRadius: 9};
const ink = '#333c40';
const skin = '#ded8c8';
const shadow = '#b4b6aa';
function offset(p, v, d) { return [p[0] + v[0] * d, p[1] + v[1] * d]; }
function direction(deg) { return [Math.sin(deg * Math.PI / 180), Math.cos(deg * Math.PI / 180)]; }
function unit(v) { const length = Math.hypot(...v); return v.map(n => n / length); }
function point(p) { return p.map(n => n.toFixed(2)).join(' '); }

// Project joint separation and body depth together: 0 faces the camera,
// 1 faces screen right. The near arm stays in front of the torso.
export function bodyProjection(turn, build = 'regular') {
  const angle = Math.max(0, Math.min(1, turn)) * Math.PI / 2;
  const front = Math.cos(angle), side = Math.sin(angle);
  const regular = build === 'regular';
  const shoulder = (regular ? 42 : 36) * front - 5 * side;
  const hip = 22 * front - 3 * side;
  return {
    front, side, shoulders: [-shoulder, shoulder], hips: [-hip, hip],
    shoulderWidth: (regular ? 45 : 39) * front + (regular ? 23 : 19) * side,
    hipWidth: (regular ? 37 : 29) * front + (regular ? 21 : 17) * side,
  };
}

// Draw both bones as one outline. The outer elbow/knee meets at the joint,
// while the inner contour takes a shorter, softer turn.
function limb(root, angles, lengths, widths) {
  const [a,b] = angles.map(direction);
  const joint = offset(root, a, lengths[0]);
  const end = offset(joint, b, lengths[1]);
  const normal = v => [v[1], -v[0]];
  const n = normal(a), m = normal(b);
  const mid = unit([n[0] + m[0], n[1] + m[1]]);
  const [top, hinge, belly, tip] = widths;
  function edge(sign) {
    const at = (p,v,d) => point(offset(p,v,sign*d));
    return [
      at(root,n,top),
      at(offset(root,a,lengths[0]*.38),n,top*1.07),
      at(offset(joint,a,-9),n,hinge),
      at(joint,mid,hinge),
      at(offset(joint,b,10),m,hinge),
      at(offset(joint,b,lengths[1]*.30),m,belly),
      at(offset(end,b,-12),m,tip+.8),
      at(end,m,tip),
    ];
  }
  const r = edge(1), l = edge(-1);
  const path = `M${r[0]} Q${r[1]} ${r[2]} Q${r[3]} ${r[4]} C${r[5]} ${r[6]} ${r[7]}
    L${l[7]} C${l[6]} ${l[5]} ${l[4]} Q${l[3]} ${l[2]} Q${l[1]} ${l[0]} Q${point(offset(root,a,-top*1.45))} ${r[0]}Z`;
  return {end, shape: `<path d="${path}"/>`};
}

export function poseBody(pose, dimensions = {}) {
  const {clothing = {}, build = 'regular', headArt, ...measurements} = dimensions;
  const d = {...defaults, ...measurements};
  const skin = dimensions.skinColor ?? '#ded8c8';
  const {turn, arms, legs, feet = [0,0], lean = 0} = pose;
  const regular = build === 'regular';
  const cardigan = ['cardigan', 'work-jacket'].includes(clothing.style);
  const fabric = clothing.color ?? '#718287';
  const farFabric = clothing.shadow ?? '#606f74';
  const projection = bodyProjection(turn, build);
  const endpoints = [];
  const hands = [];
  function leg(i) {
    const root = [projection.hips[i], 0];
    const widths = regular ? [19,10,14,6.4] : [15,8.3,12,5.7];
    const {shape, end} = limb(root, legs[i], [d.thigh,d.shin], widths);
    endpoints[i] = end;
    const foot = `<g transform="translate(${point(end)}) rotate(${feet[i]}) scale(${i || turn > .3 ? 1 : -1} 1)">
      <path d="M-5.5 -3 Q0 -5 5 -2 Q8 1 12 3 L22 6 Q26 7 26 11 Q25 13 21 13 L-7 13 Q-10 12 -9 8Z"/></g>`;
    if (cardigan) {
      const trouser = limb(root, legs[i], [d.thigh,d.shin-4], [widths[0]+2,16,16.5,14]).shape;
      return `<g fill="#403f3d">${foot}<g fill="${i ? '#505b5d' : '#414c4f'}">${trouser}</g></g>`;
    }
    return `<g fill="${clothing.legs ?? (i ? skin : shadow)}">${shape}${foot}</g>`;
  }
  function arm(i) {
    const root = [projection.shoulders[i] + lean, -94];
    let angles = arms[i];
    const target = pose.handTargets?.[i];
    if (target) {
      const dx = target[0] - root[0], dy = target[1] - root[1];
      const distance = Math.hypot(dx, dy);
      if (distance > d.upperArm + d.forearm || distance <= Math.abs(d.upperArm - d.forearm)) {
        throw new Error('Hand target is outside the arm reach');
      }
      const bend = Math.acos((distance ** 2 + d.upperArm ** 2 - d.forearm ** 2) / (2 * distance * d.upperArm));
      const upperAngle = Math.atan2(dx, dy) - bend;
      const lowerAngle = Math.atan2(dx - d.upperArm * Math.sin(upperAngle), dy - d.upperArm * Math.cos(upperAngle));
      angles = [upperAngle * 180 / Math.PI, lowerAngle * 180 / Math.PI];
    }
    const widths = regular ? [13.6,7.9,10,4.9] : [10.8,6.5,8.4,4.6];
    const {end, shape} = limb(root, angles, [d.upperArm,d.forearm], widths);
    hands[i] = end;
    const sleeve = cardigan ? limb(root, angles, [d.upperArm,d.forearm-7], [widths[0]+3,11.5,13,9]).shape : '';
    return `<g fill="${clothing.arms ?? (i ? skin : shadow)}">${shape}<g fill="${i ? fabric : farFabric}">${sleeve}</g><circle fill="${skin}" cx="${end[0]}" cy="${end[1]}" r="${d.handRadius}"/></g>`;
  }
  const rearLeg = leg(0), nearLeg = leg(1);
  const shoulder = projection.shoulderWidth, hip = projection.hipWidth;
  const torso = `<path d="M${lean-11} -112 Q${lean-15} -103 ${lean-shoulder+4} -100 Q${lean-shoulder-3} -99 ${lean-shoulder} -84
    Q${-hip+3} -45 ${-hip} -10 Q${-hip-2} 8 -10 12 Q7 16 ${hip-3} 8 Q${hip+3} 1 ${hip-1} -16
    Q${hip-4} -44 ${lean+shoulder} -85 Q${lean+shoulder+3} -97 ${lean+shoulder-3} -99
    Q${lean+15} -104 ${lean+11} -112 Z"/>`;
  const jacket = cardigan ? `<g transform="skewX(${-Math.atan(lean/100)*180/Math.PI})">
    <path fill="${fabric}" d="M-12 -111 Q-22 -108 ${-shoulder-5} -101 Q${-shoulder-10} -93 ${-shoulder-5} -74 L${-hip-6} 17 Q0 24 ${hip+7} 17 L${shoulder+4} -79 Q${shoulder+10} -98 ${shoulder-3} -101 L12 -111Z"/>
    <g transform="translate(${(shoulder-3)*projection.side} 0) scale(${Math.max(.08,projection.front)} 1)">
    <path fill="#c1ad80" d="M-12 -110 Q0 -103 12 -110 L3 -71Z"/>
    <path fill="#879598" stroke-width="1.8" d="M-15 -109 L-10 -113 L6 -73 L1 -65 L-19 -99Z M13 -112 L20 -105 L8 -72 L1 -65Z"/>
    <path fill="none" stroke="#49585b" stroke-width="2" d="M3 -69 L4 19"/>
    <g fill="#bbac8d" stroke-width="1"><circle cx="8" cy="-52" r="2.3"/><circle cx="8" cy="-29" r="2.3"/><circle cx="8" cy="-6" r="2.3"/></g>
    </g>
    ${clothing.badge ? `<g transform="translate(${(shoulder-2)*projection.side} -57) scale(${Math.max(.3,projection.front)} 1)"><rect x="-7" width="14" height="20" rx="1.5" fill="#e6dec9" stroke-width="1.5"/><path d="M-4 7H4 M-4 12H3" stroke-width="1.5"/></g>` : ''}
    <path fill="none" stroke="#49585b" stroke-width="2" d="M${-hip-4} 11 Q1 17 ${hip+5} 11"/>
  </g>` : '';
  const plainHead = `<path d="M-35 -177 Q-35 -207 -3 -209 Q29 -211 36 -186 L36 -164 Q34 -137 9 -128 Q-14 -123 -28 -144 Q-36 -155 -35 -177Z"/>`;
  const head = `<g transform="translate(${lean+turn*3},0)">
    ${dimensions.neckArt ? '' : '<path d="M-11 -139 L-11 -112 Q0 -103 11 -112 L11 -139Z"/>'}
    ${headArt ?? plainHead}
    </g>`;
  return {
    svg: `<g fill="${skin}" stroke="${ink}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${rearLeg}${nearLeg}${arm(0)}<g fill="${clothing.torso ?? skin}">${torso}</g><g transform="translate(${lean+turn*3},0)">${dimensions.neckArt ?? ''}</g>${jacket}${head}${arm(1)}</g>`,
    ankles: endpoints,
    hands,
  };
}
