import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';

// A mood shot, not a spinner: one runway light, the name, then a cut into the cockpit.
export function preloader(): Promise<void> {
  const el = document.getElementById('preloader');
  if (!el || getComputedStyle(el).display === 'none') return Promise.resolve();
  const light = el.querySelector('.runway-light');
  const split = SplitText.create(el.querySelectorAll('.pl-line'), { type: 'lines', mask: 'lines', aria: 'none' });

  return new Promise((resolve) => {
    const tl = gsap.timeline({ onComplete: () => { el.remove(); resolve(); } });
    tl.fromTo(light, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 1.2, ease: 'flight' }, 0)
      .from(split.lines, { yPercent: 110, duration: 1.0, ease: 'flight', stagger: 0.08 }, 0.3)
      .to(split.lines, { yPercent: -110, duration: 0.6, ease: 'flight', stagger: 0.05 }, 1.6)
      .to(light, { opacity: 0, scale: 1.4, duration: 0.6, ease: 'flight' }, 1.7)
      .to(el, { opacity: 0, duration: 0.5, ease: 'flight' }, 2.0);
  });
}
