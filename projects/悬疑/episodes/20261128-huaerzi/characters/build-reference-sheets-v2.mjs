import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {poseBody} from '../../../animation-workflow/src/rig/body.mjs';
import {referenceFaceArt} from '../../../animation-workflow/src/rig/face-art-reference-v2.mjs';

const outputDirectory = dirname(fileURLToPath(import.meta.url));
const background = '#17191b';
const panel = '#25282b';
const ink = '#ece6db';
const muted = '#a3a8a7';
const red = '#b43b35';

function body(appearance, pose, x, y, scale) {
  const rendered = poseBody(pose, appearance).svg.replaceAll('stroke="#333c40"', 'stroke="#171819"');
  return `<g transform="translate(${x} ${y}) scale(${scale})">${rendered}</g>`;
}

function portrait(role, expression, hair, x, y, scale) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">${referenceFaceArt({role, expression, hair})}</g>`;
}

function header(title, subtitle, height) {
  return `<rect width="1800" height="${height}" fill="${background}"/>
    <path d="M74 134H1726" stroke="#4b4e4e" stroke-width="3"/>
    <path d="M74 134H226" stroke="${red}" stroke-width="8"/>
    <text x="78" y="80" fill="${ink}" font-family="Arial, sans-serif" font-size="42" font-weight="700">${title}</text>
    <text x="80" y="116" fill="${muted}" font-family="Arial, sans-serif" font-size="19">${subtitle}</text>`;
}

function svgPage(height, title, subtitle, content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="${height}" viewBox="0 0 1800 ${height}">
    ${header(title, subtitle, height)}
    ${content}
  </svg>`;
}

const walkerFace = {role: 'walker', hair: '#2c3033'};
const walkerAppearance = {
  skinColor: '#d3c5ad',
  headArt: referenceFaceArt(walkerFace),
  clothing: {style: 'work-jacket', color: '#526253', shadow: '#414e45', legs: '#383e40'},
};
const dancerFace = {role: 'dancer', hair: '#443a32'};
const dancerAppearance = {
  build: 'slim',
  skinColor: '#c6bdac',
  headArt: referenceFaceArt(dancerFace),
  clothing: {style: 'work-jacket', color: '#48413a', shadow: '#353332', legs: '#38383a'},
};

const walkerPose = {turn: 0.02, arms: [[-8, 4], [8, -4]], legs: [[2, 2], [-2, -2]], feet: [0, 0]};
const dancerStand = {turn: 0.06, arms: [[-10, 0], [10, 0]], legs: [[3, 0], [-3, 0]], feet: [0, 0]};
const dancerWaltz = {turn: 0.06, arms: [[-56, -110], [56, 110]], legs: [[-18, 10], [18, -8]], feet: [12, -12]};

const walkerContent = [
  `<text x="255" y="205" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="23" font-weight="700">全身造型</text>`,
  `<path d="M520 190V930" stroke="#45494a" stroke-width="2"/>`,
  body(walkerAppearance, walkerPose, 260, 690, 1.45),
  `<text x="260" y="982" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="20">短深发 · 暗绿外套 · 深色长裤</text>`,
  `<text x="1110" y="205" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="23" font-weight="700">表情变化</text>`,
  ...[
    ['放松', 'ordinary'],
    ['警觉', 'alert'],
    ['惊恐失声', 'fear'],
    ['僵住', 'frozen'],
  ].flatMap(([label, expression], index) => {
    const x = 680 + index * 275;
    return [
      `<path d="M${x-112} 248H${x+112}V545H${x-112}Z" fill="${panel}" stroke="#4b4f50" stroke-width="2"/>`,
      portrait('walker', expression, '#2c3033', x, 610, 1.55),
      `<text x="${x}" y="586" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="22">${label}</text>`,
    ];
  }),
].join('\n');

const dancerContent = [
  `<text x="270" y="205" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="23" font-weight="700">全身造型</text>`,
  `<path d="M540 190V920" stroke="#45494a" stroke-width="2"/>`,
  body(dancerAppearance, dancerStand, 270, 700, 1.7),
  `<text x="270" y="1012" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="20">高瘦身形 · 褪色旧西装 · 低饱和领带</text>`,
  `<text x="1080" y="205" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="23" font-weight="700">固定冷笑表情</text>`,
  `<path d="M710 245H1450V610H710Z" fill="${panel}" stroke="#4b4f50" stroke-width="2"/>`,
  portrait('dancer', 'fixed-cold-smile', '#443a32', 1080, 870, 2.7),
  `<text x="1080" y="645" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="21">窄眼上视 · 笑容横向拉长 · 露齿但不张嘴</text>`,
  `<text x="900" y="1060" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="23" font-weight="700">动作变化时，脸保持同一张笑容</text>`,
  body(dancerAppearance, dancerWaltz, 400, 1260, 0.82),
  body(dancerAppearance, dancerStand, 900, 1260, 0.82),
  body(dancerAppearance, {turn: 0.08, lean: 18, arms: [[-78, -30], [68, 30]], legs: [[-42, 10], [42, -8]], feet: [-20, 20]}, 1400, 1260, 0.82),
  ...[
    ['华尔兹收步', 400],
    ['停舞对峙', 900],
    ['低身逼近', 1400],
  ].map(([label, x]) => `<text x="${x}" y="1450" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="18">${label}</text>`),
].join('\n');

await mkdir(outputDirectory, {recursive: true});
await writeFile(resolve(outputDirectory, 'night-walker-reference-v2.svg'), svgPage(1040, '夜走青年', '角色重设计候选 · 外形与表情', walkerContent));
await writeFile(resolve(outputDirectory, 'dancer-reference-v2.svg'), svgPage(1500, '陌生舞者', '角色重设计候选 · 固定冷笑与动作状态', dancerContent));
