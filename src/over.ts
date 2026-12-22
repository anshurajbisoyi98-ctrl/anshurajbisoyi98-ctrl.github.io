// The over that the Gullycast world bowls, shared by the words and the 3D so they always show the same score.
// A made-up match: Gully XI are 38/1 after five overs when the page opens. 7 is a wicket.
export const OVER = [1, 4, 0, 6, 7, 2];
const START = { runs: 38, wickets: 1, balls: 30 };

export function score(bowled: number) {
  const n = bowled % 48; // eight overs later the sample match starts again
  let { runs, wickets } = START;
  for (let i = 0; i < n; i++) { const r = OVER[i % 6]; if (r === 7) wickets++; else runs += r; }
  const balls = START.balls + n, last = n ? OVER[(n - 1) % 6] : -1;
  return { runs, wickets, overs: `${Math.floor(balls / 6)}.${balls % 6}`, last, inOver: n % 6 || (n ? 6 : 0) };
}
