// Shared materials, shapes and helpers, so every world looks made by the same hand.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface World {
  group: THREE.Group;
  turn: number; // resting angle
  update(dt: number, time: number): void;
  set(value: number): void;
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const follow = (v: number, to: number, rate: number, dt: number) => v + (to - v) * (1 - Math.exp(-rate * dt));

export function random(seed: number) { // the same scatter on every visit
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const paints = new Map<string, THREE.MeshStandardMaterial>();
export function paint(color: string, more: THREE.MeshStandardMaterialParameters = {}) {
  const key = color + JSON.stringify(more);
  let m = paints.get(key);
  if (!m) paints.set(key, (m = new THREE.MeshStandardMaterial({ color, roughness: 0.82, ...more })));
  return m;
}
export const glow = (color: string) => paint(color, { emissive: color, emissiveIntensity: 0.75 });

export const box = (w: number, h: number, d: number, r = 0.04) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const rod = (top: number, bottom: number, h: number, sides = 20) => new THREE.CylinderGeometry(top, bottom, h, sides);

export function put(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, turn: [number, number, number] = [0, 0, 0]) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.rotation.set(...turn);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Many copies of one shape in one draw call. Each spot is x, y, z, and optionally scale, turn about y and colour. */
export type Spot = [number, number, number, number?, number?, string?];
export function scatter(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, spots: Spot[]) {
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length), o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach(([x, y, z, s = 1, r = 0, color], i) => {
    o.position.set(x, y, z); o.rotation.y = r; o.scale.setScalar(s); o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    if (color) mesh.setColorAt(i, c.set(color));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Joins the still parts of a group into one mesh per material. Groups in `moving` are left as they are. */
export function bake(group: THREE.Group, moving: THREE.Object3D[] = []) {
  group.updateMatrixWorld(true);
  const bins = new Map<THREE.Material, THREE.Mesh[]>();
  const walk = (o: THREE.Object3D) => {
    if (moving.includes(o)) return;
    const m = o as THREE.Mesh;
    if (m.isMesh && !(o as THREE.InstancedMesh).isInstancedMesh && m.castShadow) {
      const list = bins.get(m.material as THREE.Material) ?? [];
      list.push(m); bins.set(m.material as THREE.Material, list);
    }
    o.children.forEach(walk);
  };
  walk(group);
  for (const [material, meshes] of bins) {
    const mapped = Boolean((material as THREE.MeshStandardMaterial).map);
    const parts = meshes.map((m) => {
      const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld);
      for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && !(mapped && name === 'uv')) g.deleteAttribute(name);
      return g;
    });
    const joined = mergeGeometries(parts);
    if (!joined) continue;
    meshes.forEach((m) => { m.removeFromParent(); m.geometry.dispose(); });
    put(group, joined, material);
  }
}

/** The same for a part that moves: joined around its own origin, then put back. */
export function bakePart(part: THREE.Group) {
  const parent = part.parent, at = part.position.clone(), turn = part.quaternion.clone(), size = part.scale.clone();
  part.removeFromParent();
  part.position.set(0, 0, 0); part.quaternion.identity(); part.scale.setScalar(1);
  bake(part);
  part.position.copy(at); part.quaternion.copy(turn); part.scale.copy(size);
  parent?.add(part);
}

export function canvasMap(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A soft round tree on a trunk. */
export function tree(parent: THREE.Object3D, x: number, z: number, s = 1, leaf = '#2f8a4f') {
  const g = new THREE.Group();
  g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  put(g, rod(0.07, 0.11, 0.9, 8), paint('#7a4a2c'), 0, 0.45, 0);
  const crown = new THREE.IcosahedronGeometry(0.55, 2);
  for (const [a, b, c, r] of [[0, 1.3, 0, 1], [0.38, 1.1, 0.12, 0.66], [-0.34, 1.12, 0.16, 0.7], [0.04, 1.12, -0.34, 0.7]]) put(g, crown, paint(leaf), a, b, c).scale.setScalar(r);
}
