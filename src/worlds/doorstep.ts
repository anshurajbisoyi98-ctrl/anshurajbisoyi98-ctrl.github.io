// Doorstep ROAS: parcels that Meta counted as sales, and the share that gets carried back to the tempo.
import * as THREE from 'three';
import { bake, bakePart, box, canvasMap, clamp, follow, glow, paint, put, random, rod, scatter, smooth, type Spot, type World } from './kit';

function arch(w: number, h: number) { // a doorway with a pointed top, as on an old courtyard house
  const s = new THREE.Shape(), r = w / 2, straight = h - r * 1.15;
  s.moveTo(-r, 0); s.lineTo(-r, straight);
  s.bezierCurveTo(-r, straight + r * 0.75, -r * 0.42, h - r * 0.22, 0, h);
  s.bezierCurveTo(r * 0.42, h - r * 0.22, r, straight + r * 0.75, r, straight);
  s.lineTo(r, 0); s.closePath();
  return s;
}

const label = () => canvasMap(256, 256, (g) => { // kraft card, tape and an address label
  const r = random(3);
  g.fillStyle = '#f0cf9f'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,70,30,${r() * 0.06})`; g.fillRect(r() * 256, r() * 256, 22, 1); }
  g.fillStyle = 'rgba(184,112,52,.6)'; g.fillRect(104, 0, 48, 256);
  g.fillStyle = '#fffaf2'; g.fillRect(26, 138, 92, 84);
  g.fillStyle = '#4a2a20';
  for (const [y, w] of [[150, 66], [162, 50], [174, 60]]) g.fillRect(36, y, w, 5);
  for (let x = 36; x < 106; x += 4 + ((r() * 4) | 0)) g.fillRect(x, 190, 2, 22);
});

const rangoli = () => canvasMap(1024, 1024, (g) => {
  g.translate(512, 512);
  for (const [n, rad, len, wide, col] of [[16, 330, 130, 46, '#ffc02e'], [16, 215, 120, 40, '#fff3e2'], [8, 95, 120, 46, '#e8467c']] as const)
    for (let i = 0; i < n; i++) {
      g.save(); g.rotate((i / n) * 6.2832); g.beginPath(); g.moveTo(0, -rad);
      g.bezierCurveTo(wide, -rad - len * 0.35, wide * 0.7, -rad - len * 0.8, 0, -rad - len);
      g.bezierCurveTo(-wide * 0.7, -rad - len * 0.8, -wide, -rad - len * 0.35, 0, -rad);
      g.fillStyle = col; g.fill(); g.restore();
    }
  g.fillStyle = '#fff3e2';
  for (const [n, rad, s] of [[48, 490, 8], [32, 322, 7], [1, 0, 40]])
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; g.beginPath(); g.arc(Math.cos(a) * rad, Math.sin(a) * rad, s, 0, 7); g.fill(); }
});

const lamplight = () => canvasMap(480, 295, (g) => { // the rooms behind the openings
  g.fillStyle = '#b8541c'; g.fillRect(0, 0, 480, 295);
  for (const [x, y, rad] of [[240, 125, 125], [67, 122, 75], [412, 122, 75]]) {
    const f = g.createRadialGradient(x, y, 4, x, y, rad);
    f.addColorStop(0, '#fff0b8'); f.addColorStop(0.3, '#ffc95f'); f.addColorStop(1, 'rgba(184,84,28,0)');
    g.fillStyle = f; g.fillRect(0, 0, 480, 295);
  }
});

export function doorstep(): World {
  const group = new THREE.Group();
  const plaster = paint('#c4492f'), lime = paint('#fff1dd'), wood = paint('#0d6f5c', { roughness: 0.55 }), dark = paint('#08483c', { roughness: 0.55 }),
    brass = paint('#f0b02c', { metalness: 0.6, roughness: 0.35 }), stone = paint('#eacba6'), edge = paint('#b87a55');

  // The block of street it stands on
  put(group, box(12, 1, 10.4, 0.08), edge, 0, -0.56, 0.2);
  const tiles: Spot[] = [], r0 = random(5);
  for (let x = 0; x < 10; x++) for (let z = 0; z < 9; z++) tiles.push([-5.4 + x * 1.2, -0.05, -4.4 + z * 1.15, 1, 0, ['#e9c79f', '#e3bd92', '#efd2ae'][(r0() * 3) | 0]]);
  scatter(group, box(1.16, 0.1, 1.11, 0.03), paint('#ffffff'), tiles);

  // House front
  const front = new THREE.Shape();
  front.moveTo(-5, 0); front.lineTo(-5, 6.1); front.lineTo(5, 6.1); front.lineTo(5, 0); front.closePath();
  front.holes.push(new THREE.Path(arch(2.7, 4).getPoints(24)));
  for (const x of [-3.45, 3.45]) front.holes.push(new THREE.Path(arch(1.15, 1.9).getPoints(16).map((v) => new THREE.Vector2(v.x + x, v.y + 2.25))));
  put(group, new THREE.ExtrudeGeometry(front, { depth: 0.6, bevelEnabled: false, curveSegments: 24 }), plaster, 0, 0.6, -4);
  put(group, box(10.4, 0.6, 1.1), stone, 0, 0.3, -3.75);
  for (const x of [-4.85, 4.85]) put(group, box(0.3, 6.1, 1), plaster, x, 3.65, -4.4);
  const trim = (w: number, h: number, t: number, x: number, y: number) => {
    const s = arch(w + t * 2, h + t * 1.3);
    s.holes.push(new THREE.Path(arch(w, h).getPoints(24)));
    put(group, new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, curveSegments: 24 }), lime, x, y, -3.4);
  };
  trim(2.7, 4, 0.2, 0, 0.6);
  for (const x of [-3.45, 3.45]) {
    trim(1.15, 1.9, 0.12, x, 2.85);
    put(group, box(1.55, 0.14, 0.5), lime, x, 2.8, -3.25);
    for (let i = -2; i <= 2; i++) put(group, rod(0.03, 0.03, 1.9, 8), dark, x + i * 0.22, 3.75, -3.65);
  }
  put(group, box(10.6, 0.2, 1.5), lime, 0, 6.75, -3.9);
  put(group, box(10.2, 0.5, 1.2), plaster, 0, 7.05, -4);
  for (let i = 0; i < 13; i++) put(group, new THREE.SphereGeometry(0.2, 16, 10, 0, 6.3, 0, 1.6), lime, -4.8 + i * 0.8, 7.28, -3.65);
  for (let i = 0; i < 24; i++) put(group, box(0.15, 0.2, 0.15, 0.02), lime, -4.83 + i * 0.42, 6.52, -3.3);
  const room = put(group, new THREE.PlaneGeometry(9.6, 5.9), new THREE.MeshBasicMaterial({ map: lamplight() }), 0, 3.45, -4.05);
  room.castShadow = false;
  for (const side of [-1, 1]) {
    const leaf = new THREE.Group();
    leaf.position.set(side * 1.36, 0.6, -3.35); leaf.rotation.y = side * 1.18; group.add(leaf);
    put(leaf, box(1.32, 3, 0.1), wood, -side * 0.66, 1.5, 0);
    for (const y of [0.65, 1.55, 2.4]) {
      put(leaf, box(0.92, y > 2 ? 0.58 : 0.72, 0.14), dark, -side * 0.66, y, 0);
      for (const dx of [-0.28, 0, 0.28]) put(leaf, new THREE.SphereGeometry(0.05, 10, 8), brass, -side * 0.66 + dx, y, 0.08);
    }
  }
  for (let i = 0; i < 3; i++) put(group, box(4.6 + i * 0.9, 0.2, 0.55), stone, 0, 0.5 - i * 0.2, -2.95 + i * 0.5);

  // Marigolds over the door
  const r = random(7), flowers: Spot[] = [];
  const flower = (x: number, y: number) => flowers.push([x, y, -3.1, 0.95 + r() * 0.35, r() * 6, flowers.length % 5 === 2 ? '#f0641c' : '#ffb41e']);
  for (let i = 0; i <= 44; i++) flower(-1.75 + (i / 44) * 3.5, 4.95 - Math.abs(Math.sin((i / 11) * Math.PI)) * 0.34);
  for (let k = 0; k <= 4; k++) for (let j = 1; j <= (k === 0 || k === 4 ? 14 : 4); j++) flower(-1.75 + k * 0.875, 4.95 - j * 0.15);
  scatter(group, new THREE.IcosahedronGeometry(0.1, 1), paint('#ffffff', { flatShading: true }), flowers);
  const bulbs: Spot[] = [];
  for (let i = 0; i <= 48; i++) bulbs.push([-5 + (i / 48) * 10, 6.3 - Math.abs(Math.sin((i / 8) * Math.PI)) * 0.42, -3.12]);
  scatter(group, new THREE.SphereGeometry(0.065, 8, 6), glow('#ffdf9a'), bulbs).castShadow = false;
  for (const x of [-4.5, -2.75, 2.75, 4.5]) {
    put(group, rod(0.17, 0.09, 0.12, 16), paint('#8d3a1f'), x, 0.67, -3.35);
    put(group, new THREE.SphereGeometry(0.06, 10, 10), glow('#ffd98a'), x, 0.84, -3.35).scale.y = 1.9;
  }
  const lanterns = [-1, 1].map((side) => {
    const g = new THREE.Group();
    g.position.set(side * 2.15, 6.45, -2.8); group.add(g);
    put(g, rod(0.015, 0.015, 0.7, 5), paint('#5a1a12'), 0, -0.35, 0);
    put(g, new THREE.OctahedronGeometry(0.42, 0), paint('#ff8a1f', { emissive: '#ff7a12', emissiveIntensity: 0.5, flatShading: true }), 0, -1.05, 0).scale.set(0.85, 1, 0.85);
    for (const k of [-1, 0, 1]) put(g, box(0.09, 0.55, 0.02, 0.005), paint(k ? '#ffd27a' : '#f4467c'), k * 0.13, -1.65, 0);
    return g;
  });
  const art = put(group, new THREE.PlaneGeometry(3.3, 3.3), paint('#ffffff', {}).clone(), -0.2, 0.012, 0.5, [-Math.PI / 2, 0, 0]);
  Object.assign(art.material, { map: rangoli(), transparent: true, polygonOffset: true, polygonOffsetFactor: -1 });
  art.castShadow = false;
  // Tulsi planter
  put(group, box(0.8, 0.75, 0.8, 0.06), lime, 5, 0.38, -1.9);
  scatter(group, new THREE.IcosahedronGeometry(0.22, 1), paint('#2f8f4e', { flatShading: true }), [[5, 1, -1.9, 1.3], [4.8, 0.95, -1.75], [5.2, 0.98, -1.8], [5, 1.28, -1.95], [5.15, 0.95, -2.1]]);

  // The three-wheeled delivery tempo, nose towards +x
  const tempo = new THREE.Group(), green = paint('#127f64', { roughness: 0.4 }), yellow = paint('#ffbf2e', { roughness: 0.4 }), tyre = paint('#2b1b1b', { roughness: 0.6 }), glass = paint('#bfe3e6', { roughness: 0.15 });
  const nose = new THREE.Shape();
  nose.moveTo(0, 0); nose.lineTo(1.12, 0); nose.bezierCurveTo(1.22, 0.4, 1.1, 0.62, 0.95, 0.78); nose.lineTo(0.66, 1.42); nose.lineTo(0, 1.42); nose.closePath();
  put(tempo, new THREE.ExtrudeGeometry(nose, { depth: 1.02, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 }), yellow, 0.12, 0.32, -0.51);
  put(tempo, box(0.95, 0.1, 1.2), green, 0.5, 1.82, 0);
  for (const z of [-0.58, 0.58]) put(tempo, box(0.48, 0.5, 0.02, 0.01), glass, 0.5, 1.36, z);
  put(tempo, box(0.03, 0.62, 0.86, 0.01), glass, 1.02, 1.42, 0, [0, 0, 0.42]);
  put(tempo, box(1.75, 0.12, 1.24), green, -0.88, 0.5, 0);
  for (const z of [-0.6, 0.6]) put(tempo, box(1.75, 0.4, 0.06), green, -0.88, 0.74, z);
  put(tempo, box(0.06, 0.4, 1.2), green, -1.73, 0.74, 0);
  for (const [x, z] of [[-1.2, -0.56], [-1.2, 0.56], [0.95, 0]]) put(tempo, rod(0.27, 0.27, 0.16), tyre, x, 0.27, z, [Math.PI / 2, 0, 0]);
  put(tempo, new THREE.SphereGeometry(0.13, 12, 10), glow('#ffe9b0'), 1.28, 0.72, 0);
  tempo.position.set(2.9, 0, 3.9); tempo.scale.setScalar(1.45); group.add(tempo);
  bakePart(tempo);
  lanterns.forEach(bakePart);
  bake(group, [tempo, ...lanterns, art]);
  

  // Parcels: 40 of them, 16 of which come back (the sample brand's 3.10x against 1.86x)
  const N = 40, W = 0.84, H = 0.56, D = 0.66, q = random(11);
  const mesh = new THREE.InstancedMesh(box(W, H, D, 0.035), paint('#ffffff').clone(), N);
  (mesh.material as THREE.MeshStandardMaterial).map = label();
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const home: THREE.Vector3[] = [], bed: THREE.Vector3[] = [], angle: number[] = [], back: number[] = [];
  for (let i = 0; i < N; i++) {
    const side = i % 2 ? 1 : -1, n = i >> 1, layer = Math.floor(n / 6), cell = n % 6;
    home.push(new THREE.Vector3(side * (2.75 + (cell % 3) * 0.9) + (q() - 0.5) * 0.08 - (side > 0 ? 0.2 : 0), H / 2 + layer * (H + 0.005), -2.3 + Math.floor(cell / 3) * 0.76 + (q() - 0.5) * 0.06));
    angle.push((q() - 0.5) * 0.18);
    back.push(i >= N - 16 ? N - 1 - i : -1); // the top layers leave first
    const b = Math.max(0, back[i]);
    bed.push(new THREE.Vector3(2.9 - 1.28 + ((b % 2) - 0.5) * 0.9, 0.82 + H / 2 + Math.floor(b / 4) * (H + 0.01), 3.9 + ((Math.floor(b / 2) % 2) - 0.5) * 0.7));
  }
  group.add(mesh);
  let goal = 0, t = 0;
  const o = new THREE.Object3D(), keep = new THREE.Color('#ffffff'), sent = new THREE.Color('#ff9c86'), c = new THREE.Color();
  const place = () => {
    for (let i = 0; i < N; i++) {
      const k = back[i] < 0 ? 0 : smooth(clamp((t * 2.1 - back[i] * 0.07) / 1));
      o.position.lerpVectors(home[i], bed[i], k);
      o.position.y += Math.sin(Math.PI * k) * 2.2;
      o.rotation.set(0, angle[i] * (1 - k), Math.sin(Math.PI * k) * 0.5);
      o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.copy(keep).lerp(sent, k));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  place();
  return {
    group, turn: -0.42,
    set(v) { goal = v; },
    update(dt, time) {
      if (t !== goal) { t = goal > t ? Math.min(goal, t + dt / 1.5) : Math.max(goal, t - dt / 1.1); place(); }
      lanterns.forEach((l, i) => { l.rotation.z = follow(l.rotation.z, Math.sin(time * 1.1 + i * 2) * 0.06, 6, dt); });
    },
  };
}
