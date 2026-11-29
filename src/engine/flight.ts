import type { View } from './scene';

// The flight plan: dawn out over north India, climb, then orbit. The landing is footage (Flow F2).
export const VIEWS = {
  hero0:  { lat: 27, lon: 76, alt: 0.03, heading: 95, pitch: 12.5, fov: 50, sunHeading: 95, sunEl: -5 },
  hero1:  { lat: 27, lon: 76, alt: 0.03, heading: 95, pitch: 16.5, fov: 40, sunHeading: 95, sunEl: -5 },
  climb:  { lat: 27, lon: 76.6, alt: 0.06, heading: 95, pitch: -5, fov: 46, sunHeading: 95, sunEl: -3 },
  values: { lat: 27, lon: 77.2, alt: 0.09, heading: 100, pitch: -11, fov: 46, sunHeading: 98, sunEl: -1.5 },
  world0: { lat: 22, lon: 78, alt: 2.4, heading: 0, pitch: 0, fov: 30, sunHeading: 120, sunEl: 40, center: true, shift: [0.26, 0], shiftPortrait: [0, 0.08], fovPortrait: 80 },
  world1: { lat: -40, lon: 48, alt: 2.4, heading: 0, pitch: 0, fov: 30, sunHeading: 120, sunEl: 40, center: true, shift: [0.26, 0], shiftPortrait: [0, 0.08], fovPortrait: 80 },
} satisfies Record<string, View>;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function mixView(a: View, b: View, t: number): View {
  const k = Math.min(1, Math.max(0, t));
  let dLon = b.lon - a.lon;
  if (dLon > 180) dLon -= 360;
  if (dLon < -180) dLon += 360;
  const pick = k < 0.5 ? a : b;
  const mix2 = (x?: [number, number], y?: [number, number]) =>
    x && y ? [lerp(x[0], y[0], k), lerp(x[1], y[1], k)] as [number, number] : (k < 0.5 ? x : y);
  return {
    lat: lerp(a.lat, b.lat, k), lon: a.lon + dLon * k, alt: lerp(a.alt, b.alt, k),
    heading: lerp(a.heading, b.heading, k), pitch: lerp(a.pitch, b.pitch, k), fov: lerp(a.fov, b.fov, k),
    sunHeading: lerp(a.sunHeading, b.sunHeading, k), sunEl: lerp(a.sunEl, b.sunEl, k),
    center: pick.center, fovPortrait: pick.fovPortrait, drift: pick.drift, flare: lerp(a.flare ?? 0, b.flare ?? 0, k), shift: mix2(a.shift, b.shift), shiftPortrait: mix2(a.shiftPortrait, b.shiftPortrait),
  };
}
