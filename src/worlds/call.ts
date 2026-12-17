// Hang Up: a telephone that will not stop ringing. 0 rings, 1 is on the line, 2 is put down.
import * as THREE from 'three';
import { bake, bakePart, box, canvasMap, follow, glow, paint, put, rod, scatter, type Spot, type World } from './kit';

const dial = () => canvasMap(512, 512, (g) => {
  g.fillStyle = '#fff7ea'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#2b1730'; g.font = '700 52px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 10; i++) {
    const a = -0.9 - i * 0.5, x = 256 + Math.cos(a) * 186, y = 256 + Math.sin(a) * 186;
    g.beginPath(); g.arc(x, y, 43, 0, 7); g.fillStyle = '#e9d9c6'; g.fill(); g.fillStyle = '#2b1730'; g.fillText(String((i + 1) % 10), x, y + 3);
  }
  g.beginPath(); g.arc(256, 256, 96, 0, 7); g.fillStyle = '#ffbf2e'; g.fill();
});

export function call(): World {
  const group = new THREE.Group(), wall = paint('#1c8c86'), rail = paint('#fff1dd'), wood = paint('#a35a33');
  // A room with two sides taken away
  put(group, box(8, 0.5, 8, 0.06), paint('#7d3f2a'), 0, -0.3, 0);
  const tiles: Spot[] = [];
  for (let x = 0; x < 8; x++) for (let z = 0; z < 8; z++) tiles.push([-3.5 + x, -0.03, -3.5 + z, 1, 0, (x + z) % 2 ? '#fff1dd' : '#f3b23c']);
  scatter(group, box(0.98, 0.08, 0.98, 0.02), paint('#ffffff', { roughness: 0.5 }), tiles);
  const back = new THREE.Shape([[-4, 0], [4, 0], [4, 5.6], [-4, 5.6]].map(([x, y]) => new THREE.Vector2(x, y)));
  back.holes.push(new THREE.Path([[0.9, 2.1], [0.9, 4.6], [3, 4.6], [3, 2.1]].map(([x, y]) => new THREE.Vector2(x, y))));
  put(group, new THREE.ExtrudeGeometry(back, { depth: 0.3, bevelEnabled: false }), wall, 0, 0, -4);
  put(group, box(0.3, 5.6, 7.7, 0.02), paint('#23a099'), -3.85, 2.8, 0.15);
  put(group, box(7.7, 0.35, 0.1, 0.02), rail, 0.15, 0.18, -3.66);
  put(group, box(0.1, 0.35, 7.7, 0.02), rail, -3.66, 0.18, 0.15);
  // Window onto the night
  const night = canvasMap(256, 300, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 300); f.addColorStop(0, '#1c1c54'); f.addColorStop(1, '#5b3a86'); g.fillStyle = f; g.fillRect(0, 0, 256, 300);
    g.fillStyle = '#fff3c9'; g.beginPath(); g.arc(178, 78, 30, 0, 7); g.fill(); g.fillStyle = '#242062'; g.beginPath(); g.arc(164, 70, 27, 0, 7); g.fill();
    g.fillStyle = '#fff'; for (const [x, y] of [[40, 50], [90, 100], [60, 150], [220, 140], [120, 40], [30, 110]]) g.fillRect(x, y, 4, 4);
    g.fillStyle = '#2a1747'; for (const [x, w, h] of [[0, 70, 90], [64, 50, 60], [110, 70, 110], [176, 80, 74]]) g.fillRect(x, 300 - h, w, h);
    g.fillStyle = '#ffcf66'; for (const [x, y] of [[20, 240], [44, 262], [132, 214], [152, 240], [200, 250], [226, 262]]) g.fillRect(x, y, 10, 12);
  });
  const pane = put(group, new THREE.PlaneGeometry(2.2, 2.6), new THREE.MeshBasicMaterial({ map: night }), 1.95, 3.35, -3.92);
  pane.castShadow = false;
  for (const [x, y, w, h] of [[1.95, 4.66, 2.5, 0.16], [1.95, 2.04, 2.7, 0.18], [0.84, 3.35, 0.16, 2.6], [3.06, 3.35, 0.16, 2.6], [1.95, 3.35, 0.08, 2.5], [1.95, 3.5, 2.1, 0.08]]) put(group, box(w, h, 0.24, 0.02), rail, x, y, -3.68);
  for (const [z, y, w, h, color] of [[-1.5, 3.7, 1.1, 1.35, '#ffbf2e'], [0, 3.5, 0.9, 0.9, '#f4628c'], [1.35, 3.8, 1, 1.25, '#fff7ea']] as const) {
    put(group, box(0.1, h, w, 0.02), wood, -3.64, y, z);
    put(group, box(0.06, h - 0.22, w - 0.22, 0.01), paint(color), -3.6, y, z);
  }
  // Rug, armchair, lamp
  put(group, rod(2.9, 2.9, 0.05, 48), paint('#d8386a'), 0.5, 0.04, 0.5);
  put(group, rod(2.5, 2.5, 0.06, 48), paint('#f58aa8'), 0.5, 0.05, 0.5);
  put(group, rod(2.2, 2.2, 0.07, 48), paint('#d8386a'), 0.5, 0.06, 0.5);
  const chair = new THREE.Group(), cloth = paint('#f4a11e'), seam = paint('#e08a10');
  put(chair, box(1.9, 0.6, 1.8, 0.16), cloth, 0, 0.62, 0); put(chair, box(1.5, 0.34, 1.5, 0.15), seam, 0, 1, 0.1);
  put(chair, box(1.9, 1.9, 0.5, 0.2), cloth, 0, 1.35, -0.8, [-0.12, 0, 0]);
  for (const s of [-1, 1]) { put(chair, box(0.42, 0.95, 1.8, 0.18), cloth, s * 0.95, 0.95, 0); for (const z of [-0.6, 0.6]) put(chair, rod(0.07, 0.05, 0.4, 8), wood, s * 0.8, 0.2, z); }
  chair.position.set(-2.2, 0, -2); chair.rotation.y = 0.65; group.add(chair);
  put(group, rod(0.42, 0.5, 0.1), wood, 0.2, 0.06, -3); put(group, rod(0.05, 0.05, 3.3, 10), wood, 0.2, 1.7, -3);
  const shade = put(group, rod(0.42, 0.78, 0.8, 28), paint('#ffe2a0', { emissive: '#ffc34d', emissiveIntensity: 0.55 }), 0.2, 3.5, -3);
  shade.castShadow = false;
  // Pot plant
  put(group, rod(0.42, 0.3, 0.7), paint('#c4492f'), 3.2, 0.36, -3);
  for (let i = 0; i < 9; i++) { const a = i * 2.4; put(group, new THREE.SphereGeometry(0.3, 10, 8).scale(0.34, 1.9, 0.14), paint(i % 2 ? '#2f8f4e' : '#46a85f'), 3.2 + Math.cos(a) * 0.22, 1.15 + (i % 3) * 0.16, -3 + Math.sin(a) * 0.22, [Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.5]); }

  // The table, with a cloth hung over it
  const tx = 1, tz = 0.9;
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(group, rod(0.1, 0.07, 1.6, 10), wood, tx + x * 0.95, 0.8, tz + z * 0.75);
  put(group, box(2.7, 0.18, 2.2, 0.06), wood, tx, 1.66, tz);
  put(group, box(1.7, 0.04, 2.3, 0.02), rail, tx, 1.77, tz);
  put(group, box(1.7, 0.6, 0.04, 0.02), rail, tx, 1.5, tz + 1.13);
  for (let i = 0; i < 6; i++) put(group, rod(0.14, 0.14, 0.04, 18), rail, tx - 0.71 + i * 0.284, 1.2, tz + 1.13, [Math.PI / 2, 0, 0]);

  // The telephone, larger than life
  const phone = new THREE.Group(), red = paint('#e0342b', { roughness: 0.28 }), deep = paint('#b3211c', { roughness: 0.35 });
  const side = new THREE.Shape();
  side.moveTo(-0.85, 0); side.lineTo(0.9, 0); side.quadraticCurveTo(0.98, 0.12, 0.85, 0.28); side.lineTo(0.05, 1); side.quadraticCurveTo(-0.1, 1.1, -0.4, 1.06); side.quadraticCurveTo(-0.62, 0.98, -0.72, 0.6); side.closePath();
  put(phone, new THREE.ExtrudeGeometry(side, { depth: 1.5, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -0.75).rotateY(-Math.PI / 2), red, 0, 0.1, 0);
  const tilt = Math.atan2(0.8, 0.72);
  const plate = new THREE.Group();
  plate.position.set(0, 0.79, 0.52); plate.rotation.x = tilt - 0.12; phone.add(plate);
  put(plate, rod(0.56, 0.6, 0.1, 40), deep, 0, 0.03, 0);
  const num = put(plate, new THREE.CircleGeometry(0.52, 40), new THREE.MeshStandardMaterial({ map: dial(), roughness: 0.4 }), 0, 0.09, 0, [-Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) put(phone, box(0.16, 0.34, 0.5, 0.06), deep, s * 0.55, 1.27, -0.25);
  phone.position.set(tx, 1.8, tz - 0.05); phone.scale.setScalar(1.15); group.add(phone);

  const set = new THREE.Group();
  put(set, new THREE.CapsuleGeometry(0.15, 1.25, 6, 18), red, 0, 0.22, 0, [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) { put(set, rod(0.2, 0.34, 0.3, 24), red, s * 0.8, 0.06, 0); put(set, rod(0.34, 0.3, 0.1, 24), deep, s * 0.8, -0.13, 0); }
  group.add(set); bakePart(set);
  set.scale.setScalar(1.15);
  const rest = new THREE.Vector3(tx, 1.8 + 1.5 * 1.15, tz - 0.05 - 0.25 * 1.15);

  // Rings of sound
  const waves = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1.25 + i * 0.42, 0.055, 8, 40, 1.1), glow('#ffd23e'));
    m.rotation.z = Math.PI / 2 - 0.55; m.position.copy(rest); m.position.y -= 0.2; group.add(m);
    return m;
  });
  const cord = put(group, new THREE.BufferGeometry(), deep);
  bakePart(phone);
  bake(group, [set, phone, cord, pane, num, ...waves]);

  let state = 0, lift = 0, lamp = 0, held = -1;
  const pos = new THREE.Vector3(), from = new THREE.Vector3(tx - 0.95, 2.05, tz - 0.2);
  const place = (time: number) => {
    const beat = time % 2.2, ring = state === 0 && beat < 1.3 ? 1 : 0;
    pos.copy(rest); pos.x -= lift * 0.35; pos.y += lift * 1.25 + (lift > 0.5 ? Math.sin(time * 2) * 0.05 : 0) + ring * Math.abs(Math.sin(time * 34)) * 0.07;
    set.position.copy(pos);
    set.rotation.set(lift * 0.25, 0, lift * 0.42 + ring * Math.sin(time * 41) * 0.035);
    phone.rotation.z = ring * Math.sin(time * 47) * 0.012;
    waves.forEach((m, i) => { m.visible = ring > 0 && beat > i * 0.13; m.scale.setScalar(1 + ((time * 3 + i) % 1) * 0.04); });
    if (Math.abs(lift - held) > 0.004) { // the cord is only rebuilt while the handset moves
      held = lift;
      const end = new THREE.Vector3(-0.92, 0, 0).applyEuler(set.rotation).multiplyScalar(1.15).add(pos), pts: THREE.Vector3[] = [], n = 150;
      const a = from, b = new THREE.Vector3((from.x + end.x) / 2 - 0.75, 1.98, tz + 0.35);
      const path = new THREE.CatmullRomCurve3([a, b, end]);
      for (let i = 0; i <= n; i++) { const t = i / n, p = path.getPoint(t), k = t * 75; pts.push(p.add(new THREE.Vector3(Math.cos(k) * 0.07, Math.sin(k) * 0.07, Math.sin(k) * 0.04))); }
      cord.geometry.dispose(); cord.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 450, 0.03, 5);
    }
  };
  place(0);
  return {
    group, turn: -0.62,
    set(v) { state = v; },
    update(dt, time) {
      lift = follow(lift, state === 1 ? 1 : 0, state === 1 ? 7 : 16, dt);
      lamp = follow(lamp, state === 1 ? 0.15 : 0.55, 5, dt);
      (shade.material as THREE.MeshStandardMaterial).emissiveIntensity = lamp;
      place(time);
    },
  };
}
