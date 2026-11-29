import { onFrame } from '../engine/loop';

// Reads the real frame interval of the page's one loop. No smoothing toward 60: it reports what it sees.
export function startFps() {
  const out = document.querySelector<HTMLElement>('[data-fps]');
  const strip = document.querySelector<HTMLCanvasElement>('.fps-strip');
  if (!out || !strip) return;
  const ctx = strip.getContext('2d');
  const samples: number[] = [];
  let acc = 0, frames = 0, visible = false;

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(strip);

  onFrame((_t, dt) => {
    if (dt <= 0 || dt > 250) return; // tab switches, not frames
    samples.push(dt);
    if (samples.length > 96) samples.shift();
    acc += dt; frames++;
    if (acc >= 250) {
      out.textContent = String(Math.round(1000 / (acc / frames)));
      acc = 0; frames = 0;
    }
    if (visible && ctx) draw(ctx, strip, samples);
  });
}

function draw(ctx: CanvasRenderingContext2D, c: HTMLCanvasElement, s: number[]) {
  const w = c.width, h = c.height, bw = w / 96;
  ctx.clearRect(0, 0, w, h);
  // The 16.7 ms line is the 60 fps budget; bars above it are frames that missed.
  const y60 = h - (16.7 / 50) * h;
  ctx.fillStyle = 'rgba(244,239,232,0.25)';
  ctx.fillRect(0, y60, w, 1);
  s.forEach((ms, i) => {
    const bh = Math.min(h, (ms / 50) * h);
    ctx.fillStyle = ms > 20 ? '#F4EFE8' : '#86C8FF'; // afterburner orange is reserved for the boost state
    ctx.fillRect(i * bw, h - bh, Math.max(1, bw - 1), bh);
  });
}
