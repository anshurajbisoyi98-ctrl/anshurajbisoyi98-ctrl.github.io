// Aurora: a sheet of sea ice broken into floes, and the cheapest way across it worked out on the spot.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bakePart, box, canvasMap, follow, paint, put, random, rod, scatter, type World } from './kit';

type P = [number, number];
const HALF = 4.2, GRID = 9;

function sheet(seed: number) {
  const r = random(seed), sites: P[] = [], step = (HALF * 2) / GRID;
  for (let z = 0; z < GRID; z++) for (let x = 0; x < GRID; x++) sites.push([-HALF + (x + 0.5 + (r() - 0.5) * 0.85) * step, -HALF + (z + 0.5 + (r() - 0.5) * 0.85) * step]);
  // Each floe is the patch of sea nearest its own centre
  const cells = sites.map(([x, z], i) => {
    let poly: P[] = [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]], near: number[] = [-1, -1, -1, -1];
    sites.forEach(([a, b], j) => {
      if (i === j || Math.hypot(a - x, b - z) > step * 3.2) return;
      const nx = a - x, nz = b - z, d = (a * a + b * b - x * x - z * z) / 2, out: P[] = [], who: number[] = [];
      poly.forEach((p, k) => {
        const n = poly[(k + 1) % poly.length], s = p[0] * nx + p[1] * nz - d, t = n[0] * nx + n[1] * nz - d;
        if (s <= 0) { out.push(p); who.push(near[k]); }
        if (s * t < 0) { const u = s / (s - t); out.push([p[0] + (n[0] - p[0]) * u, p[1] + (n[1] - p[1]) * u]); who.push(s <= 0 ? j : near[k]); }
      });
      poly = out; near = who;
    });
    return { poly, near: near.filter((n) => n >= 0) };
  });
  const lane = r() * 6;
  const thick = sites.map(([x, z]) => Math.max(0, 0.55 + Math.sin(x * 0.9 + lane) * 0.3 + Math.sin(z * 1.1 + lane * 1.7) * 0.28 + (r() - 0.5) * 0.7));
  // Dijkstra over the floes: distance, plus a steep price for thick ice
  const from = sites.reduce((m, s, i) => (s[0] - s[1] < sites[m][0] - sites[m][1] ? i : m), 0);
  const to = sites.reduce((m, s, i) => (s[0] - s[1] > sites[m][0] - sites[m][1] ? i : m), 0);
  const cost = sites.map(() => Infinity), prev = sites.map(() => -1), open = new Set(sites.keys());
  cost[from] = 0;
  while (open.size) {
    let at = -1;
    for (const i of open) if (at < 0 || cost[i] < cost[at]) at = i;
    open.delete(at);
    if (at === to) break;
    for (const j of cells[at].near) {
      const c = cost[at] + Math.hypot(sites[j][0] - sites[at][0], sites[j][1] - sites[at][1]) * (1 + thick[j] * 7);
      if (c < cost[j]) { cost[j] = c; prev[j] = at; }
    }
  }
  const route: number[] = [];
  for (let i = to; i >= 0; i = prev[i]) route.unshift(i);
  return { r, sites, cells, thick, route };
}

export function ice(): World {
  const group = new THREE.Group();
  // The sea as a cut block: a bright surface, and sides that darken with depth so the floes read as floating on it
  const deep = canvasMap(8, 128, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 128);
    f.addColorStop(0, '#7fd3f2'); f.addColorStop(0.06, '#2f9bd8'); f.addColorStop(0.55, '#1868ad'); f.addColorStop(1, '#0d3f7a');
    g.fillStyle = f; g.fillRect(0, 0, 8, 128);
  });
  const side = new THREE.MeshStandardMaterial({ map: deep, roughness: 0.3 });
  const water = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2, 1.4, HALF * 2), [side, side, paint('#2b93d1', { roughness: 0.16 }), side, side, side]);
  water.position.y = -0.72; water.receiveShadow = true; group.add(water);
  put(group, box(HALF * 2 + 0.08, 0.32, HALF * 2 + 0.08, 0.05), paint('#f3eadb'), 0, -1.56, 0);

  const snow = new THREE.MeshStandardMaterial({ roughness: 0.75, vertexColors: true, flatShading: true });
  const floes = put(group, new THREE.BufferGeometry(), snow);
  const dots = scatter(group, new THREE.SphereGeometry(0.055, 10, 8), paint('#ff6a3d', { emissive: '#ff4a1a', emissiveIntensity: 0.5 }), Array.from({ length: 80 }, () => [0, 0, 0] as [number, number, number]));
  dots.castShadow = false; dots.frustumCulled = false;

  // An icebreaker, bow towards +x
  const ship = new THREE.Group(), red = paint('#e23d2e', { roughness: 0.5 }), white = paint('#fff7ea'), dark = paint('#23202e');
  const hull = new THREE.Shape();
  hull.moveTo(-0.75, -0.26); hull.lineTo(0.35, -0.26); hull.quadraticCurveTo(0.75, -0.2, 0.98, 0); hull.quadraticCurveTo(0.75, 0.2, 0.35, 0.26); hull.lineTo(-0.75, 0.26); hull.closePath();
  put(ship, new THREE.ExtrudeGeometry(hull, { depth: 0.36, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }), red, 0, -0.06, 0, [-Math.PI / 2, 0, 0]);
  put(ship, box(0.62, 0.3, 0.42), white, -0.3, 0.48, 0);
  put(ship, box(0.4, 0.22, 0.46), white, -0.2, 0.72, 0);
  put(ship, box(0.42, 0.08, 0.48, 0.01), dark, -0.19, 0.75, 0);
  put(ship, rod(0.09, 0.1, 0.34, 14), paint('#ffbf2e'), -0.5, 0.78, 0);
  put(ship, rod(0.015, 0.015, 0.5, 6), dark, -0.1, 1.05, 0);
  put(ship, box(0.12, 0.1, 0.12), paint('#ffbf2e'), 0.35, 0.4, 0);
  group.add(ship); bakePart(ship); ship.scale.setScalar(1.12);

  const bird = mergeGeometries([new THREE.CapsuleGeometry(0.085, 0.14, 4, 10).translate(0, 0.16, 0), new THREE.SphereGeometry(0.07, 10, 8).translate(0, 0.34, 0)])!;
  const belly = new THREE.SphereGeometry(0.075, 10, 8).scale(0.9, 1.5, 0.6).translate(0, 0.17, 0.055);
  const beak = new THREE.ConeGeometry(0.022, 0.07, 6).rotateX(Math.PI / 2).translate(0, 0.34, 0.09);
  const none = Array.from({ length: 7 }, () => [0, 0, 0] as [number, number, number]);
  const birds = [scatter(group, bird, dark, none), scatter(group, belly, white, none), scatter(group, beak, paint('#ffa21e'), none)];

  let curve = new THREE.CatmullRomCurve3(), along = 0.2, sink = 0, next = -1;
  const o = new THREE.Object3D(), spot = new THREE.Vector3(), dir = new THREE.Vector3(), c = new THREE.Color();
  const build = (seed: number) => {
    const { r, sites, cells, thick, route } = sheet(seed), parts: THREE.BufferGeometry[] = [], perches: [number, number, number][] = [];
    cells.forEach(({ poly }, i) => {
      const lead = route.includes(i);
      if (!lead && thick[i] < 0.16) return; // open water
      const [x, z] = sites[i], bits = lead ? 3 : 1;
      for (let b = 0; b < bits; b++) {
        if (lead && r() < 0.45) continue; // broken by the ship
        const shrink = lead ? 0.2 + r() * 0.12 : 0.9, a = (b / bits) * 6.28 + i, off = lead ? 0.36 : 0, h = lead ? 0.05 : 0.1 + thick[i] * 0.36;
        const pts = poly.map(([px, pz]) => new THREE.Vector2(x + (px - x) * shrink + Math.cos(a) * off, -(z + (pz - z) * shrink + Math.sin(a) * off)));
        const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: h, bevelEnabled: !lead, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 1, steps: 1 }).rotateX(-Math.PI / 2);
        g.deleteAttribute('uv');
        c.set(lead ? '#d3eefb' : '#ffffff').lerp(new THREE.Color('#bfe2f5'), lead ? 0 : Math.max(0, 0.75 - thick[i]));
        const n = g.attributes.position.count, colors = new Float32Array(n * 3);
        for (let k = 0; k < n; k++) c.toArray(colors, k * 3);
        g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        parts.push(g);
      }
      if (!lead && thick[i] > 0.6 && Math.abs(x) < 3.4 && Math.abs(z) < 3.4) perches.push([x, 0.13 + thick[i] * 0.36, z]);
      if (!lead && thick[i] > 1.12 && r() < 0.7) { // ridges of piled-up ice
        const g = new THREE.ConeGeometry(0.34 + r() * 0.2, 0.7 + r() * 0.7, 5).toNonIndexed().rotateY(r() * 6).rotateZ((r() - 0.5) * 0.3).translate(x, 0.5 + thick[i] * 0.3, z);
        g.deleteAttribute('uv');
        g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
        parts.push(g); perches.pop();
      }
    });
    floes.geometry.dispose();
    floes.geometry = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!;
    const ends = route.map((i) => new THREE.Vector3(sites[i][0], 0.06, sites[i][1]));
    curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-HALF + 0.1, 0.06, HALF - 0.1), ...ends.slice(1, -1), new THREE.Vector3(HALF - 0.1, 0.06, -HALF + 0.1)], false, 'centripetal');
    for (let i = 0; i < 80; i++) { o.position.copy(curve.getPointAt(i / 79)); o.position.y = 0.1; o.scale.setScalar(1); o.rotation.set(0, 0, 0); o.updateMatrix(); dots.setMatrixAt(i, o.matrix); }
    dots.instanceMatrix.needsUpdate = true;
    perches.sort((a, b) => b[0] + b[2] - a[0] - a[2]);
    for (let i = 0; i < 7; i++) {
      const p = perches[i < 4 ? 0 : 2] ?? [0, -9, 0];
      o.position.set(p[0] + Math.cos(i * 2.2) * 0.24, p[1], p[2] + Math.sin(i * 2.2) * 0.22); o.rotation.set(0, 0.6 + Math.sin(i * 5) * 0.8, 0); o.scale.setScalar(1.15 + (i % 3) * 0.16); o.updateMatrix();
      birds.forEach((m) => m.setMatrixAt(i, o.matrix));
    }
    birds.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  };
  let shown = 3;
  build(shown);
  return {
    group, turn: -0.62,
    set(v) { if (v !== shown) next = v; },
    update(dt, time) {
      if (next >= 0) { sink = Math.min(1, sink + dt / 0.28); if (sink === 1) { build((shown = next)); next = -1; along = 0.05; } }
      else sink = follow(sink, 0, 5, dt);
      floes.position.y = -sink * 1.1 + Math.sin(time * 0.9) * 0.015;
      birds.forEach((m) => { m.position.y = floes.position.y; });
      dots.visible = sink < 0.2;
      along = (along + dt * 0.045) % 1;
      const u = 0.06 + along * 0.88;
      curve.getPointAt(u, spot); curve.getTangentAt(u, dir);
      const edge = Math.min(1, along / 0.05, (1 - along) / 0.05);
      ship.position.set(spot.x, 0.02 + Math.sin(time * 1.6) * 0.02, spot.z);
      ship.scale.setScalar(1.12 * Math.max(0.001, edge));
      ship.rotation.set(Math.sin(time * 1.1) * 0.03, Math.atan2(-dir.z, dir.x), 0);
    },
  };
}
