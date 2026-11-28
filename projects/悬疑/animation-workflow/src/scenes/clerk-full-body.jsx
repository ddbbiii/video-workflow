import source from '../../assets/visitor-head-views.svg?raw';
import design from '../../tests/workflow-migration-pilot/characters/harbor-clerk/character_design.json';
import {walkScene} from './body-walk-review';
import {poseBody} from '../rig/body.mjs';

const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
const profile = doc.getElementById('profile').cloneNode(true);
profile.children[0].remove(); // The shared body provides the neck.
profile.lastElementChild.remove(); // Clerk has no glasses.
for (const node of profile.querySelectorAll('[fill="#e2cbb7"]')) node.setAttribute('fill',design.palette.skin);
for (const node of profile.querySelectorAll('[fill="#39353d"]')) node.setAttribute('fill',design.palette.hair);
const portrait = new XMLSerializer().serializeToString(profile);
const headArt = `<g transform="translate(0 -152) scale(.49)" stroke="#323838" stroke-width="4.4" stroke-linejoin="round">
  <circle cx="-57" cy="20" r="20" fill="${design.palette.hair}"/>${portrait}
  <path fill="none" stroke-linecap="round" d="M29 35 Q40 32 49 31"/>
  <path fill="${design.palette.accent}" d="M-68 -50 Q-69 -102 -18 -103 Q34 -105 52 -64 L52 -48Z"/>
  <path fill="#8c7e56" d="M-67 -51 Q2 -58 57 -48 L79 -37 Q45 -24 5 -35 L-65 -37Z"/>
</g>`;
const appearance = () => ({
  headArt,
  skinColor: design.palette.skin,
  clothing: {style: design.outfit, color: design.palette.clothing, shadow: '#43544d', badge: true},
  neckArt: `<path fill="${design.palette.skin}" d="M-11 -135 Q-10 -117 -18 -108 L-23 -101 Q0 -90 23 -101 L16 -108 Q9 -115 10 -135"/>`,
});
const originX = 620;
const tableTop = 570;
const table = `<g transform="translate(0 -80)" stroke="#38443f" stroke-width="5" stroke-linejoin="round">
  <path fill="#6e7a70" d="M1035 664H1061V1029H1040Z M1550 664H1576L1580 1029H1558Z"/>
  <rect x="1020" y="650" width="575" height="22" rx="3" fill="#bba888"/>
  <path d="M1061 711H1550" fill="none"/>
  <path fill="#e2d5b6" d="M1180 649L1211 633H1367L1360 649Z"/>
  <path d="M1283 635L1277 648" stroke-width="2"/>
</g>`;

function handTarget(time, {pose, rootX, height}) {
  if (time < 2.85) return null;
  const rest = poseBody(pose).hands[1];
  const progress = Math.max(0, Math.min(1, (time-2.85)/.85));
  const smooth = progress*progress*(3-2*progress);
  const target = [(1070-originX)/2.18-rootX, (tableTop-949)/2.18+height+13-10.6];
  return [rest[0]+(target[0]-rest[0])*smooth, rest[1]+(target[1]-rest[1])*smooth-12*Math.sin(Math.PI*smooth)];
}

export default walkScene(5, appearance, {originX, background:table, handTarget});
