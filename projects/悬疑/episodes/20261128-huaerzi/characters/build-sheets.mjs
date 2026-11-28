import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {poseBody} from '../../../animation-workflow/src/rig/body.mjs';
import {faceArt} from '../../../animation-workflow/src/rig/face-art.mjs';

const outputDirectory = dirname(fileURLToPath(import.meta.url));
const ink = '#252d31';
const paper = '#d9dfe0';
const muted = '#657277';
const accent = '#a9473f';

function body(appearance, pose, x, y, scale) {
  const rendered = poseBody(pose, appearance);
  return `<g transform="translate(${x} ${y}) scale(${scale})">${rendered.svg}</g>`;
}

function portrait(appearance, x, y, scale, expression) {
  const art = faceArt({...appearance.face, expression});
  return `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
}

function page(title, subtitle, content, height) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="${height}" viewBox="0 0 1800 ${height}">
  <rect width="1800" height="${height}" fill="${paper}"/>
  <path d="M72 135H1728" stroke="${ink}" stroke-width="3" opacity=".7"/>
  <path d="M72 135H222" stroke="${accent}" stroke-width="8"/>
  <text x="76" y="82" fill="${ink}" font-family="Arial, sans-serif" font-size="42" font-weight="700">${title}</text>
  <text x="78" y="116" fill="${muted}" font-family="Arial, sans-serif" font-size="19">${subtitle}</text>
  ${content}
</svg>`;
}

const walker = {
  face: {hair: '#343a3e'},
  appearance: {
    skinColor: '#d9c9af',
    headArt: faceArt({hair: '#343a3e'}),
    clothing: {style: 'work-jacket', color: '#647264', shadow: '#4e5d52', legs: '#414747'},
  },
};
const dancer = {
  face: {hair: '#4b4038', smile: true, upward: true},
  appearance: {
    build: 'slim',
    skinColor: '#cfc8b7',
    headArt: faceArt({smile: true, upward: true, hair: '#4b4038'}),
    clothing: {style: 'work-jacket', color: '#494139', shadow: '#373332', legs: '#42403b'},
  },
};

const walkerPose = {turn: 0.02, arms: [[-8, 4], [8, -4]], legs: [[2, 2], [-2, -2]], feet: [0, 0]};
const dancerStill = {turn: 0.06, arms: [[-10, 0], [10, 0]], legs: [[3, 0], [-3, 0]], feet: [0, 0]};
const dancerWaltz = {turn: 0.06, arms: [[-56, -110], [56, 110]], legs: [[-18, 10], [18, -8]], feet: [12, -12]};

const walkerExpressions = [
  {label: '放松', expression: 'neutral'},
  {label: '开始警觉', expression: 'uneasy'},
  {label: '惊恐', expression: 'panic'},
  {label: '僵在原地', expression: 'frozen'},
];

const walkerContent = [
  `<text x="250" y="205" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="23" font-weight="700">全身造型</text>`,
  `<path d="M520 190V930" stroke="${muted}" stroke-width="2" opacity=".45"/>`,
  body(walker.appearance, walkerPose, 260, 690, 1.45),
  `<text x="260" y="982" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="21">短深发 · 暗绿外套 · 深色长裤</text>`,
  `<text x="1110" y="205" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="23" font-weight="700">表情设定</text>`,
  ...walkerExpressions.flatMap((item, index) => {
    const x = 680 + index * 275;
    return [
      `<path d="M${x-112} 248H${x+112}V530H${x-112}Z" fill="#e9edeb" stroke="#aab4b6" stroke-width="2"/>`,
      portrait(walker, x, 600, 1.55, item.expression),
      `<text x="${x}" y="574" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="22">${item.label}</text>`,
    ];
  }),
  `<text x="680" y="835" fill="${muted}" font-family="Arial, sans-serif" font-size="19">同一张脸随剧情从轻松转为恐惧；不使用夸张怪物化五官。</text>`,
].join('\n');

const walkerSheet = page('夜走青年', '人物设定 · 外形与剧情表情', walkerContent, 1040);

const dancerContent = [
  `<text x="278" y="205" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="23" font-weight="700">全身造型</text>`,
  `<path d="M540 190V920" stroke="${muted}" stroke-width="2" opacity=".45"/>`,
  body(dancer.appearance, dancerStill, 270, 700, 1.7),
  `<text x="270" y="1012" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="20">高瘦身形 · 褪色灰褐旧西装</text>`,
  `<text x="1080" y="205" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="23" font-weight="700">固定表情锚点</text>`,
  `<path d="M710 245H1450V610H710Z" fill="#e9edeb" stroke="#aab4b6" stroke-width="2"/>`,
  portrait(dancer, 1080, 870, 2.7, 'fixed-cold-smile'),
  `<text x="1080" y="645" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="21">窄眼上视 · 横向偏斜冷笑 · 始终不变</text>`,
  `<text x="900" y="1060" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="23" font-weight="700">动作状态参考（表情保持一致）</text>`,
  body(dancer.appearance, dancerWaltz, 400, 1260, 0.82),
  body(dancer.appearance, {turn: 0.06, arms: [[-13, -5], [13, 8]], legs: [[5, 0], [-5, 0]], feet: [0, 0]}, 900, 1260, 0.82),
  body(dancer.appearance, {turn: 0.08, lean: 18, arms: [[-78, -30], [68, 30]], legs: [[-42, 10], [42, -8]], feet: [-20, 20]}, 1400, 1260, 0.82),
  ...[
    ['华尔兹收步', 400],
    ['停舞对峙', 900],
    ['低身逼近', 1400],
  ].map(([label, x]) => `<text x="${x}" y="1450" text-anchor="middle" fill="${ink}" font-family="Arial, sans-serif" font-size="18">${label}</text>`),
].join('\n');

const dancerSheet = page('陌生舞者', '人物设定 · 固定笑容与动作状态', dancerContent, 1500);

await mkdir(outputDirectory, {recursive: true});
await writeFile(resolve(outputDirectory, 'night-walker-sheet.svg'), walkerSheet);
await writeFile(resolve(outputDirectory, 'dancer-sheet.svg'), dancerSheet);
