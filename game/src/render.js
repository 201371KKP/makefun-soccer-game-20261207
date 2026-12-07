// Ember Kick — render: the pitch, the players, the ball, the crowd and
// every screen. One job: draw the world exactly as it is, nothing more.

import { COLORS, PITCH, TEAMS, VIEW } from './config.js';
import { clockText, controlledPlayer } from './world.js';

function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// The crowd: fixed dots in the two stands, seeded by index so they never jump.
const CROWD = [];
for (let i = 0; i < 340; i++) {
  CROWD.push({
    x: 40 + hash01(i * 3 + 1) * (VIEW.width - 80),
    top: i % 2 === 0,
    row: Math.floor(hash01(i * 3 + 2) * 3),
    color: [COLORS.crowdA, COLORS.crowdB, COLORS.crowdC, COLORS.crowdD][Math.floor(hash01(i * 3 + 3) * 4)],
    phase: hash01(i * 5 + 7) * Math.PI * 2,
  });
}

function drawCrowd(ctx, world, now) {
  for (const c of CROWD) {
    const jump = world.goalFlash * 7 * Math.abs(Math.sin(now * 9 + c.phase));
    const murmur = world.shotFlash * 2 * Math.sin(now * 14 + c.phase);
    const y = c.top ? 26 + c.row * 18 - jump : 700 - c.row * 16 - jump;
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(c.x, y + murmur, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stand boards.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 0, VIEW.width, 8);
  ctx.fillRect(0, VIEW.height - 8, VIEW.width, 8);
}

function drawPitch(ctx) {
  // Striped grass.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.grassA : COLORS.grassB;
    const x0 = PITCH.left + ((PITCH.right - PITCH.left) / stripes) * i;
    ctx.fillRect(x0, PITCH.top, (PITCH.right - PITCH.left) / stripes + 1, PITCH.bottom - PITCH.top);
  }
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 3;
  // Boundary.
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.midX, PITCH.top);
  ctx.lineTo(PITCH.midX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.midX, PITCH.midY, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.line;
  ctx.beginPath();
  ctx.arc(PITCH.midX, PITCH.midY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes.
  for (const side of [-1, 1]) {
    const x0 = side === -1 ? PITCH.left : PITCH.right - 150;
    ctx.strokeRect(x0, PITCH.midY - 130, 150, 260);
    const x1 = side === -1 ? PITCH.left : PITCH.right - 60;
    ctx.strokeRect(x1, PITCH.midY - 70, 60, 140);
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(side === -1 ? PITCH.left + 105 : PITCH.right - 105, PITCH.midY, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy] of [
    [PITCH.left, PITCH.top],
    [PITCH.right, PITCH.top],
    [PITCH.left, PITCH.bottom],
    [PITCH.right, PITCH.bottom],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const mouthTop = PITCH.midY - PITCH.goalMouth / 2;
  const mouthBottom = PITCH.midY + PITCH.goalMouth / 2;
  for (const side of [-1, 1]) {
    const x0 = side === -1 ? PITCH.left - PITCH.goalDepth : PITCH.right;
    // Net: dark box with a mesh.
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.fillRect(x0, mouthTop, PITCH.goalDepth, PITCH.goalMouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x0 + (PITCH.goalDepth / 4) * i, mouthTop);
      ctx.lineTo(x0 + (PITCH.goalDepth / 4) * i, mouthBottom);
      ctx.stroke();
    }
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x0, mouthTop + (PITCH.goalMouth / 5) * i);
      ctx.lineTo(x0 + PITCH.goalDepth, mouthTop + (PITCH.goalMouth / 5) * i);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side === -1 ? PITCH.left : PITCH.right, mouthTop);
    ctx.lineTo(side === -1 ? PITCH.left : PITCH.right, mouthBottom);
    ctx.stroke();
  }
}

function drawPlayer(ctx, world, p, now) {
  const team = p.team === 'foxes' ? TEAMS.foxes : TEAMS.herons;
  const kit = p.keeper ? team.keeperKit : team.kit;
  const isControlled = controlledPlayer(world) === p;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 9, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled marker.
  if (isControlled && world.phase === 'play') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 20 + Math.sin(now * 6) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 30);
    ctx.lineTo(p.x - 6, p.y - 40);
    ctx.lineTo(p.x + 6, p.y - 40);
    ctx.closePath();
    ctx.fill();
  }
  // Body.
  ctx.fillStyle = kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.kitDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.facing * 10, p.y);
  ctx.stroke();
  // Shirt number.
  ctx.fillStyle = p.keeper ? '#1e293b' : '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.slot + 1), p.x, p.y + 0.5);
  // Stamina bar under the controlled player.
  if (isControlled && world.phase === 'play') {
    const w = 34;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(p.x - w / 2, p.y + 20, w, 5);
    ctx.fillStyle = p.stamina < 25 ? '#ef4444' : '#4ade80';
    ctx.fillRect(p.x - w / 2, p.y + 20, (w * p.stamina) / 100, 5);
  }
  // Shot charge bar above the controlled player.
  if (isControlled && world.charge > 0 && world.phase === 'play') {
    const w = 40;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - w / 2, p.y - 46, w, 6);
    ctx.fillStyle = world.charge > 0.66 ? '#ef4444' : COLORS.accent;
    ctx.fillRect(p.x - w / 2, p.y - 46, w * world.charge, 6);
  }
}

function drawBall(ctx, world) {
  const b = world.ball;
  ctx.fillStyle = COLORS.ballShadow;
  ctx.beginPath();
  ctx.ellipse(b.x + 3, b.y + 6, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.ball;
  ctx.beginPath();
  ctx.arc(b.x, b.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(b.x - 1.5, b.y - 1, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, world) {
  const w = 420;
  const x = (VIEW.width - w) / 2;
  const y = 10;
  ctx.fillStyle = COLORS.board;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 52, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.boardText;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${TEAMS.foxes.short}  ${world.score.foxes} — ${world.score.herons}  ${TEAMS.herons.short}`, VIEW.width / 2, y + 19);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#fbbf24';
  const phaseLabel =
    world.phase === 'title'
      ? 'KICK-OFF'
      : world.phase === 'fulltime'
        ? 'FULL TIME'
        : world.phase === 'goal'
          ? 'GOAL!'
          : world.phase === 'kickoff'
            ? 'KICK-OFF'
            : '2:00 MATCH';
  ctx.fillText(`${clockText(world)}  ·  ${phaseLabel}`, VIEW.width / 2, y + 42);
  // Team colour chips.
  ctx.fillStyle = TEAMS.foxes.kit;
  ctx.fillRect(x + 14, y + 10, 10, 32);
  ctx.fillStyle = TEAMS.herons.kit;
  ctx.fillRect(x + w - 24, y + 10, 10, 32);
}

function drawTitle(ctx, now) {
  ctx.fillStyle = 'rgba(5, 20, 12, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.title;
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillText('EMBER KICK', VIEW.width / 2, 250);
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Ember Foxes  vs  Harbor Herons  ·  4-a-side sunset soccer', VIEW.width / 2, 300);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Move: WASD / arrows    Sprint: Shift    Pass: X or click    Shoot: hold Space', VIEW.width / 2, 380);
  ctx.fillText('Two minutes on the clock. Most goals wins. The crowd loves a screamer.', VIEW.width / 2, 412);
  if (Math.sin(now * 4) > -0.2) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('Press Enter or click to kick off', VIEW.width / 2, 480);
  }
}

function drawGoalBanner(ctx, world) {
  const team = world.goalScorer === 'foxes' ? TEAMS.foxes : TEAMS.herons;
  const pop = 1 + 0.12 * Math.sin(world.phaseT * 10);
  ctx.save();
  ctx.translate(VIEW.width / 2, 300);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(5, 20, 12, 0.55)';
  ctx.beginPath();
  ctx.roundRect(-260, -58, 520, 116, 16);
  ctx.fill();
  ctx.fillStyle = COLORS.accent;
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('GOAL!', 0, -6);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${team.name}  ·  ${world.score.foxes} — ${world.score.herons}`, 0, 34);
  ctx.restore();
}

function drawFulltime(ctx, world) {
  ctx.fillStyle = 'rgba(5, 20, 12, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  const title =
    world.winner === 'foxes'
      ? 'FOXES WIN!'
      : world.winner === 'herons'
        ? 'HERONS WIN'
        : 'A DRAW';
  ctx.fillStyle = world.winner === 'foxes' ? COLORS.accent : '#f8fafc';
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText(title, VIEW.width / 2, 260);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`Ember Foxes ${world.score.foxes} — ${world.score.herons} Harbor Herons`, VIEW.width / 2, 330);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '20px system-ui, sans-serif';
  const line =
    world.winner === 'foxes'
      ? 'The sunset belongs to the Foxes. The Herons will want a rematch.'
      : world.winner === 'herons'
        ? 'The Herons sail home with the points. The Foxes were second best.'
        : 'Honours even at the sunset whistle. Nothing separates these two.';
  ctx.fillText(line, VIEW.width / 2, 385);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press R to play again', VIEW.width / 2, 460);
}

export function render(ctx, world, now) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawCrowd(ctx, world, now);
  drawPitch(ctx);
  drawGoals(ctx);
  for (const p of world.players) drawPlayer(ctx, world, p, now);
  drawBall(ctx, world);
  drawScoreboard(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, now);
  else if (world.phase === 'goal') drawGoalBanner(ctx, world);
  else if (world.phase === 'fulltime') drawFulltime(ctx, world);
  else if (world.phase === 'kickoff') {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('KICK-OFF', VIEW.width / 2, 180);
  }
}
