"""Level 1: Telemachus. 7:30 am, a point-and-click style adventure.

Jinu is locked in the bathroom, calling out demands through the door. Minu
runs around four rooms to meet them and pack the backpack before the bus.
"""
import math

from . import audio, gfx
from .engine import Scene

FLOOR = 184           # where feet touch the floor
REACH = 16            # how close Minu must be to use something
BUS_TIME = 300.0      # the bus clock, in seconds (5 minutes)
NEW_DEMAND_EVERY = 30.0
HINT_AFTER = 20.0

ROOMS = ["Bedroom", "Hallway", "Kitchen", "Living room"]

ITEMS = {
    "frozen": ("Frozen waffle", "frozen"),
    "hotwaffle": ("Hot waffle", "hotwaffle"),
    "milk": ("Milk", "milk"),
    "cup": ("Cup", "cup"),
    "glass": ("Glass of milk", "glass"),
    "shirt": ("Basketball shirt", "shirt"),
    "socks": ("Dino socks", "socks"),
    "sneakers": ("Red sneakers", "sneakers"),
    "lunchbox": ("Lunchbox", "lunchbox"),
    "homework": ("Homework", "homework"),
    "bob": ("Bob", "bob"),
    "yellowy": ("Yellowy", "yellowy"),
    "rhino": ("Rhino", "rhino"),
}
PACK = ["lunchbox", "homework", "bob", "yellowy", "rhino"]

DEMANDS = [
    ("glass", "I want milk!"),
    ("hotwaffle", "And waffles! Hot ones!"),
    ("shirt", "Bring me my basketball shirt from the dresser!"),
    ("socks", "I need my dino socks!"),
    ("sneakers", "Where are my red sneakers?"),
]
DEMAND_SHORT = {"glass": "milk", "hotwaffle": "waffles", "shirt": "shirt",
                "socks": "socks", "sneakers": "sneakers"}

# Things you can use with A. (room, x, kind)
SPOTS = [
    (0, 150, "dresser"),
    (1, 150, "door"),
    (2, 30, "freezer"),
    (2, 64, "fridge"),
    (2, 182, "toaster"),
]

START_ITEMS = [
    ("bob", 0, 62),
    ("socks", 0, 214),
    ("cup", 2, 120),
    ("lunchbox", 2, 228),
    ("yellowy", 3, 54),
    ("homework", 3, 132),
    ("sneakers", 3, 214),
]

HINTS = {
    "glass": "Milk is in the fridge. Pour it into the cup on the kitchen table!",
    "hotwaffle": "Waffles are in the freezer. Warm one up in the toaster!",
    "shirt": "The shirt is in the dresser in the bedroom.",
    "socks": "The dino socks are on the bedroom floor.",
    "sneakers": "The red sneakers are by the front door, in the living room.",
    "lunchbox": "Jinu's lunchbox is in the kitchen. Pick it up and press B to pack it.",
    "homework": "The homework is on the living room table. Press B to pack it.",
    "bob": "Don't forget me! I'm on the bed. Press B to pack me.",
    "yellowy": "Yellowy is in the living room. Press B to pack her.",
    "rhino": "Rhino is under the laundry pile. Press A on the pile!",
}


class Level1(Scene):
    pausable = True

    def __init__(self, game):
        super().__init__(game)
        self.room = 1
        self.x = 90.0
        self.face = 1
        self.walk_t = 0.0
        self.holding = None
        self.floor = [list(i) for i in START_ITEMS]   # [id, room, x]
        self.packed = []
        self.delivered = []
        self.active = [0, 1]                          # indexes into DEMANDS
        self.next_demand = 2
        self.demand_timer = NEW_DEMAND_EVERY
        self.laundry = True
        self.toaster = 0.0                            # time left toasting
        self.clock = BUS_TIME
        self.idle = 0.0
        self.msg = None
        self.msg_t = 0.0
        self.jinu_say = DEMANDS[0][1] + " " + DEMANDS[1][1]
        self.jinu_t = 5.0
        self.hint = None
        self.hint_t = 0.0
        self.show_pack = False
        self.rhino_run = None                          # x while Rhino charges
        self.state = "play"                            # play, honk, win
        self.state_t = 0.0
        self.t = 0.0
        self.attempts = 1
        self.first_item = None

    def enter(self):
        audio.music("m_morning", 0.5)

    # -- helpers -----------------------------------------------------------
    def say(self, text, t=2.5):
        self.msg, self.msg_t = text, t

    def progress(self):
        self.idle = 0.0
        self.hint_t = 0.0

    def exists(self, item):
        return self.holding == item or any(f[0] == item for f in self.floor)

    def near_floor(self):
        best, bd = None, REACH
        for f in self.floor:
            if f[1] == self.room and abs(f[2] - self.x) < bd:
                best, bd = f, abs(f[2] - self.x)
        return best

    def near_spot(self):
        for room, x, kind in SPOTS:
            if room == self.room and abs(x - self.x) < REACH + 6:
                return kind
        return None

    def active_ids(self):
        return [DEMANDS[i][0] for i in self.active]

    # -- update ------------------------------------------------------------
    def update(self, dt, c):
        self.t += dt
        if self.msg_t > 0:
            self.msg_t -= dt
        if self.jinu_t > 0:
            self.jinu_t -= dt
        if self.state == "win":
            self.state_t += dt
            if self.state_t > 4:
                self.game.level_done(1)
            return
        if self.state == "honk":
            self.state_t += dt
            if self.state_t > 1.5 and (c.p("a") or c.p("start")):
                self.state = "play"
                self.clock = BUS_TIME
                self.attempts += 1
                audio.music("m_morning", 0.5)
            return

        self.clock -= dt
        if self.clock <= 0:
            self.clock = 0
            self.state, self.state_t = "honk", 0.0
            audio.music(None)
            audio.play("honk")
            return

        # New demands through the door.
        if self.next_demand < len(DEMANDS):
            self.demand_timer -= dt
            if not self.active and self.demand_timer > 4:
                self.demand_timer = 4
            if self.demand_timer <= 0:
                self.active.append(self.next_demand)
                self.jinu_say = DEMANDS[self.next_demand][1]
                self.jinu_t = 4.0
                self.next_demand += 1
                self.demand_timer = NEW_DEMAND_EVERY
                audio.play("blip")
                if self.room != 1:
                    self.say('Jinu yells: "%s"' % self.jinu_say, 3.5)

        # Toaster.
        if self.toaster > 0:
            self.toaster -= dt
            if self.toaster <= 0:
                self.floor.append(["hotwaffle", 2, 196])
                audio.play("pop")
                if self.room == 2:
                    self.say("Pop! A hot waffle.")

        # Rhino charging through the laundry.
        if self.rhino_run is not None:
            self.rhino_run += 260 * dt
            if self.rhino_run > 150 and self.laundry:
                self.laundry = False
            if self.rhino_run > 200:
                self.floor.append(["rhino", 0, 200])
                self.rhino_run = None
                self.say("Rhino cleared the way!")
            return

        # Hints from Bob after a while with no progress.
        self.idle += dt
        if self.idle > HINT_AFTER and self.hint_t <= 0:
            self.hint = self.make_hint()
            self.hint_t = 6.0
            self.idle = 0.0
            audio.play("blip")
        if self.hint_t > 0:
            self.hint_t -= dt

        if self.show_pack:
            if c.p("b") or c.p("a"):
                self.show_pack = False
                audio.play("back")
            return

        # Walking.
        move = (1 if c.h("right") else 0) - (1 if c.h("left") else 0)
        if move:
            self.face = move
            self.x += move * 70 * dt
            self.walk_t += dt
            if self.x > 248:
                if self.room < 3:
                    self.room += 1
                    self.x = 10
                else:
                    self.x = 248
            elif self.x < 8:
                if self.room > 0:
                    self.room -= 1
                    self.x = 246
                else:
                    self.x = 8
        else:
            self.walk_t = 0

        if c.p("a"):
            self.press_a()
        elif c.p("b"):
            self.press_b()

        self.check_win()

    def press_a(self):
        spot = self.near_spot()
        f = self.near_floor()
        h = self.holding
        if h:
            if spot and self.use_spot(spot):
                return
            if f and self.combine(h, f):
                return
            # Put it down.
            self.floor.append([h, self.room, self.x + self.face * 10])
            self.holding = None
            audio.play("drop")
            return
        if self.room == 0 and self.laundry and abs(self.x - 150) < 40:
            self.rhino_run = -30.0
            audio.play("rhino")
            self.say("RHINO CHARGES!", 2)
            self.progress()
            return
        if f:
            self.floor.remove(f)
            self.holding = f[0]
            audio.play("pick")
            self.say(ITEMS[f[0]][0])
            self.progress()
            return
        if spot:
            self.use_spot(spot)

    def use_spot(self, kind):
        h = self.holding
        if kind == "door":
            ids = self.active_ids()
            if h is None:
                if ids:
                    self.jinu_say = " ".join(DEMANDS[i][1] for i in self.active)
                else:
                    self.jinu_say = "I'm almost ready!"
                self.jinu_t = 4.0
                return True
            if h in ids:
                i = [DEMANDS[j][0] for j in self.active].index(h)
                self.delivered.append(self.active.pop(i))
                self.holding = None
                if self.first_item is None:
                    self.first_item = h
                audio.play("deliver")
                self.jinu_say = "Thanks! You're the best, Minu!"
                self.jinu_t = 2.5
                self.progress()
                return True
            if h in [d[0] for d in DEMANDS]:
                self.jinu_say = "I didn't ask for that... yet!"
            elif h in PACK:
                self.jinu_say = "That goes in my backpack! Press B."
            else:
                self.jinu_say = "That's not what I asked for!"
            self.jinu_t = 2.5
            audio.play("wrong")
            return True
        if kind == "freezer":
            if h is None:
                if self.exists("frozen") or self.exists("hotwaffle") or self.toaster > 0 \
                        or 1 in self.delivered:
                    self.say("Only ice cubes left.")
                else:
                    self.holding = "frozen"
                    audio.play("pick")
                    self.say("Brr! A frozen waffle.")
                    self.progress()
                return True
            return False
        if kind == "fridge":
            if h is None:
                if self.exists("milk") or self.exists("glass") or 0 in self.delivered:
                    self.say("Just carrots and pickles.")
                else:
                    self.holding = "milk"
                    audio.play("pick")
                    self.say("Milk! Now it needs a cup.")
                    self.progress()
                return True
            if h == "cup":
                self.holding = "glass"
                audio.play("pack")
                self.say("Glug glug. A glass of milk!")
                self.progress()
                return True
            return False
        if kind == "toaster":
            if h == "frozen":
                self.holding = None
                self.toaster = 2.5
                audio.play("pop")
                self.say("Into the toaster...")
                self.progress()
                return True
            if h is None:
                self.say("Toasting..." if self.toaster > 0 else "A toaster. Waffles go in here.")
                return True
            return False
        if kind == "dresser":
            if h is None:
                if self.laundry:
                    return False
                if self.exists("shirt") or 2 in self.delivered:
                    self.say("Just pajamas in here.")
                else:
                    self.holding = "shirt"
                    audio.play("pick")
                    self.say("The basketball shirt!")
                    self.progress()
                return True
            return False
        return False

    def combine(self, h, f):
        pair = {h, f[0]}
        if pair == {"milk", "cup"}:
            self.floor.remove(f)
            self.holding = "glass"
            audio.play("pack")
            self.say("Glug glug. A glass of milk!")
            self.progress()
            return True
        return False

    def press_b(self):
        h = self.holding
        if h in PACK:
            self.packed.append(h)
            self.holding = None
            audio.play("pack")
            self.say("Packed %s!" % ITEMS[h][0])
            self.progress()
        else:
            self.show_pack = True
            audio.play("select")

    def check_win(self):
        if len(self.delivered) == len(DEMANDS) and len(self.packed) == len(PACK):
            self.state, self.state_t = "win", 0.0
            self.room, self.x = 1, 120
            audio.music(None)
            audio.play("win")
            mem = self.game.memory
            mem["l1_time_left"] = int(self.clock)
            mem["l1_first"] = self.first_item or "glass"
            mem["l1_attempts"] = self.attempts

    # -- hints and guidance --------------------------------------------------
    def needs(self):
        out = [DEMANDS[i][0] for i in self.active]
        out += [p for p in PACK if p not in self.packed]
        return out

    def make_hint(self):
        h = self.holding
        ids = self.active_ids()
        if h in ids:
            return "Take the %s to the bathroom door and press A!" % ITEMS[h][0].lower()
        if h in PACK:
            return "Press B to put it in the backpack!"
        needs = self.needs()
        if not needs:
            return "Wait for Jinu's next idea..."
        n = needs[0]
        if n == "shirt" and self.laundry:
            return "The shirt is in the dresser, but laundry is in the way. Press A on the pile!"
        return HINTS[n]

    def target(self):
        """Where Yellowy points: (room, x) of the next useful thing."""
        h = self.holding
        ids = self.active_ids()
        if h in ids:
            return (1, 150)
        for n in self.needs():
            for f in self.floor:
                if f[0] == n:
                    return (f[1], f[2])
            if n == "glass":
                if h == "milk":
                    for f in self.floor:
                        if f[0] == "cup":
                            return (f[1], f[2])
                if h == "cup":
                    return (2, 64)
                for f in self.floor:
                    if f[0] == "cup":
                        return (f[1], f[2])
                return (2, 64)
            if n == "hotwaffle":
                return (2, 182) if (h == "frozen" or self.toaster > 0) else (2, 30)
            if n in ("shirt", "rhino"):
                return (0, 150)
        return None

    # -- drawing -------------------------------------------------------------
    def draw(self, s):
        self.draw_room(s, self.room)
        # Floor items
        for item, room, x in self.floor:
            if room == self.room:
                spr = gfx.get(ITEMS[item][1])
                y = FLOOR - spr.get_height()
                if item == "hotwaffle" or (item == "cup" and room == 2):
                    y = 150 - spr.get_height()   # on a counter or table
                if item == "homework":
                    y = 162 - spr.get_height()
                gfx.sprite(s, ITEMS[item][1], x - spr.get_width() // 2, y)
        # Rhino charge
        if self.rhino_run is not None and self.room == 0:
            gfx.sprite(s, "rhino", self.rhino_run, FLOOR - 12, flip=False, scale=1)
            for i in range(4):
                gfx.disc(s, "G", self.rhino_run - 6 - i * 7, FLOOR - 3 - (i % 2) * 3, 3)
        # Minu
        if self.state != "win":
            self.draw_minu(s, self.x)
        else:
            self.draw_win(s)
        self.draw_guide(s)
        # Jinu's voice through the door
        if self.room == 1 and self.jinu_t > 0 and self.state != "win":
            gfx.text_box(s, "Jinu: " + self.jinu_say, 96, 26, 154, "w", (40, 20, 60), "P")
        if self.msg_t > 0:
            gfx.text_box(s, self.msg, 8, 26 if self.room != 1 else 80, 150, "y", "k", "y")
        if self.hint_t > 0 and self.hint:
            gfx.rect(s, (20, 20, 40), 4, 138, 248, 46)
            gfx.frame(s, "G", 4, 138, 248, 46)
            gfx.sprite(s, "bob", 8, 148)
            for i, line in enumerate(gfx.wrap("Bob: " + self.hint, 36)):
                gfx.text(s, line, 28, 142 + i * 9, "w")
        self.draw_hud(s)
        if self.show_pack:
            self.draw_backpack(s)
        if self.state == "honk":
            gfx.rect(s, "k", 20, 70, 216, 80)
            gfx.frame(s, "y", 20, 70, 216, 80)
            gfx.sprite(s, "bus", 120, 80, scale=1)
            gfx.text(s, "HONK HONK!", 128, 94, "y", scale=2, align="center")
            gfx.text(s, "The bus had to go.", 128, 116, "w", align="center")
            gfx.text(s, "Let's try that morning again!", 128, 127, "w", align="center")
            if self.state_t > 1.5:
                gfx.text(s, "Press A", 128, 140, "g", align="center")

    def draw_minu(self, s, x):
        frame = "minu_b" if self.walk_t and int(self.walk_t * 8) % 2 else "minu_a"
        gfx.sprite(s, frame, x - 8, FLOOR - 23, flip=self.face < 0)
        if self.holding:
            spr = gfx.get(ITEMS[self.holding][1])
            gfx.sprite(s, ITEMS[self.holding][1], x - spr.get_width() // 2, FLOOR - 26 - spr.get_height())

    def draw_win(self, s):
        t = self.state_t
        x = 120 + max(0, t - 1.2) * 60
        gfx.sprite(s, "minu_a" if int(t * 8) % 2 else "minu_b", x - 8, FLOOR - 23)
        if t > 0.6:
            gfx.sprite(s, "jinu", x - 34 + max(0, t - 1.2) * 4, FLOOR - 14)
        gfx.text_box(s, "Jinu: Ready! Let's go, Minu!", 40, 40, 176, "w", (40, 20, 60), "P")

    def draw_guide(self, s):
        tgt = self.target()
        if not tgt or self.state != "play":
            return
        bob = math.sin(self.t * 5) * 3
        room, x = tgt
        if room == self.room:
            gfx.sprite(s, "yellowy", x - 6, 112 + bob, scale=1)
        else:
            right = room > self.room
            ex = 240 if right else 4
            gfx.sprite(s, "yellowy", ex - 2, 100 + bob)
            gfx.text(s, ">" if right else "<", ex + (6 if not right else 0) - 1, 114, "y")

    def draw_hud(self, s):
        gfx.rect(s, "k", 0, 0, 256, 18)
        secs = int(math.ceil(self.clock))
        warn = secs <= 30 and int(self.t * 4) % 2
        gfx.text(s, "BUS %d:%02d" % (secs // 60, secs % 60), 4, 5, "r" if warn else "y")
        gfx.text(s, ROOMS[self.room], 128, 5, "w", align="center")
        gfx.text(s, "Jinu %d/5" % len(self.delivered), 252, 5, "P", align="right")
        # Bottom panel
        gfx.rect(s, (24, 18, 12), 0, 200, 256, 40)
        gfx.rect(s, (70, 50, 30), 0, 200, 256, 1)
        gfx.text(s, "Hands:", 4, 205, "G")
        if self.holding:
            gfx.text(s, ITEMS[self.holding][0], 42, 205, "w")
        else:
            gfx.text(s, "empty", 42, 205, "g")
        gfx.text(s, "Bag:", 152, 205, "G")
        for i, p in enumerate(PACK):
            x = 178 + i * 15
            gfx.frame(s, "g", x, 202, 13, 13)
            if p in self.packed:
                gfx.icon(s, ITEMS[p][1], x + 1, 203, 11)
        wants = ", ".join(DEMAND_SHORT[DEMANDS[i][0]] for i in self.active)
        gfx.text(s, "Jinu wants: " + (wants or "nothing right now"), 4, 222, "P")

    def draw_backpack(self, s):
        gfx.rect(s, (30, 30, 70), 40, 40, 176, 140)
        gfx.frame(s, "y", 40, 40, 176, 140)
        gfx.text(s, "BACKPACK", 128, 48, "y", align="center")
        for i, p in enumerate(PACK):
            y = 64 + i * 20
            done = p in self.packed
            gfx.icon(s, ITEMS[p][1], 56, y, 14)
            gfx.text(s, ITEMS[p][0], 80, y + 3, "w" if done else "g")
            gfx.text(s, "packed" if done else "missing", 200, y + 3, "E" if done else "R", align="right")
        gfx.text(s, "B: close", 128, 168, "g", align="center")

    def draw_room(self, s, room):
        wall = [(70, 90, 150), (150, 110, 80), (220, 200, 140), (100, 140, 110)][room]
        s.fill(wall)
        # floor
        gfx.rect(s, (110, 70, 40), 0, FLOOR, 256, 16)
        for x in range(0, 256, 32):
            gfx.rect(s, (90, 56, 30), x, FLOOR, 1, 16)
        gfx.rect(s, (60, 40, 20), 0, FLOOR, 256, 1)
        if room == 0:
            # bunk bed
            gfx.rect(s, "H", 14, 70, 4, 114)
            gfx.rect(s, "H", 98, 70, 4, 114)
            gfx.rect(s, "b", 18, 100, 80, 10)
            gfx.rect(s, "w", 20, 96, 16, 6)
            gfx.rect(s, "r", 18, 160, 80, 10)
            gfx.rect(s, "w", 20, 156, 16, 6)
            gfx.rect(s, "H", 14, 110, 88, 3)
            gfx.rect(s, "H", 14, 170, 88, 3)
            # window with sunrise
            gfx.rect(s, (252, 170, 90), 170, 40, 50, 40)
            gfx.disc(s, "y", 195, 76, 10)
            gfx.frame(s, "w", 170, 40, 50, 40)
            # dresser
            gfx.rect(s, "H", 126, 132, 48, 52)
            for i in range(3):
                gfx.rect(s, "m", 129, 136 + i * 16, 42, 13)
                gfx.rect(s, "y", 148, 141 + i * 16, 4, 2)
            if self.laundry:
                for i, (dx, dy, c) in enumerate(((-18, 0, "B"), (-6, -8, "r"), (6, -2, "e"),
                                                 (16, 2, "w"), (-10, 6, "y"), (2, 8, "p"))):
                    gfx.ellipse(s, c, 150 + dx - 10, FLOOR - 18 + dy, 22, 14)
        elif room == 1:
            # bathroom door
            gfx.rect(s, (90, 50, 20), 128, 90, 44, 94)
            gfx.rect(s, "H", 132, 94, 36, 90)
            gfx.rect(s, "m", 136, 100, 28, 30)
            gfx.rect(s, "m", 136, 140, 28, 38)
            gfx.disc(s, "y", 162, 140, 2)
            gfx.text(s, "BATH", 150, 80, "w", align="center")
            if self.state == "win":
                gfx.rect(s, "k", 132, 94, 36, 90)
            # wall clock
            gfx.disc(s, "w", 60, 60, 12)
            gfx.disc(s, "k", 60, 60, 10)
            gfx.disc(s, "w", 60, 60, 9)
            gfx.rect(s, "k", 60, 52, 1, 8)
            gfx.rect(s, "k", 60, 60, 5, 1)
            # little rug
            gfx.rect(s, "p", 30, FLOOR - 2, 70, 3)
        elif room == 2:
            # freezer (chest) and fridge
            gfx.rect(s, "G", 14, 140, 34, 44)
            gfx.rect(s, "w", 16, 142, 30, 10)
            gfx.text(s, "ICE", 31, 160, "B", align="center")
            gfx.rect(s, "w", 50, 90, 30, 94)
            gfx.rect(s, "G", 50, 124, 30, 2)
            gfx.rect(s, "g", 74, 104, 2, 12)
            gfx.rect(s, "g", 74, 132, 2, 20)
            # table with cup spot
            gfx.rect(s, "H", 96, 150, 50, 4)
            gfx.rect(s, "m", 100, 154, 4, 30)
            gfx.rect(s, "m", 138, 154, 4, 30)
            # counter with toaster
            gfx.rect(s, "G", 160, 150, 96, 34)
            gfx.rect(s, "w", 160, 150, 96, 3)
            gfx.rect(s, "g", 172, 136, 22, 14)
            gfx.rect(s, "k", 176, 136, 6, 2)
            gfx.rect(s, "k", 184, 136, 6, 2)
            if self.toaster > 0:
                gfx.rect(s, "r", 175, 145, 16, 2)
                for i in range(3):
                    gfx.disc(s, "w", 178 + i * 5, 128 - (self.t * 20 + i * 5) % 14, 1)
            # window
            gfx.rect(s, (252, 190, 120), 100, 40, 40, 30)
            gfx.frame(s, "w", 100, 40, 40, 30)
        else:
            # couch, coffee table, front door
            gfx.rect(s, "p", 20, 150, 80, 34)
            gfx.rect(s, (130, 50, 150), 16, 136, 88, 16)
            gfx.rect(s, "H", 110, 162, 46, 4)
            gfx.rect(s, "m", 114, 166, 4, 18)
            gfx.rect(s, "m", 148, 166, 4, 18)
            gfx.rect(s, (90, 50, 20), 226, 90, 30, 94)
            gfx.disc(s, "y", 232, 140, 2)
            gfx.rect(s, "r", 196, FLOOR - 2, 40, 3)
            # window
            gfx.rect(s, (252, 170, 90), 40, 40, 50, 40)
            gfx.disc(s, "y", 70, 74, 9)
            gfx.frame(s, "w", 40, 40, 50, 40)
