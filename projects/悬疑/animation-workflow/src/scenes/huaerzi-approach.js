import {makeScene2D, Node} from '@motion-canvas/2d';
import {createSignal} from '@motion-canvas/core';
import {bodyProjection, poseBody} from '../rig/body.mjs';
import alleyUrl from '../../assets/huaerzi-approach/alley.svg?url';
import headUrl from '../../assets/huaerzi-approach/d07-head.png?url';
import smileAtlasUrl from '../../assets/huaerzi-approach/d07-smile-atlas.png?url';

const width = 1920;
const height = 1080;
const fps = 24;
const frames = 144;
const cut = 96;
const stopFrame = 69;
const radians = Math.PI / 180;
const thigh = 80;
const shin = 78;
const headWidth = 66;
const headHeight = headWidth * 803 / 672;
const headAnchorY = -135;
const smileCellWidth = 320;
const smileCellHeight = 120;
const smileAtlasColumns = 5;
const smileLastPose = 24;
// The atlas crop and the head cutout share the coordinates of the D07 reference.
const smileOffsetX = 795 + 72 - 680;
const smileOffsetY = 480 + 64 - 7;
const smileStartFrame = cut + 4;
const smileEndFrame = cut + 31;
const turn = 0.43;
const stepPlan = [
  {leg: 1, start: 0.52, end: 1.13, from: 0.00, to: 0.32, lift: 42},
  {leg: 0, start: 1.13, end: 1.69, from: 0.10, to: 0.675, lift: 76},
  {leg: 1, start: 1.69, end: 2.23, from: 0.32, to: 0.754, lift: 75},
];
const neutralSuit = {
  build: 'slim', skinColor: '#9f9382', thigh, shin, handRadius: 7.7, headArt: '',
  clothing: {torso: '#353640', arms: '#34343e', legs: '#30303a'},
  neckArt: `<g stroke="#252531" stroke-width="1.7">
    <path fill="#9b8e7e" d="M-14-151Q-12-132-16-120L-26-112 1-99 27-112 15-122 13-151Z"/>
    <path fill="#675d59" stroke="none" d="M-14-143Q0-134 13-143L15-124Q-2-130-15-137Z"/>
    <path fill="#8b8580" d="M-23-113-11-120 0-112 12-119 25-111 5-76-6-76Z"/>
    <path fill="#38343b" d="M-5-109 3-108 7-100 4-95 9-79 0-65-8-78-4-96-8-100Z"/>
    <path fill="#464550" d="M-23-113-15-111-7-96-4-75-27-96-22-101-30-104Z"/>
    <path fill="#41414c" d="M24-113 16-111 7-96 3-75 26-96 21-101 29-103Z"/>
    <path stroke="#77737a" opacity=".42" fill="none" d="M-24-100-12-87M15-86l8-12"/>
  </g>`,
};

const clamp = (number, low = 0, high = 1) => Math.max(low, Math.min(high, number));
const mix = (a, b, amount) => a + (b - a) * amount;
const range = (time, from, to) => clamp((time - from) / (to - from));
const smooth = amount => amount * amount * (3 - 2 * amount);

function toePosition(depth, leg) {
  const side = leg === 0 ? -1 : 1;
  return {x: 1443 - 384 * depth + side * (15 + 10 * depth), y: 621 + 314 * depth + side * 3};
}

function toeAt(time, leg) {
  let previous = toePosition(leg === 0 ? 0.10 : 0, leg);
  for (const step of stepPlan) {
    if (step.leg !== leg || time < step.start) continue;
    const finish = toePosition(step.to, leg);
    if (time >= step.end) {
      previous = finish;
      continue;
    }
    const phase = range(time, step.start, step.end);
    const from = toePosition(step.from, leg);
    const high = Math.sin(Math.PI * phase);
    return {
      x: mix(from.x, finish.x, smooth(phase)),
      y: mix(from.y, finish.y, smooth(phase)) - step.lift * high ** 1.25,
      groundX: mix(from.x, finish.x, smooth(phase)),
      groundY: mix(from.y, finish.y, smooth(phase)),
      lift: high,
      pitch: 19 - 17 * high,
    };
  }
  return {...previous, groundX: previous.x, groundY: previous.y, lift: 0, pitch: 19 - 17 * smooth(range(time, 2.24, 2.57))};
}

function legAngles(hipX, x, y) {
  const dx = x - hipX;
  const distance = Math.min(Math.hypot(dx, y), thigh + shin - 0.02);
  const bearing = Math.atan2(dx, y);
  const upper = bearing + Math.acos(clamp((thigh ** 2 + distance ** 2 - shin ** 2) / (2 * thigh * distance), -1, 1));
  const lower = Math.atan2(dx - thigh * Math.sin(upper), y - thigh * Math.cos(upper));
  return [upper / radians, lower / radians];
}

function sequencePose(frame) {
  const time = Math.min(frame, stopFrame) / fps;
  const travel = range(time, 0.48, 2.39);
  const easing = 0.62 * travel + 0.38 * smooth(travel);
  const depth = mix(0.028, 0.716, easing);
  const size = 0.91 + depth * 0.87;
  const center = toePosition(depth, 0);
  const x = center.x + 22;
  const feet = [toeAt(time, 0), toeAt(time, 1)];
  const ankle = feet.map(foot => {
    const angle = foot.pitch * radians;
    const dx = 24 * Math.cos(angle) - 11.8 * Math.sin(angle);
    const dy = 24 * Math.sin(angle) + 11.8 * Math.cos(angle);
    return {x: (x - foot.x) / size - dx, y: foot.y - size * dy};
  });
  const hips = bodyProjection(turn, neutralSuit.build).hips;
  const initialCrouch = 1 - smooth(range(time, 0.15, 0.85));
  const braking = Math.sin(Math.PI * range(time, 2.13, 2.57));
  const rhythm = Math.sin(time * 11.1 - 1.0) * smooth(range(time, 0.48, 0.75)) * (1 - smooth(range(time, 2.18, 2.57)));
  const settled = smooth(range(time, 2.26, 2.70));
  const hipHeight = mix(135, 148, settled) - 37 * initialCrouch - 10 * braking + 3.6 * Math.abs(rhythm);
  let y = center.y - size * hipHeight;
  ankle.forEach((point, leg) => {
    const maxVertical = Math.sqrt(Math.max(0, (thigh + shin - 1.5) ** 2 - (point.x - hips[leg]) ** 2));
    y = Math.max(y, point.y - maxVertical * size);
  });
  const lean = 7 * rhythm + 19 * initialCrouch + 10.5 * braking;
  const pose = {
    turn, lean,
    arms: [[-16 - 20 * rhythm, 4 - 12 * rhythm], [13 + 28 * rhythm, 19 + 30 * rhythm]],
    legs: ankle.map((point, leg) => legAngles(hips[leg], point.x, (point.y - y) / size)),
    feet: feet.map(foot => foot.pitch),
  };
  const light = mix(.57, .94, smooth(range(depth, .12, .70)));
  return {x, y, size, feet, pose, light, headAngle: (-2.1 + 2.6 * initialCrouch - 2.2 * rhythm) * radians};
}

function loadImage(src) {
  const bitmap = new Image();
  bitmap.src = src;
  return bitmap.decode().then(() => bitmap);
}

function bodyImage(data) {
  const {svg} = poseBody(data.pose, neutralSuit);
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="740" height="808" viewBox="-185 -200 370 404">${svg}</svg>`;
  return loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source));
}

function drawShadow(context, actor) {
  const contact = actor.feet.filter(foot => foot.lift === 0);
  const centerX = contact.reduce((sum, foot) => sum + foot.x, 0) / contact.length;
  const centerY = contact.reduce((sum, foot) => sum + foot.y, 0) / contact.length;
  context.save();
  context.translate(centerX, centerY + 3);
  context.scale(1, .24);
  const radius = 42 * actor.size + 18;
  const shadow = context.createRadialGradient(0, 0, radius * .14, 0, 0, radius);
  shadow.addColorStop(0, 'rgba(13,17,25,.68)');
  shadow.addColorStop(1, 'rgba(13,17,25,0)');
  context.fillStyle = shadow;
  context.fillRect(-radius, -radius, 2 * radius, 2 * radius);
  context.restore();
  for (const foot of contact) {
    context.fillStyle = 'rgba(13,16,25,.40)';
    context.beginPath();
    context.ellipse(foot.x + 6, foot.y + .6, 12 * actor.size, 3.8 * actor.size, -.01, 0, 2 * Math.PI);
    context.fill();
  }
}

function drawDancer(context, actor, art, frame) {
  context.save();
  context.translate(actor.x, actor.y);
  context.scale(-actor.size, actor.size);
  context.filter = `brightness(${actor.light}) saturate(.78)`;
  context.drawImage(actor.body, -185, -200, 370, 404);
  context.translate(actor.pose.lean + actor.pose.turn * 3, headAnchorY);
  context.scale(-1, 1);
  context.rotate(actor.headAngle);
  const headX = -headWidth / 2;
  const headY = -headHeight + 2.8;
  const artScale = headWidth / 672;
  context.drawImage(art.head, headX, headY, headWidth, headHeight);
  const smileAmount = smooth(range(frame, smileStartFrame, smileEndFrame));
  const smilePose = Math.round(smileAmount * smileLastPose);
  context.drawImage(
    art.smileAtlas,
    (smilePose % smileAtlasColumns) * smileCellWidth,
    Math.floor(smilePose / smileAtlasColumns) * smileCellHeight,
    smileCellWidth, smileCellHeight,
    headX + smileOffsetX * artScale, headY + smileOffsetY * artScale,
    smileCellWidth * artScale, smileCellHeight * artScale,
  );
  context.restore();
}

function shadeFrame(context, close) {
  const vignette = context.createRadialGradient(1035, 465, close ? 405 : 480, 970, 550, 1150);
  vignette.addColorStop(0, 'rgba(10,13,22,0)');
  vignette.addColorStop(1, 'rgba(8,11,19,.54)');
  context.fillStyle = vignette;
  context.fillRect(0, 0, width, height);
}

function drawWitness(context) {
  context.fillStyle = '#171c25';
  context.fill(new Path2D('M0 715Q53 706 85 744Q103 772 99 815L96 831 107 855 96 861Q95 895 77 909L76 937Q119 949 142 979 166 1010 182 1080H0Z'));
  context.fillStyle = '#212a34';
  context.fill(new Path2D('M0 936Q48 935 68 920L83 934 77 949Q125 960 145 1000L175 1080H0Z'));
  context.strokeStyle = '#38424c';
  context.lineWidth = 3;
  context.stroke(new Path2D('M76 940Q116 954 139 990'));
}

class ApproachShot extends Node {
  constructor(art, actors, index) {
    super({});
    this.art = art;
    this.actors = actors;
    this.index = index;
  }

  draw(context) {
    const index = this.index();
    const actor = this.actors[Math.min(index, stopFrame)];
    const close = index >= cut;
    context.save();
    context.translate(-width / 2, -height / 2);
    context.save();
    if (close) {
      const headX = actor.x - (actor.pose.lean + turn * 3) * actor.size;
      const headY = actor.y + headAnchorY * actor.size;
      context.translate(width / 2, height / 2);
      context.scale(4.15, 4.15);
      context.translate(-(headX - 9), -(headY - 8));
    }
    context.drawImage(this.art.alley, 0, 0);
    drawShadow(context, actor);
    drawDancer(context, actor, this.art, index);
    context.restore();
    if (!close) drawWitness(context);
    shadeFrame(context, close);
    context.restore();
  }
}

export default makeScene2D(function* (view) {
  const [alley, head, smileAtlas] = yield Promise.all([alleyUrl, headUrl, smileAtlasUrl].map(loadImage));
  const actors = Array.from({length: stopFrame + 1}, (_, frame) => sequencePose(frame));
  const sprites = yield Promise.all(actors.map(bodyImage));
  actors.forEach((actor, index) => { actor.body = sprites[index]; });
  const index = createSignal(0);
  view.add(new ApproachShot({alley, head, smileAtlas}, actors, index));
  for (let frame = 0; frame < frames; frame += 1) {
    index(frame);
    yield;
  }
});
