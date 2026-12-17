// One renderer for the whole page. Every [data-world] element in the HTML is a slot, and each world
// is drawn into whichever of its slots is nearest the middle of the window, so CSS decides the layout.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clamp, follow, smooth, type World } from './worlds/kit';
import { doorstep } from './worlds/doorstep';
import { water } from './worlds/water';
import { ice } from './worlds/ice';
import { call } from './worlds/call';

const TALL = 10, TILT = 0.44, FOV = 16; // window height in world units, how far we look down, lens
const makers = { doorstep, water, ice, call };
export type Name = keyof typeof makers;

interface Slot { el: HTMLElement; role: string; born: number }
interface Actor {
  name: Name; world: World; holder: THREE.Group; tilt: THREE.Group; spin: THREE.Group; slots: Slot[];
  fit: THREE.Vector2; mid: THREE.Vector2; drag: number; dragTo: number; seen: boolean; at: Slot | null;
}

export function createStage(canvas: HTMLCanvasElement, calm: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.04;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 1, 90);
  camera.position.z = TALL / 2 / Math.tan((FOV / 2) * (Math.PI / 180));
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight('#fff6ea', '#a06a5a', 1.15));
  const sun = new THREE.DirectionalLight('#fff0d8', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
  scene.add(sun, sun.target);

  const soft = softPatch();
  const actors: Actor[] = (Object.keys(makers) as Name[]).map((name) => {
    const world = makers[name](), holder = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group();
    holder.add(tilt); tilt.add(spin); spin.add(world.group);
    tilt.rotation.x = TILT; spin.rotation.y = world.turn;
    world.update(0, 0);
    holder.updateMatrixWorld(true);
    const seenBox = new THREE.Box3().setFromObject(holder, true), size = seenBox.getSize(new THREE.Vector3()), c = seenBox.getCenter(new THREE.Vector3());
    // What it stands on: a floor that only shows shadow, and a soft dark patch where it meets the page
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: '#2b0f1c', opacity: 0.26 }));
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 13.5), soft);
    for (const m of [ground, patch]) { m.rotation.x = -Math.PI / 2; m.position.y = floorOf(name); m.renderOrder = -1; world.group.add(m); }
    ground.receiveShadow = true; patch.position.y += 0.01;
    holder.visible = false; scene.add(holder);
    const slots = [...document.querySelectorAll<HTMLElement>(`[data-world="${name}"]`)].map((el) => ({ el, role: el.dataset.role ?? '', born: -1 }));
    const actor: Actor = { name, world, holder, tilt, spin, slots: slots.filter((s) => !calm || s.role === 'chapter'), fit: new THREE.Vector2(size.x, size.y), mid: new THREE.Vector2(c.x, c.y), drag: 0, dragTo: 0, seen: false, at: null };
    slots.filter((s) => s.role === 'chapter').forEach((s) => grab(s.el, actor));
    return actor;
  });

  let vw = 0, vh = 0, ratio = 1, quality = 1, frame = 0, last = 0, time = 0, cleared = false, slow = 0, count = 0;
  let aimX = 0, aimY = 0, px = 0, py = 0;
  const held = new Set<Name>(), onHold: ((name: Name) => void)[] = [];

  function resize() {
    vw = canvas.clientWidth; vh = canvas.clientHeight;
    if (!vw || !vh) return;
    ratio = Math.min(devicePixelRatio, vw < 900 ? 1.6 : 1.75) * quality;
    renderer.setPixelRatio(ratio);
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    cleared = false;
    wake();
  }

  function grab(el: HTMLElement, actor: Actor) { // drag sideways to turn a world; it turns back by itself
    let id = -1, start = 0;
    el.addEventListener('pointerdown', (e) => { id = e.pointerId; start = e.clientX - actor.drag * 220; el.setPointerCapture(id); });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === id) { actor.dragTo = clamp((e.clientX - start) / 220, -1.3, 1.3); wake(); } });
    const drop = (e: PointerEvent) => { if (e.pointerId === id) { id = -1; actor.dragTo = 0; wake(); } };
    el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
  }

  const area = new THREE.Vector4();
  function pose(a: Actor, index: number, dt: number) {
    // Rectangle for this world, in CSS pixels
    const rects = a.slots.map((s) => s.el.getBoundingClientRect());
    if (!rects.length) { a.holder.visible = a.seen = false; return; }
    let pick = 0, best = Infinity;
    rects.forEach((r, i) => { const d = Math.abs(r.top + r.height / 2 - vh / 2); if (r.height && d < best) { best = d; pick = i; } });
    let { left: x, top: y, width: w, height: h } = rects[pick], slot = a.slots[pick];
    if (index === 0 && !calm) { // the first world walks from the opening line-up into its own section
      const hero = a.slots.findIndex((s) => s.role === 'hero'), own = a.slots.findIndex((s) => s.role === 'chapter');
      const section = a.slots[own].el.closest('section')!.getBoundingClientRect();
      if (hero >= 0 && section.top > 0) {
        const t = smooth(clamp(1 - section.top / a.slots[hero].el.closest('section')!.offsetHeight)), p = rects[hero], q = rects[own];
        x = p.left + (q.left - p.left) * t; y = p.top + (q.top - p.top) * t; w = p.width + (q.width - p.width) * t; h = p.height + (q.height - p.height) * t;
        slot = a.slots[hero];
      }
    }
    const shown = w > 0 && y < vh + 60 && y + h > -60;
    a.holder.visible = shown; a.seen = shown;
    if (!shown) return;
    if (slot.role === 'chapter' && Math.abs(y + h / 2 - vh / 2) < vh * 0.2 && !held.has(a.name)) { held.add(a.name); onHold.forEach((f) => f(a.name)); }
    const u = TALL / vh;
    let s = Math.min(w / a.fit.x, h / a.fit.y) * u, drop = 0;
    if (slot.role !== 'chapter') { // set down one after another, the first time the line-up is seen
      if (slot.born < 0 && y < vh * 0.82) slot.born = time + index * 0.11 + (slot.role === 'hero' ? 0.1 : 0);
      const t = slot.born < 0 ? 0 : clamp((time - slot.born) / 0.75);
      s *= 0.55 + 0.45 * backOut(t); drop = (1 - bounce(t)) * 3.2;
      a.holder.visible = t > 0;
    }
    a.holder.scale.setScalar(s);
    a.holder.position.set((x + w / 2 - vw / 2) * u - a.mid.x * s, -(y + h - vh / 2) * u + (a.fit.y / 2 - a.mid.y) * s + drop, 0);
    a.drag = follow(a.drag, a.dragTo, a.dragTo ? 16 : 5, dt);
    const passing = calm ? 0 : clamp((y + h / 2 - vh / 2) / vh, -1, 1);
    a.spin.rotation.y = a.world.turn + a.drag + px * 0.2 + passing * 0.5;
    a.tilt.rotation.x = TILT + py * 0.06;
    const cx = (x + w / 2 - vw / 2) * u, cy = -(y + h / 2 - vh / 2) * u, hw = (a.fit.x * s) / 2 + 1, hh = (a.fit.y * s) / 2 + 1;
    area.set(Math.min(area.x, cx - hw), Math.max(area.y, cx + hw), Math.min(area.z, cy - hh), Math.max(area.w, cy + hh));
    a.world.update(dt, calm ? 0 : time);
  }

  function draw(now: number) {
    frame = 0;
    const gap = now - last, dt = clamp(gap / 1000 || 0.016, 0.001, 0.05);
    last = now; time += dt;
    px = follow(px, aimX, 5, dt); py = follow(py, aimY, 5, dt);
    area.set(Infinity, -Infinity, Infinity, -Infinity);
    actors.forEach((a, i) => pose(a, i, dt));
    const any = actors.some((a) => a.seen);
    if (any) {
      // Fit the shadow to what is on screen
      const mx = (area.x + area.y) / 2, my = (area.z + area.w) / 2, reach = Math.max(area.y - area.x, area.w - area.z) / 2 + 0.6, cam = sun.shadow.camera;
      sun.target.position.set(mx, my, 0); sun.position.set(mx - 7, my + 11, 13);
      cam.left = cam.bottom = -reach; cam.right = cam.top = reach; cam.near = 1; cam.far = 40; cam.updateProjectionMatrix();
      renderer.render(scene, camera); cleared = false;
      if (gap < 200 && ++count > 30) { slow += gap; if (count === 90) { if (slow / 60 > 23 && quality > 0.6) { quality *= 0.8; resize(); } slow = count = 0; } }
    } else if (!cleared) { renderer.clear(); cleared = true; }
    if (any && !document.hidden) wake();
  }
  function wake() { if (!frame && !document.hidden) frame = requestAnimationFrame(draw); }

  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); });
  if (!calm && matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { aimX = (e.clientX / innerWidth) * 2 - 1; aimY = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  resize();

  return {
    set(name: Name, value: number) { actors.find((a) => a.name === name)?.world.set(value); wake(); },
    onHold(f: (name: Name) => void) { onHold.push(f); },
  };
}

const floorOf = (name: Name) => ({ doorstep: -1.07, water: -6.41, ice: -1.72, call: -0.56 })[name];
const backOut = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const bounce = (t: number) => (t < 0.55 ? (t / 0.55) ** 2 : 1 - 0.12 * Math.sin(((t - 0.55) / 0.45) * Math.PI) * (1 - (t - 0.55) / 0.9));

function softPatch() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.shadowColor = 'rgba(43,15,28,.6)'; g.shadowBlur = 44; g.shadowOffsetX = 512;
  g.fillRect(-512 + 60, 60, 136, 136);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false });
}
