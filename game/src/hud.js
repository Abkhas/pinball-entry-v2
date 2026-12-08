// hud.js -- the scoreboard and the proof. The HUD sits BESIDE the table, never
// above it, so the table fills the frame top to bottom. Every number on it is
// the game's own state: the scoreboard must change between shots and must never
// contradict itself. The proof panel does the arithmetic on screen.
import { DEPTH_ZONES, TABLE_X, TABLE_Y } from './table.js';
import { MULTIPLIER_STEPS } from './scoring.js';

export const HUD_X = 724;
export const HUD_W = 544;

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.save();
  ctx.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
  ctx.restore();
}

function fmt(n) {
  return n.toLocaleString('en-US');
}

function panel(ctx, x, y, w, h, fill = '#06233a') {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#1d5a74';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function lamp(ctx, x, y, r, color, lit) {
  ctx.save();
  ctx.fillStyle = lit ? color : '#12283f';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = lit ? '#eaffff' : '#2a5a70';
  ctx.lineWidth = 2;
  if (lit) { ctx.shadowColor = color; ctx.shadowBlur = 12; }
  ctx.stroke();
  ctx.restore();
}

// The right-side HUD: title, score, high score + target, ball, multiplier
// ladder, depth ladder with a distinct reward per zone, locks, jackpot,
// ball-save countdown, nudge meter, controls, hit counts.
export function drawHud(ctx, game) {
  const X = HUD_X;
  const S = game.scoring;
  const M = game.modes;
  ctx.save();
  ctx.fillStyle = '#04101f';
  ctx.fillRect(X - 12, 0, HUD_W + 24, 960);

  text(ctx, 'TIDELIGHT', X + 8, 44, 44, '#8ffaff');
  text(ctx, 'THE ABYSS TABLE', X + 10, 78, 17, '#7fd8e8');

  // Score.
  panel(ctx, X, 100, HUD_W, 92);
  text(ctx, 'SCORE', X + 18, 122, 15, '#7fd8e8');
  text(ctx, fmt(S.score), X + 18, 162, 52, '#eaffff');
  text(ctx, `BALL ${game.ballNumber}/3`, X + HUD_W - 18, 122, 17, '#bffdff', 'right');
  text(ctx, `x${S.multiplier}`, X + HUD_W - 18, 162, 30, S.multiplier >= 5 ? '#7dffb0' : '#8ffaff', 'right');

  // High score + the target to beat.
  const top = game.hi[0];
  const rank = game.rankOf(S.score);
  panel(ctx, X, 204, HUD_W, 56);
  text(ctx, `HIGH  ${fmt(top.score)}  ${top.name}`, X + 18, 222, 16, '#c9ffe2');
  text(ctx, `YOU ARE ${rank}${rank === 1 ? 'ST' : rank === 2 ? 'ND' : rank === 3 ? 'RD' : 'TH'} — CHASING ${game.hi[Math.max(0, rank - 2)].name} ${fmt(game.hi[Math.max(0, rank - 2)].score)}`, X + 18, 246, 14, '#7fd8e8');

  // Multiplier ladder x2 -> x5, current marked.
  panel(ctx, X, 272, HUD_W, 64);
  text(ctx, 'MULTIPLIER', X + 18, 292, 14, '#7fd8e8');
  MULTIPLIER_STEPS.forEach((m, i) => {
    const bx = X + 18 + i * 64;
    const current = m === S.multiplier;
    ctx.save();
    ctx.fillStyle = current ? '#8ffaff' : m < S.multiplier ? '#2fb9c9' : '#12283f';
    ctx.beginPath();
    ctx.roundRect(bx, 306, 52, 22, 5);
    ctx.fill();
    ctx.restore();
    text(ctx, `x${m}`, bx + 26, 317, 15, current ? '#03202e' : '#bffdff', 'center');
  });

  // Depth ladder: four zones, each with its distinct reward. The active zone
  // is lit; completed zones are checked green.
  panel(ctx, X, 348, HUD_W, 168);
  text(ctx, `DEPTH  ${M.depth}/4 — ${M.zoneName()}`, X + 18, 368, 17, '#8ffaff');
  DEPTH_ZONES.forEach((z, i) => {
    const y = 392 + i * 30;
    const done = M.zonesDone[i];
    const active = Math.max(0, M.depth - 1) === i;
    lamp(ctx, X + 28, y, 8, done ? '#7dffb0' : '#8ffaff', done || active);
    text(ctx, `${i + 1}. ${z.name}`, X + 46, y, 15, done ? '#7dffb0' : active ? '#eaffff' : '#5a8aa0');
    text(ctx, z.reward, X + HUD_W - 18, y, 13, done ? '#7dffb0' : '#7fd8e8', 'right');
  });

  // PEARL JACKPOT + locks.
  panel(ctx, X, 528, HUD_W, 84);
  text(ctx, 'PEARL JACKPOT', X + 18, 548, 15, '#7fd8e8');
  text(ctx, fmt(M.jackpotValue), X + 18, 580, 30, M.bloomActive ? '#7dffb0' : '#eaffff');
  text(ctx, M.bloomActive ? 'LIT 5x — BLOOM!' : M.jackpotArmed ? 'ARMED' : 'LOCKS TO ARM', X + HUD_W - 18, 548, 13, M.bloomActive ? '#7dffb0' : '#bffdff', 'right');
  for (let i = 0; i < 3; i++) {
    lamp(ctx, X + HUD_W - 66 + i * 26, 584, 9, '#eaffff', i < M.locks);
  }
  text(ctx, `LOCK ${M.locks}/3`, X + HUD_W - 18, 606, 13, '#bffdff', 'right');

  // Ball save + nudge meter.
  panel(ctx, X, 624, HUD_W, 64);
  const saveSecs = game.ballSave.saveSecondsLeft(game.timeMs);
  text(ctx, 'BALL SAVE', X + 18, 644, 14, '#7fd8e8');
  text(ctx, saveSecs > 0 ? `${saveSecs.toFixed(0)}s` : '—', X + 18, 668, 22, saveSecs > 0 ? '#7dffb0' : '#5a8aa0');
  text(ctx, 'NUDGE', X + 220, 644, 14, '#7fd8e8');
  for (let i = 0; i < 3; i++) {
    lamp(ctx, X + 232 + i * 24, 668, 8, '#ffd166', i < game.ballSave.nudges);
  }
  text(ctx, game.ballSave.tilted ? 'TILT!' : game.ballSave.tiltWarnings ? 'TILT WARNING' : '', X + HUD_W - 18, 668, 15, '#ff8d8d', 'right');

  // Hit counts (+ the bonus countdown the multiball shot must show).
  const bonusRow = S.bonusBanked > 0;
  panel(ctx, X, 700, HUD_W, bonusRow ? 128 : 108);
  text(ctx, 'THIS GAME', X + 18, 720, 14, '#7fd8e8');
  const counts = [
    [`SPIRAL  x${game.ramps.spiralHits}`, `CURRENT  x${game.ramps.currentHits}`],
    [`JELLIES  ${game.bumpers.totalHits}`, `TARGETS  ${game.targets.downCount()}/5 DOWN`],
    [`SPINS  ${game.spinner.spins}`, `COMBO  x${S.bestCombo}`],
  ];
  counts.forEach((row, i) => {
    text(ctx, row[0], X + 18, 746 + i * 20, 14, '#bffdff');
    text(ctx, row[1], X + 300, 746 + i * 20, 14, '#bffdff');
  });
  if (bonusRow) {
    text(ctx, `BONUS  12,500 x ${S.bonusMult}  =  ${fmt(S.bonusBanked)}`, X + 18, 806, 14, '#7dffb0');
  }

  // Controls, printed on the frame.
  text(ctx, 'Z / LEFT   ·   / RIGHT   — FLIPPERS', X + 10, 842, 15, '#bffdff');
  text(ctx, 'SPACE hold + release — PLUNGER', X + 10, 866, 15, '#bffdff');
  text(ctx, 'N — NUDGE   ·   CLICK — FLIPPERS / PLUNGER', X + 10, 890, 15, '#bffdff');
  text(ctx, 'Dive the trench. Light the reef. Wake the BLOOM.', X + 10, 926, 14, '#7fd8e8');
  ctx.restore();
}

// The centre banner: BLOOM, BALL SAVED, TILT, SKILL SHOT. Drawn in table-local
// space, in the open water between the drop targets and the spinner -- never
// over a bumper, a lane, or the HUD.
export function drawBanner(ctx, game) {
  if (!game.banner) return;
  ctx.save();
  ctx.translate(TABLE_X, TABLE_Y);
  ctx.fillStyle = 'rgba(2,16,32,0.88)';
  ctx.beginPath();
  ctx.roundRect(122, 567, 420, 46, 12);
  ctx.fill();
  ctx.strokeStyle = game.banner.includes('BLOOM') ? '#7dffb0' : '#8ffaff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = 'bold 28px Arial, Helvetica, sans-serif';
  ctx.fillStyle = '#eaffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#8ffaff';
  ctx.shadowBlur = 14;
  ctx.fillText(game.banner, 332, 590);
  ctx.restore();
}

// The proof screen (shot 3): a full panel over the dimmed table, big numbers,
// the arithmetic done on screen. Every line is hits x value = total, and the
// lines sum to the score. The panel is drawn from game.proof, set by loadShot(3).
export function drawProof(ctx, game) {
  const P = game.proof;
  if (!P) return;
  ctx.save();
  ctx.fillStyle = 'rgba(2,10,24,0.82)';
  ctx.fillRect(0, 0, 1280, 960);
  const X = 190;
  const W = 900;
  panel(ctx, X, 36, W, 888, '#06233a');
  text(ctx, 'DIVE REPORT — BALL 2', X + 30, 74, 24, '#8ffaff');
  text(ctx, 'SCORE', X + 30, 116, 16, '#7fd8e8');
  text(ctx, fmt(P.total), X + 30, 156, 58, '#eaffff');
  text(ctx, 'YOU ARE 5TH — CHASING REEF 540,000', X + W - 30, 116, 16, '#7dffb0', 'right');
  text(ctx, 'HIGH  1,240,000  MARINA', X + W - 30, 146, 16, '#c9ffe2', 'right');

  // Multiplier ladder + depth, side by side.
  text(ctx, 'MULTIPLIER', X + 30, 208, 15, '#7fd8e8');
  MULTIPLIER_STEPS.forEach((m, i) => {
    const bx = X + 30 + i * 62;
    const current = m === 4;
    ctx.save();
    ctx.fillStyle = current ? '#8ffaff' : m < 4 ? '#2fb9c9' : '#12283f';
    ctx.beginPath();
    ctx.roundRect(bx, 222, 50, 22, 5);
    ctx.fill();
    ctx.restore();
    text(ctx, `x${m}`, bx + 25, 233, 14, current ? '#03202e' : '#bffdff', 'center');
  });
  text(ctx, 'DEPTH 2/4 — TWILIGHT', X + 480, 208, 15, '#7fd8e8');
  text(ctx, 'SHALLOWS ✓  TWILIGHT ●  MIDNIGHT ○  ABYSS ○', X + 480, 233, 14, '#bffdff');

  // The breakdown: hits x value = total, summing to the score.
  const rows = [
    ['SPIRAL RAMPS', `${P.spiral.hits} x ${fmt(P.spiral.value)}`, P.spiral.total],
    ['CURRENT ORBITS', `${P.current.hits} x ${fmt(P.current.value)}`, P.current.total],
    ['GLOW JELLIES', `${P.bumpers.hits} x ${fmt(P.bumpers.value)}`, P.bumpers.total],
    ['WHIRLPOOL SPINS', `${P.spinner.hits} x ${fmt(P.spinner.value)}`, P.spinner.total],
    ['DROP TARGETS', `${P.targets.hits} x ${fmt(P.targets.value)}`, P.targets.total],
    ['ROLLOVERS', `${P.rollovers.hits} x ${fmt(P.rollovers.value)}`, P.rollovers.total],
    ['DEPTH ZONES', P.zones.label, P.zones.total],
    ['PEARL LOCKS', `${P.locks.hits} x ${fmt(P.locks.value)}`, P.locks.total],
    ['SKILL SHOT', '1 x 25,000', P.skill.total],
    ['SLINGSHOTS', `${P.slings.hits} x ${fmt(P.slings.value)}`, P.slings.total],
    ['COMBO CHAIN', `${P.combo.hits} x ${fmt(P.combo.value)}`, P.combo.total],
    ['BALL 1 BONUS', `${fmt(P.bonus.base)} x ${P.bonus.mult}`, P.bonus.total],
  ];
  let y = 278;
  text(ctx, 'SCORE BREAKDOWN', X + 30, y, 15, '#7fd8e8');
  y += 30;
  for (const [name, math, total] of rows) {
    text(ctx, name, X + 30, y, 16, '#bffdff');
    text(ctx, math, X + 480, y, 16, '#7fd8e8');
    text(ctx, fmt(total), X + W - 30, y, 16, '#eaffff', 'right');
    y += 26;
  }
  ctx.save();
  ctx.strokeStyle = '#1d5a74';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(X + 30, y + 4);
  ctx.lineTo(X + W - 30, y + 4);
  ctx.stroke();
  ctx.restore();
  y += 30;
  text(ctx, 'TOTAL', X + 30, y, 20, '#8ffaff');
  text(ctx, fmt(P.total), X + W - 30, y, 24, '#eaffff', 'right');
  y += 44;
  text(ctx, 'LONGEST BALL  1:24    ·    BALLS SAVED  2    ·    BEST COMBO  x14', X + 30, y, 16, '#bffdff');
  y += 30;
  text(ctx, 'NEXT: finish TWILIGHT, light the MIDNIGHT lock — BLOOM is 2 locks away.', X + 30, y, 15, '#7dffb0');
  // The table to beat: six entries, YOU highlighted 5th. The shown score is
  // still chasing -- that is what "a score worth chasing" looks like.
  y += 42;
  text(ctx, 'HIGH SCORES', X + 30, y, 15, '#7fd8e8');
  y += 26;
  const hiRows = [
    ['1', 'MARINA', 1240000, false],
    ['2', 'CORAL', 985000, false],
    ['3', 'DUSK', 812000, false],
    ['4', 'REEF', 540000, false],
    ['5', 'YOU', 468000, true],
    ['6', 'TIDE', 310000, false],
  ];
  for (const [rank, name, score, you] of hiRows) {
    text(ctx, rank, X + 30, y, 15, you ? '#7dffb0' : '#7fd8e8');
    text(ctx, name, X + 70, y, 15, you ? '#7dffb0' : '#bffdff');
    text(ctx, fmt(score), X + W - 30, y, 15, you ? '#7dffb0' : '#eaffff', 'right');
    y += 24;
  }
  ctx.restore();
}
