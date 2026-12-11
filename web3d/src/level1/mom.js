// Level 1: what Mom says back when Minu talks to her. She's busy, warm and no-nonsense: it's a
// school morning, the bus is coming, and Jinu needs help. Whatever Minu types, she answers it,
// and most of the time she steers him back to his brother.
// Kids play this, so a rude word is never shown on screen: Mom just tells Minu off.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { tidy, isRude, echo } from '../level18/answer.js';

const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const pick = (list, s) => list[hash(s) % list.length];

/** How long until the bus, the way Mom would say it. */
export function busIn(secs) {
  const m = Math.ceil(Math.max(0, secs) / 60);
  if (secs <= 30) return 'The bus is almost HERE!';
  return m <= 1 ? 'The bus comes in one minute!' : `The bus comes in ${m} minutes.`;
}

/** What's still missing from the backpack, as a short list ("your homework and Bob"). */
function missing(packed = []) {
  const names = { lunchbox: 'your lunchbox', homework: 'your homework', bob: 'Bob', yellowy: 'Yellowy', rhino: 'Rhino' };
  const left = Object.keys(names).filter((k) => !packed.includes(k)).map((k) => names[k]);
  if (!left.length) return '';
  return left.length === 1 ? left[0] : `${left.slice(0, -1).join(', ')} and ${left[left.length - 1]}`;
}

/**
 * What Mom says back. ctx tells her about the morning:
 *   hint    - what Jinu needs next (Bob's hint line)
 *   clock   - seconds until the bus
 *   packed  - ids already in the backpack
 *   cross   - Minu has been making mischief
 *   talks   - how many lines Minu has said to her so far
 * Returns { said, mom, end, scold }: said is Minu's line as shown, mom is her answer, end means
 * the chat closes after it, and scold (a MOM_SCOLD reason in logic.js) means she then tells him off.
 */
export function momSays(typed, ctx = {}) {
  const said = tidy(typed);
  const s = said.toLowerCase().replace(/[’']/g, "'");
  const hint = ctx.hint ? ` ${ctx.hint}` : '';
  const bus = busIn(ctx.clock ?? 300);
  const r = (mom, end = false) => ({ said, mom, end });

  if (!said) return { said: 'Bye, Mom!', mom: 'Bye, sweetie! Go help your brother.', end: true };
  if (isRude(said)) return { said: '...', mom: 'Minu! We do NOT talk like that in this house.', end: true, scold: 'rude' };

  // Goodbye, or "OK, I'll go": she sends him off.
  if (/\b(bye|goodbye|see you|see ya|gotta go|got to go|later)\b/.test(s)) return r('Bye, honey! Love you. Now go, go, go!', true);
  if (/^(ok|okay|k|fine|alright|all right|sure|yes|yeah|yep|yes mom|ok mom|okay mom|on it|i will|i'll go|i'm going|going)\b[ .!]*$/.test(s)) {
    return r(`Thank you, sweetie! ${pick(['You are the best big brother.', 'I knew I could count on you.', 'Go on, quick quick!'], s)}`, true);
  }
  if (ctx.cross && /\b(sorry)\b/.test(s)) return r('Thank you for saying sorry. Now no more silly stuff, OK? Jinu needs you.' + hint);
  if (/\b(sorry)\b/.test(s)) return r("It's OK, honey. Just help your brother." + hint);

  // Pushing back about helping Jinu.
  if (/\b(no|nope|nah|don't want|dont want|do i have to|why me|why do i|not fair|unfair|make me|later|in a minute|five more minutes)\b/.test(s)) {
    return r(`${pick(["Because you're the big brother, and he looks up to you.", 'Yes, you do. We all help each other in this family.', "Nice try, mister. The bus won't wait for anybody."], s)}${hint}`);
  }
  // Asking what to do.
  if (/\b(help|what (do|should|can) i|what now|what next|where is|where's|wheres|i can't find|cant find|can't find|lost|stuck|how do i)\b/.test(s)) {
    return r(ctx.hint ? `Let's see... ${ctx.hint}` : 'Jinu is all set for now. Check your backpack!');
  }

  const TOPICS = [
    [/\b(jinu|brother|bathroom)\b/, () => `${pick(["Jinu's in the bathroom getting ready, and he's asking for things.", 'Your brother needs you this morning.', "He's only five, honey. He needs his big brother."], s)}${hint}`],
    [/\b(bus|late|time|hurry|clock|minutes)\b/, () => `${bus} ${pick(['Hurry, hurry!', 'Chop chop!', 'No dawdling!'], s)}`],
    [/\b(backpack|bag|pack|packed|lunch|lunchbox|homework)\b/, () => {
      const m = missing(ctx.packed);
      return m ? `Is everything in your backpack? You still need ${m}.` : 'Backpack all packed? Good job, honey!';
    }],
    [/\b(waffle|waffles|breakfast|hungry|eat|food|milk|cereal|pancake|pancakes|toast)\b/, () => "There are waffles in the freezer. Toast one for Jinu, and grab one for yourself. Eat it on the way!"],
    [/\b(dad|daddy|papa|appa)\b/, () => 'Appa comes home tonight! He misses you both so much. Be good for me until then.'],
    [/\b(school|teacher|class|test|math)\b/, () => "You're going to have a great day at school. But first you have to GET there."],
    [/\b(bob|yellowy|rhino|stuffies|stuffy|stuffed)\b/, () => {
      const m = missing(ctx.packed);
      return m && /bob|yellowy|rhino/.test(m) ? `Your stuffies want to come too! Still missing: ${m}.` : 'Bob, Yellowy and Rhino are all ready for school. Cute!';
    }],
    [/\b(marble|marbles)\b/, () => 'Marbles everywhere! Pick them up before somebody slips on one.'],
    [/\b(tired|sleepy|yawn|bed|sleep)\b/, () => 'Me too, honey. Coffee for me, sneakers for you!'],
    [/\b(love|hug|miss)\b/, () => `I love you too, sweetie. Big hug! Now scoot.`],
    [/\b(tv|game|games|play|video|tablet|phone)\b/, () => 'No games before school. Maybe after, if you help your brother.'],
    [/\b(sad|cry|crying|upset|scared|worried|nervous)\b/, () => "Oh, honey. Come here. It's going to be a good day, I promise."],
    [/\b(happy|great|awesome|good|fun|cool)\b/, () => `That's my boy! ${pick(['Keep it up.', 'Now go help Jinu.', 'Love that energy.'], s)}`],
    [/\b(thank|thanks)\b/, () => "You're welcome, sweetie."],
    [/\b(joke|funny|laugh)\b/, () => 'Why did the waffle miss the bus? It was too toasted! Now hurry, so you don\'t miss yours.'],
    [/\b(mom|mommy|mum|mama|eomma)\b/, () => `Yes, honey?${pick([' I am listening.', ' What is it?', ''], s)}`],
    [/\b(hi|hello|hey|morning|good morning)\b/, () => `Good morning, sweetie! ${pick(['Did you sleep well?', 'Rise and shine!', 'Big day today!'], s)}${hint}`],
    [/\b(minu)\b/, () => "That's you! My favourite big boy."],
    [/\b(shoes|sneakers|socks|shirt|clothes|dressed)\b/, () => "Shoes on, teeth brushed, hair... we'll work on the hair." + hint],
  ];
  for (const [re, line] of TOPICS) if (re.test(s)) return r(line());

  if (/\?\s*$/.test(s)) return r(`${pick(['Good question! Ask me tonight at dinner.', 'Hmm, I don\'t know, honey. Ask Appa tonight!', 'We can talk about it after school.'], s)}${hint}`);
  const q = echo(said);
  return r(`${q}${pick(["That's nice, honey. Now, your brother...", 'Mm-hmm. Tell me all about it after school.', 'Oh really? Wow. Now hurry up!', 'OK, sweetie. I heard you.'], s)}${q ? '' : hint}`);
}
