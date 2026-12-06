// The day, in order: every level's page, name and time, so each level knows what comes next.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const DAY = [
  { n: 1, page: 'index.html', name: 'Telemachus', time: '7:30 am', who: 'Minu', blurb: 'Morning rush at home' },
  { n: 2, page: 'level2.html', name: 'Nestor', time: '9:00 am', who: 'Minu', blurb: 'Math against the clock' },
  { n: 3, page: 'level3.html', name: 'Proteus', time: '10:30 am', who: 'Minu', blurb: 'Tag in the playground maze' },
  { n: 4, page: 'level4.html', name: 'Calypso', time: '7:30 am', who: 'Jinu', blurb: 'Get dressed, then race to school', soon: true },
  { n: 5, page: 'level5.html', name: 'Lotus Eaters', time: '9:00 am', who: 'Jinu', blurb: 'Stay awake over pillow hills', soon: true },
  { n: 6, page: 'level6.html', name: 'Hades', time: '10:30 am', who: 'Jinu', blurb: 'Memory cards for a friend who is moving', soon: true },
  { n: 7, page: 'level7.html', name: 'Aeolus', time: '11:30 am', who: 'Jinu', blurb: 'Hand out drawings in the wind', soon: true },
  { n: 8, page: 'level8.html', name: 'Lestrygonians', time: '12:15 pm', who: 'Jinu', blurb: 'Stack the lunch tray', soon: true },
  { n: 9, page: 'level9.html', name: 'Scylla and Charybdis', time: '1:30 pm', who: 'Minu', blurb: 'Keep the idea bouncing', soon: true },
  { n: 10, page: 'level10.html', name: 'Wandering Rocks', time: '3:00 pm', who: 'Minu and Jinu', blurb: 'Cross the busy streets', soon: true },
  { n: 11, page: 'level11.html', name: 'Sirens', time: '3:45 pm', who: 'Minu and Jinu', blurb: 'Beat the game music, get out the door', soon: true },
  { n: 12, page: 'level12.html', name: 'Cyclops', time: '4:30 pm', who: 'Minu', blurb: 'Stand up to the big kid' },
  { n: 13, page: 'level13.html', name: 'Nausicaa', time: '6:30 pm', who: 'Minu', blurb: 'Fireworks light the way to a lost shoe', soon: true },
  { n: 14, page: 'level14.html', name: 'Oxen of the Sun', time: '7:30 pm', who: 'Minu and Jinu', blurb: 'Meet the new baby next door', soon: true },
  { n: 15, page: 'level15.html', name: 'Circe', time: '8:15 pm', who: 'Minu and Jinu', blurb: 'Too much cake: the house goes silly', soon: true },
  { n: 16, page: 'level16.html', name: 'Eumaeus', time: '8:45 pm', who: 'Minu and Jinu', blurb: 'A late snack with Dad', soon: true },
  { n: 17, page: 'level17.html', name: 'Ithaca', time: '9:15 pm', who: 'Minu', blurb: 'Teeth, then tell Dad about the day' },
  { n: 18, page: 'level18.html', name: 'Penelope', time: '9:45 pm', who: 'Minu', blurb: 'Drifting off: yes' },
];

export const levelInfo = (n) => DAY.find((l) => l.n === n);
/** The next playable level after n (after 18 a new day starts at Level 1). Levels marked soon are skipped. */
export const nextLevel = (n) => DAY.slice(DAY.findIndex((l) => l.n === n) + 1).find((l) => !l.soon) || DAY[0];
