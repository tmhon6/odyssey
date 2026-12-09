"""Level 18: Penelope. 9:45 pm, an arcade "attract mode".

The game plays itself. Minu drifts off to sleep in the bottom bunk while
the day floats by, then answers Appa's last question: yes.
"""
import math
import random

import pygame

from . import audio, gfx
from .engine import Scene

THOUGHTS = [
    "jinu in the bathroom again and the bus coming",
    "hot waffles hot ones he said",
    "the dino socks were on the floor the whole time",
    "rhino crashing right through the laundry",
    "the visor flashing red and me ducking down low",
    "cerberus licking my hand his tail going wag wag",
    "bob turning his cube and yellowy glowing",
    "jinu counting to twenty but he skipped fourteen",
    "appa smells like airplanes",
    "tomorrow is another day maybe pancakes",
]
FLOATERS = ["waffle", "bus", "visor", "cerberus_sit", "toothbrush", "milk",
            "sneakers", "hotwaffle", "socks", "treat"]
YES = ["yes", "yes", "I", "said", "yes", "I", "will", "yes"]

T_THOUGHTS = 5.0
T_DAD = 70.0
T_YES = 76.0
T_FADE = 84.0
T_END = 89.0


class Level18(Scene):
    def __init__(self, game):
        super().__init__(game)
        self.t = 0.0
        rnd = random.Random(18)
        self.floaters = []
        for i in range(15):
            self.floaters.append({
                "name": FLOATERS[i % len(FLOATERS)], "start": 2 + i * 4.4,
                "y": rnd.randint(28, 96), "speed": rnd.uniform(16, 24), "wob": rnd.uniform(0, 6)})
        self.stars = [(rnd.randint(0, 255), rnd.randint(0, 120)) for _ in range(30)]

    def enter(self):
        audio.music("m_lullaby", 0.55)

    def update(self, dt, c):
        self.t += dt
        if self.t >= T_FADE - 1 and self.t < T_FADE:
            audio.fade_music(4000)
        if self.t >= T_END and c.pressed:
            self.game.level_done(18)

    def draw(self, s):
        t = self.t
        s.fill((8, 10, 30))
        for i, (x, y) in enumerate(self.stars):
            if int(t * 1.5 + i) % 5:
                s.set_at((x, y), (120, 120, 170))
        # window and moon
        gfx.rect(s, (20, 26, 60), 170, 24, 60, 50)
        gfx.disc(s, (240, 240, 200), 210, 46, 12)
        gfx.disc(s, (20, 26, 60), 216, 42, 10)
        gfx.frame(s, (60, 60, 90), 170, 24, 60, 50)
        gfx.rect(s, (60, 60, 90), 199, 24, 1, 50)
        # floating memories
        for f in self.floaters:
            age = t - f["start"]
            if age < 0:
                continue
            x = 270 - age * f["speed"]
            if x < -40:
                continue
            y = f["y"] + math.sin(age * 0.8 + f["wob"]) * 6
            gfx.sprite(s, f["name"], x, y, scale=2, alpha=150)
        self.draw_bunks(s, t)
        # sleepy thoughts
        if T_THOUGHTS <= t < T_DAD - 2:
            i = int((t - T_THOUGHTS) / 6.3)
            if i < len(THOUGHTS):
                local = (t - T_THOUGHTS) - i * 6.3
                a = min(1, local / 1.0, max(0, (6.0 - local) / 1.0))
                self._soft_text(s, THOUGHTS[i], 196, a)
        if T_DAD <= t < T_YES + 1:
            a = min(1, (t - T_DAD) / 1.0)
            self._soft_text(s, "Appa: Are you going to be a good boy?", 186, a, (250, 220, 150))
        if t >= T_YES:
            n = min(len(YES), 1 + int((t - T_YES) / 0.9))
            words = YES[:n]
            line = " ".join(words)
            self._soft_text(s, line, 206, 1)
            if n == len(YES):
                gfx.text(s, "yes", 128, 56, (255, 240, 200), scale=3, align="center")
        if int(t) % 2 == 0 and t < T_FADE:
            gfx.text(s, "DEMO", 250, 4, (90, 90, 130), align="right")
        if t >= T_FADE:
            veil = pygame.Surface((256, 240))
            veil.set_alpha(int(255 * min(1, (t - T_FADE) / 3.5)))
            s.blit(veil, (0, 0))
        if t >= T_END and int(t * 2) % 2:
            gfx.text(s, "Press any button", 128, 200, (110, 110, 150), align="center")

    def draw_bunks(self, s, t):
        wood = (70, 44, 24)
        gfx.rect(s, wood, 20, 90, 5, 90)
        gfx.rect(s, wood, 150, 90, 5, 90)
        # top bunk: Jinu
        gfx.rect(s, wood, 20, 116, 135, 4)
        gfx.rect(s, (40, 50, 110), 25, 108, 125, 8)
        gfx.rect(s, (200, 200, 210), 28, 103, 18, 6)
        gfx.disc(s, (200, 150, 120), 38, 104, 5)
        gfx.disc(s, gfx.PAL["h"], 37, 101, 4)
        for i in range(3):
            phase = (t * 0.6 + i * 0.33) % 1
            gfx.text(s, "z", 50 + i * 6 + phase * 6, 98 - phase * 14 - i * 3, (120, 120, 170))
        # bottom bunk: Minu with Bob, Yellowy and Rhino
        gfx.rect(s, wood, 20, 172, 135, 5)
        gfx.rect(s, (110, 40, 40), 25, 162, 125, 10)
        gfx.rect(s, (200, 200, 210), 28, 156, 18, 7)
        gfx.disc(s, (200, 150, 120), 38, 158, 6)
        gfx.disc(s, gfx.PAL["h"], 37, 154, 5)
        breathe = int(math.sin(t * 1.2) * 1)
        gfx.sprite(s, "bob", 54, 148 + breathe, alpha=220)
        gfx.sprite(s, "yellowy", 74, 152 + breathe, alpha=220)
        gfx.sprite(s, "rhino", 90, 150 + breathe, alpha=220)

    def _soft_text(self, s, text, y, a, color=(200, 200, 240)):
        if a <= 0:
            return
        layer = pygame.Surface((256, 12), pygame.SRCALPHA)
        gfx.text(layer, text, 128, 2, color, align="center")
        layer.set_alpha(int(255 * a))
        s.blit(layer, (0, y))
