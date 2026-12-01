export const width = 720;
export const height = 1280;
export const fps = 30;
export const durationInFrames = 300;

export function phase(frame: number, from: number, to: number) {
  const t = Math.min(1, Math.max(0, (frame - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

const gauss = (x: number) => Math.exp(-x * x);

export function skinY(x: number) {
  return 727 - 47 * gauss((x - 286) / 89) + 23 * gauss((x - 385) / 56)
    - 30 * gauss((x - 474) / 90) + 7 * Math.sin(x / 102) + 3.2 * Math.sin(x / 28);
}

export function paperEdgeY(x: number) {
  return 565 + 7 * Math.sin((x - 44) / 78) - 3.8 * Math.cos(x / 31) + 1.5 * Math.sin(x / 12);
}

export const grains: {x: number; r: number; start: number | null}[] = [
  {x: 91, r: 5.0, start: null}, {x: 137, r: 7.0, start: null}, {x: 166, r: 4.0, start: null},
  {x: 190, r: 6.0, start: null}, {x: 211, r: 8.0, start: 127}, {x: 230, r: 5.0, start: 131},
  {x: 252, r: 9.0, start: 136}, {x: 272, r: 6.0, start: 141}, {x: 290, r: 11.0, start: 146},
  {x: 311, r: 6.0, start: 151}, {x: 328, r: 4.5, start: null}, {x: 347, r: 5.5, start: null},
  {x: 362, r: 6.5, start: null}, {x: 378, r: 4.5, start: null}, {x: 389, r: 7.0, start: null},
  {x: 405, r: 5.0, start: null}, {x: 426, r: 6.0, start: null}, {x: 447, r: 8.0, start: 181},
  {x: 465, r: 5.0, start: 177}, {x: 483, r: 10.0, start: 171}, {x: 502, r: 6.0, start: 167},
  {x: 523, r: 5.5, start: null}, {x: 549, r: 8.0, start: null}, {x: 577, r: 4.0, start: null},
  {x: 611, r: 6.0, start: null}, {x: 666, r: 4.0, start: null},
];

export const threadAnchors = [
  {grain: 8, rootX: 284, breakAt: 209},
  {grain: 9, rootX: 350, breakAt: 220},
  {grain: 18, rootX: 452, breakAt: 229},
];

export function sample(frame: number) {
  const approach = phase(frame, 53, 110);
  const outward = phase(frame, 122, 165);
  const backward = phase(frame, 165, 190);
  const lift = phase(frame, 190, 236);
  const push = phase(frame, 6, 93);
  const pull = phase(frame, 225, 278);
  return {
    magnification: 1 + 1.08 * push - .75 * pull,
    paperX: -30 + 104 * outward - 108 * backward + 29 * lift,
    paperY: 113 * approach + 3 * outward + 10 * backward - 163 * lift,
    tilt: 2.6 * outward - 6.5 * backward - 4.0 * lift,
    wiped: .54 * outward + .46 * backward,
    lift,
  };
}

export function grainPosition(i: number, frame: number) {
  const {x, r, start} = grains[i];
  const y = skinY(x) - r * .42;
  if (start === null) return {x, y, pickup: 0};

  const pickup = phase(frame, start, start + 11);
  const {paperX, paperY, tilt} = sample(frame);
  const localX = x - sample(start + 6).paperX;
  const along = localX - 360;
  const below = paperEdgeY(localX) + r * .50 - 565;
  const angle = tilt * Math.PI / 180;
  const attachedX = 360 + paperX + along * Math.cos(angle) - below * Math.sin(angle);
  const attachedY = 565 + paperY + along * Math.sin(angle) + below * Math.cos(angle);
  return {x: x + (attachedX - x) * pickup, y: y + (attachedY - y) * pickup, pickup};
}
