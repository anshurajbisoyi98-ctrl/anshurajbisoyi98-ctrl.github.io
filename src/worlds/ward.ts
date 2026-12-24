// Triage Alert Line: a patient waits under the token board while a phone rings upstairs.
// 0 rings the first doctor, 1 rings the next one, 2 is that doctor coming down to the bed.
import * as THREE from 'three';
import { bake, bakePart, box, clamp, follow, glow, paint, put, rod, scatter, smooth, type Spot, type World } from './kit';

const lines = [['Ringing', '#ffbe2e'], ['Next doctor', '#ff8a5c'], ['10 minutes', '#7fe0a8']];

export function ward(): World {
  const group = new THREE.Group(), cream = paint('#fff1dd'), teal = paint('#2aa39a'), wood = paint('#a35a33'), steel = paint('#c9d3dc', { roughness: 0.35 });
  put(group, box(8, 0.5, 8, 0.06), paint('#3d2a55'), 0, -0.3, 0);
  const tiles: Spot[] = [];
  for (let x = 0; x < 8; x++) for (let z = 0; z < 5; z++) tiles.push([-3.5 + x, -0.03, -0.5 + z, 1, 0, (x + z) % 2 ? '#fff7ea' : '#8fd6c6']);
  scatter(group, box(0.98, 0.08, 0.98, 0.02), paint('#ffffff', { roughness: 0.5 }), tiles);

  // Ground floor: the front of the block, with the board and the doors
  put(group, box(8, 2.7, 3, 0.04), teal, 0, 1.3, -2.5);
  put(group, box(8.1, 0.24, 3.1, 0.04), cream, 0, 2.7, -2.5);
  put(group, box(8, 0.3, 0.1, 0.02), cream, 0, 0.16, -0.96);
  put(group, box(2.1, 2.2, 0.14, 0.03), cream, 2.35, 1.1, -0.95);
  for (const s of [-1, 1]) {
    put(group, box(0.88, 2, 0.12, 0.03), paint('#e8573f'), 2.35 + s * 0.46, 1, -0.9);
    put(group, rod(0.24, 0.24, 0.05, 28), glow('#ffe2a0'), 2.35 + s * 0.46, 1.38, -0.85, [Math.PI / 2, 0, 0]);
    put(group, box(0.06, 0.44, 0.08, 0.02), steel, 2.35 + s * 0.12, 0.92, -0.81);
  }

  const c = document.createElement('canvas'); c.width = 768; c.height = 416;
  const ink = c.getContext('2d')!, map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const write = (state: number) => {
    const [text, color] = lines[state];
    ink.fillStyle = '#1b1230'; ink.fillRect(0, 0, 768, 416);
    ink.textAlign = 'center'; ink.textBaseline = 'middle';
    ink.fillStyle = '#fff6e3'; ink.font = '700 74px "Anek Latin", sans-serif'; ink.fillText('Token', 200, 142);
    ink.font = '700 200px "Anek Latin", sans-serif'; ink.fillText('57', 520, 152);
    ink.fillStyle = color; ink.fillRect(0, 274, 768, 142);
    ink.fillStyle = '#1b1230'; ink.font = '700 98px "Anek Latin", sans-serif'; ink.fillText(text, 384, 352);
    map.needsUpdate = true;
  };
  put(group, box(3.9, 2.18, 0.2, 0.08), cream, -1.6, 1.42, -0.92);
  const board = put(group, new THREE.PlaneGeometry(3.6, 1.95), new THREE.MeshBasicMaterial({ map, toneMapped: false }), -1.6, 1.42, -0.8);
  board.castShadow = false;

  // Upstairs: two duty rooms
  const lamps: THREE.MeshStandardMaterial[] = [], calls: THREE.Object3D[][] = [], sets: THREE.Group[] = [];
  put(group, box(0.26, 2.5, 3, 0.03), cream, -3.87, 4.05, -2.5);
  put(group, box(0.2, 2.5, 3, 0.03), cream, 0, 4.05, -2.5);
  const still: THREE.Object3D[] = [board];
  const doctor = (coat: string, skin: string, hair: string) => {
    const g = new THREE.Group();
    for (const s of [-1, 1]) put(g, rod(0.11, 0.1, 0.6, 10), paint('#2c4a7c'), s * 0.15, 0.3, 0);
    put(g, new THREE.CapsuleGeometry(0.33, 0.62, 6, 18), paint(coat), 0, 0.98, 0);
    put(g, box(0.16, 0.6, 0.05, 0.02), paint('#5bb6d8'), 0, 1.12, 0.31);
    for (const s of [-1, 1]) put(g, new THREE.CapsuleGeometry(0.095, 0.55, 4, 10), paint(coat), s * 0.4, 1, 0.06, [-0.35, 0, s * 0.16]);
    put(g, new THREE.TorusGeometry(0.2, 0.03, 6, 20, Math.PI), paint('#2a1020'), 0, 1.3, 0.27, [0, 0, Math.PI]);
    put(g, new THREE.SphereGeometry(0.27, 20, 16), paint(skin), 0, 1.74, 0);
    put(g, new THREE.SphereGeometry(0.285, 20, 14, 0, 7, 0, 1.45), paint(hair), 0, 1.78, -0.05, [-0.28, 0, 0]);
    group.add(g); bakePart(g); still.push(g);
    return g;
  };
  for (const [i, wall] of ['#f4628c', '#ffbf2e'].entries()) {
    const x = i * 4 - 1.93;
    const lit = new THREE.MeshStandardMaterial({ color: wall, roughness: 0.82, emissive: wall, emissiveIntensity: 0 });
    lamps.push(lit);
    still.push(put(group, box(3.7, 2.5, 0.24, 0.02), lit, x, 4.05, -3.88));
    put(group, box(3.7, 0.06, 2.8, 0.02), wood, x, 2.84, -2.4);
    // Night window
    put(group, box(1.2, 1.2, 0.1, 0.03), cream, x - 1, 4.35, -3.74);
    put(group, box(1, 1, 0.08, 0.01), paint('#26235c'), x - 1, 4.35, -3.7);
    put(group, new THREE.SphereGeometry(0.13, 14, 10), glow('#fff3c9'), x - 0.8 - i * 0.34, 4.56, -3.7);
    // Desk, papers and the telephone
    put(group, box(2.2, 0.12, 0.95, 0.04), cream, x + 0.45, 3.72, -1.75);
    for (const s of [-1, 1]) put(group, box(0.12, 0.85, 0.8, 0.03), wood, x + 0.45 + s * 0.98, 3.28, -1.75);
    put(group, box(0.5, 0.05, 0.6, 0.01), paint('#ffffff'), x - 0.3, 3.8, -1.75, [0, 0.3, 0]);
    const set = new THREE.Group(), red = paint('#e0342b', { roughness: 0.28 });
    put(set, box(0.72, 0.3, 0.56, 0.1), red, 0, 0.15, 0);
    put(set, rod(0.17, 0.19, 0.08, 24), cream, 0, 0.3, 0.12);
    put(set, new THREE.CapsuleGeometry(0.09, 0.7, 5, 14), red, 0, 0.46, -0.1, [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) put(set, rod(0.13, 0.16, 0.14, 16), red, s * 0.38, 0.38, -0.1);
    set.position.set(x + 0.85, 3.78, -1.7); group.add(set); bakePart(set); sets.push(set); still.push(set);
    calls.push([0, 1].map((n) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.72 + n * 0.32, 0.075, 8, 32, 1.4), glow('#fff3c9'));
      m.rotation.z = Math.PI / 2 - 0.7; m.position.set(x + 0.85, 4.15, -1.5); group.add(m); still.push(m);
      return m;
    }));
  }
  const first = doctor('#fffaf0', '#8a5434', '#1e1414'), next = doctor('#fffaf0', '#b9774a', '#2b1720');
  first.position.set(-2.1, 2.86, -2.75);

  // The bed, the drip and the patient under a blanket
  const bx = 1.5, bz = 1.75;
  for (const s of [-1, 1]) for (const e of [-1, 1]) { put(group, rod(0.06, 0.06, 0.6, 8), steel, bx + e * 1.25, 0.34, bz + s * 0.6); put(group, rod(0.13, 0.13, 0.1, 14), paint('#2a1020'), bx + e * 1.25, 0.13, bz + s * 0.6, [Math.PI / 2, 0, 0]); }
  put(group, box(3.1, 0.16, 1.5, 0.05), steel, bx, 0.66, bz);
  put(group, box(3, 0.3, 1.4, 0.13), paint('#ffffff'), bx, 0.86, bz);
  put(group, box(0.12, 1.3, 1.5, 0.05), paint('#4a78c2'), bx + 1.56, 1.05, bz);
  put(group, box(0.12, 0.8, 1.5, 0.05), paint('#4a78c2'), bx - 1.56, 0.8, bz);
  put(group, box(0.62, 0.24, 1, 0.11), paint('#f7d9e2'), bx + 1.12, 1.08, bz);
  put(group, new THREE.SphereGeometry(0.27, 20, 16), paint('#a8683f'), bx + 1, 1.34, bz);
  put(group, new THREE.SphereGeometry(0.285, 18, 12, 0, 7, 0, 1.5), paint('#d9d4d0'), bx + 1.05, 1.36, bz, [0, 0, -1.1]);
  put(group, new THREE.CapsuleGeometry(0.4, 1.5, 8, 20).scale(1, 1, 1.3), paint('#ff7a4d'), bx - 0.25, 1.08, bz, [0, 0, Math.PI / 2]);
  put(group, rod(0.03, 0.03, 2.5, 8), steel, bx + 1.5, 1.3, bz - 1.05); put(group, rod(0.3, 0.34, 0.08, 18), steel, bx + 1.5, 0.08, bz - 1.05);
  put(group, box(0.55, 0.05, 0.05, 0.02), steel, bx + 1.5, 2.52, bz - 1.05); put(group, box(0.3, 0.46, 0.14, 0.06), paint('#bfe8f5', { roughness: 0.3 }), bx + 1.3, 2.24, bz - 1.05);

  // Waiting chairs and a plant
  for (let i = 0; i < 3; i++) {
    const x = -3.1 + i * 0.95;
    put(group, box(0.82, 0.12, 0.8, 0.05), paint(['#ffbf2e', '#f4628c', '#ffbf2e'][i]), x, 0.6, 2.9);
    put(group, box(0.82, 0.8, 0.12, 0.05), paint(['#ffbf2e', '#f4628c', '#ffbf2e'][i]), x, 1.05, 2.5, [-0.12, 0, 0]);
  }
  put(group, box(2.9, 0.1, 0.12, 0.03), steel, -2.15, 0.48, 2.85);
  for (const x of [-3.2, -1.1]) put(group, box(0.1, 0.46, 0.7, 0.03), steel, x, 0.24, 2.85);
  put(group, rod(0.34, 0.25, 0.55), paint('#e8573f'), -3.4, 0.28, 0.1);
  for (let i = 0; i < 9; i++) { const a = i * 2.4; put(group, new THREE.SphereGeometry(0.26, 10, 8).scale(0.34, 1.9, 0.14), paint(i % 2 ? '#2f8f4e' : '#46a85f'), -3.4 + Math.cos(a) * 0.18, 0.95 + (i % 3) * 0.12, 0.1 + Math.sin(a) * 0.18, [Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.5]); }
  bake(group, still);

  let state = 0, walk = 0;
  const warm = [0, 0];
  write(0);
  void document.fonts?.load('700 98px "Anek Latin"').then(() => write(state));
  const pose = (time: number) => {
    const beat = time % 2.2, ring = beat < 1.3 ? 1 : 0;
    calls.forEach((waves, i) => {
      const on = state === i ? ring : 0;
      waves.forEach((m, n) => { m.visible = on > 0 && (time === 0 || beat >= n * 0.16); m.scale.setScalar(1 + ((time * 3 + n) % 1) * 0.05); });
      sets[i].rotation.z = on * Math.sin(time * 45) * 0.05;
      sets[i].position.y = 3.78 + on * Math.abs(Math.sin(time * 34)) * 0.05;
      lamps[i].emissiveIntensity = warm[i] * 0.4;
    });
    // The next doctor hops out of the duty room and lands beside the bed
    const t = smooth(clamp(walk));
    next.position.set(1.75 - t * 0.75, 2.86 * (1 - t) + Math.sin(t * Math.PI) * 1.5, -2.75 + t * 3.15);
    next.rotation.y = t * 0.25;
    first.rotation.y = state === 0 ? 0.1 : -0.5;
  };
  pose(0);
  return {
    group, turn: -0.42,
    set(v) { if (v !== state) { state = v; write(v); } },
    update(dt, time) {
      const to = state === 2 ? 1 : 0;
      walk = to ? Math.min(1, walk + dt / 0.9) : Math.max(0, walk - dt / 0.5);
      warm.forEach((w, i) => { warm[i] = follow(w, state === i || (i === 1 && state === 2) ? 1 : 0, 6, dt); });
      pose(time);
    },
  };
}
