"""Level 12: Cyclops. 4:30 pm, a behind-the-back boxing bout.

Sy, the big kid in a one-lens visor, blocks the way home. Watch his tell,
dodge or duck, then punch while he is off balance. Cartoon punches only.

The bout is written as plain data (a dict) plus step() and draw(), so the
same code runs a solo bout, the host phone in a multiplayer bout, and the
guest phones (which only draw what the host sends them).
"""
import math
import random

from . import audio, gfx
from .engine import Scene

ROUND_TIME = 180.0
ROUNDS = 3

FIGHTERS = {
    #          name       damage  recover  dodge  perfect
    "minu": ("Minu", 6, 0.28, 0.42, 0.22),
    "rhino": ("Rhino", 10, 0.46, 0.42, 0.22),
    "bob": ("Bob", 4, 0.15, 0.42, 0.22),
    "yellowy": ("Yellowy", 5, 0.25, 0.58, 0.32),
}

TELL = {"haymaker": 0.95, "belly": 0.95, "fake": 0.85}
TIPS = [
    "Bob: Watch the visor! When it flashes red, DUCK!",
    "Yellowy: When he stomps, he'll belly bump. Dodge left or right!",
    "Rhino: When he winks, it's a trick. Don't move!",
    "Bob: Dodge right when he swings, and you earn a star. Up + A to use it!",
    "Yellowy: If Cerberus barks, toss him a treat. Down + B!",
]


def new_fighter(kind, slot):
    return {"kind": kind, "slot": slot, "hp": 100.0, "en": 100.0,
            "state": "idle", "st": 0.0, "age": 9.0, "moved": False}


def new_bout(roster=None, coop=False):
    """roster: list of (kind, slot). Solo is just Minu on slot 0."""
    roster = roster or [("minu", 0)]
    return {
        "phase": "intro", "pt": 0.0, "round": 1, "clock": ROUND_TIME,
        "sy": {"stam": 100.0, "mode": "idle", "t": 1.5, "atk": "", "kd": 0,
               "flash": 0.0, "count": 0, "cool": 0.0},
        "f": [new_fighter(k, s) for k, s in roster],
        "act": 0, "stars": 0, "downs": 0, "tagcool": 0.0,
        "dog": {"state": "none", "x": 280.0, "t": 0.0, "at": random.uniform(40, 100)},
        "rhino": 1 if not coop else 0, "rx": -999.0,
        "pops": [], "msg": "", "mt": 0.0, "tip": TIPS[0],
        "coop": coop, "fx": [], "result": "",
    }


# -- simulation ----------------------------------------------------------------

def _fx(st, name):
    st["fx"].append(name)


def _pop(st, text, x, y, color="y"):
    st["pops"] = st["pops"][-1:]
    for p in st["pops"]:
        p[2] -= 22   # nudge the older one up so both can be read
    st["pops"].append([text, x, y, 0.9, color])


def _say(st, text, t=1.6):
    st["msg"], st["mt"] = text, t


def _mad(st):
    return st["sy"]["stam"] <= 50


def step(st, inputs, dt):
    """Advance the bout. inputs: {slot: {"held": set, "pressed": set}}."""
    sy = st["sy"]
    st["pt"] += dt
    for p in st["pops"]:
        p[3] -= dt
        p[2] -= 20 * dt
    st["pops"] = [p for p in st["pops"] if p[3] > 0]
    if st["mt"] > 0:
        st["mt"] -= dt
    sy["flash"] = max(0.0, sy["flash"] - dt)
    st["tagcool"] = max(0.0, st["tagcool"] - dt)
    ph = st["phase"]

    if ph == "intro":
        if st["pt"] > 2.5:
            st["phase"], st["pt"] = "fight", 0.0
            _fx(st, "bell")
        return
    if ph == "corner":
        if st["pt"] > 6 or (st["pt"] > 1.5 and _any_pressed(inputs, "a", "start")):
            st["phase"], st["pt"] = "intro", 0.0
        return
    if ph in ("win", "lose"):
        return
    if ph == "sydown":
        _step_sydown(st)
        _rest_bench(st, dt)
        return
    if ph == "fdown":
        if st["pt"] > 3.0:
            f = st["f"][st["act"]]
            f["hp"], f["state"], f["st"] = 60.0, "idle", 0.0
            st["phase"], st["pt"] = "fight", 0.0
            sy["mode"], sy["t"] = "idle", 1.5
        return

    # -- fight --
    st["clock"] -= dt
    if st["clock"] <= 0:
        st["clock"] = 0
        _fx(st, "bell")
        if st["round"] >= ROUNDS:
            st["phase"], st["pt"], st["result"] = "win", 0.0, "time"
            _fx(st, "win")
        else:
            st["round"] += 1
            st["clock"] = ROUND_TIME
            st["phase"], st["pt"] = "corner", 0.0
            st["tip"] = TIPS[(st["round"] - 1 + random.randint(0, 2)) % len(TIPS)]
            st["downs"] = 0
            for f in st["f"]:
                f["hp"] = min(100.0, f["hp"] + 35)
                f["en"] = 100.0
                f["state"], f["st"] = "idle", 0.0
            sy["mode"], sy["t"] = "idle", 2.0
            d = st["dog"]
            d["state"], d["x"], d["at"] = "none", 280.0, random.uniform(40, 100)
        return

    _rest_bench(st, dt)
    _step_tag(st, inputs)
    _step_fighter(st, inputs, dt)
    _step_sy(st, dt)
    _step_dog(st, inputs, dt)
    _step_rhino(st, dt)


def _any_pressed(inputs, *names):
    return any(n in i["pressed"] for i in inputs.values() for n in names)


def _rest_bench(st, dt):
    for i, f in enumerate(st["f"]):
        if i == st["act"]:
            f["en"] = min(100.0, f["en"] + 2 * dt)
        else:
            f["en"] = min(100.0, f["en"] + 12 * dt)
            f["hp"] = min(100.0, f["hp"] + 3 * dt)


def _step_tag(st, inputs):
    for slot, inp in inputs.items():
        if "tag" not in inp["pressed"]:
            continue
        if not st["coop"]:
            if st["rhino"] > 0 and st["rx"] < -500:
                st["rhino"] -= 1
                st["rx"] = -60.0
                _fx(st, "rhino")
                _say(st, "RHINO CHARGES IN!")
            continue
        idx = next((i for i, f in enumerate(st["f"]) if f["slot"] == slot), None)
        cur = st["f"][st["act"]]
        if idx is None or idx == st["act"] or st["tagcool"] > 0:
            continue
        if cur["state"] in ("hit", "down"):
            continue
        st["act"] = idx
        st["tagcool"] = 1.2
        nf = st["f"][idx]
        nf["state"], nf["st"] = "idle", 0.0
        _fx(st, "tag")
        _pop(st, "TAG!", 128, 170, "y")
        _say(st, FIGHTERS[nf["kind"]][0] + " jumps in!")


def _step_fighter(st, inputs, dt):
    f = st["f"][st["act"]]
    sy = st["sy"]
    kind = FIGHTERS[f["kind"]]
    inp = inputs.get(f["slot"], {"held": set(), "pressed": set()})
    held, pressed = inp["held"], inp["pressed"]
    f["age"] += dt
    if f["st"] > 0:
        f["st"] -= dt
        if f["st"] <= 0:
            f["state"] = "idle"
    if f["state"] != "idle":
        return
    tired = f["en"] < 25
    if "left" in pressed or "right" in pressed or "down" in pressed:
        if "down" in held and "b" in pressed and st["dog"]["state"] == "bark":
            pass  # treat, handled by the dog
        elif "left" in pressed:
            f["state"], f["st"], f["age"] = "dodgeL", kind[3], 0.0
            f["moved"] = True
            return
        elif "right" in pressed:
            f["state"], f["st"], f["age"] = "dodgeR", kind[3], 0.0
            f["moved"] = True
            return
        elif "down" in pressed:
            f["state"], f["st"], f["age"] = "duck", kind[3] + 0.05, 0.0
            f["moved"] = True
            return
    if "a" in pressed and "up" in held and st["stars"] > 0:
        st["stars"] -= 1
        f["state"], f["st"] = "star", 0.5
        dmg = 25 * (0.6 if tired else 1)
        _land(st, dmg, True)
        f["en"] = max(0.0, f["en"] - 12)
        return
    side = "punchL" if "a" in pressed else ("punchR" if "b" in pressed else None)
    if side and not ("down" in held and st["dog"]["state"] == "bark"):
        rec = kind[2] * (1.5 if tired else 1)
        f["state"], f["st"] = side, rec
        f["en"] = max(0.0, f["en"] - 7)
        if sy["mode"] == "open":
            _land(st, kind[1] * (0.5 if tired else 1), False, side)
        elif sy["mode"] in ("idle", "recover"):
            _fx(st, "block")
            _pop(st, "BLOCK", 128 + (-30 if side == "punchL" else 30), 110, "G")
        if tired and random.random() < 0.3:
            _say(st, FIGHTERS[f["kind"]][0] + " is tired!" + (" TAG!" if st["coop"] else ""))


def _land(st, dmg, big, side="punchL"):
    sy = st["sy"]
    sy["stam"] = max(0.0, sy["stam"] - dmg)
    sy["flash"] = 0.15
    _fx(st, "starpunch" if big else "punch")
    x = 128 + (0 if big else (-24 if side == "punchL" else 24)) + random.randint(-8, 8)
    _pop(st, "STAR POW!" if big else random.choice(["POW!", "BAM!", "BOP!"]), x, 90, "y")
    if big:
        sy["mode"], sy["t"] = "open", 1.2
    if sy["stam"] <= 0:
        st["phase"], st["pt"] = "sydown", 0.0
        sy["count"] = 0
        sy["mode"] = "down"
        _fx(st, "hit")


def _step_sydown(st):
    sy = st["sy"]
    n = int(st["pt"] / 0.75)
    if n > sy["count"]:
        sy["count"] = n
        _fx(st, "count")
    gets_up = sy["kd"] == 0
    if gets_up and sy["count"] >= 6:
        sy["kd"] += 1
        sy["stam"] = 45.0
        sy["mode"], sy["t"] = "idle", 1.2
        st["phase"], st["pt"] = "fight", 0.0
        _say(st, "Sy: Grr! Now I'm MAD!", 2.0)
    elif sy["count"] >= 10:
        st["phase"], st["pt"], st["result"] = "win", 0.0, "ko"
        _fx(st, "win")


def _step_sy(st, dt):
    sy = st["sy"]
    f = st["f"][st["act"]]
    speed = 0.65 if _mad(st) else 1.0
    sy["t"] -= dt
    mode = sy["mode"]
    if mode in ("idle", "recover", "open"):
        if sy["t"] <= 0:
            r = random.random()
            atk = "haymaker" if r < 0.42 else ("belly" if r < 0.78 else "fake")
            sy["mode"], sy["atk"], sy["t"] = "tell", atk, TELL[atk] * speed
            f["moved"] = False
            if atk == "belly":
                _fx(st, "whoosh")
        return
    if mode == "tell" and sy["t"] <= 0:
        atk = sy["atk"]
        kind = FIGHTERS[f["kind"]]
        if atk == "fake":
            if f["moved"]:
                sy["mode"], sy["t"] = "recover", 0.9
                _say(st, "Sy: Ha! Gotcha!")
            else:
                sy["mode"], sy["t"] = "open", 1.1
                _say(st, "Sy: Huh? You didn't fall for it!")
            return
        need = ("duck",) if atk == "haymaker" else ("dodgeL", "dodgeR")
        if f["state"] in need:
            sy["mode"], sy["t"] = "open", 1.1
            _fx(st, "whoosh")
            if f["age"] <= kind[4] + kind[3] * 0.5 and st["stars"] < 3:
                st["stars"] += 1
                _fx(st, "star")
                _pop(st, "PERFECT! +STAR", 128, 150, "Y")
        else:
            dmg = 18 if atk == "haymaker" else 14
            f["hp"] -= dmg
            f["state"], f["st"] = "hit", 0.6
            _fx(st, "hit")
            _pop(st, "OOF!", 128, 170, "R")
            sy["mode"], sy["t"] = "recover", 0.7
            if f["hp"] <= 0:
                f["hp"] = 0
                f["state"], f["st"] = "down", 99
                st["downs"] += 1
                if st["downs"] >= 3:
                    st["phase"], st["pt"] = "lose", 0.0
                    _fx(st, "lose")
                else:
                    st["phase"], st["pt"] = "fdown", 0.0
                    _say(st, "Get up! You can do it!", 2.5)
        return
    if mode == "open" and sy["t"] <= 0:
        sy["mode"], sy["t"] = "idle", random.uniform(0.8, 1.6) * speed


def _step_dog(st, inputs, dt):
    d = st["dog"]
    elapsed = ROUND_TIME - st["clock"]
    f = st["f"][st["act"]]
    inp = inputs.get(f["slot"], {"held": set(), "pressed": set()})
    if d["state"] == "none" and elapsed > d["at"]:
        d["state"], d["t"] = "run", 0.0
        _fx(st, "bark")
        _say(st, "Here comes Cerberus! Down + B for a treat!", 2.5)
    d["t"] += dt
    if d["state"] == "run":
        d["x"] -= 90 * dt
        if d["x"] <= 196:
            d["state"], d["t"] = "bark", 0.0
    elif d["state"] == "bark":
        if int(d["t"] / 0.7) != int((d["t"] - dt) / 0.7):
            _fx(st, "bark")
        if "down" in inp["held"] and "b" in inp["pressed"]:
            d["state"], d["t"] = "sit", 0.0
            _fx(st, "wag")
            _pop(st, "GOOD BOY!", 200, 150, "E")
            if st["stars"] < 3:
                st["stars"] += 1
        elif d["t"] > 4.5:
            d["state"], d["t"] = "leave", 0.0
            if f["state"] == "idle":
                f["state"], f["st"] = "hit", 0.8
            _pop(st, "WOOF!", 200, 150, "R")
            _say(st, "Cerberus jumped up! Minu wobbles.")
    elif d["state"] == "leave":
        d["x"] += 120 * dt
        if d["x"] > 290:
            d["state"] = "gone"


def _step_rhino(st, dt):
    if st["rx"] < -500:
        return
    before = st["rx"]
    st["rx"] += 220 * dt
    if before < 110 <= st["rx"]:
        sy = st["sy"]
        sy["stam"] = max(1.0, sy["stam"] - 20)
        sy["mode"], sy["t"] = "open", 1.6
        sy["flash"] = 0.2
        _fx(st, "starpunch")
        _pop(st, "RHINO BUMP!", 128, 100, "y")
    if st["rx"] > 300:
        st["rx"] = -999.0


# -- drawing ---------------------------------------------------------------

def draw(s, st, viewer, t):
    """Draw the bout as seen from the phone of player `viewer` (a slot)."""
    _draw_park(s, t, st)
    _draw_dog(s, st, t)
    _draw_sy(s, st, t)
    if st["rx"] > -500:
        gfx.sprite(s, "rhino", st["rx"] - 30, 120, scale=3)
    _draw_fighter(s, st, t)
    for text, x, y, life, color in st["pops"]:
        w = gfx.text_width(text, 2)
        gfx.rect(s, "k", x - w // 2 - 3, y - 3, w + 6, 20)
        gfx.text(s, text, x, y, color, scale=2, align="center")
    _draw_hud(s, st, viewer, t)
    ph = st["phase"]
    if ph == "intro":
        gfx.rect(s, "k", 40, 90, 176, 50)
        gfx.frame(s, "y", 40, 90, 176, 50)
        gfx.text(s, "ROUND %d" % st["round"], 128, 98, "y", scale=2, align="center")
        if st["pt"] > 1.2:
            gfx.text(s, "FIGHT!", 128, 118, "w", scale=2, align="center")
    elif ph == "corner":
        _draw_corner(s, st)
    elif ph == "sydown":
        n = st["sy"]["count"]
        gfx.text(s, str(n) if n else "", 128, 60, "w", scale=4, align="center", shadow="k")
    elif ph == "fdown":
        n = int(st["pt"]) + 1
        gfx.text(s, "%d..." % n, 128, 60, "w", scale=3, align="center", shadow="k")
    elif ph == "win":
        _draw_win(s, st, t)
    elif ph == "lose":
        gfx.rect(s, "k", 24, 70, 208, 70)
        gfx.frame(s, "P", 24, 70, 208, 70)
        gfx.sprite(s, "jinu", 36, 90)
        gfx.text(s, "Jinu: Try again,", 60, 86, "w", scale=1)
        gfx.text(s, "MINU!", 60, 100, "y", scale=2)
        if st["pt"] > 1.5:
            gfx.text(s, "Press A to try again", 128, 126, "G", align="center")
    if st["mt"] > 0 and st["msg"] and ph in ("fight", "sydown", "fdown"):
        gfx.text_box(s, st["msg"], 14, 44, 228, "w", "k", "G", pad=3)


def _draw_park(s, t, st):
    s.fill((120, 190, 250))
    gfx.disc(s, "y", 30, 36, 10)
    for x in (10, 70, 200, 240):
        gfx.rect(s, "m", x + 8, 60, 6, 40)
        gfx.disc(s, "t", x + 11, 56, 18)
        gfx.disc(s, "e", x + 6, 50, 10)
    gfx.rect(s, (80, 170, 80), 0, 96, 256, 144)
    # swing set with Jinu cheering
    gfx.rect(s, "r", 20, 70, 50, 3)
    gfx.rect(s, "r", 20, 70, 3, 40)
    gfx.rect(s, "r", 67, 70, 3, 40)
    gfx.rect(s, "k", 36, 73, 1, 22)
    gfx.rect(s, "k", 50, 73, 1, 22)
    hop = int(abs(math.sin(t * 5)) * 3)
    gfx.sprite(s, "jinu", 37, 80 - hop)
    # play mat
    pygame_poly(s, (200, 120, 60), [(10, 236), (246, 236), (210, 120), (46, 120)])
    pygame_poly(s, (220, 140, 70), [(30, 236), (226, 236), (200, 130), (56, 130)])


def pygame_poly(s, color, pts):
    import pygame
    pygame.draw.polygon(s, color, pts)


def _draw_sy(s, st, t):
    sy = st["sy"]
    mode, atk = sy["mode"], sy["atk"]
    cx = 128
    base = 190
    bob = math.sin(t * 4) * 2
    lean = 0
    lift = 0
    if mode == "tell" and atk == "belly":
        lift = -abs(math.sin(t * 18)) * 6       # stomping
    if mode == "recover" and atk == "belly":
        lean = 6
    if mode == "down":
        _draw_sy_down(s, st, t)
        return
    y = base + bob + lift
    skin = (230, 170, 130)
    shirt = (40, 130, 60) if sy["flash"] <= 0 else (255, 255, 255)
    # legs and shorts
    gfx.rect(s, "n", cx - 30, y - 40, 24, 40)
    gfx.rect(s, "n", cx + 6, y - 40, 24, 40)
    gfx.rect(s, "k", cx - 32, y - 4, 28, 6)
    gfx.rect(s, "k", cx + 4, y - 4, 28, 6)
    # body
    gfx.ellipse(s, shirt, cx - 46 - lean, y - 102, 92 + lean * 2, 72)
    gfx.text(s, "SY", cx, y - 76, "w", scale=2, align="center")
    # head
    hx, hy = cx, y - 116
    gfx.disc(s, skin, hx, hy, 24)
    gfx.ellipse(s, "h", hx - 25, hy - 26, 50, 22)
    # one-lens visor
    gfx.rect(s, "d", hx - 26, hy - 6, 52, 14)
    lens = (90, 200, 255)
    if mode == "tell" and atk == "haymaker" and int(t * 10) % 2 == 0:
        lens = (255, 40, 40)
    if mode == "tell" and atk == "haymaker":
        gfx.disc(s, (255, 80, 80), hx, hy + 1, 13)
    gfx.disc(s, lens, hx, hy + 1, 9)
    if mode == "tell" and atk == "fake":
        # a wink: the lens closes into a line
        gfx.disc(s, "d", hx, hy + 1, 9)
        gfx.rect(s, "w", hx - 7, hy + 1, 14, 2)
    gfx.disc(s, "w", hx - 3, hy - 2, 2)
    # mouth
    if mode == "open":
        gfx.disc(s, "k", hx, hy + 15, 4)
    else:
        gfx.rect(s, "k", hx - 6, hy + 14, 12, 2)
    # gloves
    gl = (220, 30, 30)
    if mode == "tell" and atk == "haymaker":
        _glove(s, gl, cx - 40, y - 92)
        _glove(s, gl, cx + 70, y - 142)        # wound up high
    elif mode == "recover" and atk == "haymaker":
        _glove(s, gl, cx - 40, y - 92)
        _glove(s, gl, cx - 10, y - 30, 1.5)    # the swing came through
    elif mode == "open":
        _glove(s, gl, cx - 58, y - 50)
        _glove(s, gl, cx + 58, y - 50)
    else:
        _glove(s, gl, cx - 22, y - 100)
        _glove(s, gl, cx + 22, y - 100)        # guard up
    if mode == "open":
        for i in range(3):
            a = t * 5 + i * 2.1
            gfx.sprite(s, "star_small", hx + math.cos(a) * 30 - 1, hy - 26 + math.sin(a) * 6)
    if mode == "tell" and atk == "belly":
        for i in range(4):
            gfx.disc(s, (200, 180, 140), cx - 40 + i * 26, base + 4, 4 + (i % 2) * 2)


def _glove(s, c, x, y, k=1.0):
    gfx.disc(s, c, x, y, 15 * k)
    gfx.disc(s, (255, 120, 120), x - 5 * k, y - 5 * k, 4 * k)


def _draw_sy_down(s, st, t):
    y = 160
    gfx.ellipse(s, (40, 130, 60), 60, y - 30, 136, 40)
    gfx.disc(s, (230, 170, 130), 196, y - 14, 20)
    gfx.rect(s, "d", 186, y - 26, 12, 26)
    gfx.disc(s, (90, 200, 255), 192, y - 13, 6)
    for i in range(4):
        a = t * 4 + i * 1.6
        gfx.sprite(s, "star_small", 196 + math.cos(a) * 24, y - 40 + math.sin(a) * 6)


def _draw_fighter(s, st, t):
    if st["phase"] in ("win", "corner"):
        return
    f = st["f"][st["act"]]
    state = f["state"]
    x, y = 128, 196
    if state == "dodgeL":
        x -= 54
    elif state == "dodgeR":
        x += 54
    elif state == "duck":
        y += 22
    elif state == "hit":
        x += int(math.sin(t * 40) * 4)
    elif state == "down":
        y += 40
    alpha = 160
    if f["kind"] == "minu":
        _draw_minu_back(s, x, y, state, alpha)
    else:
        name = f["kind"]
        spr = gfx.get(name)
        k = 4 if name != "rhino" else 3.5
        img_w = spr.get_width() * k
        img_h = spr.get_height() * k
        gfx.sprite(s, name, x - img_w / 2, y - img_h + 30, scale=k, alpha=alpha)
        _draw_back_gloves(s, x, y, state, alpha)


def _draw_minu_back(s, x, y, state, alpha):
    import pygame
    layer = pygame.Surface((120, 110), pygame.SRCALPHA)
    ox, oy = 60, 70
    pygame.draw.ellipse(layer, gfx.PAL["b"], (ox - 32, oy - 12, 64, 60))
    pygame.draw.circle(layer, gfx.PAL["h"], (ox, oy - 28), 22)
    pygame.draw.circle(layer, gfx.PAL["s"], (ox - 21, oy - 26), 5)
    pygame.draw.circle(layer, gfx.PAL["s"], (ox + 21, oy - 26), 5)
    layer.set_alpha(alpha)
    s.blit(layer, (x - ox, y - oy))
    _draw_back_gloves(s, x, y, state, alpha)


def _draw_back_gloves(s, x, y, state, alpha):
    import pygame
    layer = pygame.Surface((256, 240), pygame.SRCALPHA)
    gl = (230, 40, 40)
    lx, ly = x - 34, y - 30
    rx, ry = x + 34, y - 30
    if state in ("punchL", "star"):
        lx, ly = x - 14, y - 84
    if state in ("punchR", "star"):
        rx, ry = x + 14, y - 84
    pygame.draw.circle(layer, gl, (int(lx), int(ly)), 14)
    pygame.draw.circle(layer, gl, (int(rx), int(ry)), 14)
    layer.set_alpha(alpha + 40)
    s.blit(layer, (0, 0))


def _draw_dog(s, st, t):
    d = st["dog"]
    if d["state"] in ("none", "gone"):
        return
    y = 168
    if d["state"] == "sit":
        gfx.sprite(s, "cerberus_sit", 214, y - 6, scale=2)
        if int(t * 6) % 2:
            gfx.text(s, "wag", 236, y - 14, "w")
        return
    hop = int(abs(math.sin(t * 12)) * 4) if d["state"] == "bark" else 0
    gfx.sprite(s, "cerberus", d["x"], y - hop, scale=2, flip=d["state"] != "leave")
    if d["state"] == "bark" and int(t * 3) % 2:
        gfx.text(s, "WOOF!", d["x"] - 8, y - 14, "w")


def _bar(s, x, y, w, frac, c):
    gfx.rect(s, "k", x, y, w + 2, 6)
    gfx.rect(s, c, x + 1, y + 1, max(0, int(w * frac)), 4)


def _draw_hud(s, st, viewer, t):
    gfx.rect(s, (0, 0, 0), 0, 0, 256, 30)
    f = st["f"][st["act"]]
    name = FIGHTERS[f["kind"]][0].upper()
    gfx.text(s, name, 4, 3, "w")
    _bar(s, 4, 12, 70, f["hp"] / 100, "E" if f["hp"] > 30 else "r")
    _bar(s, 4, 20, 70, f["en"] / 100, "c" if f["en"] >= 25 else "o")
    gfx.text(s, "SY", 252, 3, "w", align="right")
    _bar(s, 180, 12, 70, st["sy"]["stam"] / 100, "y" if not _mad(st) else "r")
    secs = int(math.ceil(st["clock"]))
    gfx.text(s, "R%d %d:%02d" % (st["round"], secs // 60, secs % 60), 128, 3, "y", align="center")
    gfx.text(s, "★" * st["stars"] + "·" * (3 - st["stars"]), 128, 13, "Y", align="center")
    gfx.text(s, "DOWN %d/3" % st["downs"], 128, 22, "R" if st["downs"] else "g", align="center")
    if st["coop"]:
        mine = next((x for x in st["f"] if x["slot"] == viewer), None)
        if mine is not None:
            if mine is f:
                label = "You're in the ring!"
            else:
                label = "You: %s. Tap TAG to jump in!" % FIGHTERS[mine["kind"]][0]
            gfx.text(s, label, 128, 33, "y" if mine is f else "w", align="center", shadow="k")
    elif st["rhino"] > 0 and st["phase"] == "fight":
        gfx.text(s, "TAG: call Rhino (once)", 128, 33, "w", align="center", shadow="k")


def _draw_corner(s, st):
    gfx.rect(s, (20, 20, 40), 10, 40, 236, 150)
    gfx.frame(s, "y", 10, 40, 236, 150)
    gfx.text(s, "BETWEEN ROUNDS", 128, 48, "y", align="center")
    gfx.sprite(s, "bob", 40, 66, scale=2)
    gfx.sprite(s, "yellowy", 110, 66, scale=2)
    gfx.sprite(s, "rhino", 160, 72, scale=2)
    for i, line in enumerate(gfx.wrap(st["tip"], 36)):
        gfx.text(s, line, 128, 112 + i * 10, "w", align="center")
    gfx.text(s, "Round %d is next" % st["round"], 128, 160, "G", align="center")
    if st["pt"] > 1.5:
        gfx.text(s, "Press A", 128, 174, "g", align="center")


def _draw_win(s, st, t):
    gfx.rect(s, "k", 10, 36, 236, 156)
    gfx.frame(s, "y", 10, 36, 236, 156)
    # Sy, visor off, shaking hands
    gfx.ellipse(s, (40, 130, 60), 120, 100, 70, 70)
    gfx.disc(s, (230, 170, 130), 155, 86, 18)
    gfx.ellipse(s, "h", 136, 66, 38, 16)
    gfx.disc(s, "k", 149, 86, 2)
    gfx.disc(s, "k", 161, 86, 2)
    gfx.rect(s, "k", 150, 95, 10, 2)
    gfx.sprite(s, "visor", 196, 150)
    gfx.sprite(s, "minu_a", 82, 132, scale=1.5)
    gfx.disc(s, (230, 170, 130), 116, 140, 5)   # the handshake
    gfx.sprite(s, "cerberus_sit", 190, 160, scale=1)
    if int(t * 4) % 2:
        gfx.text(s, "lick!", 214, 152, "P")
    if st["result"] == "ko":
        gfx.text(s, "KNOCKOUT!", 128, 44, "y", scale=2, align="center")
        line = "Sy: OK, OK. Good fight. You two can go home."
    else:
        gfx.text(s, "TIME!", 128, 44, "y", scale=2, align="center")
        line = "Sy: I'm too tired to go on. Good fight!"
    for i, l in enumerate(gfx.wrap(line, 36)):
        gfx.text(s, l, 128, 178 + i * 9 - 9, "w", align="center")


# -- the solo / host scene ---------------------------------------------------

class BoutScene(Scene):
    pausable = True
    wants_tag = True

    def __init__(self, game, roster=None, coop=False, host=None):
        super().__init__(game)
        self.roster = roster
        self.coop = coop
        self.host = host          # a netplay.HostLink when hosting with friends
        self.st = new_bout(roster, coop)
        self.t = 0.0
        self.max_stars = 0
        self.treat = False
        if coop:
            self.pausable = False   # a shared bout keeps going

    def enter(self):
        audio.music("m_bout", 0.45)

    def update(self, dt, c):
        self.t += dt
        inputs = {0: {"held": set(c.held), "pressed": set(c.pressed)}}
        st = self.st
        if self.host:
            inputs.update(self.host.take_inputs())
            # A friend's phone left: Minu steps back into the ring.
            active = st["f"][st["act"]]
            if active["slot"] not in self.host.kinds and active["state"] not in ("down",):
                st["act"] = 0
        step(st, inputs, dt)
        self.max_stars = max(self.max_stars, st["stars"])
        if st["dog"]["state"] == "sit":
            self.treat = True
        for name in st["fx"]:
            audio.play(name)
        if self.host:
            self.host.send_state(st, self.game.frame)
        st["fx"] = []
        if st["phase"] == "win" and st["pt"] > 2 and (c.p("a") or c.p("start") or st["pt"] > 9):
            mem = self.game.memory
            mem["l12_result"] = st["result"]
            mem["l12_treat"] = self.treat
            mem["l12_stars"] = self.max_stars
            mem["l12_coop"] = [f["kind"] for f in st["f"]]
            if self.host:
                self.host.send_state(dict(st, phase="over"), 0)
                self.game.quit_to_title()
            else:
                self.game.level_done(12)
        elif st["phase"] == "lose" and st["pt"] > 1.5 and (c.p("a") or c.p("start")):
            self.st = new_bout(self.roster, self.coop)
            audio.music("m_bout", 0.45)

    def draw(self, s):
        draw(s, self.st, 0, self.t)
