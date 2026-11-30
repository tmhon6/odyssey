"""Headless play-tester: drive the game with scripted button presses and
save screenshots. Used during development.

    python tools/playtest.py SCRIPT OUTDIR

SCRIPT is a text file of lines:  wait SECONDS | press BUTTON | hold BUTTON SECONDS
| shot NAME | level N | eval PYTHON
"""
import os
import sys

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")
os.environ.setdefault("SDL_AUDIODRIVER", "dummy")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import pygame  # noqa: E402

from game.engine import Game  # noqa: E402

DT = 1 / 60


def run(script, outdir):
    os.makedirs(outdir, exist_ok=True)
    g = Game()
    c = g.controls

    def frames(n, held=()):
        for _ in range(n):
            c._keys = set(held)
            g.step(DT)

    for raw in open(script):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        cmd, *args = line.split(" ", 1)
        arg = args[0] if args else ""
        if cmd == "wait":
            frames(int(float(arg) * 60))
        elif cmd == "press":
            for b in arg.split("+"):
                c._sticky.add(b)
            frames(1, arg.split("+"))
            frames(2)
        elif cmd == "hold":
            b, secs = arg.split()
            frames(int(float(secs) * 60), b.split("+"))
        elif cmd == "shot":
            pygame.image.save(g.window, os.path.join(outdir, arg + ".png"))
        elif cmd == "level":
            g.go(g.make_level(int(arg)), fade=False)
        elif cmd == "eval":
            exec(arg, {"g": g, "s": g.scene})
        else:
            raise SystemExit("unknown command " + cmd)
    print("ok, scene =", type(g.scene).__name__)


if __name__ == "__main__":
    run(sys.argv[1], sys.argv[2])
