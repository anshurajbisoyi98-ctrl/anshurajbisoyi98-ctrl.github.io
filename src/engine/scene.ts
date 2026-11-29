import {
  WebGLRenderer, Scene, PerspectiveCamera, Mesh, SphereGeometry, ShaderMaterial, TextureLoader, Texture,
  Vector3, MathUtils, SRGBColorSpace, RepeatWrapping, BackSide, AdditiveBlending, PlaneGeometry, Vector2,
} from 'three';

export interface View {
  lat: number; lon: number; alt: number;
  heading: number; pitch: number; fov: number;
  sunHeading: number; sunEl: number;
  center?: boolean;                 // look at the Earth's centre (orbit views)
  shift?: [number, number];         // off-centre framing, fraction of viewport
  shiftPortrait?: [number, number];
  fovPortrait?: number;             // orbit views need a wider lens on tall screens
  drift?: number;                   // degrees of longitude per second: the ground glides under the camera
  flare?: number;                   // sunburst strength (0–1) when the sun is on screen
}

const ATMO_R = 1.025;

// Matches SphereGeometry's UV layout, so lat/lon line up with the NASA equirect maps.
export function latLon(lat: number, lon: number, r = 1) {
  const phi = ((lon + 180) / 360) * Math.PI * 2;
  const la = MathUtils.degToRad(lat);
  return new Vector3(-Math.cos(phi) * Math.cos(la), Math.sin(la), Math.sin(phi) * Math.cos(la)).multiplyScalar(r);
}

function frame(p: Vector3) {
  const up = p.clone().normalize();
  const north = new Vector3(0, 1, 0).sub(up.clone().multiplyScalar(up.y)).normalize();
  const east = new Vector3().crossVectors(north, up).normalize();
  return { up, north, east };
}
function towards(f: ReturnType<typeof frame>, deg: number) {
  const h = MathUtils.degToRad(deg);
  return f.north.clone().multiplyScalar(Math.cos(h)).add(f.east.clone().multiplyScalar(Math.sin(h)));
}

const earthVert = /* glsl */`
  varying vec2 vUv; varying vec3 vN; varying vec3 vP;
  void main() {
    vUv = uv;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vP = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;

const earthFrag = /* glsl */`
  uniform sampler2D dayMap, nightMap, brcMap;
  uniform vec3 sunDir, camPos;
  uniform float uTime;
  varying vec2 vUv; varying vec3 vN; varying vec3 vP;
  void main() {
    vec3 n = normalize(vN);
    vec3 v = normalize(camPos - vP);
    float d = dot(n, sunDir);
    float light = clamp(d, 0.0, 1.0);
    float dayK = smoothstep(-0.12, 0.22, d);
    vec4 brc = texture2D(brcMap, vUv);
    // Clouds drift slowly so the frame-rate readout measures a scene that is really rendering.
    float clouds = smoothstep(0.15, 1.0, texture2D(brcMap, vUv + vec2(uTime * 0.0006, 0.0)).b);

    // Grazing sunlight reaches the ground through a long, reddened path: gold at the terminator.
    vec3 sunTint = mix(vec3(1.0, 0.55, 0.26), vec3(1.0), smoothstep(0.02, 0.4, d));
    vec3 col = texture2D(dayMap, vUv).rgb * (0.02 + 1.1 * light) * sunTint;
    col = mix(col, vec3(0.03 + 1.05 * light) * sunTint, clouds * 0.92);
    col += texture2D(nightMap, vUv).rgb * (1.0 - dayK) * (1.0 - clouds * 0.75) * 1.4;
    float spec = pow(clamp(dot(reflect(-sunDir, n), v), 0.0, 1.0), 48.0) * (1.0 - brc.g) * light;
    col += vec3(1.0, 0.8, 0.55) * spec * 0.45;
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    #include <colorspace_fragment>
  }`;

// Screen-space sunburst: a hot core, a soft bloom and slow-turning rays. Drawn as a full-screen
// triangle pair in clip space, so it costs one quad and never depth-fights the globe.
const flareVert = /* glsl */`
  varying vec2 vNdc;
  void main() { vNdc = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const flareFrag = /* glsl */`
  uniform vec2 sun; uniform float aspect, vis, uTime;
  varying vec2 vNdc;
  void main() {
    vec2 p = vNdc - sun; p.x *= aspect;
    float r = length(p);
    float a = atan(p.y, p.x);
    // Few, short, uneven rays over a wide warm bloom, like a real lens looking into a low sun.
    float rays = pow(abs(sin(a * 5.0 + uTime * 0.03)), 26.0) * 0.32
               + pow(abs(sin(a * 9.0 - uTime * 0.02 + 1.3)), 40.0) * 0.2;
    rays *= exp(-r * 5.0) * (0.6 + 0.4 * sin(a * 2.0 + 0.7));
    float bloom = exp(-r * 3.6) * 0.22 + exp(-r * 10.0) * 0.5;
    float core = exp(-r * 42.0) * 2.2 + exp(-r * 16.0) * 0.55;
    vec3 col = vec3(1.0, 0.46, 0.16) * (rays + bloom) + vec3(1.0, 0.94, 0.84) * core;
    gl_FragColor = vec4(clamp(col * vis, 0.0, 1.0), 1.0);
    #include <colorspace_fragment>
  }`;

const atmoVert = /* glsl */`
  varying vec3 vP;
  void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`;

// One-step scattering estimate: path length through the shell gives limb glow from outside and a
// sky gradient from inside, so the same mesh serves the window view, the climb and orbit.
const atmoFrag = /* glsl */`
  uniform vec3 sunDir, camPos; uniform float atmoR, sunDisk;
  varying vec3 vP;
  void main() {
    vec3 ro = camPos; vec3 rd = normalize(vP - camPos);
    float b = dot(ro, rd);
    float h = b * b - (dot(ro, ro) - atmoR * atmoR);
    if (h < 0.0) discard;
    h = sqrt(h);
    float t0 = max(-b - h, 0.0); float t1 = -b + h;
    float he = b * b - (dot(ro, ro) - 1.0);
    if (he > 0.0) { float te = -b - sqrt(he); if (te > 0.0) t1 = min(t1, te); }
    float len = max(t1 - t0, 0.0);
    vec3 mid = ro + rd * (t0 + len * 0.5);
    float alt = clamp((length(mid) - 1.0) / (atmoR - 1.0), 0.0, 1.0);
    float mu = dot(normalize(mid), sunDir);
    float lit = smoothstep(-0.22, 0.25, mu);
    float depth = len * exp(-alt * 5.0) * 7.0;
    float warm = (1.0 - smoothstep(0.0, 0.3, alt)) * (1.0 - smoothstep(-0.02, 0.35, mu));
    vec3 tint = mix(vec3(0.16, 0.4, 1.0), vec3(1.0, 0.42, 0.12), warm);
    float a = 1.0 - exp(-depth);
    vec3 col = tint * a * lit * 0.9;
    // Views without the flare pass (the cockpit at dawn) draw a soft sun here; with the flare it is off,
    // because the shell's outer edge would box a bright sun in.
    float sunMu = clamp(dot(rd, sunDir), 0.0, 1.0);
    col += sunDisk * vec3(1.0, 0.78, 0.5) * pow(sunMu, 90.0) * 1.4 * lit * a;
    col += sunDisk * vec3(1.0, 0.92, 0.8) * pow(sunMu, 4000.0) * 2.0;
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    #include <colorspace_fragment>
  }`;

export class Earth {
  readonly renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(50, 1, 0.0005, 20);
  private earthMat: ShaderMaterial;
  private atmoMat: ShaderMaterial;
  private view: View | null = null;
  private flareMat: ShaderMaterial;
  private flare: Mesh;
  private sun = new Vector3(1, 0, 0);
  private w = 0; private h = 0;
  ready = false;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x07080b, 1);
    const sunDir = { value: new Vector3(1, 0, 0) };
    const camPos = { value: new Vector3() };
    this.earthMat = new ShaderMaterial({
      uniforms: { dayMap: { value: null }, nightMap: { value: null }, brcMap: { value: null }, sunDir, camPos, uTime: { value: 0 } },
      vertexShader: earthVert, fragmentShader: earthFrag,
    });
    this.atmoMat = new ShaderMaterial({
      uniforms: { sunDir, camPos, atmoR: { value: ATMO_R }, sunDisk: { value: 1 } },
      vertexShader: atmoVert, fragmentShader: atmoFrag, side: BackSide,
      blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
    });
    const small = matchMedia('(max-width: 767px)').matches;
    this.scene.add(new Mesh(new SphereGeometry(1, small ? 256 : 512, small ? 128 : 256), this.earthMat));
    const atmo = new Mesh(new SphereGeometry(ATMO_R, 192, 96), this.atmoMat);
    atmo.renderOrder = 1;
    this.scene.add(atmo);

    this.flareMat = new ShaderMaterial({
      uniforms: { sun: { value: new Vector2() }, aspect: { value: 1 }, vis: { value: 0 }, uTime: { value: 0 } },
      vertexShader: flareVert, fragmentShader: flareFrag,
      blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
    });
    this.flare = new Mesh(new PlaneGeometry(2, 2), this.flareMat);
    this.flare.frustumCulled = false;
    this.flare.renderOrder = 2;
    this.flare.visible = false;
    this.scene.add(this.flare);
  }

  async load(size: 2048 | 4096) {
    const base = `${import.meta.env.BASE_URL}textures/earth/`;
    const loader = new TextureLoader();
    const aniso = this.renderer.capabilities.getMaxAnisotropy();
    const get = (name: string, srgb: boolean, px: number = size) => loader.loadAsync(`${base}${name}_${px}.webp`).then((t: Texture) => {
      if (srgb) t.colorSpace = SRGBColorSpace;
      t.anisotropy = aniso;
      return t;
    });
    // The clouds/bump map stays at 2048: its 4096 version alone would push first load past the 4 MB budget.
    const loaded = this.earthMat.uniforms.brcMap.value as Texture | null;
    const [day, night, brc] = await Promise.all([
      get('earth_day', true), get('earth_night', true),
      loaded ? Promise.resolve(loaded) : get('earth_bump_roughness_clouds', false, 2048),
    ]);
    brc.wrapS = RepeatWrapping;
    const u = this.earthMat.uniforms;
    for (const t of [u.dayMap.value, u.nightMap.value, u.brcMap.value]) if (t && t !== brc) (t as Texture).dispose();
    u.dayMap.value = day; u.nightMap.value = night; u.brcMap.value = brc;
    this.ready = true;
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h;
    const dpr = Math.min(devicePixelRatio, w < 768 ? 1.25 : 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    if (this.view) this.setView(this.view);
  }

  setView(v: View) {
    this.view = v;
    this.place(v, 0);
  }

  private place(v: View, lonOffset: number) {
    const pos = latLon(v.lat, v.lon + lonOffset, 1 + v.alt);
    const f = frame(pos);
    const cam = this.camera;
    cam.position.copy(pos);
    if (v.center) {
      cam.up.set(0, 1, 0);
      cam.lookAt(0, 0, 0);
    } else {
      const fwd = towards(f, v.heading);
      const p = MathUtils.degToRad(v.pitch);
      cam.up.copy(f.up);
      cam.lookAt(pos.clone().add(fwd.multiplyScalar(Math.cos(p))).sub(f.up.clone().multiplyScalar(Math.sin(p))));
    }
    const el = MathUtils.degToRad(v.sunEl);
    const sun = towards(f, v.sunHeading).multiplyScalar(Math.cos(el)).add(f.up.clone().multiplyScalar(Math.sin(el))).normalize();
    this.earthMat.uniforms.sunDir.value.copy(sun);
    this.earthMat.uniforms.camPos.value.copy(pos);
    this.sun.copy(sun);

    const portrait = this.h > this.w;
    cam.aspect = this.w / (this.h || 1);
    // Keep the horizontal framing stable on narrow screens instead of zooming in.
    cam.fov = portrait ? (v.fovPortrait ?? Math.min(85, v.fov * 1.55)) : v.fov;
    const s = (portrait ? v.shiftPortrait : undefined) ?? v.shift;
    if (s) cam.setViewOffset(this.w, this.h, -s[0] * this.w, s[1] * this.h, this.w, this.h);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.updateFlare(v);
  }

  // The sun is on screen and not behind the Earth: fade in by how far the ray clears the limb.
  private updateFlare(v: View) {
    const cam = this.camera;
    let vis = 0;
    if (v.flare) {
      const o = cam.position, d = this.sun;
      const b = o.dot(d);
      const closest = b < 0 ? Math.sqrt(Math.max(0, o.lengthSq() - b * b)) : o.length();
      vis = MathUtils.smoothstep(closest, 0.998, 1.02) * v.flare;
      const s = o.clone().add(d.clone().multiplyScalar(5)).project(cam);
      if (s.z > 1 || Math.abs(s.x) > 1.6 || Math.abs(s.y) > 1.6) vis = 0;
      this.flareMat.uniforms.sun.value.set(s.x, s.y);
      this.flareMat.uniforms.aspect.value = this.w / (this.h || 1);
    }
    this.flareMat.uniforms.vis.value = vis;
    this.atmoMat.uniforms.sunDisk.value = v.flare ? 0 : 1;
    this.flare.visible = vis > 0.001;
  }

  render(time: number) {
    if (!this.ready || !this.view) return;
    // Low-orbit views keep moving even when the page is still: the ground slides under the window.
    if (this.view.drift) this.place(this.view, time * this.view.drift);
    this.flareMat.uniforms.uTime.value = time;
    this.earthMat.uniforms.uTime.value = time;
    this.renderer.setViewport(0, 0, this.w, this.h);
    this.renderer.render(this.scene, this.camera);
  }

  // Screen position of a surface point, and whether it faces the camera.
  project(lat: number, lon: number) {
    const p = latLon(lat, lon, 1);
    const facing = p.clone().normalize().dot(this.camera.position.clone().sub(p).normalize()) > 0.08;
    const s = p.project(this.camera);
    return { x: (s.x * 0.5 + 0.5) * this.w, y: (-s.y * 0.5 + 0.5) * this.h, facing };
  }
}
