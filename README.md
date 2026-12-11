# Odyssey

One day with Minu and Jinu: an 8-bit style game for kids, based on Homer's
*Odyssey* and James Joyce's *Ulysses*. Each level plays like a different
classic kind of game.

**Play it:** https://tmhon6.github.io/odyssey/ and pick a version:

- **Smooth 3D** (https://tmhon6.github.io/odyssey/3d/): all four levels (1, 12, 17 and 18). Best on a phone held sideways.
- **8-bit** (https://tmhon6.github.io/odyssey/8bit/): Levels 1, 12, 17 and 18. Tap "Ready to start!" once to begin.

While playing, the **8-BIT** button (top bar in 3D) or the **3D** button (bottom right in 8-bit) switches to
the other version at the same level. Tap it twice, so a stray tap doesn't end the level. On a computer, press Tab.

© 2026 TM Hong. All rights reserved. Free to play for personal use.

## Smooth 3D version (in progress)

The game is moving from 8-bit to smooth 3D, drawn with
[three.js](https://threejs.org/) (MIT license). It uses WebGPU where the
browser has it and falls back to WebGL 2 everywhere else, so it runs on
phones. Everything (the house, Minu, Jinu, the stuffed animals, the sounds and
the music) is made in code, with no model or image files.

Level 1 is the first level in 3D: a made-up two-storey brick house on a
tree-lined street, seen from the driveway side like a dollhouse. Downstairs are
the living room with the front door, the dining room, the kitchen and the front
hall with the stairs. Upstairs are Mom and Appa's room, the guest room, Minu and
Jinu's bedroom, the hall, and the bathroom where Jinu is locked in. Down the
steps from the kitchen is the basement: a den with a sofa and TV, the laundry
room, a pantry, a storage closet and an unfinished part with boxes and an old
bike. Outside are
the street with its big trees, the porch, the driveway, the deck and the garage.
Each time you win, the next morning starts in a different layout of the house.
Layout A comes first, then the mirror image, then a shuffled morning where the
loose things have swapped places and rooms have swapped too: the living room
and dining room trade furniture downstairs, and our bedroom and the guest room
upstairs (one floor or both, in turn). Big furniture is solid, so Minu walks
around it. `?layout=A`, `?layout=mirrored` or
`?layout=shuffled` picks one, and `?day=N` picks a morning.
After Level 1, the day goes on in 3D:

- **Level 12** (`3d/level12.html`), Cyclops, 4:30 pm: a boxing bout in the park, seen
  from just behind Minu like the classic boxing games. Sy's one-lens visor flashes red
  before his big swing (duck), he stomps before a belly bump (dodge), and he winks
  before a trick (stay still). Punch while he's wobbly. A dodge just in time earns a
  star for a STAR punch, Cerberus sits for a treat, and Rhino charges in once. On a
  phone: ◀ ▼ ▶ on the left, the punches, STAR, TREAT and RHINO on the right. On a
  computer: arrows or A / D to dodge, S to duck, J and K to punch, L for a star
  punch, T for a treat, R for Rhino. Boxing with friends on several phones is still
  in the 8-bit version.
- **Level 17** (`3d/level17.html`), Ithaca, 9:15 pm: a text adventure in green letters
  over the picture. Tap a verb and a thing (TAKE + BRUSH), or type it, and the words
  play out in the bathroom: the toothbrush, the toothpaste, Jinu scrubbing, the cup.
  Then in the bedroom Appa sits on the edge of the bunk and asks four questions about
  the day, with answers from what happened in Levels 1 and 12.
- **Level 18** (`3d/level18.html`), Penelope, 9:45 pm: the dream. It plays by itself,
  like an arcade demo: the lamp is off, the things of the day float through the
  moonlight, and Minu answers Appa's last question: yes.

The levels share the look and the picture-quality settings of Level 1
(`web3d/src/stage.js`). The night rooms are in `web3d/src/night/rooms.js`, and Sy,
Cerberus, Appa and the little things of the day are in `web3d/src/cast.js`.

The controls work like Legend of Octo's. On a phone (best held sideways), put
your thumb anywhere on the left half of the screen and drag to walk; push
all the way to run. **JUMP** jumps, and the beds and sofas are bouncy: jump onto
one and Minu keeps bouncing, higher each time. Walk onto the stairs to go up or down (the basement steps start at the doorway
in the kitchen). Walk up to a thing
and press **A** to use it (a ring shows what A will use, and a label says
what it will do). Backpack things go straight into the backpack, and A with
nothing in reach puts down what Minu holds. Eighteen glass marbles are hidden
around the house (some only a big bounce can reach): run through one to pick it
up. The win screen shows how long the morning took, the best time, and the
marbles found.
The camera follows behind Minu like an adventure game and swings round
smoothly as Minu walks. Drag anywhere on the right half (away from the buttons)
to turn and tilt the view; walking follows the way you're looking, and a double
tap there puts the view back. Pinch with two fingers to zoom in and out (on a
computer, use the mouse wheel and drag with the mouse to turn). Walls between
the camera and Minu turn see-through, so Minu never gets lost behind one. When
the next thing to do is off screen, a yellow sign at the edge points the way. The first tap goes full screen, and ⛶ toggles it. A floating star
shows what to do next. Tap a place (or click it) and Minu walks there by
itself, finding the way around furniture and up or down stairs; tap a thing and
Minu walks up to it and uses it. G walks Minu to the next thing to do and does
it (so does tapping the yellow sign).

| Keyboard | |
|---|---|
| WASD | Run (hold Shift to walk) |
| Arrow keys / mouse drag | Turn and tilt the view (the right thumb) |
| Mouse wheel, + / − | Zoom in and out |
| Space | Use the thing in reach, or jump if there's nothing |
| E / Z | A: use |
| J / C | Jump |
| B | Look in the backpack |
| X | Put down |
| 1–5 | Cameras: follow (the default), dollhouse, close up, bird's-eye, movie |
| R | Reset the view |
| G | Follow the star (walk to the next thing and do it) |
| Click | Walk to that place or thing |
| ? | Show the keys |
| P / Enter / Esc | Pause |

There is a piano in the living room. Press **A** by it to sit down and play,
with the middle row of letters (A S D F G H J K L ; ') for the white keys and the
row above (W E T Y U O P) for the black keys, or by tapping the keys on screen.
Esc stands up.

```sh
cd web3d
npm install
npm run dev        # play at the address it prints; open it on a phone on the same Wi-Fi
npm test           # check the Level 1 rules
npm run build      # makes web3d/dist
```

Add `?webgl` to the address to force WebGL 2. The picture has three quality
levels: phones start on Medium and computers on High, slow frames step it down,
and the pause menu changes it. `?q=high`, `?q=medium` or `?q=low` picks one.

- `site/index.html`: the start page, where you pick the 3D or 8-bit version.
- `web3d/src/main.js`: starts three.js, the camera, lights, the stick, buttons and keys, and the on-screen panels.
- `web3d/src/level1/logic.js`: Level 1's rules, with no drawing, so they can be tested. The rooms, walls and doorways are listed here, and the house is drawn from them.
- `web3d/src/render.js`: the golden morning look: sky, sun and shadows, ambient occlusion, bloom, a gentle film grade, quality levels.
  Ideas from [golden-line](https://github.com/StarKnightt/golden-line) (MIT); the code is our own.
- `web3d/src/level1/house.js`, `view.js`: the 3D house (with the basement) and how Level 1 is drawn.
- `web3d/src/level1/layouts.js`: the house layouts and which one each morning uses.
- `web3d/src/level1/scenery.js`: the garden, sunbeams through the windows with dust, and the hidden ceilings.
- `web3d/src/models.js`, `textures.js`, `audio.js`: characters and things, textures, sounds. The realistic surfaces
  (brick, oak, plaster, tile, fabric, bark, lawn) are baked in code from noise, with normal and roughness maps.
- `web3d/src/foliage.js`: trees, shrubs and grass made of branches and leaf cards.

## What's in this first build

| Level | Time | Plays like | What happens |
|---|---|---|---|
| 1. Telemachus | 7:30 am | point-and-click adventure | Jinu is locked in the bathroom. Meet his 5 demands and pack the backpack before the 5-minute bus clock runs out. |
| 12. Cyclops | 4:30 pm | behind-the-back boxing | Read Sy's tells, dodge, then counter. Cartoon punches only. 1 to 3 players. |
| 17. Ithaca | 9:15 pm | text adventure | Help Jinu brush his teeth with a word menu, then answer Appa's questions about the day. |
| 18. Penelope | 9:45 pm | attract mode | The game plays itself as Minu falls asleep. |

"Play the day" runs the four levels in order. "Pick a level" jumps to one.
All art, music and names are original placeholders; the real assets come later.

## Controls

| | Phone | Keyboard |
|---|---|---|
| Move | on-screen D-pad | arrow keys or WASD |
| A (act, confirm) | A | X, K or Space |
| B (back, backpack) | B | Z, J or Backspace |
| Start (pause) | START | Enter or P |
| Tag (Level 12) | TAG | T or C |

Gamepads work too. In Level 17, older kids can also type commands like
`take brush` and press Enter.

### Level 12 moves

- When Sy's visor **flashes red**, he swings: press **down** to duck.
- When he **stomps**, he belly bumps: press **left or right** to dodge.
- When he **winks**, it's a trick: **don't move**.
- After a dodge or duck he is open for about a second: punch with **A** and **B**.
- A well-timed dodge earns a star. **Up + A** throws a Star Punch.
- When Cerberus barks, **down + B** tosses him a treat.
- Playing alone, **TAG** calls Rhino to charge in once.

## Boxing with friends (Level 12 on several phones)

1. Player 1 picks **Boxing with friends > Host a bout**. A 4-digit room code appears.
2. Players 2 and 3 open the same page on their phones, pick **Join a bout**, and enter the code.
3. Player 2 is Rhino (slow, strong punches). Player 3 picks Bob (quick jabs) or Yellowy (fast dodges).
4. Player 1 presses START. Each phone shows the ring; tap **TAG** to switch into the ring when the fighter gets tired.

The phones find each other through the free public PeerJS matchmaking server
(they need internet access), then send the game straight between the phones
over WebRTC. Being on the same Wi-Fi gives the smoothest connection.
Player 1's phone runs the bout, so keep it awake.

## Running and building

The game is Python with [pygame-ce](https://pyga.me/). The web version is
made with [pygbag](https://pygame-web.github.io/).

```sh
pip install pygame-ce pygbag pytest
python main.py                 # play on a computer
python -m pytest tests         # run the checks
python -m pygbag .             # play the web version at http://localhost:8000
python tools/make_sounds.py    # remake the placeholder sounds (needs ffmpeg)
```

Every push to `main` runs the checks, builds both web versions and publishes
them to GitHub Pages with the start page (see `.github/workflows/web.yml`). Pull requests run the
checks and the build without publishing.

### Code map

- `main.py`: starts the game.
- `game/engine.py`: the game loop, scene changes, pause, and the day's order.
- `game/controls.py`: the on-screen pad, keyboard and gamepad.
- `game/level1.py`, `level12.py`, `level17.py`, `level18.py`: the levels.
- `game/netplay.py`, `game/net.py`: hosting and joining a multi-phone bout.
- `game/gfx.py`, `font.py`, `sprites.py`: drawing, the pixel font and placeholder art.
- `game/audio.py`, `assets/sfx/`: placeholder sounds and music.
- `game/web/peerjs.min.js`: [PeerJS](https://peerjs.com/) 1.5.4 (MIT license, see `PEERJS-LICENSE`).

For testing multiplayer without internet, run a local PeerJS server and add
`?peer=127.0.0.1:9000` to the page address.
