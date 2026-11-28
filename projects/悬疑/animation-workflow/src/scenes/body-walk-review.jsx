import {makeScene2D, Node} from '@motion-canvas/2d';
import {createSignal, tween, waitFor} from '@motion-canvas/core';
import {poseBody, bodyProjection} from '../rig/body.mjs';

const fps = 24;
const turn = 1;
const hips = bodyProjection(turn).hips;
const thigh = 80, shin = 78;
const degrees = 180 / Math.PI;

function ease(time, from, to) {
  const p = Math.max(0, Math.min(1, (time - from) / (to - from)));
  return p * p * (3 - 2 * p);
}

function stride(time, start, finish, from, to) {
  const p = ease(time, start, finish);
  return {
    x: from + (to - from) * p,
    lift: 27 * Math.sin(Math.PI * p),
    pitch: 13 * Math.sin(2 * Math.PI * p),
  };
}

function solveLeg(x, y) {
  const length = Math.hypot(x, y);
  const angle = Math.atan2(x, y) + Math.acos((length ** 2 + thigh ** 2 - shin ** 2) / (2 * thigh * length));
  return [angle * degrees, Math.atan2(x - thigh * Math.sin(angle), y - thigh * Math.cos(angle)) * degrees];
}

export function walkingPose(time) {
  const feet = [stride(time,.55,1.39,-19,111), stride(time,1.48,2.34,20,158)];
  const rootX = 133 * ease(time,.44,2.62);
  const reachX = feet.map((foot,i) => foot.x - rootX - hips[i]);
  // Lower the pelvis enough to keep both ankles reachable through weight transfer.
  const supportHeight = Math.min(...feet.map((foot,i) =>
    Math.sqrt(155 ** 2 - reachX[i] ** 2) + foot.lift));
  const settle = 2.1 * Math.sin(Math.PI * ease(time,2.25,2.74));
  const height = supportHeight - settle;
  const swingAt = t => ease(t,.48,1.30) - 2 * ease(t,1.30,2.18) + ease(t,2.18,2.74);
  const swing = swingAt(time);
  const follow = swingAt(time - .09);
  const pose = {
    turn, lean: 4 * (ease(time,.35,.8) - ease(time,2.15,2.69)),
    arms: [[-8-21*swing,-5-18*follow],[5+21*swing,12+23*follow]],
    legs: feet.map((foot,i) => solveLeg(reachX[i], height - foot.lift)),
    feet: feet.map(foot => foot.pitch),
  };
  return {pose, rootX, height, feet};
}

function makeFrame(time, appearance, stage) {
  const {pose, rootX, height, feet} = walkingPose(time);
  const target = stage.handTarget?.(time, {pose, rootX, height});
  if (target) pose.handTargets = [null, target];
  const body = poseBody(pose, {thigh, shin, ...appearance?.(time)});
  if (target && Math.hypot(body.hands[1][0]-target[0],body.hands[1][1]-target[1])>.001) {
    throw new Error('Hand missed its contact target');
  }
  for (const [i, ankle] of body.ankles.entries()) {
    if (Math.hypot(ankle[0]+rootX-feet[i].x, ankle[1]-height+feet[i].lift) > .001) {
      throw new Error('Walk pose misses the ankle target');
    }
  }
  const marks = Array.from({length:23}, (_,i) => `M${80+i*80} 952v8`).join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
    <rect width="1920" height="1080" fill="#f6f5ee"/><path d="M80 952h1760 ${marks}" stroke="#c7c7bf" stroke-width="2"/>
    ${stage.background ?? ""}
    <g transform="translate(${stage.originX ?? 794} 949) scale(2.18) translate(${rootX} ${-height-13})">${body.svg}</g></svg>`;
}

async function frameImage(frame, appearance, stage) {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(makeFrame(frame / fps, appearance, stage));
  await img.decode();
  return img;
}

class WalkPreview extends Node {
  constructor(frames, index) { super({}); this.frames = frames; this.index = index; }
  draw(context) { context.drawImage(this.frames[this.index()], -960, -540); }
}

export const walkScene = (seconds, appearance, stage = {}) => makeScene2D(function* (view) {
  const frames = yield Promise.all(Array.from({length:fps*seconds}, (_,i) => frameImage(i, appearance, stage)));
  const index = createSignal(0);
  view.add(new WalkPreview(frames, index));
  yield* tween(seconds, p => index(Math.min(frames.length-1, Math.round(p * frames.length))));
  yield* waitFor(1/fps);
});

export default walkScene(4);
