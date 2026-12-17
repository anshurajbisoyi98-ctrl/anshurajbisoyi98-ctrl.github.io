// Jal-Sathi: a cut through the ground, so the water under the village can be seen and moved.
import * as THREE from 'three';
import { bake, bakePart, box, follow, paint, put, random, rod, scatter, tree, type Spot, type World } from './kit';

const HALF = 4, DEEP = 6.4, BORE = 0.85, WELL = 1.1; // half the block's width, its depth, the well's radius and place along the front
const LOW = -5.6, HIGH = -1.1, PUMP = -3; // range of the water table, and how far the hand pump reaches

// Walk round the block, with the front edge biting into the well so that its shaft is open to view
function outline() {
  const p: [number, number][] = [], n = 36;
  for (let i = 0; i < n; i++) p.push([-HALF + ((WELL - BORE + HALF) * i) / n, HALF]);
  for (let i = 0; i <= 24; i++) { const a = Math.PI - (i / 24) * Math.PI; p.push([WELL + Math.cos(a) * BORE, HALF - Math.sin(a) * BORE]); }
  for (let i = 1; i <= n; i++) p.push([WELL + BORE + ((HALF - WELL - BORE) * i) / n, HALF]);
  for (let i = 1; i <= n; i++) p.push([HALF, HALF - (i / n) * 2 * HALF]);
  for (let i = 1; i <= n; i++) p.push([HALF - (i / n) * 2 * HALF, -HALF]);
  for (let i = 1; i < n; i++) p.push([-HALF, -HALF + (i / n) * 2 * HALF]);
  return p;
}
const wave = (x: number, z: number, k: number) => Math.sin(x * 0.9 + k * 2.1) * 0.16 + Math.sin(z * 0.8 + x * 0.4 + k) * 0.17;

function wall(line: [number, number][], top: (x: number, z: number) => number, bottom: (x: number, z: number) => number) {
  const v: number[] = [];
  line.forEach(([x, z], i) => {
    const [a, b] = line[(i + 1) % line.length];
    v.push(x, bottom(x, z), z, a, bottom(a, b), b, a, top(a, b), b, x, bottom(x, z), z, a, top(a, b), b, x, top(x, z), z);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

export function water(): World {
  const group = new THREE.Group(), line = outline(), r = random(4);
  const layers: [number, string][] = [[0, '#5b9b3e'], [-0.28, '#8a5532'], [-1.35, '#b97842'], [-2.75, '#d9a566'], [-4.2, '#a98a72'], [-DEEP, '']];
  for (let i = 0; i < layers.length - 1; i++) {
    const edge = (k: number) => (x: number, z: number) => layers[k][0] + (k === 0 || k === layers.length - 1 ? 0 : wave(x, z, k) * (k === 1 ? 0.35 : 1));
    put(group, wall(line, edge(i), edge(i + 1)), paint(layers[i][1], { roughness: 1 }));
  }
  const lawn = new THREE.Shape(line.map(([x, z]) => new THREE.Vector2(x, -z)));
  put(group, new THREE.ShapeGeometry(lawn), paint('#6fb04a', { roughness: 1 }), 0, 0, 0, [-Math.PI / 2, 0, 0]);
  // Stones showing in the cut faces
  const stones: Spot[] = [];
  for (let i = 0; i < 46; i++) {
    const y = -1.2 - r() * 4.9, s = 0.5 + r() * 0.9, along = -3.7 + r() * 7.4, front = r() > 0.5;
    if (front && Math.abs(along - WELL) < 1.15) continue;
    stones.push([front ? along : HALF - 0.05, y, front ? HALF - 0.05 : along, s, r() * 6, ['#c9b29a', '#8d7361', '#e3c79d'][(r() * 3) | 0]]);
  }
  scatter(group, new THREE.IcosahedronGeometry(0.15, 0), paint('#ffffff', { flatShading: true }), stones);

  // Field: rows that stay green only while there is water to lift
  const crop: Spot[] = [];
  for (let x = 0; x < 7; x++) for (let z = 0; z < 10; z++) crop.push([-3.55 + x * 0.42, 0.2, -0.6 + z * 0.44, 0.85 + r() * 0.35, r() * 3]);
  for (let x = 0; x < 7; x++) put(group, box(0.26, 0.1, 4.4, 0.04), paint('#8a5532'), -3.55 + x * 0.42, 0.02, 1.35);
  const cropPaint = paint('#3f9a3c', { flatShading: true }).clone();
  scatter(group, new THREE.ConeGeometry(0.13, 0.5, 5), cropPaint, crop);

  // House
  const hut = new THREE.Group();
  put(hut, box(2.7, 1.5, 2), paint('#fff1dd'), 0, 0.75, 0);
  put(hut, box(2.74, 0.4, 2.04), paint('#2c7fb0'), 0, 0.2, 0);
  put(hut, box(0.55, 1, 0.1), paint('#0d6f5c'), 0.5, 0.52, 1.0);
  put(hut, box(0.5, 0.45, 0.1), paint('#0d6f5c'), -0.6, 0.9, 1.0);
  for (const s of [-1, 1]) {
    put(hut, box(3.1, 0.12, 1.45), paint('#c4492f'), 0, 1.86, s * 0.6, [s * 0.5, 0, 0]);
    for (let i = 0; i < 9; i++) put(hut, rod(0.06, 0.06, 1.45, 8), paint('#a93b26'), -1.4 + i * 0.35, 1.93, s * 0.6, [Math.PI / 2 + s * 0.5, 0, 0]);
  }
  const gable = new THREE.Shape([new THREE.Vector2(-1, 0), new THREE.Vector2(1, 0), new THREE.Vector2(0, 0.62)]);
  for (const x of [-1.35, 1.25]) put(hut, new THREE.ExtrudeGeometry(gable, { depth: 0.1, bevelEnabled: false }), paint('#fff1dd'), x, 1.48, 0, [0, Math.PI / 2, 0]);
  hut.position.set(1.7, 0, -2.3); group.add(hut);
  tree(group, -2.9, -2.9, 1.35); tree(group, -1.3, -3.2, 1); tree(group, 3.5, 0.2, 1.05, '#3f9a4c');

  // Well head, cut in half with the ground, and its pulley
  const ring = new THREE.Shape();
  ring.absarc(0, 0, BORE + 0.24, 0, Math.PI, false); ring.absarc(0, 0, BORE, Math.PI, 0, true); ring.closePath();
  const brick = paint('#e0714a');
  put(group, new THREE.ExtrudeGeometry(ring, { depth: 0.62, bevelEnabled: false, curveSegments: 28 }), brick, WELL, 0, HALF, [-Math.PI / 2, 0, 0]);
  put(group, new THREE.ExtrudeGeometry(ring, { depth: 0.09, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.02, curveSegments: 28 }), paint('#fff1dd'), WELL, 0.64, HALF - 0.04, [-Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) put(group, box(0.13, 2.3, 0.13), paint('#7a4a2c'), WELL + s * 0.98, 1.15, HALF - 0.45);
  put(group, box(2.3, 0.13, 0.15), paint('#7a4a2c'), WELL, 2.25, HALF - 0.45);
  put(group, rod(0.22, 0.22, 0.12), paint('#2b1b1b'), WELL, 2, HALF - 0.45, [Math.PI / 2, 0, 0]);
  const rope = put(group, rod(0.025, 0.025, 1, 6), paint('#f3dfb4'), WELL + 0.2, 0, HALF - 0.45);
  const pail = new THREE.Group();
  put(pail, rod(0.25, 0.18, 0.36, 18), paint('#dfe6e8', { metalness: 0.6, roughness: 0.35 }), 0, -0.2, 0);
  put(pail, new THREE.TorusGeometry(0.22, 0.018, 6, 18, Math.PI), paint('#2b1b1b'), 0, -0.04, 0);
  pail.position.set(WELL + 0.2, 0, HALF - 0.45); group.add(pail);

  // Hand pump, with its pipe drawn down the cut face to the depth it can reach
  const iron = paint('#2c7fb0', { roughness: 0.45 }), px = -1.3;
  put(group, box(0.8, 0.14, 0.6), paint('#d8d2c6'), px, 0.06, HALF - 0.36);
  put(group, rod(0.12, 0.14, 1.1), iron, px, 0.65, HALF - 0.36);
  put(group, rod(0.19, 0.19, 0.3), iron, px, 1.28, HALF - 0.36);
  put(group, rod(0.05, 0.05, 0.5, 10), iron, px + 0.28, 0.98, HALF - 0.36, [0, 0, 1.15]);
  const lever = new THREE.Group();
  put(lever, box(1.15, 0.08, 0.08), iron, -0.5, 0, 0);
  lever.position.set(px, 1.42, HALF - 0.36); group.add(lever);
  put(group, rod(0.07, 0.07, -PUMP, 10), iron, px, PUMP / 2, HALF + 0.03);
  put(group, rod(0.11, 0.11, 0.34, 10), paint('#17506f'), px, PUMP, HALF + 0.03);

  // The water itself: a skin on the cut faces, and a clear column in the shaft
  const wet = new THREE.MeshStandardMaterial({ color: '#1487d4', transparent: true, opacity: 0.66, roughness: 0.15, polygonOffset: true, polygonOffsetFactor: -2 });
  const skin = put(group, wall(line.map(([x, z]) => [x * 1.004, z * 1.004]), () => 1, () => 0), wet, 0, -DEEP, 0);
  const shaft = put(group, new THREE.PlaneGeometry(BORE * 2, 1).translate(0, 0.5, 0), wet, WELL, -DEEP, HALF + 0.005);
  const face = put(group, new THREE.CircleGeometry(BORE, 28, 0, Math.PI), paint('#7fd0f5', { roughness: 0.1 }), WELL, 0, HALF, [-Math.PI / 2, 0, 0]);
  const mark = wall(line.map(([x, z]) => [x * 1.006, z * 1.006]), () => 0.05, () => 0);
  const lineMesh = put(group, mark, paint('#d8f3ff', { emissive: '#8fd8ff', emissiveIntensity: 0.4 }));
  for (const m of [skin, shaft, face, lineMesh]) m.castShadow = false;

  bakePart(pail);
  bake(group, [pail, rope, lever, skin, shaft, face, lineMesh]);
  let goal = 0.72, level = 0.72;
  const green = new THREE.Color('#3f9a3c'), dry = new THREE.Color('#d9a83a');
  const place = (time: number) => {
    const y = LOW + (HIGH - LOW) * level, tall = y + DEEP;
    skin.scale.y = shaft.scale.y = tall; face.position.y = y; lineMesh.position.y = y - 0.02;
    const bucket = y + 0.2 + Math.sin(time * 1.3) * 0.04;
    pail.position.y = bucket; rope.position.y = (2 + bucket) / 2; rope.scale.y = 2 - bucket;
    cropPaint.color.copy(dry).lerp(green, Math.min(1, Math.max(0, (level - 0.15) / 0.5)));
    lever.rotation.z = y > PUMP ? -0.15 + Math.sin(time * 2.4) * 0.22 : 0.3;
  };
  place(0);
  return { group, turn: -0.5, set(v) { goal = v; }, update(dt, time) { level = follow(level, goal, 7, dt); place(time); } };
}
