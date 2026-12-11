// Level 17: Ithaca. 9:15 pm, a text adventure.
// Part 1: help Jinu brush his teeth, then give him a bath, with a word menu (VERB + WHAT), or by
// typing.
// Part 2: Appa asks four questions about the day, and Minu answers with moments from the levels
// he played. The same story as the 8-bit version (game/level17.py).
// Jinu answers everything Minu types or picks (jinu.js).
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { JinuVoice } from './jinu.js';

export const VERBS = ['LOOK', 'TAKE', 'SQUEEZE', 'GIVE', 'COUNT', 'FILL', 'PLAY'];
export const WHATS = ['BRUSH', 'TOOTHPASTE', 'JINU', 'CUP', '20', 'BATHTUB', 'SOAP', 'TOWEL', 'DUCK', 'MIRROR'];

export const STEPS = [
  [['TAKE', 'BRUSH'], "You take Jinu's dino toothbrush. It's green, with tiny teeth of its own."],
  [['SQUEEZE', 'TOOTHPASTE'], 'Plop. A big blue blob.'],
  [['GIVE', 'JINU'], 'Jinu holds the brush upside down and giggles. You flip it over. Scrub scrub scrub.'],
  [['COUNT', '20'], "One, two, three... twenty! Jinu's teeth sparkle."],
  [['FILL', 'CUP'], 'You fill the cup with cool water.'],
  [['GIVE', 'JINU'], 'Jinu rinses and spits. SPLOOSH. Teeth: done!'],
  // bath time
  [['FILL', 'BATHTUB'], 'Glug glug. Warm water and a mountain of bubbles. The rubber ducks bob up to the top.'],
  [['TAKE', 'JINU'], 'You lift Jinu into the tub. SPLOOSH! Bubbles everywhere, even on the mirror.'],
  [['SQUEEZE', 'SOAP'], 'Scrub scrub. Jinu has a bubble beard and a bubble hat. "I\'m Appa!" he says.'],
  [['COUNT', '20'], 'Jinu splashes the ducks while you count... twenty! All clean.'],
  [['GIVE', 'TOWEL'], 'Jinu climbs out and rolls up in the big yellow towel like a burrito. Bath: done!'],
];
/** The step where the bath starts (after the teeth). */
export const BATH_STEP = 6;

export const LOOKS = {
  BRUSH: 'A green dino toothbrush.',
  TOOTHPASTE: "Bubblegum flavor. Jinu's favorite.",
  JINU: 'Jinu is in his pajamas, yawning a big yawn.',
  CUP: 'A plastic cup with a rocket on it.',
  20: 'Twenty. The number of seconds teeth need. Probably.',
  BATHTUB: 'Two rubber ducks are having a meeting.',
  SOAP: 'Strawberry bubble soap. It makes the best bubble beards.',
  TOWEL: 'A big fluffy yellow towel, warm from the radiator.',
  DUCK: 'Two rubber ducks: a yellow one and a blue one with a little hat.',
  MIRROR: 'The mirror is all foggy from the warm water. Perfect for drawing on.',
};

// Fun things to find, off the path: none of them is needed, and each one counts once.
export const FUN = {
  'PLAY DUCK': 'Duck race! You push the ducks across the water. The blue one with the hat wins by a beak.',
  'SQUEEZE DUCK': 'SQUEEEAK! Jinu squeaks back at the duck. They have a whole conversation.',
  'COUNT DUCK': 'One duck, two ducks... three? A tiny baby duck was hiding under the bubbles!',
  'GIVE DUCK': 'Jinu gives the duck a bubble beard. Now they match.',
  'PLAY MIRROR': 'You draw a smiley face on the foggy mirror. Jinu adds a dinosaur eating it.',
  'PLAY JINU': 'Peekaboo! Jinu laughs so hard he gets the hiccups. Hic!',
  'PLAY SOAP': 'You blow a giant bubble. It wobbles up, up, and POPS on Jinu\'s nose. Boop!',
  'PLAY TOWEL': 'You put the towel over your head. "Wooo, I\'m a ghost!" Jinu shrieks with joy.',
};

export const SILLY = {
  'TAKE BATHTUB': 'The bathtub is too heavy. Even for Rhino.',
  'TAKE JINU': 'Jinu goes floppy like a noodle. You put him down.',
  'SQUEEZE JINU': "A big hug! Jinu squeaks. But his teeth are still dirty.",
  'SQUEEZE BRUSH': 'The brush says nothing.',
  'COUNT JINU': 'One Jinu. Yes, still just one.',
  'GIVE BATHTUB': "You can't give away the bathtub.",
  'SQUEEZE TOWEL': 'Squish. It is very fluffy.',
  'GIVE SOAP': 'Jinu tries to eat the soap. No, Jinu!',
  'COUNT BATHTUB': 'One bathtub, two rubber ducks.',
};

export const HINTS = [
  'Bob: Try TAKE + BRUSH.',
  'Bob: Now SQUEEZE + TOOTHPASTE.',
  'Bob: GIVE the brush to JINU.',
  'Bob: Brushing takes a while. COUNT to 20!',
  'Bob: Rinse time. FILL the CUP.',
  'Bob: GIVE the cup to JINU.',
  'Bob: Bath time! FILL the BATHTUB.',
  'Bob: Now TAKE JINU and pop him in.',
  'Bob: SQUEEZE the SOAP for bubbles.',
  'Bob: Splash time takes a while. COUNT to 20!',
  'Bob: Time to get out. GIVE the TOWEL.',
];

const SYNONYMS = {
  GET: 'TAKE', GRAB: 'TAKE', PICK: 'TAKE', EXAMINE: 'LOOK', X: 'LOOK', SQUISH: 'SQUEEZE', PUT: 'SQUEEZE',
  HAND: 'GIVE', TWENTY: '20', TOOTHBRUSH: 'BRUSH', PASTE: 'TOOTHPASTE', WATER: 'CUP', TUB: 'BATHTUB', BATH: 'BATHTUB', DUCKS: 'DUCK', DUCKY: 'DUCK', DUCKIE: 'DUCK', DRAW: 'PLAY', BLOW: 'PLAY', PEEKABOO: 'PLAY', TICKLE: 'PLAY', BUBBLES: 'SOAP', SHAMPOO: 'SOAP', BUBBLE: 'SOAP',
};

/** Appa's four questions, with answers built from the levels played (the day's memory). */
export function questions(mem = {}) {
  const coop = mem.l12_coop || [];
  const q = [];
  const who = [
    ['Jinu, locked in the bathroom!', '🚪', 'Ha! He does love that bathroom.'],
    ['Sy, the big kid at the park.', '🥽', 'The one with the visor? Hmm.'],
    ['Cerberus, Sy\'s dog.', '🐕', 'A dog named Cerberus! Was he nice?'],
  ];
  if (coop.length > 1) who.push(['Bob, Yellowy and Rhino helped me box!', '🐱', 'Your stuffies? What a team.']);
  q.push(['Who did you see today?', who]);
  const hard = [];
  if ((mem.l1_attempts || 1) > 1) hard.push(['The bus left us the first time!', '🚌', 'Oops! But you made it.']);
  else hard.push(['Getting Jinu out before the bus.', '🚌', 'Every morning is a race.']);
  hard.push(["Ducking Sy's big swing.", '🥊', "Good ducking. That's smart."], ["Brushing Jinu's teeth.", '🪥', 'That might be the hardest job of all.']);
  q.push(['What was the hardest part?', hard]);
  q.push(['What made you laugh?', [
    ['Jinu wanted hot waffles. Hot ones!', '🧇', 'Hot ones! Ha!'],
    ['Jinu held his toothbrush upside down.', '🪥', 'Silly Jinu.'],
    ['Cerberus licked my hand.', '🐕', 'Yuck! And also, aww.'],
  ]]);
  const proud = [];
  if (mem.l1_time_left != null) proud.push([`We made the bus with ${mem.l1_time_left}s to spare.`, '🚌', 'Just in time. Nice work.']);
  else proud.push(['I got Jinu ready for school.', '🥛', "You're a great big brother."]);
  if (mem.l12_result === 'ko') proud.push(['I stood up to Sy, and we shook hands.', '🤝', "Brave AND kind. I'm proud of you."]);
  else proud.push(['I stood up to Sy.', '🥽', 'That took courage.']);
  if (mem.l12_treat) proud.push(['I gave Cerberus a treat.', '🦴', 'Being kind to a dog. Good choice.']);
  else proud.push(['I took care of Jinu all day.', '👦', 'You really did.']);
  q.push(['What are you proud of?', proud]);
  return q;
}

export class Level17 {
  constructor(memory = {}) {
    this.log = [];
    this.part = 1;
    this.step = 0;
    this.misses = 0;
    this.q = questions(memory);
    this.qi = 0;
    this.done = false;
    this.events = [];          // what just happened, for the picture and the sounds
    this.jinu = new JinuVoice();
    this.fun = new Set();      // fun things found (FUN)
    this.add('BATHROOM', 'head');
    this.add('Appa is home! But first: teeth. Jinu is holding his toothbrush upside down. He giggles.');
  }

  add(text, kind = '') { this.log.push({ text, kind }); this.log = this.log.slice(-60); }
  emit(e) { this.events.push(e); }
  takeEvents() { const e = this.events; this.events = []; return e; }

  /** Typed words, like "take brush" or "brush jinu's teeth". */
  typed(cmd) {
    const raw = cmd.trim().toUpperCase().replace(/[^A-Z0-9 ']/g, '');
    let words = raw.replace(/'S\b/g, '').replace(/ TO /g, ' ').replace(/ THE /g, ' ').split(/\s+/).filter(Boolean);
    if (!words.length) return;
    words = words.map((w) => SYNONYMS[w] || w);
    if (this.part === 2) {
      const n = Number(words[0]);
      if (n >= 1 && n <= this.answers().length) { this.answer(n - 1); return; }
      this.add('> ' + raw, 'me');
      this.add(this.jinu.reply(cmd, -1), 'jinu');
      this.add('Appa: Ha! Pick an answer, buddy.', 'dad');
      return;
    }
    let verb = words[0];
    let what = words.length > 1 ? words[words.length - 1] : '';
    if (verb === 'BRUSH' && (what === 'TEETH' || what === 'JINU')) { verb = 'GIVE'; what = 'JINU'; }
    // bath words: "wash jinu", "bathe jinu", "dry jinu", "run the bath"
    if (['WASH', 'SCRUB', 'SOAP'].includes(verb)) { verb = 'SQUEEZE'; what = 'SOAP'; }
    if (['BATHE', 'BATHTUB'].includes(verb) && this.step === BATH_STEP + 1) { verb = 'TAKE'; what = 'JINU'; }
    if (verb === 'DRY') { verb = 'GIVE'; what = 'TOWEL'; }
    if (verb === 'RUN' && what === 'BATHTUB') verb = 'FILL';
    this.act(verb, what, raw, cmd);
  }

  act(verb, what, typed = null, words = null) {
    if (this.part !== 1) return;
    this.add('> ' + (typed || `${verb} ${what}`), 'me');
    const [want, said] = STEPS[this.step];
    if (verb === want[0] && what === want[1]) {
      this.add(said);
      this.add(this.jinu.step(this.step), 'jinu');
      this.emit({ type: 'step', step: this.step });
      this.step += 1;
      this.misses = 0;
      if (this.step === BATH_STEP) {
        this.add('');
        this.add('BATH TIME', 'head');
        this.add('Jinu has toothpaste on his chin and jam in his hair. He needs a bath!');
      }
      if (this.step === STEPS.length) {
        this.add('');
        this.add('BEDROOM', 'head');
        this.add('Jinu climbs into the top bunk. Appa sits on the edge of your bed. He smells like airplanes.');
        this.part = 2;
        this.emit({ type: 'bedroom' });
        this.ask();
      }
      return true;
    }
    if (verb === 'LOOK') {
      this.add(LOOKS[what] || 'You see nothing special.');
      this.add(words ? this.jinu.reply(words, this.step) : this.jinu.reply(what, this.step), 'jinu');
      this.emit({ type: 'look', what });
      return false;
    }
    const key = `${verb} ${what}`;
    if (FUN[key]) {
      this.add(FUN[key]);
      const first = !this.fun.has(key);
      this.fun.add(key);
      if (first) this.add(`✨ Fun thing found! (${this.fun.size} of ${Object.keys(FUN).length})`, 'hint');
      this.add(words ? this.jinu.reply(words, this.step) : this.jinu.nudge(this.step), 'jinu');
      this.emit({ type: 'fun', key, first });
      return false;
    }
    if (SILLY[key]) this.add(SILLY[key]);
    else if (!VERBS.includes(verb) || !WHATS.includes(what)) { /* Jinu answers the words themselves, below */ }
    else if (verb === 'SQUEEZE' && what === 'TOOTHPASTE' && this.step < 1) this.add('Toothpaste needs a brush to land on.');
    else if (verb === 'COUNT' && what === '20') this.add('Counting is for brushing and splashing. Not yet!');
    else if (this.step < BATH_STEP && ['BATHTUB', 'SOAP', 'TOWEL'].includes(what)) this.add('Teeth first, then the bath!');
    else this.add(`You can't ${verb.toLowerCase()} the ${what.toLowerCase()}. Jinu laughs.`);
    // Jinu always has something to say: about the words typed, or a nudge toward the next step
    this.add(words && (!VERBS.includes(verb) || !WHATS.includes(what)) ? this.jinu.reply(words, this.step) : this.jinu.nudge(this.step), 'jinu');
    this.emit({ type: 'wrong', key });
    this.misses += 1;
    // Bob is quick to help: a hint after two wrong tries
    if (this.misses >= 2) { this.add(HINTS[this.step], 'hint'); this.misses = 0; }
    return false;
  }

  hint() { return HINTS[this.step]; }
  question() { return this.q[this.qi]?.[0]; }
  answers() { return this.q[this.qi]?.[1] || []; }

  ask() { this.add('Appa: ' + this.q[this.qi][0], 'dad'); }

  answer(i) {
    if (this.part !== 2 || this.done) return;
    const [text, , reply] = this.answers()[i];
    this.add('Minu: ' + text, 'me');
    this.add('Appa: ' + reply, 'dad');
    this.add(this.jinu.sleepy(this.qi), 'jinu');
    this.emit({ type: 'answer', qi: this.qi, i });
    this.qi += 1;
    if (this.qi >= this.q.length) {
      this.add('');
      this.add('Appa: Sounds like a big day.', 'dad');
      this.add('Click. Appa turns off the light.');
      this.add('Jinu: (from the top bunk) Night night, Minu... zzz...', 'jinu');
      this.done = true;
      this.emit({ type: 'done' });
    } else {
      this.ask();
    }
  }
}
