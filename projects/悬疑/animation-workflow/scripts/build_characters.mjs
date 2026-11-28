import {readFile, readdir, writeFile} from 'node:fs/promises';
import {dirname, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const charactersRoot = resolve(projectRoot, process.argv[2] ?? 'tests/workflow-migration-pilot/characters');
const reviewPath = resolve(projectRoot, process.argv[3] ?? join(dirname(charactersRoot), 'review.html'));
const bodyTemplate = await readFile(join(projectRoot, 'assets', 'blank-body.svg'), 'utf8');
const featuresSource = await readFile(join(projectRoot, 'assets', 'face-components.svg'), 'utf8');

const allowedValues = {
  hair: ['side-part', 'low-bun', 'center-part', 'close-crop'],
  facial_hair: ['none', 'moustache', 'short-beard'],
  headwear: ['none', 'work-cap'],
  outfit: ['work-jacket', 'cardigan', 'long-coat'],
  accessory: ['none', 'glasses', 'identity-card'],
  default_expression: ['neutral', 'speaking', 'worried', 'surprised'],
};

const expressionLabels = {
  neutral: '平静',
  speaking: '说话',
  worried: '担心',
  surprised: '惊讶',
};

const escapeHtml = value => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

function validateDesign(design, directoryId) {
  const requiredText = [
    'id', 'display_name', 'identity', 'age_impression', 'personality',
    'occupation', 'era', 'distinguishing_feature',
  ];

  for (const key of requiredText) {
    if (typeof design[key] !== 'string' || design[key].trim() === '') {
      throw new Error(`${directoryId}: ${key} must be a non-empty string`);
    }
  }

  if (!/^[a-z0-9-]+$/.test(design.id) || design.id !== directoryId) {
    throw new Error(`${directoryId}: id must match its lowercase directory name`);
  }

  for (const [key, values] of Object.entries(allowedValues)) {
    if (!values.includes(design[key])) {
      throw new Error(`${directoryId}: ${key} must be one of ${values.join(', ')}`);
    }
  }

  if (design.face_style !== undefined && !['regular', 'uncanny'].includes(design.face_style)) {
    throw new Error(`${directoryId}: face_style must be regular or uncanny`);
  }

  for (const key of ['skin', 'hair', 'clothing', 'accent']) {
    if (!/^#[0-9a-f]{6}$/i.test(design.palette?.[key] ?? '')) {
      throw new Error(`${directoryId}: palette.${key} must be a six-digit hex color`);
    }
  }
}

function getFeature(id) {
  const pattern = new RegExp(`    <g id="${id}"[\\s\\S]*?    <\\/g>\\n`);
  const match = featuresSource.match(pattern);
  if (!match) throw new Error(`Missing shared facial component: ${id}`);
  return match[0].replace(/ id="[^"]+"/, '');
}

function hairMarkup(design) {
  const color = design.palette.hair;
  const shapes = {
    'side-part': `<path d="M278 157 Q272 87 332 78 Q397 67 437 111 Q447 127 443 160 L426 148 Q416 124 397 116 Q363 132 324 120 Q301 131 289 159Z"/>`,
    'low-bun': `<circle cx="439" cy="183" r="27"/><path d="M278 157 Q272 86 333 78 Q398 68 438 113 L433 153 Q411 126 391 118 Q355 135 321 121 Q299 132 288 160Z"/>`,
    'center-part': `<path d="M278 157 Q272 86 333 78 Q398 68 438 113 L432 157 Q411 130 382 120 L363 154 L359 112 L348 154 Q322 129 294 158Z"/>`,
    'close-crop': `<path d="M280 150 Q278 91 330 79 Q391 66 433 108 L441 151 Q412 130 390 126 Q350 135 326 122 Q300 130 280 150Z"/>`,
  };

  return `<g id="hair" fill="${color}" stroke="#343c3a" stroke-width="8" stroke-linejoin="round">${shapes[design.hair]}</g>`;
}

function outfitMarkup(design) {
  const clothing = design.palette.clothing;
  const accent = design.palette.accent;
  const garments = {
    'work-jacket': `<path d="M300 322 L270 340 Q251 351 255 379 L272 526 Q275 551 298 558 L422 558 Q445 551 448 526 L465 379 Q469 351 450 340 L420 322 L390 347 L360 365 L330 347Z" fill="${clothing}" stroke="#343c3a" stroke-width="9" stroke-linejoin="round"/><path d="M332 326 L360 366 L388 326 L380 433 L360 449 L340 433Z" fill="${accent}" stroke="#343c3a" stroke-width="6"/><path d="M360 367 L360 552" fill="none" stroke="#343c3a" stroke-width="5"/><circle cx="373" cy="402" r="5" fill="${accent}"/><circle cx="373" cy="438" r="5" fill="${accent}"/><circle cx="373" cy="474" r="5" fill="${accent}"/>${design.accessory === 'identity-card' ? `<rect x="393" y="433" width="37" height="50" rx="4" fill="#ddd8c9" stroke="#343c3a" stroke-width="5"/><path d="M401 448 L421 448 M401 460 L418 460" stroke="#596c68" stroke-width="4"/>` : ''}`,
    cardigan: `<path d="M300 322 L269 342 Q251 354 255 381 L273 526 Q276 551 299 558 L340 552 L360 367 L330 326Z" fill="${clothing}" stroke="#343c3a" stroke-width="9" stroke-linejoin="round"/><path d="M420 322 L451 342 Q469 354 465 381 L447 526 Q444 551 421 558 L380 552 L360 367 L390 326Z" fill="${clothing}" stroke="#343c3a" stroke-width="9" stroke-linejoin="round"/><path d="M332 326 L360 366 L388 326 L380 451 L360 467 L340 451Z" fill="${accent}" stroke="#343c3a" stroke-width="6"/><path d="M360 369 L360 549" fill="none" stroke="#343c3a" stroke-width="5"/><circle cx="371" cy="411" r="5" fill="${accent}"/><circle cx="371" cy="449" r="5" fill="${accent}"/>${design.accessory === 'identity-card' ? `<rect x="394" y="430" width="35" height="46" rx="4" fill="#ddd8c9" stroke="#343c3a" stroke-width="5"/>` : ''}`,
    'long-coat': `<path d="M301 323 L270 342 Q250 355 255 382 L270 614 Q273 633 295 636 L425 636 Q447 633 450 614 L465 382 Q470 355 450 342 L419 323 L390 347 L360 366 L330 347Z" fill="${clothing}" stroke="#343c3a" stroke-width="9" stroke-linejoin="round"/><path d="M331 326 L360 366 L389 326 L377 482 L360 500 L343 482Z" fill="${accent}" stroke="#343c3a" stroke-width="6"/><path d="M360 367 L360 628" fill="none" stroke="#343c3a" stroke-width="5"/>`,
  };

  return `<g id="wardrobe">${garments[design.outfit]}</g>`;
}

function headwearMarkup(design) {
  if (design.headwear === 'none') return '';
  const color = design.palette.accent;
  return `<g id="headwear" fill="${color}" stroke="#343c3a" stroke-width="8" stroke-linejoin="round"><path d="M276 142 Q283 76 358 74 Q430 78 444 142 L276 142Z"/><path d="M274 141 Q345 130 451 143 Q424 164 353 160 Q301 159 274 141Z"/></g>`;
}

function facialHairMarkup(design) {
  if (design.facial_hair === 'none') return '';
  const color = design.palette.hair;
  if (design.facial_hair === 'moustache') {
    return `<g id="facial-hair" fill="${color}" stroke="#343c3a" stroke-width="4" stroke-linejoin="round"><path d="M337 235 Q348 228 358 237 Q358 248 348 248 Q339 246 337 235Z"/><path d="M363 237 Q373 228 384 235 Q381 246 372 248 Q362 248 363 237Z"/></g>`;
  }
  return `<g id="facial-hair" fill="${color}" stroke="#343c3a" stroke-width="6" stroke-linejoin="round"><path d="M309 242 Q324 268 340 275 L342 288 Q359 302 378 288 L380 275 Q397 268 411 242 Q404 295 360 305 Q316 295 309 242Z"/></g>`;
}

function accessoryMarkup(design) {
  if (design.accessory !== 'glasses') return '';
  return '<g id="face-accessory" fill="none" stroke="#343c3a" stroke-width="6"><circle cx="326" cy="188" r="29"/><circle cx="397" cy="188" r="29"/><path d="M355 187 Q361 183 368 187 M296 184 L287 180 M426 184 L435 180"/></g>';
}

function expressionMarkup(design) {
  const regularComponents = {
    neutral: ['eyebrows-neutral', 'eyes-open', 'nose-small', 'mouth-closed'],
    speaking: ['eyebrows-neutral', 'eyes-open', 'nose-small', 'mouth-speaking'],
    worried: ['eyebrows-worried', 'eyes-open', 'nose-small', 'mouth-worried'],
    surprised: ['eyebrows-raised', 'eyes-open', 'nose-small', 'mouth-surprised'],
  };
  const uncannyComponents = {
    neutral: ['eyebrows-uncanny', 'eyes-uncanny', 'nose-uncanny', 'mouth-uncanny-closed'],
    speaking: ['eyebrows-uncanny', 'eyes-uncanny', 'nose-uncanny', 'mouth-uncanny-speaking'],
    worried: ['eyebrows-uncanny', 'eyes-uncanny', 'nose-uncanny', 'mouth-uncanny-worried'],
    surprised: ['eyebrows-uncanny', 'eyes-uncanny', 'nose-uncanny', 'mouth-uncanny-surprised'],
  };
  const components = design.face_style === 'uncanny' ? uncannyComponents : regularComponents;
  const expressions = Object.entries(components).map(([name, featureIds]) => {
    const hidden = name === design.default_expression ? '' : ' display="none"';
    return `<g id="expression-${name}"${hidden}>${featureIds.map(getFeature).join('')}</g>`;
  });

  return `<g id="expressions">${expressions.join('')}</g>${accessoryMarkup(design)}`;
}

function buildCharacterSvg(design, sourceBody) {
  let svg = sourceBody.replace('fill="#d6d1c4"', `fill="${design.palette.skin}"`);
  svg = svg.replace('    <g id="arms">', `    ${outfitMarkup(design)}\n    <g id="arms">`);
  const headClose = '    </g>\n  </g>\n</svg>';
  if (!svg.includes(headClose)) throw new Error('Could not find the head layer insertion point');
  const headLayers = `${hairMarkup(design)}${facialHairMarkup(design)}${headwearMarkup(design)}${expressionMarkup(design)}\n`;
  svg = svg.replace(headClose, `${headLayers}${headClose}`);
  return svg;
}

function buildFaceSvg(design) {
  const faceShape = `<path id="face-base" d="M360 80 Q433 80 445 155 L438 242 Q430 296 360 307 Q290 296 282 242 L275 155 Q287 80 360 80Z" fill="${design.palette.skin}" stroke="#343c3a" stroke-width="10" stroke-linejoin="round"/>`;
  const layers = `${hairMarkup(design)}${facialHairMarkup(design)}${headwearMarkup(design)}${expressionMarkup(design)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="250 65 220 250">${faceShape}${layers}</svg>\n`;
}

function buildReviewHtml(designs) {
  const characterUrl = relative(dirname(reviewPath), charactersRoot).split(sep)
    .filter(Boolean).map(encodeURIComponent).join('/');
  const cards = designs.map(design => `
        <article class="character-card">
          <header>
            <h2>${escapeHtml(design.display_name)}</h2>
            <p>${escapeHtml(design.identity)}</p>
          </header>
          <div class="artwork">
            <img class="full-body" src="./${[characterUrl, design.id, 'character.svg'].filter(Boolean).join('/')}" alt="${escapeHtml(design.display_name)}正面全身像" />
            <img class="face-detail" src="./${[characterUrl, design.id, 'face.svg'].filter(Boolean).join('/')}" alt="${escapeHtml(design.display_name)}面部细节" />
          </div>
          <dl>
            <dt>年龄印象</dt><dd>${escapeHtml(design.age_impression)}</dd>
            <dt>性格</dt><dd>${escapeHtml(design.personality)}</dd>
            <dt>职业与时代</dt><dd>${escapeHtml(`${design.occupation} · ${design.era}`)}</dd>
            <dt>辨识点</dt><dd>${escapeHtml(design.distinguishing_feature)}</dd>
          </dl>
        </article>`).join('\n');

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>人物定妆审核</title>
    <style>
      :root { font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #252c29; background: #f1f0eb; }
      body { width: min(1320px, calc(100% - 32px)); margin: 28px auto; }
      h1 { margin: 0 0 8px; font-size: 25px; }
      .intro { margin: 0 0 22px; color: #5c625e; }
      .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 360px), 1fr)); gap: 16px; }
      .character-card { overflow: hidden; border: 1px solid #d6d4cc; border-radius: 12px; background: #fff; }
      .character-card header { padding: 16px 16px 0; }
      h2 { margin: 0 0 4px; font-size: 18px; }
      header p { margin: 0; min-height: 40px; color: #5c625e; font-size: 14px; }
      .artwork { display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: 4px; min-height: 370px; padding: 10px; border-block: 1px solid #ecebe5; }
      .full-body { width: 100%; height: 350px; object-fit: contain; }
      .face-detail { width: 100%; height: 220px; object-fit: contain; }
      dl { display: grid; grid-template-columns: 90px 1fr; gap: 7px 10px; padding: 14px 16px 18px; margin: 0; font-size: 13px; line-height: 1.45; }
      dt { color: #68716c; }
      dd { margin: 0; }
      @media (max-width: 900px) { .grid { grid-template-columns: 1fr; } .artwork { min-height: 300px; } .full-body { height: 300px; } }
    </style>
  </head>
  <body>
    <h1>人物定妆审核</h1>
    <p class="intro">共用已确认的空白人形；脸型、表情、服装、发型和配件由结构化设定确定性生成。</p>
    <main class="grid">${cards}
    </main>
  </body>
</html>
`;
}

const directoryNames = (await readdir(charactersRoot, {withFileTypes: true}))
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name)
  .sort();

const designs = [];
for (const directoryId of directoryNames) {
  const characterDirectory = join(charactersRoot, directoryId);
  const design = JSON.parse(await readFile(join(characterDirectory, 'character_design.json'), 'utf8'));
  validateDesign(design, directoryId);
  const characterSvg = buildCharacterSvg(design, bodyTemplate);
  const faceSvg = buildFaceSvg(design);
  await writeFile(join(characterDirectory, 'character.svg'), characterSvg);
  await writeFile(join(characterDirectory, 'face.svg'), faceSvg);
  designs.push(design);
}

if (designs.length === 0) throw new Error(`No character_design.json files found in ${charactersRoot}`);
await writeFile(reviewPath, buildReviewHtml(designs));
console.log(`Built ${designs.length} characters from JSON input. Review page: ${reviewPath}`);
