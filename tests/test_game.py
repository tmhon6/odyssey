"""Quick checks that the four levels and the multiplayer link work.

Run with:  python -m pytest tests
"""
import os
import random
import sys

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")
os.environ.setdefault("SDL_AUDIODRIVER", "dummy")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import pytest  # noqa: E402

from game import level12, net, netplay  # noqa: E402
from game.engine import Game  # noqa: E402


@pytest.fixture(scope="module")
def game():
    return Game()


def tick(g, secs):
    for _ in range(int(secs * 60)):
        g.step(1 / 60)


def test_level1_can_be_won(game):
    g = game
    g.memory, g.day_mode = {}, True
    L = g.make_level(1)
    g._switch(L)

    def at(room, x):
        L.room, L.x = room, x

    def a():
        L.press_a()
        L.check_win()

    def b():
        L.press_b()
        L.show_pack = False
        L.check_win()

    def take(item):
        f = [f for f in L.floor if f[0] == item][0]
        at(f[1], f[2])
        a()
        assert L.holding == item

    at(2, 64); a(); at(2, 120); a()           # milk + cup
    assert L.holding == "glass"
    at(1, 150); a()
    at(2, 30); a(); at(2, 182); a()           # frozen waffle into the toaster
    tick(g, 3)
    take("hotwaffle"); at(1, 150); a()
    at(0, 150); a()                           # Rhino charges the laundry
    tick(g, 1.5)
    assert not L.laundry
    for item in ["rhino", "bob", "lunchbox", "yellowy", "homework"]:
        take(item)
        b()
    tick(g, 5)
    at(0, 150); a(); at(1, 150); a()          # shirt from the dresser
    tick(g, 31); take("socks"); at(1, 150); a()
    tick(g, 31); take("sneakers"); at(1, 150); a()
    assert L.state == "win"
    assert "l1_time_left" in g.memory


def test_level1_bus_clock_restart_keeps_items(game):
    g = game
    L = g.make_level(1)
    g._switch(L)
    L.packed = ["bob"]
    L.clock = 0.01
    tick(g, 0.1)
    assert L.state == "honk"
    L.state_t = 2
    g.controls._sticky.add("a")
    tick(g, 0.05)
    assert L.state == "play" and L.clock > 290 and L.packed == ["bob"]


def test_bout_dodge_star_and_knockout():
    random.seed(1)
    st = level12.new_bout()
    none = {0: {"held": set(), "pressed": set()}}
    level12.step(st, none, 3)                 # intro ends
    assert st["phase"] == "fight"
    st["sy"].update(mode="tell", atk="belly", t=0.1)
    level12.step(st, {0: {"held": {"left"}, "pressed": {"left"}}}, 1 / 60)
    for _ in range(10):
        level12.step(st, none, 1 / 60)
    assert st["sy"]["mode"] == "open"
    assert st["stars"] == 1                   # a perfect dodge earns a star
    for _ in range(30):
        level12.step(st, none, 1 / 60)
    st["sy"]["stam"] = 10
    level12.step(st, {0: {"held": {"up"}, "pressed": {"a"}}}, 1 / 60)
    assert st["phase"] == "sydown"


def test_bout_haymaker_hits_if_you_dont_duck():
    st = level12.new_bout()
    st["phase"] = "fight"
    st["sy"].update(mode="tell", atk="haymaker", t=0.01)
    level12.step(st, {0: {"held": set(), "pressed": set()}}, 1 / 60)
    assert st["f"][0]["hp"] < 100 and st["f"][0]["state"] == "hit"


def test_three_phone_bout_over_loop_link():
    net.LINK_CLASS = net.LoopLink
    try:
        games = [Game(), Game(), Game()]

        def frames(n, held=None):
            for _ in range(n):
                for i, g in enumerate(games):
                    g.controls._keys = set((held or {}).get(i, ()))
                    g.step(1 / 60)

        def press(i, btn):
            games[i].controls._sticky.add(btn)
            frames(1, {i: [btn]})
            frames(1)

        h = games[0]
        h.go(netplay.HostLobby(h), fade=False)
        frames(2)
        code = h.scene.code
        for i in (1, 2):
            g = games[i]
            g.go(netplay.JoinScene(g), fade=False)
            frames(1)
            g.scene.digits = [int(ch) for ch in code]
            press(i, "a")
        frames(5)
        press(2, "right")
        frames(5)
        assert h.net.kinds == {0: "minu", 1: "rhino", 2: "yellowy"}
        press(0, "start")
        frames(240)
        assert [type(g.scene).__name__ for g in games] == ["BoutScene", "GuestBout", "GuestBout"]
        st = h.scene.st
        press(1, "tag")
        frames(10)
        assert st["f"][st["act"]]["kind"] == "rhino"
        assert games[2].net.state["act"] == st["act"]   # guests see the same bout
        games[1].quit_to_title()
        frames(5)
        assert st["f"][st["act"]]["kind"] == "minu"     # Minu steps back in
        for g in games:
            g.quit_to_title()
    finally:
        net.LINK_CLASS = None
        net.LoopHub.rooms.clear()


@pytest.mark.parametrize("n", [1, 12, 17, 18])
def test_each_level_runs_and_draws(game, n):
    game._switch(game.make_level(n))
    for btn in ["right", "a", "b", "down", "left", "up", "a"]:
        game.controls._sticky.add(btn)
        tick(game, 0.3)
    tick(game, 3)
