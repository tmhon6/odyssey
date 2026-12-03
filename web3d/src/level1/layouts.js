// The house can be laid out a few ways, and each new morning (after a win) uses the next one:
//   A         the house as designed (the default),
//   mirrored  the same house flipped left to right,
//   shuffled  layout A or the mirror, with the loose things moved to each other's places and
//             rooms swapped: downstairs, upstairs, or both, in turn.
// The rules in logic.js always work in one set of coordinates. "flip" only changes how the
// world is drawn and how the stick is read, so every layout is as walkable as the first.
export const LAYOUTS = ['A', 'mirrored', 'shuffled'];

export function layoutForDay(day = 0, kind = null) {
  day = Math.max(0, Math.floor(day) || 0);
  kind = LAYOUTS.includes(kind) ? kind : LAYOUTS[day % LAYOUTS.length];
  // The drawing data is the mirror of layout A, so layout A is the flipped one.
  const flip = kind === 'A' || (kind === 'shuffled' && Math.floor(day / LAYOUTS.length) % 2 === 0);
  const shuffled = kind === 'shuffled';
  const turn = Math.floor(day / LAYOUTS.length) % 3;          // both floors, then downstairs, then upstairs
  const rooms = { down: shuffled && turn !== 2, up: shuffled && turn !== 1 };
  return { day, kind, flip, shuffle: shuffled ? day + 1 : 0, rooms };
}
