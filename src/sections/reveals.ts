import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';

// Only display type reveals. Body copy, tables and credits are simply there.
export function reveals() {
  const targets = document.querySelectorAll<HTMLElement>('.missions > .pair, .airframe .pair, .world-title, .quote .pair, .contact-line');
  targets.forEach((el) => {
    const split = SplitText.create(el.querySelectorAll(':scope > span'), { type: 'lines', mask: 'lines', aria: 'none' });
    gsap.from(split.lines, {
      yPercent: 100, duration: 1.1, ease: 'flight', stagger: 0.08,
      scrollTrigger: { trigger: el, start: 'top 80%', toggleActions: 'play none none none' },
    });
  });
  const email = document.querySelector('.contact .email');
  if (email) gsap.from(email, { opacity: 0, duration: 1.0, ease: 'flight', delay: 0.3, scrollTrigger: { trigger: email, start: 'top 90%' } });
}
