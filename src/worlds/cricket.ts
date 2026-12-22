// Gullycast: cricket in a lane between two houses, with the score chalked on the wall. set(n) bowls ball n of the over.
import * as THREE from 'three';
import { bake, bakePart, box, canvasMap, clamp, paint, put, rod, scatter, type Spot, type World } from './kit';
import { OVER, score } from '../over';

const X = 0.6; // the line of the pitch
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
// One flight of the ball: from, bend, to, seconds
type Leg = [THREE.Vector3, THREE.Vector3, THREE.Vector3, number];
const RELEASE = v(X, 1.05, 2.7), BOUNCE = v(X, 0.14, -0.4), HIT = v(X + 0.45, 0.5, -1.9), STUMPS = v(X, 0.55, -2.5);
const run: Record<number, Leg[]> = {
  0: [[HIT, v(X + 0.3, 0.45, -1.7), v(X + 0.3, 0.14, -1.25), 0.55]],
  1: [[HIT, v(2.1, 0.3, -0.9), v(3.1, 0.14, 0.7), 0.9]],
  2: [[HIT, v(-1, 0.3, -0.7), v(-2.7, 0.14, 1.5), 0.95]],
  4: [[HIT, v(2.6, 0.2, 0), v(4.7, 0.14, 2.7), 0.8]],
  6: [[HIT, v(2.2, 7, 2), v(5, 1.6, 7), 1.25]],
  7: [[STUMPS, v(X + 0.15, 0.6, -2.9), v(X + 0.35, 0.14, -3.3), 0.45]],
};

function board() {
  const tex = canvasMap(512, 296, () => {}), c = tex.image as HTMLCanvasElement, g = c.getContext('2d')!;
  const draw = (n: number) => {
    const s = score(n);
    g.fillStyle = '#23312b'; g.fillRect(0, 0, 512, 296);
    g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 40; i++) g.fillRect((i * 97) % 512, (i * 53) % 296, 60, 3);
    g.fillStyle = '#f6f1e2'; g.textBaseline = 'alphabetic';
    g.font = '700 34px sans-serif'; g.textAlign = 'left'; g.fillText('GULLY XI', 30, 52);
    g.textAlign = 'right'; g.fillText(`${s.overs} ov`, 482, 52);
    g.textAlign = 'center'; g.font = '700 118px sans-serif'; g.fillText(`${s.runs}/${s.wickets}`, 256, 178);
    for (let i = 0; i < 6; i++) {
      const x = 76 + i * 72, r = i < s.inOver ? OVER[i] : -1;
      g.beginPath(); g.arc(x, 238, 26, 0, 7);
      g.fillStyle = r === 7 ? '#e0453a' : r >= 4 ? '#ffbf2e' : r >= 0 ? '#f6f1e2' : 'rgba(246,241,226,.16)'; g.fill();
      if (r >= 0) { g.fillStyle = '#23312b'; g.font = '700 30px sans-serif'; g.fillText(r === 7 ? 'W' : r ? String(r) : '•', x, 249); }
    }
    tex.needsUpdate = true;
  };
  draw(0);
  return { tex, draw };
}

export function cricket(): World {
  const group = new THREE.Group(), white = paint('#fff7ea'), wood = paint('#e8c27e'), dark = paint('#7a4a2c');
  // The lane: packed earth, a house behind and a house on the left
  put(group, box(8, 0.5, 8, 0.06), paint('#8a5a3c'), 0, -0.3, 0);
  put(group, box(7.9, 0.06, 7.9, 0.02), paint('#d9c29a'), 0, -0.04, 0);
  const back = paint('#f29a3a'), left = paint('#4f93d6'), trim = paint('#fff1dd');
  put(group, box(8, 4.4, 0.4, 0.04), back, 0, 2.2, -3.8);
  put(group, box(8.1, 0.22, 0.6, 0.04), trim, 0, 4.45, -3.75);
  put(group, box(0.4, 3.4, 7.6, 0.04), left, -3.8, 1.7, 0.2);
  put(group, box(0.6, 0.2, 7.7, 0.04), trim, -3.75, 3.45, 0.2);
  // Door, window and the water tank on the roof
  put(group, box(1.3, 2.4, 0.14, 0.03), paint('#1f8a83'), -2.5, 1.2, -3.56);
  put(group, box(1.5, 0.16, 0.2, 0.02), trim, -2.5, 2.5, -3.54);
  for (const s of [-1, 1]) put(group, box(0.52, 1.1, 0.08, 0.02), paint('#1f8a83'), 2.75 + s * 0.6, 3.05, -3.55);
  put(group, box(0.7, 1.1, 0.06, 0.02), paint('#33213a'), 2.75, 3.05, -3.58);
  put(group, rod(0.55, 0.55, 0.9, 24), paint('#2c2c34', { roughness: 0.5 }), 2.9, 5.0, -3.85);
  put(group, rod(0.18, 0.18, 0.14, 16), paint('#2c2c34'), 2.9, 5.5, -3.85);
  // A plant on the left house, and its doorstep
  put(group, box(0.5, 0.34, 1.6, 0.04), trim, -3.35, 0.15, 1.5);
  put(group, box(0.14, 2.2, 1.2, 0.03), paint('#e0453a'), -3.56, 1.42, 1.5);
  put(group, box(0.2, 0.16, 1.4, 0.02), trim, -3.54, 2.6, 1.5);
  for (const [z, h] of [[-0.6, 0.5], [-1.2, 0.42]]) {
    put(group, rod(0.24, 0.17, h), paint('#c4492f'), -3.3, h / 2, z);
    for (let i = 0; i < 6; i++) { const a = i * 2.4; put(group, new THREE.SphereGeometry(0.2, 8, 6).scale(0.4, 1.6, 0.2), paint(i % 2 ? '#2f8f4e' : '#46a85f'), -3.3 + Math.cos(a) * 0.1, h + 0.25 + (i % 3) * 0.08, z + Math.sin(a) * 0.1, [Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.5]); }
  }

  // Bunting across the lane
  const a = v(-3.6, 3.55, 2.8), b = v(-1.3, 4.45, -3.6), sag = v(-2.4, 2.9, -0.3), line = new THREE.QuadraticBezierCurve3(a, sag, b);
  put(group, new THREE.TubeGeometry(line, 40, 0.015, 4), paint('#5a3a2a'), 0, 0, 0).castShadow = false;
  const flag = new THREE.BufferGeometry().setFromPoints([v(-0.17, 0, 0), v(0.17, 0, 0), v(0, -0.42, 0)]);
  flag.computeVertexNormals();
  const flags = ['#ffbf2e', '#f4628c', '#1f8a83', '#fff7ea'];
  for (let i = 1; i < 11; i++) {
    const t = i / 11, at = line.getPoint(t), dir = line.getTangent(t);
    put(group, flag, paint(flags[i % 4], { side: THREE.DoubleSide }), at.x, at.y, at.z, [0, Math.atan2(-dir.z, dir.x), 0]);
  }

  // The pitch, chalked on the lane
  put(group, box(1.5, 0.04, 6.4, 0.01), paint('#efe0bd'), X, 0.01, 0);
  const lines: Spot[] = [];
  for (const z of [-2.2, 2.3]) lines.push([X, 0.04, z, 1]);
  scatter(group, box(1.5, 0.01, 0.05, 0.004), white, lines);
  // The crate the bowler runs in from
  const crate = paint('#e0453a');
  put(group, box(0.9, 0.62, 0.62, 0.05), crate, X + 1.3, 0.31, 3.2);
  put(group, box(0.7, 0.2, 0.66, 0.02), paint('#b8312a'), X + 1.3, 0.38, 3.2);

  // Stumps and bails, which fall over on a wicket
  const stumps = new THREE.Group(), bails: THREE.Mesh[] = [];
  for (const dx of [-0.17, 0, 0.17]) put(stumps, rod(0.065, 0.065, 1.3, 10), wood, dx, 0.65, 0);
  stumps.position.set(X, 0, -2.6); group.add(stumps);
  const bailAt = [v(X - 0.085, 1.33, -2.6), v(X + 0.085, 1.33, -2.6)];
  for (const p of bailAt) { const b = put(group, box(0.19, 0.06, 0.06, 0.02), wood, p.x, p.y, p.z); bails.push(b); }
  bakePart(stumps);

  // The bat, held at the crease by nobody in particular
  const bat = new THREE.Group();
  put(bat, rod(0.06, 0.06, 0.58, 10), paint('#d43c3c', { roughness: 0.6 }), 0, -0.29, 0);
  put(bat, box(0.32, 1.12, 0.11, 0.04), paint('#f0d49a', { roughness: 0.55 }), 0, -1.14, 0);
  bat.position.set(X + 0.75, 1.78, -2.1); group.add(bat);
  bakePart(bat);

  const ball = put(group, new THREE.SphereGeometry(0.16, 20, 14), paint('#c8202c', { roughness: 0.35 }));
  const { tex, draw } = board();
  put(group, box(2.7, 1.66, 0.1, 0.03), dark, 0.3, 2.95, -3.58);
  const slate = put(group, new THREE.PlaneGeometry(2.5, 1.45), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), 0.3, 2.95, -3.52);
  slate.castShadow = false;
  bake(group, [stumps, ...bails, bat, ball, slate]);

  let bowled = 0, start = -1, clock = 0;
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  const along = ([a, b, c]: Leg, t: number) => p.copy(a).multiplyScalar((1 - t) * (1 - t)).add(q.copy(b).multiplyScalar(2 * t * (1 - t))).addScaledVector(c, t * t);

  function legsFor(r: number): Leg[] {
    const toBat: Leg = r === 7 ? [BOUNCE, v(X, 0.55, -1.5), STUMPS, 0.3] : [BOUNCE, v(X + 0.08, 0.5, -1.3), HIT, 0.27];
    return [[RELEASE, v(X, 1.15, 1.2), BOUNCE, 0.45], toBat, ...run[r]];
  }
  const outcome = () => (bowled ? OVER[(bowled - 1) % 6] : 0);

  function place(t: number) { // t: seconds since the ball was let go; Infinity once it has come to rest
    const r = outcome(), legs = legsFor(r), hitAt = legs[0][3] + legs[1][3];
    if (!bowled) { ball.position.set(X + 1.3, 0.76, 3.2); ball.visible = true; }
    else {
      let left = t, i = 0;
      while (i < legs.length - 1 && left > legs[i][3]) { left -= legs[i][3]; i++; }
      ball.position.copy(along(legs[i], clamp(left / legs[i][3])));
      ball.visible = !((r === 4 || r === 6) && t > hitAt + legs[2][3] - 0.02);
    }
    // Bat: comes through for a shot, early and past the ball for a wicket
    const lift = bowled ? clamp((t - (hitAt - (r === 7 ? 0.5 : 0.16))) / 0.16) * (1 - clamp((t - hitAt - 1.1) / 0.6)) : 0;
    const reach = r === 6 ? 1.5 : r === 4 ? 1.2 : r === 0 ? 0.45 : 0.9, side = r === 2 ? -0.7 : r === 0 ? 0 : 0.6;
    bat.rotation.set(-0.25 + lift * reach, lift * side, 0.12);
    // Wicket: stumps lean back and the bails fly
    const k = bowled && r === 7 ? clamp((t - hitAt) / 0.18) : 0;
    stumps.rotation.set(-0.55 * k, 0, 0.18 * k);
    bails.forEach((b, j) => {
      const s = Math.max(0, t - hitAt), home = bailAt[j];
      if (!k) { b.position.copy(home); b.rotation.set(0, 0, 0); return; }
      const up = Math.max(0.03 - home.y, 2.6 * s - 4.9 * s * s);
      b.position.set(home.x + (j ? 0.5 : -0.45) * Math.min(s, 0.6), home.y + up, home.z - 0.9 * Math.min(s, 0.6));
      const spin = Math.min(s, 0.62);
      b.rotation.set(spin * 9, 0, spin * (j ? -7 : 7));
    });
    return hitAt;
  }
  place(Infinity);

  let shown = 0;
  return {
    group, turn: -0.58,
    set(n) {
      if (n === bowled) return;
      bowled = n; start = -1;
    },
    update(dt, time) {
      clock += dt;
      if (bowled && start < 0) start = time === 0 ? -Infinity : clock; // reduced motion: straight to where the ball ends up
      const t = start === -Infinity ? Infinity : clock - start, hitAt = place(t);
      if (shown !== bowled && t > hitAt + 0.25) { shown = bowled; draw(bowled); }
    },
  };
}
