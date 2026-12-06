// Level 8: Lestrygonians, 12:15 pm, the cafeteria. A falling-block puzzle: Jinu's lunch drops onto his
// tray in pieces (sandwich, carrots, pizza, broccoli, apple, milk). Fill a row and a giant big kid
// chomps it up. If the tray overflows, a food fight clears it (no game over). Clear five rows to get a
// neat tray and find a seat.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, THREE, animateKid, mat } from '../kit/kit.js';
import { COLS, ROWS, PIECES, rotate, fits, place, clearRows } from './blocks.js';

const GOAL = 8;

level({
  n: 8,
  intro: 'Lunch time! Stack Jinu\'s lunch neatly on his tray. Fill a whole row and one of the giant big kids chomps it up. Eight rows and Jinu can find a seat.',
  how: ['Left and right: drag or flick on the left (or arrows).', '<b>TURN</b> (or Space / up) turns the piece. <b>DROP</b> (or Shift / down) drops it.', 'If the tray fills up, food fight! It clears and you keep going.'],
  a: 'TURN', b: 'DROP',
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#f6efe2', sun: 2.2, dir: [3, 10, 8], hemi: 1.25, ground: '#a09070' });
    scene.add(box(30, 0.2, 20, '#d9d2c3', [0, -0.1, 0]));
    scene.add(box(30, 10, 0.2, '#e8e1cf', [0, 5, -6]));
    // long cafeteria tables in the back
    for (const x of [-7, 7]) scene.add(box(5, 0.15, 1.6, '#7aa6c2', [x, 1.5, -4]));
    // the tray, standing up like a game board
    const tray = box(COLS + 0.6, ROWS + 0.6, 0.3, '#5e8aa8', [0, ROWS / 2 + 0.2, -0.3]);
    scene.add(tray, box(COLS + 1, 0.4, 1, '#4a6e88', [0, 0.1, 0]));
    // the big kids who chomp
    const giants = [-1, 1].map((s, i) => {
      const g = cast.kid(['#c94f4f', '#5f6fc9'][i], { scale: 2.4 });
      g.position.set(s * (COLS / 2 + 2.6), 0, -2.2); g.rotation.y = -s * 0.5;
      scene.add(g);
      return g;
    });
    const jinu = cast.jinu();
    jinu.position.set(-COLS / 2 - 1.4, 0, 1.4); jinu.rotation.y = 0.5; scene.add(jinu);
    const cellGeo = new THREE.BoxGeometry(0.94, 0.94, 0.6);
    const cells = [];
    const cellMesh = (color) => { const m = new THREE.Mesh(cellGeo, mat(color, { rough: 0.55 })); m.castShadow = true; scene.add(m); cells.push(m); return m; };
    const at = (x, y) => new THREE.Vector3(x - (COLS - 1) / 2, y + 0.7, 0);
    let grid, cur, fall, cleared, chompT, fights;
    function spawn() {
      const p = PIECES[Math.floor(Math.random() * PIECES.length)];
      cur = { ...p, cells: p.cells.map((c) => [...c]), x: Math.floor(COLS / 2) - 1, y: ROWS - 2 };
      if (!fits(grid, cur.cells, cur.x, cur.y)) {
        grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
        fights++;
        k.big('FOOD FIGHT!<small>The tray is cleared</small>', 2); k.play('splash');
      }
      k.say(`Here comes: <b>${cur.name}</b>`, 1.2);
    }
    function draw() {
      for (const m of cells) scene.remove(m);
      cells.length = 0;
      grid.forEach((row, y) => row.forEach((c, x) => { if (c) cellMesh(c).position.copy(at(x, y)); }));
      if (cur) for (const [cx, cy] of cur.cells) cellMesh(cur.color).position.copy(at(cur.x + cx, cur.y + cy));
    }
    function lock() {
      grid = place(grid, cur.cells, cur.x, cur.y, cur.color);
      k.play('land');
      const r = clearRows(grid);
      grid = r.grid;
      if (r.count) {
        cleared += r.count; chompT = 1;
        k.big(r.count > 1 ? `CHOMP ×${r.count}!` : 'CHOMP!'); k.play('stomp');
        k.score(`Rows ${Math.min(cleared, GOAL)} / ${GOAL}`);
        if (cleared >= GOAL) { cur = null; draw(); k.remember({ level8: { fights } }); k.win('The tray is neat, the giants are full, and Jinu finds a quiet seat by the window to eat his sandwich.', 'Lunch is served!'); return; }
      }
      spawn();
    }
    return {
      reset() { grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null)); cleared = 0; chompT = 0; fights = 0; fall = 0; spawn(); draw(); k.goal('Fill rows on the tray'); k.score(`Rows 0 / ${GOAL}`); },
      update(dt, t, mode) {
        if (mode === 'play' && cur) {
          let d;
          let changed = false;
          while ((d = input.dir())) {
            if (d === 'left' && fits(grid, cur.cells, cur.x - 1, cur.y)) { cur.x--; changed = true; }
            if (d === 'right' && fits(grid, cur.cells, cur.x + 1, cur.y)) { cur.x++; changed = true; }
            if (d === 'up') input._a++;
            if (d === 'down') input._b++;
          }
          if (input.pressA()) {
            const r = rotate(cur.cells);
            for (const kick of [0, -1, 1, -2]) if (fits(grid, r, cur.x + kick, cur.y)) { cur.cells = r; cur.x += kick; changed = true; k.play('tap'); break; }
          }
          if (input.pressB()) { while (fits(grid, cur.cells, cur.x, cur.y - 1)) cur.y--; lock(); changed = true; fall = 0; }
          fall += dt;
          if (cur && fall > Math.max(0.22, 0.65 - cleared * 0.06)) {
            fall = 0;
            if (fits(grid, cur.cells, cur.x, cur.y - 1)) cur.y--; else lock();
            changed = true;
          }
          if (changed) draw();
        }
        chompT = Math.max(0, chompT - dt);
        giants.forEach((g, i) => {
          g.rotation.x = chompT > 0 ? Math.sin(chompT * 12 + i) * 0.15 + 0.15 : 0;
          animateKid(g, dt, false, chompT > 0.5 ? 'cheer' : null, t);
        });
        animateKid(jinu, dt, false, mode === 'won' ? 'cheer' : null, t);
        const portrait = camera.aspect < 1;
        camera.position.set(0, ROWS / 2 + 1, portrait ? 26 : 16.5);
        camera.lookAt(0, ROWS / 2, 0);
      },
    };
  },
});
