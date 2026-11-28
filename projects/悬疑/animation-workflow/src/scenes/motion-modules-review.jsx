import {makeScene2D, Node} from '@motion-canvas/2d';
import {createSignal} from '@motion-canvas/core';
import {bodyProjection, poseBody} from '../rig/body.mjs';
import {motionModules, motionPose, legAngles} from '../rig/motion-modules.mjs';
import alleyUrl from '../../assets/huaerzi-approach/alley.svg?url';
import headUrl from '../../assets/huaerzi-approach/d07-head.png?url';
import smileUrl from '../../assets/huaerzi-approach/d07-smile-atlas.png?url';

const fps = 24;
const frames = 72;
const labels = [
  '安静走路', '克制跨步', '华尔兹滑步', '异常停住', '突然跨近', '距离跳变', '克制冲刺',
];
const names = Object.keys(motionModules);
const suit = {
  build: 'slim', skinColor: '#a79b89', handRadius: 7.7, headArt: '',
  clothing: {torso: '#353640', arms: '#34343e', legs: '#30303a'},
  neckArt: '<path fill="#998b7e" d="M-13-150H13L21-111 0-100-21-111Z"/><path fill="#8b8783" d="M-21-112 0-104 21-112 0-78Z"/><path fill="#292b36" d="M-3-104H4L7-78 1-69-6-78Z"/><path fill="#494951" d="M-22-113-12-111-3-80-26-97ZM22-113 12-111 3-80 26-97Z"/>',
};

async function load(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

async function framePose(name, frame) {
  const t = frame / fps;
  const motion = name === 'frozen-stop' && t < .7
    ? motionPose('waltz-glide', .27 + 1.62 - .7 + t)
    : motionPose(name, t);
  if (name === 'frozen-stop' && t >= .7) motion.root = motionPose('waltz-glide', 1.89).root;
  const hips = bodyProjection(motion.turn, suit.build).hips;
  const ankles = motion.foot.map(({x, lift}, i) => {
    const pitch = motion.pitch[i] * Math.PI / 180;
    return {x: x - 12 * Math.cos(pitch), y: -lift - (12 * Math.sin(pitch) + 12 * Math.cos(pitch))};
  });
  const hipHeight = Math.min(166, ...ankles.map((a,i) => Math.sqrt(157.8 ** 2 - (a.x - hips[i]) ** 2) - a.y));
  const legs = ankles.map((a, i) => legAngles(hips[i], a.x, a.y + hipHeight));
  const body = poseBody({turn: motion.turn, lean: motion.lean, arms: motion.arms, legs, feet: motion.pitch}, suit);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="740" height="820" viewBox="-185 -220 370 410">' + body.svg + '</svg>';
  return {...motion, hipHeight, image: await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg))};
}

class Review extends Node {
  constructor(art, poses, index) {
    super({});
    this.art = art;
    this.poses = poses;
    this.index = index;
  }

  draw(ctx) {
    const frame = Math.min(this.index(), names.length * frames - 1);
    const i = Math.floor(frame / frames);
    const pose = this.poses[frame];
    const scale = 1.58;
    const x = 1020 + pose.root * scale;
    const ground = 908;
    ctx.save();
    ctx.translate(-960, -540);
    ctx.drawImage(this.art.alley, 0, 0, 1920, 1080);
    ctx.fillStyle = '#10162092';
    ctx.fillRect(0, 0, 1920, 1080);
    for (const foot of pose.foot) {
      ctx.fillStyle = '#0a0d16aa';
      ctx.beginPath();
      ctx.ellipse(x + foot.x * scale, ground + 1, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(x, ground - pose.hipHeight * scale);
    ctx.scale(scale, scale);
    ctx.drawImage(pose.image, -185, -220, 370, 410);
    ctx.translate(pose.lean + pose.turn * 3, -154);
    ctx.rotate(-.12);
    const headScale = 69 / 672;
    ctx.drawImage(this.art.head, -34.5, -63, 69, 803 * headScale);
    ctx.drawImage(this.art.smile, 320, 120, 320, 120,
      -34.5 + 187 * headScale, -63 + 537 * headScale, 320 * headScale, 120 * headScale);
    ctx.restore();
    ctx.font = '600 54px "Hiragino Sans GB", sans-serif';
    ctx.fillStyle = '#eee9e1';
    ctx.fillText(labels[i], 91, 122);
    ctx.restore();
  }
}

export default makeScene2D(function* (view) {
  const [alley, head, smile] = yield Promise.all([alleyUrl, headUrl, smileUrl].map(load));
  const poses = [];
  for (const name of names) {
    const strip = yield Promise.all(Array.from({length: frames}, (_, frame) => framePose(name, frame)));
    poses.push(...strip);
  }
  const index = createSignal(0);
  view.add(new Review({alley, head, smile}, poses, index));
  for (let frame = 0; frame < poses.length; frame += 1) {
    index(frame);
    yield;
  }
});
