"""Buttons: the on-screen pad for phones, plus keyboard and gamepad.

Every scene reads the same seven buttons: up, down, left, right, a, b, start
(and tag, which only the Level 12 bout shows on screen).
"""
import math

import pygame

from . import gfx

SCREEN_H = 240
PANEL_H = 160
CANVAS = (256, SCREEN_H + PANEL_H)

BUTTONS = ("up", "down", "left", "right", "a", "b", "start", "tag", "switch")

DPAD = (58, 318)
DPAD_R = 46
BTN_A = (222, 300)
BTN_B = (172, 328)
BTN_R = 23
BTN_START = (128, 378)
BTN_TAG = (128, 300)
BTN_SWITCH = (226, 382)   # "3D": switch to the smooth 3D version

KEYMAP = {
    pygame.K_UP: "up", pygame.K_w: "up",
    pygame.K_DOWN: "down", pygame.K_s: "down",
    pygame.K_LEFT: "left", pygame.K_a: "left",
    pygame.K_RIGHT: "right", pygame.K_d: "right",
    pygame.K_x: "a", pygame.K_k: "a", pygame.K_SPACE: "a",
    pygame.K_z: "b", pygame.K_j: "b", pygame.K_BACKSPACE: "b", pygame.K_ESCAPE: "b",
    pygame.K_RETURN: "start", pygame.K_p: "start",
    pygame.K_t: "tag", pygame.K_c: "tag",
}


class Controls:
    def __init__(self):
        self.held = set()
        self.pressed = set()
        self._prev = set()
        self._keys = set()
        self._touch = {}       # finger/mouse id -> set of buttons
        self._gamepad = set()
        self.typed = []        # characters typed on a keyboard this frame
        self.key_events = []   # raw keydown keys this frame
        self.tag_visible = False
        self.switch_label = "3D"   # "SURE?" while waiting for a second tap
        self.used_touch = False
        self._sticky = set()   # presses that started and ended within one frame
        self.joysticks = []

    # -- event intake ----------------------------------------------------
    def begin_frame(self):
        self.typed = []
        self.key_events = []

    def handle(self, e, view_scale):
        if e.type == pygame.KEYDOWN:
            self.key_events.append(e.key)
            b = KEYMAP.get(e.key)
            if b:
                self._keys.add(b)
                self._sticky.add(b)
            if e.unicode and e.unicode.isprintable():
                self.typed.append(e.unicode)
        elif e.type == pygame.KEYUP:
            b = KEYMAP.get(e.key)
            if b:
                self._keys.discard(b)
        elif e.type in (pygame.FINGERDOWN, pygame.FINGERMOTION):
            self.used_touch = True
            x, y = e.x * CANVAS[0], e.y * CANVAS[1]
            bs = self._hit(x, y)
            if e.type == pygame.FINGERDOWN:
                self._sticky |= bs
            self._touch[("f", e.finger_id)] = bs
        elif e.type == pygame.FINGERUP:
            self._touch.pop(("f", e.finger_id), None)
        elif e.type == pygame.MOUSEBUTTONDOWN and not getattr(e, "touch", False):
            bs = self._hit(*self._mouse_pos(e.pos, view_scale))
            self._sticky |= bs
            self._touch["mouse"] = bs
        elif e.type == pygame.MOUSEMOTION and not getattr(e, "touch", False):
            if "mouse" in self._touch:
                self._touch["mouse"] = self._hit(*self._mouse_pos(e.pos, view_scale))
        elif e.type == pygame.MOUSEBUTTONUP and not getattr(e, "touch", False):
            self._touch.pop("mouse", None)
        elif e.type == pygame.JOYDEVICEADDED:
            try:
                self.joysticks.append(pygame.joystick.Joystick(e.device_index))
            except pygame.error:
                pass

    @staticmethod
    def _mouse_pos(pos, view_scale):
        return pos[0] / view_scale, pos[1] / view_scale

    def _hit(self, x, y):
        out = set()
        dx, dy = x - DPAD[0], y - DPAD[1]
        if x < 116 and y > SCREEN_H + 10 and math.hypot(dx, dy) < DPAD_R + 20:
            if math.hypot(dx, dy) > 8:
                if dx > abs(dy) * 0.45:
                    out.add("right")
                if -dx > abs(dy) * 0.45:
                    out.add("left")
                if dy > abs(dx) * 0.45:
                    out.add("down")
                if -dy > abs(dx) * 0.45:
                    out.add("up")
            return out
        for name, (cx, cy), r in (("a", BTN_A, BTN_R + 6), ("b", BTN_B, BTN_R + 6),
                                  ("start", BTN_START, 22)):
            if math.hypot(x - cx, y - cy) < r:
                out.add(name)
                return out
        if abs(x - BTN_SWITCH[0]) < 26 and abs(y - BTN_SWITCH[1]) < 14:
            out.add("switch")
            return out
        if self.tag_visible and math.hypot(x - BTN_TAG[0], y - BTN_TAG[1]) < 24:
            out.add("tag")
        return out

    def _read_gamepad(self):
        g = set()
        for j in self.joysticks:
            try:
                if j.get_numbuttons() > 1:
                    if j.get_button(0):
                        g.add("a")
                    if j.get_button(1):
                        g.add("b")
                if j.get_numbuttons() > 3 and (j.get_button(2) or j.get_button(3)):
                    g.add("tag")
                for i in (7, 9):
                    if j.get_numbuttons() > i and j.get_button(i):
                        g.add("start")
                if j.get_numaxes() >= 2:
                    ax, ay = j.get_axis(0), j.get_axis(1)
                    if ax < -0.5:
                        g.add("left")
                    if ax > 0.5:
                        g.add("right")
                    if ay < -0.5:
                        g.add("up")
                    if ay > 0.5:
                        g.add("down")
                if j.get_numhats() > 0:
                    hx, hy = j.get_hat(0)
                    if hx < 0:
                        g.add("left")
                    if hx > 0:
                        g.add("right")
                    if hy > 0:
                        g.add("up")
                    if hy < 0:
                        g.add("down")
                if j.get_numbuttons() > 15:
                    for i, n in ((12, "up"), (13, "down"), (14, "left"), (15, "right")):
                        if j.get_button(i):
                            g.add(n)
            except pygame.error:
                pass
        return g

    def end_intake(self):
        held = set(self._keys) | self._read_gamepad()
        for bs in self._touch.values():
            held |= bs
        # A quick tap that began and ended between frames still counts.
        self.pressed = (held | self._sticky) - self._prev
        self._sticky = set()
        self.held = held
        self._prev = held

    # -- queries ---------------------------------------------------------
    def p(self, name):
        return name in self.pressed

    def h(self, name):
        return name in self.held

    def release_all(self):
        """Forget held buttons (used when a scene changes)."""
        self._prev = set(self.held)
        self.pressed = set()

    # -- drawing the pad -------------------------------------------------
    def draw(self, surf):
        y0 = SCREEN_H
        gfx.rect(surf, (32, 30, 44), 0, y0, 256, PANEL_H)
        gfx.rect(surf, (52, 48, 70), 0, y0, 256, 2)
        # D-pad
        cx, cy = DPAD
        arm = 17
        base = (20, 20, 28)
        lit = (90, 90, 120)
        pygame.draw.circle(surf, (44, 42, 60), (cx, cy), DPAD_R)
        gfx.rect(surf, base, cx - arm, cy - DPAD_R + 6, arm * 2, (DPAD_R - 6) * 2)
        gfx.rect(surf, base, cx - DPAD_R + 6, cy - arm, (DPAD_R - 6) * 2, arm * 2)
        arrows = {"up": (0, -1), "down": (0, 1), "left": (-1, 0), "right": (1, 0)}
        for name, (ax, ay) in arrows.items():
            px, py = cx + ax * 26, cy + ay * 26
            c = lit if name in self.held else (70, 70, 92)
            if ax == 0:
                pts = [(px - 6, py - ay * 3), (px + 6, py - ay * 3), (px, py + ay * 5)]
            else:
                pts = [(px - ax * 3, py - 6), (px - ax * 3, py + 6), (px + ax * 5, py)]
            pygame.draw.polygon(surf, c, pts)
        # A and B
        for name, (bx, by), label in (("a", BTN_A, "A"), ("b", BTN_B, "B")):
            on = name in self.held
            pygame.draw.circle(surf, (20, 20, 28), (bx, by + 2), BTN_R)
            pygame.draw.circle(surf, (250, 90, 90) if on else (200, 40, 50), (bx, by), BTN_R)
            gfx.text(surf, label, bx + 1, by - 3, "w", align="center")
        # Start
        sx, sy = BTN_START
        on = "start" in self.held
        pygame.draw.rect(surf, (90, 90, 120) if on else (60, 60, 80), (sx - 22, sy - 7, 44, 14), border_radius=7)
        gfx.text(surf, "START", sx, sy - 3, "G", align="center")
        # Switch to 3D
        wx, wy = BTN_SWITCH
        sure = self.switch_label != "3D"
        on = "switch" in self.held
        fill = (250, 200, 60) if sure else ((90, 140, 230) if on else (61, 110, 200))
        pygame.draw.rect(surf, fill, (wx - 22, wy - 8, 44, 16), border_radius=8)
        gfx.text(surf, self.switch_label, wx, wy - 3, "k" if sure else "w", align="center")
        # Tag
        if self.tag_visible:
            tx, ty = BTN_TAG
            on = "tag" in self.held
            pygame.draw.circle(surf, (250, 230, 90) if on else (230, 180, 0), (tx, ty), 20)
            gfx.text(surf, "TAG", tx + 1, ty - 3, "k", align="center")
