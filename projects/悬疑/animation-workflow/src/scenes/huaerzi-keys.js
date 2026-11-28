import {makeScene2D, Node} from '@motion-canvas/2d';
import {createSignal} from '@motion-canvas/core';
import {bodyProjection, poseBody} from '../rig/body.mjs';
import {referenceFaceArt} from '../rig/face-art-reference-v2.mjs';
import {motionPose, legAngles} from '../rig/motion-modules.mjs';
import shots from './huaerzi-key-shots.json';
import alleyUrl from '../../assets/huaerzi-approach/alley.svg?url';
import headUrl from '../../assets/huaerzi-approach/d07-head.png?url';
import smileUrl from '../../assets/huaerzi-approach/d07-smile-atlas.png?url';

const fps = 24;
const width = 1920;
const height = 1080;
const headAnchorY = 400;
const headWidth = 69;
const headHeight = headWidth * 803 / 672;
const headX = -headWidth / 2;
const headY = -headHeight + 2.8;
const smileArtScale = headWidth / 672;
const radians = Math.PI / 180;
const clamp = value => Math.max(0, Math.min(value, 1));
const mix = (a, b, p) => a + (b - a) * p;
const progress = (t, start, end) => clamp((t - start) / (end - start));
const ease = p => p * p * (3 - 2 * p);
const between = (t, start, end) => ease(progress(t, start, end));
const poseSteps = 32;
const danceOut = {steps: [0, .17, .37, 1], split: [0, .35, .68, 1]};
const darkSuit = {
  build: 'slim',
  skinColor: '#a79b89',
  handRadius: 7.7,
  headArt: '',
  clothing: {
    style: 'work-jacket', color: '#353640', shadow: '#292a34',
    torso: '#353640', arms: '#34343e', legs: '#30303a',
  },
  neckArt: '<path fill="#9b8e7e" d="M-14-151Q-12-132-16-120L-24-111 0-102 24-111 15-122 13-151Z"/><path fill="#918d89" d="M-23-111 0-104 23-111 3-77H-3Z"/><path fill="#292b36" d="M-4-107H4L7-102 4-96 9-76 0-66-8-76-4-96-7-102Z"/><path fill="#494951" d="M-22-113-12-111-3-80-26-97ZM22-113 12-111 3-80 26-97Z"/>',
};
const walker = {
  skinColor: '#c4b9aa',
  clothing: {
    style: 'work-jacket', color: '#464d52', shadow: '#394148',
    torso: '#464d52', arms: '#454b50', legs: '#343b43',
  },
};
const backHead = '<path fill="#303137" d="M-35-172Q-33-208 3-208 38-204 37-165L24-147 3-143-24-152Z"/>';
const backSuit = {
  ...darkSuit,
  headArt: backHead,
  neckArt: '<path fill="#8d8075" d="M-13-151H13L20-116Q0-108-20-116Z"/>',
};

function loadImage(url) {
  const img = new Image();
  img.src = url;
  return img.decode().then(() => img);
}

function leanLeg(hip, ankleX, ankleY) {
  const thigh = 80;
  const shin = 78;
  const dx = ankleX - hip;
  const d = Math.min(Math.hypot(dx, ankleY), thigh + shin - .2);
  const axis = Math.atan2(dx, ankleY);
  const upper = axis + Math.acos((thigh ** 2 + d ** 2 - shin ** 2) / (2 * thigh * d));
  return [upper / radians, Math.atan2(dx - thigh * Math.sin(upper), ankleY - thigh * Math.cos(upper)) / radians];
}

function gait(mode, phase) {
  const module = mode === 'dance' || mode === 'awayDance' ? 'waltz-glide'
    : mode === 'walk' ? 'quiet-walk'
      : mode === 'run' || mode === 'escape' ? 'charge' : 'frozen-stop';
  const motion = motionPose(module, phase * (module === 'charge' ? .235 * 5 : module === 'waltz-glide' ? .54 * 3 : .56 * 2));
  const moving = module !== 'frozen-stop';
  const dance = module === 'waltz-glide';
  const run = module === 'charge';
  const sine = Math.sin(phase * Math.PI * 2);
  const back = mode === 'awayDance' || mode === 'away' || mode === 'escape';
  const isWalker = ['walk', 'escape', 'witness', 'alert', 'fear'].includes(mode);
  const turn = mode === 'witness' ? .76 : motion.turn;
  const build = isWalker ? walker : back ? backSuit : darkSuit;
  const spec = isWalker
    ? {...build, headArt: back ? backHead : referenceFaceArt({role: 'walker', expression: mode === 'fear' ? 'fear' : mode === 'alert' ? 'alert' : 'ordinary', hair: '#272a2d'})}
    : build;
  const height = mode === 'crouch' ? 117 : dance ? 153 + 2 * Math.abs(sine) : moving ? 145 : 156;
  const hips = bodyProjection(turn, spec.build).hips;
  const legs = hips.map((hip, index) => {
    if (mode === 'crouch') return legAngles(hip, (index ? 19 : -19), height - 4);
    const foot = motion.foot[index] ?? {x: 0, lift: 0};
    return legAngles(hip, foot.x + hip * .72, height - foot.lift);
  });
  const arms = dance || run || mode === 'walk' ? motion.arms
      : mode === 'crouch' ? [[-12, 12], [13, 16]]
        : mode === 'fear' ? [[-18, 14], [24, 68]] : [[-17 + 19 * sine, 6 + 23 * sine], [16 - 19 * sine, 24 - 20 * sine]];
  const lean = mode === 'crouch' ? 3 : motion.lean + motion.shoulderSway;
  const feet = motion.pitch ?? [0, 0];
  const {svg, ankles} = poseBody({turn, lean, arms, legs, feet}, spec);
  return {svg, height, lean, turn, ankles, hasD07Face: !isWalker && !back};
}

async function poseStrip(mode, headDataUrl, smileDataUrl) {
  const animated = ['walk', 'dance', 'awayDance', 'run', 'escape'].includes(mode);
  return Promise.all(Array.from({length: animated ? poseSteps : 1}, async (_, index) => {
    const pose = gait(mode, index / poseSteps);
    const faceGrin = mode === 'crouch' ? .08 : mode === 'run' || mode === 'escape' ? .55 : .24;
    const faceIndex = Math.round(faceGrin * 24);
    const faceCellX = faceIndex % 5 * 320;
    const faceCellY = Math.floor(faceIndex / 5) * 120;
    const face = pose.hasD07Face
      ? `<g transform="translate(${pose.lean + pose.turn * 3},${headAnchorY})"><image href="${headDataUrl}" x="${headX}" y="${headY}" width="${headWidth}" height="${headHeight}"/><svg x="${headX + 187 * smileArtScale}" y="${headY + 537 * smileArtScale}" width="${320 * smileArtScale}" height="${120 * smileArtScale}" viewBox="${faceCellX} ${faceCellY} 320 120"><image href="${smileDataUrl}" width="1600" height="600"/></svg></g>`
      : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="740" height="820" viewBox="-185 -220 370 410">${pose.svg}${face}</svg>`;
    return {...pose, image: await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg))};
  }));
}

function actor(mode, x, ground, phase = 0, options = {}) {
  const scale = options.scale ?? (.19 + (ground - 475) * .00235) * (mode === 'walk' || mode === 'witness' ? .91 : 1);
  return {mode, x, ground, phase, scale, side: options.side ?? 1, widthFactor: options.widthFactor ?? 1, light: options.light ?? .94, grin: options.grin ?? .24, tilt: options.tilt ?? -.09};
}

function cycle(t, start, end, count) {
  const amount = progress(t, start, end) * count;
  const phase = amount % 1;
  const step = Math.min(danceOut.steps.length - 2, danceOut.split.findLastIndex(value => value <= phase));
  const advanced = mix(danceOut.steps[step], danceOut.steps[step + 1], between(phase, danceOut.split[step], danceOut.split[step + 1]));
  return {phase, distance: (Math.floor(amount) + advanced) / count};
}

function danceAt(t, start, end, count) {
  const {phase, distance} = cycle(t, start, end, count);
  return actor('dance', mix(1430, 1190, distance), mix(575, 803, distance), phase, {side: -1});
}

function danceShot(t) {
  const dancer = danceAt(t, 24.433, 38.133, 5);
  if (t < 29.833) return {actors: [dancer], camera: [1090, 532, 1.13]};
  if (t < 33.6) return {actors: [dancer], camera: [dancer.x - 60, dancer.ground - 145, 2.05]};
  if (t < 36.1) return {actors: [dancer], camera: [dancer.x - 48, dancer.ground - 145, 2.25]};
  return {actors: [dancer, actor('witness', 160, 973, 0, {side: 1})], camera: [960, 540, 1]};
}

function crossShot(t) {
  const dancer = actor('stop', 1410, 705, 0, {side: -1});
  const step = between(t, 54.8, 59.05);
  const witness = actor('walk', mix(1440, 633, step), mix(950, 900, step), (t - 54.8) * 2.13, {side: -1});
  if (t < 56.967) return {actors: [dancer, witness], camera: [960, 540, 1]};
  if (t < 59.2) return {actors: [witness], camera: [Math.max(640, witness.x), 729, 1.36]};
  const stopped = actor('alert', 640, 900, 0, {side: 1});
  if (t < 61.433) return {actors: [dancer, stopped], camera: [960, 540, 1]};
  if (t < 63.2) return {actors: [dancer], camera: [1380, 676, 2.8]};
  return {actors: [dancer, stopped], camera: [960, 564, 1.05]};
}

function relocateShot(t) {
  const dancer = actor('stop', 1410, 705, 0, {side: -1});
  const back = between(t, 72.133, 76.3);
  const witness = actor('walk', mix(640, 320, back), mix(900, 953, back), t * 2, {side: -1});
  const originalView = [960, 558, 1.04];
  if (t < 75.85) return {actors: [dancer, witness], camera: originalView};
  if (t < 77.4) return {actors: [witness], camera: [390, 504, 1.65]};
  if (t < 79.3) return {actors: [], camera: originalView};
  const crouched = actor('crouch', 253, 730, 0, {light: .60, side: 1, scale: 1.18, tilt: -.20, grin: .08});
  return {actors: [crouched], camera: [315 - 24 * between(t, 79.3, 82.433), 445, 3.8]};
}

function chaseShot(t) {
  const far = cycle(t, 113.967, 120.72, 3);
  const departing = actor('awayDance', mix(1164, 922, far.distance), mix(830, 514, far.distance), far.phase, {light: mix(.9, .53, far.distance)});
  if (t < 120.72) return {actors: [departing], camera: [960, 540, 1]};
  if (t < 123.2) {
    const turn = between(t, 122.28, 123.1);
    const front = turn >= .5;
    const d = actor(front ? 'stop' : 'away', 922, 514, 0, {
      light: mix(.55, .60, turn), side: front ? -1 : 1,
      widthFactor: .44 + .56 * Math.abs(Math.cos(turn * Math.PI)),
    });
    return {actors: [d], camera: [960, 540, 1]};
  }
  if (t < 128.5) {
    const charge = progress(t, 123.2, 128.5) ** 1.72;
    const d = actor('run', mix(922, 923, charge), mix(514, 1090, charge), (t - 123.2) * (2.2 + charge * .45), {grin: .55, tilt: .05});
    return {actors: [d], camera: [960, 540, 1.04]};
  }
  if (t < 130.97) {
    const escape = progress(t, 128.5, 130.97);
    const d = actor('escape', mix(1080, 340, escape), mix(886, 689, escape), (t - 128.5) * 3.4, {side: -1});
    return {actors: [d], camera: [850 + 88 * escape, 546, 1.1]};
  }
  const escape = progress(t, 130.97, 132.9);
  return {actors: [actor('escape', mix(1430, 1160, escape), mix(897, 853, escape), (t - 130.97) * 3, {side: -1})], camera: [960, 540, 1], mainRoad: true, t};
}

const shotsById = {dance: danceShot, cross: crossShot, relocate: relocateShot, chase: chaseShot};
const shotFrames = shots.map(shot => Math.ceil((shot.end - shot.start) * fps));
let offset = 0;
const lastFrames = shotFrames.map(frames => (offset += frames));

function drawActor(ctx, fig, art) {
  const strip = art.poses[fig.mode];
  const at = Math.floor((((fig.phase % 1) + 1) % 1) * strip.length);
  const p = strip[at];
  ctx.save();
  ctx.fillStyle = '#11182288';
  ctx.beginPath();
  const footCenter = (p.ankles[0][0] + p.ankles[1][0]) / 2;
  ctx.ellipse(fig.x + (footCenter + 3) * fig.side * fig.scale, fig.ground - 1, 48 * fig.scale, 10 * fig.scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(fig.x, fig.ground - fig.scale * (p.height + 9));
  ctx.scale(fig.side * fig.scale * fig.widthFactor, fig.scale);
  ctx.filter = `brightness(${fig.light}) saturate(.75)`;
  ctx.drawImage(p.image, -185, -220, 370, 410);
  ctx.restore();
}

function mainRoad(ctx, t) {
  ctx.fillStyle = '#3c454b';
  ctx.fillRect(0, 0, 1920, 1080);
  ctx.fillStyle = '#52616a';
  ctx.fill(new Path2D('M0 550H1920V950H0Z'));
  ctx.fillStyle = '#59616a';
  ctx.fill(new Path2D('M0 930 1920 804V1080H0Z'));
  ctx.fillStyle = '#252f3a';
  ctx.fill(new Path2D('M0 557V180H250V105H560V500H800V280H1010V50H1320V200H1620V120H1920V535Z'));
  ctx.strokeStyle = '#b1aa89';
  ctx.lineWidth = 7;
  ctx.setLineDash([125, 135]);
  ctx.stroke(new Path2D('M0 745 1920 700'));
  ctx.setLineDash([]);
  for (const x of [301, 974, 1651]) {
    ctx.strokeStyle = '#262c31';
    ctx.lineWidth = 10;
    ctx.stroke(new Path2D(`M${x} 550V215Q${x - 21} 184 ${x - 76} 200`));
    const haze = ctx.createRadialGradient(x - 74, 200, 2, x - 74, 200, 167);
    haze.addColorStop(0, '#edd39a88');
    haze.addColorStop(1, '#edd39a00');
    ctx.fillStyle = haze;
    ctx.fillRect(x - 249, 24, 350, 350);
    ctx.fillStyle = '#f7dfae';
    ctx.fillRect(x - 91, 194, 34, 8);
  }
  const car = 310 + (t - 130.97) * 453;
  ctx.save();
  ctx.translate(car, 640);
  ctx.fillStyle = '#333a42';
  ctx.fill(new Path2D('M-130 10-99-17-42-57H57L105-19 147-8 153 32H-139Z'));
  ctx.fillStyle = '#797c78';
  ctx.fill(new Path2D('M-72-20-35-49H55L90-20Z'));
  ctx.fillStyle = '#252c34';
  ctx.fill(new Path2D('M-94 28a20 20 0 1 0 40 0 20 20 0 1 0-40 0M79 28a20 20 0 1 0 40 0 20 20 0 1 0-40 0'));
  ctx.fillStyle = '#eee0bd';
  ctx.fillRect(127, 0, 23, 9);
  ctx.restore();
}

class KeyShotReel extends Node {
  constructor(art, index) {
    super({});
    this.art = art;
    this.index = index;
  }

  draw(ctx) {
    const frame = Math.min(this.index(), lastFrames.at(-1) - 1);
    const shotIndex = lastFrames.findIndex(end => frame < end);
    const shot = shots[shotIndex];
    const t = shot.start + (frame - (lastFrames[shotIndex - 1] ?? 0)) / fps;
    const state = shotsById[shot.id](t);
    const [x, y, scale] = state.camera;
    ctx.save();
    ctx.translate(-width / 2, -height / 2);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);
    const insetX = width / (2 * scale);
    const insetY = height / (2 * scale);
    ctx.translate(
      -Math.max(insetX, Math.min(width - insetX, x)),
      -Math.max(insetY, Math.min(height - insetY, y)),
    );
    ctx.drawImage(this.art.alley, 0, 0);
    if (state.mainRoad) mainRoad(ctx, state.t);
    state.actors.sort((a, b) => a.ground - b.ground).forEach(fig => drawActor(ctx, fig, this.art));
    ctx.restore();
    const vignette = ctx.createRadialGradient(960, 500, 460, 960, 540, 1080);
    vignette.addColorStop(0, '#0b101a00');
    vignette.addColorStop(1, '#0b101a64');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

export default makeScene2D(function* (view) {
  const names = ['dance', 'walk', 'witness', 'stop', 'alert', 'fear', 'crouch', 'awayDance', 'away', 'run', 'escape'];
  const [alley, head, smile] = yield Promise.all([alleyUrl, headUrl, smileUrl].map(loadImage));
  const canvas = document.createElement('canvas');
  canvas.width = head.naturalWidth;
  canvas.height = head.naturalHeight;
  canvas.getContext('2d').drawImage(head, 0, 0);
  const headDataUrl = canvas.toDataURL('image/png');
  const smileCanvas = document.createElement('canvas');
  smileCanvas.width = smile.naturalWidth;
  smileCanvas.height = smile.naturalHeight;
  smileCanvas.getContext('2d').drawImage(smile, 0, 0);
  const smileDataUrl = smileCanvas.toDataURL('image/png');
  const strips = yield Promise.all(names.map(name => poseStrip(name, headDataUrl, smileDataUrl)));
  const poses = Object.fromEntries(names.map((name, index) => [name, strips[index]]));
  const params = new URLSearchParams(globalThis.location?.search);
  const startFrame = Number(params.get('startFrame') ?? 0);
  const index = createSignal(startFrame);
  view.add(new KeyShotReel({alley, head, smile, poses}, index));
  for (let frame = startFrame; frame < lastFrames.at(-1); frame += 1) {
    index(frame);
    yield;
  }
});
