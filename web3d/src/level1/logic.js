// Level 1: Telemachus. 7:30 am.
//
// Jinu is locked in the upstairs bathroom, calling out demands through the
// door. Minu runs around the house to meet them and pack the backpack before
// the bus.
//
// This file is only the rules, with no drawing, so it can be tested on its
// own. The house is a made-up two-storey brick house, seen from the driveway
// side like a dollhouse with that side cut away.
// x runs left to right (the street is off to the left), z from the back wall
// (-7.2) to the cut-away front (+7.2), y is up. Floor 0 is downstairs, 1 upstairs, -1 the basement.

export const FLOOR_H = 3.4;          // height of one storey
export const HOUSE_W = 21;           // the main house is 0..17.2, the kitchen addition reaches 21
export const MAIN_W = 17.2;
export const BACK_Z = -7.2;
export const FRONT_Z = 7.2;
export const WALL_T = 0.2;
export const PAD = 0.28;             // how close Minu can get to a wall or furniture

// Rooms, as rectangles [x0, x1, z0, z1] measured to the middle of the walls.
// "open: false" rooms are locked.
export const ROOMS = [
  { name: 'Living room', floor: 0, rects: [[0, 8.5, -7.2, 4.7]], open: true },
  { name: 'Dining room', floor: 0, rects: [[8.5, 17.2, -7.2, 1.25]], open: true },
  { name: 'Kitchen', floor: 0, rects: [[8.5, 21, 1.25, 4.7], [11.5, 21, 4.7, 7.2], [17.2, 21, 0.8, 1.25]], open: true },
  { name: 'Front hall', floor: 0, rects: [[2.8, 6.4, 4.7, 7.2]], open: true },
  { name: "Mom and Appa's room", floor: 1, rects: [[0, 8.2, -7.2, -0.4], [0, 6.0, -0.4, 2.5]], open: true },
  { name: 'Guest room', floor: 1, rects: [[8.2, 17.2, -7.2, -0.4]], open: true },
  { name: 'Upstairs hall', floor: 1, rects: [[6.0, 8.0, -0.4, 4.9], [8.0, 11.6, 1.8, 4.9], [9.6, 11.6, -0.4, 1.8], [10.0, 11.6, 4.9, 7.2]], open: true },
  { name: 'Our bedroom', floor: 1, rects: [[11.6, 17.2, 0.8, 7.2]], open: true },
  { name: 'Bathroom', floor: 1, rects: [[2.75, 6.0, 2.5, 7.2]], open: false },
  { name: 'Big bathroom', floor: 1, rects: [[0, 2.75, 2.5, 7.2]], open: true },
  // the basement (floor -1), down the steps from the kitchen
  { name: 'Laundry room', floor: -1, rects: [[8.65, 17.2, -2.45, 7.2]], open: true },
  { name: 'Pantry', floor: -1, rects: [[13.1, 17.2, -7.2, -2.45]], open: true },
  { name: 'Storage closet', floor: -1, rects: [[8.65, 13.1, -7.2, -2.45]], open: true },
  { name: 'Basement den', floor: -1, rects: [[3.1, 8.65, 0.7, 7.2]], open: true },
  { name: 'Unfinished basement', floor: -1, rects: [[0, 8.65, -7.2, 0.7], [0, 3.1, 0.7, 2.9]], open: true },
];

// Walls: [x0, z0, x1, z1] along x or along z. The side at z = 7.2 is a dollhouse cut-away: its
// walls (side: true) are there only while the camera is inside the house, so you never see out
// through them, and they're left out when a camera films from outside.
// Walls: [x0, z0, x1, z1] along x or along z. "ext" walls are the outside of the house.
// open: gaps Minu can walk through; shut: doors that stay closed. Both as [from, to] along the wall.
export const WALLS = [
  // downstairs
  { floor: 0, ext: true, a: [0, -7.2], b: [17.2, -7.2] },
  { floor: 0, ext: true, a: [0, -7.2], b: [0, 7.2], shut: [[2.45, 3.75]] },                  // the front door
  { floor: 0, ext: true, a: [17.2, -7.2], b: [17.2, 0.8], shut: [[-4.4, -1.3]] },            // glass doors to the deck
  { floor: 0, ext: true, a: [17.2, 0.8], b: [21, 0.8], shut: [[18.1, 19.5]] },               // back door
  { floor: 0, ext: true, a: [21, 0.8], b: [21, 7.2] },
  { floor: 0, a: [8.5, -7.2], b: [8.5, 4.7], open: [[-4.3, -1.3]] },
  { floor: 0, a: [8.5, 1.25], b: [17.2, 1.25], open: [[9.6, 11.15]] },
  { floor: 0, a: [0, 4.7], b: [8.5, 4.7], open: [[2.95, 5.8]] },
  { floor: 0, a: [8.5, 4.7], b: [11.5, 4.7] },
  { floor: 0, a: [2.8, 4.7], b: [2.8, 7.2] },
  { floor: 0, a: [11.5, 4.7], b: [11.5, 7.2], open: [[5.3, 6.6]] },                         // down to the basement
  { floor: 0, ext: true, side: true, a: [0, 7.2], b: [21, 7.2] },                          // the cut-away side (see below)
  // upstairs
  { floor: 1, ext: true, a: [0, -7.2], b: [17.2, -7.2] },
  { floor: 1, ext: true, a: [0, -7.2], b: [0, 7.2] },
  { floor: 1, ext: true, a: [17.2, -7.2], b: [17.2, 7.2] },
  { floor: 1, a: [8.2, -7.2], b: [8.2, -0.4] },
  { floor: 1, a: [6.0, -0.4], b: [8.2, -0.4] },
  { floor: 1, a: [6.0, -0.4], b: [6.0, 2.5], open: [[1.0, 2.2]] },
  { floor: 1, a: [8.2, -0.4], b: [17.2, -0.4], open: [[9.8, 11.2]] },
  { floor: 1, a: [11.6, -0.4], b: [11.6, 7.2], open: [[1.3, 2.5]] },
  { floor: 1, a: [11.6, 0.8], b: [17.2, 0.8] },
  { floor: 1, a: [0, 2.5], b: [6.0, 2.5], open: [[0.9, 2.1]] },               // into the big bathroom
  { floor: 1, a: [6.0, 2.5], b: [6.0, 7.2], shut: [[3.15, 4.65]] },                          // Jinu's door
  { floor: 1, a: [2.75, 2.5], b: [2.75, 7.2] },
  { floor: 1, ext: true, side: true, a: [0, 7.2], b: [17.2, 7.2] },                         // the cut-away side
  // basement
  { floor: -1, ext: true, a: [0, -7.2], b: [17.2, -7.2] },
  { floor: -1, ext: true, a: [0, -7.2], b: [0, 7.2] },
  { floor: -1, ext: true, a: [17.2, -7.2], b: [17.2, 7.2] },
  { floor: -1, ext: true, side: true, a: [0, 7.2], b: [17.2, 7.2] },                        // the cut-away side
  { floor: -1, a: [8.65, -7.2], b: [8.65, 4.7], open: [[1.9, 3.4]] },
  { floor: -1, a: [8.65, -2.45], b: [17.2, -2.45], open: [[9.9, 11.5], [14.5, 15.9]] },
  { floor: -1, a: [13.1, -7.2], b: [13.1, -2.45] },
];

// Built-in closets: solid blocks [x0, x1, z0, z1].
export const CLOSETS = [
  { floor: 0, r: [0, 2.8, 4.7, 7.2] },
  { floor: 1, r: [8.0, 9.6, -0.4, 1.8] },
  { floor: 1, r: [11.6, 17.2, -0.4, 0.8] },
  { floor: -1, r: [0, 3.1, 2.9, 7.2] },              // the furnace nook
];

// Furniture Minu can't walk through: footprints [x0, x1, z0, z1]. Minu slides along them.
// `mod` names the room's set of furniture it belongs to, which can move to another room.
export const FURNITURE = [
  // living room
  { floor: 0, name: 'couch', mod: 'living', r: [2.8, 5.6, -6.93, -5.97] },
  { floor: 0, name: 'coffee table', mod: 'living', r: [3.45, 4.95, -4.63, -3.78] },
  { floor: 0, name: 'armchair', mod: 'living', r: [0.78, 1.62, -1.85, -0.95] },
  { floor: 0, name: 'lamp', mod: 'living', r: [7.45, 7.75, -6.75, -6.45] },
  { floor: 0, name: 'plant', mod: 'living', r: [0.48, 0.92, -6.82, -6.38] },
  { floor: 0, name: 'piano', r: [7.52, 8.4, 0.84, 2.36] },
  // dining room
  { floor: 0, name: 'dining table', mod: 'dining', r: [10.7, 14.9, -4.55, -1.85] },
  { floor: 0, name: 'sideboard', mod: 'dining', r: [11.7, 13.9, -7.2, -6.56] },
  // kitchen
  { floor: 0, name: 'back counter', r: [11.6, 16.4, 1.34, 1.96] },
  { floor: 0, name: 'sink counter', r: [13.1, 16.4, 6.49, 7.11] },
  { floor: 0, name: 'fridge', r: [8.67, 9.43, 3.4, 4.4] },
  { floor: 0, name: 'freezer', r: [20.0, 20.8, 5.45, 6.55] },
  { floor: 0, name: 'kitchen table', r: [18.35, 19.85, 2.2, 5.0] },
  // upstairs
  { floor: 1, name: 'bunk bed', mod: 'bedroom', r: [15.75, 16.95, 1.45, 3.75] },
  { floor: 1, name: 'dresser', mod: 'bedroom', r: [12.85, 14.35, 0.95, 1.55] },
  { floor: 1, name: 'desk', mod: 'bedroom', r: [12.3, 13.7, 6.17, 6.83] },
  { floor: 1, name: 'big bed', r: [2.0, 6.0, -7.2, -4.4] },
  { floor: 1, name: 'toilet', r: [0.1, 0.8, 4.05, 4.75] },
  { floor: 1, name: 'vanity', r: [0.15, 0.75, 2.75, 3.65] },
  { floor: 1, name: 'mom', r: [3.1, 3.7, -2.5, -1.9] },             // Mom, standing by the bed
  { floor: 1, name: 'guest bed', mod: 'guest', r: [13.65, 15.55, -7.2, -4.3] },
  { floor: 1, name: 'guest dresser', mod: 'guest', r: [9.35, 10.65, -7.05, -6.55] },
  // basement
  { floor: -1, name: 'bar', r: [9.0, 11.3, 4.05, 4.65] },
  { floor: -1, name: 'washer and dryer', r: [11.6, 14.3, 6.3, 7.2] },
  { floor: -1, name: 'laundry sink', r: [14.4, 15.2, 6.5, 7.2] },
  { floor: -1, name: 'boiler', r: [16.0, 17.2, 5.6, 7.2] },
  { floor: -1, name: 'pantry shelves', r: [16.6, 17.2, -7.2, -2.6] },
  { floor: -1, name: 'storage shelves', r: [8.75, 13.0, -7.2, -6.6] },
  { floor: -1, name: 'sofa', r: [5.2, 6.05, 2.3, 4.3] },
  { floor: -1, name: 'furnace', r: [0.15, 1.15, 1.55, 2.75] },
  { floor: -1, name: 'water heater', r: [1.4, 2.05, 2.05, 2.75] },
  { floor: -1, name: 'workbench', r: [3.2, 5.2, -7.2, -6.55] },
  { floor: -1, name: 'post', r: [2.82, 2.98, -3.28, -3.12] },
  { floor: -1, name: 'post', r: [5.72, 5.88, -3.28, -3.12] },
  { floor: -1, name: 'tv', r: [3.15, 3.55, 2.6, 4.0] },
  { floor: -1, name: 'boxes', r: [0.3, 2.5, -6.9, -5.1] },
  { floor: -1, name: 'old bike', r: [5.6, 7.6, -6.95, -6.45] },
];

// The stairs run along the driveway side, from the front hall up to the upstairs hall.
export const STAIRS = {
  x0: 6.4, x1: 10.0, z0: 5.0, z1: 7.0,                 // bottom step at x0, top at x1
  bottom: { x0: 5.5, x1: 6.3, z0: 5.0, z1: 7.0 },      // step in here (downstairs) to go up
  top: { x0: 10.1, x1: 10.9, z0: 5.0, z1: 7.0 },       // step in here (upstairs) to go down
  arriveDown: [4.3, 5.9],
  arriveUp: [10.9, 3.8],
  hole: [6.4, 10.0, 4.9, 7.2],                         // upstairs, the open stairwell
  base: [6.4, 11.5, 4.7, 7.2],                         // downstairs, the stairs and the basement steps
  time: 1.1,                                           // seconds to go up or down
  lower: 0, upper: 1,                                  // the floors at the bottom and the top
};
// The basement steps go down from a doorway in the kitchen, under the main stairs, to the den.
export const CELLAR_STAIRS = {
  x0: 6.0, x1: 11.5, z0: 5.0, z1: 7.0,
  bottom: { x0: 5.2, x1: 5.9, z0: 5.0, z1: 7.0 },      // in the den (basement) to go up
  top: { x0: 11.0, x1: 11.75, z0: 5.3, z1: 6.6 },      // in the kitchen doorway to go down
  arriveDown: [4.6, 6.0],
  arriveUp: [12.4, 6.0],
  landing: [10.9, 11.5, 5.3, 6.6],                     // downstairs, the top step inside the doorway
  base: [6.0, 11.5, 4.8, 7.2],                         // basement, the steps themselves
  time: 1.4,
  lower: -1, upper: 0,
};
export const FLIGHTS = [STAIRS, CELLAR_STAIRS];
export const FLOORS = [-1, 0, 1];

export const SPEED = 3.4;            // Minu's top walking speed, units per second
export const RUN_SPEED = 5.6;        // running: the stick pushed all the way, or the keys
export const GRAVITY = 21;           // how fast Minu comes back down after a jump
export const JUMP_V = 5.8;           // how fast Minu leaves the ground (about 0.8 high)
export const BOUNCE_V = 5.9;         // a bed throws Minu back up, a bit higher than a jump
// Things Minu can jump onto and bounce on, and how high their tops are.
export const BOUNCY = { 'big bed': 0.55, 'guest bed': 0.55, couch: 0.45, sofa: 0.45 };
export const REACH = 1.5;            // how close Minu must be to use something
export const BUS_TIME = 300;         // the bus clock, in seconds (5 minutes)
export const NEW_DEMAND_EVERY = 30;
export const HINT_AFTER = 20;

export const ITEMS = {
  frozen: 'Frozen waffle',
  hotwaffle: 'Hot waffle',
  milk: 'Milk',
  cup: 'Cup',
  glass: 'Glass of milk',
  shirt: 'Basketball shirt',
  socks: 'Dino socks',
  sneakers: 'Red sneakers',
  burnt: 'Melted sneakers',
  lunchbox: 'Lunchbox',
  homework: 'Homework',
  bob: 'Bob',
  yellowy: 'Yellowy',
  rhino: 'Rhino',
  // odds and ends lying around the house, just for fun
  ball: 'Bouncy ball',
  banana: 'Banana',
  duck: 'Rubber duck',
  pillow: 'Pillow',
  book: 'Picture book',
  apple: 'Apple',
  blocks: 'Toy blocks',
  plane: 'Paper plane',
  car: 'Toy car',
  toothbrush: "Appa's toothbrush",
  // what comes out of the microwave (see MICROWAVE)
  mushbanana: 'Mushy banana',
  hotapple: 'Mushy apple',
  meltduck: 'Melted duck',
  meltball: 'Melted ball',
  scorchpillow: 'Scorched pillow',
  scorchbook: 'Scorched book',
  scorchplane: 'Scorched paper plane',
  meltcar: 'Melted toy car',
  melttoothbrush: 'Melted toothbrush',
};
// The microwave, like a real one: food warms up (or goes mushy), and anything that isn't food
// comes out ruined, smoking and stinky, and stays that way. It's a bad idea, and everyone says so.
// { becomes: what it turns into, line: what Minu sees, bad: true when it should never go in }
export const MICROWAVE = {
  frozen: { becomes: 'hotwaffle', line: 'DING! A hot waffle. A little soggy, but Jinu won\'t mind.' },
  hotwaffle: { line: 'DING! An extra hot waffle. Careful, the middle is like lava!' },
  banana: { becomes: 'mushbanana', line: 'DING! The banana went brown and mushy, and the skin split open. Ew.' },
  apple: { becomes: 'hotapple', line: 'DING! A hot, wrinkly, mushy apple. It smells a bit like apple pie.' },
  milk: { line: 'DING! Warm milk. Cozy!' },
  glass: { line: 'DING! A glass of warm milk.' },
  cup: { line: 'DING! A warm, empty cup. Well, that was pointless.' },
  blocks: { line: 'DING! The blocks are just... hot now. Ow!' },
  socks: { line: 'DING! Warm socks. They smell a bit funny now.', bad: true },
  shirt: { line: 'DING! A warm, crinkly shirt. Clothes don\'t go in the microwave!', bad: true },
  sneakers: { becomes: 'burnt', line: 'DING! 💨 The sneakers melted and went black. PEE-YEW, what a smell!', bad: true },
  duck: { becomes: 'meltduck', line: 'DING! 💨 The rubber duck melted into a sad, droopy blob. Poor duck!', bad: true },
  ball: { becomes: 'meltball', line: 'DING! 💨 The ball melted flat. It will never bounce again.', bad: true },
  pillow: { becomes: 'scorchpillow', line: 'DING! 💨 The pillow has a brown scorch mark and smells like smoke.', bad: true },
  book: { becomes: 'scorchbook', line: 'DING! 💨 The pages curled up and went brown. The story is ruined!', bad: true },
  plane: { becomes: 'scorchplane', line: 'DING! 💨 The paper plane is brown and crispy now.', bad: true },
  car: { becomes: 'meltcar', line: 'DING! 💨 The toy car melted into a droopy lump.', bad: true },
  toothbrush: { becomes: 'melttoothbrush', line: "DING! 💨 Appa's toothbrush melted all bendy. Uh oh.", bad: true },
};
export const MICROWAVE_ANY = { line: 'DING! 💨 Ugh, it smells awful. That should never go in a microwave!', bad: true };
export const MICROWAVE_MOM = 'Mom: "What is that SMELL?! Minu, only food goes in the microwave. Never put anything else in there!"';
export const PACK = ['lunchbox', 'homework', 'bob', 'yellowy', 'rhino'];

// Knock too much and Jinu gets crosser and crosser; the 10th knock makes him SUPER MAD.
export const MAD_KNOCKS = 10;

// Mom stands in Mom and Appa's room in the morning. Talk to her and she tells Minu to help his
// brother, and what Jinu needs next.
export const MOM_LINES = [
  "Good morning, sweetie! Your brother's stuck in the bathroom getting ready. Please help him!",
  'Help your brother, Minu!',
  "Go on, help your brother. The bus won't wait!",
  "I'm not going anywhere, honey. Go help Jinu!",
];
export const MOM_CROSS = 'Minu! Stop teasing your brother and help him!';
// Mom's big telling-off (the same one as when Minu says no to Appa in Level 18, see momscold.js):
// she comes to Minu wherever he is, wags a finger, bonks him with a fluffy pillow and his points fly.
// What sets her off, and what she says. The third line is the pillow bonk.
export const MOM_SCOLD = {
  // Jinu gets SUPER MAD (10 knocks on the bathroom door, or the 10th of any silly thing)
  jinumad: ['Mom: MINU!! Why is your brother SCREAMING?!', 'Mom: Stop teasing Jinu! Do you hear me, young man?', 'BONK', 'Mom: Now. Be. Nice. Go help your brother!'],
  // something that isn't food in the microwave
  microwave: ['Mom: MINU!! What is that SMELL?!', 'Mom: Only FOOD goes in the microwave! Do you hear me, young man?', 'BONK', 'Mom: Never again, OK? Now go help your brother!'],
  // a rude word when talking to Mom
  rude: ['Mom: MINU!! We do NOT talk like that in this house!', 'Mom: Nice words only! Do you hear me, young man?', 'BONK', 'Mom: Now. Be. Nice. Go help your brother!'],
};
export const KNOCK_LINES = {
  3: "Yes, I'm STILL in here!",
  5: 'Stop knocking, Minu!',
  7: "MINU! I'm in the BATHROOM!",
  8: 'Knock ONE more time and see what happens...',
  9: "I'm warning you... 😠",
};
export const MAD_LINE = 'AAARGH! MINUUUU! STOP KNOCKING!!! 😡💢';

// Silly things to do around the house. Every 10th time, Jinu gets SUPER MAD about it too.
// { press: what happens to Minu, n: what Jinu yells on the nth time, mad: his SUPER MAD line }
export const MISCHIEF = {
  doorbell: { word: 'Ring doorbell', sound: 'doorbell', say: 'Ding dong!', 1: "Who's at the door?!", 3: 'Is it the pizza guy?', 5: "MINU, I know it's you!", 8: "The doorbell isn't a toy!", mad: 'MINUUU! STOP RINGING THE DOORBELL!!! 😡' },
  tv: { word: 'Flip TV', sound: 'tv', say: '📺 Click! Cartoons!', 2: 'Are you watching cartoons?! No fair!', 5: "Turn it down, I can't hear myself think!", 8: 'Mom said no TV before school!', mad: 'MINUUU! THAT TV IS SO LOUD!!! 😡' },
  fridge: { 3: 'Close the fridge, Minu!', 6: "You're letting all the cold out!", mad: 'MINUUU! STOP SLAMMING THE FRIDGE!!! 😡' },
  washer: { word: 'Start washer', sound: 'washer', say: 'Rumble rumble... the washer dances!', 1: "What's that rumbling?!", 3: 'Is the house shaking?!', 6: "Minu, there's nothing IN the washer!", mad: 'MINUUU! STOP MAKING THE HOUSE SHAKE!!! 😡' },
  freezer: { 3: 'Shut the freezer!', 6: 'Brrr! I can feel the cold from up here!', mad: 'MINUUU! THE FREEZER IS NOT A TOY!!! 😡' },
  toaster: { 2: 'Was that the microwave? Is that my waffle?', 5: 'Stop beeping the microwave, I\'m STARVING!', mad: 'MINUUU! I WANT A REAL WAFFLE!!! 😡' },
  piano: { 2: 'Is that a song or a cat?', 4: 'Play something I know!', 7: "Minu, I'm trying to brush my teeth!", mad: 'MINUUU! THAT PIANO IS SO LOUD!!! 😡' },
  lights: { 2: 'Hey! Who turned off the lights?!', 5: 'Stop flicking the lights, Minu!', 8: 'Is it a disco down there?!', mad: 'MINUUU! LEAVE THE LIGHTS ALONE!!! 😡' },
  tap: { 1: 'Is that water running?', 4: 'Turn off the tap! Mom says save water!', 7: 'Are you flooding the kitchen?!', mad: 'MINUUU! STOP PLAYING WITH THE WATER!!! 😡' },
  flush: { 1: 'AAAH! The water went COLD! Did you just FLUSH?!', 3: 'STOP FLUSHING! 🥶', 6: "I'm turning into an ice cube in here!", mad: 'MINUUU! STOP FLUSHING THE TOILET!!! 🥶😡' },
  shower: { 1: "Who's using all the hot water?!", 4: 'Is the other shower on? My water is getting cold!', mad: 'MINUUU! TURN OFF THAT SHOWER!!! 😡' },
  nap: { 2: 'Minu, are you SLEEPING?! The bus!', mad: 'MINUUU! WAKE UP AND HELP ME!!! 😡' },
  throw: { 2: 'What was that THUMP?', 4: 'Are you throwing things?!', 7: "Mom! Minu's throwing stuff!", mad: 'MINUUU! STOP THROWING THINGS!!! 😡' },
  bounce: { 3: 'Are you jumping on the bed?!', 7: "You'll break it! Then where will we sleep?", mad: 'MINUUU! NO JUMPING ON THE BEDS!!! 😡' },
};

// Odds and ends lying around the house: pick them up, throw them, put them in things.
// [id, x, y, z, floor]
export const JUNK = [
  ['ball', 2.2, 0, -1.4, 0],
  ['book', 6.0, 0, 3.6, 0],
  ['apple', 13.5, 0.95, 6.8, 0],
  ['banana', 13.9, 0.95, 1.65, 0],
  ['duck', 14.4, 0, 4.2, -1],
  ['pillow', 2.6, 0.55, -5.0, 1],
  ['plane', 10.6, 0, 0.5, 1],
  ['car', 7.2, 0, 5.8, -1],
  ['toothbrush', 0.45, 0.84, 3.2, 1],
  ['blocks', 12.6, 0, 4.4, 1],
];
// Put (almost) anything in the toaster, fridge, freezer or washer. What Minu says about it:
// a special line for a funny pair, or the general one. {n} is the thing's name.
export const PUT_IN = {
  fridge: { any: 'Brrr! You put the {n} in the fridge... and take it out again. Nice and cold!', duck: 'The duck says: QUACK! (That means "too cold!")', book: 'A cold story! Brrr.', pillow: 'A cool pillow. Ahhh, nice.' },
  freezer: { any: 'You freeze the {n}. It comes out frosty! Brrr!', banana: 'A frozen banana! Banana popsicle!', duck: 'A frozen duck! Quack-sicle!', socks: 'Frozen socks! Jinu will LOVE these. (He will not.)' },
  toilet: { any: 'SPLOOSH! The {n} goes for a swim in the toilet. You fish it out. EWWW! 🤢', duck: 'The duck LOVES it in there. Quack! (So gross.)', book: 'NOOO! A soggy toilet book! Eww eww eww!', toothbrush: "Appa's toothbrush in the toilet?! Never tell him. NEVER. 🤫", ball: 'Blub blub. A toilet ball. Nobody wants to catch that now!' },
  shower: { any: 'You give the {n} a nice shower. Squeaky clean!', duck: 'The duck sings in the shower! Quack quack quaaack! 🎶', pillow: 'A soaking wet pillow. SQUISH.', plane: 'Oh no, the paper plane is all soggy now.' },
  bigBed: { any: "You tuck the {n} into Mom and Appa's bed. Sweet dreams, {n}!" },
  couch: { any: 'You put the {n} on the couch. Comfy!' },
  sofa: { any: 'The {n} sits on the sofa and watches TV.' },
  chair: { any: 'The {n} sits at the table, waiting for breakfast.' },
  sink: { any: 'Splish splash! A wet, shiny {n}.', duck: 'The duck floats in the sink! Quack quack!', book: 'Oh no, a soggy book! Drip drip.', ball: 'The ball bobs in the water. Boing... blub.', pillow: 'A soggy pillow. SQUISH.', socks: 'Wet dino socks. Squelch!', sneakers: 'Washed sneakers! Squeaky clean... and soaking wet.' },
  cupboard: { any: 'You hide the {n} in the cupboard... then take it back out. Great hiding spot!', duck: 'The duck hides with the pots. Quack?', ball: 'The ball rolls around in the cupboard. CLANG CLANG CLANG!' },
  washer: { any: 'Rumble rumble... out comes a squeaky clean {n}!', duck: 'Rumble rumble... the duck went for a swim! Quack quack!', pillow: 'Rumble rumble... the pillow is all fluffy now!', book: 'Rumble rumble... oh no, a soggy book!', socks: 'Rumble rumble... clean dino socks! They smell like flowers.', ball: 'BOINGBOINGBOING! The ball bounces around in the washer!' },
};
const WASHER_OUT = [12.3, 0, 4.9, -1];
const THROW = { speed: 6.5, up: 3.2, g: 12 };

export const DEMANDS = [
  ['glass', 'I want milk!'],
  ['hotwaffle', 'And waffles! Hot ones!'],
  ['shirt', 'Bring me my basketball shirt from the dresser!'],
  ['socks', 'I need my dino socks!'],
  ['sneakers', 'Where are my red sneakers?'],
];
export const DEMAND_SHORT = {
  glass: 'milk', hotwaffle: 'waffles', shirt: 'shirt', socks: 'socks', sneakers: 'sneakers',
};

// Things Minu can use: where they are (x, z, floor).
export const SPOTS = {
  dresser: { x: 13.6, z: 1.3, floor: 1, label: 'Dresser' },
  laundry: { x: 13.6, z: 2.6, floor: 1, label: 'Laundry pile' },
  door: { x: 6.0, z: 3.9, floor: 1, label: 'Bathroom door' },
  freezer: { x: 20.2, z: 6.0, floor: 0, label: 'Freezer' },
  fridge: { x: 9.3, z: 3.9, floor: 0, label: 'Fridge' },
  toaster: { x: 12.8, z: 1.7, floor: 0, label: 'Microwave' },
  piano: { x: 7.65, z: 1.6, floor: 0, label: 'Piano' },
  // just for fun (and to annoy Jinu)
  doorbell: { x: 0.5, z: 2.2, floor: 0, label: 'Doorbell' },
  tv: { x: 4.2, z: 3.3, floor: -1, label: 'TV' },
  washer: { x: 12.3, z: 5.8, floor: -1, label: 'Washing machine' },
  mom: { x: 3.4, z: -2.2, floor: 1, label: 'Mom' },
  // switches, taps and cupboards
  lightLiving: { x: 8.35, z: -0.2, floor: 0, label: 'Light switch' },
  lightKitchen: { x: 8.75, z: 2.5, floor: 0, label: 'Light switch' },
  lightBasement: { x: 17.05, z: 3.0, floor: -1, label: 'Light switch' },
  sink: { x: 14.75, z: 6.45, floor: 0, label: 'Kitchen tap' },
  cupboard: { x: 16.15, z: 2.05, floor: 0, label: 'Cupboard' },
  // the big bathroom (Mom and Appa's), through their room
  toilet: { x: 0.6, z: 4.4, floor: 1, label: 'Toilet' },
  shower: { x: 1.4, z: 6.3, floor: 1, label: 'Shower' },
  // seats and beds
  couch: { x: 4.2, z: -6.35, floor: 0, label: 'Couch' },
  sofa: { x: 5.6, z: 3.3, floor: -1, label: 'Sofa' },
  chair: { x: 19.1, z: 2.6, floor: 0, label: 'Chair' },
  bigBed: { x: 4.6, z: -5.0, floor: 1, label: "Mom and Appa's bed" },
};
// Where Minu sits (or lies) on a seat: height of the seat and which way Minu faces.
export const SEATS = { couch: { y: 0.45, face: 0 }, sofa: { y: 0.45, face: -Math.PI / 2 }, chair: { y: 0.47, face: 0 }, bigBed: { y: 0.6, face: Math.PI, nap: true } };
// Jinu holds anything he didn't need for this long, then slides it back out under the door.
export const JINU_KEEP = 8;
export const JINU_PUSH_BACK = [
  "Here, take it back. I'm BUSY!",
  "I don't want this anymore. It's outside the door!",
  'Your thing is outside the door, Minu!',
  "Okay, I'm done with it. Bye-bye, thing!",
];
export const JINU_GIVE_BACK = ['Fine, take it back!', 'Here. Hmph.', "You want it BACK? Okay, okay.", 'Take it! It was boring anyway.'];
// How long something stays frosty after the freezer (seconds).
export const FROSTY_TIME = 40;
// What Jinu says when Minu hands him something silly that he knows through the door.
export const JINU_GIFTS = {
  ball: "A ball? I'm in the BATHROOM, Minu!",
  banana: 'A banana? ...Actually, thanks. I was hungry. *munch*',
  duck: "A duck! ...I'm brushing my teeth, not having a bath.",
  pillow: 'A pillow?! I just woke up!',
  book: "I'll read it on the bus. Now get my STUFF!",
  apple: 'An apple a day... keeps Minu away? Ha!',
  blocks: "I'm not five anymore!",
  car: 'Vroom vroom. Very funny.',
};
// Jinu is little, and he doesn't know what every odd thing is. For these he guesses (wrong,
// mostly), one guess each time Minu hands it over; the last line is when he finally gets it.
export const JINU_PUZZLED = {
  toothbrush: ['What IS that? A tiny broom for a mouse?', 'Is it a hairbrush for a hamster?', "A mini mop? ...Wait. That's APPA'S toothbrush! EWWW! 🤢"],
  plane: ["What's that? A pointy paper... hat?", 'Is it a paper boat? Does it float?', "Ohhh, it's a PLANE! Cool! ...Still need my stuff though."],
  meltduck: ['What IS that? A yellow pancake?', 'Is it cheese? Did the cheese get sad?', 'Wait... is that the DUCK?! Did you MICROWAVE it?!'],
  meltball: ['Is that a cookie? It smells funny.', 'A squishy flat... frisbee?', "Is that a melted BALL? That's so gross."],
  mushbanana: ["What's that brown thing? A sock?", 'Is it a slug?! EWWW, get it away!', "That's a BANANA? I'm NOT eating that mushy thing!"],
  hotapple: ['Is that a wrinkly... potato?', "A hot ball? Ow, it's warm!", "It smells like apple pie! ...Okay, that's actually good."],
  scorchbook: ["What's that? A crunchy brown pancake?", 'Is it a pirate map? It looks super old!', "That's my BOOK?! Why is it all brown and crispy?!"],
  scorchpillow: ['Is that a giant toasted marshmallow?', 'Why does that cloud smell like smoke?', "It's a PILLOW? Why does it smell like a campfire?!"],
  scorchplane: ['Is that a crispy leaf?', "A burnt cracker? I'm not eating that.", "That was a PLANE?! It's all crispy now."],
  meltcar: ["What's that? A blob of gum?", 'Is it a melted crayon? Can I draw with it?', 'That was my favourite CAR?! Nooo!'],
  melttoothbrush: ['Is it a bendy straw?', 'A noodle? A purple noodle?', "That's APPA'S toothbrush?! It's all BENT! Don't let him see!"],
};
// Anything straight out of the freezer: Jinu has no idea what it is.
export const JINU_FROSTY = [
  "What's that? An ice cube with stuff in it?",
  'Is it a snowball? Is it SNOWING in the kitchen?',
  'Why is it so COLD?! Is it a popsicle? Can I lick it?',
  'Brrr! Did that come from the North Pole?',
  'Is it a frozen... dinosaur egg?',
];
export const JINU_FROSTY_THANKS = 'Why is it so COLD?! Is it from the North Pole? ...Thanks, I guess. Brrr! 🥶';
// Which lamps each light switch works: 'living' (living and dining room), 'kitchen', 'basement'.
export const SWITCHES = { lightLiving: 'living', lightKitchen: 'kitchen', lightBasement: 'basement' };
export const CUPBOARD_FINDS = [
  'CLANG! Pots and pans fall out! (You put them back.)',
  'Cereal boxes. So many cereal boxes.',
  'A secret stash of cookies! Better not... the bus is coming.',
  'Plastic boxes with no lids. Every single time.',
  'A toy spider says hi! 🕷️',
  'Just plates. Very boring plates.',
];

// Where things start: [id, x, y, z, floor, where]. y is the height of what they sit on, and
// `where` is how Bob describes the place in a hint. On a "shuffled" morning the things swap places.
export const START_ITEMS = [
  ['bob', 16.4, 0.62, 2.6, 1, 'on the bunk bed in our bedroom'],
  ['socks', 14.6, 0, 5.4, 1, 'on our bedroom floor'],
  ['cup', 19.1, 0.82, 3.6, 0, 'on the kitchen table'],
  ['lunchbox', 15.4, 0, 5.6, 0, 'on the kitchen floor'],
  ['yellowy', 16.35, 1.86, 3.1, 1, "up on Jinu's bed, the top bunk in our bedroom"],
  ['homework', 4.2, 0.5, -4.2, 0, 'on the living room table'],
  ['sneakers', 0.8, 0, 3.1, 0, 'by the front door, downstairs in the living room'],
];

// A small random number maker that gives the same numbers for the same seed.
function seeded(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
// Which start place each thing gets: in order, or shuffled by `seed` (always a real change).
export function itemPlaces(seed = 0) {
  const order = START_ITEMS.map((_, i) => i);
  if (!seed) return order;
  const r = seeded(seed);
  do {
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  } while (order.every((v, i) => v === i));
  return order;
}
const HOT_WAFFLE_AT = [12.2, 0.95, 1.65, 0];
// Rhino charges from the far wall of the bedroom, through the laundry, and stops past it.
export const RHINO = { from: 16.6, hit: 14.0, rest: 12.4, z: 2.6 };
export const START = { x: 8.8, z: 3.2, floor: 1 };

// Minu's lost marbles, hidden all over the house: run through one to pick it up. Some float
// over the beds and the sofas, and only a big bounce reaches them. [x, z, floor] or { on: furniture }.
export const MARBLES = [
  [7, 0.5, 1], [14.5, 4.8, 1], [11, -3.5, 1], [3, -1.5, 1],
  [2, -3, 0], [6.6, -1, 0], [16, -5.5, 0], [17.3, 3.6, 0], [4.5, 6.4, 0],
  [5, 5.6, -1], [12, 2, -1], [15, -5, -1], [10.5, -4.5, -1], [2, -2, -1],
  { on: 'big bed' }, { on: 'guest bed' }, { on: 'couch' }, { on: 'sofa' },
];
const MARBLE_REACH = 0.6;

// Hints for things that can move: `w` says where the thing is this morning.
const PLACE_HINTS = {
  socks: (w) => `The dino socks are ${w}.`,
  sneakers: (w) => `The red sneakers are ${w}.`,
  lunchbox: (w) => `Jinu's lunchbox is ${w}. Pick it up and put it in the bag.`,
  homework: (w) => `The homework is ${w}. Put it in the bag.`,
  bob: (w) => `Don't forget me! I'm ${w}. Put me in the bag.`,
  yellowy: (w) => `Yellowy is ${w}. Put her in the bag.`,
  glass: (w) => `Milk is in the fridge in the kitchen. Pour it into the cup ${w}!`,
};
const HINTS = {
  glass: 'Milk is in the fridge in the kitchen. Pour it into the cup on the kitchen table!',
  hotwaffle: 'Waffles are in the freezer in the kitchen. Warm one up in the microwave!',
  shirt: 'The shirt is in the dresser in our bedroom.',
  socks: 'The dino socks are on our bedroom floor.',
  sneakers: 'The red sneakers are by the front door, downstairs in the living room.',
  lunchbox: "Jinu's lunchbox is on the kitchen floor. Pick it up and put it in the bag.",
  homework: 'The homework is on the living room table. Put it in the bag.',
  bob: "Don't forget me! I'm on the bunk bed. Put me in the bag.",
  yellowy: "Yellowy is up on Jinu's bed, the top bunk. Put her in the bag.",
  rhino: 'Rhino is under the laundry pile in our bedroom. Press A by the pile!',
};

const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const inBox = (x, z, b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
const inRect = (x, z, r) => x >= r[0] && x < r[1] && z >= r[2] && z < r[3];

// Which room a point is in, as an index into ROOMS (the nearest room if between rooms).
export function roomAt(x, z, floor) {
  let best = -1, bd = Infinity;
  ROOMS.forEach((room, i) => {
    if (room.floor !== floor) return;
    for (const r of room.rects) {
      if (inRect(x, z, r)) { bd = -1; best = i; return; }
      const dx = Math.max(r[0] - x, 0, x - r[1]), dz = Math.max(r[2] - z, 0, z - r[3]);
      if (Math.hypot(dx, dz) < bd) { bd = Math.hypot(dx, dz); best = i; }
    }
  });
  return best;
}

// -- where Minu can stand: a fine grid for each floor -------------------------------
const GRID = { res: 0.05, x0: -1, z0: -8, nx: 460, nz: 320 };
const cell = (v, o) => Math.floor((v - o) / GRID.res);
function makeWalk(floor, air = false) {
  const { res, x0, z0, nx, nz } = GRID;
  const free = new Uint8Array(nx * nz);
  const paint = (r, val) => {
    for (let i = Math.max(0, cell(r[0], x0)); i < Math.min(nx, cell(r[1], x0)); i++) {
      for (let j = Math.max(0, cell(r[2], z0)); j < Math.min(nz, cell(r[3], z0)); j++) free[j * nx + i] = val;
    }
  };
  for (const room of ROOMS) if (room.floor === floor && room.open) room.rects.forEach((r) => paint(r, 1));
  for (const c of CLOSETS) if (c.floor === floor) paint(c.r, 0);
  for (const f of FURNITURE) if (f.floor === floor && !(air && f.name in BOUNCY)) paint(f.r, 0);
  if (floor === 0) { paint(STAIRS.base, 0); paint(CELLAR_STAIRS.landing, 1); }
  if (floor === 1) paint(STAIRS.hole, 0);
  if (floor === -1) paint(CELLAR_STAIRS.base, 0);
  const h = WALL_T / 2;
  for (const w of WALLS) {
    if (w.floor !== floor) continue;
    const alongX = w.a[1] === w.b[1];
    const [p0, p1] = alongX ? [w.a[0], w.b[0]] : [w.a[1], w.b[1]];
    const gaps = [...(w.open || [])];
    let s = p0;
    for (const [g0, g1] of [...gaps.sort((a, b) => a[0] - b[0]), [p1, p1]]) {
      if (g0 > s) paint(alongX ? [s, g0, w.a[1] - h, w.a[1] + h] : [w.a[0] - h, w.a[0] + h, s, g0], 0);
      s = Math.max(s, g1);
    }
  }
  // Keep a little space from every wall and edge.
  const k = Math.round(PAD / res);
  const tmp = new Uint16Array(nx * nz), out = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    let run = 0;
    for (let i = 0; i < nx; i++) { run = free[j * nx + i] ? run + 1 : 0; tmp[j * nx + i] = run; }
  }
  // tmp holds runs to the left; check runs to the right too, then the same down the columns.
  const ok = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    let run = 0;
    for (let i = nx - 1; i >= 0; i--) {
      run = free[j * nx + i] ? run + 1 : 0;
      ok[j * nx + i] = tmp[j * nx + i] > k && run > k ? 1 : 0;
    }
  }
  for (let i = 0; i < nx; i++) {
    let run = 0;
    for (let j = 0; j < nz; j++) { run = ok[j * nx + i] ? run + 1 : 0; tmp[j * nx + i] = run; }
    run = 0;
    for (let j = nz - 1; j >= 0; j--) {
      run = ok[j * nx + i] ? run + 1 : 0;
      out[j * nx + i] = tmp[j * nx + i] > k && run > k ? 1 : 0;
    }
  }
  return out;
}
const makeGrids = (air = false) => Object.fromEntries(FLOORS.map((f) => [f, makeWalk(f, air)]));
let WALK_GRID = makeGrids();
let AIR_GRID = makeGrids(true);      // high in the air, beds and sofas don't block the way

// -- swapping rooms ------------------------------------------------------------------
// A shuffled morning can also swap what two rooms are used for. Downstairs the living room
// things (couch, coffee table, armchair, lamp, plant) trade places with the dining room ones,
// and upstairs our bedroom (bunk bed, dresser, laundry, desk) trades with the guest room.
// The room names go with the things, so "the living room" is wherever the couch is.
// The piano stays put. Each set moves by a fixed offset [dx, dz].
export const ROOM_SWAPS = {
  down: { names: ['Living room', 'Dining room'], moves: { living: [8.6, 0], dining: [-8.6, 0] } },
  up: { names: ['Our bedroom', 'Guest room'], moves: { bedroom: [0, -8], guest: [0, 8] } },
};
// Things that get their own place instead of shifting with the rest (they'd block a doorway
// or end up outside the room): where their middle goes.
export const SWAP_SPOTS = { armchair: [16.5, -0.6], 'guest dresser': [15.6, 6.85] };
const ITEM_MOD = { bob: 'bedroom', socks: 'bedroom', yellowy: 'bedroom', homework: 'living' };
const SPOT_MOD = { dresser: 'bedroom', laundry: 'bedroom', couch: 'living' };
const BASE = {
  furn: FURNITURE.map((f) => [...f.r]),
  items: START_ITEMS.map((it) => [...it]),
  spots: Object.fromEntries(Object.keys(SPOT_MOD).map((k) => [k, { ...SPOTS[k] }])),
  rhino: { ...RHINO },
  names: ROOMS.map((r) => r.name),
};
let arranged = { down: false, up: false };
export const arrangement = () => ({ ...arranged });

// Lay out the rooms: `rooms` is { down, up }, true where that floor's two rooms swap.
export function arrange(rooms = {}) {
  const want = { down: !!rooms.down, up: !!rooms.up };
  if (want.down === arranged.down && want.up === arranged.up) return;
  arranged = want;
  const shift = {};
  for (const [k, sw] of Object.entries(ROOM_SWAPS)) if (want[k]) Object.assign(shift, sw.moves);
  const by = (mod) => shift[mod] || [0, 0];
  FURNITURE.forEach((f, i) => {
    const b = BASE.furn[i];
    const [dx, dz] = by(f.mod);
    if ((dx || dz) && SWAP_SPOTS[f.name]) {
      const [cx, cz] = SWAP_SPOTS[f.name], hw = (b[1] - b[0]) / 2, hd = (b[3] - b[2]) / 2;
      f.r = [cx - hw, cx + hw, cz - hd, cz + hd];
    } else f.r = [b[0] + dx, b[1] + dx, b[2] + dz, b[3] + dz];
  });
  START_ITEMS.forEach((it, i) => {
    const b = BASE.items[i];
    const [dx, dz] = by(ITEM_MOD[it[0]]);
    it[1] = b[1] + dx; it[3] = b[3] + dz;
  });
  for (const [k, mod] of Object.entries(SPOT_MOD)) {
    const [dx, dz] = by(mod);
    SPOTS[k].x = BASE.spots[k].x + dx; SPOTS[k].z = BASE.spots[k].z + dz;
  }
  const [rx, rz] = by('bedroom');
  Object.assign(RHINO, { from: BASE.rhino.from + rx, hit: BASE.rhino.hit + rx, rest: BASE.rhino.rest + rx, z: BASE.rhino.z + rz });
  ROOMS.forEach((r, i) => { r.name = BASE.names[i]; });
  for (const [k, sw] of Object.entries(ROOM_SWAPS)) {
    if (!want[k]) continue;
    const [a, b] = sw.names.map((n) => BASE.names.indexOf(n));
    [ROOMS[a].name, ROOMS[b].name] = [BASE.names[b], BASE.names[a]];
  }
  WALK_GRID = makeGrids();
  AIR_GRID = makeGrids(true);
}

// Can Minu stand here?
export function walkable(x, z, floor) {
  const i = cell(x, GRID.x0), j = cell(z, GRID.z0);
  if (i < 0 || j < 0 || i >= GRID.nx || j >= GRID.nz) return false;
  return WALK_GRID[floor]?.[j * GRID.nx + i] === 1;
}

// Can Minu be here while up in the air (over a bed or a sofa)?
export function walkableAir(x, z, floor) {
  const i = cell(x, GRID.x0), j = cell(z, GRID.z0);
  if (i < 0 || j < 0 || i >= GRID.nx || j >= GRID.nz) return false;
  return AIR_GRID[floor]?.[j * GRID.nx + i] === 1;
}
// The top of the bed or sofa under a point, or 0 for the floor.
export function bouncyAt(x, z, floor) {
  for (const f of FURNITURE) {
    if (f.floor !== floor || !(f.name in BOUNCY)) continue;
    const [x0, x1, z0, z1] = f.r;
    if (x > x0 + 0.05 && x < x1 - 0.05 && z > z0 + 0.05 && z < z1 - 0.05) return BOUNCY[f.name];
  }
  return 0;
}

// -- finding the way: A* over the walking grid, two cells (0.1) at a time ---------------------
const STRIDE = 2;
const PNX = Math.floor(GRID.nx / STRIDE), PNZ = Math.floor(GRID.nz / STRIDE);
const PRES = GRID.res * STRIDE;
const pcx = (i) => GRID.x0 + (i + 0.5) * PRES, pcz = (j) => GRID.z0 + (j + 0.5) * PRES;
const pcell = (v, o) => Math.floor((v - o) / PRES);
// Can Minu walk in a straight line from a to b?
export function clearLine(ax, az, bx, bz, floor) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.04);
  for (let k = 1; k <= n; k++) if (!walkable(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, floor)) return false;
  return true;
}
// The nearest place Minu can stand to (x, z), within `reach`.
export function nearestWalkable(x, z, floor, reach = 2) {
  if (walkable(x, z, floor)) return { x, z };
  for (let r = 0.05; r <= reach; r += 0.05) {
    for (let a = 0; a < 6.283; a += 0.2 / Math.max(1, r * 4)) {
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (walkable(px, pz, floor)) return { x: px, z: pz };
    }
  }
  return null;
}
// A list of points from (fx, fz) to (tx, tz) on one floor, or null if there's no way.
export function findPath(fx, fz, tx, tz, floor) {
  const end = nearestWalkable(tx, tz, floor);
  if (!end) return null;
  if (clearLine(fx, fz, end.x, end.z, floor)) return [end];
  const ok = (i, j) => i >= 0 && j >= 0 && i < PNX && j < PNZ && walkable(pcx(i), pcz(j), floor);
  const si = pcell(fx, GRID.x0), sj = pcell(fz, GRID.z0), ei = pcell(end.x, GRID.x0), ej = pcell(end.z, GRID.z0);
  const N = PNX * PNZ, g = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  const open = [];                  // a small binary heap of [f, index]
  const push = (f, k) => { open.push([f, k]); let c = open.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (open[p][0] <= open[c][0]) break; [open[p], open[c]] = [open[c], open[p]]; c = p; } };
  const pop = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < open.length && open[l][0] < open[m][0]) m = l; if (r < open.length && open[r][0] < open[m][0]) m = r; if (m === c) break; [open[m], open[c]] = [open[c], open[m]]; c = m; } } return top; };
  const h = (i, j) => Math.hypot(i - ei, j - ej);
  const start = sj * PNX + si, goal = ej * PNX + ei;
  g[start] = 0; push(h(si, sj), start);
  const steps = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  let found = false;
  while (open.length) {
    const [, k] = pop();
    if (done[k]) continue;
    done[k] = 1;
    if (k === goal) { found = true; break; }
    const i = k % PNX, j = (k - i) / PNX;
    for (const [di, dj, c] of steps) {
      const ni = i + di, nj = j + dj;
      if (!ok(ni, nj) || (di && dj && (!ok(i + di, j) || !ok(i, j + dj)))) continue;
      const nk = nj * PNX + ni, ng = g[k] + c;
      if (ng < g[nk]) { g[nk] = ng; from[nk] = k; push(ng + h(ni, nj), nk); }
    }
  }
  if (!found) return null;
  const cells = [];
  for (let k = goal; k !== -1 && k !== start; k = from[k]) cells.push(k);
  cells.reverse();
  const pts = cells.map((k) => { const i = k % PNX; return { x: pcx(i), z: pcz((k - i) / PNX) }; });
  pts[pts.length - 1] = end;
  // Cut corners: keep only the points Minu can't see past.
  const out = [];
  let ax = fx, az = fz;
  for (let n = 0; n < pts.length; n++) {
    const nxt = pts[n + 1];
    if (nxt && clearLine(ax, az, nxt.x, nxt.z, floor)) continue;
    out.push(pts[n]); ax = pts[n].x; az = pts[n].z;
  }
  return out;
}

export class Level1 {
  // `shuffle`: a seed that moves the loose things to each other's places (0 keeps them put).
  // `rooms`: which floors swap their rooms, { down, up } (see arrange).
  constructor({ shuffle = 0, rooms = null } = {}) {
    arrange(rooms || {});
    this.minu = {
      x: START.x, z: START.z, floor: START.floor, face: 0, holding: null, moving: false,
      y: 0, vy: 0, air: false, speed: 0, bounces: 0,   // jumping, and how fast Minu is going
    };
    this.running = true;             // keys and a full push on the stick run
    const places = itemPlaces(shuffle);
    this.where = {};
    this.floor = START_ITEMS.map(([id], i) => {
      const [, x, y, z, floor, where] = START_ITEMS[places[i]];
      this.where[id] = where;
      return { uid: i + 1, id, x, y, z, floor };
    });
    for (const [id, x, y, z, floor] of JUNK) this.floor.push({ uid: this.floor.length + 1, id, x, y, z, floor });
    this.nextUid = this.floor.length + 1;
    this.cooking = null;             // something (not a waffle) in the toaster or washer
    this.lights = { living: true, kitchen: true, basement: true };
    this.tapOn = false;
    this.cupboardT = 0;              // the cupboard door stays open while this runs down
    this.finds = 0;
    this.showerOn = false;
    this.napT = 0;                   // dozing on the big bed: the bus clock keeps going!
    this.thrown = 0;
    this.packed = [];
    this.delivered = [];
    this.active = [0, 1];            // indexes into DEMANDS
    this.nextDemand = 2;
    this.demandTimer = NEW_DEMAND_EVERY;
    this.laundry = true;
    this.toaster = 0;                // seconds left toasting
    this.clock = BUS_TIME;
    this.idle = 0;
    this.msg = null; this.msgT = 0;
    this.jinuSay = DEMANDS[0][1] + ' ' + DEMANDS[1][1];
    this.jinuT = 5;
    this.knocks = 0;                 // knocks in a row on the bathroom door
    this.madT = 0;                   // Jinu is SUPER MAD while this runs down
    this.guesses = {};               // how many times Jinu has guessed at each odd thing
    this.jinuHas = null;             // { id, used, t } what Jinu is holding in the bathroom
    this.frosty = null;              // { id, t } the thing Minu just took out of the freezer
    this.pranks = {};                // how many times Minu has done each silly thing
    this.tvOn = false;
    this.washerT = 0;                // the washer rumbles while this runs down
    this.momTalks = 0;
    this.shoeToast = 0;              // sneakers in the toaster (uh oh) while this runs down
    this.momT = 0;                   // Mom turns to Minu and talks while this runs down
    this.chatting = false;           // true while the box to talk with Mom is open
    this.scolding = null;            // what Mom is telling Minu off about (see MOM_SCOLD), while she does
    this.scolds = 0;
    this.hint = null; this.hintT = 0;
    this.rhinoRun = null;            // x while Rhino charges
    this.stairs = null;              // { t, up } while Minu takes the stairs
    this.stairsArmed = true;         // step off the stairs before taking them again
    this.state = 'play';             // play, honk, win
    this.stateT = 0;
    this.t = 0;
    this.attempts = 1;
    this.firstItem = null;
    this.steer = { x: 0, z: 0 };     // stick or keys: which way, and how hard
    this.vel = { x: 0, z: 0 };       // how Minu is actually moving (eases toward steer)
    this.route = null;               // where Minu is walking by itself (see goTo)
    this.events = [];                // sounds and moments for the scene
    // The marbles: where each one is this morning, and which are found.
    this.marbles = MARBLES.map((m, i) => {
      if (Array.isArray(m)) {
        const p = nearestWalkable(m[0], m[1], m[2], 2) || { x: m[0], z: m[1] };
        return { i, x: p.x, z: p.z, floor: m[2], y: 0.35, got: false };
      }
      const f = FURNITURE.find((q) => q.name === m.on);
      return { i, x: (f.r[0] + f.r[1]) / 2, z: (f.r[2] + f.r[3]) / 2, floor: f.floor, y: BOUNCY[m.on] + 1.1, got: false };
    });
    this.found = 0;
  }

  // Run (or bounce) through a marble to pick it up.
  collect() {
    const m = this.minu;
    for (const b of this.marbles) {
      if (b.got || b.floor !== m.floor) continue;
      if (Math.hypot(b.x - m.x, b.z - m.z) > MARBLE_REACH) continue;
      if (b.y < m.y - 0.2 || b.y > m.y + 0.9) continue;   // too high: jump (or bounce) for it
      b.got = true;
      this.found += 1;
      this.emit('marble', { i: b.i, n: this.found });
      this.sound('marble');
      if (this.found === MARBLES.length) { this.say(`🏆 All ${MARBLES.length} marbles! You unlocked the Golden Marble Kart for the race to school!`, 4); this.sound('win'); this.emit('allmarbles', {}); }
      else if (this.found === 1) this.say('A marble! Find them all!', 2);
    }
  }

  // -- small helpers -------------------------------------------------------
  emit(type, data) { this.events.push({ type, ...data }); }
  sound(name) { this.emit('sound', { name }); }
  say(text, t = 2.5) { this.msg = text; this.msgT = t; }
  talk(text, t = 2.5) { this.jinuSay = text; this.jinuT = t; }
  // Jinu takes something through the door. Things he needed he uses up (used: true, gone after a
  // moment); anything else he holds for a while, then pushes back out the door so nothing gets stuck.
  jinuTake(id, used) {
    if (this.jinuHas && !this.jinuHas.used) this.jinuReturn();
    this.jinuHas = { id, used, t: used ? 2.5 : JINU_KEEP };
  }
  jinuReturn(line) {
    const d = SPOTS.door, j = this.jinuHas;
    this.jinuHas = null;
    this.addItem(j.id, d.x + 0.7, 0, d.z, d.floor);
    this.sound('drop');
    if (line) this.yell(line, 3);
  }
  // Jinu shouts from the bathroom: heard anywhere in the house.
  yell(text, t = 3.5) {
    this.talk(text, t + 0.5);
    if (this.roomName !== 'Upstairs hall') this.say(`Jinu yells: "${text}"`, t);
  }
  superMad(line) {
    this.madT = 3.5;
    this.sound('mad');
    this.yell(line, 4);
    if (this.roomName === 'Upstairs hall') this.say('Jinu is SUPER MAD! 💢', 3);
    this.emit('jinumad');
    this.scold('jinumad');
  }
  // Mom heard (or smelled) that: she comes to Minu for a big telling-off, and the morning holds
  // still until she's done (the page calls scoldDone). Only one at a time.
  scold(reason) {
    if (this.scolding || this.state !== 'play' || !MOM_SCOLD[reason]) return false;
    this.scolding = reason;
    this.scolds += 1;
    this.route = null;
    this.minu.moving = false;
    this.emit('momscold', { reason, lines: MOM_SCOLD[reason] });
    return true;
  }
  scoldDone() { this.scolding = null; }
  // One more silly thing: Jinu notices, and every 10th time he's SUPER MAD.
  mischief(kind) {
    const lines = MISCHIEF[kind];
    const n = (this.pranks[kind] = (this.pranks[kind] || 0) + 1);
    if (n % MAD_KNOCKS === 0) { this.superMad(lines.mad); return n; }
    if (lines[n]) this.yell(lines[n]);
    return n;
  }
  progress() { this.idle = 0; this.hintT = 0; }
  get room() { return roomAt(this.minu.x, this.minu.z, this.minu.floor); }
  get roomName() { return ROOMS[this.room].name; }
  exists(id) { return this.minu.holding === id || this.floor.some((f) => f.id === id) || (this.jinuHas?.id === id && !this.jinuHas.used); }
  activeIds() { return this.active.map((i) => DEMANDS[i][0]); }
  item(uid) { return this.floor.find((f) => f.uid === uid); }
  busy() { return this.state !== 'play' || this.rhinoRun !== null || this.stairs !== null || !!this.scolding; }

  // -- walking -----------------------------------------------------------------
  setSteer(x, z) {
    if (x || z) this.route = null;   // walking by hand stops a "go there"
    this.steer.x = x; this.steer.z = z;
  }

  // -- going somewhere by itself (tap a place, or follow the star) -----------------------
  // `use`: a thing ({kind, name|uid}) to use on arrival. Goes up or down the stairs if needed.
  goTo(x, z, floor, use = null) {
    if (this.state !== 'play') return false;
    this.route = { x, z, floor, use, path: null, leg: null, stuck: 0, best: Infinity };
    return true;
  }
  // Follow the star: to the next thing to do (and use it), or pack what's in hand.
  goToGuide() {
    const t = this.target();
    if (!t) return false;
    if (t.pack) { this.pack(); return true; }
    const near = this.thingAt(t.x, t.z, t.floor);
    return this.goTo(t.x, t.z, t.floor, near);
  }
  // The thing (spot or item) right at a point, if any.
  thingAt(x, z, floor) {
    for (const [name, s] of Object.entries(SPOTS)) if (s.floor === floor && dist(x, z, s.x, s.z) < 0.05) return { kind: 'spot', name };
    for (const f of this.floor) if (f.floor === floor && dist(x, z, f.x, f.z) < 0.05) return { kind: 'item', uid: f.uid };
    return null;
  }
  followRoute(dt) {
    const r = this.route, m = this.minu;
    if (!r || this.busy()) return;
    // A thing to use: stop as soon as it's the one A would pick.
    const here = () => r.use && JSON.stringify(this.nearest()) === JSON.stringify(r.use) && dist(m.x, m.z, r.x, r.z) < REACH - 0.3;
    if (r.floor === m.floor && here()) { this.stopRoute(); this.use(r.use); return; }
    // This leg: to the goal, or to the stairs that lead toward it.
    let leg;
    if (r.floor === m.floor) leg = { x: r.x, z: r.z, final: true };
    else {
      const up = r.floor > m.floor;
      const f = FLIGHTS.find((q) => (up ? q.lower : q.upper) === m.floor);
      const zone = up ? f.bottom : f.top;
      leg = { x: (zone.x0 + zone.x1) / 2, z: (zone.z0 + zone.z1) / 2, final: false };
    }
    const key = `${m.floor}:${leg.x.toFixed(2)},${leg.z.toFixed(2)}`;
    if (!r.path || r.leg !== key) {
      r.path = findPath(m.x, m.z, leg.x, leg.z, m.floor);
      r.leg = key; r.best = Infinity; r.stuck = 0;
      if (!r.path) { this.stopRoute(); return; }
    }
    while (r.path.length && dist(m.x, m.z, r.path[0].x, r.path[0].z) < 0.12) { r.path.shift(); r.best = Infinity; }
    if (!r.path.length) {
      if (leg.final) { const use = r.use; this.stopRoute(); if (use && JSON.stringify(this.nearest()) === JSON.stringify(use)) this.use(use); }
      else r.path = [{ x: leg.x + (Math.random() - 0.5) * 0.1, z: leg.z }];   // nudge onto the stairs
      return;
    }
    const p = r.path[0];
    const d = dist(m.x, m.z, p.x, p.z);
    // Give up if Minu stops getting closer for a while.
    if (d < r.best - 0.05) { r.best = d; r.stuck = 0; } else if ((r.stuck += dt) > 1.5) { this.stopRoute(); return; }
    const k = Math.min(1, d / 0.3 + 0.35);         // slow a little for the last step
    this.steer.x = ((p.x - m.x) / d) * k;
    this.steer.z = ((p.z - m.z) / d) * k;
  }
  stopRoute() {
    this.route = null;
    this.steer.x = this.steer.z = 0;
  }

  // Put Minu somewhere (used when arriving and by the tests).
  place(x, z, floor) {
    Object.assign(this.minu, { x, z, floor, y: 0, vy: 0, air: false, speed: 0 });
    this.vel.x = this.vel.z = 0;
  }

  // -- jumping ------------------------------------------------------------------
  // Jump straight up from wherever Minu stands. Beds and sofas can be jumped onto, and they
  // bounce Minu back up, a little higher each time.
  jump() {
    const m = this.minu;
    if (m.sit) { this.standUp(); return true; }
    if (this.busy() || m.air) return false;
    m.vy = JUMP_V;
    m.air = true;
    this.emit('jump');
    this.sound('jump');
    return true;
  }

  // Falling, landing, and bouncing on beds.
  fall(dt) {
    const m = this.minu;
    const top = bouncyAt(m.x, m.z, m.floor);
    if (!m.air) {
      if (m.y > top + 0.01) { m.air = true; m.vy = 0; }   // walked off the edge of a bed
      else {
        m.y = top;
        if (top) { this.bounce(); return; }
        // Came down right beside a bed: ease out of the gap round it rather than jump.
        if (!walkable(m.x, m.z, m.floor)) {
          const p = nearestWalkable(m.x, m.z, m.floor, 1);
          if (p) {
            const d = Math.hypot(p.x - m.x, p.z - m.z), st = Math.min(d, 2.5 * dt);
            if (d > 1e-6) { m.x += ((p.x - m.x) / d) * st; m.z += ((p.z - m.z) / d) * st; }
            if (d < 2.5 * dt) { m.x = p.x; m.z = p.z; }
          }
        }
        return;
      }
    }
    m.vy -= GRAVITY * dt;
    m.y += m.vy * dt;
    if (m.y <= top && m.vy <= 0) {
      const hit = -m.vy;
      m.y = top;
      if (top) { this.bounce(); return; }
      m.vy = 0;
      m.air = false;
      m.bounces = 0;
      this.emit('land', { hit });
      if (hit > 4) this.sound('land');
    }
  }
  bounce() {
    const m = this.minu;
    m.bounces += 1;
    m.vy = Math.min(BOUNCE_V + m.bounces * 0.2, BOUNCE_V + 0.9);   // never up through the ceiling
    m.air = true;
    this.emit('bounce', { n: m.bounces });
    this.sound('boing');
    if (m.bounces === 5) this.say('Boing boing! 5 bounces!', 1.6);
    if (m.bounces === 10) this.say('10 bounces! Jinu can hear you!', 1.8);
    if (m.bounces >= 10) this.mischief('bounce');
  }

  moveMinu(dt) {
    const m = this.minu;
    // Minu speeds up and slows down over a fraction of a second, like a real walk, instead of
    // starting and stopping dead. Turning is quick but smooth too.
    const v = this.vel;
    const k = 1 - Math.exp(-14 * dt);
    v.x += (this.steer.x - v.x) * k;
    v.z += (this.steer.z - v.z) * k;
    const len = Math.hypot(v.x, v.z);
    const want = Math.hypot(this.steer.x, this.steer.z);
    // How fast: a light push walks, a full push (or the keys) runs. Speed eases up and down,
    // quicker to stop than to start, so Minu has a little weight but never feels floaty.
    const push = Math.min(1, len);
    const top = this.running && want > 0.9 && !this.route ? RUN_SPEED : SPEED;
    const goal = want < 0.01 ? 0 : push * top;
    m.speed += (goal - m.speed) * (1 - Math.exp(-(goal > m.speed ? 7 : 12) * dt));
    if (len < 0.06 && want < 0.01) { v.x = v.z = 0; m.speed = 0; m.moving = false; return; }
    if (len < 0.01) { m.moving = false; return; }
    const dx = v.x / len, dz = v.z / len;
    const step = m.speed * dt;
    // High in the air (or up on a bed), beds and sofas don't get in the way.
    const high = m.y > 0.4;
    const ok = (x, z) => (high ? walkableAir(x, z, m.floor) : walkable(x, z, m.floor)) && (high || !bouncyAt(x, z, m.floor) || m.y >= bouncyAt(x, z, m.floor) - 0.05);
    let nx = m.x + dx * step, nz = m.z + dz * step;
    // Blocked straight ahead: try veering a little to either side first, so Minu glides around
    // corners and into doorways instead of stopping dead.
    if (!ok(nx, nz)) {
      for (const a of [0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
        const c = Math.cos(a), sn = Math.sin(a);
        const vx = dx * c - dz * sn, vz = dx * sn + dz * c;
        const s2 = step * Math.cos(a);
        if (ok(m.x + vx * s2, m.z + vz * s2)) { nx = m.x + vx * s2; nz = m.z + vz * s2; break; }
      }
    }
    if (!ok(nx, nz)) {
      if (ok(nx, m.z) && Math.abs(dx) > 0.2) nz = m.z;
      else if (ok(m.x, nz) && Math.abs(dz) > 0.2) nx = m.x;
      else {
        // Walking into a wall near a doorway slides Minu along the wall to it.
        const along = Math.abs(dx) >= Math.abs(dz);
        const tx = m.x + (along ? Math.sign(dx) * step : 0), tz = m.z + (along ? 0 : Math.sign(dz) * step);
        let slide = null;
        for (let s = 0.1; s <= 1.21 && !slide; s += 0.1) {
          for (const sg of [-1, 1]) {
            if (along ? ok(tx, tz + sg * s) : ok(tx + sg * s, tz)) { slide = sg; break; }
          }
        }
        nx = m.x; nz = m.z;
        if (slide) {
          if (along) nz = m.z + slide * step; else nx = m.x + slide * step;
          if (!ok(nx, nz)) { nx = m.x; nz = m.z; }
        }
      }
    }
    // Pushing against a wall: Minu's legs slow down too, instead of running on the spot.
    const moved = Math.hypot(nx - m.x, nz - m.z);
    if (moved < step * 0.5) m.speed = Math.min(m.speed, moved / Math.max(dt, 1e-4) + 0.6);
    m.x = nx; m.z = nz;
    m.moving = moved > 1e-4;
    let turn = Math.atan2(dx, dz) - m.face;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    m.face += turn * (1 - Math.exp(-18 * dt));
    if (!m.air && m.y < 0.01) this.checkStairs();
  }

  checkStairs() {
    const m = this.minu;
    let hit = null;
    for (const f of FLIGHTS) {
      if (m.floor === f.lower && inBox(m.x, m.z, f.bottom)) hit = { flight: f, up: true };
      else if (m.floor === f.upper && inBox(m.x, m.z, f.top)) hit = { flight: f, up: false };
    }
    if (!hit) { this.stairsArmed = true; return; }
    if (!this.stairsArmed) return;
    this.stairs = { t: 0, ...hit };
    this.stairsArmed = false;
    m.moving = true;
    this.sound('stairs');
    this.progress();
  }

  // Where Minu is while on the stairs: { x, y, z, face }.
  stairsPos() {
    const s = this.stairs, f = s.flight;
    const k = Math.min(1, s.t / f.time);
    const u = s.up ? k : 1 - k;
    return {
      x: f.x0 + (f.x1 - f.x0) * u,
      y: FLOOR_H * (f.lower + u),
      z: (f.z0 + f.z1) / 2,
      face: s.up ? Math.PI / 2 : -Math.PI / 2,
    };
  }

  updateStairs(dt) {
    const s = this.stairs;
    s.t += dt;
    const p = this.stairsPos();
    this.minu.x = p.x; this.minu.z = p.z; this.minu.face = p.face;
    if (s.t >= s.flight.time) {
      const [x, z] = s.up ? s.flight.arriveUp : s.flight.arriveDown;
      this.place(x, z, s.up ? s.flight.upper : s.flight.lower);
      this.minu.face = 0;
      this.stairs = null;
      this.stairsArmed = false;
      this.emit('floor', { floor: this.minu.floor });
    }
  }

  // -- update ---------------------------------------------------------------
  update(dt) {
    this.t += dt;
    if (this.msgT > 0) this.msgT -= dt;
    if (this.jinuT > 0) this.jinuT -= dt;
    if (this.madT > 0) this.madT -= dt;
    if (this.washerT > 0) this.washerT -= dt;
    if (this.momT > 0) this.momT -= dt;
    if (this.cupboardT > 0) this.cupboardT -= dt;
    if (this.jinuHas && (this.jinuHas.t -= dt) <= 0) {
      if (this.jinuHas.used) this.jinuHas = null;
      else this.jinuReturn(JINU_PUSH_BACK[(this.pranks.pushBack = (this.pranks.pushBack || 0) + 1) % JINU_PUSH_BACK.length]);
    }
    if (this.state === 'win' || this.state === 'honk') { this.stateT += dt; return; }
    // Talking with Mom: the morning holds still (the bus clock too) and she keeps facing Minu.
    if (this.chatting) { this.momT = Math.max(this.momT, 0.3); return; }
    if (this.scolding) return;

    this.clock -= dt;
    if (this.clock <= 0) {
      this.clock = 0;
      this.state = 'honk'; this.stateT = 0;
      this.minu.moving = false;
      this.sound('honk');
      this.emit('honk');
      return;
    }

    // New demands through the door.
    if (this.nextDemand < DEMANDS.length) {
      this.demandTimer -= dt;
      if (!this.active.length && this.demandTimer > 4) this.demandTimer = 4;
      if (this.demandTimer <= 0) {
        this.active.push(this.nextDemand);
        this.talk(DEMANDS[this.nextDemand][1], 4);
        this.nextDemand += 1;
        this.demandTimer = NEW_DEMAND_EVERY;
        this.sound('blip');
        if (this.roomName !== 'Upstairs hall') this.say(`Jinu yells: "${this.jinuSay}"`, 3.5);
        // He already has it: Minu gave it to him early.
        const j = this.jinuHas, want = DEMANDS[this.nextDemand - 1][0];
        if (j && !j.used && j.id === want) {
          this.delivered.push(this.active.pop());
          j.used = true; j.t = 2.5;
          if (this.firstItem === null) this.firstItem = want;
          this.sound('deliver');
          this.emit('deliver', { id: want });
          this.yell(`Oh wait, I already HAVE my ${ITEMS[want].toLowerCase()}! Thanks, Minu!`, 3.5);
          this.checkWin();
        }
      }
    }

    // Sneakers in the microwave: out they come, melted, black and smoking.
    if (this.shoeToast > 0) {
      this.shoeToast -= dt;
      if (this.shoeToast <= 0) {
        this.addItem('burnt', ...HOT_WAFFLE_AT);
        this.sound('ding');
        this.say(MICROWAVE.sneakers.line, 3.5);
        this.emit('burnt');
        this.yell("What's that SMELL?! Is something BURNING?!", 3.5);
        if (!this.scold('microwave')) { this.momT = 4; this.momSaid = MICROWAVE_MOM; }
      }
    }

    // The microwave heating the waffle.
    if (this.toaster > 0) {
      this.toaster -= dt;
      if (this.toaster <= 0) {
        this.addItem('hotwaffle', ...HOT_WAFFLE_AT);
        this.sound('ding');
        if (this.roomName === 'Kitchen') this.say(MICROWAVE.frozen.line, 3);
      }
    }
    // Mom's word about the microwave, a moment after the smell reaches her.
    if (this.momSaid && this.msgT <= 0.5) { this.say(this.momSaid, 4.5); this.momSaid = null; }

    if (this.cooking && (this.cooking.t -= dt) <= 0) this.finishCooking();
    this.flyItems(dt);

    // Rhino charging through the laundry.
    if (this.rhinoRun !== null) {
      this.rhinoRun -= 6.5 * dt;
      if (this.rhinoRun < RHINO.hit && this.laundry) {
        this.laundry = false;
        this.emit('laundry');
      }
      if (this.rhinoRun <= RHINO.rest) {
        this.addItem('rhino', RHINO.rest, 0, RHINO.z, 1);
        this.rhinoRun = null;
        this.say('Rhino cleared the way!');
      }
      return;
    }

    if (this.stairs) { this.updateStairs(dt); return; }

    // Hints from Bob after a while with no progress.
    this.idle += dt;
    if (this.idle > HINT_AFTER && this.hintT <= 0) {
      this.hint = this.makeHint();
      this.hintT = 6;
      this.idle = 0;
      this.sound('blip');
    }
    if (this.hintT > 0) this.hintT -= dt;

    // Sitting (or napping): Minu stays put until the stick, A or JUMP gets them up.
    if (this.minu.sit) {
      if (this.napT > 0 && (this.napT -= dt) <= 0) {
        this.clock = Math.max(1, this.clock - 10);
        this.say('AAH! You fell asleep! The bus is 10 seconds closer! 🚌', 3);
        this.sound('wrong');
        this.standUp();
      } else if (Math.hypot(this.steer.x, this.steer.z) > 0.3) this.standUp();
      return;
    }
    this.followRoute(dt);
    this.moveMinu(dt);
    this.fall(dt);
    this.collect();
    this.checkWin();
  }

  addItem(id, x, y, z, floor) {
    const f = { uid: this.nextUid++, id, x, y, z, floor };
    this.floor.push(f);
    return f;
  }

  // -- using things ---------------------------------------------------------
  // The A button: use whatever is closest, or put down what Minu holds.
  standUp() {
    const m = this.minu;
    if (!m.sit) return;
    m.x = m.sit.from.x; m.z = m.sit.from.z; m.y = 0;
    m.sit = null;
    this.napT = 0;
  }

  actNearest() {
    if (this.busy()) return;
    if (this.minu.sit && !this.minu.holding) { this.standUp(); return; }
    const best = this.nearest();
    if (best) this.use(best);
    else if (this.minu.holding) this.drop();
  }

  // What the A button would use right now, or null.
  nearest() {
    const m = this.minu;
    // The closest thing in reach wins, but things Minu faces count as a little closer, and
    // things to pick up (like a hot waffle on the counter) beat the furniture around them.
    let best = null, bd = Infinity;
    const fx = Math.sin(m.face), fz = Math.cos(m.face);
    const score = (x, z, bonus) => {
      const d = dist(m.x, m.z, x, z);
      if (d >= REACH) return Infinity;
      const facing = d > 1e-3 ? ((x - m.x) * fx + (z - m.z) * fz) / d : 1;
      return d - 0.3 * facing - bonus;
    };
    for (const [name, s] of Object.entries(SPOTS)) {
      if (s.floor !== m.floor || (name === 'laundry' && !this.laundry)) continue;
      // empty hands: something lying right on it (a waffle popped out of the toaster) comes first
      if (!m.holding && this.floor.some((f) => f.floor === s.floor && !f.fly && dist(f.x, f.z, s.x, s.z) < 0.8)) continue;
      const d = score(s.x, s.z, 0);
      if (d < bd) { best = { kind: 'spot', name }; bd = d; }
    }
    for (const f of this.floor) {
      if (f.floor !== m.floor || f.fly) continue;
      const d = score(f.x, f.z, 0.2);
      if (d < bd) { best = { kind: 'item', uid: f.uid }; bd = d; }
    }
    return best;
  }

  // A short word for the A button: what pressing it will do.
  actionWord() {
    const h = this.minu.holding;
    if (this.minu.sit && !h) return 'Get up';
    const t = this.nearest();
    if (!t) return h ? 'Put down' : null;
    if (t.kind === 'item') {
      const f = this.item(t.uid);
      if (h && this.canCombine(h, f)) return 'Pour';
      if (PACK.includes(f.id)) return `Pack ${ITEMS[f.id].startsWith('B') || ITEMS[f.id].startsWith('Y') || ITEMS[f.id].startsWith('R') ? ITEMS[f.id] : ITEMS[f.id].toLowerCase()}`;
      return `Grab ${ITEMS[f.id].toLowerCase()}`;
    }
    const s = t.name;
    if (s === 'door') return h ? 'Give to Jinu' : this.jinuHas && !this.jinuHas.used ? 'Ask for it back' : 'Knock';
    if (s === 'laundry') return 'Call Rhino!';
    if (s === 'piano') return 'Play piano';
    if (s === 'mom') return 'Talk to Mom';
    if (s === 'washer' && h) return 'Wash it';
    if (MISCHIEF[s]?.word) return s === 'tv' && this.tvOn ? 'TV off' : s === 'washer' && this.washerT > 0 ? 'Rumbling!' : MISCHIEF[s].word;
    if (s === 'toaster') return h === 'frozen' ? 'Heat it' : h && MICROWAVE[h] && !MICROWAVE[h].bad ? 'Heat it' : h ? 'Microwave it?!' : 'Beep beep';
    if (s === 'fridge' && h === 'cup') return 'Pour milk';
    if (SEATS[s]) return h ? (SEATS[s].nap ? 'Tuck it in' : 'Put it there') : SEATS[s].nap ? 'Nap' : 'Sit';
    if (s === 'toilet') return h ? 'In the toilet?!' : 'Flush';
    if (s === 'shower') return h ? 'Shower it' : this.showerOn ? 'Shower off' : 'Shower on';
    if (SWITCHES[s]) return this.lights[SWITCHES[s]] ? 'Lights off' : 'Lights on';
    if (s === 'sink') return h ? 'Wash it' : this.tapOn ? 'Tap off' : 'Tap on';
    if (s === 'cupboard') return h ? 'Hide it' : 'Open cupboard';
    if (s === 'fridge' && h) return 'Chill it';
    if (s === 'freezer' && h) return 'Freeze it';
    return `Open ${SPOTS[s].label.toLowerCase()}`;
  }

  canCombine(h, f) {
    return (h === 'milk' && f.id === 'cup') || (h === 'cup' && f.id === 'milk');
  }

  use(target) {
    if (this.busy()) return false;
    if (target.kind === 'spot') return this.useSpot(target.name);
    const f = this.item(target.uid);
    if (!f) return false;
    const h = this.minu.holding;
    if (h && this.combine(h, f)) return true;
    // Backpack things go straight into the backpack: no extra button to press.
    if (PACK.includes(f.id)) {
      this.floor.splice(this.floor.indexOf(f), 1);
      this.packed.push(f.id);
      this.sound('pack');
      this.emit('packed', { id: f.id, x: f.x, y: f.y, z: f.z, floor: f.floor });
      this.say(`${ITEMS[f.id]} is in the backpack!`);
      this.progress();
      this.checkWin();
      return true;
    }
    if (h) this.drop();
    this.floor.splice(this.floor.indexOf(f), 1);
    this.minu.holding = f.id;
    this.sound('pick');
    this.say(ITEMS[f.id]);
    this.progress();
    return true;
  }

  // Throw what Minu holds: it flies in an arc, bounces off walls, and lands where it lands.
  throwIt() {
    const m = this.minu;
    if (!m.holding || this.busy()) return false;
    if (m.holding === 'glass' || m.holding === 'milk') { this.say("Don't throw the milk! It'll splash everywhere."); return false; }
    const sx = Math.sin(m.face), sz = Math.cos(m.face);
    const f = this.addItem(m.holding, m.x + sx * 0.3, m.y + 1.0, m.z + sz * 0.3, m.floor);
    const fast = f.id === 'plane' ? 1.3 : 1;
    f.fly = { vx: sx * THROW.speed * fast, vy: f.id === 'plane' ? 0.8 : THROW.up, vz: sz * THROW.speed * fast, hops: f.id === 'ball' ? 6 : 1 };
    if (!walkableAir(f.x, f.z, f.floor)) { f.x = m.x; f.z = m.z; }
    m.holding = null;
    this.thrown++;
    this.sound('whoosh');
    this.say(['Wheee!', 'Catch!', 'Yeet!', 'Up it goes!'][this.thrown % 4], 1.2);
    this.progress();
    return true;
  }

  // Things in the air: gravity, bouncing off walls and the ceiling, then landing.
  flyItems(dt) {
    for (const f of this.floor) {
      const v = f.fly;
      if (!v) continue;
      v.vy -= THROW.g * (f.id === 'plane' ? 0.2 : 1) * dt;   // the paper plane glides
      const nx = f.x + v.vx * dt, nz = f.z + v.vz * dt;
      if (walkableAir(nx, f.z, f.floor)) f.x = nx; else v.vx *= -0.45;
      if (walkableAir(f.x, nz, f.floor)) f.z = nz; else v.vz *= -0.45;
      f.y += v.vy * dt;
      if (f.y > 2.7) { f.y = 2.7; v.vy = -Math.abs(v.vy) * 0.4; }
      const ground = walkable(f.x, f.z, f.floor) ? 0 : (bouncyAt(f.x, f.z, f.floor) || 0.8);
      if (f.y <= ground && v.vy < 0) {
        f.y = ground;
        if (v.hops > 0 && Math.abs(v.vy) > 1.6) {
          v.hops--;
          v.vy = -v.vy * (f.id === 'ball' ? 0.78 : 0.35);
          v.vx *= 0.7; v.vz *= 0.7;
          if (f.id === 'ball') this.sound('bounce');
        } else {
          delete f.fly;
          this.sound('drop');
          this.landed(f);
        }
      }
    }
  }

  // Who notices where a thrown thing lands.
  landed(f) {
    if (f.floor === 1 && dist(f.x, f.z, SPOTS.door.x, SPOTS.door.z) < 1.6) {
      this.talk('OW! Did something just hit the door?!', 3);
      this.say('BONK! Right on the bathroom door.', 2);
      return;
    }
    if (f.floor === 1 && dist(f.x, f.z, SPOTS.mom.x, SPOTS.mom.z) < 2.5) {
      this.momT = 3;
      this.say('Mom: "Minu! No throwing in the house, please!"', 3);
      return;
    }
    this.mischief('throw');
  }

  // Put (almost) anything in an appliance. Returns false to let the usual rules handle it.
  putIn(kind, h) {
    const lines = PUT_IN[kind];
    if (!lines && kind !== 'toaster') return false;
    // the morning jobs keep their own rules
    if (kind === 'toaster' && (h === 'frozen' || h === 'sneakers')) return false;
    if (kind === 'fridge' && h === 'cup') return false;
    const m = this.minu;
    const line = lines ? (lines[h] || lines.any).replaceAll('{n}', ITEMS[h].toLowerCase()) : '';
    if (SEATS[kind]) {
      const sp = SPOTS[kind], st = SEATS[kind];
      m.holding = null;
      this.addItem(h, sp.x, st.y, sp.z, sp.floor);
      this.sound('drop');
      this.say(line, 3);
      return true;
    }
    if (kind === 'toilet' || kind === 'shower') {
      if (kind === 'toilet') this.mischief('flush');
      this.sound(kind === 'toilet' ? 'flush' : 'splash');
      this.say(line, 3);
      return true;
    }
    if (kind === 'sink' || kind === 'cupboard') {
      if (kind === 'sink' && !this.tapOn) { this.tapOn = true; this.emit('tap', { on: true }); }
      if (kind === 'cupboard') this.cupboardT = 1.5;
      this.sound(kind === 'sink' ? 'splash' : 'clang');
      this.say(line, 3);
      return true;
    }
    if (kind === 'fridge' || kind === 'freezer') {
      if (kind === 'freezer') this.frosty = { id: h, t: this.t };
      this.sound('fridge');
      this.say(line, 3);
      this.mischief(kind);
      return true;
    }
    if (this.cooking || this.shoeToast > 0 || this.toaster > 0) { this.say(kind === 'washer' ? 'The washer is busy!' : 'The microwave is busy. Hmmmmm...'); return true; }
    m.holding = null;
    this.cooking = { kind, id: h, t: kind === 'washer' ? 4 : 3, line };
    if (kind === 'washer') {
      this.washerT = 4;
      this.sound('washer');
      this.say(`In goes the ${ITEMS[h].toLowerCase()}...`, 2);
      this.mischief('washer');
    } else {
      this.sound('hum');
      this.say(MICROWAVE[h] && !MICROWAVE[h].bad ? `Into the microwave... hmmmmm...` : `${ITEMS[h]} in the microwave?! Uh oh...`, 2.5);
    }
    return true;
  }

  // The toaster or washer finishes: out it comes.
  finishCooking() {
    const c = this.cooking;
    this.cooking = null;
    const at = c.kind === 'washer' ? WASHER_OUT : HOT_WAFFLE_AT;
    if (c.kind === 'toaster') {
      const how = MICROWAVE[c.id] || MICROWAVE_ANY;
      const f = this.addItem(how.becomes || c.id, ...at);
      if (how.bad) f.smoke = true; else f.steam = true;
      this.sound('ding');
      this.say(how.line, 3.5);
      if (how.bad) {
        this.yell(['EWWW! What is that SMELL?!', "Something stinks! Minu, what did you do?!", 'PEE-YEW! I can smell it from up here!'][(this.pranks.stink = (this.pranks.stink || 0) + 1) % 3], 3.5);
        if (!this.scold('microwave')) this.momSaid = MICROWAVE_MOM;
      }
      return;
    }
    this.addItem(c.id, ...at);
    if (c.id === 'ball') this.floor[this.floor.length - 1].fly = { vx: 1.5, vy: 6, vz: 2.5, hops: 6 };
    this.sound('pop');
    this.say(c.line, 3);
  }

  drop() {
    const m = this.minu;
    if (!m.holding || this.busy()) return;
    let x = m.x + Math.sin(m.face) * 0.6, z = m.z + Math.cos(m.face) * 0.6;
    if (!walkable(x, z, m.floor)) { x = m.x; z = m.z; }
    this.addItem(m.holding, x, 0, z, m.floor);
    m.holding = null;
    this.sound('drop');
  }

  useSpot(kind) {
    const m = this.minu;
    const h = m.holding;
    if (h && this.putIn(kind, h)) return true;
    if (kind === 'piano') {
      if (h) { this.say('Put it down first, then play!'); return false; }
      m.moving = false;
      this.emit('piano');
      return true;
    }
    if (SEATS[kind]) {
      const sp = SPOTS[kind], st = SEATS[kind];
      m.sit = { kind, from: { x: m.x, z: m.z } };
      m.x = sp.x; m.z = sp.z; m.y = st.y; m.face = st.face;
      m.air = false; m.vy = 0; m.moving = false; m.speed = 0;
      this.vel.x = this.vel.z = 0;
      this.stopRoute?.();
      if (st.nap) {
        this.napT = 3;
        this.sound('drop');
        this.say('Zzz... just five more minutes... 😴', 3);
        this.mischief('nap');
      } else {
        this.sound('drop');
        this.say(['Ahh. Comfy.', 'Sitting down. Just for a second...', 'Best seat in the house!'][this.pranks.sit = ((this.pranks.sit || 0) + 1) % 3], 1.8);
      }
      return true;
    }
    if (kind === 'toilet') {
      this.sound('flush');
      this.say('FLUSH! Whooosh... 🚽', 1.8);
      this.mischief('flush');
      return true;
    }
    if (kind === 'shower') {
      this.showerOn = !this.showerOn;
      this.sound(this.showerOn ? 'splash' : 'click');
      this.say(this.showerOn ? 'The shower is running! Pssssh...' : 'Shower off.', 1.6);
      this.emit('shower', { on: this.showerOn });
      if (this.showerOn) this.mischief('shower');
      return true;
    }
    if (SWITCHES[kind]) {
      const sw = SWITCHES[kind];
      this.lights[sw] = !this.lights[sw];
      this.sound('click');
      this.say(this.lights[sw] ? 'Click! Lights on.' : 'Click! Lights off. Spooky...', 1.6);
      this.emit('lights', { sw, on: this.lights[sw] });
      if (!this.lights[sw]) this.mischief('lights');
      return true;
    }
    if (kind === 'sink') {
      this.tapOn = !this.tapOn;
      this.sound(this.tapOn ? 'splash' : 'click');
      this.say(this.tapOn ? 'Whoosh! The water is running.' : 'Tap off. Drip... drip.', 1.6);
      this.emit('tap', { on: this.tapOn });
      if (this.tapOn) this.mischief('tap');
      return true;
    }
    if (kind === 'cupboard') {
      this.cupboardT = 2;
      this.sound('clang');
      this.say(CUPBOARD_FINDS[this.finds++ % CUPBOARD_FINDS.length], 2.5);
      return true;
    }
    if (kind === 'mom') {
      const line = this.madT > 0 || Object.values(this.pranks).some((n) => n >= 5)
        ? MOM_CROSS
        : MOM_LINES[Math.min(this.momTalks, MOM_LINES.length - 1)];
      this.momTalks++;
      this.momT = 4;
      const next = this.state === 'play' && this.momTalks > 1 ? ` ${this.makeHint()}` : '';
      this.say(`Mom: "${line}"${next}`, 4.5);
      this.sound('blip');
      m.moving = false;
      this.emit('momchat', { line: `${line}${next}` });   // the page opens a box to talk back
      return true;
    }
    if (kind === 'washer') {
      this.washerT = 4;
      this.sound('washer');
      this.say(MISCHIEF.washer.say, 2);
      this.mischief('washer');
      return true;
    }
    if (kind === 'doorbell' || kind === 'tv') {
      const fun = MISCHIEF[kind];
      if (kind === 'tv') this.tvOn = !this.tvOn;
      this.sound(fun.sound);
      if (kind === 'doorbell' || this.tvOn) this.say(fun.say, 1.6);
      else this.say('📺 Click. Off.', 1.2);
      this.emit(kind, { on: this.tvOn });
      if (kind === 'doorbell' || this.tvOn) this.mischief(kind);
      return true;
    }
    if (kind === 'laundry') {
      if (!this.laundry) return false;
      this.rhinoRun = RHINO.from;
      m.moving = false;
      this.sound('rhino');
      this.say('RHINO CHARGES!', 2);
      this.emit('rhino');
      this.progress();
      return true;
    }
    if (kind === 'door') {
      const ids = this.activeIds();
      if (!h && this.jinuHas && !this.jinuHas.used) {
        // Ask for it back: Jinu hands it straight over.
        m.holding = this.jinuHas.id;
        this.jinuHas = null;
        this.sound('pick');
        this.talk(JINU_GIVE_BACK[(this.pranks.giveBack = (this.pranks.giveBack || 0) + 1) % JINU_GIVE_BACK.length], 3);
        return true;
      }
      if (!h) {
        this.knocks++;
        if (this.knocks >= MAD_KNOCKS) {
          this.knocks = 0;
          this.sound('knock');
          this.madT = 3.5;
          this.sound('mad');
          this.talk(MAD_LINE, 4);
          this.say('Jinu is SUPER MAD! 💢', 3);
          this.emit('jinumad');
          this.scold('jinumad');
          return true;
        }
        this.sound('knock');
        this.talk(KNOCK_LINES[this.knocks] || (ids.length ? this.active.map((i) => DEMANDS[i][1]).join(' ') : "I'm almost ready!"), 4);
        return true;
      }
      this.knocks = 0;
      if (h === 'burnt' && ids.includes('sneakers')) {
        this.delivered.push(this.active.splice(ids.indexOf('sneakers'), 1)[0]);
        m.holding = null;
        this.jinuTake('burnt', true);
        if (this.firstItem === null) this.firstItem = 'sneakers';
        this.sound('deliver');
        this.emit('deliver', { id: 'sneakers' });
        this.talk('What IS that? A burnt potato? ...WAIT. Are those MY SNEAKERS?! Why are they BLACK and MELTED?! And they STINK! ...Fine, I\'ll wear them. 😤', 5);
        this.progress();
        this.checkWin();
        return true;
      }
      const frosty = this.frosty && this.frosty.id === h && this.t - this.frosty.t < FROSTY_TIME;
      if (ids.includes(h)) {
        if (frosty) this.frosty = null;
        this.delivered.push(this.active.splice(ids.indexOf(h), 1)[0]);
        m.holding = null;
        this.jinuTake(h, true);
        if (this.firstItem === null) this.firstItem = h;
        this.sound('deliver');
        this.emit('deliver', { id: h });
        this.talk(frosty ? JINU_FROSTY_THANKS : "Thanks! You're the best, Minu!", frosty ? 4 : undefined);
        this.progress();
        this.checkWin();
        return true;
      }
      if (frosty || JINU_PUZZLED[h]) {
        const key = frosty ? 'frosty' : h, lines = frosty ? JINU_FROSTY : JINU_PUZZLED[h];
        const n = this.guesses[key] || 0;
        this.guesses[key] = n + 1;
        this.talk(lines[n % lines.length], 3.5);
      } else if (JINU_GIFTS[h]) this.talk(JINU_GIFTS[h], 3.5);
      else if (DEMANDS.some((d) => d[0] === h)) this.talk("I didn't ask for that... yet!");
      else if (PACK.includes(h)) this.talk('That goes in my backpack!');
      else this.talk("That's not what I asked for!");
      // He takes it anyway, holds it for a bit, then pushes it back out the door.
      m.holding = null;
      this.jinuTake(h, false);
      this.sound('whoosh');
      return true;
    }
    if (kind === 'freezer') {
      if (h) { this.say('Your hands are full.'); return false; }
      if (this.exists('frozen') || this.exists('hotwaffle') || this.toaster > 0 || this.delivered.includes(1)) {
        this.say('Only ice cubes left.');
        this.sound('fridge');
        this.mischief('freezer');
      } else {
        m.holding = 'frozen';
        this.sound('pick');
        this.say('Brr! A frozen waffle.');
        this.progress();
      }
      return true;
    }
    if (kind === 'fridge') {
      if (h === 'cup') {
        m.holding = 'glass';
        this.sound('pour');
        this.say('Glug glug. A glass of milk!');
        this.progress();
        return true;
      }
      if (h) { this.say('Your hands are full.'); return false; }
      if (this.exists('milk') || this.exists('glass') || this.delivered.includes(0)) {
        this.say('Just carrots and pickles.');
        this.sound('fridge');
        this.mischief('fridge');
      } else {
        m.holding = 'milk';
        this.sound('pick');
        this.say('Milk! Now it needs a cup.');
        this.progress();
      }
      return true;
    }
    if (kind === 'toaster') {
      if (this.shoeToast > 0 || this.toaster > 0 || this.cooking?.kind === 'toaster') { this.say('The microwave is busy. Hmmmmm...'); return true; }
      if (h === 'sneakers') {
        m.holding = null;
        this.shoeToast = 3;
        this.sound('hum');
        this.say('Sneakers in the microwave?! Uh oh...', 2.5);
        this.emit('shoetoast');
        return true;
      }
      if (h === 'frozen') {
        m.holding = null;
        this.toaster = 2.5;
        this.sound('hum');
        this.say('Into the microwave... hmmmmm...');
        this.progress();
        return true;
      }
      if (h) { this.say("That doesn't fit in the microwave."); return false; }
      if (this.toaster > 0) { this.say('The microwave is busy. Hmmmmm...'); return true; }
      this.sound('ding');
      this.say('Beep beep! You open and shut the door. (Never run a microwave with nothing in it!)', 2.5);
      this.mischief('toaster');
      return true;
    }
    if (kind === 'dresser') {
      if (this.laundry) { this.say('The laundry pile is in the way!'); return false; }
      if (h) { this.say('Your hands are full.'); return false; }
      if (this.exists('shirt') || this.delivered.includes(2)) {
        this.say('Just pajamas in here.');
      } else {
        m.holding = 'shirt';
        this.sound('pick');
        this.say('The basketball shirt!');
        this.progress();
      }
      return true;
    }
    return false;
  }

  combine(h, f) {
    if (!this.canCombine(h, f)) return false;
    this.floor.splice(this.floor.indexOf(f), 1);
    this.minu.holding = 'glass';
    this.sound('pour');
    this.say('Glug glug. A glass of milk!');
    this.progress();
    return true;
  }

  // The bag button: pack what Minu holds, or say the backpack should open.
  pack() {
    if (this.busy()) return 'busy';
    const h = this.minu.holding;
    if (PACK.includes(h)) {
      this.packed.push(h);
      this.minu.holding = null;
      this.sound('pack');
      this.emit('packed', { id: h });
      this.say(`Packed ${ITEMS[h]}!`);
      this.progress();
      this.checkWin();
      return 'packed';
    }
    if (h) {
      this.sound('wrong');
      this.say(DEMANDS.some((d) => d[0] === h) ? 'That is for Jinu. Take it to the bathroom door!' : "That doesn't go in the backpack.");
      return 'no';
    }
    return 'open';
  }

  retry() {
    if (this.state !== 'honk') return;
    this.state = 'play';
    this.clock = BUS_TIME;
    this.attempts += 1;
  }

  checkWin() {
    if (this.state !== 'play') return;
    if (this.delivered.length === DEMANDS.length && this.packed.length === PACK.length) {
      this.state = 'win'; this.stateT = 0;
      this.stairs = null;
      // Stand in the upstairs hall so Jinu can come out, facing the camera.
      Object.assign(this.minu, { x: SPOTS.door.x + 2.6, z: SPOTS.door.z, floor: 1, face: 0, moving: false });
      this.sound('win');
      this.emit('win');
    }
  }

  // What the day remembers for Appa's questions in Level 17.
  memory() {
    return { l1_time_left: Math.floor(this.clock), l1_first: this.firstItem || 'glass', l1_attempts: this.attempts, l1_marbles: this.found };
  }

  // -- hints and guidance ---------------------------------------------------
  needs() {
    return [...this.activeIds(), ...PACK.filter((p) => !this.packed.includes(p))];
  }

  makeHint() {
    const h = this.minu.holding;
    if (this.activeIds().includes(h === 'burnt' ? 'sneakers' : h)) return `Take the ${ITEMS[h].toLowerCase()} to the bathroom door upstairs!`;
    if (PACK.includes(h)) return 'Put it in the bag!';
    const needs = this.needs();
    if (!needs.length) return "Wait for Jinu's next idea...";
    const n = needs[0];
    if (n === 'shirt' && this.laundry) return 'The shirt is in the dresser, but laundry is in the way. Press A by the pile!';
    const w = this.where[n === 'glass' ? 'cup' : n];
    if (PLACE_HINTS[n] && w) return PLACE_HINTS[n](w);
    return HINTS[n];
  }

  // The next useful thing: {x, y, z, floor}, or {pack: true}.
  target() {
    const h = this.minu.holding;
    const at = (name) => ({ x: SPOTS[name].x, y: 1.2, z: SPOTS[name].z, floor: SPOTS[name].floor });
    const find = (id) => this.floor.find((f) => f.id === id);
    if (this.activeIds().includes(h === 'burnt' ? 'sneakers' : h)) return at('door');
    if (PACK.includes(h)) return { pack: true };
    for (const n of this.needs()) {
      const f = find(n) || (n === 'sneakers' ? find('burnt') : null);
      if (f) return f;
      if (n === 'glass') {
        if (h === 'milk') return find('cup') || at('fridge');
        if (h === 'cup') return at('fridge');
        return find('milk') || at('fridge');
      }
      if (n === 'hotwaffle') return at(h === 'frozen' || this.toaster > 0 ? 'toaster' : 'freezer');
      if (n === 'shirt') return at(this.laundry ? 'laundry' : 'dresser');
      if (n === 'rhino') return at('laundry');
    }
    return null;
  }

  // Where the star floats: the target, or the stairs when the target is on the other floor.
  guide() {
    const t = this.target();
    if (!t || t.pack || t.floor === this.minu.floor) return t;
    const up = t.floor > this.minu.floor;
    const flight = FLIGHTS.find((f) => (up ? f.lower : f.upper) === this.minu.floor);
    const zone = up ? flight.bottom : flight.top;
    return {
      x: (zone.x0 + zone.x1) / 2, y: 0.4, z: (zone.z0 + zone.z1) / 2,
      floor: this.minu.floor, stairs: up ? 'up' : 'down',
    };
  }
}
