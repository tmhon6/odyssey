// Level 18: what Appa says back to the answer the player types.
// Kids play this, so a rude word is never shown on screen: Appa just says goodnight.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const MAX_ANSWER = 60;
/** The answer from the book, used when the player chooses not to type. */
export const BOOK_YES = 'yes yes I said yes I will yes';

const RUDE = ['stupid', 'dumb', 'idiot', 'moron', 'hate', 'shut up', 'kill', 'die', 'dead', 'damn', 'hell', 'crap',
  'suck', 'sucks', 'fart', 'poop', 'butt', 'jerk', 'loser', 'ugly', 'fuck', 'fck', 'shit', 'bitch', 'ass', 'sex',
  'dick', 'piss', 'bastard', 'wtf', 'stfu', 'gun', 'blood'];
const has = (s, words) => words.some((w) => new RegExp(`\\b${w.replace(/ /g, '\\s+')}\\b`).test(s));

/** Tidy what was typed: one line, no odd characters, not too long. */
export function tidy(text) {
  return String(text ?? '')
    .replace(/[\u0000-\u001f<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_ANSWER);
}

export const isRude = (s) => has(s.toLowerCase().replace(/[^a-z' ]/g, ' '), RUDE) || /[*#@$]{2,}/.test(s);

// The player's own words, said back only when they are short and plain.
const quotable = (said) => said.length <= 32 && /^[a-z0-9 ,.!?'’-]+$/i.test(said);
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const pick = (list, s) => list[hash(s) % list.length];
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// Say the player's words back the way Appa would: "i like trains" -> "You like trains?"
const SWAP = { i: 'you', "i'm": "you're", im: "you're", my: 'your', me: 'you', am: 'are', mine: 'yours', myself: 'yourself', you: 'I', your: 'my', "you're": "I'm", yours: 'mine' };
export function echo(said) {
  if (!quotable(said)) return '';
  const words = said.replace(/[.!?]+$/, '').split(' ').map((w) => SWAP[w.toLowerCase().replace(/’/g, "'")] ?? w.toLowerCase());
  return cap(words.join(' ')) + '? ';
}

// Things Minu might talk about, and what Appa says back. {w} is the word that matched.
const TOPICS = [
  [/\b(love|miss|missed|hug)\b/, ['I love you more than all the stars in the sky.', 'I missed you too, so much. I am home now.', 'Big hug. The biggest.']],
  [/\b(scared|scary|afraid|monster|monsters|dark|nightmare|ghost)\b/, ['Nothing scary in here. Yellowy is on watch, and I am right down the hall.', 'If you get scared, come find me. Any time.']],
  [/\b(sad|cry|crying|upset|bad day)\b/, ['Oh, buddy. Tomorrow is a brand new day. I am here.', 'Everyone has sad days. I love you on all of them.']],
  [/\b(jinu|brother)\b/, ['Jinu looks up to you so much, you know.', 'You took such good care of Jinu today.', 'Jinu is snoring already. Like a little train.']],
  [/\b(bob|cube)\b/, ['Bob and his cube! Did he solve it yet?', 'Bob is the best helper. Just like you.']],
  [/\b(yellowy|star|stars)\b/, ['Yellowy is glowing for you. She keeps the bad dreams away.', 'Look at Yellowy. She is the brightest star in the room.']],
  [/\b(rhino)\b/, ['Rhino is so squishy. Good guard, Rhino.', 'Rhino is keeping watch tonight.']],
  [/\b(sy|bully|big kid|visor)\b/, ['You stood up to Sy, and you were kind too. I am proud of you.', 'Sy might be your friend one day. You never know.']],
  [/\b(cerberus|dog|puppy|mung)\b/, ['A dog that licks your hand is a good dog.', 'Maybe we can visit a dog this weekend.']],
  [/\b(kasper|friend|friends)\b/, ['Good friends are treasure. Hold on to them.', 'Tell me all about your friends at breakfast.']],
  [/\b(school|teacher|class|homework|math)\b/, ['School again tomorrow. You are going to do great.', 'I want to hear everything about school tomorrow.']],
  [/\b(bus)\b/, ['The bus! Tomorrow we will be early. Maybe.', 'You made the bus. That is a win.']],
  [/\b(waffle|waffles|pancake|pancakes|breakfast|food|hungry|pizza|ice cream|cookie|cookies)\b/, ['{w}? Hmm. Maybe for breakfast, if you sleep now.', 'I could go for some {w} too. Tomorrow!']],
  [/\b(box|boxing|punch|fight|won|win)\b/, ['A boxing champion in the family! Rest those arms.', 'Champions need lots of sleep.']],
  [/\b(bath|bubbles|teeth|brush)\b/, ['All clean and shiny. Good job.', 'You smell like bubbles. Nice.']],
  [/\b(happy|fun|great|awesome|best|cool|amazing)\b/, ['I am so glad it was a good day.', 'That makes me happy too.']],
  [/\b(tired|sleepy|yawn)\b/, ['Then close those eyes. Sleep tight.', 'Me too, buddy. Me too.']],
  [/\b(game|games|play|video)\b/, ['We can play together this weekend. Deal?', 'Games tomorrow. Dreams tonight.']],
  [/\b(mom|mommy|mum)\b/, ['Mom loves you to the moon and back.', 'Mom will come kiss you goodnight too.']],
  [/\b(work|trip|airplane|plane|flight)\b/, ['I flew on a big airplane. I thought about you the whole time.', 'My trip was long, but I am home now.']],
  [/\b(tomorrow|weekend|saturday|sunday)\b/, ['Tomorrow is another day. Maybe pancakes.', 'We will make it a good one.']],
  [/\b(thank|thanks|thank you)\b/, ['You are welcome, buddy.', 'Thank YOU. You were a great big brother today.']],
  [/\b(sorry)\b/, ['It is OK. Everyone makes mistakes. I love you.', 'Thank you for saying sorry. That is brave.']],
  [/\b(hi|hello|hey)\b/, ['Hi, buddy. Shh, Jinu is sleeping.', 'Hello to you too.']],
  [/\b(joke|funny|laugh)\b/, ['Why did the star go to school? To get brighter! Goodnight.', 'Ha! You always make me laugh.']],
  [/\b(dad|daddy|papa|appa)\b/, ['I am right here, buddy.', 'Yes, buddy?']],
  [/\b(minu)\b/, ['Minu. My favourite name in the whole world.']],
];
const QUESTIONS = [
  [/\b(love me|do you love)\b/, 'Of course I do. Always, always, always.'],
  [/\b(where (did|were) you|where('s| is) your trip|how was (your|the) (trip|work|day))\b/, 'I was on a long trip, on a big airplane. I missed you every day.'],
  [/\b(can (we|i)|will you|could we)\b/, 'Maybe tomorrow. Ask me again at breakfast.'],
  [/\b(why)\b/, 'Good question. Let us think about it in the morning.'],
  [/\b(what|who|how|when)\b/, 'Hmm. Let me think about that while you sleep. I will tell you in the morning.'],
];

/** What Appa says about whatever was typed (an empty string when nothing in it matched). */
export function dadSays(said) {
  const s = said.toLowerCase().replace(/[’']/g, "'");
  for (const [re, line] of QUESTIONS) if (/\?\s*$/.test(s) && re.test(s)) return line;
  for (const [re, lines] of TOPICS) {
    const m = s.match(re);
    if (m) { const line = pick(lines, s); return line.startsWith('{w}') ? cap(line.replace('{w}', m[1] || m[0])) : line.replace('{w}', m[1] || m[0]); }
  }
  if (/\?\s*$/.test(s)) return 'Good question. Let us think about it in the morning.';
  return '';
}

/**
 * What happens after the player answers "Are you going to be a good boy?".
 * Returns { kind, said, big, dad }: said is shown word by word as Minu's answer, big is the one
 * glowing word at the end, and dad is Appa's reply, about what was actually typed.
 */
export function respond(typed) {
  const said = tidy(typed);
  const s = said.toLowerCase().replace(/[’']/g, "'");
  const short = (fallback) => (said.length && said.length <= 16 ? said : fallback);
  if (!said) return { kind: 'yes', said: BOOK_YES, big: 'yes', dad: 'Appa: That\'s my boy. Sleep tight, Minu.' };
  if (isRude(said)) {
    return { kind: 'oops', said: '...', big: 'goodnight', dad: "Appa: Hmm. Let's try that again in the morning. I love you. Goodnight." };
  }
  const about = dadSays(said);
  const add = (line) => (about ? `${line} ${about}` : line);
  if (/\b(maybe|idk|i don't know|dunno|perhaps|try|trying|probably|not sure|i think so|sometimes)\b/.test(s)) {
    return { kind: 'maybe', said, big: short('maybe'), dad: 'Appa: ' + add('Trying is all anyone can do.') };
  }
  if (/\b(yes+|yeah|yea|yep|yup|ya|yas|ok|okay|okey|sure|i will|i'll be|of course|definitely|always|promise|uh huh|absolutely|totally)\b/.test(s)) {
    return { kind: 'yes', said, big: short('yes'), dad: 'Appa: ' + add("That's my boy.") };
  }
  if (/\b(no+|nope|nah|never|not)\b/.test(s)) {
    return { kind: 'no', said, big: short('no'), dad: 'Appa: ' + add('Ha! Well, I love you anyway.') };
  }
  if (about) return { kind: 'other', said, big: short('goodnight'), dad: 'Appa: ' + about };
  const q = echo(said);
  return { kind: 'other', said, big: short('goodnight'), dad: `Appa: ${q}${pick(['Hmm, I like that. Tell me more tomorrow, OK?', 'You know what? Me too.', 'I will remember that. I love you, buddy.'], s)}` };
}

/** After the first answer, Minu can keep talking to Appa for a little while. */
export const MAX_CHATS = 3;
export function chat(typed) {
  const said = tidy(typed);
  const s = said.toLowerCase();
  if (!said || /\b(good ?night|night night|bye|sleep now|nite)\b/.test(s)) {
    return { said: said || 'Goodnight, Appa.', big: '', dad: 'Appa: Goodnight, Minu. Sweet dreams.', end: true };
  }
  if (isRude(said)) return { said: '...', big: '', dad: "Appa: Hmm. Let's try that again in the morning. Goodnight.", end: true };
  const about = dadSays(said);
  const q = echo(said);
  return { said, big: '', dad: 'Appa: ' + (about || q + pick(['Hmm, I like that. Tell me more tomorrow, OK?', 'Really? Wow.', 'I will remember that.', 'You are full of surprises, buddy.'], s)), end: false };
}
