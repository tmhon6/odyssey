// Level 8's falling-block rules: a tray grid, lunch pieces made of squares, turning, fitting, and
// clearing full rows. Rows count up from the bottom (y = 0).
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const COLS = 7, ROWS = 11;
export const PIECES = [
  { name: 'a sandwich 🥪', color: '#d9a54a', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  { name: 'carrot sticks 🥕', color: '#f28c28', cells: [[0, 0], [1, 0], [2, 0]] },
  { name: 'a slice of pizza 🍕', color: '#f2c14a', cells: [[0, 0], [1, 0], [2, 0], [0, 1]] },
  { name: 'broccoli 🥦', color: '#4f9a3f', cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
  { name: 'an apple 🍎', color: '#d94040', cells: [[0, 0]] },
  { name: 'a milk carton 🥛', color: '#f4f4f0', cells: [[0, 0], [0, 1]] },
  { name: 'a cookie 🍪', color: '#a8743a', cells: [[0, 0], [1, 0]] },
];

export function rotate(cells) {
  const r = cells.map(([x, y]) => [y, -x]);
  const mx = Math.min(...r.map((c) => c[0])), my = Math.min(...r.map((c) => c[1]));
  return r.map(([x, y]) => [x - mx, y - my]);
}
export function fits(grid, cells, ox, oy) {
  return cells.every(([x, y]) => {
    const gx = ox + x, gy = oy + y;
    return gx >= 0 && gx < COLS && gy >= 0 && (gy >= ROWS || !grid[gy][gx]);
  });
}
export function place(grid, cells, ox, oy, color) {
  const g = grid.map((row) => [...row]);
  for (const [x, y] of cells) if (oy + y < ROWS) g[oy + y][ox + x] = color;
  return g;
}
export function clearRows(grid) {
  const keep = grid.filter((row) => row.some((c) => !c));
  const count = grid.length - keep.length;
  while (keep.length < ROWS) keep.push(Array(COLS).fill(null));
  return { grid: keep, count };
}
