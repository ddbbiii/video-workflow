import {Circle, Line, makeScene2D, Rect, SVG} from '@motion-canvas/2d';
import {all, chain, waitFor} from '@motion-canvas/core';

const characterFiles = {
  ...import.meta.glob('../../tests/**/characters/*/character.svg', {eager: true, query: '?raw', import: 'default'}),
  ...import.meta.glob('../../../episodes/**/characters/*/character.svg', {eager: true, query: '?raw', import: 'default'}),
} as Record<string, string>;

interface Character {
  figure: SVG;
  source: string;
}

function expressionSource(source: string, expression: string) {
  return source.replace(/<g id="expression-([a-z]+)"(?: display="none")?>/g, (_match, name: string) =>
    `<g id="expression-${name}" opacity="${name === expression ? 1 : 0}">`,
  );
}

function poseSource(source: string, expression: string, rightArmAngle = 0, legAngle = 0) {
  let posed = expressionSource(source, expression);
  if (rightArmAngle !== 0) {
    posed = posed.replace('<g id="arm-right">', `<g id="arm-right" transform="rotate(${rightArmAngle} 453 344)">`);
  }
  if (legAngle !== 0) {
    posed = posed.replace('<g id="leg-left">', `<g id="leg-left" transform="rotate(${legAngle} 307 548)">`);
    posed = posed.replace('<g id="leg-right">', `<g id="leg-right" transform="rotate(${-legAngle} 413 548)">`);
  }
  return posed;
}

function createCharacter(source: string, x: number): Character {
  return {
    source,
    figure: new SVG({svg: poseSource(source, 'neutral'), x, y: 163, width: 390, height: 530}),
  };
}

export default makeScene2D(function* (view) {
  const characterDirectory = new URLSearchParams(window.location.search).get('characters') ?? 'tests/workflow-migration-pilot/characters';
  const characterPrefix = characterDirectory.startsWith('../episodes/')
    ? `../../../${characterDirectory.slice(3)}/`
    : `../../${characterDirectory}/`;
  const sources = Object.entries(characterFiles)
    .filter(([path]) => path.startsWith(characterPrefix))
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([, source]) => source);
  if (sources.length < 3) {
    throw new Error(`Character set "${characterDirectory}" must contain at least three generated SVG characters`);
  }

  view.add(new Rect({width: 1920, height: 1080, fill: '#222a29'}));
  view.add(new Rect({x: 0, y: -120, width: 1920, height: 720, fill: '#35413d'}));
  view.add(new Rect({x: 0, y: 300, width: 1920, height: 360, fill: '#303330'}));
  view.add(new Line({points: [[-960, 120], [960, 120]], stroke: '#77786a', lineWidth: 4}));
  view.add(new Line({points: [[-960, 400], [960, 400]], stroke: '#514f46', lineWidth: 6}));

  const plinth = new Rect({x: 145, y: 235, width: 130, height: 180, fill: '#58625c', stroke: '#202725', lineWidth: 10});
  const plinthTop = new Rect({x: 145, y: 138, width: 205, height: 22, fill: '#9a8d6d', stroke: '#292e2b', lineWidth: 6});
  const testObject = new Circle({x: 145, y: 88, width: 74, height: 74, fill: '#b3a36e', stroke: '#343c3a', lineWidth: 8});
  view.add([plinth, plinthTop, testObject]);

  const leftCharacter = createCharacter(sources[0], -650);
  const activeCharacter = createCharacter(sources[2], -300);
  const rightCharacter = createCharacter(sources[1], 650);
  view.add([leftCharacter.figure, activeCharacter.figure, rightCharacter.figure]);

  yield* waitFor(0.6);
  yield* all(
    chain(
      activeCharacter.figure.position([-245, 163], 0.28),
      activeCharacter.figure.position([-300, 163], 0.28),
      activeCharacter.figure.position([-190, 163], 0.28),
      activeCharacter.figure.position([-245, 163], 0.28),
      activeCharacter.figure.position([-100, 163], 0.55),
    ),
    chain(
      activeCharacter.figure.svg(poseSource(activeCharacter.source, 'neutral', 0, 12), 0.28),
      activeCharacter.figure.svg(poseSource(activeCharacter.source, 'neutral', 0, -12), 0.28),
      activeCharacter.figure.svg(poseSource(activeCharacter.source, 'neutral', 0, 12), 0.28),
      activeCharacter.figure.svg(poseSource(activeCharacter.source, 'neutral', 0, -12), 0.28),
      activeCharacter.figure.svg(poseSource(activeCharacter.source, 'neutral'), 0.55),
    ),
  );

  yield* activeCharacter.figure.svg(poseSource(activeCharacter.source, 'speaking'), 0.45);
  yield* activeCharacter.figure.svg(poseSource(activeCharacter.source, 'neutral', -54), 0.8);
  yield* waitFor(0.4);
  yield* all(
    activeCharacter.figure.svg(poseSource(activeCharacter.source, 'surprised', -62), 0.35),
    testObject.position([160, 80], 0.25),
  );
  yield* waitFor(0.35);
  yield* all(
    activeCharacter.figure.svg(poseSource(activeCharacter.source, 'neutral', 0), 0.7),
    testObject.position([145, 88], 0.25),
  );
  yield* waitFor(2.8);
});
