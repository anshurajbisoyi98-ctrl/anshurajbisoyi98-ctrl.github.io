import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// FLIP: the layout changes once, then only transforms and clip-path animate.
export function accordions(motion: boolean) {
  document.querySelectorAll<HTMLElement>('[data-accordion]').forEach((acc) => {
    acc.querySelectorAll<HTMLButtonElement>('.acc-head').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest<HTMLElement>('.acc-item')!;
        const body = document.getElementById(btn.getAttribute('aria-controls')!)!;
        const open = btn.getAttribute('aria-expanded') !== 'true';
        const after = [...acc.querySelectorAll<HTMLElement>('.acc-item')].filter((el) =>
          item.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
        const before = item.offsetHeight;

        btn.setAttribute('aria-expanded', String(open));
        if (open) body.hidden = false;
        const delta = (open ? item.offsetHeight : item.offsetHeight - body.offsetHeight) - before;

        if (!motion) {
          if (!open) body.hidden = true;
          ScrollTrigger.refresh();
          return;
        }
        if (open) {
          gsap.fromTo(after, { y: -delta }, { y: 0, duration: 0.24, ease: 'flight', clearProps: 'transform' });
          gsap.fromTo(body, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.24, ease: 'flight', clearProps: 'clipPath' });
          ScrollTrigger.refresh();
        } else {
          gsap.to(body, { clipPath: 'inset(0 0 100% 0)', duration: 0.16, ease: 'flight', onComplete: () => {
            body.hidden = true;
            gsap.set(body, { clearProps: 'clipPath' });
            gsap.fromTo(after, { y: -delta }, { y: 0, duration: 0.24, ease: 'flight', clearProps: 'transform' });
            ScrollTrigger.refresh();
          } });
        }
      });
    });
  });
}
