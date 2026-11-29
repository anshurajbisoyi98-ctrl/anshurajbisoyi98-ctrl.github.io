import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

type Frame = (time: number, deltaMs: number) => void;
const subscribers = new Set<Frame>();

export let lenis: Lenis | null = null;

// One requestAnimationFrame for the whole page: GSAP's ticker drives Lenis, ScrollTrigger and Three.
export function startLoop(smooth: boolean) {
  if (smooth) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
  }
  gsap.ticker.lagSmoothing(0);
  gsap.ticker.add((time, deltaMs) => {
    lenis?.raf(time * 1000);
    for (const f of subscribers) f(time, deltaMs);
  });
}

export function onFrame(f: Frame) {
  subscribers.add(f);
  return () => subscribers.delete(f);
}
