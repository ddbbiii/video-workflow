import {makeScene2D, Node} from '@motion-canvas/2d';
import {createSignal, tween, waitFor} from '@motion-canvas/core';
import {poseBody} from '../rig/body.mjs';
import {faceArt} from '../rig/face-art.mjs';
import {walkingPose} from './body-walk-review';

const fps = 24;
const duration = 6;
const ink = '#26282a';

function clamp(value) { return Math.max(0, Math.min(1, value)); }
function smooth(time, start, end) {
  const p = clamp((time - start) / (end - start));
  return p * p * (3 - 2 * p);
}
function mix(a, b, p) { return a + (b - a) * p; }

function actor(time, kind, x, scale, floor, phase = 0) {
  const dancer = kind === 'dancer';
  const turn = dancer ? 0.06 : 0.36;
  const stride = time * (dancer ? 1.0 : 1.05) + phase;
  const dancing = Math.sin(stride * Math.PI * 2);
  const finalStep = dancer ? smooth(time, 3.0, 3.8) : 0;
  const held = dancer && time > 6.4;
  const walk = dancer ? 0 : walkingPose(Math.max(0, Math.min(2.7, time - 1.4)));
  const pose = dancer
    ? {
        turn,
        lean: held ? 0 : mix(4 * Math.sin(stride * Math.PI), 16, finalStep),
        arms: held ? [[-13, -5], [13, 8]] : [
          [mix(-56 + 8*dancing, -78, finalStep), mix(-118 + 9*dancing, -30, finalStep)],
          [mix(54 - 8*dancing, 68, finalStep), mix(118 - 9*dancing, 30, finalStep)],
        ],
        legs: held ? [[5, 0], [-5, 0]] : [
          [-15 - 12*dancing - 30*finalStep, 10],
          [15 + 12*dancing + 35*finalStep, -8],
        ],
        feet: held ? [0, 0] : [14*dancing - 28*finalStep, -14*dancing + 22*finalStep],
      }
    : walk.pose;
  const height = dancer ? 5 : walk.height + 13;
  const appearance = dancer
    ? {build:'slim', skinColor:'#cfc8b7', headArt:faceArt({smile:true,upward:true,hair:'#4b4038'}), clothing:{style:'work-jacket',color:'#494139',shadow:'#373332',legs:'#42403b'}}
    : {skinColor:'#d9c9af', headArt:faceArt({hair:'#343a3e'}), clothing:{style:'work-jacket',color:'#647264',shadow:'#4e5d52',legs:'#414747'}};
  const body = poseBody(pose, appearance);
  const characterX = dancer ? x : x + walk.rootX * 1.5;
  const characterY = floor - scale * height;
  return `<g transform="translate(${characterX} ${characterY}) scale(${scale})">${body.svg}</g>`;
}

function frameSvg(time) {
  const lunge = smooth(time, 3.0, 3.8);
  const dancerX = 960;
  const dancerScale = mix(mix(.50, .62, smooth(time, 1.2, 3.0)), .82, lunge);
  const dancerFloor = mix(440, 555, lunge);
  const lightOpacity = .28 + .10 * Math.sin(time * 2.1);
  const danceTime = time;
  const cardOpacity = 1 - smooth(time, 1.05, 1.3);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
    <rect width="1920" height="1080" fill="#25272b"/>
    <path fill="#34373a" d="M0 0H620L920 540H0ZM1920 0H1330L1000 540H1920Z"/>
    <path fill="#1c1e21" d="M0 1080V580L960 410L1920 580V1080Z"/>
    <path fill="#333336" d="M0 1080V737L960 525L1920 737V1080Z"/>
    <path d="M0 580L960 410L1920 580M0 737L960 525L1920 737" fill="none" stroke="#555452" stroke-width="7"/>
    <path d="M948 560L930 760M920 846L903 1015M976 560L996 760M1014 846L1031 1015" stroke="#b7a884" stroke-width="9" stroke-dasharray="45 55" opacity=".72"/>
    <g fill="#3b4140" stroke="#1f2225" stroke-width="12">
      <path d="M66 215H420V590H66Z"/><path d="M1467 174H1830V600H1467Z"/>
    </g>
    <g fill="#86724f" opacity=".88"><rect x="99" y="285" width="66" height="79"/><rect x="212" y="285" width="66" height="79"/><rect x="325" y="285" width="66" height="79"/><rect x="1506" y="243" width="73" height="84"/><rect x="1632" y="243" width="73" height="84"/><rect x="1758" y="243" width="46" height="84"/></g>
    <path d="M535 185V573M535 190Q600 174 648 196" fill="none" stroke="#202326" stroke-width="21" stroke-linecap="round"/>
    <path d="M1310 145V565M1310 150Q1370 134 1418 156" fill="none" stroke="#202326" stroke-width="21" stroke-linecap="round"/>
    <path d="M535 198Q606 179 648 199" fill="none" stroke="#e3bd76" stroke-width="18" opacity="${lightOpacity}"/>
    <path d="M1310 158Q1372 139 1418 159" fill="none" stroke="#e3bd76" stroke-width="18" opacity="${lightOpacity}"/>
    <path fill="#c19b62" opacity=".15" d="M568 204L655 205L1080 582L330 582Z"/>
    <path fill="#c19b62" opacity=".12" d="M1348 164L1420 165L1700 584L1080 584Z"/>
    <g stroke="#4c504d" stroke-width="7" fill="none"><path d="M82 594V500H515V594M101 500V594M144 500V594M188 500V594M232 500V594M276 500V594M320 500V594M364 500V594M408 500V594M452 500V594M496 500V594"/></g>
    <g transform="translate(1115 650) scale(.72)"><path d="M-145 -42L-102 -82H84L135 -38L154 20V47H-156V12Z" fill="#494a48" stroke="#242629" stroke-width="12"/><path d="M-79 -70H-2V-17H-126Z" fill="#b48d52" stroke="#242629" stroke-width="7"/><path d="M10 -70H78L118 -18H10Z" fill="#9f8d6d" stroke="#242629" stroke-width="7"/><circle cx="-88" cy="45" r="24" fill="#222427"/><circle cx="94" cy="45" r="24" fill="#222427"/><rect x="-142" y="-6" width="20" height="16" fill="#d4a048"/></g>
    <path d="M0 901H1920" stroke="#191b1e" stroke-width="20"/>
    ${actor(Math.min(time,3.2),'protagonist',300-200*smooth(time,1.4,3.2),1.35,895,0)}
    ${actor(danceTime,'dancer',dancerX,dancerScale,dancerFloor,0)}
    <rect width="1920" height="1080" fill="#080909" opacity="${.58*cardOpacity}"/>
    <g opacity="${cardOpacity}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700">
      <text x="960" y="375" fill="#f4eee2" font-size="94">RULE 01</text>
      <path d="M790 421H1130" stroke="#c12e29" stroke-width="5"/>
      <text x="960" y="490" fill="#f4eee2" font-size="37">别只看他跳舞，看最后一步落在哪里</text>
    </g>
    <rect width="1920" height="1080" fill="#080909" opacity=".12"/>
  </svg>`;
}

async function frameImage(frame) {
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(frameSvg(frame / fps));
  await image.decode();
  return image;
}

class FramePreview extends Node {
  constructor(frames, index) { super({}); this.frames=frames; this.index=index; }
  draw(context) { context.drawImage(this.frames[this.index()], -960, -540); }
}

export default makeScene2D(function* (view) {
  const frames = yield Promise.all(Array.from({length:fps*duration},(_,i)=>frameImage(i)));
  const index = createSignal(0);
  view.add(new FramePreview(frames,index));
  yield* tween(duration,p=>index(Math.min(frames.length-1,Math.round(p*frames.length))));
  yield* waitFor(1/fps);
});
