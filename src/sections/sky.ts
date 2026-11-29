import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { glSection, setView, getEarth } from '../engine/gl';
import { VIEWS, mixView } from '../engine/flight';
import { onFrame } from '../engine/loop';

export function statement(motion: boolean) {
  const el = document.getElementById('content')!;
  // Register the start of each segment: the camera must not jump ahead when a section first touches the screen.
  glSection(el, motion ? VIEWS.hero1 : VIEWS.climb);
  ScrollTrigger.create({
    trigger: el, start: 'top bottom', end: 'bottom top',
    onUpdate: (st) => setView(el, motion ? mixView(VIEWS.hero1, VIEWS.climb, Math.min(1, st.progress * 2)) : VIEWS.climb),
  });
  if (!motion) return;
  const split = SplitText.create(el.querySelector('.statement-text'), { type: 'lines', aria: 'none' });
  // 0.45 keeps waiting lines above 3:1 for large text while still reading as 'not yet'.
  gsap.fromTo(split.lines, { opacity: 0.45 }, {
    opacity: 1, ease: 'none', stagger: 0.5,
    scrollTrigger: { trigger: el, start: 'top 75%', end: 'bottom 70%', scrub: true },
  });
}

export function values(motion: boolean) {
  const el = document.getElementById('values')!;
  const items = [...el.querySelectorAll<HTMLElement>('.value')];
  glSection(el, motion ? VIEWS.climb : VIEWS.values);

  const rag = [...el.querySelectorAll('.rag-steps li')];
  let ragTimer = 0;
  const live = (i: number) => {
    el.querySelector('.topo')?.classList.toggle('is-live', i === 1);
    clearInterval(ragTimer);
    if (i === 0) {
      let s = 0;
      const step = () => rag.forEach((li, k) => li.classList.toggle('is-on', k === s));
      step();
      ragTimer = window.setInterval(() => { s = (s + 1) % rag.length; step(); }, motion ? 1300 : 2600);
    }
  };

  if (!motion) {
    ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onToggle: (st) => st.isActive ? live(0) : live(-1) });
    rag.forEach((li) => li.classList.add('is-on'));
    return;
  }

  el.classList.add('is-pinned');
  let current = -1;
  const show = (i: number) => {
    if (i === current) return;
    const prev = items[current];
    const next = items[i];
    current = i;
    if (prev) gsap.to(prev, { opacity: 0, y: -24, duration: 0.5, ease: 'flight', onComplete: () => prev.classList.remove('is-on') });
    next.classList.add('is-on');
    gsap.fromTo(next, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, ease: 'flight' });
    live(i);
  };
  show(0);
  ScrollTrigger.create({
    trigger: el, start: 'top top', end: '+=200%', pin: el.querySelector('.values-stage'),
    onUpdate: (st) => {
      setView(el, mixView(VIEWS.climb, VIEWS.values, st.progress));
      show(Math.min(items.length - 1, Math.floor(st.progress * items.length)));
    },
    onLeave: () => live(-1), onEnterBack: () => live(current),
  });
}

export function world(motion: boolean) {
  const el = document.getElementById('world')!;
  const stage = el.querySelector<HTMLElement>('.world-stage')!;
  const list = el.querySelector<HTMLElement>('.pins')!;
  // The pinned stage gets a transform, which would trap a fixed layer; project a visual copy from <body>
  // and keep the real list in place for assistive tech.
  const pins = list.cloneNode(true) as HTMLElement;
  pins.setAttribute('aria-hidden', 'true');
  pins.removeAttribute('aria-label');
  document.body.appendChild(pins);
  const items = [...pins.querySelectorAll<HTMLElement>('.pin')];
  // The dot stays on the true location; only the tag moves.
  for (const p of items) if (p.dataset.dy) p.style.setProperty('--dy', `${p.dataset.dy}px`);
  glSection(el, VIEWS.world0);

  let inView = false;
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; }).observe(el);
  onFrame(() => {
    const earth = getEarth();
    if (!earth?.ready) return;
    if (!pins.classList.contains('is-projected')) { pins.classList.add('is-projected'); list.classList.add('sr-only'); }
    pins.style.visibility = inView ? 'visible' : 'hidden';
    if (!inView) return;
    // The globe is on a fixed canvas, so pins are fixed too and shown only inside the section's visible slice.
    const r = el.getBoundingClientRect();
    for (const p of items) {
      const { x, y, facing } = earth.project(+p.dataset.lat!, +p.dataset.lon!);
      p.style.transform = `translate3d(${x}px, ${y - 16 + Number(p.dataset.dy ?? 0)}px, 0)`; // dy separates neighbouring tags
      p.classList.toggle('is-up', facing && y > r.top + 24 && y < r.bottom - 24);
      // Flip left only when the tag overflows on the right and actually fits on the left.
      const w = p.offsetWidth + 32;
      p.classList.toggle('flip', x + w > innerWidth && x - w > 0);
    }
  });

  if (!motion) {
    ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onEnter: () => setView(el, VIEWS.world0) });
    return;
  }
  ScrollTrigger.create({
    trigger: el, start: 'top top', end: '+=200%', pin: stage, scrub: true,
    onUpdate: (st) => setView(el, mixView(VIEWS.world0, VIEWS.world1, st.progress)),
  });
}

// The landing clip plays only while the contact sky is on screen.
export function contactSky() {
  const sky = document.querySelector('.contact-sky')!;
  const video = sky.querySelector('video')!;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) {
      if (video.preload === 'none') { video.preload = 'auto'; video.load(); }
      video.play().catch(() => { /* blocked or missing: the poster stays */ });
    } else video.pause();
  }, { threshold: 0.25 }).observe(sky);
}
