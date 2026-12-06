// Level 2's math problems: easy sums first, then take-aways, times tables, number patterns and
// "what's missing". Each has the answer and three choices.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const ROUNDS = 10;
const int = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));

export function makeProblem(i, rnd = Math.random) {
  let text, answer;
  const kind = i < 2 ? 0 : i < 4 ? 1 : i < 6 ? 2 : i < 8 ? 3 : 4;
  if (kind === 0) { const a = int(rnd, 4, 19), b = int(rnd, 3, 15); text = `${a} + ${b} = ?`; answer = a + b; }
  else if (kind === 1) { const a = int(rnd, 20, 60), b = int(rnd, 5, 19); text = `${a} − ${b} = ?`; answer = a - b; }
  else if (kind === 2) { const a = int(rnd, 3, 9), b = int(rnd, 3, 9); text = `${a} × ${b} = ?`; answer = a * b; }
  else if (kind === 3) { const s = int(rnd, 2, 9), d = int(rnd, 3, 8); text = `${s}, ${s + d}, ${s + 2 * d}, ${s + 3 * d}, ?`; answer = s + 4 * d; }
  else { const a = int(rnd, 4, 9), b = int(rnd, 3, 9); text = `${a} × ? = ${a * b}`; answer = b; }
  const set = new Set([answer]);
  while (set.size < 3) {
    const off = int(rnd, 1, Math.max(3, Math.round(answer * 0.2))) * (rnd() < 0.5 ? -1 : 1);
    if (answer + off > 0) set.add(answer + off);
  }
  const choices = [...set].sort(() => rnd() - 0.5);
  return { text, answer, choices };
}
