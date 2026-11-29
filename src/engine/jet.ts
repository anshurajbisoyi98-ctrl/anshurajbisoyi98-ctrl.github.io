import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Box3, Vector3, Mesh, BufferGeometry,
  DirectionalLight, HemisphereLight, PMREMGenerator, PlaneGeometry, ShadowMaterial, PCFShadowMap, MathUtils,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// The gear is not a separate node in this model: it is mixed into material groups. Split each mesh
// into connected islands and drop the small ones that reach down into the wheel zone, which takes
// wheels and struts but leaves the long belly panels alone.
function stripGear(root: Group) {
  root.updateMatrixWorld(true);
  const box = new Box3().setFromObject(root);
  const size = box.getSize(new Vector3());
  const wheelZone = box.min.y + 0.19 * size.y;
  const small = 0.15 * Math.max(size.x, size.z);
  const v = new Vector3();
  root.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const g = m.geometry as BufferGeometry;
    const pos = g.attributes.position, idx = g.index;
    if (!idx) return;
    // Weld by position so seams don't split one part into several islands.
    const key = new Map<string, number>();
    const weld = new Int32Array(pos.count);
    const world: Vector3[] = [];
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      world.push(v.clone());
      const k = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
      if (!key.has(k)) key.set(k, i);
      weld[i] = key.get(k)!;
    }
    const parent = Int32Array.from({ length: pos.count }, (_, i) => i);
    const find = (a: number): number => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
    for (let t = 0; t < idx.count; t += 3) {
      const a = find(weld[idx.getX(t)]), b = find(weld[idx.getX(t + 1)]), c = find(weld[idx.getX(t + 2)]);
      parent[b] = a; parent[c] = a;
    }
    const islands = new Map<number, Box3>();
    for (let i = 0; i < pos.count; i++) {
      const r = find(weld[i]);
      if (!islands.has(r)) islands.set(r, new Box3());
      islands.get(r)!.expandByPoint(world[i]);
    }
    const gear = new Set<number>();
    for (const [r, b] of islands) {
      const s = b.getSize(new Vector3());
      if (b.min.y < wheelZone && Math.max(s.x, s.z) < small) gear.add(r);
    }
    const keep: number[] = [];
    for (let t = 0; t < idx.count; t += 3) {
      if (!gear.has(find(weld[idx.getX(t)]))) keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
    }
    g.setIndex(keep);
  });
}

export class Jet {
  private scene = new Scene();
  private camera = new PerspectiveCamera(26, 1, 0.1, 500);
  private pivot = new Group();
  ready = false;
  yaw = 200;
  pitch = 8;

  constructor(private renderer: WebGLRenderer) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    this.scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.add(new HemisphereLight(0xfff6ea, 0xd8cfc2, 0.6));
    const key = new DirectionalLight(0xffffff, 2.2);
    key.position.set(-8, 20, 10);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 6;
    Object.assign(key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 });
    this.scene.add(key);
    this.scene.add(this.pivot);
  }

  async load(url: string) {
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
    const root = gltf.scene;
    stripGear(root);
    const box = new Box3().setFromObject(root);
    const c = box.getCenter(new Vector3());
    const size = box.getSize(new Vector3());
    root.position.sub(c);
    root.traverse((o) => { if ((o as Mesh).isMesh) { o.castShadow = true; } });
    this.pivot.add(root);

    const ground = new Mesh(new PlaneGeometry(200, 200), new ShadowMaterial({ opacity: 0.16 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -size.y / 2 - 1.2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const d = size.x * 1.5;
    this.camera.position.set(0, size.y * 0.9, d);
    this.camera.lookAt(0, -size.y * 0.15, 0);
    this.ready = true;
  }

  render(x: number, y: number, w: number, h: number) {
    if (!this.ready) return;
    this.pivot.rotation.set(MathUtils.degToRad(this.pitch), MathUtils.degToRad(this.yaw), 0);
    this.camera.aspect = w / h;
    // Keep the whole airframe in frame on tall (mobile) frames by widening the lens.
    this.camera.fov = w / h < 1.6 ? 26 * Math.min(2, 1.6 / (w / h)) : 26;
    this.camera.updateProjectionMatrix();
    const r = this.renderer;
    r.setViewport(x, y, w, h);
    r.render(this.scene, this.camera);
  }
}
