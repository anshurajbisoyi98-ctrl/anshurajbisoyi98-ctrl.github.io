import scenes from './scenes.json';

/** One place on the flight. `t` holds each frame's moment (0 to 1), `x` the plane's position across the picture,
 * `hd` the moments that also exist as a sharp full-HD picture (in 58ths of the shot). */
export interface Scene { f: string; t: number[]; hd: number[]; rest: number; x: number[]; c: string[] }
export const S: Scene[] = scenes;

type Pic = HTMLImageElement & { ready?: boolean };
interface Gap { d: Uint8Array; s: number }
declare global { interface Window { pack: (f: string, level: number, pics: string[], gaps?: [string, number][]) => void } }

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const base = import.meta.env.BASE_URL + 'film/';
const lite = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

// Frames travel in four packs per place: every 8th frame first, then the frames between them, so a slow line still shows motion.
// The last pack also carries, for each gap between two frames, a small map of how the picture moves.
const level = (n: number) => (n % 2 ? 3 : n % 4 ? 2 : n % 8 ? 1 : 0);
const data: (string | undefined)[][] = S.map(() => []);
const gaps: Gap[][] = S.map(() => []);
const pics: (Pic | null)[][] = S.map((s) => s.t.map(() => null));
const asked = new Set<string>();
const opening: Pic = new Image();
let packs = 0, busy = 0, at = 0, still = false, changed = () => {};

export const restFrame = (k: number) => {
  let best = 0;
  S[k].t.forEach((t, n) => { if (n % 8 === 0 && Math.abs(t - S[k].rest) < Math.abs(S[k].t[best] - S[k].rest)) best = n; });
  return best;
};
const RESTS = S.map((_, k) => restFrame(k));

window.pack = (f, l, list, moves) => {
  const k = S.findIndex((s) => s.f === f);
  let j = 0;
  S[k].t.forEach((_, n) => { if (level(n) === l) data[k][n] = list[j++]; });
  moves?.forEach(([b, s], n) => { gaps[k][n] = { d: Uint8Array.from(atob(b), (c) => c.charCodeAt(0)), s }; });
};

function ask(k: number, n: number) {
  const l = level(n), id = S[k].f + l;
  if (asked.has(id) || packs >= 3 || (lite && l > 1)) return;
  asked.add(id); packs++;
  const e = document.createElement('script');
  e.src = `${base}${id}.js`;
  e.onload = () => { packs--; feed(); };
  e.onerror = () => { packs--; e.remove(); setTimeout(() => { asked.delete(id); feed(); }, 3000); };
  document.head.append(e);
}

function open(k: number, n: number) {
  const i: Pic = new Image();
  pics[k][n] = i; busy++;
  const end = () => { busy--; i.ready = true; changed(); feed(); };
  i.onload = () => i.decode().then(end, end);
  i.onerror = () => { busy--; };
  i.src = 'data:image/webp;base64,' + data[k][n];
}

/** What to load next, most useful first: this moment, one picture of every place, then this place and its neighbours in full. */
function* wants(): Generator<[number, number]> {
  const c = clamp(Math.floor(at), 0, S.length - 1);
  if (still) { for (const o of [0, 1, -1, 2, -2, 3, 4, 5, 6, 7, -3, -4, -5, -6, -7]) if (S[c + o]) yield [c + o, RESTS[c + o]]; return; }
  yield [c, find(c, at - c) & ~7];
  if (S[c + 1]) yield [c + 1, 0];
  for (let k = 0; k < S.length; k++) yield [k, RESTS[k]];
  for (const st of [8, 4, 2, 1]) for (let n = 0; n < S[c].t.length; n += st) yield [c, n];
  for (const o of [1, -1]) if (S[c + o]) for (const st of [8, 2, 1]) for (let n = 0; n < S[c + o].t.length; n += st) yield [c + o, n];
  for (let k = 0; k < S.length; k++) for (let n = 0; n < S[k].t.length; n += 8) yield [k, n];
}
export function feed() {
  for (const [k, n] of wants()) if (!pics[k][n]) { if (!data[k][n]) ask(k, n); else if (busy < 8) open(k, n); }
}
/** Let go of decoded pictures of far-away places. */
export function trim() {
  pics.forEach((a, k) => { if (Math.abs(k - Math.floor(at)) > 2) a.forEach((i, n) => { if (i?.ready && n % 8) a[n] = null; }); });
}
export function start(reduced: boolean, onChange: () => void) {
  still = reduced; changed = onChange;
  opening.onload = () => { opening.ready = true; changed(); };
  opening.src = base + 'first.webp';
  feed();
}
export const seek = (cur: number) => { at = cur; };

/** The last frame at or before moment t. */
function find(k: number, t: number) {
  const a = S[k].t;
  let lo = 0, hi = a.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= t) lo = m; else hi = m - 1; }
  return lo;
}
/** Where the plane comes to rest after stopping at moment t: a little further on while there's room, on a moment that has a sharp picture. */
export function restAt(k: number, t: number, ahead: boolean) {
  const a = S[k].hd.map((m) => m / 58), next = ahead ? a.find((m) => m > t + .03) : undefined;
  if (next !== undefined) return next;
  const near = a.reduce((b, m) => (Math.abs(m - t) < Math.abs(b - t) ? m : b), 9);
  if (Math.abs(near - t) < .05) return near;
  const f = S[k].t, n = find(k, t);
  return n < f.length - 1 && f[n + 1] - t < t - f[n] ? f[n + 1] : f[n];
}

const sharps = new Map<string, Pic>();
/** The full-HD picture of moment t, loaded only when the plane is about to rest there. */
export function sharp(k: number, t: number): Pic | null {
  if (lite) return null;
  const m = S[k].hd.find((h) => Math.abs(h / 58 - t) < .0005);
  if (m === undefined) return null;
  const id = `${S[k].f}_${m}`;
  let i = sharps.get(id);
  if (!i) {
    const p: Pic = i = new Image();
    sharps.set(id, p);
    if (sharps.size > 6) sharps.delete(sharps.keys().next().value!);
    p.onload = () => { const end = () => { p.ready = true; changed(); }; p.decode().then(end, end); };
    p.onerror = () => { setTimeout(() => sharps.delete(id), 3000); };
    p.src = `${base}hd/${id}.webp`;
  }
  return i.ready ? i : null;
}
const ok = (k: number, n: number) => { const i = pics[k][n]; return i?.ready ? i : null; };

// ---- the projector: moves the two nearest frames along their motion to the exact moment asked for, with shutter blur at speed
const FRAG = `precision highp float;varying vec2 u;uniform sampler2D A,B,M;uniform float t,s,b,w;uniform vec2 px;
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5;}
vec3 at(float k,vec4 m){return mix(texture2D(A,u-m.xy*k).rgb,texture2D(B,u-m.zw*(1.-k)).rgb,smoothstep(.15,.85,k));}
void main(){vec4 m=(texture2D(M,u)*255.-128.)/127.*s*vec4(px,px);vec3 c;
if(b<.02)c=at(t,m);else{c=vec3(0.);for(int i=0;i<7;i++)c+=at(t+(float(i)/6.-.5)*b,m);c/=7.;}
if(w>0.){vec2 o=px*.9;vec3 n=mix(texture2D(A,u-m.xy*t+vec2(o.x,0.)).rgb+texture2D(A,u-m.xy*t-vec2(o.x,0.)).rgb+texture2D(A,u-m.xy*t+vec2(0.,o.y)).rgb+texture2D(A,u-m.xy*t-vec2(0.,o.y)).rgb,
texture2D(B,u-m.zw*(1.-t)+vec2(o.x,0.)).rgb+texture2D(B,u-m.zw*(1.-t)-vec2(o.x,0.)).rgb+texture2D(B,u-m.zw*(1.-t)+vec2(0.,o.y)).rgb+texture2D(B,u-m.zw*(1.-t)-vec2(0.,o.y)).rgb,smoothstep(.15,.85,t))*.25;c+=(c-n)*w;}
gl_FragColor=vec4(c+grain(gl_FragCoord.xy)*.022,1.);}`;
const VERT = 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}';

class Projector {
  readonly canvas = document.createElement('canvas');
  dead = false;
  private gl: WebGLRenderingContext;
  private loc: Record<string, WebGLUniformLocation | null> = {};
  private tex = new Map<string, WebGLTexture>();
  constructor(wide: boolean) {
    this.canvas.width = wide ? 1440 : 960; this.canvas.height = wide ? 810 : 540;
    const gl = this.canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true, failIfMajorPerformanceCaveat: true });
    if (!gl) throw new Error('no webgl');
    this.gl = gl;
    const pr = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(pr, sh);
    }
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('shader');
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(gl.getAttribLocation(pr, 'p'));
    gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
    for (const n of ['A', 'B', 'M', 't', 's', 'b', 'w', 'px']) this.loc[n] = gl.getUniformLocation(pr, n);
    gl.uniform1i(this.loc.A, 0); gl.uniform1i(this.loc.B, 1); gl.uniform1i(this.loc.M, 2);
    gl.uniform2f(this.loc.px, 1 / 960, 1 / 540);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    this.canvas.addEventListener('webglcontextlost', () => { this.dead = true; changed(); });
  }
  /** Upload once, then keep the most recent few dozen textures. */
  private bind(unit: number, id: string, fill: () => void) {
    const { gl, tex } = this;
    gl.activeTexture(gl.TEXTURE0 + unit);
    let x = tex.get(id);
    if (x) { tex.delete(id); tex.set(id, x); gl.bindTexture(gl.TEXTURE_2D, x); return; }
    x = gl.createTexture();
    tex.set(id, x); gl.bindTexture(gl.TEXTURE_2D, x);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    fill();
    if (tex.size > 40) { const [old, t] = tex.entries().next().value!; tex.delete(old); gl.deleteTexture(t); }
  }
  private pic(unit: number, id: string, i: Pic) {
    this.bind(unit, id, () => this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGB, this.gl.RGB, this.gl.UNSIGNED_BYTE, i));
  }
  /** Upload one frame ahead of time, so the picture is there when the scroll reaches it. */
  warm(k: number, n: number) {
    const i = ok(k, n), id = k + '/' + n;
    if (!i || this.tex.has(id)) return false;
    this.pic(3, id, i);
    return true;
  }
  show(k: number, n: number, a: Pic, b: Pic | null, g: Gap | undefined, t: number, blur: number) {
    const { gl, loc } = this, id = a === opening ? 'open' : k + '/' + n;
    this.pic(0, id, a);
    this.pic(1, b ? k + '/' + (n + 1) : id, b ?? a);
    if (g) this.bind(2, k + 'm' + n, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, GRID[0], GRID[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, g.d));
    gl.uniform1f(loc.t, t); gl.uniform1f(loc.s, g ? g.s : 0); gl.uniform1f(loc.b, g ? blur : 0); gl.uniform1f(loc.w, blur > .02 ? 0 : .35);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return this.canvas;
  }
}
const GRID = [64, 36];
let proj: Projector | null = null;
try { proj = new Projector(innerWidth * Math.min(devicePixelRatio, 2) > 1000); } catch { proj = null; }

let lastK = -1, lastN = 0, blur = 0;
/** The picture of place k at moment t, or null while nothing of it has loaded. */
export function picture(k: number, t: number): CanvasImageSource & { width: number; height: number } | null {
  const a = S[k].t;
  let n = still ? RESTS[k] : find(k, clamp(t));
  const u = still || n >= a.length - 1 ? 0 : (clamp(t) - a[n]) / (a[n + 1] - a[n]), g = gaps[k][n];
  let i = ok(k, n);
  const j = u ? ok(k, n + 1) : null, smooth = !!(i && j && g && g.s > 0);
  if (!smooth && u > .5 && j) { i = j; n++; }
  for (let d = 1; d < a.length && !i; d++) { i = ok(k, n - d); if (i) { n -= d; break; } i = ok(k, n + d); if (i) { n += d; break; } }
  if (!i && k === 0 && opening.ready) i = opening;
  if (!i) return null;
  if (proj?.dead) proj = null;
  if (!proj) return i;
  const pos = n + (smooth ? u : 0), move = lastK === k ? pos - lastN : 0;
  lastK = k; lastN = pos;
  blur += (clamp(Math.abs(move) * .5, 0, 1.4) - blur) * .5;
  const out = proj.show(k, n, i, smooth ? j : null, smooth ? g : undefined, smooth ? u : 0, blur);
  if (!still) { const s = move < 0 ? -1 : 1; for (let d = 2; d < 9; d++) if (proj.warm(k, n + d * s)) break; }
  return out;
}
let slow = 0;
/** Too slow for this graphics chip? Show the nearest frame without the in-between work. */
export function pace(ms: number) {
  slow = clamp(slow + (ms > 45 ? 1 : -1), 0, 60);
  if (slow === 60) proj = null;
}
export const settled = () => blur < .02 || !proj;
