import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { startLoop, lenis } from './engine/loop';
import { startGl } from './engine/gl';
import { startClocks } from './ui/clock';
import { startFps } from './ui/fps';
import { grounds, stickyCta, cuts } from './ui/chrome';
import { accordions } from './ui/accordion';
import { copyEmail } from './ui/copy';
import { preloader } from './sections/preloader';
import { hero, heroEntrance } from './sections/hero';
import { statement, values, world, contactSky } from './sections/sky';
import { missions } from './sections/missions';
import { reveals } from './sections/reveals';
import { airframe } from './sections/airframe';

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
CustomEase.create('flight', 'M0,0 C0.22,1 0.36,1 1,1');

const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.toggle('reduced', !motion);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

startLoop(motion);
startClocks();
startFps();
accordions(motion);
copyEmail();
cuts(motion);

// Layout-dependent triggers wait for the real font, or every pin would measure fallback metrics.
document.fonts.ready.then(async () => {
  hero(motion);
  statement(motion);
  values(motion);
  missions(motion);
  airframe(motion);
  world(motion);
  contactSky();
  grounds();
  const showCta = stickyCta(motion);
  if (motion) reveals();
  ScrollTrigger.refresh();

  if (motion) {
    lenis?.stop();
    await preloader();
    lenis?.start();
    heroEntrance();
  }
  showCta();
  // WebGL starts once the main thread is idle: the poster carries the hero until then.
  await new Promise<void>((r) => (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200)))(() => r(), { timeout: 1500 }));
  await startGl();
  ScrollTrigger.refresh();
});
