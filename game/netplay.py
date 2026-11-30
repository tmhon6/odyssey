"""Boxing with friends: host a room on one phone, join it from others.

Player 1 (Minu) hosts and shows a room code. Player 2 joins as Rhino.
Player 3 joins as Bob or Yellowy. The host phone runs the bout; the other
phones send their buttons and draw what the host sends back.
"""
import random

from . import audio, gfx, level12, net
from .engine import Scene

SEND_EVERY = 3  # frames between state updates (20 per second)


def _blink(t):
    return int(t * 2) % 2 == 0


class FriendsMenu(Scene):
    ITEMS = ["Host a bout (player 1)", "Join a bout", "Back"]

    def __init__(self, game):
        super().__init__(game)
        self.sel = 0

    def update(self, dt, c):
        if c.p("up"):
            self.sel = (self.sel - 1) % 3
            audio.play("blip")
        if c.p("down"):
            self.sel = (self.sel + 1) % 3
            audio.play("blip")
        if c.p("b"):
            self.game.quit_to_title()
            return
        if c.p("a") or c.p("start"):
            audio.play("select")
            if self.sel == 2:
                self.game.quit_to_title()
            elif not net.available():
                audio.play("wrong")
            elif self.sel == 0:
                self.game.go(HostLobby(self.game))
            else:
                self.game.go(JoinScene(self.game))

    def draw(self, s):
        s.fill((10, 20, 40))
        gfx.text(s, "BOXING WITH FRIENDS", 128, 20, "y", scale=1, align="center")
        lines = [
            "Each player uses their own phone.",
            "Player 1 is Minu and hosts.",
            "Player 2 is Rhino.",
            "Player 3 picks Bob or Yellowy.",
            "Tap TAG to switch into the ring.",
        ]
        for i, l in enumerate(lines):
            gfx.text(s, l, 128, 42 + i * 11, "w", align="center")
        gfx.sprite(s, "minu_a", 64, 104)
        gfx.sprite(s, "rhino", 96, 112)
        gfx.sprite(s, "bob", 136, 110)
        gfx.sprite(s, "yellowy", 168, 112)
        for i, label in enumerate(self.ITEMS):
            on = i == self.sel
            gfx.text(s, ("> " if on else "  ") + label, 128, 146 + i * 14, "y" if on else "w", align="center")
        if not net.available():
            gfx.text(s, "Multiplayer works in the web version.", 128, 200, "R", align="center")
        else:
            gfx.text(s, "Phones need the internet to find", 128, 196, "G", align="center")
            gfx.text(s, "each other. Same Wi-Fi works best.", 128, 206, "G", align="center")


class HostLink:
    """Lives on game.net while the host phone runs a lobby or bout."""

    def __init__(self, link):
        self.link = link
        self.cids = {}         # cid -> slot
        self.kinds = {0: "minu"}
        self.inputs = {}       # slot -> {"held": set, "pressed": set}
        self.pending_fx = []
        self.lobby_changed = False

    def free_slot(self):
        for s in (1, 2):
            if s not in self.cids.values():
                return s
        return None

    def pump(self):
        for e in self.link.poll():
            ev, cid = e.get("ev"), e.get("cid")
            if ev == "joined":
                slot = self.free_slot()
                if slot is None:
                    self.link.send(cid, {"t": "full"})
                    continue
                self.cids[cid] = slot
                self.kinds[slot] = "rhino" if slot == 1 else "bob"
                self.link.send(cid, {"t": "welcome", "slot": slot, "kind": self.kinds[slot]})
                self.lobby_changed = True
                audio.play("tag")
            elif ev == "left":
                slot = self.cids.pop(cid, None)
                if slot is not None:
                    self.kinds.pop(slot, None)
                    self.inputs.pop(slot, None)
                    self.lobby_changed = True
            elif ev == "data":
                slot = self.cids.get(cid)
                msg = e.get("data") or {}
                if slot is None:
                    continue
                if msg.get("t") == "in":
                    cur = self.inputs.setdefault(slot, {"held": set(), "pressed": set()})
                    cur["held"] = set(msg.get("h", []))
                    cur["pressed"] |= set(msg.get("p", []))
                elif msg.get("t") == "pick" and slot == 2 and msg.get("kind") in ("bob", "yellowy"):
                    self.kinds[2] = msg["kind"]
                    self.lobby_changed = True

    def roster(self):
        return [(self.kinds[s], s) for s in sorted(self.kinds)]

    def send_lobby(self):
        self.link.broadcast({"t": "lobby", "players": self.roster()})

    def take_inputs(self):
        out = {}
        for slot, inp in self.inputs.items():
            out[slot] = {"held": set(inp["held"]), "pressed": set(inp["pressed"])}
            inp["pressed"] = set()
        return out

    def send_state(self, st, frame):
        self.pending_fx += st.get("fx", [])
        if frame % SEND_EVERY == 0:
            msg = dict(st, fx=self.pending_fx)
            self.link.broadcast({"t": "st", "s": msg})
            self.pending_fx = []

    def close(self):
        try:
            self.link.broadcast({"t": "bye"})
        except Exception:
            pass
        self.link.close()


class HostLobby(Scene):
    def __init__(self, game):
        super().__init__(game)
        self.t = 0.0
        self.code = None
        if game.net:
            game.net.close()
        self.host = HostLink(net.make_link())
        game.net = self.host
        self.new_code()

    def new_code(self):
        self.code = "%04d" % random.randint(1000, 9999)
        self.host.link.host(self.code)

    def update(self, dt, c):
        self.t += dt
        st = self.host.link.status()
        if st == "taken":
            self.new_code()
        if self.host.lobby_changed:
            self.host.lobby_changed = False
            self.host.send_lobby()
        if c.p("b"):
            audio.play("back")
            self.game.quit_to_title()
            return
        if (c.p("start") or c.p("a")) and st == "hosting":
            roster = self.host.roster()
            self.host.link.broadcast({"t": "start"})
            audio.play("bell")
            self.game.go(level12.BoutScene(self.game, roster, coop=True, host=self.host))

    def draw(self, s):
        s.fill((10, 20, 40))
        st = self.host.link.status()
        gfx.text(s, "HOSTING A BOUT", 128, 14, "y", align="center")
        if st == "hosting":
            gfx.text(s, "ROOM CODE", 128, 34, "w", align="center")
            gfx.text(s, self.code, 128, 48, "y", scale=4, align="center", shadow="r")
            gfx.text(s, "Friends pick 'Join a bout' and type it.", 128, 82, "G", align="center")
        elif st.startswith("error"):
            gfx.text(s, "Couldn't reach the matchmaker.", 128, 40, "R", align="center")
            gfx.text(s, "Check the internet and try again.", 128, 52, "R", align="center")
            gfx.text(s, "(" + st + ")", 128, 66, "g", align="center")
        else:
            gfx.text(s, "Getting a room code" + "." * (1 + int(self.t * 3) % 3), 128, 48, "w", align="center")
        kinds = self.host.kinds
        rows = [(0, "P1", "minu", "Minu (you)"),
                (1, "P2", kinds.get(1), "Rhino"),
                (2, "P3", kinds.get(2), (kinds.get(2) or "bob").capitalize())]
        for i, (slot, p, kind, name) in enumerate(rows):
            y = 100 + i * 26
            gfx.rect(s, (24, 34, 70), 30, y, 196, 22)
            gfx.text(s, p, 36, y + 7, "y")
            if kind:
                spr = "minu_a" if kind == "minu" else kind
                gfx.icon(s, spr, 58, y + 1, 20)
                gfx.text(s, name, 84, y + 7, "w")
                gfx.text(s, "ready", 220, y + 7, "E", align="right")
            else:
                gfx.text(s, "waiting" + "." * (1 + int(self.t * 2) % 3), 84, y + 7, "g")
        if st == "hosting" and _blink(self.t):
            gfx.text(s, "Press START to begin", 128, 190, "y", align="center")
        gfx.text(s, "B: cancel", 128, 212, "g", align="center")


class GuestLink:
    def __init__(self, link):
        self.link = link
        self.slot = None
        self.kind = None
        self.players = []
        self.started = False
        self.state = None
        self.closed = False
        self.full = False
        self.fx = []

    def pump(self):
        for e in self.link.poll():
            ev = e.get("ev")
            if ev == "closed":
                self.closed = True
                continue
            msg = e.get("data") or {}
            t = msg.get("t")
            if t == "welcome":
                self.slot, self.kind = msg["slot"], msg["kind"]
            elif t == "full":
                self.full = True
            elif t == "lobby":
                self.players = msg.get("players", [])
            elif t == "start":
                self.started = True
            elif t == "st":
                self.started = True
                self.state = msg["s"]
                self.fx += self.state.get("fx", [])
            elif t == "bye":
                self.closed = True

    def send(self, msg):
        self.link.send(0, msg)

    def close(self):
        self.link.close()


class JoinScene(Scene):
    accepts_typing = True

    def __init__(self, game):
        super().__init__(game)
        self.digits = [0, 0, 0, 0]
        self.pos = 0
        self.t = 0.0
        self.guest = None
        self.pick = 0
        self.typing = ""

    def update(self, dt, c):
        self.t += dt
        g = self.guest
        if g is None:
            self.enter_code(c)
            return
        st = g.link.status()
        if c.p("b"):
            audio.play("back")
            self.game.quit_to_title()
            return
        if st in ("nohost",) or st.startswith("error") or g.full or g.closed:
            if c.p("a"):
                g.close()
                self.game.net = None
                self.guest = None
            return
        if g.slot == 2 and (c.p("left") or c.p("right")):
            self.pick = 1 - self.pick
            kind = ("bob", "yellowy")[self.pick]
            g.kind = kind
            g.send({"t": "pick", "kind": kind})
            audio.play("blip")
        if g.started:
            self.game.go(GuestBout(self.game, g))

    def enter_code(self, c):
        for ch in c.typed:
            if ch.isdigit():
                self.digits[self.pos] = int(ch)
                self.pos = min(3, self.pos + 1)
                audio.play("type")
        if c.p("left"):
            self.pos = max(0, self.pos - 1)
            audio.play("blip")
        if c.p("right"):
            self.pos = min(3, self.pos + 1)
            audio.play("blip")
        if c.p("up"):
            self.digits[self.pos] = (self.digits[self.pos] + 1) % 10
            audio.play("blip")
        if c.p("down"):
            self.digits[self.pos] = (self.digits[self.pos] - 1) % 10
            audio.play("blip")
        if c.p("b"):
            audio.play("back")
            self.game.quit_to_title()
            return
        if c.p("a") or c.p("start"):
            audio.play("select")
            code = "".join(str(d) for d in self.digits)
            if self.game.net:
                self.game.net.close()
            self.guest = GuestLink(net.make_link())
            self.game.net = self.guest
            self.guest.link.join(code)

    def draw(self, s):
        s.fill((10, 20, 40))
        gfx.text(s, "JOIN A BOUT", 128, 14, "y", align="center")
        g = self.guest
        if g is None:
            gfx.text(s, "Type the room code from", 128, 40, "w", align="center")
            gfx.text(s, "player 1's phone.", 128, 51, "w", align="center")
            for i, d in enumerate(self.digits):
                x = 128 - 66 + i * 36
                on = i == self.pos
                gfx.rect(s, (30, 40, 80), x, 74, 28, 40)
                gfx.frame(s, "y" if on else "g", x, 74, 28, 40)
                gfx.text(s, str(d), x + 15, 84, "y" if on else "w", scale=3, align="center")
                if on:
                    gfx.text(s, "^", x + 14, 64, "y", align="center")
                    gfx.text(s, "v", x + 14, 118, "y", align="center")
            gfx.text(s, "Up/down: change   Left/right: move", 128, 140, "G", align="center")
            gfx.text(s, "A: join   B: back", 128, 154, "G", align="center")
            return
        st = g.link.status()
        if g.full:
            msg = "That bout is full (3 players)."
        elif st == "nohost":
            msg = "No bout with that code. Check it?"
        elif st.startswith("error") or g.closed:
            msg = "Lost the connection."
        elif g.slot is None:
            msg = "Joining" + "." * (1 + int(self.t * 3) % 3)
        else:
            msg = None
        if msg:
            gfx.text(s, msg, 128, 60, "w", align="center")
            if st == "nohost" or g.full or g.closed or st.startswith("error"):
                gfx.text(s, "A: try again   B: back", 128, 80, "G", align="center")
            return
        names = {"rhino": "Rhino", "bob": "Bob", "yellowy": "Yellowy"}
        gfx.text(s, "You're player %d!" % (g.slot + 1), 128, 40, "w", align="center")
        gfx.icon(s, g.kind, 104, 58, 48)
        gfx.text(s, names[g.kind], 128, 112, "y", scale=2, align="center")
        if g.slot == 2:
            gfx.text(s, "< Left/right: Bob or Yellowy >", 128, 134, "G", align="center")
            gfx.text(s, "Bob: quick jabs. Yellowy: fast dodges.", 128, 146, "G", align="center")
        else:
            gfx.text(s, "Slow, strong punches.", 128, 134, "G", align="center")
        if _blink(self.t):
            gfx.text(s, "Waiting for player 1 to start...", 128, 180, "w", align="center")


class GuestBout(Scene):
    wants_tag = True

    def __init__(self, game, guest):
        super().__init__(game)
        self.g = guest
        self.t = 0.0
        self.last_held = set()
        self.beat = 0

    def enter(self):
        audio.music("m_bout", 0.45)

    def update(self, dt, c):
        self.t += dt
        g = self.g
        self.beat += 1
        if c.pressed or c.held != self.last_held or self.beat % 20 == 0:
            g.send({"t": "in", "h": sorted(c.held), "p": sorted(c.pressed)})
            self.last_held = set(c.held)
        for name in g.fx:
            audio.play(name)
        g.fx = []
        over = g.closed or (g.state and g.state.get("phase") == "over")
        if over and (c.p("a") or c.p("b") or c.p("start")):
            self.game.quit_to_title()

    def draw(self, s):
        g = self.g
        if g.state is None:
            s.fill((10, 20, 40))
            gfx.text(s, "Here we go!", 128, 110, "w", align="center")
            return
        st = g.state
        if st.get("phase") == "over":
            st = dict(st, phase="win")
        level12.draw(s, st, g.slot, self.t)
        if g.closed or g.state.get("phase") == "over":
            gfx.rect(s, "k", 30, 196, 196, 30)
            gfx.frame(s, "y", 30, 196, 196, 30)
            gfx.text(s, "Bout over! Thanks for playing." if not g.closed or g.state.get("phase") == "over"
                     else "Player 1 left the bout.", 128, 202, "w", align="center")
            gfx.text(s, "Press A", 128, 214, "g", align="center")
