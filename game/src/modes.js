// modes.js -- the depth ladder and BLOOM multiball. Four zones, each with a
// DISTINCT lit reward (not just a taller bar): SHALLOWS pays ball-save time,
// TWILIGHT pays a multiplier step, MIDNIGHT lights a PEARL lock, ABYSS arms
// the jackpot. Three PEARL locks open BLOOM: two extra balls, jackpot live at 5x.
import { DEPTH_ZONES } from './table.js';

export const LOCKS_NEEDED = 3;
export const BLOOM_BALLS = 2;
export const JACKPOT_BASE = 50000;

export class Modes {
  constructor() {
    this.depth = 0;
    this.locks = 0;
    this.bloomActive = false;
    this.jackpotArmed = false;
    this.jackpotValue = 250000;
    this.zonesDone = [false, false, false, false];
  }

  // The deepest zone COMPLETED (the one the score story names): depth counts
  // zones done, so the name is the zone at index depth-1. depth 0 is the
  // starting zone, SHALLOWS. (The next zone up is index depth -- that is NOT
  // what the header shows; showing it made shot 1 read "1/4 TWILIGHT".)
  zoneName() {
    return DEPTH_ZONES[Math.max(0, Math.min(this.depth, DEPTH_ZONES.length) - 1)].name;
  }

  zoneReward() {
    return DEPTH_ZONES[Math.max(0, Math.min(this.depth, DEPTH_ZONES.length) - 1)].reward;
  }

  // Advance one zone. Returns the zone completed, or null at the top.
  completeZone() {
    if (this.depth >= DEPTH_ZONES.length) return null;
    const zone = DEPTH_ZONES[this.depth];
    this.zonesDone[this.depth] = true;
    this.depth += 1;
    if (this.depth >= DEPTH_ZONES.length) this.jackpotArmed = true;
    return zone;
  }

  // A PEARL lock. The third lock opens BLOOM and arms the jackpot at 5x.
  addLock() {
    if (this.locks >= LOCKS_NEEDED) return null;
    this.locks += 1;
    if (this.locks === LOCKS_NEEDED) {
      this.bloomActive = true;
      this.jackpotArmed = true;
      return 'bloom';
    }
    return 'lock';
  }

  // The jackpot: base x the multiplier, capped at the advertised 250,000.
  jackpotAward(multiplier) {
    return Math.min(JACKPOT_BASE * multiplier, this.jackpotValue);
  }

  endBloom() {
    this.bloomActive = false;
  }
}
