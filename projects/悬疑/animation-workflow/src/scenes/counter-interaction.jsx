import {makeScene2D, Node} from '@motion-canvas/2d';
import {createSignal, tween, waitFor} from '@motion-canvas/core';
import {poseBody} from '../rig/body.mjs';
import {walkingPose} from './body-walk-review';
import {visitorAppearance} from './visitor-full-body';
import design from '../../tests/workflow-migration-pilot/characters/harbor-clerk/character_design.json';

const scale = 1.85, floor = 930, fps = 24, duration = 8;
function ease(time, start, end) {
  const p = Math.max(0, Math.min(1, (time-start)/(end-start)));
  return p*p*(3-2*p);
}
function clerkAppearance(turn) {
  const appearance = visitorAppearance(0, {rotation:2*(1-turn), smile:0, glasses:false});
  const front = 1-turn;
  const cap = `<g transform="translate(0 -152) scale(.49)" stroke="#323838" stroke-width="4.4" stroke-linejoin="round">
    <path fill="${design.palette.accent}" d="M-68 -50 Q-69 -102 -18 -103 Q34 -105 52 -64 L52 -48Z"/>
    <path fill="#8c7e56" d="M-67 -51 Q2 -58 57 -48 L${79-20*front} -37 Q45 -24 5 -35 L-65 -37Z"/>
  </g>`;
  const bun = `<g transform="translate(0 -152) scale(.49)"><circle cx="${-57+15*front}" cy="20" r="20" fill="${design.palette.hair}" stroke="#323838" stroke-width="4.4"/></g>`;
  return {...appearance, skinColor:design.palette.skin,
    headArt: bun+appearance.headArt.replaceAll('#e2cbb7',design.palette.skin).replaceAll('#39353d',design.palette.hair)+cap,
    neckArt:appearance.neckArt.replaceAll('#e2cbb7',design.palette.skin),
    clothing:{style:design.outfit,color:design.palette.clothing,shadow:'#43544d',badge:true}};
}

function frameSvg(time) {
  const {pose, rootX, height, feet} = walkingPose(time/1.12);
  const visitorX = 390+rootX*scale;
  const visitorY = floor-scale*(height+13);
  const reach = ease(time,3.22,4.12);
  const touch = [780,570];
  if (time>=3.22) {
    const rest = poseBody(pose).hands[1];
    const target = [(touch[0]-visitorX)/scale,(touch[1]-visitorY)/scale];
    pose.handTargets=[null,[rest[0]+(target[0]-rest[0])*reach,rest[1]+(target[1]-rest[1])*reach-10*Math.sin(Math.PI*reach)]];
  }
  const visitor = poseBody(pose,visitorAppearance(0,{rotation:0,smile:ease(time,5.35,5.7)}));
  if(time>=4.12 && Math.hypot(visitorX+scale*visitor.hands[1][0]-touch[0],visitorY+scale*visitor.hands[1][1]-touch[1])>.01) throw new Error('Ledger contact drift');
  visitor.ankles.forEach((ankle,i)=>{
    if(Math.hypot(ankle[0]+rootX-feet[i].x,ankle[1]-height+feet[i].lift)>.001) throw new Error('Visitor foot drift');
  });
  const look = ease(time,4.38,5.04);
  const clerk = poseBody({turn:.35,legs:[[-6,-2],[6,1]],arms:[[-10,-5],[12,18]]},clerkAppearance(look));
  const clerkY = floor-scale*(13+Math.max(...clerk.ankles.map(p=>p[1])));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080">
    <rect width="1920" height="1080" fill="#e5e5db"/>
    <rect y="790" width="1920" height="290" fill="#c5c6b7"/>
    <path d="M0 790H1920" stroke="#8e988c" stroke-width="5"/>
    <rect x="870" y="130" width="610" height="390" rx="2" fill="#7c8d83" stroke="#495e54" stroke-width="12"/>
    <path d="M1175 134V516 M875 330H1475" stroke="#a9b4a6" stroke-width="7"/>
    <rect x="100" y="225" width="240" height="565" fill="#c0c6b9" stroke="#7c8b7e" stroke-width="9"/>
    <path d="M304 500V555" stroke="#56695e" stroke-width="10" stroke-linecap="round"/>
    <g transform="translate(1085 ${clerkY}) scale(${-scale} ${scale})">${clerk.svg}</g>
    <g stroke="#3d4d43" stroke-width="5" stroke-linejoin="round">
      <path fill="#687b6c" d="M741 616H1500V931H750Z"/>
      <path fill="#819080" d="M765 645H1473V903H765Z"/>
      <path d="M1119 645V903" fill="none" stroke="#657968"/>
      <path fill="#b7a484" d="M738 590L782 565H1531L1505 590Z"/>
      <rect x="738" y="590" width="768" height="24" fill="#a68e6d"/>
      <path fill="#4c5144" d="M752 589L783 566H929L916 590Z"/>
      <path fill="#eee1bf" stroke-width="2" d="M756 583L784 562Q819 561 844 568Q887 557 928 563L913 583Q869 583 838 587Q796 581 756 583Z"/>
      <path d="M844 568L838 585 M791 569L829 572 M783 574L826 577 M858 571L910 568 M855 577L904 574" fill="none" stroke="#b5a383" stroke-width="2"/>
    </g>
    <g transform="translate(${visitorX} ${visitorY}) scale(${scale})">${visitor.svg}</g>
  </svg>`;
}

async function frameImage(frame) {
  const image = new Image();
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(frameSvg(frame/fps));
  await image.decode();
  return image;
}
class CounterPreview extends Node {
  constructor(frames,index) {super({});this.frames=frames;this.index=index;}
  draw(context) {context.drawImage(this.frames[this.index()],-960,-540);}
}
export default makeScene2D(function* (view) {
  const frames = yield Promise.all(Array.from({length:fps*duration},(_,i)=>frameImage(i)));
  const index=createSignal(0);
  view.add(new CounterPreview(frames,index));
  yield* tween(duration,p=>index(Math.min(frames.length-1,Math.round(p*frames.length))));
  yield* waitFor(1/fps);
});
