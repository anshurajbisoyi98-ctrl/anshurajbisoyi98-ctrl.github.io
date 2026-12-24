// One renderer for the whole page. Every [data-world] element in the HTML is a slot, and each world
// is drawn into every one of its slots that is on screen, clipped to the sheet the slot sits on. CSS decides the layout.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clamp, follow, type World } from './worlds/kit';
import { doorstep } from './worlds/doorstep';
import { water } from './worlds/water';
import { ward } from './worlds/ward';
import { call } from './worlds/call';
import { cricket } from './worlds/cricket';

const TALL = 10, TILT = 0.44, FOV = 16; // window height in world units, how far we look down, lens
const makers = { doorstep, cricket, ward, water, call };
export type Name = keyof typeof makers;

interface Slot { el: HTMLElement; role: string; born: number }
interface Actor {
  name: Name; world: World; holder: THREE.Group; tilt: THREE.Group; spin: THREE.Group; slots: Slot[];
  fit: THREE.Vector2; mid: THREE.Vector2; drag: number; dragTo: number;
}

export function createStage(canvas: HTMLCanvasElement, calm: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.autoClear = false; // cleared once a frame, then each sheet is drawn inside its own scissor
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
    const actor: Actor = { name, world, holder, tilt, spin, slots: slots.filter((s) => !calm || s.role === 'chapter'), fit: new THREE.Vector2(size.x, size.y), mid: new THREE.Vector2(c.x, c.y), drag: 0, dragTo: 0 };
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

  // A view is one world in one of its slots. Each view is clipped to the visible part of its own sheet (its section,
  // minus whatever the next sheet already covers), so a world never spills onto a neighbouring colour.
  interface View { a: Actor; slot: Slot; index: number; x: number; y: number; w: number; h: number }
  const sections = [...document.querySelectorAll<HTMLElement>('section')];
  const sheetOf = new Map<HTMLElement, [HTMLElement | null, HTMLElement | null]>(); // no section (the stills tool): the whole window
  actors.forEach((a) => a.slots.forEach((s) => { const own = s.el.closest<HTMLElement>('section'); sheetOf.set(s.el, [own, own && (sections[sections.indexOf(own) + 1] ?? null)]); }));

  function gather() {
    const groups = new Map<string, { clip: number[]; views: View[] }>();
    actors.forEach((a, index) => a.slots.forEach((slot) => {
      const r = slot.el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const [own, next] = sheetOf.get(slot.el)!, sec = own ? own.getBoundingClientRect() : { left: 0, top: 0, right: vw, bottom: vh };
      const l = Math.max(0, sec.left), rt = Math.min(vw, sec.right), t = Math.max(0, sec.top), b = Math.min(vh, sec.bottom, next ? next.getBoundingClientRect().top : vh);
      if (rt - l < 1 || b - t < 1 || r.top > b + 40 || r.bottom < t - 40) return;
      const clip = [Math.floor(l), Math.floor(t), Math.ceil(rt), Math.ceil(b)], key = clip.join();
      if (!groups.has(key)) groups.set(key, { clip, views: [] });
      groups.get(key)!.views.push({ a, slot, index, x: r.left, y: r.top, w: r.width, h: r.height });
    }));
    return [...groups.values()];
  }

  const area = new THREE.Vector4();
  function place({ a, slot, index, x, y, w, h }: View) {
    if (slot.role === 'chapter' && Math.abs(y + h / 2 - vh / 2) < vh * 0.2 && !held.has(a.name)) { held.add(a.name); onHold.forEach((f) => f(a.name)); }
    const u = TALL / vh;
    let s = Math.min(w / a.fit.x, h / a.fit.y) * u, drop = 0;
    a.holder.visible = true;
    if (slot.role !== 'chapter') { // set down one after another, the first time the line-up is seen
      if (slot.born < 0 && y < vh * 0.82) slot.born = time + index * 0.11 + (slot.role === 'hero' ? 0.1 : 0);
      const t = slot.born < 0 ? 0 : clamp((time - slot.born) / 0.75);
      s *= 0.55 + 0.45 * backOut(t); drop = (1 - bounce(t)) * 3.2;
      a.holder.visible = t > 0;
    }
    a.holder.scale.setScalar(s);
    a.holder.position.set((x + w / 2 - vw / 2) * u - a.mid.x * s, -(y + h - vh / 2) * u + (a.fit.y / 2 - a.mid.y) * s + drop, 0);
    const passing = calm ? 0 : clamp((y + h / 2 - vh / 2) / vh, -1, 1);
    a.spin.rotation.y = a.world.turn + a.drag + px * 0.2 + passing * 0.5;
    a.tilt.rotation.x = TILT + py * 0.06;
    const cx = (x + w / 2 - vw / 2) * u, cy = -(y + h / 2 - vh / 2) * u, hw = (a.fit.x * s) / 2 + 1, hh = (a.fit.y * s) / 2 + 1;
    area.set(Math.min(area.x, cx - hw), Math.max(area.y, cx + hw), Math.min(area.z, cy - hh), Math.max(area.w, cy + hh));
  }

  function draw(now: number) {
    frame = 0;
    const gap = now - last, dt = clamp(gap / 1000 || 0.016, 0.001, 0.05);
    last = now; time += dt;
    px = follow(px, aimX, 5, dt); py = follow(py, aimY, 5, dt);
    const groups = gather(), seen = new Set(groups.flatMap((g) => g.views.map((v) => v.a)));
    seen.forEach((a) => { a.drag = follow(a.drag, a.dragTo, a.dragTo ? 16 : 5, dt); a.world.update(dt, calm ? 0 : time); });
    if (groups.length) {
      renderer.setScissorTest(false); renderer.clear();
      for (const { clip: [l, t, r, b], views } of groups) {
        actors.forEach((a) => { a.holder.visible = false; });
        area.set(Infinity, -Infinity, Infinity, -Infinity);
        views.forEach(place);
        // Fit the shadow to what this sheet shows
        const mx = (area.x + area.y) / 2, my = (area.z + area.w) / 2, reach = Math.max(area.y - area.x, area.w - area.z) / 2 + 0.6, cam = sun.shadow.camera;
        sun.target.position.set(mx, my, 0); sun.position.set(mx - (views.some((v) => v.a.name === 'ward' && v.slot.role === 'chapter') ? 1.5 : 7), my + 11, 13); // the ward is tall: keep its shadow off the words beside it
        cam.left = cam.bottom = -reach; cam.right = cam.top = reach; cam.near = 1; cam.far = 40; cam.updateProjectionMatrix();
        renderer.setScissor(l, vh - b, r - l, b - t); renderer.setScissorTest(true);
        renderer.render(scene, camera);
      }
      cleared = false;
      if (gap < 200 && ++count > 30) { slow += gap; if (count === 90) { if (slow / 60 > 23 && quality > 0.6) { quality *= 0.8; resize(); } slow = count = 0; } }
    } else if (!cleared) { renderer.setScissorTest(false); renderer.clear(); cleared = true; }
    if (groups.length && !document.hidden) wake();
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

const floorOf = (name: Name) => ({ doorstep: -1.07, cricket: -0.56, ward: -0.56, water: -6.41, call: -0.56 })[name];
const backOut = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const bounce = (t: number) => (t < 0.55 ? (t / 0.55) ** 2 : 1 - 0.12 * Math.sin(((t - 0.55) / 0.45) * Math.PI) * (1 - (t - 0.55) / 0.9));

function softPatch() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.shadowColor = 'rgba(43,15,28,.6)'; g.shadowBlur = 44; g.shadowOffsetX = 512;
  g.fillRect(-512 + 60, 60, 136, 136);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false });
}
