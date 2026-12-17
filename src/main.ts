import './style.css';
import Lenis from 'lenis';
import type { Name } from './stage';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;

if (!calm) new Lenis({ autoRaf: true, anchors: true, lerp: 0.14 });
// Keyboard focus follows an in-page link, as it would without smooth scrolling
document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => a.addEventListener('click', () => {
  const to = document.getElementById(a.hash.slice(1));
  if (to) { to.tabIndex = -1; to.focus({ preventScroll: true }); }
}));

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

let seed = 3;
$('#break-ice').addEventListener('click', () => { set('ice', ++seed); });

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

// The 3D loads after the words. If it can't run, the still pictures of the same worlds stay in place.
const still = () => root.classList.remove('js');
document.fonts.ready.then(() => import('./stage')).then(({ createStage }) => {
  const stage = createStage($<HTMLCanvasElement>('#stage'), calm);
  set = stage.set;
  root.classList.add('gl');
  showLevel();
  stage.onHold((name) => { if (name === 'doorstep' && !calm) setTimeout(() => { if (!touched) showRoas(1); }, 900); });
}).catch(still);
