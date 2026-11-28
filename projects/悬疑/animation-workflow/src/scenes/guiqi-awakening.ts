import {Circle, Line, makeScene2D, Node, Rect, SVG} from '@motion-canvas/2d';
import {all, chain, waitFor} from '@motion-canvas/core';

const characters = import.meta.glob('../../../episodes/20261127-guiqi/characters/lin-zhao/face.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
});

const firstShot = 44 / 24;
const clipDuration = 117 / 24;

export default makeScene2D(function* (view) {
  const source = Object.values(characters)[0];
  if (typeof source !== 'string') throw new Error('Build the Guiqi character set before rendering');
  const face = new DOMParser().parseFromString(source, 'image/svg+xml');
  for (const expression of face.querySelectorAll('#expressions > g')) {
    if (expression.id !== 'expression-worried') expression.remove();
  }
  const eyes = face.querySelector('#expression-worried > g:nth-child(2)');
  if (!eyes) throw new Error('The Guiqi face is missing its eye layer');
  for (const pupil of eyes.querySelectorAll('circle')) {
    pupil.setAttribute('cx', String(Number(pupil.getAttribute('cx')) + 10));
  }
  const awakeFace = new XMLSerializer().serializeToString(face);
  eyes.innerHTML = '<path d="M310 193 Q329 201 346 193 M375 193 Q393 201 411 193" fill="none" />';
  const restingFace = new XMLSerializer().serializeToString(face);

  const bedroom = new Node({});
  bedroom.add([
    new Rect({width: 1920, height: 1080, fill: '#202731'}),
    new Rect({x: -620, y: -190, width: 265, height: 370, fill: '#303b49', stroke: '#1a2029', lineWidth: 18}),
    new Line({points: [[-620, -371], [-620, -8]], stroke: '#232c37', lineWidth: 12}),
    new Line({points: [[-746, -205], [-495, -205]], stroke: '#232c37', lineWidth: 12}),
    new Rect({y: 337, width: 1920, height: 406, fill: '#24272c'}),
    new Rect({x: 322, y: 5, width: 820, height: 420, radius: 35, fill: '#303035'}),
    new Rect({x: -350, y: 232, width: 1300, height: 340, radius: 32, fill: '#484753'}),
    new Rect({x: 153, y: 128, width: 389, height: 170, radius: 43, rotation: -9, fill: '#777683'}),
    new Rect({x: 655, y: 259, width: 318, height: 306, radius: 12, fill: '#494047'}),
    new Rect({x: 655, y: 106, width: 344, height: 36, radius: 8, fill: '#655660'}),
    new Rect({x: 655, y: 199, width: 265, height: 85, radius: 4, stroke: '#342e36', lineWidth: 6}),
    new Rect({x: 655, y: 193, width: 68, height: 8, radius: 4, fill: '#82707a'}),
  ]);

  const raisedPose = new Node({x: 126, y: 98, rotation: -39});
  const faceArtwork = new SVG({svg: restingFace, width: 152, height: 172, y: -41});
  raisedPose.add([
    new Rect({y: 4, width: 125, height: 162, radius: 45, fill: '#24242a'}),
    new Rect({y: 115, width: 234, height: 154, radius: 59, fill: '#393a40'}),
    new Rect({y: 68, width: 63, height: 60, radius: 15, fill: '#9a8e81'}),
    new Rect({y: 125, width: 82, height: 98, radius: 12, fill: '#77787e'}),
    faceArtwork,
  ]);
  bedroom.add(raisedPose);
  bedroom.add(new Rect({x: -180, y: 310, width: 1020, height: 263, radius: 45, rotation: -5, fill: '#555665'}));
  bedroom.add(new Line({points: [[-670, 318], [-381, 307], [-68, 272], [281, 256]], stroke: '#656677', lineWidth: 6}));

  const distantPhone = new Rect({x: 641, y: 75, width: 115, height: 53, radius: 10, rotation: -8, fill: '#151922', stroke: '#383f4d', lineWidth: 5});
  const distantScreen = new Rect({width: 100, height: 36, radius: 7, fill: '#aed2de', opacity: 0.13});
  distantPhone.add(distantScreen);
  bedroom.add(distantPhone);

  const closeup = new Node({opacity: 0});
  closeup.add(new Rect({width: 1920, height: 1080, fill: '#544852'}));
  closeup.add(new Line({points: [[-960, -291], [960, -429]], stroke: '#685764', lineWidth: 9}));
  closeup.add(new Line({points: [[-960, 387], [960, 186]], stroke: '#443943', lineWidth: 8}));
  const phone = new Rect({x: 24, width: 385, height: 785, radius: 48, rotation: -13, fill: '#171a22', stroke: '#737884', lineWidth: 8});
  const screen = new Rect({width: 352, height: 749, radius: 36, fill: '#66889c', opacity: 0.82, clip: true});
  const notification = new Rect({y: -224, width: 300, height: 111, radius: 19, fill: '#d5e1e7', opacity: 0});
  notification.add([
    new Rect({x: -108, width: 43, height: 43, radius: 10, fill: '#15171b'}),
    new Rect({x: 24, y: -13, width: 166, height: 9, radius: 4, fill: '#617586'}),
    new Rect({x: 0, y: 10, width: 118, height: 7, radius: 3, fill: '#91a2af'}),
  ]);
  screen.add(notification);
  phone.add([screen, new Rect({y: -345, width: 76, height: 15, radius: 7, fill: '#1a1e28'}), new Circle({x: 50, y: -345, size: 9, fill: '#212630'})]);
  closeup.add(phone);
  view.add([bedroom, closeup]);

  yield* waitFor(0.35);
  yield* all(
    chain(distantPhone.x(647, 0.06), distantPhone.x(637, 0.07), distantPhone.x(644, 0.07), distantPhone.x(641, 0.07)),
    distantScreen.opacity(0.8, 0.26),
  );
  faceArtwork.svg(awakeFace);
  yield* all(raisedPose.rotation(-15, 0.48), raisedPose.position([164, 54], 0.48));
  yield* waitFor(firstShot - 1.1 + 1 / 24);

  closeup.opacity(1);
  yield* screen.opacity(1, 0.23);
  yield* waitFor(0.28);
  yield* all(notification.y(-187, 0.28), notification.opacity(1, 0.28));
  yield* waitFor(clipDuration - firstShot - 0.79 + 1 / 24);
});
