import type { Earth, View } from './scene';
import type { Jet } from './jet';
import { onFrame } from './loop';

let earth: Earth | null = null;
const active = new Set<Element>();
const ratio = new Map<Element, number>();
let owner: Element | undefined;
const views = new Map<Element, View>();
let canvas: HTMLCanvasElement;
let jet: Jet | null = null;
let jetSection: HTMLElement | null = null;
let jetFrame: HTMLElement | null = null;
let jetVisible = false;
export const jetPose = { yaw: 200, pitch: 8 };

// Sections that show the sky register here; the canvas renders only while one of them is on screen.
export async function startGl(): Promise<Earth | null> {
  canvas = document.getElementById('gl') as HTMLCanvasElement;
  try {
    // Three.js arrives in its own chunk after first paint.
    const { Earth } = await import('./scene');
    earth = new Earth(canvas);
  } catch {
    document.documentElement.classList.add('no-gl');
    return null;
  }
  earth.resize();
  addEventListener('resize', () => earth?.resize());
  try {
    await earth.load(2048);
  } catch {
    document.documentElement.classList.add('no-gl');
    earth = null;
    return null;
  }
  document.documentElement.classList.add('gl-ready');
  sync();
  onFrame(frame);

  // Sharper maps once the page is idle, on machines that can afford the memory.
  const big = innerWidth >= 1024 && ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) >= 4;
  if (big) (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 2500)))(() => { earth?.load(4096).catch(() => {}); });
  return earth;
}

const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    e.isIntersecting ? active.add(e.target) : active.delete(e.target);
    // Share of the viewport this section covers, not of itself: tall pinned sections still win.
    ratio.set(e.target, e.intersectionRect.height / innerHeight);
  }
  sync();
}, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });

export function glSection(el: Element, initial: View) {
  views.set(el, initial);
  io.observe(el);
}

// The section covering most of the screen owns the camera.
export function setView(el: Element, v: View) {
  views.set(el, v);
  if (el === owner) earth?.setView(v);
}

function frame(t: number) {
  const sky = active.size > 0;
  const air = jetVisible && !!jet?.ready;
  if (!earth || (!sky && !air)) return;
  const r = earth.renderer;
  if (sky) earth.render(t);
  else { r.setViewport(0, 0, canvas.clientWidth, canvas.clientHeight); r.clear(); }
  if (!air || !jetSection || !jetFrame) return;
  // The airframe is a daylight hangar: clear its visible slice to ivory and draw the jet in its frame.
  const H = canvas.clientHeight;
  const s = jetSection.getBoundingClientRect();
  const top = Math.max(0, s.top), bottom = Math.min(H, s.bottom);
  if (bottom <= top) return;
  r.setScissorTest(true);
  r.setScissor(0, H - bottom, canvas.clientWidth, bottom - top);
  r.setClearColor(0xF4EFE8, 1);
  r.clear();
  // render() would auto-clear the scissored slice again; keep the ivory and clear only depth.
  r.autoClear = false;
  r.clearDepth();
  const f = jetFrame.getBoundingClientRect();
  jet!.yaw = jetPose.yaw; jet!.pitch = jetPose.pitch;
  jet!.render(f.left, H - f.bottom, f.width, f.height);
  r.autoClear = true;
  r.setClearColor(0x07080B, 1);
  r.setScissorTest(false);
}

// The jet loads when the airframe is a screen away, never on first paint.
export function glJet(section: HTMLElement, frameEl: HTMLElement) {
  jetSection = section; jetFrame = frameEl;
  new IntersectionObserver(([e]) => {
    jetVisible = e.isIntersecting;
    sync();
  }).observe(section);
  const near = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting || jet || !earth) return;
    near.disconnect();
    try {
      const { Jet } = await import('./jet');
      jet = new Jet(earth.renderer);
      await jet.load(`${import.meta.env.BASE_URL}media/sr71.glb`);
      document.documentElement.classList.add('jet-ready');
      sync();
    } catch {
      jet = null; // the ivory frame and its label stay; the page reads fine without the model
    }
  }, { rootMargin: '100% 0px' });
  // Wait for the Earth renderer before watching, so the jet shares its one context.
  const watch = () => (earth ? near.observe(section) : setTimeout(watch, 300));
  watch();
}

function sync() {
  canvas?.classList.toggle('on', (active.size > 0 || (jetVisible && !!jet?.ready)) && !!earth);
  owner = [...active].sort((a, b) => (ratio.get(b) ?? 0) - (ratio.get(a) ?? 0))[0];
  if (owner && earth) earth.setView(views.get(owner)!);
}

export const getEarth = () => earth;
