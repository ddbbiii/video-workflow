import {mkdir, writeFile} from 'node:fs/promises';
import {poseBody} from '../src/rig/body.mjs';

const poses = [
  {name:'自然站立', x:153, turn:0, arms:[[-15,-7],[14,5]], legs:[[-6,-2],[6,1]]},
  {name:'屈肘伸手', x:124, turn:.55, lean:4, arms:[[-16,-8],[28,93]], legs:[[-6,-7],[6,4]]},
  {name:'单脚承重', x:153, turn:.55, lean:-12, arms:[[-23,-32],[22,60]], legs:[[9,-1],[55,-37]], feet:[0,13]},
  {name:'坐下', x:103, turn:1, lean:-4, arms:[[12,57],[18,65]], legs:[[88.1,-13],[89,8]]},
];
const output = new URL('../output/body-review/', import.meta.url);
await mkdir(output,{recursive:true});
const panels = poses.map((pose, i) => {
  const body = poseBody(pose);
  const y = 454 - 13 - Math.max(...body.ankles.map(p => p[1]));
  const stool = i === 3 ? `<g fill="#b9c2bd" stroke="#788680" stroke-width="2.5">
    <path d="M-34 21H-27L-31 ${454-y}H-37Z M29 21H36L40 ${454-y}H34Z"/>
    <rect x="-42" y="13" width="91" height="10" rx="3"/></g>` : '';
  return `<g transform="translate(${24+i*306},0)">
    <text x="151" y="509" text-anchor="middle">${pose.name}</text>
    <path d="M17 455H285" stroke="#c7c7bf" stroke-width="1.6"/>
    <g transform="translate(${pose.x} ${y})">${stool}${body.svg}</g></g>`;
}).join('');
await writeFile(new URL('基础人形姿势板.svg',output),`<svg xmlns="http://www.w3.org/2000/svg" width="1272" height="552" viewBox="0 0 1272 552">
  <rect width="1272" height="552" fill="#f6f5ee"/>
  <g font-family="PingFang SC, sans-serif" font-size="22" font-weight="500" fill="#35413f">${panels}</g></svg>`);
