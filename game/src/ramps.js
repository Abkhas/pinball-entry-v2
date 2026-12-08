// ramps.js -- the two named shots. SPIRAL feeds the PEARL JACKPOT; CURRENT
// builds the multiplier. Each is a drawn path AND a guided ride: a ball that
// enters the gate with speed is carried along the rail and released at the exit.
// A label with no drawn path scores nothing, so the rails are drawn in render.js
// from the same path data that drives the ride.
import { SPIRAL, CURRENT } from './table.js';

export const SPIRAL_POINTS = 25000;
export const CURRENT_POINTS = 5000;
export const RIDE_SPEED = 620;

export class Ramps {
  constructor() {
    this.spiralHits = 0;
    this.currentHits = 0;
    this.spiralLit = true;
    this.currentLit = false;
  }

  // A ball entering a gate with real speed boards the ride. Returns the ride
  // kind started, or null. Slow balls bounce off the gate instead of boarding.
  tryBoard(ball) {
    if (!ball.alive || ball.ride) return null;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < 200) return null;
    const se = SPIRAL.entry;
    if (Math.hypot(ball.x - se.x, ball.y - se.y) < se.r + ball.r) {
      ball.ride = {
        kind: 'spiral', path: SPIRAL.path, dist: 0,
        speed: RIDE_SPEED, exitVelocity: SPIRAL.exitVelocity,
      };
      return 'spiral';
    }
    const ce = CURRENT.entry;
    if (Math.hypot(ball.x - ce.x, ball.y - ce.y) < ce.r + ball.r) {
      ball.ride = {
        kind: 'current', path: CURRENT.path, dist: 0,
        speed: RIDE_SPEED, exitVelocity: CURRENT.exitVelocity,
      };
      return 'current';
    }
    return null;
  }

  // Called when a ride finishes. Pays the shot and reports what happened so
  // scoring/modes can react (locks, multiplier steps, jackpot).
  onRideComplete(kind) {
    if (kind === 'spiral') {
      this.spiralHits += 1;
      return { kind, points: SPIRAL_POINTS };
    }
    this.currentHits += 1;
    return { kind, points: CURRENT_POINTS };
  }
}
