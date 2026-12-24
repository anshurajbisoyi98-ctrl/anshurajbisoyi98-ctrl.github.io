import './style.css';
import type { Name } from './stage';
import { score } from './over';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;


// Each control sets the words straight away; the 3D follows if it is running
let set: (name: Name, value: number) => void = () => {};

const roas = document.querySelectorAll<HTMLButtonElement>('[data-roas]');
let touched = false;
function showRoas(v: number) {
  roas.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.roas) === v)));
  $('#roas-figure').textContent = v ? '1.86x' : '3.10x';
  $('#roas-note').textContent = v ? 'likely, once the returns come off' : 'with every order counted as a sale';
  set('doorstep', v);
}
roas.forEach((b) => b.addEventListener('click', () => { touched = true; showRoas(Number(b.dataset.roas)); }));

const level = $<HTMLInputElement>('#level');
function showLevel() {
  const v = Number(level.value) / 100;
  const text = v > 0.58 ? 'The hand pump and the well both have water.' : v > 0.22 ? 'The hand pump has run dry. The well still reaches water.' : 'The pump is dry, the well is nearly empty and the crop is failing.';
  if ($('#level-note').textContent !== text) $('#level-note').textContent = text;
  level.setAttribute('aria-valuetext', text);
  level.style.setProperty('--v', `${level.value}%`);
  set('water', v);
}
level.addEventListener('input', showLevel);
showLevel();

const said: Record<number, string> = { 0: 'no run', 1: 'one run', 2: 'two runs', 4: 'four', 6: 'six, over the wall', 7: 'out, bowled' };
let bowled = 0;
function bowl() {
  const s = score(++bowled), overs = s.overs.endsWith('.0') ? s.overs.slice(0, -2) : s.overs;
  $('#ball-score').textContent = `${s.runs}/${s.wickets}`;
  $('#ball-note').textContent = `after ${overs} overs: ${said[s.last]}`;
  set('cricket', bowled);
}
$('#bowl').addEventListener('click', bowl);

const rings = [['Say you can’t come', 'Token 57 is urgent. The first doctor’s phone is ringing.'], ['Say ten minutes', 'The next doctor’s phone is ringing now.'], ['Start again', 'The doctor is coming in ten minutes, and the board says so.']];
let ring = 0;
$('#duty').addEventListener('click', () => {
  ring = (ring + 1) % 3;
  $('#duty').textContent = rings[ring][0];
  $('#duty-note').textContent = rings[ring][1];
  set('ward', ring);
});

const steps = [['Pick up', 'It’s ringing. The number says it’s your bank.'], ['Hang up', '“Your account closes in ten minutes. Read me the code.”'], ['Let it ring again', 'Good. Now call the number on the back of your card.']];
let step = 0;
$('#phone').addEventListener('click', () => {
  step = (step + 1) % 3;
  $('#phone').textContent = steps[step][0];
  $('#phone-note').textContent = steps[step][1];
  set('call', step);
});

$('#copy').addEventListener('click', async () => {
  const say = $('#copied');
  try { await navigator.clipboard.writeText('anshurajbisoyi98@gmail.com'); say.textContent = 'Copied'; }
  catch { getSelection()?.selectAllChildren($('#email')); say.textContent = 'Selected. Press Ctrl or Cmd and C.'; }
  setTimeout(() => { say.textContent = ''; }, 2400);
});

// Sheets: each section in .stack stays put once its end is in view while the next slides over it. The one being
// covered sinks back a little. Scroll stays native; this only sets where each sheet stops.
const sheets = [...document.querySelectorAll<HTMLElement>('.stack > section')];
const pinSheets = () => sheets.forEach((s) => s.style.setProperty('--pin', `${Math.min(0, Math.round(innerHeight - s.offsetHeight))}px`));
root.classList.add('stacking');
pinSheets();
addEventListener('resize', pinSheets);
new ResizeObserver(pinSheets).observe($('main'));
// Where sheet i starts in the page, as if nothing were stuck
const stack = $('.stack');
const startOf = (i: number) => {
  let y = stack.getBoundingClientRect().top + scrollY;
  for (let j = 0; j < i; j++) y += sheets[j].offsetHeight + parseFloat(getComputedStyle(sheets[j + 1]).marginTop);
  return y;
};
const go = (top: number) => scrollTo({ top, behavior: calm ? 'instant' : 'smooth' });
// In-page links to a sheet: once sheets are stuck, the browser would look for them in the wrong place
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]'), i = a ? sheets.findIndex((s) => s.id === a.hash.slice(1)) : -1;
  if (i < 0) return;
  e.preventDefault();
  history.pushState(null, '', a!.hash);
  go(startOf(i));
  sheets[i].tabIndex = -1; sheets[i].focus({ preventScroll: true });
});
// Keyboard focus on something under a later sheet: the browser thinks it is in view, so bring its sheet back out.
// Checked once any scrolling the browser started for the focus has stopped (three frames without movement).
let focusCheck = 0;
document.addEventListener('focusin', (e) => {
  const el = e.target as HTMLElement, i = sheets.findIndex((s) => s !== el && s.contains(el)), id = ++focusCheck;
  if (i < 0) return;
  let y = scrollY, still = 0;
  const check = () => {
    if (id !== focusCheck || document.activeElement !== el) return;
    still = scrollY === y ? still + 1 : 0; y = scrollY;
    if (still < 3) { requestAnimationFrame(check); return; }
    const r = el.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (r.top >= 0 && r.bottom <= innerHeight && at && (el.contains(at) || at.contains(el))) return;
    let o = 0;
    for (let n: HTMLElement | null = el; n && n !== sheets[i]; n = n.offsetParent as HTMLElement | null) o += n.offsetTop;
    go(startOf(i) + Math.min(o - 24, -(parseFloat(sheets[i].style.getPropertyValue('--pin')) || 0)));
  };
  requestAnimationFrame(check);
});
if (!calm) {
  let tick = 0;
  const recede = () => {
    tick = 0;
    for (let i = 0; i < sheets.length - 1; i++) {
      const p = Math.min(1, Math.max(0, 1 - sheets[i + 1].getBoundingClientRect().top / innerHeight));
      sheets[i].style.scale = p > 0 ? `${1 - 0.05 * p}` : '';
    }
  };
  // Registered before the 3D, so in each frame the sheets move first and the worlds are drawn where the sheets now are
  addEventListener('scroll', () => { tick ||= requestAnimationFrame(recede); }, { passive: true });
  recede();
}

// The 3D loads after the words. If it can't run, the still pictures of the same worlds stay in place.
const still = () => root.classList.remove('js');
const canDraw = (() => {
  try { const gl = document.createElement('canvas').getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return Boolean(gl); } catch { return false; }
})();
if (!canDraw) still();
else document.fonts.ready.then(() => import('./stage')).then(({ createStage }) => {
  const stage = createStage($<HTMLCanvasElement>('#stage'), calm);
  set = stage.set;
  root.classList.add('js', 'gl'); // 'js' again in case the six-second fallback in index.html already showed the stills
  showLevel();
  stage.onHold((name) => {
    if (name === 'doorstep' && !calm) setTimeout(() => { if (!touched) showRoas(1); }, 900);
    if (name === 'cricket' && !calm) setTimeout(() => { if (!bowled) bowl(); }, 700);
  });
}).catch(still);
