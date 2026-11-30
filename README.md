# Odyssey

One day with Minu and Jinu: an 8-bit style game for kids, based on Homer's
*Odyssey* and James Joyce's *Ulysses*. Each level plays like a different
classic kind of game.

**Play it:** https://tmhon6.github.io/odyssey/ (works best on a phone; tap
"Ready to start!" once to begin).

© 2026 Tae. All rights reserved. Free to play for personal use.

## What's in this first build

| Level | Time | Plays like | What happens |
|---|---|---|---|
| 1. Telemachus | 7:30 am | point-and-click adventure | Jinu is locked in the bathroom. Meet his 5 demands and pack the backpack before the 5-minute bus clock runs out. |
| 12. Cyclops | 4:30 pm | behind-the-back boxing | Read Sy's tells, dodge, then counter. Cartoon punches only. 1 to 3 players. |
| 17. Ithaca | 9:15 pm | text adventure | Help Jinu brush his teeth with a word menu, then answer Dad's questions about the day. |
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

Every push to `main` runs the checks, builds the web version and publishes
it to GitHub Pages (see `.github/workflows/web.yml`). Pull requests run the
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
