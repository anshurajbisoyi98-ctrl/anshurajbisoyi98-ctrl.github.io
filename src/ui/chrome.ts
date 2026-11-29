import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { lenis, onFrame } from '../engine/loop';

// Header and pill take the colour of whatever ground is actually under them. Sampling the point beats
// scroll-trigger toggles, which can land in the wrong order after a jump.
export function grounds() {
  const header = document.getElementById('header')!;
  const cta = document.getElementById('sticky-cta')!;
  const under = (y: number) => {
    for (const el of document.elementsFromPoint(innerWidth / 2, y)) {
      const g = el.closest<HTMLElement>('main [data-ground]');
      if (g) return g.dataset.ground!;
    }
    return 'dark';
  };
  let n = 0;
  onFrame(() => {
    if (n++ % 6) return;
    const h = under(32), c = under(innerHeight - 46);
    if (header.dataset.ground !== h) header.dataset.ground = h;
    if (cta.dataset.ground !== c) cta.dataset.ground = c;
  });
}

export function stickyCta(motion: boolean) {
  const cta = document.getElementById('sticky-cta')!;
  const show = () => gsap.to(cta, { y: 0, opacity: 1, duration: motion ? 0.24 : 0, ease: 'flight', overwrite: true });
  const hide = () => gsap.to(cta, { y: 24, opacity: 0, duration: motion ? 0.2 : 0, ease: 'flight', overwrite: true });
  // Out of the way once the real contact controls are on screen.
  ScrollTrigger.create({ trigger: '.contact-ground', start: 'top 65%', onEnter: hide, onLeaveBack: show });
  return show;
}

// In-page jumps cut like a film edit instead of scrubbing through every pinned scene on the way.
export function cuts(motion: boolean) {
  const veil = document.getElementById('veil')!;
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href')!.slice(1);
    const target = id === 'top' ? document.body : document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    const jump = () => {
      if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
      else target.scrollIntoView();
      ScrollTrigger.update();
      const focusable = target.matches('section, main, body') ? target : null;
      if (focusable && focusable !== document.body) { focusable.setAttribute('tabindex', '-1'); focusable.focus({ preventScroll: true }); }
    };
    if (!motion) return jump();
    gsap.timeline()
      .to(veil, { opacity: 1, duration: 0.18, ease: 'flight' })
      .add(jump)
      .to(veil, { opacity: 0, duration: 0.24, ease: 'flight' });
  });
}
