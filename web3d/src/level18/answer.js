// Level 18: what Dad says back to the answer the player types.
// Kids play this, so a rude word is never shown on screen: Dad just says goodnight.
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

/**
 * What happens after the player answers "Are you going to be a good boy?".
 * Returns { kind, said, big, dad }: said is shown word by word as Minu's answer, big is the one
 * glowing word at the end, and dad is Dad's reply.
 */
export function respond(typed) {
  const said = tidy(typed);
  const s = said.toLowerCase().replace(/[’']/g, "'");
  const short = (fallback) => (said.length && said.length <= 16 ? said : fallback);
  if (!said) return { kind: 'yes', said: BOOK_YES, big: 'yes', dad: 'Dad: That\'s my boy. Sleep tight, Minu.' };
  if (has(s.replace(/[^a-z' ]/g, ' '), RUDE) || /[*#@$]{2,}/.test(s)) {
    return { kind: 'oops', said: '...', big: 'goodnight', dad: "Dad: Hmm. Let's try that again in the morning. I love you. Goodnight." };
  }
  if (/\b(maybe|idk|i don't know|dunno|perhaps|try|trying|probably|not sure|i think so|sometimes)\b/.test(s)) {
    return { kind: 'maybe', said, big: short('maybe'), dad: 'Dad: Trying is all anyone can do. Goodnight, Minu.' };
  }
  if (/\b(yes+|yeah|yea|yep|yup|ya|yas|ok|okay|okey|sure|i will|i'll be|of course|definitely|always|promise|uh huh|absolutely|totally)\b/.test(s)) {
    return { kind: 'yes', said, big: short('yes'), dad: "Dad: That's my boy. Sleep tight, Minu." };
  }
  if (/\b(no+|nope|nah|never|not)\b/.test(s)) {
    return { kind: 'no', said, big: short('no'), dad: 'Dad: Ha! Well, I love you anyway. Tomorrow is another day.' };
  }
  return { kind: 'other', said, big: short('goodnight'), dad: 'Dad: I love you too, buddy. Goodnight.' };
}
