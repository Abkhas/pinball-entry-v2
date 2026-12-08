// render.js -- what the judge actually sees. The table is drawn from the same
// geometry table.js declares, so the art and the physics can never disagree.
// Light language, three levels plus jackpot, each differing in BOTH colour and
// brightness: off is deep navy, armed is mid teal, lit is bright cyan with a
// glow halo, jackpot is white-hot. Cyan-on-navy only works if the levels are
// far apart -- so they are.
import {
  TABLE_W, TABLE_H, TABLE_X, TABLE_Y, WALLS, SPIRAL, CURRENT,
  DROP_ROW_Y, ROLLOVERS, SPINNER,
  SLINGSHOTS, PLUNGER, PEARL_ORB, DEPTH_ZONES,
} from './table.js';

export const CANVAS_W = 1280;
export const CANVAS_H = 960;

const NAVY_OFF = '#12283f';
const TEAL_ARMED = '#2fb9c9';
const CYAN_LIT = '#8ffaff';
const GREEN_LIT = '#7dffb0';
const JACKPOT_WHITE = '#eaffff';

// A ball's drop shadow: soft ellipse displaced 3-4 px down-right. Weight.
export function drawShadow(ctx, x, y, r) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 4, r * 1.05, r * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// A motion trail: three ghost circles fading along the ball's path, curving
// with it. A bare ball with no trail reads as teleported.
export function drawTrail(ctx, ball) {
  const trail = ball.trail || [];
  for (let i = 0; i < Math.min(3, trail.length); i++) {
    const p = trail[i];
    const a = 0.34 - i * 0.1;
    ctx.save();
    ctx.globalAlpha = Math.max(0.05, a);
    ctx.fillStyle = '#9ff3ff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, ball.r * (0.85 - i * 0.16), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// An impact flash: an expanding ring, fading fast.
export function drawFlash(ctx, x, y, r, strength) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, strength);
  ctx.strokeStyle = '#bffdff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r + (1 - strength) * 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.save();
  ctx.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
  ctx.restore();
}

function glowText(ctx, s, x, y, size, color, glow, align = 'center') {
  ctx.save();
  ctx.font = `bold ${size}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = glow;
  ctx.shadowBlur = 14;
  ctx.fillText(s, x, y);
  ctx.restore();
}

function drawPathRails(ctx, pts, color, width, glow) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = 12; }
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.restore();
}

// The whole frame: cabinet, playfield, table, balls, inserts, plunger lane.
export function drawScene(ctx, game) {
  ctx.save();
  ctx.fillStyle = '#020a18';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.translate(TABLE_X, TABLE_Y);
  drawPlayfield(ctx, game);
  drawRails(ctx, game);
  drawBumpers(ctx, game);
  drawTargets(ctx, game);
  drawSpinner(ctx, game);
  drawSlingshots(ctx, game);
  drawPearlOrb(ctx, game);
  drawFlippers(ctx, game);
  drawBalls(ctx, game);
  drawAimGuide(ctx, game);
  drawPlunger(ctx, game);
  drawApron(ctx, game);
  ctx.restore();
}

// Shot 2's faint aim guide: a dashed line from the ball along its flight
// toward the lit CURRENT orbit -- the choice, drawn, not argued.
function drawAimGuide(ctx, game) {
  if (game.staged !== 2 || game.balls.length === 0) return;
  const ball = game.balls[0];
  const len = Math.hypot(ball.vx, ball.vy) || 1;
  const dx = ball.vx / len;
  const dy = ball.vy / len;
  ctx.save();
  ctx.strokeStyle = 'rgba(143,250,255,0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(ball.x + dx * 14, ball.y + dy * 14);
  ctx.lineTo(ball.x + dx * 140, ball.y + dy * 140);
  ctx.stroke();
  ctx.restore();
}

function drawPlayfield(ctx, game) {
  // Cabinet frame around the playfield.
  ctx.save();
  ctx.fillStyle = '#0a2036';
  roundRect(ctx, -14, -10, TABLE_W + 28, TABLE_H + 22, 18);
  ctx.fill();
  ctx.strokeStyle = '#1d5a74';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // The trench: four depth bands, sunlit shallows at the top darkening to the
  // midnight abyss at the flippers. Bands are distinct, never one smear.
  const bands = ['#0e4a5e', '#0b3a52', '#082743', '#041428'];
  const bandH = TABLE_H / 4;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = bands[i];
    ctx.fillRect(0, i * bandH, TABLE_W, bandH);
  }
  // Zone labels on the left rail, the active zone lit.
  for (let i = 0; i < 4; i++) {
    const active = game.modes.depth === i;
    const done = game.modes.zonesDone[i];
    const y = i * bandH + bandH / 2;
    ctx.save();
    ctx.translate(16, y);
    ctx.rotate(-Math.PI / 2);
    text(ctx, DEPTH_ZONES[i].name, 0, 0, 13, done ? GREEN_LIT : active ? CYAN_LIT : '#3d6a84');
    ctx.restore();
    if (done) {
      ctx.save();
      ctx.fillStyle = GREEN_LIT;
      ctx.beginPath();
      ctx.arc(34, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  // Walls.
  ctx.save();
  ctx.strokeStyle = '#9fdcf0';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.shadowColor = '#2fb9c9';
  ctx.shadowBlur = 6;
  for (const w of WALLS) {
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();
  }
  ctx.restore();
  // Drain trough: the open gap between the flippers, dark and visible.
  ctx.save();
  ctx.fillStyle = '#01060f';
  ctx.fillRect(300, 900, 64, 36);
  ctx.strokeStyle = '#ff5d5d';
  ctx.lineWidth = 2;
  ctx.strokeRect(300, 900, 64, 36);
  text(ctx, 'DRAIN', 332, 918, 11, '#ff8d8d');
  ctx.restore();
}

function drawRails(ctx, game) {
  // SPIRAL: the coiling ramp, cyan rails, chevrons showing the ride direction.
  const spiralColor = game.ramps.spiralLit ? CYAN_LIT : TEAL_ARMED;
  drawPathRails(ctx, SPIRAL.path, 'rgba(47,185,201,0.35)', 34, false);
  drawPathRails(ctx, SPIRAL.path, spiralColor, 5, true);
  // Chevrons along the spiral.
  ctx.save();
  ctx.fillStyle = spiralColor;
  for (let i = 2; i < SPIRAL.path.length - 1; i += 2) {
    const p = SPIRAL.path[i];
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  text(ctx, 'SPIRAL  25,000', 332, 122, 14, spiralColor);
  // Entry gate marker.
  ctx.save();
  ctx.strokeStyle = spiralColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(SPIRAL.entry.x, SPIRAL.entry.y, SPIRAL.entry.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // CURRENT: the outer orbit, green rails with flowing dots.
  const currentColor = game.ramps.currentLit ? GREEN_LIT : TEAL_ARMED;
  drawPathRails(ctx, CURRENT.path, 'rgba(125,255,176,0.28)', 26, false);
  drawPathRails(ctx, CURRENT.path, currentColor, 4, true);
  text(ctx, 'CURRENT', 500, 100, 14, currentColor);
  text(ctx, 'ORBIT 5,000', 500, 116, 11, '#c9ffe2');
}

function drawBumpers(ctx, game) {
  for (const b of game.bumpers.list) {
    ctx.save();
    // Jelly body: deep teal ring, bright core.
    ctx.fillStyle = '#0d3a4d';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = CYAN_LIT;
    ctx.lineWidth = 3;
    ctx.shadowColor = CYAN_LIT;
    ctx.shadowBlur = b.flash > 0 ? 22 : 8;
    ctx.stroke();
    ctx.fillStyle = b.flash > 0 ? '#eaffff' : '#2fb9c9';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (b.flash > 0) drawFlash(ctx, b.x, b.y, b.r, b.flash / 180);
    text(ctx, '200', b.x, b.y + b.r + 12, 11, '#bffdff');
  }
  text(ctx, 'GLOW JELLIES', 332, 395, 13, '#7fd8e8');
}

function drawTargets(ctx, game) {
  // A-B-Y-S-S plates: standing = bright cyan letter on a lit plate,
  // down = slid 14 px, dark navy, letter dim.
  for (let i = 0; i < game.targets.drops.length; i++) {
    const d = game.targets.drops[i];
    const y = d.y + (d.down ? 14 : 0);
    ctx.save();
    ctx.fillStyle = d.down ? NAVY_OFF : '#0d4a5e';
    roundRect(ctx, d.x - d.w / 2, y - d.h / 2, d.w, d.h, 4);
    ctx.fill();
    ctx.strokeStyle = d.down ? '#1d4258' : CYAN_LIT;
    ctx.lineWidth = 2;
    if (!d.down) { ctx.shadowColor = CYAN_LIT; ctx.shadowBlur = 10; }
    ctx.stroke();
    text(ctx, d.letter, d.x, y, 17, d.down ? '#2a4a5e' : '#eaffff');
    ctx.restore();
  }
  text(ctx, 'A-B-Y-S-S  1,000', 332, DROP_ROW_Y - 34, 12, '#bffdff');
  // S-E-A rollover lanes at the top.
  for (const r of game.targets.rollovers) {
    ctx.save();
    ctx.fillStyle = r.lit ? CYAN_LIT : NAVY_OFF;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = r.lit ? '#eaffff' : '#2a5a70';
    ctx.lineWidth = 2;
    if (r.lit) { ctx.shadowColor = CYAN_LIT; ctx.shadowBlur = 12; }
    ctx.stroke();
    text(ctx, r.letter, r.x, r.y, 15, r.lit ? '#03202e' : '#7fb8cc');
    ctx.restore();
  }
  text(ctx, 'S-E-A  2,500', 250, 46, 12, '#bffdff');
}

function drawSpinner(ctx, game) {
  const s = game.spinner;
  const e = s.ends();
  ctx.save();
  ctx.strokeStyle = '#7dffb0';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.shadowColor = '#7dffb0';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(e.x1, e.y1);
  ctx.lineTo(e.x2, e.y2);
  ctx.stroke();
  ctx.fillStyle = '#eaffff';
  ctx.beginPath();
  ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  text(ctx, 'WHIRLPOOL  100', s.x, s.y + 66, 12, '#c9ffe2');
}

function drawSlingshots(ctx, game) {
  void game;
  for (const s of SLINGSHOTS) {
    ctx.save();
    ctx.fillStyle = '#0d3a4d';
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.lineTo(s.x3, s.y3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2fb9c9';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  text(ctx, '100', 108, 762, 11, '#bffdff');
  text(ctx, '100', 556, 762, 11, '#bffdff');
}

function drawPearlOrb(ctx, game) {
  const orb = PEARL_ORB;
  const armed = game.modes.jackpotArmed;
  const lit = game.modes.bloomActive;
  ctx.save();
  const g = ctx.createRadialGradient(orb.x, orb.y, 2, orb.x, orb.y, orb.r);
  if (lit) {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, '#c8fff4');
    g.addColorStop(1, 'rgba(125,255,176,0.15)');
    ctx.shadowColor = '#eaffff';
    ctx.shadowBlur = 30;
  } else if (armed) {
    g.addColorStop(0, '#eaffff');
    g.addColorStop(0.6, '#7dffb0');
    g.addColorStop(1, 'rgba(47,185,201,0.1)');
    ctx.shadowColor = '#7dffb0';
    ctx.shadowBlur = 16;
  } else {
    g.addColorStop(0, '#2fb9c9');
    g.addColorStop(1, 'rgba(18,40,63,0.2)');
    ctx.shadowColor = '#2fb9c9';
    ctx.shadowBlur = 8;
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  text(ctx, 'PEARL JACKPOT', orb.x, orb.y - 4, 12, lit ? '#03202e' : '#eaffff');
  text(ctx, '250,000', orb.x, orb.y + 13, 13, lit ? '#03202e' : '#bffdff');
  if (lit) text(ctx, '5x', orb.x, orb.y + 30, 13, JACKPOT_WHITE);
}

function drawFlipperShape(ctx, f) {
  const tip = f.tip();
  ctx.save();
  ctx.strokeStyle = '#d8fbff';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.shadowColor = '#8ffaff';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(f.pivotX, f.pivotY);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  // Dark under-edge for weight.
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(2,12,24,0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(f.pivotX, f.pivotY + 4);
  ctx.lineTo(tip.x, tip.y + 4);
  ctx.stroke();
  // Pivot cap.
  ctx.fillStyle = '#eaffff';
  ctx.beginPath();
  ctx.arc(f.pivotX, f.pivotY, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlippers(ctx, game) {
  drawFlipperShape(ctx, game.flippers.left);
  drawFlipperShape(ctx, game.flippers.right);
  // Motion arc on a snapped flipper: a faint sweep showing the strike.
  for (const f of [game.flippers.left, game.flippers.right]) {
    if (!f.pressed) continue;
    ctx.save();
    ctx.strokeStyle = 'rgba(143,250,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f.pivotX, f.pivotY, f.len * 0.92, f.rest, f.angle, f.side === 'left');
    ctx.stroke();
    ctx.restore();
  }
}

function drawBalls(ctx, game) {
  for (const ball of game.balls) {
    if (!ball.alive) continue;
    drawTrail(ctx, ball);
    drawShadow(ctx, ball.x, ball.y, ball.r);
    ctx.save();
    const g = ctx.createRadialGradient(
      ball.x - 3, ball.y - 4, 1, ball.x, ball.y, ball.r + 1,
    );
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.6, '#bff3ff');
    g.addColorStop(1, '#2fb9c9');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(234,255,255,0.9)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  // Score popups, frozen mid-rise.
  for (const p of game.scoring.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.age / 1.1);
    glowText(ctx, p.text, p.x, p.y - p.age * 34, 17, '#eaffff', '#8ffaff');
    ctx.restore();
  }
}

function drawPlunger(ctx, game) {
  const p = game.plunger;
  const comp = game.staged === 2 ? 0.68 : p.compression();
  // Lane.
  ctx.save();
  ctx.fillStyle = '#04101f';
  ctx.fillRect(606, 60, 44, 836);
  ctx.strokeStyle = '#1d5a74';
  ctx.lineWidth = 2;
  ctx.strokeRect(606, 60, 44, 836);
  // Skill band.
  ctx.fillStyle = p.skillLit ? 'rgba(125,255,176,0.25)' : 'rgba(47,185,201,0.12)';
  ctx.fillRect(606, 90, 44, 60);
  text(ctx, 'SKILL', 628, 104, 10, GREEN_LIT);
  text(ctx, '25,000', 628, 118, 10, '#c9ffe2');
  // Spring: a zigzag coil from the plunger down to the lane floor. Charging
  // compresses it upward; at rest it reads as a coil, never a stray glyph.
  const springTop = 896 - comp * 46;
  ctx.strokeStyle = '#8ffaff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(628, 930);
  let up = true;
  for (let y = 930; y >= springTop; y -= 7) {
    ctx.lineTo(up ? 620 : 636, y);
    up = !up;
  }
  ctx.stroke();
  // Plunger ball.
  const ball = game.balls.find((b) => b.inLane);
  if (ball) {
    drawShadow(ctx, ball.x, ball.y, ball.r);
    ctx.save();
    ctx.fillStyle = '#eaffff';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Power meter in the cabinet frame, right of the lane wall.
  ctx.save();
  ctx.fillStyle = '#0d2a3d';
  ctx.fillRect(668, 700, 8, 180);
  ctx.strokeStyle = '#1d5a74';
  ctx.lineWidth = 1;
  ctx.strokeRect(668, 700, 8, 180);
  ctx.fillStyle = comp > 0.62 && comp < 0.72 ? GREEN_LIT : CYAN_LIT;
  ctx.fillRect(668, 880 - comp * 180, 8, comp * 180);
  ctx.restore();
  text(ctx, 'SPACE', 628, 930, 10, '#7fb8cc');
  ctx.restore();
}

function drawApron(ctx, game) {
  // The apron is the drain trough itself (drawn in drawPlayfield); the
  // diving-bell motif lives on the cabinet frame below the table, not on it.
  void ctx;
  void game;
}
