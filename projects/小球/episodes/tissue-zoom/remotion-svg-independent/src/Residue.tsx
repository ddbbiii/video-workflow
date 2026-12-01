import {at, trace} from './geometry';
import {ResidueSection, SkinSection} from './MicroscopicSection';
import {paperEdge} from './Paper';
import {contactX, ease, residueFloor, residueSpread, residueThickness, skinY, shotAt, wipeCycles} from './timeline';

export function SkinResidue({clear, zoom}: {clear: number; zoom: number}) {
  const remaining = 1 - clear;
  const spread = residueSpread(clear);
  const left = contactX - spread;
  const right = contactX + spread;
  const thickness = (x: number) => residueThickness(x, clear);
  const top = (x: number) => skinY(x) - thickness(x);
  const floor = (x: number) => residueFloor(x, clear);
  const detail = ease(140, 440, zoom);
  const reverseFloor = [trace(right, contactX, .045, floor), trace(contactX, left, .045, floor)].join(' L');
  const stain = `M${trace(left, right, .045, top)} L${reverseFloor}Z`;
  const spot = ease(.82, .93, clear) * (1 - ease(2, 8, zoom));
  const spotY = skinY(contactX) - thickness(contactX) * .32;
  return (
    <>
      {detail > 0 && <SkinSection opacity={detail} />}
      <path d={stain} fill="#63373b" opacity={.38 * (1 - detail)} transform="translate(.08 .18)" />
      <path d={stain} fill="url(#amber-film)" />
      {detail > 0 && <ResidueSection outline={stain} opacity={detail} />}
      <path d={`M${trace(left + 2, right - 2, .16, (x) => top(x) + thickness(x) * .24)}`}
        fill="none" stroke="#f8c780" opacity={.69 * (1 - detail * .78)} strokeWidth={.06 + remaining * .25} strokeLinecap="round" />
      <ellipse cx={contactX} cy={spotY} rx="8.2" ry="3.3" transform={`rotate(-14 ${contactX} ${spotY})`}
        fill="#9d5438" opacity={spot} />
      <ellipse cx={contactX - 1.2} cy={spotY - .55} rx="3.5" ry=".72"
        fill="#f5c679" opacity={spot * .87} />
    </>
  );
}

export function Transfer({shot, t}: {shot: ReturnType<typeof shotAt>; t: number}) {
  const {gap, paperX, clear} = shot;
  const index = wipeCycles.findIndex(({lift, release}) => t > lift && t < release);
  if (index < 0) return null;

  const cycle = wipeCycles[index];
  const lifted = ease(cycle.lift, cycle.release, t);
  const opacity = ease(cycle.lift, cycle.lift + .10, t)
    * (1 - ease(cycle.lift + .24, cycle.release, t));
  const anchorX = index === 0 ? contactX : contactX + paperX * .76;
  const edge = paperEdge(anchorX - paperX, paperX, gap, t);
  const floorY = skinY(contactX) - residueThickness(contactX, clear) * .82;
  const span = floorY - edge;
  if (span <= 0 || span * shot.zoom > 700) return null;

  const width = [.45, .10, .027][index];
  const neck = width * (.57 - .34 * lifted);
  const middleX = (contactX + anchorX) / 2;
  const middleY = (edge + floorY) / 2;
  const thread = `M${at(anchorX - width, edge)}
    Q${at(middleX - neck, middleY)} ${at(contactX - width * .80, floorY)}
    Q${at(contactX, floorY + width * .44)} ${at(contactX + width * .80, floorY)}
    Q${at(middleX + neck, middleY)} ${at(anchorX + width, edge)} Z`;
  return (
    <path d={thread} fill="url(#amber-thread)" fillOpacity={opacity * .84} />
  );
}
