"""Title, level select, level cards and credits."""
import math

from . import audio, gfx
from .engine import COPYRIGHT, DAY_ORDER, LEVELS, Scene


def draw_copyright(s, y):
    lines = gfx.wrap(COPYRIGHT, 41)
    for i, line in enumerate(lines):
        gfx.text(s, line, 128, y + i * 9, "G", align="center")


def menu(s, items, sel, x, y, gap=14):
    for i, label in enumerate(items):
        on = i == sel
        gfx.text(s, label, x, y + i * gap, "y" if on else "w", align="center")
        if on:
            w = gfx.text_width(label)
            gfx.sprite(s, "star_small", x - w // 2 - 10, y + i * gap + 2)
            gfx.sprite(s, "star_small", x + w // 2 + 7, y + i * gap + 2)


class TitleScene(Scene):
    ITEMS = ["Play the day", "Pick a level", "Boxing with friends", "Credits"]

    def __init__(self, game):
        super().__init__(game)
        self.sel = 0
        self.t = 0

    def enter(self):
        audio.music("m_title")

    def update(self, dt, c):
        self.t += dt
        if c.p("up"):
            self.sel = (self.sel - 1) % len(self.ITEMS)
            audio.play("blip")
        if c.p("down"):
            self.sel = (self.sel + 1) % len(self.ITEMS)
            audio.play("blip")
        if c.p("a") or c.p("start"):
            audio.play("select")
            g = self.game
            if self.sel == 0:
                g.memory = {}
                g.start_level(1, day=True)
            elif self.sel == 1:
                g.go(LevelSelectScene(g))
            elif self.sel == 2:
                from .netplay import FriendsMenu
                g.go(FriendsMenu(g))
            else:
                g.go(CreditsScene(g))

    def draw(self, s):
        s.fill((16, 20, 56))
        for i in range(40):
            x = (i * 53) % 256
            y = (i * 37) % 110
            if (i + int(self.t * 2)) % 7:
                s.set_at((x, y), (200, 200, 255))
        gfx.disc(s, "y", 226, 104, 12)
        gfx.rect(s, (30, 60, 40), 0, 132, 256, 108)
        gfx.text(s, "ODYSSEY", 128, 26, "y", scale=4, align="center", shadow="r")
        gfx.text(s, "One day with Minu and Jinu", 128, 64, "w", align="center")
        bob = int(math.sin(self.t * 4) * 2)
        gfx.sprite(s, "minu_a" if int(self.t * 3) % 2 else "minu_b", 62, 98)
        gfx.sprite(s, "jinu", 84, 108)
        gfx.sprite(s, "bob", 150, 106 + bob)
        gfx.sprite(s, "yellowy", 172, 92 - bob)
        gfx.sprite(s, "rhino", 188, 110)
        menu(s, self.ITEMS, self.sel, 128, 142)
        draw_copyright(s, 212)


class LevelSelectScene(Scene):
    def __init__(self, game):
        super().__init__(game)
        self.sel = 0

    def update(self, dt, c):
        n = len(DAY_ORDER) + 1
        if c.p("up"):
            self.sel = (self.sel - 1) % n
            audio.play("blip")
        if c.p("down"):
            self.sel = (self.sel + 1) % n
            audio.play("blip")
        if c.p("b"):
            audio.play("back")
            self.game.go(TitleScene(self.game))
        elif c.p("a") or c.p("start"):
            audio.play("select")
            if self.sel == len(DAY_ORDER):
                self.game.go(TitleScene(self.game))
            else:
                self.game.start_level(DAY_ORDER[self.sel], day=False)

    def draw(self, s):
        s.fill((10, 10, 30))
        gfx.text(s, "PICK A LEVEL", 128, 20, "y", scale=2, align="center")
        for i, n in enumerate(DAY_ORDER):
            name, time, blurb = LEVELS[n]
            y = 56 + i * 34
            on = i == self.sel
            gfx.rect(s, (40, 40, 90) if on else (20, 20, 50), 16, y - 4, 224, 30)
            if on:
                gfx.frame(s, "y", 16, y - 4, 224, 30)
            gfx.text(s, "Level %d: %s" % (n, name), 24, y, "y" if on else "w")
            gfx.text(s, time, 232, y, "G", align="right")
            gfx.text(s, blurb, 24, y + 12, "G")
        on = self.sel == len(DAY_ORDER)
        gfx.text(s, "Back", 128, 200, "y" if on else "w", align="center")
        gfx.text(s, "A: play   B: back", 128, 224, "g", align="center")


class CardScene(Scene):
    """The title card shown before each level."""
    STYLE = {
        1: "a point-and-click adventure",
        12: "a boxing bout",
        17: "a text adventure",
        18: "a dream",
    }
    LINES = {
        1: "Jinu has locked himself in the bathroom, and the bus comes in 5 minutes.",
        12: "Sy, the big kid at the park, won't let Minu and Jinu walk home.",
        17: "Appa is home from his trip. Time for teeth, and for talking about the day.",
        18: "The light is off. The day floats by.",
    }

    def __init__(self, game, n):
        super().__init__(game)
        self.n = n
        self.t = 0

    def enter(self):
        audio.music(None)
        audio.play("bell")

    def update(self, dt, c):
        self.t += dt
        if (self.t > 0.6 and (c.p("a") or c.p("start"))) or self.t > 6:
            self.game.go(self.game.make_level(self.n))

    def draw(self, s):
        s.fill((0, 0, 0))
        name, time, _ = LEVELS[self.n]
        gfx.text(s, "LEVEL %d" % self.n, 128, 50, "G", scale=2, align="center")
        gfx.text(s, name.upper(), 128, 76, "y", scale=3, align="center")
        gfx.text(s, time, 128, 110, "w", align="center")
        gfx.text(s, "Plays like " + self.STYLE[self.n], 128, 124, "B", align="center")
        for i, line in enumerate(gfx.wrap(self.LINES[self.n], 36)):
            gfx.text(s, line, 128, 150 + i * 11, "w", align="center")
        if self.t > 0.6 and int(self.t * 2) % 2:
            gfx.text(s, "Press A", 128, 210, "g", align="center")


class CreditsScene(Scene):
    LINES = [
        ("ODYSSEY", "y", 3),
        ("One day with Minu and Jinu", "w", 1),
        ("", "w", 1),
        ("Based on Homer's Odyssey", "G", 1),
        ("and James Joyce's Ulysses", "G", 1),
        ("", "w", 1),
        ("STARRING", "y", 1),
        ("Minu and Jinu", "w", 1),
        ("Bob, Yellowy and Rhino", "w", 1),
        ("Sy and Cerberus", "w", 1),
        ("Appa", "w", 1),
        ("", "w", 1),
        ("MADE BY", "y", 1),
        ("TM Hong", "w", 1),
        ("", "w", 1),
        ("Placeholder art and music", "G", 1),
        ("for this first build", "G", 1),
        ("", "w", 1),
        ("THE END", "y", 2),
    ]

    def __init__(self, game):
        super().__init__(game)
        self.y = 240.0
        self.t = 0

    def enter(self):
        audio.music("m_title", 0.4)

    def update(self, dt, c):
        self.t += dt
        speed = 60 if c.h("a") else 18
        self.y = max(self.y - speed * dt, 20 - self._height() + 150)
        if self.t > 1 and (c.p("b") or c.p("start")):
            self.game.quit_to_title()
        if self.t > 1 and c.p("a") and self.y <= 20 - self._height() + 150:
            self.game.quit_to_title()

    def _height(self):
        return sum(9 * sc + 6 for _, _, sc in self.LINES)

    def draw(self, s):
        s.fill((0, 0, 20))
        y = self.y
        for line, color, sc in self.LINES:
            if -30 < y < 200:
                gfx.text(s, line, 128, int(y), color, scale=sc, align="center")
            y += 9 * sc + 6
        gfx.rect(s, (0, 0, 20), 0, 200, 256, 40)
        draw_copyright(s, 210)
