import { gsap } from 'gsap';
import { glSection, setView } from '../engine/gl';
import { VIEWS, mixView } from '../engine/flight';

export function hero(motion: boolean) {
  const section = document.getElementById('hero')!;
  const stage = section.querySelector<HTMLElement>('.hero-stage')!;
  const desktop = matchMedia('(min-width: 768px)').matches;
  // On phones the hero stays the pre-rendered still: no WebGL until the first section below.
  if (desktop) glSection(section, VIEWS.hero0);
  if (!motion) return;

  const canopy = stage.querySelector('.canopy');
  const [a, b] = stage.querySelectorAll('.half');
  const burner = stage.querySelector('.afterburner');
  let fired = false;

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section, start: 'top top', end: '+=250%', pin: stage, scrub: true,
      onUpdate: (st) => {
        if (desktop) setView(section, mixView(VIEWS.hero0, VIEWS.hero1, st.progress));
        if (st.progress > 0.96 && !fired) {
          fired = true;
          gsap.fromTo(burner, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.4, ease: 'flight',
            onComplete: () => { gsap.to(burner, { opacity: 0, duration: 0.3 }); } });
        }
        if (st.progress < 0.5) fired = false;
      },
    },
  });
  // Accelerating approach, then the frame dissolves: the camera ends on the far side of the glass.
  tl.to(canopy, { scale: 5, duration: 1, ease: 'power2.in' }, 0)
    .to(canopy, { opacity: 0, duration: 0.28 }, 0.72)
    .to(a, { xPercent: -130, duration: 0.6 }, 0)
    .to(b, { xPercent: 130, duration: 0.6 }, 0)
    .to(stage.querySelectorAll('.hero-tag, .hero-more'), { opacity: 0, duration: 0.25 }, 0);
  if (!desktop) tl.to(stage.querySelector('.hero-poster img'), { scale: 1.18, duration: 1 }, 0);
}

// First paint: the name halves settle once. The canopy never moves on entrance.
export function heroEntrance() {
  const halves = document.querySelectorAll('.hero .half');
  // Pixel x, not xPercent: the scroll scrub owns xPercent, and the two compose instead of fighting.
  // No fade: the name paints on the first frame (under the preloader), which keeps LCP early.
  return gsap.fromTo(halves, { x: (i) => (i ? 48 : -48) },
    { x: 0, duration: 1.1, ease: 'flight', stagger: 0.08 });
}
