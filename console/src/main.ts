import { decide, type Row } from './decide.ts';

const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 699px)');

/* ---------- springs: damped, interruptible, and asleep when nothing moves */
class Spring {
  static awake = new Set<Spring>();
  static last = 0;
  v = 0;
  goal: number;
  constructor(public x: number, private k: number, private c: number, private draw: (x: number) => void) { this.goal = x; draw(x); }
  to(goal: number) {
    this.goal = goal;
    if (still.matches) { this.x = goal; this.v = 0; this.draw(goal); return; }
    if (!Spring.awake.size) { Spring.last = performance.now(); requestAnimationFrame(Spring.tick); }
    Spring.awake.add(this);
  }
  static tick = (now: number) => {
    let dt = Math.min(0.05, (now - Spring.last) / 1000);
    Spring.last = now;
    for (; dt > 0; dt -= 1 / 240) {
      const h = Math.min(dt, 1 / 240);
      for (const s of Spring.awake) { s.v += (s.k * (s.goal - s.x) - s.c * s.v) * h; s.x += s.v * h; }
    }
    for (const s of Spring.awake) {
      if (Math.abs(s.goal - s.x) < 0.0008 && Math.abs(s.v) < 0.008) { s.x = s.goal; s.v = 0; Spring.awake.delete(s); }
      s.draw(s.x);
    }
    if (Spring.awake.size) requestAnimationFrame(Spring.tick);
  };
}

/* ---------- sound: two clicks, made here, off until asked for */
let audio: AudioContext | null = null;
function click(heavy: boolean) {
  if (!audio) return;
  const t = audio.currentTime, length = heavy ? 0.045 : 0.018;
  const noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * length), audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 6;
  const src = audio.createBufferSource(), band = audio.createBiquadFilter(), out = audio.createGain();
  src.buffer = noise; band.type = 'bandpass'; band.frequency.value = heavy ? 1900 : 3400; band.Q.value = 1.1; out.gain.value = heavy ? 0.5 : 0.22;
  src.connect(band).connect(out).connect(audio.destination); src.start(t);
  if (!heavy) return;
  const body = audio.createOscillator(), fall = audio.createGain();
  body.frequency.setValueAtTime(210, t); body.frequency.exponentialRampToValueAtTime(90, t + 0.05);
  fall.gain.setValueAtTime(0.22, t); fall.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
  body.connect(fall).connect(audio.destination); body.start(t); body.stop(t + 0.08);
}

/* ---------- display, channel 1 */
const SCALE = 3.5;
const across = (roas: number) => `${(Math.min(roas, SCALE) / SCALE) * 100}%`;
const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const x2 = (n: number) => `${n.toFixed(2)}x`;
const WORD = { move: 'Move', wait: 'Wait', skip: 'Don’t add' };
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };

const start = decide(2, 32);
const lanes = start.rows.map((r, i) => {
  const lane = $(i ? 'lane-b' : 'lane-a');
  const name = el('b', 'name', r.key); name.append(el('span', '', ` ${r.name}`));
  const track = el('div', 'track'), range = el('i', 'range'), dot = el('i', 'dot'), meta = el('i', 'meta'), tag = el('span', 'tag', i ? '' : 'Meta');
  meta.style.left = tag.style.left = across(r.meta);
  track.append(range, meta, dot, tag);
  const cells = [el('span', 'n'), el('span', 'n'), el('span', 'n')], end = el('span', 'end');
  lane.append(name, track, ...cells, end);
  const at = { best: r.meta, worst: r.meta };
  const span = () => { range.style.left = across(at.worst); range.style.width = `${((Math.min(at.best, SCALE) - at.worst) / SCALE) * 100}%`; };
  // Everything opens where Meta puts it, then settles where the parcels do
  return {
    lane, cells, end,
    best: new Spring(r.meta, 170, 24, (x) => { at.best = x; span(); }),
    worst: new Spring(r.meta, 170, 24, (x) => { at.worst = x; span(); }),
    likely: new Spring(r.meta, 170, 24, (x) => { dot.style.left = across(x); }),
  };
});
$('axis').innerHTML = [0, 1, 2, 3].map((n) => `<i style="left:${across(n)}">${n}x</i>`).join('');
const limitMark = $('limit-line').firstElementChild as HTMLElement;
const limitAt = new Spring(2, 420, 38, (x) => { limitMark.style.left = across(x); });
const limit = $<HTMLInputElement>('limit'), back = $<HTMLInputElement>('back');

function reason([a, b]: Row[], left: number, l: number): string {
  if (a!.verdict === 'skip') return `Even if all 44 of A’s open parcels are delivered, it reaches ${x2(a!.best)}. The limit is ${x2(l)}.`;
  if (a!.verdict === 'wait' && a!.likely < l - 1e-9) return `A is likely at ${x2(a!.likely)}, not the 3.10x Meta reports. 44 parcels in transit could still change that.`;
  if (a!.verdict === 'wait') return `A is likely at ${x2(a!.likely)}, but drops to ${x2(a!.worst)} if its 44 open parcels go badly.`;
  if (!left) return `A holds ${x2(a!.worst)} even at worst, so it takes money too. The better worst case is paid first.`;
  return b!.verdict === 'move' ? 'Both hold up at worst. Neither may more than double its spend.' : `Only A still meets ${x2(l)} at worst.`;
}

function show() {
  const l = Number(limit.value), lost = Number(back.value), { rows, left } = decide(l, lost);
  const paid = rows.filter((r) => r.amount).sort((a, b) => b.amount - a.amount);
  const say = (paid.length ? `Move ${paid.map((r) => `${rupees(r.amount)} to ${r.key}`).join(', ')}.` : 'Don’t move any money yet.') + (left ? ` ${rupees(left)} waits.` : '');
  if ($('say').textContent !== say) $('say').textContent = say;
  $('why').textContent = reason(rows, left, l);
  $('limit-out').textContent = x2(l);
  $('back-out').textContent = `${lost} of 80`;
  limit.setAttribute('aria-valuetext', x2(l));
  back.setAttribute('aria-valuetext', `${lost} of 80 parcels`);
  limitAt.to(l);
  rows.forEach((r, i) => {
    const p = lanes[i]!;
    p.best.to(r.best); p.worst.to(r.worst); p.likely.to(r.likely);
    p.lane.className = `lane ${r.verdict}`;
    [r.best, r.likely, r.worst].forEach((v, j) => { p.cells[j]!.textContent = x2(v); p.cells[j]!.classList.toggle('no', v < l - 1e-9); });
    p.end.replaceChildren(WORD[r.verdict], ...(r.amount ? [el('small', '', rupees(r.amount))] : []));
  });
}

/* ---------- faders */
for (const input of [limit, back]) {
  const cap = input.parentElement!.querySelector<HTMLElement>('.cap-img')!;
  const part = () => (Number(input.value) - Number(input.min)) / (Number(input.max) - Number(input.min));
  // The cap's centre runs from half a cap inside one end to half a cap inside the other
  const slide = new Spring(part(), 900, 58, (t) => { cap.style.transform = `translateX(calc(var(--u) * ${(t * ((phone.matches ? 84 : 52) - 7.2)).toFixed(3)}))`; });
  let notch = Math.round(part() * 11);
  input.addEventListener('input', () => {
    slide.to(part()); show(); tune(0); // the faders belong to channel 1
    const n = Math.round(part() * 11);
    if (n !== notch) { notch = n; click(false); }
  });
  phone.addEventListener('change', () => { slide.x += 0.002; slide.to(part()); });
}

/* ---------- selector: five detents, 25 degrees apart, pointing at their names */
const OTHERS = [
  ['Gullycast', 'Every ball reaches every fan, in order.', 'A live cricket match centre. If your connection drops, the balls you missed come back in sequence.'],
  ['Triage Alert Line', 'Rings the duty doctor, then the next.', 'In English or Hindi. The keypad works even when the AI doesn’t. A draft on made-up data, not for clinical use.'],
  ['Campaign budget agent', '386th of 4,459 in 24 hours.', 'Models read the briefs and the ads. Plain code handles dates, caps and money.'],
  ['Aurora', 'A ship’s route through Antarctic ice.', 'Forecasts sea ice and plans a way through, where thick ice costs more than a detour.'],
];
const STEP = 25;
const radios = [...document.querySelectorAll<HTMLInputElement>('#channels input')];
const knob = $('knob'), pointer = $('pointer');
const turn = new Spring(-2 * STEP, 180, 20, (deg) => { pointer.style.transform = `rotate(${deg.toFixed(2)}deg)`; });
let channel = 0, swap = 0;

function drawLeads() {
  const p = phone.matches ? { w: 100, h: 226, x: 25, y: 203.5, r: 13, to: 48.6, pitch: 6.4 } : { w: 196, h: 100, x: 145.5, y: 60.5, r: 10.5, to: 162.6, pitch: 5.4 };
  const svg = $<SVGSVGElement>('leads');
  svg.setAttribute('viewBox', `0 0 ${p.w} ${p.h}`);
  svg.innerHTML = radios.map((_, i) => {
    const a = ((i - 2) * STEP * Math.PI) / 180, y = p.y + (i - 2) * p.pitch, from = p.r + 1.9;
    return `<path d="M${p.x + from * Math.cos(a)} ${p.y + from * Math.sin(a)}L${p.to - 1.6} ${y}H${p.to}"/>`;
  }).join('');
  svg.children[channel]!.classList.add('live');
}

function tune(i: number, settle = true) {
  if (settle) turn.to((i - 2) * STEP);
  if (i === channel) return;
  channel = i; radios[i]!.checked = true; click(false); drawLeads();
  const first = $('view-1'), other = $('view-other');
  for (const v of [first, other]) v.classList.add('blur');
  clearTimeout(swap);
  swap = window.setTimeout(() => {
    first.hidden = i !== 0; other.hidden = i === 0;
    const o = OTHERS[i - 1];
    if (o) { $('o-name').textContent = o[0]!; $('o-say').textContent = o[1]!; $('o-why').textContent = o[2]!; }
    requestAnimationFrame(() => requestAnimationFrame(() => { for (const v of [first, other]) v.classList.remove('blur'); }));
  }, still.matches ? 0 : 200);
}
radios.forEach((r, i) => r.addEventListener('change', () => tune(i)));

let grab: { from: number; at: number; moved: boolean } | null = null;
const angle = (e: PointerEvent) => { const b = knob.getBoundingClientRect(); return (Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180) / Math.PI; };
knob.addEventListener('pointerdown', (e) => { knob.setPointerCapture(e.pointerId); grab = { from: angle(e), at: (channel - 2) * STEP, moved: false }; });
knob.addEventListener('pointermove', (e) => {
  if (!grab) return;
  let d = angle(e) - grab.from;
  d -= 360 * Math.round(d / 360);
  grab.from = angle(e); grab.at = Math.max(-2.4 * STEP, Math.min(2.4 * STEP, grab.at + d));
  if (Math.abs(grab.at - (channel - 2) * STEP) > 3) grab.moved = true;
  const near = Math.max(-2, Math.min(2, Math.round(grab.at / STEP)));
  tune(near + 2, false);
  // It resists around each stop, then gives
  turn.to(near * STEP + (grab.at - near * STEP) * 0.45);
});
const drop = (e: PointerEvent) => {
  if (!grab) return;
  if (!grab.moved && e.type === 'pointerup') tune((channel + 1) % 5); else tune(channel);
  grab = null;
};
knob.addEventListener('pointerup', drop);
knob.addEventListener('pointercancel', drop);
let rolled = 0;
$('panel').addEventListener('wheel', (e) => {
  // Only once the selector has focus, so the page never loses its scroll
  if (!(e.target as Element).closest('.knob, .channels') || !radios.includes(document.activeElement as HTMLInputElement)) return;
  e.preventDefault();
  rolled += e.deltaY;
  if (Math.abs(rolled) > 40) { tune(Math.max(0, Math.min(4, channel + Math.sign(rolled)))); radios[channel]!.focus(); rolled = 0; }
}, { passive: false });

/* ---------- keys, switches and the résumé */
const lit = (part: string, on: boolean) => document.querySelector(`.on.${part}`)!.classList.toggle('show', on);
for (const [key, part] of [[$('open'), 'k1'], [$('read'), 'k2']] as const) {
  const press = (down: boolean) => { if (key.classList.contains('down') !== down) { key.classList.toggle('down', down); lit(part, down); click(down); } };
  key.addEventListener('pointerdown', () => press(true));
  for (const off of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) key.addEventListener(off, () => press(false));
}
$('sound').addEventListener('click', () => {
  if (audio) { click(true); const old = audio; audio = null; setTimeout(() => old.close(), 150); } else { audio = new AudioContext(); click(true); }
  $('sound').setAttribute('aria-checked', String(!!audio)); lit('t1', !!audio);
});

const flip = $<HTMLButtonElement>('flip');
let past = false;
function route() {
  const plain = location.hash === '#resume', was = !root.classList.contains('console');
  root.classList.toggle('console', !plain);
  $('resume').setAttribute('aria-checked', String(plain)); lit('t2', plain);
  flip.textContent = plain ? 'Back to the console' : 'Résumé view';
  flip.hidden = !plain && !past;
  if (plain !== was) scrollTo({ top: 0, behavior: 'instant' });
}
const go = (plain: boolean) => {
  location.hash = plain ? 'resume' : '';
  flip.focus({ preventScroll: true });
};
addEventListener('hashchange', route);
$('resume').addEventListener('click', () => { click(true); lit('t2', true); setTimeout(() => go(true), still.matches ? 0 : 260); });
flip.addEventListener('click', () => go(root.classList.contains('console')));
new IntersectionObserver(([e]) => { past = !e!.isIntersecting; flip.hidden = root.classList.contains('console') && !past; }).observe($('panel'));
// If the render can't load, the page is still the résumé
$('base').addEventListener('error', () => { root.classList.remove('console'); });

/* ---------- the lamp follows the pointer a little */
if (matchMedia('(hover: hover) and (min-width: 700px)').matches) {
  const lamp = new Spring(0, 60, 16, (x) => { $('lamp').style.opacity = Math.max(0, Math.min(1, x)).toFixed(3); });
  addEventListener('pointermove', (e) => { if (!still.matches && !past) lamp.to((e.clientX / innerWidth) * 0.75); }, { passive: true });
}

/* ---------- dossier */
const sides = [...document.querySelectorAll<HTMLButtonElement>('.two button')], thumb = document.querySelector<HTMLElement>('.two i')!;
const side = new Spring(0, 420, 38, (x) => { thumb.style.transform = `translateX(${x * 100}%)`; });
sides.forEach((b, i) => b.addEventListener('click', () => {
  sides.forEach((o) => { const on = o === b; o.setAttribute('aria-pressed', String(on)); $(o.dataset.side!).hidden = !on; });
  side.to(i); click(true);
}));
for (const d of document.querySelectorAll<HTMLElement>('.dots')) d.innerHTML = Array.from({ length: 40 }, (_, i) => `<u${i < Number(d.dataset.bad) ? ' class="x"' : ''}></u>`).join('');
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText('anshurajbisoyi98@gmail.com'); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Select it to copy'; }
  setTimeout(() => { $('copy').textContent = 'Copy email'; }, 1800);
});

drawLeads();
phone.addEventListener('change', drawLeads);
route();
if (still.matches) show(); else setTimeout(show, 900);
