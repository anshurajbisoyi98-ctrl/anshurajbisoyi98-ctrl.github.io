import './style.css';
import { S, clamp, feed, pace, picture, restAt, seek, settled, sharp, start, trim } from './film.ts';
import { cloud, ss } from './cloud.ts';

declare global { interface Window { rideAt?: number } }

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const all = <T extends HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { alpha: false });

if (ctx) fly(ctx); else root.classList.remove('live');

function fly(x: CanvasRenderingContext2D) {
  root.classList.add('live');
  $('#world').append(cv);
  const stops = all('.stop'), cards = all('.slip'), dots = all('.map a'), N = stops.length;
  const balls = all('.balls i'), CUT = .15, OVER = still ? 1.002 : 1.045;
  let tops: number[] = [], W = 0, H = 0, cur = 0, vel = 0, last = 0, first = true, drift = 0, quiet = 0, dirty = true, trimmed = false, key = '', lastHd: HTMLImageElement | null = null;
  let px = 0, py = 0, sx = 0, sy = 0, lean = 0, push = 0, clear = 0;

  function measure() {
    const r = $('#world').getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5), w = r.width * d | 0, h = r.height * d | 0;
    if (w !== W) first = true;
    if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; }
    tops = stops.map((s) => s.offsetTop);
    tops.push(root.scrollHeight - innerHeight);
    dirty = true;
  }
  /** Scroll position as flight time: 2.5 is halfway through the third place. */
  function time() {
    for (let i = N - 1; i >= 0; i--) if (scrollY >= tops[i]) return Math.min(N - .001, i + clamp((scrollY - tops[i]) / Math.max(1, tops[i + 1] - tops[i])));
    return 0;
  }

  function paint(k: number, t: number, hd: HTMLImageElement | null) {
    const s = S[k], im = hd && clear >= 1 ? hd : picture(k, t) ?? hd;
    x.globalAlpha = 1;
    if (!im) { x.fillStyle = s.c[1]; x.fillRect(0, 0, W, H); return; }
    const q = Math.max(W / im.width, H / im.height) * (OVER + push), w = im.width * q, h = im.height * q;
    // on a phone the crop follows the plane, and the hangar picture moves up to clear its long card
    const up = W < H * 1.05 && s.f === 'hang' ? H * .2 : 0;
    if (up) { x.fillStyle = '#141a2b'; x.fillRect(0, 0, W, H); }
    const a = clamp(still ? s.rest : t) * (s.x.length - 1), b = Math.floor(a), fx = s.x[b] + ((s.x[b + 1] ?? s.x[b]) - s.x[b]) * (a - b);
    const mx = W * .01, my = H * .01;
    x.save();
    if (lean) { x.translate(W / 2, H / 2); x.rotate(lean); x.translate(-W / 2, -H / 2); }
    const left = -clamp(w * fx - W / 2 + sx * mx, mx * .5, Math.max(mx * .5, w - W - mx * .5)), top = (H - h) * .5 - up - sy * my;
    x.drawImage(im, left, top, w, h);
    if (hd && clear > 0) { x.globalAlpha = clear; x.drawImage(hd, left, top, w, h); x.globalAlpha = 1; }
    if (up) {
      const g = x.createLinearGradient(0, top + h - H * .16, 0, top + h - 2);
      g.addColorStop(0, 'rgba(20,26,43,0)'); g.addColorStop(1, '#141a2b');
      x.fillStyle = g; x.fillRect(0, top + h - H * .16, W, H * .16 + 2);
    }
    x.restore();
  }

  function draw(now: number) {
    requestAnimationFrame(draw);
    const dt = clamp((now - last) / 1000, .001, .15), forced = window.rideAt, goal = forced ?? time(), was = cur, before = last;
    last = now;
    if (first || still || forced !== undefined) { cur = goal; vel = 0; first = false; }
    else {
      // a critically damped spring: wheel clicks blend into one glide that eases in as well as out
      const k = coarse ? 16 : 9.5, e = Math.exp(-k * dt), d = cur - goal, c = vel + k * d;
      cur = goal + (d + c * dt) * e; vel = (vel - k * c * dt) * e;
      if (Math.abs(cur - goal) < .0002 && Math.abs(vel) < .002) { cur = goal; vel = 0; }
      cur = clamp(cur, 0, N - .001);
    }
    const i = Math.floor(cur), f = cur - i, moving = Math.abs(cur - was) > .0004;
    seek(cur);
    if (moving) pace(now - before);
    quiet = moving ? 0 : quiet + dt;
    let resting = still || forced !== undefined;
    if (!still && forced === undefined) {
      // stop scrolling and the plane flies on a little, then rests on a moment that has a sharp picture
      const lag = i ? .03 : 0, span = i ? .93 : .9, room = restAt(i, clamp((f - lag) / span)) * span + lag - f;
      if (quiet > .2) { drift += (room - drift) * (1 - Math.exp(-dt * 2)); if (Math.abs(room - drift) < .0008) drift = room; resting = drift === room; }
      else drift += (clamp(drift, 0, Math.max(0, room)) - drift) * (1 - Math.exp(-dt * 3));
      // while it rests, the camera keeps creeping in
      push += ((quiet > .2 ? .035 : 0) - push) * (1 - Math.exp(-dt * (quiet > .2 ? .15 : 2.5)));
      // the camera leans into fast scrolling and shifts slightly with the pointer
      const g = 1 - Math.exp(-dt * 4);
      sx += (px - sx) * g; sy += (py - sy) * g;
      lean += (clamp(vel * .012, -.013, .013) - lean) * g;
      if (Math.abs(lean) < .00005) lean = 0;
    }
    const t = still ? restAt(i, S[i].rest) : clamp((f + drift - (i ? .03 : 0)) / (i ? .93 : .9));
    const hd = quiet > .2 || still ? sharp(i, still || resting ? t : restAt(i, clamp((f - (i ? .03 : 0)) / (i ? .93 : .9)))) : null;
    clear = still ? (hd ? 1 : 0) : clamp(clear + (resting && hd ? dt * 2.5 : -dt * 14));
    if (hd) lastHd = hd;
    const now_ = [cur.toFixed(5), t.toFixed(4), sx.toFixed(3), sy.toFixed(3), lean.toFixed(5), push.toFixed(5), clear.toFixed(2)].join();
    if (now_ !== key || dirty || !settled()) {
      key = now_; dirty = false;
      paint(i, t, clear > 0 ? hd ?? lastHd : hd);
      if (!still) { if (f > 1 - CUT && i < N - 1) cloud(x, W, H, i, (f - 1) / CUT); else if (f < CUT && i > 0) cloud(x, W, H, i - 1, f / CUT); }
      ui(i, f);
      feed();
    }
    if (quiet > 1) { if (!trimmed) { trim(); trimmed = true; } } else trimmed = false;
  }

  function text(e: HTMLElement, s: string) { if (e.textContent !== s) e.textContent = s; }
  function ui(i: number, f: number) {
    cards.forEach((c, k) => {
      const here = k === i, enter = !here ? 0 : still || !k ? 1 : ss(.1, .27, f);
      const leave = !here ? 1 : still || k === N - 1 ? 0 : k ? ss(.76, .87, f) : ss(.4, .56, f);
      c.style.setProperty('--e', enter.toFixed(3)); c.style.setProperty('--l', leave.toFixed(3));
      c.inert = enter < .5 || leave > .5;
      c.style.visibility = enter < .01 || leave > .99 ? 'hidden' : 'visible';
    });
    dots.forEach((d, k) => { d.classList.toggle('on', k === i); if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    root.style.setProperty('--h', String(i ? 0 : 1 - ss(.38, .58, f)));
    root.style.setProperty('--p', String(clamp(cur / (N - 1))));
    if (i === 1) {
      const v = still ? 1.86 : 3.1 - 1.24 * ss(.24, .4, f);
      text($('#roas'), v.toFixed(2) + 'x'); $('#roas').classList.toggle('hot', v < 1.87);
      text($('#roasl'), v > 3.09 ? 'What Meta reports' : v > 1.87 ? 'Taking off the returns' : 'Likely, after returns');
    }
    if (i === 2) {
      const g = still ? 1 : f;
      balls.forEach((e, k) => { e.className = g >= [0, 0, 0, .54, .6, .44][k] ? 'on' : g > .26 && (k === 3 || k === 4) ? 'wait' : ''; });
      text($('#link'), g < .26 ? 'Connected' : g < .42 ? 'Connection lost' : g < .6 ? 'Back, fetching what you missed' : 'Nothing missed');
    }
    if (i === 3) text($('#call'), still || f > .52 ? 'The next doctor picks up' : f > .32 ? 'No answer. Trying the next doctor' : 'Calling the duty doctor');
    text($('#count'), i === 5 && !still ? String(Math.round(68 * ss(.1, .34, f))) : '68');
  }

  function jump(h: string, smooth: boolean) {
    const k = stops.findIndex((s) => '#' + s.id === h);
    if (k < 0) return false;
    scrollTo({ top: tops[k] + (k ? (tops[k + 1] - tops[k]) * (k === N - 1 ? .7 : .5) : 0), behavior: smooth && !still ? 'smooth' : 'auto' });
    history.replaceState(null, '', h);
    return true;
  }
  const coarse = matchMedia('(pointer:coarse)').matches;
  document.addEventListener('click', (e) => { const a = (e.target as Element).closest('a[href^="#"]'); if (a && jump(a.getAttribute('href')!, true)) e.preventDefault(); });
  if (!coarse) addEventListener('pointermove', (e) => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  addEventListener('resize', measure);
  document.fonts?.ready.then(measure);
  measure();
  if (location.hash) requestAnimationFrame(() => jump(location.hash, false));
  start(still, () => { dirty = true; });
  requestAnimationFrame(draw);
  root.classList.add('ready');
}
