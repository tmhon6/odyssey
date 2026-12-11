"""The game loop, scene switching, pause menu and the day's running order."""
import asyncio
import sys

import pygame

from . import audio, gfx, sprites, switch
from .controls import CANVAS, SCREEN_H, Controls

WEB = sys.platform == "emscripten"
FPS = 60

COPYRIGHT = "© 2026 TM Hong. All rights reserved. Free to play for personal use."

# The levels in this first build, in the order the day is played.
LEVELS = {
    1: ("Telemachus", "7:30 am", "Get Jinu ready for the bus"),
    12: ("Cyclops", "4:30 pm", "The bout at Wightman Park"),
    17: ("Ithaca", "9:15 pm", "Appa is home"),
    18: ("Penelope", "9:45 pm", "Falling asleep"),
}
DAY_ORDER = [1, 12, 17, 18]


class Scene:
    pausable = False
    wants_tag = False

    def __init__(self, game):
        self.game = game

    def enter(self):
        pass

    def exit(self):
        pass

    def update(self, dt, c):
        pass

    def draw(self, s):
        pass


class Game:
    def __init__(self):
        pygame.init()
        flags = 0 if WEB else pygame.SCALED | pygame.RESIZABLE
        try:
            self.window = pygame.display.set_mode(CANVAS, flags)
        except pygame.error:
            self.window = pygame.display.set_mode(CANVAS)
        pygame.display.set_caption("Odyssey")
        self.screen = pygame.Surface((gfx.W, gfx.H))
        self.clock = pygame.time.Clock()
        self.controls = Controls()
        sprites.load()
        audio.init()
        try:
            pygame.joystick.init()
        except pygame.error:
            pass
        self.scene = None
        self.next_scene = None
        self.paused = False
        self.pause_sel = 0
        self.fade = 0.0
        self.day_mode = False
        self.running = True
        self.frame = 0
        # Moments from earlier levels, for Appa's questions in Level 17.
        self.memory = {}
        self.net = None
        self.audio_ready = False
        self.switch_wait = 0.0     # seconds left to tap "3D" again and switch
        self.switched_to = None    # where the last switch went (for tests)
        from .scenes import TitleScene
        self.go(TitleScene(self), fade=False)
        # Arrived from the 3D version with #level=N: carry on at that level.
        n = switch.start_level_hint(LEVELS)
        if n is not None:
            self.start_level(n, day=True)

    # -- scene flow --------------------------------------------------------
    def go(self, scene, fade=True):
        if fade and self.scene is not None:
            self.next_scene = scene
            self.fade = 0.001
        else:
            self._switch(scene)

    def _switch(self, scene):
        if self.scene:
            self.scene.exit()
        self.scene = scene
        self.paused = False
        self.controls.release_all()
        scene.enter()

    def start_level(self, n, day=None):
        if day is not None:
            self.day_mode = day
        from .scenes import CardScene
        self.go(CardScene(self, n))

    def make_level(self, n):
        if n == 1:
            from .level1 import Level1
            return Level1(self)
        if n == 12:
            from .level12 import BoutScene
            return BoutScene(self)
        if n == 17:
            from .level17 import Level17
            return Level17(self)
        from .level18 import Level18
        return Level18(self)

    def level_done(self, n):
        """Called by a level when it is finished."""
        from .scenes import CreditsScene, TitleScene
        if n == 18:
            self.go(CreditsScene(self))
        elif n == 17:
            # Appa turns off the light, and the last level begins.
            self.start_level(18)
        elif self.day_mode:
            i = DAY_ORDER.index(n)
            self.start_level(DAY_ORDER[i + 1])
        else:
            self.go(TitleScene(self))

    def quit_to_title(self):
        from .scenes import TitleScene
        if self.net:
            self.net.close()
            self.net = None
        self.day_mode = False
        audio.music(None)
        self.go(TitleScene(self))

    # -- loop ----------------------------------------------------------------
    async def run(self):
        while self.running:
            dt = min(self.clock.tick(FPS) / 1000.0, 1 / 20)
            self.step(dt)
            await asyncio.sleep(0)
        pygame.quit()

    def step(self, dt):
        c = self.controls
        c.begin_frame()
        for e in pygame.event.get():
            if e.type == pygame.QUIT:
                self.running = False
            c.handle(e, 1.0)
        c.end_intake()
        if c.pressed and not self.audio_ready:
            # Browsers only allow sound after the first touch or key press.
            self.audio_ready = True
            audio.preload()
        self.frame += 1
        if self.net:
            self.net.pump()
        self._update_switch(dt, c)

        if self.fade > 0:
            self.fade += dt * 4
            if self.fade >= 1 and self.next_scene is not None:
                self._switch(self.next_scene)
                self.next_scene = None
                self.fade = 1.0
            if self.next_scene is None:
                self.fade -= dt * 8
                if self.fade <= 0:
                    self.fade = 0
        elif self.paused:
            self._update_pause(c)
        else:
            typing = getattr(self.scene, "accepts_typing", False) and (
                c.typed or getattr(self.scene, "typing", ""))
            if self.scene.pausable and c.p("start") and not typing:
                self.paused = True
                self.pause_sel = 0
                audio.play("select")
            else:
                self.scene.update(dt, c)

        c.tag_visible = bool(self.scene and self.scene.wants_tag)
        self.draw()

    # -- switching to the 3D version ------------------------------------------
    def _update_switch(self, dt, c):
        """The 3D button asks once ("SURE?") so a stray tap doesn't end the level; Tab goes at once."""
        if self.switch_wait > 0:
            self.switch_wait = max(0.0, self.switch_wait - dt)
        tab = pygame.K_TAB in c.key_events
        if c.p("switch") or tab:
            if tab or self.switch_wait > 0:
                self.switch_wait = 0.0
                self.switch_to_3d()
            else:
                self.switch_wait = switch.CONFIRM_SECS
                audio.play("blip")
        c.switch_label = "SURE?" if self.switch_wait > 0 else "3D"

    def switch_to_3d(self):
        """Open the same level in the smooth 3D version (Level 1 if it isn't in 3D yet)."""
        level = switch.level_of(self.next_scene or self.scene)
        url, fallback = switch.url_3d(level)
        self.switched_to = url
        audio.play("select")
        if self.net:
            self.net.close()
            self.net = None
        switch.go(url, fallback)

    def _update_pause(self, c):
        if c.p("up") or c.p("down"):
            self.pause_sel = 1 - self.pause_sel
            audio.play("blip")
        if c.p("start") or c.p("b") or (c.p("a") and self.pause_sel == 0):
            self.paused = False
            audio.play("back")
        elif c.p("a") and self.pause_sel == 1:
            self.paused = False
            self.quit_to_title()

    def draw(self):
        s = self.screen
        self.scene.draw(s)
        if self.paused:
            veil = pygame.Surface((gfx.W, gfx.H), pygame.SRCALPHA)
            veil.fill((0, 0, 0, 170))
            s.blit(veil, (0, 0))
            gfx.text(s, "PAUSED", 128, 80, "y", scale=2, align="center")
            for i, label in enumerate(("Keep playing", "Quit to title")):
                sel = i == self.pause_sel
                gfx.text(s, ("> " if sel else "  ") + label, 128, 120 + i * 16,
                         "w" if sel else "g", align="center")
        if self.fade > 0:
            veil = pygame.Surface((gfx.W, gfx.H))
            veil.fill((0, 0, 0))
            veil.set_alpha(int(255 * min(1, self.fade)))
            s.blit(veil, (0, 0))
        self.window.fill((0, 0, 0))
        self.window.blit(s, (0, 0))
        self.controls.draw(self.window)
        pygame.display.flip()
