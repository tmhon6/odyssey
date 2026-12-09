"""Level 17: Ithaca. 9:15 pm, a text adventure in green on black.

Part 1: help Jinu brush his teeth with a word menu (VERB + WHAT).
Part 2: Appa asks four questions about the day, one at a time, and Minu
answers with moments from the levels he played.
"""
import pygame

from . import audio, gfx
from .engine import Scene

GREEN = (80, 250, 120)
DIM = (40, 140, 70)
BRIGHT = (200, 255, 210)

VERBS = ["LOOK", "TAKE", "SQUEEZE", "GIVE", "COUNT", "FILL"]
WHATS = ["BRUSH", "TOOTHPASTE", "JINU", "CUP", "20", "BATHTUB"]

STEPS = [
    (("TAKE", "BRUSH"), "You take Jinu's dino toothbrush. It's green, with tiny teeth of its own."),
    (("SQUEEZE", "TOOTHPASTE"), "Plop. A big blue blob."),
    (("GIVE", "JINU"), "Jinu holds the brush upside down and giggles. You flip it over. Scrub scrub scrub."),
    (("COUNT", "20"), "One, two, three... twenty! Jinu's teeth sparkle."),
    (("FILL", "CUP"), "You fill the cup with cool water."),
    (("GIVE", "JINU"), "Jinu rinses and spits. SPLOOSH. Teeth: done!"),
]

LOOKS = {
    "BRUSH": "A green dino toothbrush.",
    "TOOTHPASTE": "Bubblegum flavor. Jinu's favorite.",
    "JINU": "Jinu is in his pajamas, yawning a big yawn.",
    "CUP": "A plastic cup with a rocket on it.",
    "20": "Twenty. The number of seconds teeth need. Probably.",
    "BATHTUB": "Two rubber ducks are having a meeting.",
}

SILLY = {
    ("TAKE", "BATHTUB"): "The bathtub is too heavy. Even for Rhino.",
    ("TAKE", "JINU"): "Jinu goes floppy like a noodle. You put him down.",
    ("SQUEEZE", "JINU"): "A big hug! Jinu squeaks. But his teeth are still dirty.",
    ("SQUEEZE", "BRUSH"): "The brush says nothing.",
    ("COUNT", "JINU"): "One Jinu. Yes, still just one.",
    ("FILL", "BATHTUB"): "No baths tonight. It's too late!",
    ("GIVE", "BATHTUB"): "You can't brush the bathtub.",
    ("COUNT", "BATHTUB"): "One bathtub, two rubber ducks.",
}

HINTS = [
    "Bob: Try TAKE + BRUSH.",
    "Bob: Now SQUEEZE + TOOTHPASTE.",
    "Bob: GIVE the brush to JINU.",
    "Bob: Brushing takes a while. COUNT to 20!",
    "Bob: Rinse time. FILL the CUP.",
    "Bob: GIVE the cup to JINU.",
]


def questions(mem):
    """Appa's four questions, with answers built from the levels played."""
    l1_left = mem.get("l1_time_left")
    coop = mem.get("l12_coop") or []
    q = []
    who = [("Jinu, locked in the bathroom!", "door", "Ha! He does love that bathroom."),
           ("Sy, the big kid at the park.", "visor", "The one with the visor? Hmm."),
           ("Cerberus, Sy's dog.", "cerberus_sit", "A dog named Cerberus! Was he nice?")]
    if len(coop) > 1:
        who.append(("Bob, Yellowy and Rhino helped me box!", "bob", "Your stuffies? What a team."))
    q.append(("Who did you see today?", who))
    hard = []
    if mem.get("l1_attempts", 1) > 1:
        hard.append(("The bus left us the first time!", "bus", "Oops! But you made it."))
    else:
        hard.append(("Getting Jinu out before the bus.", "bus", "Every morning is a race."))
    hard += [("Ducking Sy's big swing.", "visor", "Good ducking. That's smart."),
             ("Brushing Jinu's teeth.", "toothbrush", "That might be the hardest job of all.")]
    q.append(("What was the hardest part?", hard))
    laugh = [("Jinu wanted hot waffles. Hot ones!", "hotwaffle", "Hot ones! Ha!"),
             ("Jinu held his toothbrush upside down.", "toothbrush", "Silly Jinu."),
             ("Cerberus licked my hand.", "cerberus_sit", "Yuck! And also, aww.")]
    q.append(("What made you laugh?", laugh))
    proud = []
    if l1_left is not None:
        proud.append(("We made the bus with %ds to spare." % l1_left, "bus",
                      "Just in time. Nice work."))
    else:
        proud.append(("I got Jinu ready for school.", "milk", "You're a great big brother."))
    if mem.get("l12_result") == "ko":
        proud.append(("I stood up to Sy, and we shook hands.", "visor", "Brave AND kind. I'm proud of you."))
    else:
        proud.append(("I stood up to Sy.", "visor", "That took courage."))
    if mem.get("l12_treat"):
        proud.append(("I gave Cerberus a treat.", "treat", "Being kind to a dog. Good choice."))
    else:
        proud.append(("I took care of Jinu all day.", "jinu", "You really did."))
    q.append(("What are you proud of?", proud))
    return q


class Level17(Scene):
    pausable = True
    accepts_typing = True

    def __init__(self, game):
        super().__init__(game)
        self.log = []
        self.part = 1
        self.step = 0
        self.row = 0
        self.vi = 0
        self.wi = 0
        self.misses = 0
        self.typing = ""
        self.t = 0.0
        self.q = questions(game.memory)
        self.qi = 0
        self.ai = 0
        self.wait = 0.0
        self.done_t = None
        self.add("BATHROOM", BRIGHT)
        self.add("Appa is home! But first: teeth. Jinu is holding his toothbrush upside down. He giggles.")

    def enter(self):
        audio.music("m_night", 0.4)

    def add(self, text, color=GREEN):
        for line in gfx.wrap(text, 40):
            self.log.append((line, color))
        self.log = self.log[-40:]

    # -- input -----------------------------------------------------------
    def update(self, dt, c):
        self.t += dt
        if self.done_t is not None:
            self.done_t += dt
            if self.done_t > 4.5 or (self.done_t > 1.5 and c.p("a")):
                self.game.level_done(17)
            return
        if self.wait > 0:
            self.wait -= dt
            return
        if self.handle_typing(c):
            return
        if self.part == 1:
            self.update_bathroom(c)
        else:
            self.update_bedroom(c)

    def handle_typing(self, c):
        letters = [ch for ch in c.typed if ch.isalnum() or ch == " "]
        if not self.typing and not any(ch.isalpha() for ch in letters):
            if self.part == 2:
                for ch in letters:
                    if ch in "1234":
                        n = int(ch) - 1
                        if n < len(self.q[self.qi][1]):
                            self.ai = n
                            self.answer()
                            return True
            return False
        self.typing += "".join(letters)
        for k in c.key_events:
            if k == pygame.K_BACKSPACE:
                self.typing = self.typing[:-1]
            elif k in (pygame.K_RETURN, pygame.K_KP_ENTER):
                cmd = self.typing.strip().upper()
                self.typing = ""
                if cmd:
                    self.run_typed(cmd)
                return True
        self.typing = self.typing[:30]
        return True

    def run_typed(self, cmd):
        words = cmd.replace(" TO ", " ").replace(" THE ", " ").split()
        if not words:
            return
        syn = {"GET": "TAKE", "GRAB": "TAKE", "PICK": "TAKE", "EXAMINE": "LOOK", "X": "LOOK",
               "SQUISH": "SQUEEZE", "PUT": "SQUEEZE", "HAND": "GIVE", "TWENTY": "20",
               "TOOTHBRUSH": "BRUSH", "PASTE": "TOOTHPASTE", "WATER": "CUP", "TUB": "BATHTUB",
               "BATH": "BATHTUB"}
        words = [syn.get(w, w) for w in words]
        if self.part == 2:
            self.add("> " + cmd, BRIGHT)
            self.add("Appa: Use the arrows to pick an answer, buddy.")
            return
        verb = words[0]
        what = words[-1] if len(words) > 1 else ""
        if verb == "BRUSH" and what in ("TEETH", "JINU"):
            verb, what = "GIVE", "JINU"
        self.act(verb, what, typed=cmd)

    def update_bathroom(self, c):
        if c.p("up") or c.p("down"):
            self.row = 1 - self.row
            audio.play("blip")
        if c.p("left"):
            if self.row == 0:
                self.vi = (self.vi - 1) % len(VERBS)
            else:
                self.wi = (self.wi - 1) % len(WHATS)
            audio.play("blip")
        if c.p("right"):
            if self.row == 0:
                self.vi = (self.vi + 1) % len(VERBS)
            else:
                self.wi = (self.wi + 1) % len(WHATS)
            audio.play("blip")
        if c.p("a"):
            if self.row == 0:
                self.row = 1
                audio.play("select")
            else:
                self.act(VERBS[self.vi], WHATS[self.wi])
                self.row = 0
        elif c.p("b") and self.row == 1:
            self.row = 0
            audio.play("back")

    def act(self, verb, what, typed=None):
        self.add("> %s" % (typed or (verb + " " + what)), BRIGHT)
        want = STEPS[self.step][0]
        if (verb, what) == want:
            self.add(STEPS[self.step][1])
            audio.play("pack")
            self.step += 1
            self.misses = 0
            if self.step == len(STEPS):
                audio.play("deliver")
                self.add("")
                self.add("BEDROOM", BRIGHT)
                self.add("Jinu climbs into the top bunk. Appa sits on the edge of your bed. He smells like airplanes.")
                self.part = 2
                self.wait = 1.0
                self.ask()
            return
        if verb == "LOOK":
            self.add(LOOKS.get(what, "You see nothing special."))
            audio.play("type")
            return
        if (verb, what) in SILLY:
            self.add(SILLY[(verb, what)])
        elif verb not in VERBS or what not in WHATS:
            self.add("Jinu: Huh? What does that mean?")
        elif verb == "SQUEEZE" and what == "TOOTHPASTE" and self.step < 1:
            self.add("Toothpaste needs a brush to land on.")
        elif verb == "COUNT" and what == "20":
            self.add("Counting is for brushing time. Not yet!")
        else:
            self.add("You can't %s the %s. Jinu laughs." % (verb.lower(), what.lower()))
        audio.play("wrong")
        self.misses += 1
        if self.misses >= 3:
            self.add(HINTS[self.step], (250, 220, 120))
            self.misses = 0

    def ask(self):
        question = self.q[self.qi][0]
        self.add("Appa: " + question, (250, 220, 120))
        self.ai = 0

    def update_bedroom(self, c):
        answers = self.q[self.qi][1]
        if c.p("up"):
            self.ai = (self.ai - 1) % len(answers)
            audio.play("blip")
        if c.p("down"):
            self.ai = (self.ai + 1) % len(answers)
            audio.play("blip")
        if c.p("a"):
            self.answer()

    def answer(self):
        text, icon, reply = self.q[self.qi][1][self.ai]
        self.add("Minu: " + text, BRIGHT)
        self.add("Appa: " + reply, (250, 220, 120))
        audio.play("select")
        self.qi += 1
        self.wait = 0.6
        if self.qi >= len(self.q):
            self.add("")
            self.add("Appa: Sounds like a big day.", (250, 220, 120))
            self.add("Click. Appa turns off the light.")
            self.done_t = 0.0
            audio.fade_music(2500)
        else:
            self.ask()

    # -- drawing -----------------------------------------------------------
    def draw(self, s):
        s.fill((0, 0, 0))
        if self.done_t is not None and self.done_t > 2.5:
            return
        menu_top = 168 if self.part == 1 else 150
        if self.part == 2 and self.qi < len(self.q):
            menu_top = 240 - 12 - 18 * len(self.q[self.qi][1])
        max_lines = (menu_top - 8) // 10
        lines = self.log[-max_lines:]
        for i, (line, color) in enumerate(lines):
            gfx.text(s, line, 6, 4 + i * 10, color)
        gfx.rect(s, DIM, 0, menu_top - 4, 256, 1)
        if self.typing:
            gfx.text(s, "> " + self.typing + ("_" if int(self.t * 3) % 2 else ""), 6, menu_top, BRIGHT)
            gfx.text(s, "Enter: do it", 250, menu_top, DIM, align="right")
            return
        if self.done_t is not None:
            return
        if self.part == 1:
            self.draw_word_menu(s, menu_top)
        elif self.qi < len(self.q):
            for i, (text, icon, _) in enumerate(self.q[self.qi][1]):
                y = menu_top + i * 18
                on = i == self.ai
                if on:
                    gfx.rect(s, (10, 50, 20), 2, y - 2, 252, 18)
                    gfx.frame(s, GREEN, 2, y - 2, 252, 18)
                gfx.icon(s, icon, 6, y, 14)
                gfx.text(s, text, 26, y + 3, BRIGHT if on else GREEN)

    def draw_word_menu(self, s, y):
        for r, (label, words, sel) in enumerate((("VERB", VERBS, self.vi), ("WHAT", WHATS, self.wi))):
            yy = y + 6 + r * 26
            active = r == self.row
            gfx.text(s, label + ":", 6, yy, BRIGHT if active else DIM)
            # show the chosen word big, with neighbors either side
            word = words[sel]
            gfx.text(s, "<", 60, yy, GREEN if active else DIM)
            gfx.text(s, word, 130, yy - 3 if active else yy, BRIGHT if active else GREEN,
                     scale=2 if active else 1, align="center")
            gfx.text(s, ">", 200, yy, GREEN if active else DIM)
        gfx.text(s, "A: pick  B: back  (or type!)", 128, 228, DIM, align="center")
