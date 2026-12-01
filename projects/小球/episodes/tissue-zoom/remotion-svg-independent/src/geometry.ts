export type Point = readonly [number, number];

export const coord = (v: number) => Math.round(v * 10000) / 10000;
export const at = (x: number, y: number) => `${coord(x)} ${coord(y)}`;
export const point = ([x, y]: Point) => at(x, y);

export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function trace(start: number, end: number, step: number, y: (x: number) => number) {
  const count = Math.max(1, Math.ceil(Math.abs(end - start) / step));
  return Array.from({length: count + 1}, (_, i) => {
    const x = start + (end - start) * i / count;
    return at(x, y(x));
  }).join(' L');
}

export function roundedCell(vertices: Point[]) {
  const atEdge = (a: Point, b: Point, f: number) =>
    at(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
  return vertices.map((v, i) => {
    const previous = vertices[(i + vertices.length - 1) % vertices.length];
    const next = vertices[(i + 1) % vertices.length];
    return `${i === 0 ? 'M' : 'L'}${atEdge(v, previous, 0.2)} Q${point(v)} ${atEdge(v, next, 0.2)}`;
  }).join(' ') + ' Z';
}

function clipCell(vertices: Point[], a: Point, b: Point) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const projection = (p: Point) =>
    dx * (p[0] - (a[0] + b[0]) / 2) + dy * (p[1] - (a[1] + b[1]) / 2);
  const result: Point[] = [];
  for (let i = 0; i < vertices.length; i++) {
    const p = vertices[i];
    const q = vertices[(i + 1) % vertices.length];
    const d = projection(p);
    const e = projection(q);
    if (d <= 0) result.push(p);
    if ((d <= 0) !== (e <= 0)) {
      const f = d / (d - e);
      result.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]);
    }
  }
  return result;
}

export function cells(cols: number, rows: number, seed: number) {
  const random = seeded(seed);
  const sites: Point[] = Array.from({length: cols * rows}, (_, i) => [
    i % cols + 0.5 + (random() - 0.5) * 0.76,
    Math.floor(i / cols) + 0.5 + (random() - 0.5) * 0.76,
  ]);
  const bounds: Point[] = [[0, 0], [cols, 0], [cols, rows], [0, rows]];
  return sites.map((site) => ({
    site,
    tone: random(),
    shape: sites.reduce((shape, adjacent) => adjacent === site ? shape : clipCell(shape, site, adjacent), bounds),
  }));
}
