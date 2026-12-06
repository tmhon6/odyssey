// Level 3's playground maze: a grid of hedges (1) and paths (0), with a few extra gaps so there are
// loops to run round, and a step-by-step route finder for whoever is "it".
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export function makeMaze(w, h, rnd = Math.random) {
  const N = w * 2 + 1, M = h * 2 + 1;
  const g = Array.from({ length: M }, () => Array(N).fill(1));
  const seen = new Set();
  const stack = [[0, 0]];
  seen.add('0,0');
  g[1][1] = 0;
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy, dx, dy])
      .filter(([x, y]) => x >= 0 && y >= 0 && x < w && y < h && !seen.has(`${x},${y}`));
    if (!next.length) { stack.pop(); continue; }
    const [x, y, dx, dy] = next[Math.floor(rnd() * next.length)];
    seen.add(`${x},${y}`);
    g[cy * 2 + 1 + dy][cx * 2 + 1 + dx] = 0;
    g[y * 2 + 1][x * 2 + 1] = 0;
    stack.push([x, y]);
  }
  // knock out some inner walls for loops
  for (let i = 0; i < w * h * 0.35; i++) {
    const x = 1 + Math.floor(rnd() * (N - 2)), y = 1 + Math.floor(rnd() * (M - 2));
    if (g[y][x] === 1 && ((g[y][x - 1] === 0 && g[y][x + 1] === 0) || (g[y - 1][x] === 0 && g[y + 1][x] === 0))) g[y][x] = 0;
  }
  return g;
}

/** The first tile to step to on the shortest path from `from` to `to` ([x, y] tiles), or null. */
export function nextStep(g, from, to) {
  const key = ([x, y]) => `${x},${y}`;
  const prev = new Map([[key(from), null]]);
  const q = [from];
  while (q.length) {
    const c = q.shift();
    if (c[0] === to[0] && c[1] === to[1]) {
      let p = c;
      while (prev.get(key(p)) && key(prev.get(key(p))) !== key(from)) p = prev.get(key(p));
      return key(p) === key(from) ? null : p;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = [c[0] + dx, c[1] + dy];
      if (g[n[1]]?.[n[0]] === 0 && !prev.has(key(n))) { prev.set(key(n), c); q.push(n); }
    }
  }
  return null;
}
