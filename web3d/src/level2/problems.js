// Level 2's math problems climb a ladder: easy sums, bigger sums, take-aways, times tables, sharing
// (division), "times before plus", squares, powers, factorials, logarithms, and a boss problem at the
// end: ln(1) or 6!, then 2¹⁰ or log₂ 1024. Each problem has the answer, three choices and, for new notation, a
// small tip line. Wrong choices come from the mistakes kids really make (2¹⁰ → 20, 5! → 15).
// Board text uses ^{...} for a superscript and _{...} for a subscript; drawn by drawMath in main.js.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const ROUNDS = 12;
const int = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const tri = (n) => (n * (n + 1)) / 2;

// The rungs of the ladder, one per round.
export const LADDER = ['add', 'add2', 'take', 'times', 'share', 'order', 'square', 'power', 'factorial', 'log', 'boss1', 'boss2'];

// Seconds on the fuse: the harder rungs get a bit more time.
export const fuseFor = (i) => 8 + Math.min(i, ROUNDS - 1) * 0.5;

function power(rnd, b, e, tip = true) {
  return {
    text: `${b}^{${e}} = ?`, answer: b ** e,
    tip: tip ? `${b}^{${e}} means ${Array(e).fill(b).join(' × ')}` : '',
    mistakes: [b * e, b ** (e - 1), b ** (e + 1), e ** b, b + e],
  };
}
function factorial(n, tip = true) {
  return {
    text: `${n}! = ?`, answer: fact(n),
    tip: tip ? `${n}! means ${Array.from({ length: n }, (_, j) => n - j).join(' × ')}` : '',
    mistakes: [tri(n), n * (n - 1), fact(n - 1), fact(n + 1), n * n, fact(n) / 2],
  };
}
function log(rnd, base, x, tip = true) {
  const name = base === 'e' ? 'ln' : `log_{${base}}`;
  const answer = base === 'e' ? Math.round(Math.log(x)) : Math.round(Math.log(x) / Math.log(base));
  return {
    text: `${name}(${x}) = ?`, answer,
    tip: tip ? (base === 'e' ? 'ln(1): e (about 2.7) to what power makes 1?' : `${name}(${x}): ${base} to what power makes ${x}?`) : '',
    mistakes: base === 'e' ? [1, 10, 2] : [x / base, x / 2, answer + 1, answer - 1, base * answer],
  };
}

function rung(kind, rnd) {
  switch (kind) {
    case 'add': { const a = int(rnd, 4, 12), b = int(rnd, 3, 9); return { text: `${a} + ${b} = ?`, answer: a + b, mistakes: [a + b + 1, a + b - 1, a + b + 10] }; }
    case 'add2': { const a = int(rnd, 18, 59), b = int(rnd, 14, 39); const s = a + b; return { text: `${a} + ${b} = ?`, answer: s, mistakes: [s - 10, s + 10, s + 1, s - 1] }; }
    case 'take': { const a = int(rnd, 41, 92), b = int(rnd, 15, 38); const d = a - b; const noBorrow = Math.abs((a % 10) - (b % 10)) + (Math.floor(a / 10) - Math.floor(b / 10)) * 10; return { text: `${a} − ${b} = ?`, answer: d, mistakes: [noBorrow, d + 10, d - 10, d + 1, d - 1] }; }
    case 'times': { const a = int(rnd, 3, 9), b = int(rnd, 4, 9); const m = a * b; return { text: `${a} × ${b} = ?`, answer: m, mistakes: [m + a, m - a, m + b, m - b, a + b] }; }
    case 'share': { const b = int(rnd, 3, 9), q = int(rnd, 4, 9); return { text: `${b * q} ÷ ${b} = ?`, answer: q, mistakes: [q + 1, q - 1, q + 2, b] }; }
    case 'order': { const a = int(rnd, 2, 9), b = int(rnd, 2, 6), c = int(rnd, 3, 7); return { text: `${a} + ${b} × ${c} = ?`, answer: a + b * c, tip: 'Times comes before plus!', mistakes: [(a + b) * c, a + b + c, a * b + c] }; }
    case 'square': { const n = int(rnd, 4, 12); return { text: `${n}^{2} = ?`, answer: n * n, tip: `${n}^{2} means ${n} × ${n}`, mistakes: [2 * n, n * n + n, n * n - n, (n + 1) * (n + 1), n + 2] }; }
    case 'power': { const [b, e] = pick(rnd, [[2, 5], [2, 6], [2, 7], [3, 3], [3, 4], [10, 3], [5, 3]]); return power(rnd, b, e); }
    case 'factorial': return factorial(rnd() < 0.6 ? 5 : 4);
    case 'log': { const [b, x] = pick(rnd, [[2, 8], [2, 16], [2, 32], [10, 100], [10, 1000]]); return log(rnd, b, x); }
    case 'boss1': return rnd() < 0.7 ? log(rnd, 'e', 1) : factorial(6, false); // ln keeps its tip: e is new
    default: return rnd() < 0.7 ? power(rnd, 2, 10, false) : log(rnd, 2, 1024, false); // the final boss
  }
}

export function makeProblem(i, rnd = Math.random) {
  const kind = LADDER[Math.min(i, LADDER.length - 1)];
  const { text, answer, tip = '', mistakes = [] } = rung(kind, rnd);
  const ok = (v) => Number.isInteger(v) && v >= 0 && v !== answer;
  const pool = [...new Set(mistakes.filter(ok))].sort(() => rnd() - 0.5);
  const set = new Set([answer, ...pool.slice(0, 2)]);
  while (set.size < 3) {
    const off = int(rnd, 1, Math.max(3, Math.round(answer * 0.2))) * (rnd() < 0.5 ? -1 : 1);
    if (ok(answer + off)) set.add(answer + off);
  }
  const choices = [...set].sort(() => rnd() - 0.5);
  return { kind, text, tip, answer, choices };
}

// Splits board text into pieces: { t, sup } / { t, sub } / { t } for drawing (and tests).
export function mathParts(s) {
  const out = [];
  const re = /([\^_])\{([^}]*)\}/g;
  let last = 0, m;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ t: s.slice(last, m.index) });
    out.push(m[1] === '^' ? { t: m[2], sup: true } : { t: m[2], sub: true });
    last = re.lastIndex;
  }
  if (last < s.length) out.push({ t: s.slice(last) });
  return out;
}
