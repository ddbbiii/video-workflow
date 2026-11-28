const portrait = document.querySelector('#portrait');
const mouth = document.querySelector('#mouth');
const mouthClipShape = document.querySelector('#mouthClipShape');
const toothPlate = document.querySelector('#toothPlate');
const toothGrid = document.querySelector('#toothGrid');
const teeth = document.querySelector('#teeth');
const leftCrease = document.querySelector('#leftCrease');
const rightCrease = document.querySelector('#rightCrease');

const clamp01 = value => Math.max(0, Math.min(1, value));
const smooth = value => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};

function mouthShape(amount) {
  const width = 132 + amount * 248;
  const edge = width / 2;
  const height = 6 + amount * 100;
  const rise = amount * 40;
  return `M${-edge} 0 C${-edge * 0.58} ${rise} ${edge * 0.58} ${rise} ${edge} 0 C${edge * 0.76} ${height * 0.46} ${edge * 0.43} ${height} 0 ${height + 8} C${-edge * 0.43} ${height} ${-edge * 0.76} ${height * 0.46} ${-edge} 0Z`;
}

function toothGeometry(amount) {
  const width = 132 + amount * 248;
  const edge = width * 0.41;
  const upper = 6 + amount * 30;
  const lower = 8 + amount * 69;
  toothPlate.setAttribute('d', `M${-edge} ${upper} Q0 ${upper + amount * 5} ${edge} ${upper} Q0 ${lower} ${-edge} ${upper}Z`);

  const bars = [];
  for (let index = 1; index < 10; index++) {
    const x = -edge + (edge * 2 * index) / 10;
    const curve = 1 - (x / edge) ** 2;
    bars.push(`M${x} ${upper + curve * amount * 4} L${x} ${lower - Math.abs(x / edge) * amount * 10}`);
  }
  bars.push(`M${-edge * 0.92} ${upper + amount * 15} Q0 ${upper + amount * 28} ${edge * 0.92} ${upper + amount * 15}`);
  toothGrid.innerHTML = bars.map(data => `<path d="${data}"/>`).join('');
}

window.renderAt = time => {
  const grin = smooth((time - 3.1) / 2.1);
  const zoom = 1.06 + smooth((time - 3.1) / 4.6) * 0.19;
  portrait.setAttribute('transform', `translate(960 548) scale(${zoom}) rotate(-1.4)`);
  const shape = mouthShape(grin);
  mouth.setAttribute('d', shape);
  mouthClipShape.setAttribute('d', shape);
  toothGeometry(grin);
  teeth.setAttribute('opacity', String(grin));
  leftCrease.setAttribute('opacity', String(grin * 0.8));
  rightCrease.setAttribute('opacity', String(grin * 0.8));
};

window.renderAt(Number(new URLSearchParams(location.search).get('t') ?? 0));
