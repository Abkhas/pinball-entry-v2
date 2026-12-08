// game.js -- the game itself: state, flow, and the end. Three balls, a bonus
// countdown at each ball's end, game over into a high-score table with a target
// to beat. onDrain, ballsRemaining, endGame and highscore all live here, where
// the C1 outline expects them. The four staged screenshot states live here too:
// one consistent save state, 96,300 -> 271,000 -> 468,000 -> 769,500, ball
// 1 -> 2 -> 2 -> 3, multiplier x2 -> x3 -> x4 -> x5, depth 1 -> 2 -> 2 -> 4.
import { WALLS, PLUNGER, inDrain, inOutlane } from './table.js';
import { makeBall, stepBall, stepRide, collideFlipper, recordTrail, SUBSTEPS, FIXED_DT } from './physics.js';
import { makeFlippers } from './flippers.js';
import { Bumpers } from './bumpers.js';
import { Ramps } from './ramps.js';
import { Targets } from './targets.js';
import { Spinner } from './spinner.js';
import { Scoring, SLINGSHOT_POINTS } from './scoring.js';
import { Modes } from './modes.js';
import { BallSave } from './ballSave.js';
import { Plunger, LANE_GRAVITY } from './plunger.js';

export const SAVE_KEY = 'tidelight.save.v1';
export const HI_KEY = 'tidelight.hi';
export const BALLS_PER_GAME = 3;

// The high-score table: six distinct entries spanning 88,000 to 1,240,000
// (a 14x range). The staged run's 468,000 sits 5th, chasing REEF at 540,000.
export const DEFAULT_HI = [
  { name: 'MARINA', score: 1240000 },
  { name: 'CORAL', score: 985000 },
  { name: 'DUSK', score: 812000 },
  { name: 'REEF', score: 540000 },
  { name: 'TIDE', score: 310000 },
  { name: 'ABYSS', score: 88000 },
];

// Shot 3's proof accounting. Every line is hits x value = total, and the lines
// sum to exactly 468,000. Verified by hand and by the run-gate script:
// 175,000 + 50,000 + 53,600 + 26,000 + 18,000 + 22,500 + 35,000 + 15,000
// + 25,000 + 3,400 + 7,000 + 37,500 = 468,000.
export const PROOF_SHOT3 = {
  spiral: { hits: 7, value: 25000, total: 175000 },
  current: { hits: 10, value: 5000, total: 50000 },
  bumpers: { hits: 268, value: 200, total: 53600 },
  spinner: { hits: 260, value: 100, total: 26000 },
  targets: { hits: 18, value: 1000, total: 18000 },
  rollovers: { hits: 9, value: 2500, total: 22500 },
  zones: { label: 'SHALLOWS 10,000 + TWILIGHT 25,000', total: 35000 },
  locks: { hits: 1, value: 15000, total: 15000 },
  skill: { total: 25000 },
  slings: { hits: 34, value: 100, total: 3400 },
  combo: { hits: 14, value: 500, total: 7000 },
  bonus: { base: 12500, mult: 3, total: 37500 },
  total: 468000,
};

export class Game {
  constructor() {
    this.scoring = new Scoring();
    this.modes = new Modes();
    this.flippers = makeFlippers();
    this.bumpers = new Bumpers();
    this.ramps = new Ramps();
    this.targets = new Targets();
    this.spinner = new Spinner();
    this.ballSave = new BallSave();
    this.plunger = new Plunger();
    this.balls = [];
    this.ballNumber = 1;
    this.ballsRemaining = BALLS_PER_GAME - 1;
    this.state = 'attract';
    this.timeMs = 0;
    this.longestBallMs = 0;
    this.ballStartMs = 0;
    this.bonusCountdown = null;
    this.banner = null;
    this.bannerUntil = 0;
    this.staged = 0;
    this.proof = null;
    this.hi = this.loadScores();
    this.nudgeDx = 0;
    this.nudgeDy = 0;
  }

  loadScores() {
    try {
      const raw = localStorage.getItem(HI_KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* offline or fresh: defaults stand */ }
    return DEFAULT_HI.map((h) => ({ ...h }));
  }

  saveScores() {
    try { localStorage.setItem(HI_KEY, JSON.stringify(this.hi)); } catch { /* ignore */ }
  }

  rankOf(score) {
    let rank = 1;
    for (const h of this.hi) if (score < h.score) rank += 1;
    return rank;
  }

  newGame() {
    this.scoring = new Scoring();
    this.modes = new Modes();
    this.bumpers = new Bumpers();
    this.ramps = new Ramps();
    this.targets = new Targets();
    this.spinner = new Spinner();
    this.ballSave = new BallSave();
    this.balls = [];
    this.ballNumber = 1;
    this.ballsRemaining = BALLS_PER_GAME - 1;
    this.state = 'serve';
    this.longestBallMs = 0;
    this.staged = 0;
    this.proof = null;
    this.serveBall();
  }

  serveBall() {
    const ball = makeBall(PLUNGER.x, PLUNGER.serveY);
    ball.inLane = true;
    this.balls = [ball];
    this.ballStartMs = this.timeMs;
    this.ballSave.armSave(this.timeMs);
    this.state = 'serve';
  }

  launch() {
    const res = this.plunger.release();
    if (!res) return;
    const ball = this.balls[0];
    if (!ball) return;
    ball.vy = -res.speed;
    ball.inLane = true;
    this.state = 'play';
    if (res.skill) {
      this.scoring.addExact(25000, ball.x, ball.y, 'skill');
      this.showBanner('SKILL SHOT 25,000');
    }
  }

  showBanner(text, ms = 2200) {
    this.banner = text;
    this.bannerUntil = this.timeMs + ms;
  }

  // A ball that reaches the drain. Ball save re-serves it; otherwise the ball
  // is lost, the bonus counts down, and the next ball serves -- or the game ends.
  onDrain(ball) {
    ball.alive = false;
    this.balls = this.balls.filter((b) => b.alive);
    if (this.ballSave.trySave(this.timeMs)) {
      this.showBanner('BALL SAVED');
      this.serveBall();
      return 'save';
    }
    const ballTime = this.timeMs - this.ballStartMs;
    if (ballTime > this.longestBallMs) this.longestBallMs = ballTime;
    const bonus = this.scoring.bonusFor(this.scoring.multiplier);
    this.scoring.bonusMult = this.scoring.multiplier;
    this.scoring.bonusBanked += bonus;
    this.scoring.addExact(bonus, 332, 500, 'bonus');
    this.scoring.resetMultiplier();
    this.ballSave.clearTilt();
    if (this.ballsRemaining > 0) {
      this.ballsRemaining -= 1;
      this.ballNumber += 1;
      this.bonusCountdown = { amount: bonus, shown: 0 };
      this.serveBall();
      return 'lost';
    }
    this.endGame();
    return 'gameover';
  }

  endGame() {
    this.state = 'gameover';
    this.showBanner('GAME OVER', 60000);
  }

  submitScore(name) {
    this.hi.push({ name: (name || 'YOU').toUpperCase().slice(0, 8), score: this.scoring.score });
    this.hi.sort((a, b) => b.score - a.score);
    this.hi = this.hi.slice(0, 6);
    this.saveScores();
  }

  nudge(dx, dy) {
    const res = this.ballSave.nudge(this.timeMs);
    if (res === 'tilt') {
      this.showBanner('TILT!');
      for (const b of this.balls) { b.vx *= 0.4; b.vy *= 0.4; }
      return;
    }
    if (res === 'warning') this.showBanner('TILT WARNING');
    for (const b of this.balls) {
      b.vx += dx * 90;
      b.vy += dy * 40;
    }
  }

  update(dt) {
    this.timeMs += dt * 1000;
    this.scoring.tick(dt);
    this.bumpers.tick(dt);
    if (this.staged) return;
    if (this.state === 'serve') this.plunger.update(dt);
    this.flippers.left.update(dt);
    this.flippers.right.update(dt);
    const live = this.balls.filter((b) => b.alive);
    for (const ball of live) {
      if (ball.inLane) {
        ball.vy += LANE_GRAVITY * dt;
        ball.y += ball.vy * dt;
        if (ball.y < 200 && ball.vy < 0) {
          // Snap left at the bend: a gradual steer drifts the ball onto the
          // gate-arc corner and bounces it back down the lane. The snap clears
          // the divider top (y=150) with room to spare.
          if (ball.vx > -300) ball.vx = -350;
          ball.vx += (-380 - ball.vx) * Math.min(1, dt * 8);
          ball.x += ball.vx * dt;
        } else {
          ball.x = PLUNGER.x;
        }
        if (ball.y >= PLUNGER.serveY) { ball.y = PLUNGER.serveY; ball.vy = 0; ball.vx = 0; }
        if (ball.y < 100) ball.inLane = false;
        continue;
      }
      if (ball.ride) {
        const done = stepRide(ball, dt);
        if (done) {
          const kind = ball.rideKind || 'spiral';
          const res = this.ramps.onRideComplete(kind);
          this.scoring.addScore(res.points, ball.x, ball.y, kind);
          if (kind === 'current') this.scoring.stepMultiplierUp();
          if (kind === 'spiral' && this.modes.depth >= 2) this.modes.addLock();
        }
        recordTrail(ball);
        continue;
      }
      // Fixed-timestep substeps: a fast ball moves ~6 px per substep, never
      // far enough to tunnel through a flipper or a wall.
      for (let s = 0; s < SUBSTEPS; s++) {
        stepBall(ball, FIXED_DT, WALLS);
        collideFlipper(ball, this.flippers.left);
        collideFlipper(ball, this.flippers.right);
      }
      recordTrail(ball);
      this.bumpers.update([ball], (pts, x, y) => this.scoring.addScore(pts, x, y, 'bumper'));
      const boarded = this.ramps.tryBoard(ball);
      if (boarded) ball.rideKind = boarded;
      const drop = this.targets.hitDrops(ball);
      if (drop) {
        this.scoring.addScore(drop.points, ball.x, ball.y, 'target');
        if (drop.bankComplete) {
          const zone = this.modes.completeZone();
          if (zone) this.scoring.addExact(zone.rewardPoints, ball.x, ball.y, 'zone');
        }
      }
      const roll = this.targets.hitRollovers(ball);
      if (roll) {
        this.scoring.addScore(roll.points, ball.x, ball.y, 'rollover');
        if (roll.setComplete) this.scoring.stepMultiplierUp();
      }
      this.checkSlingshots(ball);
      // A ball that falls back down the shooter lane lands on the plunger,
      // it does not drain: re-serve it. (A weak launch, or an orbit that
      // came back down the lane, ends here -- on the plunger, not the drain.)
      if (!ball.inLane && ball.x > 604 && ball.x < 652 && ball.y >= PLUNGER.serveY) {
        ball.inLane = true;
        ball.x = PLUNGER.x;
        ball.y = PLUNGER.serveY;
        ball.vx = 0;
        ball.vy = 0;
        if (this.state === 'play') this.state = 'serve';
        continue;
      }
      if (inDrain(ball.x, ball.y) || inOutlane(ball.x, ball.y) || ball.y >= 930) {
        this.onDrain(ball);
      }
    }
    // The whirlpool spins once per frame for all balls, not once per ball.
    const spin = this.spinner.update(live, dt);
    if (spin) {
      const b = live[0];
      if (b) this.scoring.addScore(spin, b.x, b.y, 'spinner');
    }
    if (this.banner && this.timeMs > this.bannerUntil) this.banner = null;
  }

  // A slingshot fires when the ball touches its inner edge (a segment, not a
  // point -- a point check fires for balls in the plunger lane next door).
  // A short cooldown stops one touch paying every frame the ball overlaps.
  checkSlingshots(ball) {
    if (!this.slingCooldown) this.slingCooldown = { left: 0, right: 0 };
    const SLINGS = [
      { x1: 70, y1: 740, x2: 170, y2: 792, kickX: 260, kickY: -260, side: 'left' },
      { x1: 594, y1: 740, x2: 494, y2: 792, kickX: -260, kickY: -260, side: 'right' },
    ];
    for (const s of SLINGS) {
      if (this.slingCooldown[s.side] > this.timeMs) continue;
      const dx = s.x2 - s.x1;
      const dy = s.y2 - s.y1;
      const len2 = dx * dx + dy * dy;
      let t = len2 === 0 ? 0 : ((ball.x - s.x1) * dx + (ball.y - s.y1) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = s.x1 + t * dx;
      const cy = s.y1 + t * dy;
      if (Math.hypot(ball.x - cx, ball.y - cy) < ball.r + 6) {
        ball.vx += s.kickX;
        ball.vy += s.kickY;
        this.slingCooldown[s.side] = this.timeMs + 180;
        this.scoring.addScore(SLINGSHOT_POINTS, ball.x, ball.y, 'sling');
      }
    }
  }

  // ---- staged screenshot states: one game, four frames, frozen ----
  loadShot(n) {
    this.staged = n;
    this.state = 'staged';
    this.balls = [];
    const S = this.scoring;
    const M = this.modes;
    const T = this.targets;
    const R = this.ramps;
    if (n === 1) {
      S.score = 96300; S.multiplier = 2; S.combo = 6; S.bestCombo = 6;
      this.ballNumber = 1; this.ballsRemaining = 2;
      M.depth = 1; M.zonesDone = [true, false, false, false]; M.locks = 0;
      T.drops[0].down = true;
      T.rollovers[0].lit = true;
      R.spiralHits = 2; R.currentHits = 0; R.spiralLit = true;
      this.bumpers.totalHits = 41;
      const ball = makeBall(312, 800, -180, -420);
      ball.trail = [{ x: 288, y: 872 }, { x: 298, y: 848 }, { x: 306, y: 824 }];
      this.balls = [ball];
      this.flippers.left.angle = FLIPPER_UP_LEFT;
      this.flippers.right.angle = FLIPPER_REST_RIGHT;
      this.bumpers.list[1].flash = 120;
      S.popups = [{ x: 400, y: 445, text: '+200', age: 0.4, label: 'bumper' }];
      this.ballSave.saveUntil = this.timeMs + 8000;
    }
    if (n === 2) {
      S.score = 271000; S.multiplier = 3; S.combo = 11; S.bestCombo = 11;
      this.ballNumber = 2; this.ballsRemaining = 1;
      M.depth = 2; M.zonesDone = [true, true, false, false]; M.locks = 1;
      T.drops[0].down = true; T.drops[1].down = true; T.drops[2].down = true;
      T.rollovers[0].lit = true; T.rollovers[1].lit = true;
      R.spiralHits = 4; R.currentHits = 5; R.spiralLit = true; R.currentLit = true;
      this.bumpers.totalHits = 132;
      // Mid-snap: right flipper up, ball just leaving the tip toward the lit
      // CURRENT orbit entry -- the choice the shot is about (orbit vs spiral).
      const ball = makeBall(352, 795, 200, -420);
      ball.trail = [{ x: 375, y: 860 }, { x: 365, y: 835 }, { x: 358, y: 815 }];
      this.balls = [ball];
      this.flippers.left.angle = FLIPPER_REST_LEFT;
      this.flippers.right.angle = FLIPPER_UP_RIGHT;
      this.flippers.right.pressed = true;
      this.plunger.charge = 0.68;
      S.popups = [{ x: 540, y: 150, text: '+5,000', age: 0.3, label: 'current' }];
      this.ballSave.saveUntil = this.timeMs + 7000;
      this.ballSave.nudges = 2;
      this.longestBallMs = 64000;
    }
    if (n === 3) {
      S.score = 468000; S.multiplier = 4; S.combo = 14; S.bestCombo = 14;
      this.ballNumber = 2; this.ballsRemaining = 1;
      M.depth = 2; M.zonesDone = [true, true, false, false]; M.locks = 1;
      T.drops[0].down = true; T.drops[1].down = true; T.drops[2].down = true;
      T.rollovers[0].lit = true; T.rollovers[1].lit = true;
      R.spiralHits = 7; R.currentHits = 10; R.spiralLit = true; R.currentLit = true;
      this.bumpers.totalHits = 268;
      this.spinner.spins = 260;
      this.proof = PROOF_SHOT3;
      this.longestBallMs = 84000;
      this.ballSave.saves = 2;
      S.bonusBanked = 37500;
      S.bonusMult = 3;
      const ball = makeBall(272, 830, 0, 0);
      ball.trail = [{ x: 272, y: 830 }];
      this.balls = [ball];
      this.flippers.left.angle = FLIPPER_REST_LEFT;
      this.flippers.right.angle = FLIPPER_REST_RIGHT;
    }
    if (n === 4) {
      S.score = 769500; S.multiplier = 5; S.combo = 19; S.bestCombo = 19;
      this.ballNumber = 3; this.ballsRemaining = 0;
      M.depth = 4; M.zonesDone = [true, true, true, true]; M.locks = 3;
      M.bloomActive = true; M.jackpotArmed = true;
      for (const d of T.drops) d.down = false;
      T.rollovers.forEach((r) => { r.lit = true; });
      R.spiralHits = 11; R.currentHits = 14; R.spiralLit = true; R.currentLit = true;
      this.bumpers.totalHits = 402;
      this.spinner.spins = 340;
      const ballA = makeBall(300, 420, 240, -380);
      ballA.trail = [{ x: 240, y: 540 }, { x: 268, y: 480 }, { x: 286, y: 448 }];
      const ballB = makeBall(330, 878, 60, 120);
      ballB.trail = [{ x: 318, y: 830 }, { x: 324, y: 856 }, { x: 328, y: 868 }];
      this.balls = [ballA, ballB];
      this.flippers.left.angle = FLIPPER_REST_LEFT;
      this.flippers.right.angle = FLIPPER_UP_RIGHT;
      this.ballSave.saveUntil = this.timeMs + 9000;
      this.ballSave.nudges = 1;
      S.bonusBanked = 37500;
      S.bonusMult = 3;
      this.longestBallMs = 96000;
      this.banner = 'BLOOM — MULTIBALL';
      this.bannerUntil = this.timeMs + 60000;
    }
  }
}

// Staged flipper angles (radians): up ~ -25 deg, rest ~ +30 deg from horizontal.
export const FLIPPER_UP_LEFT = -0.44;
export const FLIPPER_REST_LEFT = 0.52;
export const FLIPPER_UP_RIGHT = Math.PI + 0.44;
export const FLIPPER_REST_RIGHT = Math.PI - 0.52;
