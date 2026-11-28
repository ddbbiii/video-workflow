const clamp = t => Math.max(0, Math.min(1, t));
const ease = t => t * t * (3 - 2 * t);
const deg = 180 / Math.PI;

export const motionModules = {
  'quiet-walk': {steps: [47, 47, 47, 47], beat: .56, lift: 8, arm: 5, turn: .94, lean: 2},
  'measured-step': {steps: [76], beat: 1.02, lift: 9, arm: 2, turn: .82, lean: 2},
  'waltz-glide': {steps: [27, 33, 75], beat: .54, lift: 8, arm: 4, turn: .61, lean: 1},
  'frozen-stop': {hold: 'waltz-glide'},
  'short-lunge': {steps: [106], beat: .46, lift: 13, arm: 1, turn: .83, lean: 13},
  'distance-cut': {hold: 'frozen-stop', offset: 255},
  charge: {steps: [64, 70, 76, 76, 76], beat: .235, lift: 16, arm: 10, turn: .88, lean: 16},
};

export function legAngles(hipX, x, y) {
  const dx = x - hipX;
  const distance = Math.min(Math.hypot(dx, y), 157.99);
  const bearing = Math.atan2(dx, y);
  const upper = bearing + Math.acos((80 ** 2 + distance ** 2 - 78 ** 2) / (160 * distance));
  const lower = Math.atan2(dx - 80 * Math.sin(upper), y - 80 * Math.cos(upper));
  return [upper * deg, lower * deg];
}

export function motionPose(name, seconds) {
  const profile = motionModules[name];
  if (profile.hold) {
    const held = motionPose(profile.hold, name === 'frozen-stop' ? 1.89 : 0);
    return {...held, root: name === 'distance-cut' ? (seconds >= 1.42 ? profile.offset : 0) : 0};
  }
  const started = Math.max(0, seconds - .27);
  const total = profile.steps.length;
  const step = Math.min(total - 1, Math.floor(started / profile.beat));
  const fraction = clamp(started / profile.beat - step);
  const side = step % 2;
  const before = profile.steps.slice(0, step).reduce((sum, next) => sum + next, 0);
  const after = before + profile.steps[step];
  const previous = before - (profile.steps[step - 1] ?? 12);
  const planted = [before, before];
  const swing = ease(fraction);
  const lift = Math.sin(fraction * Math.PI) ** 1.5;
  planted[side] = previous + (after - previous) * swing;
  const root = (planted[0] + planted[1]) / 2 + 6 * Math.sin(fraction * Math.PI);
  const foot = planted.map((x, i) => ({x: x - root + (i ? 9 : -9), lift: i === side ? profile.lift * lift : 0}));
  const rhythm = Math.sin(fraction * Math.PI) * (side ? -1 : 1);
  const arm = profile.arm * rhythm;
  const waltz = name === 'waltz-glide';
  return {
    root,
    foot,
    turn: profile.turn + (waltz ? .17 * rhythm : 0),
    lean: profile.lean * (.65 + .35 * lift),
    arms: [[-7 + arm, 11 + arm], [9 - arm, 21 - arm]],
    pitch: [side === 0 ? -lift * 8 : 0, side === 1 ? -lift * 8 : 0],
  };
}
