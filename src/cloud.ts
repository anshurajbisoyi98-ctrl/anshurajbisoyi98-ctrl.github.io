import { S, clamp } from './film.ts';

/** Clouds. Every change of place happens inside one, so the flight never cuts. */
export const ss = (a: number, b: number, v: number) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const rnd = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
const puffs = [0, 1, 2].map((i) => { const p = new Image(); p.src = `${import.meta.env.BASE_URL}film/puff${i}.webp`; return p; });
const tinted: HTMLCanvasElement[][] = [];

function tint(k: number) {
  if (tinted[k]) return tinted[k];
  if (!puffs.every((p) => p.complete && p.naturalWidth)) return null;
  return tinted[k] = puffs.map((p) => {
    const c = document.createElement('canvas'), g = c.getContext('2d')!;
    c.width = c.height = 384;
    g.drawImage(p, 0, 0, 384, 384);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = S[k].c[0]; g.fillRect(0, 0, 384, 384);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(p, 0, 0, 384, 384);
    return c;
  });
}

/** u runs from -1 to 1; the place changes at 0, where the cloud covers everything. */
export function cloud(x: CanvasRenderingContext2D, W: number, H: number, k: number, u: number) {
  const im = tint(k), full = 1 - ss(.1, .5, Math.abs(u)), m = Math.max(W, H * 1.3);
  if (im) for (let i = 0; i < 26; i++) {
    const p = (u + 1) * .95 - rnd(i, 1) * 1.05;
    if (p <= 0 || p >= .9) continue;
    const z = Math.max(.12, 1.15 - p * 1.2), s = m * .5 / z, d = .18 / z;
    x.globalAlpha = ss(0, .22, p) * (1 - ss(.62, .9, p)) * .95;
    x.drawImage(im[i % 3], W / 2 + (rnd(i, 2) - .5) * 2.3 * m * d * 1.5 - s / 2, H / 2 + (rnd(i, 3) - .5) * 1.7 * m * d * 1.2 - s / 2, s, s);
  }
  if (full > 0) {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, S[k].c[0]); g.addColorStop(1, S[k].c[1]);
    x.globalAlpha = full; x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (im) for (let i = 0; i < 7; i++) {
      const p = (rnd(i, 7) + u * 1.5 + 2) % 1, s = Math.max(W, H) * (.7 + p * 1.1);
      x.globalAlpha = full * Math.sin(p * Math.PI) * .75;
      x.drawImage(im[i % 3], W * (.5 + (rnd(i, 8) - .5) * (1 + p)) - s / 2, H * (.5 + (rnd(i, 9) - .5) * (1 + p)) - s / 2, s, s);
    }
  }
  x.globalAlpha = 1;
}
