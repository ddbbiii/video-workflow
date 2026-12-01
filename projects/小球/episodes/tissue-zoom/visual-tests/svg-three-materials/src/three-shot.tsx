import {useLayoutEffect, useRef} from 'react';
import {useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {grainPosition, grains, paperEdgeY, sample, skinY, threadAnchors} from './motion';

const scale = 100;
const focus = 650;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const gaussian = (x: number) => Math.exp(-x * x);
const worldX = (x: number) => (x - 360) / scale;
const worldY = (y: number) => (focus - y) / scale;
const pixelX = (x: number) => x * scale + 360;
const random = (n: number) => {
  const value = Math.sin(n * 127.14 + 164.86) * 43758.547;
  return value - Math.floor(value);
};

function surfaceTexture(paper: boolean, colorMap = false) {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p = (y * size + x) * 4;
      const u = x * Math.PI * 2 / size;
      const v = y * Math.PI * 2 / size;
      const ripples = paper ? Math.sin(3 * u + 5 * v) * Math.sin(13 * u - 2 * v) : Math.sin(7 * u + v) * Math.sin(5 * v - u);
      const speck = random(x * 111 + y * 777);
      const value = Math.round(colorMap
        ? 237 + 12 * ripples + 11 * (speck - .5) - (speck < .070 ? 55 : 0)
        : 126 + 17 * ripples + 35 * (speck - .5) - (speck < .073 ? 34 : 0));
      data.set([value, colorMap ? value - 2 : value, colorMap ? value - 4 : value, 255], p);
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  if (colorMap) texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function grid(
  columns: number, rows: number, vertex: (u: number, v: number) => THREE.Vector3,
  uvRepeat: [number, number], flip = false,
) {
  const positions = [], uvs = [], indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const u = i / columns, v = j / rows;
      positions.push(...vertex(u, v).toArray());
      uvs.push(u * uvRepeat[0], v * uvRepeat[1]);
      if (i < columns && j < rows) {
        const a = j * (columns + 1) + i;
        const b = a + columns + 1;
        indices.push(...(flip ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1]));
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function skinHeight(x: number, depth: number) {
  const edge = worldY(skinY(pixelX(x)));
  const branch = .43 + .19 * Math.sin(depth * .93) - .12 * depth;
  const depression = .227 * gaussian((x - branch) / (.14 + Math.abs(depth) * .035));
  const smaller = .107 * gaussian((x + .86 + depth * .27) / .145) * gaussian((depth - 1.8) / 1.69);
  const bulge = (.17 * Math.sin(x * 1.12 - depth * .38) + .054 * Math.sin(x * 2.6 + depth * 1.2));
  const frontDrop = .070 * Math.max(0, depth - .15) ** 1.75;
  const farDrop = .82 * Math.max(0, -depth - .04) ** 1.43;
  return edge - .045 - frontDrop - farDrop + (1 - gaussian(depth / .59)) * (bulge - depression - smaller);
}

function makeSkin(texture: THREE.Texture) {
  const geometry = grid(150, 88, (u, v) => {
    const x = mix(-10.8, 10.8, u);
    const z = mix(-2.5, 13.0, v);
    return new THREE.Vector3(x, skinHeight(x, z), z);
  }, [15, 12]);
  const count = geometry.attributes.position.count;
  const colors = new Float32Array(count * 3);
  const baseColors = new Float32Array(count * 3);
  const filmMask = new Float32Array(count);
  const ash = new THREE.Color('#5f3547');
  const rose = new THREE.Color('#c78076');
  const flush = new THREE.Color('#df9b88');
  const film = new THREE.Color('#71442e');
  const color = new THREE.Color();
  for (let index = 0; index < count; index++) {
    const x = geometry.attributes.position.getX(index);
    const z = geometry.attributes.position.getZ(index);
    const branch = .43 + .19 * Math.sin(z * .93) - .12 * z;
    const furrow = gaussian((x - branch) / .23) * gaussian((z - 1.3) / 1.63);
    const freckles = (.46 + .26 * Math.sin(x * 4.3 + z * 3) + .25 * Math.cos(x * 14.1 - z * 8.8));
    color.copy(ash).lerp(rose, .63 + .34 * freckles - .36 * furrow);
    color.lerp(flush, .35 * gaussian((z - .20) / .62) * (.62 + .32 * Math.sin(x * 2.4)));
    color.toArray(baseColors, index * 3);
    const shape = gaussian((x - .12) / 2.14) * gaussian((z + .016 - .11 * Math.sin(x * 1.7)) / .68);
    filmMask[index] = shape * (.24 + .39 * freckles) + .19 * furrow * shape;
  }
  const attribute = new THREE.BufferAttribute(colors, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('color', attribute);
  const material = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', vertexColors: true, roughness: .57, map: surfaceTexture(false, true), bumpMap: texture, bumpScale: .079,
    sheen: .27, sheenRoughness: .78, sheenColor: new THREE.Color('#de8f82'),
    clearcoat: .11, clearcoatRoughness: .49,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  let lastWiped = -1;
  const update = (wiped: number) => {
    if (lastWiped === wiped) return;
    lastWiped = wiped;
    for (let index = 0; index < count; index++) {
      const offset = index * 3;
      const x = geometry.attributes.position.getX(index);
      const groove = gaussian((x - .32) / .31);
      const amount = filmMask[index] * (1 - wiped * (.85 - .70 * groove));
      colors[offset] = mix(baseColors[offset], film.r, amount);
      colors[offset + 1] = mix(baseColors[offset + 1], film.g, amount);
      colors[offset + 2] = mix(baseColors[offset + 2], film.b, amount);
    }
    attribute.needsUpdate = true;
  };
  update(0);
  return {mesh, update};
}

const paperProfile = (x: number) => worldY(paperEdgeY(pixelX(x))) - worldY(565);
const paperFront = (x: number) => .235 + .044 * Math.sin(31 * x) + .032 * Math.sin(12 * x + .2);
function paperHeight(x: number, z: number) {
  const rising = Math.max(0, -z - .13);
  return paperProfile(x) + rising ** 1.47 * .27
    + .022 * Math.sin(17 * x + 12 * z) + .015 * Math.sin(28 * x - 9 * z)
    + .031 * Math.sin(x * 3.8 + z * 2.2) * Math.sin(z * 2.8);
}

function fibers() {
  const xyz = [], triangles = [], colors = [];
  const palette = ['#eecc9c', '#ffecd0', '#ecd9ac', '#c7a477', '#fdf6dd'].map((color) => new THREE.Color(color));
  const steps = 9;
  for (let i = 0; i < 790; i++) {
    const r = (k: number) => random(i * 13 + k + 101);
    const x = i % 4 === 0 ? mix(-6.3, 6.3, r(1)) : mix(-3.0, 3.0, r(1));
    const isEdge = i < 372;
    const z = isEdge ? paperFront(x) + mix(-.22, .080, r(2)) : mix(-3.7, paperFront(x), r(2));
    const angle = isEdge ? mix(-1.0, 1.0, r(3)) : Math.PI * 2 * r(3);
    const length = mix(.10, .33, r(4));
    const rise = mix(.032, .077, r(5));
    const thickness = mix(.003, .008, r(6));
    const width = mix(.012, .036, r(7));
    const phase = r(8) * Math.PI * 2;
    const below = i % 7 === 0;
    const tint = palette[Math.floor(r(9) * palette.length)];
    const dx = Math.cos(angle), dz = Math.sin(angle);
    const first = xyz.length / 3;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const distance = length * (t - .5);
      const meander = Math.sin(phase + t * Math.PI * 1.6) * Math.sin(t * Math.PI) * rise;
      const px = x + distance * dx - dz * meander;
      const pz = z + distance * dz + dx * meander;
      const y = paperHeight(px, pz) + (below ? -.073 : isEdge ? .061 : .106) + Math.sin(t * 6 + phase) * .049;
      const span = width * (.22 + .78 * Math.sin(t * Math.PI) ** .55) / 2;
      const roll = mix(-.67, .70, r(10)) + .69 * Math.sin(phase + t * 3);
      for (const [side, top] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const sideDisplacement = side * span * Math.cos(roll) - top * thickness * Math.sin(roll);
        xyz.push(px - dz * sideDisplacement, y + side * span * Math.sin(roll) + top * thickness * Math.cos(roll), pz + dx * sideDisplacement);
        colors.push(tint.r, tint.g, tint.b);
      }
      if (j < steps) {
        const offset = first + j * 4;
        for (let edge = 0; edge < 4; edge++) {
          const a = offset + edge;
          const b = offset + (edge + 1) % 4;
          triangles.push(a, a + 4, b, b, a + 4, b + 4);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .66, side: THREE.DoubleSide,
  }));
  mesh.castShadow = true;
  return mesh;
}

function makePaper(texture: THREE.Texture) {
  const group = new THREE.Group();
  const surface = new THREE.MeshPhysicalMaterial({
    color: '#fff0d1', roughness: .77, sheen: .52, sheenRoughness: .65,
    sheenColor: new THREE.Color('#f8e6cb'), map: surfaceTexture(true, true), bumpMap: texture, bumpScale: .096, side: THREE.DoubleSide,
    clearcoat: .11, clearcoatRoughness: .68,
  });
  const materialEdge = new THREE.MeshStandardMaterial({color: '#c7a57b', roughness: .78, bumpMap: texture,
    bumpScale: .087, side: THREE.DoubleSide});
  for (const layer of [-.057, .071]) {
    const mesh = new THREE.Mesh(grid(118, 52, (u, v) => {
      const x = mix(-13, 13, u), z = mix(-14.5, paperFront(x), v);
      return new THREE.Vector3(x, paperHeight(x, z) + layer, z);
    }, [30, 19]), surface);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  const edge = new THREE.Mesh(grid(196, 2, (u, v) => {
    const x = mix(-13, 13, u);
    const z = paperFront(x) + .010 * Math.sin(34 * x + v * 5);
    return new THREE.Vector3(x, paperHeight(x, z) + mix(-.055, .073, v), z);
  }, [25, 1]), materialEdge);
  edge.castShadow = edge.receiveShadow = true;
  group.add(edge, fibers());
  return group;
}

function makeGrains(rough: THREE.Texture) {
  const palette = ['#a96b47', '#8e563d', '#b77b4e', '#966335'].map((color) => new THREE.MeshPhysicalMaterial({
    color, roughness: .49, bumpMap: rough, bumpScale: .098, clearcoat: .22, clearcoatRoughness: .42,
  }));
  return grains.map((grain, index) => {
    const shape = new THREE.IcosahedronGeometry(1, 2);
    const positions = shape.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
      const scallop = 1 + .13 * Math.sin(x * 9 + y * 3 + index) * Math.cos(z * 9 - y * 7 - index)
        + .07 * Math.sin(13 * z + 6 * x - 4 * y);
      positions.setXYZ(i, x * scallop, y * scallop, z * scallop);
    }
    shape.computeVertexNormals();
    const mesh = new THREE.Mesh(shape, palette[index % palette.length]);
    const radius = grain.r / scale;
    mesh.scale.set(radius * mix(.91, 1.30, random(index + 7)), radius * mix(.50, .79, random(index + 14)), radius * .78);
    mesh.rotation.set(random(index + 17), 4 * random(index + 13), .65 * random(index + 19));
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  });
}

function featherTexture() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1) * 2 - 1, v = y / (size - 1) * 2 - 1;
      const pattern = .86 + .14 * Math.sin(9 * u + 12 * v) + .14 * Math.cos(22 * u - 13 * v);
      const amount = clamp((1 - (u * u + v * v) * pattern) ** 1) * (.39 + .44 * random(x * 13 + y));
      data.set([104, 59, 39, Math.round(235 * amount)], (y * size + x) * 4);
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function tissueSmears(group: THREE.Group) {
  const texture = featherTexture();
  return [-1.15, -.29, .52, 1.24].map((x, index) => {
    const material = new THREE.MeshStandardMaterial({map: texture, color: '#ffffff', roughness: .8,
      transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
      emissive: '#54301b', emissiveIntensity: .12});
    const patch = new THREE.Mesh(grid(22, 10, (u, v) => {
      const atX = x + (u - .5) * mix(.75, 1.1, random(index + 29));
      const z = paperFront(atX) - mix(.025, .69, v) + .06 * (u - .5);
      return new THREE.Vector3(atX, paperHeight(atX, z) - .083, z);
    }, [1, 1], true), material);
    group.add(patch);
    return patch;
  });
}

function drawBridge(mesh: THREE.Mesh, root: THREE.Vector3, tip: THREE.Vector3, phase: number,
  radius: number, from: number, to: number) {
  const positions = [];
  const middle = Math.sin(phase * 2.7) * .09;
  for (let i = 0; i <= 5; i++) {
    const t = mix(from, to, i / 5);
    const pos = root.clone().lerp(tip, t);
    pos.x += Math.sin(t * Math.PI) * middle;
    pos.z += .06 * Math.sin(t * Math.PI);
    positions.push(pos);
  }
  const curve = new THREE.CatmullRomCurve3(positions);
  mesh.geometry.dispose();
  mesh.geometry = new THREE.TubeGeometry(curve, 12, radius, 5, false);
}

function createScene(renderer: THREE.WebGLRenderer, width: number, height: number) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#160e17');
  scene.fog = new THREE.FogExp2('#1b111d', .046);
  const camera = new THREE.PerspectiveCamera(40, width / height, .1, 65);
  const skin = makeSkin(surfaceTexture(false));
  const paperTexture = surfaceTexture(true);
  const paper = makePaper(paperTexture);
  const deposits = makeGrains(paperTexture);
  const stains = tissueSmears(paper);
  const filament = new THREE.MeshPhysicalMaterial({color: '#a87951', roughness: .49, clearcoat: .19});
  const bridges = threadAnchors.map(() => [new THREE.Mesh(new THREE.BufferGeometry(), filament), new THREE.Mesh(new THREE.BufferGeometry(), filament)]);
  for (const pair of bridges) {
    for (const mesh of pair) mesh.visible = false;
  }
  scene.add(skin.mesh, paper, ...deposits, ...bridges.flat());

  const sky = new THREE.HemisphereLight('#fff2dd', '#b59a94', 2.08);
  const key = new THREE.DirectionalLight('#fff2df', 2.45);
  key.position.set(-3.1, 5.1, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {left: -4.25, right: 4.25, top: 3.6, bottom: -3.6, near: .4, far: 16});
  key.shadow.normalBias = .026;
  key.shadow.bias = -.00021;
  key.shadow.radius = 3;
  const fill = new THREE.DirectionalLight('#f1b5a6', 1.11);
  fill.position.set(3.5, .49, 5.7);
  const rim = new THREE.DirectionalLight('#cfbedc', .70);
  rim.position.set(3.5, 3.0, -2.1);
  const bounce = new THREE.DirectionalLight('#ffe0be', .82);
  bounce.position.set(1.2, -3.5, 3.9);
  scene.add(sky, key, key.target, fill, rim, bounce);

  const draw = (frame: number) => {
    const motion = sample(frame);
    const close = clamp((motion.magnification - 1) / 1.25);
    const distance = 16.65 / motion.magnification;
    const pitch = mix(.235, .151, close);
    const interest = new THREE.Vector3(mix(-.12, -.17, close), .055 + .32 * motion.lift, .03);
    camera.position.set(interest.x + .43 - .32 * close, interest.y + distance * Math.sin(pitch), distance * Math.cos(pitch));
    camera.lookAt(interest);
    paper.position.set(motion.paperX / scale, worldY(565 + motion.paperY), -.075);
    paper.rotation.set(motion.lift * -.38, .012, -THREE.MathUtils.degToRad(motion.tilt));
    paper.updateMatrixWorld(true);
    skin.update(motion.wiped);
    stains.forEach((patch, i) => {patch.material.opacity = ease((frame - 134 - i * 11) / 21) * (.28 + .49 * motion.lift);});

    deposits.forEach((mesh, index) => {
      const grain = grains[index];
      const state = grainPosition(index, frame);
      const x = worldX(state.x);
      const depth = mix(.33, .87, random(index + 22));
      const ground = skinHeight(x, depth) + grain.r / scale * .34;
      const designedY = worldY(state.y);
      const raised = state.pickup;
      const onSkin = mix(ground, designedY - .023, .27);
      const localX = x - motion.paperX / scale;
      const localDepth = paperFront(localX) + .024;
      const attachedY = paperHeight(localX, localDepth) - (.051 + grain.r / scale * .39);
      const attachedPosition = paper.localToWorld(new THREE.Vector3(localX, attachedY, localDepth));
      mesh.position.set(mix(x, attachedPosition.x, raised), mix(onSkin, attachedPosition.y, raised),
        mix(depth, attachedPosition.z, raised));
      mesh.rotation.z = mesh.position.x * .39 + .60 * raised;
    });

    threadAnchors.forEach(({grain, rootX, breakAt}, i) => {
      const [bottom, top] = bridges[i];
      bottom.visible = top.visible = false;
      const lift = 190;
      if (frame <= lift || frame > breakAt + 6) return;
      const x = worldX(rootX);
      const z = .43 + i * .061;
      const root = new THREE.Vector3(x, skinHeight(x, z) + .025, z);
      const tip = deposits[grain].position;
      const stretch = ease((frame - lift) / (breakAt - lift));
      const recoil = ease((frame - breakAt + 1) / 7);
      const thickness = mix(.021, .006, stretch) * ease((frame - lift) / 4) * (1 - recoil);
      if (thickness < .0005 || root.distanceToSquared(tip) < .003) return;
      bottom.visible = true;
      drawBridge(bottom, root, tip, stretch, thickness, 0, 1 - .77 * recoil);
      if (frame >= breakAt) {
        top.visible = true;
        drawBridge(top, root, tip, stretch, thickness * .88, .73 * recoil, 1);
      }
    });
    renderer.render(scene, camera);
  };
  return {scene, draw};
}

export function ThreeShot({frame}: {frame: number}) {
  const {width, height} = useVideoConfig();
  const mount = useRef<HTMLDivElement>(null);
  const backend = useRef<ReturnType<typeof createScene> | null>(null);

  useLayoutEffect(() => {
    const container = mount.current;
    if (!container) return;
    const renderer = new THREE.WebGLRenderer({antialias: true, alpha: false, preserveDrawingBuffer: true});
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .87;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    Object.assign(renderer.domElement.style, {width: '100%', height: '100%', display: 'block'});
    container.appendChild(renderer.domElement);
    const current = createScene(renderer, width, height);
    backend.current = current;
    return () => {
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      const textures = new Set<THREE.Texture>();
      current.scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        geometries.add(object.geometry);
        const surface = object.material;
        for (const material of Array.isArray(surface) ? surface : [surface]) {
          materials.add(material);
          for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
        }
      });
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      for (const texture of textures) texture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      backend.current = null;
    };
  }, [width, height]);

  useLayoutEffect(() => {
    backend.current?.draw(frame);
  }, [frame, width, height]);

  return <div ref={mount} style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#160e17'}}/>;
}
