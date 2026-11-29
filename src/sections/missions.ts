import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';

export function missions(motion: boolean) {
  const section = document.getElementById('missions')!;
  const pin = section.querySelector<HTMLElement>('.missions-pin')!;
  const track = section.querySelector<HTMLElement>('.missions-track')!;
  const passes = [...track.querySelectorAll<HTMLElement>('.pass')];

  videos(passes);
  if (!motion) return;

  const mm = gsap.matchMedia();
  mm.add('(min-width: 768px)', () => {
    section.classList.add('is-horizontal');
    const distance = () => track.scrollWidth - innerWidth;
    const slide = gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: {
        trigger: pin, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: true,
        invalidateOnRefresh: true,
        // Non-directional: a fast fling into the pin must still land on the first pass, not skip it.
        snap: { snapTo: 1 / (passes.length - 1), directional: false, duration: { min: 0.3, max: 0.6 }, ease: 'flight', delay: 0.05 },
      },
    });
    passes.forEach((pass, i) => {
      const media = pass.querySelector('.pass-media');
      const title = pass.querySelector('.pass-title');
      const st = i === 0
        ? { trigger: pin, start: 'top 85%', end: 'top top' }
        : { trigger: pass, containerAnimation: slide, start: 'left right', end: 'left 35%' };
      gsap.fromTo(media, { clipPath: 'inset(14% 18%)' }, { clipPath: 'inset(0% 0%)', ease: 'none', scrollTrigger: { ...st, scrub: true } });
      reveal(title, i === 0 ? { trigger: pin, start: 'top 40%' } : { trigger: pass, containerAnimation: slide, start: 'left 60%' });
    });
    return () => section.classList.remove('is-horizontal');
  });
  mm.add('(max-width: 767px)', () => {
    passes.forEach((pass) => {
      gsap.fromTo(pass.querySelector('.pass-media'), { clipPath: 'inset(10% 8%)' }, {
        clipPath: 'inset(0% 0%)', ease: 'none', scrollTrigger: { trigger: pass, start: 'top bottom', end: 'top 30%', scrub: true },
      });
      reveal(pass.querySelector('.pass-title'), { trigger: pass, start: 'top 50%' });
    });
  });
}

function reveal(el: Element | null, scrollTrigger: ScrollTrigger.Vars) {
  if (!el) return;
  const split = SplitText.create(el, { type: 'lines', mask: 'lines', aria: 'none' });
  gsap.from(split.lines, { yPercent: 100, duration: 1.0, ease: 'flight', stagger: 0.08, scrollTrigger: { ...scrollTrigger, toggleActions: 'play none none reverse' } });
}

// One decoder at a time: a pass plays only while most of it is on screen.
function videos(passes: HTMLElement[]) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = e.target.querySelector('video');
      if (!v) continue;
      if (e.intersectionRatio >= 0.6) {
        if (v.preload === 'none') { v.preload = 'auto'; v.load(); }
        v.play().catch(() => { /* missing or blocked footage: the poster stays */ });
      } else v.pause();
    }
  }, { threshold: [0, 0.6] });
  for (const p of passes) {
    io.observe(p);
    const v = p.querySelector('video');
    v?.addEventListener('playing', () => p.classList.add('is-playing'), { once: true });
  }
}
