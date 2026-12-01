export const film = {fps: 30, seconds: 30};
export const sighStart = 19.63;
export const stainColors = ['#62362d', '#ac795b', '#e6c780'] as const;

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const hill = (x: number, center: number, width: number) =>
  Math.exp(-(((x - center) / width) ** 2));

const cleft = 22.26;

export function skinY(x: number) {
  const m = x - cleft;
  return -190 * hill(m, -164, 126) - 192 * hill(m, 163, 126)
    + 124 * hill(m, 0, 77) + 52 * (1 - hill(m, 0, 350))
    + 5 * Math.sin(m * .036) * hill(m, 0, 310)
    + 1.65 * hill(m, -.06, 1.4) + .34 * Math.sin(m * .43) * hill(m, 0, 19);
}

export type WipeCycle = {
  start: number;
  end: number;
  lift: number;
  release: number;
  strength: number;
};

export const wipeCycles: WipeCycle[] = [
  {start: 3.15, end: 4.25, lift: 4.45, release: 5.05, strength: .55},
  {start: 8.15, end: 9.25, lift: 9.45, release: 10.05, strength: .50},
  {start: 13.2, end: 14.3, lift: 14.5, release: 15.1, strength: .50},
];

export function wipeProgressAt(time: number, cycle: WipeCycle) {
  return ease(cycle.start, cycle.end, time);
}

export function residueClearAt(time: number) {
  return 1 - wipeCycles.reduce(
    (remaining, cycle) => remaining * (1 - cycle.strength * wipeProgressAt(time, cycle)),
    1,
  );
}

export const finalClear = residueClearAt(wipeCycles[2].end);
export const contactX = 22.267;
export const residueSpread = (clear: number) => 4 + 60 * (1 - clear);
export const wetness = (x: number) => 0.83 + 0.13 * Math.cos(x * .62) + 0.04 * Math.sin(x * 2);

export function residueThickness(x: number, clear: number) {
  const remaining = 1 - clear;
  const broad = remaining * (5.7 * hill(x, 9, 24) + 2.45 * hill(x, 38, 10.5));
  const center = (.14 + remaining * .46) * hill(x, 22, 2.9);
  const crease = remaining * .23 * hill(x, 17.3, 1.3);
  const spread = residueSpread(clear);
  const edge = 1 - ease(spread * .62, spread, Math.abs(x - contactX));
  return wetness(x) * (broad + center + crease) * edge;
}

export function residueFloor(x: number, clear: number) {
  const local = x - 22.26;
  const texture = hill(local, 0, .38) * (.022 * Math.sin(local * 47) + .012 * Math.cos(local * 83)
    + .055 * hill(local, -.02, .12));
  return skinY(x) + residueThickness(x, clear) * .3 + clear * texture;
}

const cameraStops = [
  {time: 0, zoom: .86, x: 0, rotation: 0},
  {time: 2.2, zoom: .91, x: 0, rotation: -2},
  {time: 3.0, zoom: 1.02, x: 5, rotation: -3},
  {time: 3.7, zoom: 2.2, x: 14, rotation: -10},
  {time: 4.38, zoom: 14, x: 21, rotation: -15},
  {time: 5.35, zoom: 29, x: 22.25, rotation: -18},
  {time: 5.75, zoom: 34, x: 22.25, rotation: -17},
  {time: 6.45, zoom: 38, x: 22.18, rotation: -12},
  {time: 7.25, zoom: 44, x: 22.05, rotation: -6},
  {time: 7.7, zoom: 52, x: 21.97, rotation: 0},
  {time: 8.15, zoom: 66, x: 22.04, rotation: 6},
  {time: 8.8, zoom: 96, x: 22.14, rotation: 13},
  {time: 9.8, zoom: 150, x: 22.2, rotation: 20},
  {time: 10.65, zoom: 205, x: 22.24, rotation: 24},
  {time: 11.45, zoom: 248, x: 22.25, rotation: 26},
  {time: 12.25, zoom: 286, x: 22.2, rotation: 20},
  {time: 13.0, zoom: 335, x: 22.15, rotation: 11},
  {time: 13.85, zoom: 408, x: 22.19, rotation: 3},
  {time: 14.9, zoom: 555, x: 22.23, rotation: -7},
  {time: 15.75, zoom: 920, x: 22.24, rotation: -6},
  {time: 16.85, zoom: 6800, x: 22.26, rotation: 5},
  {time: 17.55, zoom: 10500, x: contactX, rotation: 8},
  {time: 18.05, zoom: 10500, x: contactX, rotation: 8},
  {time: 18.39, zoom: 4500, x: contactX, rotation: 6},
  {time: 18.78, zoom: 325, x: 22.23, rotation: 3},
  {time: 19.07, zoom: 26, x: 21.7, rotation: 1},
  {time: 19.31, zoom: 3.75, x: 14, rotation: 0},
  {time: 19.65, zoom: 1.1, x: 0, rotation: 0},
  {time: 22.1, zoom: 1.05, x: 0, rotation: 0},
  {time: 23.32, zoom: 1.28, x: 8, rotation: -4},
  {time: 23.9, zoom: 5, x: 18, rotation: -9},
  {time: 24.6, zoom: 70, x: 22.05, rotation: -10},
  {time: 25.8, zoom: 1100, x: 22.25, rotation: -4},
  {time: 27.15, zoom: 8600, x: contactX, rotation: 7},
  {time: 28.4, zoom: 9800, x: contactX, rotation: 7},
  {time: 30, zoom: 10500, x: contactX, rotation: 6},
] as const;

const paperStops = [
  {time: 0, x: 88, gap: 120},
  {time: 2.4, x: 58, gap: 52},
  {time: 3.05, x: 46, gap: 2},
  {time: 3.15, x: 42, gap: 0},
  {time: 4.25, x: -58, gap: 0},
  {time: 4.5, x: -64, gap: 3},
  {time: 4.85, x: -68, gap: 7},
  {time: 5.28, x: -75, gap: 112},
  {time: 7.6, x: -7, gap: 120},
  {time: 7.86, x: -6.4, gap: 4.5},
  {time: 8.05, x: -6, gap: .9},
  {time: 8.15, x: -5.5, gap: 0},
  {time: 9.25, x: 2.9, gap: 0},
  {time: 9.5, x: 3, gap: .85},
  {time: 9.8, x: 3.2, gap: 2},
  {time: 10.2, x: 7, gap: 112},
  {time: 12.7, x: 6, gap: 120},
  {time: 12.94, x: .83, gap: 1.5},
  {time: 13.1, x: .70, gap: .36},
  {time: 13.2, x: .62, gap: 0},
  {time: 14.3, x: -.62, gap: 0},
  {time: 14.55, x: -.62, gap: .20},
  {time: 14.86, x: -.68, gap: .62},
  {time: 15.22, x: -5, gap: 112},
  {time: 16.4, x: -76, gap: 116},
  {time: 18, x: 65, gap: 120},
  {time: 30, x: 65, gap: 120},
] as const;

function trackValue<T extends {time: number}, K extends keyof Omit<T, 'time'>>(
  time: number,
  track: readonly T[],
  key: K,
  logarithmic = false,
) {
  const value = (index: number) => {
    const number = Number(track[index][key]);
    return logarithmic ? Math.log(number) : number;
  };
  const last = track.length - 1;
  const slope = (index: number) => {
    if (index === 0 || index === last) return 0;
    const left = (value(index) - value(index - 1)) / (track[index].time - track[index - 1].time);
    const right = (value(index + 1) - value(index)) / (track[index + 1].time - track[index].time);
    return left * right > 0 ? 2 * left * right / (left + right) : 0;
  };
  let index = track.findIndex((point) => time < point.time) - 1;
  if (index < 0) index = last - 1;
  const duration = track[index + 1].time - track[index].time;
  const start = value(index);
  const end = value(index + 1);
  if (start === end) return Number(track[index][key]);
  const progress = clamp((time - track[index].time) / duration);
  const squared = progress * progress;
  const cubed = squared * progress;
  const result = (2 * cubed - 3 * squared + 1) * start
    + (cubed - 2 * squared + progress) * duration * slope(index)
    + (-2 * cubed + 3 * squared) * end
    + (cubed - squared) * duration * slope(index + 1);
  return logarithmic ? Math.exp(result) : result;
}

export function shotAt(time: number) {
  const zoom = trackValue(time, cameraStops, 'zoom', true);
  const x = trackValue(time, cameraStops, 'x');
  const rotation = trackValue(time, cameraStops, 'rotation');
  const paperX = trackValue(time, paperStops, 'x');
  const gap = trackValue(time, paperStops, 'gap');
  const clear = residueClearAt(time);
  const wideFocus = lerp(-80, skinY(x) - Math.min(gap, 12) * .5, ease(1, 4.5, zoom));
  const detailFocus = residueFloor(x, clear) - .01;
  const y = lerp(wideFocus, detailFocus, ease(1.4, 7, zoom));
  const idleSway = 4 * Math.sin(time * 1.8) * (1 - ease(1.7, 3, time));
  return {zoom, x, y, rotation, paperX: paperX + idleSway, gap, clear};
}
