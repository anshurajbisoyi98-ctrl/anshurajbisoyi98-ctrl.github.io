/** Doorstep ROAS's own decision, ported from code/memo/decide.py in the newproject repository, for its COD sample. */

export interface AdSet { key: string; name: string; spend: number; price: number; meta: number; delivered: number; lost: number; open: number; cap: number }
export interface Row extends AdSet { best: number; likely: number; worst: number; verdict: 'move' | 'wait' | 'skip'; amount: number }

export const BUDGET = 60000;
/** Ten days of spend, a seven-day budget, and the client's "don't more than double any ad set" */
const doubled = (spend: number) => (2 * spend * 7) / 10;
export const SAMPLE: AdSet[] = [
  { key: 'A', name: 'Serum', spend: 40000, price: 1000, meta: 3.1, delivered: 48, lost: 32, open: 44, cap: doubled(40000) },
  { key: 'B', name: 'Night cream', spend: 30000, price: 1100, meta: 77 / 30, delivered: 55, lost: 5, open: 10, cap: doubled(30000) },
];

const logFactorial = [0];
const lf = (n: number): number => {
  for (let i = logFactorial.length; i <= n; i++) logFactorial.push(logFactorial[i - 1]! + Math.log(i));
  return logFactorial[n]!;
};

/** The 90% quantile of Beta(lost + 1, delivered + 1). With whole numbers its CDF is a binomial tail. */
export function worstLossRate(lost: number, delivered: number): number {
  const n = lost + delivered + 1;
  let low = 0, high = 1;
  for (let i = 0; i < 50; i++) {
    const x = (low + high) / 2, a = Math.log(x), b = Math.log(1 - x);
    let below = 0;
    for (let k = lost + 1; k <= n; k++) below += Math.exp(lf(n) - lf(k) - lf(n - k) + k * a + (n - k) * b);
    if (below < 0.9) low = x; else high = x;
  }
  return high;
}

export function decide(limit: number, aLost: number): { rows: Row[]; left: number } {
  const meets = (roas: number) => roas >= limit - 1e-9;
  const rows = SAMPLE.map((s): Row => {
    const lost = s.key === 'A' ? aLost : s.lost, delivered = s.key === 'A' ? 80 - aLost : s.delivered;
    const roas = (rate: number) => (s.price * (delivered + s.open * (1 - rate))) / s.spend;
    const best = roas(0), likely = roas(lost / (lost + delivered)), worst = roas(worstLossRate(lost, delivered));
    return { ...s, lost, delivered, best, likely, worst, verdict: !meets(best) ? 'skip' : !meets(worst) ? 'wait' : 'move', amount: 0 };
  });
  let left = BUDGET;
  for (const r of rows.filter((r) => r.verdict === 'move').sort((a, b) => b.worst - a.worst)) {
    r.amount = Math.floor(Math.min(left, r.cap));
    left -= r.amount;
  }
  return { rows, left };
}
