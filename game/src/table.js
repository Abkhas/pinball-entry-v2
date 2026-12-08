// table.ts is a lie the kit will not show: buildDossier only lists .js/.mjs/.html/.css
// as source, so this table's source is table.js. The geometry is TIDELIGHT's own:
// a reef-trench table, 664 x 936 local units, sunlit shallows at the top, midnight
// abyss at the flippers. All positions are playfield-local; the renderer offsets
// them onto the 1280 x 960 canvas. Nothing here is copied from CINDERFALL.
export const TABLE_W = 664;
export const TABLE_H = 936;
export const TABLE_X = 36;
export const TABLE_Y = 12;
export const BALL_RADIUS = 9;
export const DRAIN_Y = 920;

// The four depth zones, top to bottom, each with its own lit reward. The ladder
// only counts as depth if the zones pay differently -- so each zone names its reward.
export const DEPTH_ZONES = [
  { name: 'SHALLOWS', reward: 'BALL SAVE +5s', rewardPoints: 10000 },
  { name: 'TWILIGHT', reward: 'MULTIPLIER +1', rewardPoints: 25000 },
  { name: 'MIDNIGHT', reward: 'PEARL LOCK LIT', rewardPoints: 50000 },
  { name: 'ABYSS', reward: 'JACKPOT ARMED', rewardPoints: 100000 },
];

// Walls as line segments {x1,y1,x2,y2}. The top is an arch, the sides are straight,
// the plunger lane is a walled channel on the right. Restitution is applied by physics.
export const WALLS = [
  // left wall, top to bottom
  { x1: 8, y1: 150, x2: 8, y2: 700 },
  // left arch over the top
  { x1: 8, y1: 150, x2: 60, y2: 70 },
  { x1: 60, y1: 70, x2: 160, y2: 26 },
  { x1: 160, y1: 26, x2: 320, y2: 10 },
  { x1: 320, y1: 10, x2: 470, y2: 22 },
  { x1: 470, y1: 22, x2: 560, y2: 55 },
  // plunger lane divider, top to bottom (lane is x 604..652). It ends at
  // y=150: above that the lane opens left into the arch, so a launched ball
  // can leave the lane. A divider running to the top would trap every launch.
  { x1: 600, y1: 150, x2: 600, y2: 850 },
  // right wall of the lane
  { x1: 656, y1: 40, x2: 656, y2: 880 },
  // top of the lane, one-way gate arc into the arch (ends short of the exit
  // path so a launched ball clearing the divider never clips its corner)
  { x1: 560, y1: 55, x2: 578, y2: 42 },
  // orbit return: a ledge jutting from the left wall that kicks a ball
  // coming down the wall rightward toward the bumpers. Without it the ball
  // hugs the wall straight into the left outlane and drains on every orbit.
  { x1: 8, y1: 430, x2: 120, y2: 480 },
  // slingshot backs
  { x1: 60, y1: 740, x2: 170, y2: 800 },
  { x1: 604, y1: 740, x2: 494, y2: 800 },
  // outlane guides
  { x1: 64, y1: 700, x2: 64, y2: 830 },
  { x1: 540, y1: 700, x2: 540, y2: 830 },
  // inlane guides feeding the flippers
  { x1: 64, y1: 830, x2: 150, y2: 872 },
  { x1: 540, y1: 830, x2: 454, y2: 872 },
];

// SPIRAL ramp: a coiling guided ride. Entry on the left, three coils inward, exit
// at the top centre dropping onto the bumpers. Points are the rail centreline.
export const SPIRAL = {
  name: 'SPIRAL',
  jackpot: 250000,
  rampPoints: 25000,
  entry: { x: 95, y: 300, r: 30 },
  path: [
    { x: 95, y: 300 }, { x: 130, y: 220 }, { x: 220, y: 170 }, { x: 330, y: 150 },
    { x: 430, y: 175 }, { x: 470, y: 250 }, { x: 430, y: 325 }, { x: 350, y: 355 },
    { x: 260, y: 345 }, { x: 210, y: 295 }, { x: 230, y: 220 }, { x: 300, y: 185 },
    { x: 375, y: 205 }, { x: 395, y: 260 }, { x: 355, y: 305 }, { x: 290, y: 295 },
    { x: 280, y: 200 },
  ],
  exit: { x: 280, y: 200 },
  exitVelocity: { x: 0, y: 420 },
};

// CURRENT orbit: the outer loop hugging the walls. Entry top-right, rides
// counter-clockwise around the table, exits feeding the left flipper.
export const CURRENT = {
  name: 'CURRENT',
  orbitPoints: 5000,
  entry: { x: 560, y: 120, r: 30 },
  path: [
    { x: 560, y: 120 }, { x: 520, y: 55 }, { x: 320, y: 28 }, { x: 110, y: 60 },
    { x: 60, y: 160 }, { x: 48, y: 400 }, { x: 75, y: 650 }, { x: 120, y: 790 },
    { x: 200, y: 830 },
  ],
  exit: { x: 200, y: 830 },
  exitVelocity: { x: 200, y: -260 },
};

// Glow-jelly pop bumpers: three, in a triangle mid-table, below the spiral.
export const BUMPERS = [
  { x: 200, y: 470, r: 26 },
  { x: 332, y: 430, r: 26 },
  { x: 464, y: 470, r: 26 },
];

// Drop-target bank spelling A-B-Y-S-S, one row, mid-table.
export const DROP_TARGETS = ['A', 'B', 'Y', 'S', 'S'];
export const DROP_ROW_Y = 545;
export const DROP_X = [150, 216, 282, 348, 414];
export const DROP_W = 52;
export const DROP_H = 24;

// Top rollover lanes spelling S-E-A. Completing all three lights a multiplier step.
export const ROLLOVERS = [
  { letter: 'S', x: 150, y: 78 },
  { letter: 'E', x: 250, y: 78 },
  { letter: 'A', x: 350, y: 78 },
];

// Whirlpool spinner: a rotating bar mid-lower table.
export const SPINNER = { x: 332, y: 665, len: 96 };

// Slingshots above the flippers: triangles that kick the ball away.
export const SLINGSHOTS = [
  { x1: 70, y1: 740, x2: 170, y2: 792, x3: 70, y3: 812, side: 'left' },
  { x1: 594, y1: 740, x2: 494, y2: 792, x3: 594, y3: 812, side: 'right' },
];

// Flippers: pivots, length, rest and up angles (radians, 0 = pointing right,
// positive = clockwise, y grows down). Left rest points down toward the drain.
export const FLIPPERS = {
  left: { pivotX: 238, pivotY: 848, len: 74, rest: 0.52, up: -0.44 },
  right: { pivotX: 426, pivotY: 848, len: 74, rest: Math.PI - 0.52, up: Math.PI + 0.44 },
};

// Outlanes: left x 8..64, right x 540..600, both y 700..830. A ball there drains.
export const OUTLANES = [
  { x1: 8, x2: 64, y1: 700, y2: 830, side: 'left' },
  { x1: 540, x2: 600, y1: 700, y2: 830, side: 'right' },
];

// Plunger lane: x 604..652, ball served at the bottom, skill band near the top.
export const PLUNGER = { x: 628, serveY: 895, topY: 60, skillLow: 0.55, skillHigh: 0.75 };

// The PEARL JACKPOT orb sits at the spiral's heart, the brightest thing on the table.
export const PEARL_ORB = { x: 332, y: 240, r: 34 };

export function inOutlane(x, y) {
  for (const o of OUTLANES) {
    if (x >= o.x1 && x <= o.x2 && y >= o.y1 && y <= o.y2) return o.side;
  }
  return null;
}

export function inDrain(x, y) {
  return y >= DRAIN_Y && x > 300 && x < 364;
}
