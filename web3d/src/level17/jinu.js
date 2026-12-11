// Level 17: what Jinu (5) says back to everything Minu types or picks. Built on Level 18's reply
// helpers (tidy, the rude-word guard, the "say it back" swap), so a rude word is never shown.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { tidy, isRude } from '../level18/answer.js';

const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// Jinu says Minu's words back, little-kid style: "i like trains" -> "You like trains"
const SWAP = { i: 'you', "i'm": "you're", im: "you're", my: 'your', me: 'you', am: 'are', mine: 'yours', you: 'I', your: 'my', "you're": "I'm", yours: 'mine' };
const quotable = (said) => said.length <= 28 && /^[a-z0-9 ,.!?'’-]+$/i.test(said);
function echo(said) {
  return cap(said.replace(/[.!?]+$/, '').split(' ').map((w) => SWAP[w.toLowerCase().replace(/’/g, "'")] ?? w.toLowerCase()).join(' '));
}

// Things Minu might say, and what Jinu says back. {w} is the word that matched.
export const TOPICS = [
  [/\b(dino|dinos|dinosaur|dinosaurs|t ?rex|rawr)\b/, ['RAWR! I\'m a T. rex with clean teeth!', 'Dinos brushed their teeth too. Probably.', 'My brush is a dino. It bites germs. Chomp!']],
  [/\b(duck|ducks|ducky|quack)\b/, ['Quack quack! The ducks are having a meeting.', 'This duck is named Captain. That one is Captain Two.']],
  [/\b(bubble|bubbles|foam)\b/, ['Look, a bubble beard! I\'m Appa!', 'Bubbles on my nose! Pop!', 'I want a MOUNTAIN of bubbles.']],
  [/\b(splash|water|swim|swimming|wet)\b/, ['SPLASH! Oops. The mirror is wet.', 'I\'m a fish! Blub blub.']],
  [/\b(teeth|tooth|brush|toothbrush|floss)\b/, ['My teeth are SO sparkly. Look! Eeeee.', 'I have twenty teeth. Or a hundred.']],
  [/\b(toothpaste|paste|bubblegum)\b/, ['Bubblegum toothpaste is yummy. Can I eat it? No? OK.']],
  [/\b(soap|shampoo|wash|clean|scrub)\b/, ['Not in my eyes! Not in my eyes!', 'I smell like strawberries now.']],
  [/\b(towel|burrito|dry)\b/, ['I\'m a burrito! A Jinu burrito!']],
  [/\b(waffle|waffles|pancake|pancakes|breakfast|hungry|snack|food|pizza|ice cream|cookie|cookies|candy|cake)\b/, ['{w}! Can we have {w} right now? Pleeease?', 'I\'m hungry for {w}. My tummy is growling. Grrr.', 'Hot {w}? Hot ones!']],
  [/\b(dad|daddy|papa|appa)\b/, ['Appa is HOME! Appa smells like airplanes.', 'Is Appa going to read us a story?', 'I missed Appa a hundred million.']],
  [/\b(mom|mommy|mum)\b/, ['Mommy gives the best kisses.', 'Can Mommy come too?']],
  [/\b(minu|brother|big brother)\b/, ['Minu is the best big brother in the WHOLE world.', 'Minu, you\'re silly. Hee hee.']],
  [/\b(jinu)\b/, ['That\'s me! I\'m Jinu!', 'Yes? I\'m right here. In my pajamas.']],
  [/\b(yellowy|star|stars)\b/, ['Yellowy is on my bed! She glows.', 'Twinkle twinkle, Yellowy!']],
  [/\b(bob|cube|cat|kitty)\b/, ['Bob can do the cube with his eyes closed.', 'Meow! I\'m Bob!']],
  [/\b(rhino)\b/, ['Rhino is squishy. CHARGE!', 'Rhino wants a bath too.']],
  [/\b(fuzzy|bear|teddy)\b/, ['Fuzzy is shy. He\'s hiding.']],
  [/\b(mung|dog|puppy|doggy|woof)\b/, ['Woof woof! I\'m a puppy!', 'Can we get a dog? A big black one?']],
  [/\b(monster|monsters|scary|scared|ghost|dark|afraid)\b/, ['Monsters are scared of bubbles. Everybody knows that.', 'You protect me, OK? And Yellowy.']],
  [/\b(sleep|sleepy|tired|bed|bedtime|yawn|nap)\b/, ['I\'m NOT sleepy. *big yawn* OK, a little.', 'Five more minutes!']],
  [/\b(school|teacher|class|homework|math)\b/, ['At school I painted a purple sun.', 'My teacher says I\'m a good listener. Sometimes.']],
  [/\b(bus|car|cars|truck|race|kart|train|vroom)\b/, ['Vroom vroom! Beep beep!', 'I want to drive a race car when I\'m six.', 'Choo choo!']],
  [/\b(chicken|bawk)\b/, ['Bawk bawk! I\'m a chick!']],
  [/\b(song|sing|music|dance)\b/, ['La la la, I\'m in the bath, la la la!', 'Can we sing the bubble song?']],
  [/\b(joke|funny|silly|laugh|tickle)\b/, ['Knock knock! ...I forgot the rest. Hee hee!', 'Tickle tickle! No, YOU stop!']],
  [/\b(love|hug|hugs|kiss)\b/, ['I love you too, Minu. Big squeeze!', 'Hug! The biggest one!']],
  [/\b(sorry|oops)\b/, ['That\'s OK. I forgive you. Forever.']],
  [/\b(thank|thanks)\b/, ['You\'re welcome! I\'m polite.']],
  [/\b(hi|hello|hey|yo)\b/, ['Hi Minu! Hi hi hi!', 'Hello! I\'m in my pajamas!']],
  [/\b(please)\b/, ['You said the magic word!']],
  [/\b(game|games|play|toy|toys|lego)\b/, ['Can we play one more game? Just one?', 'I want to play LEGO in the bath.']],
];

// What Jinu says when a bathroom step works (one per step in logic.js STEPS)
export const STEP_LINES = [
  ['My dino brush! Rawr!', 'Green is my favorite. And blue. And green.'],
  ['More toothpaste! A mountain!', 'It\'s blue like the ocean.'],
  ['I can do it myself! ...Which end goes in?', 'Scrub scrub scrub!'],
  ['You count, I scrub! Eighteen, nineteen, twenty!', 'My teeth are shiny like a car.'],
  ['The cup has a rocket! 3, 2, 1, blast off!'],
  ['SPLOOSH! Did you see that spit? So far!', 'All done! Can I have a cookie? No? OK.'],
  ['Bubbles! Bubbles! BUBBLES!', 'Is it warm? Is it hot? Is it just right?'],
  ['Wheee! Cannonball!', 'The ducks say hi.'],
  ['I\'m Appa! Look at my beard! Ho ho ho!', 'Bubble hat! I\'m a king!'],
  ['Fifteen, sixteen... I skipped some. You count.', 'Splash splash splash!'],
  ['I\'m a burrito! A Jinu burrito!', 'So fluffy. I live here now.'],
];

// When Minu tries something that doesn't work yet, Jinu nudges toward the next step
const NUDGE = [
  'Where\'s my dino brush?', 'My brush needs toothpaste!', 'Give me my brush! I can do it!', 'How long do I brush? Count for me!',
  'I\'m thirsty. Fill my rocket cup!', 'Give me the cup! I want to spit!', 'Can we fill the bath now?', 'Lift me in! Lift me in!',
  'Where\'s the bubble soap?', 'How long do I splash? Count!', 'I\'m cold! Where\'s my towel?',
];

const FALLBACK = [
  (w) => `${w}? Hee hee! You said ${w.toLowerCase()}!`,
  (w) => `${w}? That's silly, Minu.`,
  (w) => `${w}! I can say that too! ${w}!`,
  (w) => `What's "${w.toLowerCase()}"? Is it a dinosaur?`,
  (w) => `${w}... Hmm. I'm going to tell Appa you said that. In a good way.`,
];
const PLAIN = ['Huh? Say it again, Minu!', 'Is that a dinosaur word?', 'Hee hee! You talk funny.', 'I don\'t know that one. Is it a secret?'];

/** A Jinu replier that tries not to say the same thing twice in a row. */
export class JinuVoice {
  constructor() { this.used = new Set(); this.n = 0; }
  pick(list, seed) {
    const start = (hash(seed) + this.n++) % list.length;
    for (let i = 0; i < list.length; i++) {
      const line = list[(start + i) % list.length];
      const key = typeof line === 'function' ? line.toString() : line;
      if (!this.used.has(key)) { this.used.add(key); if (this.used.size > 30) this.used.delete(this.used.values().next().value); return line; }
    }
    return list[start];
  }

  /** Jinu's answer to words Minu typed (a string starting "Jinu: "). step = the bathroom step, or -1 in bed. */
  reply(typed, step = -1) {
    const said = tidy(typed);
    if (!said) return '';
    if (isRude(said)) return this.pick(['Jinu: Ooooh! That\'s a BAD word! I\'m telling Appa!', 'Jinu: Minu! We don\'t say that! *gasp*'], said);
    const s = said.toLowerCase().replace(/[’']/g, "'");
    for (const [re, lines] of TOPICS) {
      const m = s.match(re);
      if (m) { const line = this.pick(lines, s); const w = m[1] || m[0]; return 'Jinu: ' + (line.startsWith('{w}') ? cap(line.replace(/\{w\}/g, w)) : line.replace(/\{w\}/g, w)); }
    }
    if (/\b(yes|yeah|yep|ok|okay|sure)\b/.test(s)) return 'Jinu: ' + this.pick(['Yay!', 'Yes yes yes!', 'OK! Pinky promise?'], s);
    if (/\b(no|nope|nah|never)\b/.test(s)) return 'Jinu: ' + this.pick(['Yes!', 'Pleeease?', 'No YOU no!'], s);
    if (/\?\s*$/.test(s)) return 'Jinu: ' + this.pick(['I don\'t know! Do YOU know?', 'Because! That\'s why.', 'Ask Bob. Bob knows everything.', 'Hmm... maybe? Yes. No. Maybe!'], s);
    const tail = step >= 0 && step < NUDGE.length ? ` ${NUDGE[step]}` : '';
    if (quotable(said)) return 'Jinu: ' + this.pick(FALLBACK, s)(echo(said)) + tail;
    return 'Jinu: ' + this.pick(PLAIN, s) + tail;
  }

  /** Jinu's happy line when a step works. */
  step(i) { return 'Jinu: ' + this.pick(STEP_LINES[i] || ['Yay!'], String(i)); }

  /** When a menu pick doesn't work yet, Jinu nudges toward what comes next. */
  nudge(step) { return 'Jinu: ' + this.pick([NUDGE[step], 'Hee hee! Not that, silly.', 'That tickles! But no.'].filter(Boolean), String(step)); }

  /** From the top bunk while Minu answers Appa. */
  sleepy(qi) {
    return 'Jinu: ' + this.pick([
      ['(from the top bunk) And me! I saw everybody too!', '(from the top bunk) Did you see ME?'],
      ['(sleepily) The hardest part is staying awake...', '(yawning) Brushing is hard.'],
      ['(giggling) Hot waffles! Hot ones!', '(giggling) Upside-down brush! Hee hee!'],
      ['(very sleepy) I\'m proud of you, Minu...', '(mumbling) Me too... zzz...'],
    ][qi] || ['Zzz...'], String(qi));
  }
}
