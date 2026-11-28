import source from '../../assets/visitor-head-views.svg?raw';
import {walkScene} from './body-walk-review';

const art = new DOMParser().parseFromString(source, 'image/svg+xml');
const ink = '#323838';
const lerp = (a,b,t) => a + (b-a)*t;
function progress(time,start,end) {
  const p = Math.max(0,Math.min(1,(time-start)/(end-start)));
  return p*p*(3-2*p);
}

// Equal arc-length samples let the three different drawings share a continuous outline.
function outline(id, index) {
  const path = document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d',art.getElementById(id).children[index].getAttribute('d'));
  const length = path.getTotalLength();
  return Array.from({length:128}, (_,i) => path.getPointAtLength(length*i/128));
}
function align(a,b) {
  let best = 0, minimum = Infinity;
  for (let shift=0;shift<a.length;shift++) {
    let cost = 0;
    a.forEach((p,i) => { const q=b[(i+shift)%b.length]; cost+=(p.x-q.x)**2+(p.y-q.y)**2; });
    if(cost<minimum) { minimum=cost; best=shift; }
  }
  return a.map((_,i)=>b[(i+best)%b.length]);
}
const views = ['profile','quarter','front'];
const shapes = [1,2].map(index => {
  const a=outline(views[0],index), b=align(a,outline(views[1],index));
  return [a,b,align(b,outline(views[2],index))];
});
function surface(series,index,t,fill) {
  const d = series[index].map((p,i)=>{
    const q=series[index+1][i];
    return lerp(p.x,q.x,t).toFixed(2)+' '+lerp(p.y,q.y,t).toFixed(2);
  }).join(' L');
  return `<path d="M${d}Z" fill="${fill}"/>`;
}
export function visitorAppearance(time, options = {}) {
  const rotation=options.rotation ?? 2*progress(time,2.82,3.55);
  const index=Math.min(1,Math.floor(rotation)), t=rotation-index;
  const v=(a,b,c)=>lerp([a,b,c][index],[b,c][index],t);
  const smile=options.smile ?? progress(time,3.97,4.22);
  const ellipse=(x,y,rx,ry,fill,stroke,width)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const line=d=>`<path fill="none" d="${d}"/>`;
  function eye(x,y,rx,ry,offset) {
    if (options.glasses === false) return ellipse(x,y,rx*.78,ry*.85,'#f5f2e7',ink,2)+ellipse(x+offset,y-1,3.3,3.9,'#252c2b','none',0);
    return ellipse(x,y,rx,ry,'#e2cbb7',ink,4.4)+ellipse(x,y,rx*.78,ry*.85,'#f5f2e7',ink,2)+ellipse(x+offset,y-1,3.3,3.9,'#252c2b','none',0);
  }
  const x=v(43,5,-28), farX=v(48,45,28), radius=v(12,25,25);
  const farWidth=v(0,10,25);
  const far=farWidth>.5 ? `<g transform="translate(${farX} -9) scale(${farWidth/25} 1)">${eye(0,0,25,v(19,22,25),v(9,8,0))}</g>` : '';
  const temple=line(`M${v(-17,-42,-58)} ${v(-6,-6,-14)} L${x-radius} -12`);
  const bridge=farWidth>1 ? line(`M${x+radius} -12 Q${(farX+x)/2} -15 ${farX-farWidth} -12`) : '';
  const mouthX=v(41,27,0), mouthY=v(33,37,38);
  const mouth= smile===0 ? line(`M${mouthX-v(9,16,17)} ${mouthY} q${v(8,14,17)} 2 ${v(18,32,34)} -1`)
    : `<g transform="translate(${mouthX} 38) scale(${.40+.60*smile} ${.04+.96*smile}) translate(${-mouthX} -38)">${art.getElementById('smile-'+(rotation < .5 ? 'profile' : rotation < 1.5 ? 'quarter' : 'front')).innerHTML}</g>`;
  const headArt=`<g transform="translate(0 -152) scale(.49)" stroke="${ink}" stroke-width="4.4" fill="none">
    ${surface(shapes[0],index,t,'#e2cbb7')}${surface(shapes[1],index,t,'#39353d')}
    ${options.glasses === false ? '' : temple}${far}${options.glasses === false ? '' : bridge}${eye(x,v(-10,-8,-8),radius,25,v(1,8,0))}
    <path opacity="${v(0,0,1)}" d="M-3 18 Q0 21 4 18" stroke-width="2.8"/>${mouth}</g>`;
  return {headArt, clothing:{style:'cardigan'}, neckArt:'<path fill="#e2cbb7" d="M-11 -135 Q-10 -117 -18 -108 L-23 -101 Q0 -90 23 -101 L16 -108 Q9 -115 10 -135"/>'};
}
export default walkScene(5, visitorAppearance);
