// Ember Kick — physics: ball flight, boards, goals, and kicking.
// One job: move the ball and the players, and decide what a kick does.

import { PHYSICS, PITCH } from './config.js';
import { awardGoal, logEvent } from './world.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Move the ball one step: friction, boards, keeper saves, and the goals. */
export function stepBall(world, dt) {
  const b = world.ball;
  const damp = Math.exp(-PHYSICS.ballFriction * dt);
  b.vx *= damp;
  b.vy *= damp;
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > PHYSICS.ballMaxSpeed) {
    b.vx = (b.vx / speed) * PHYSICS.ballMaxSpeed;
    b.vy = (b.vy / speed) * PHYSICS.ballMaxSpeed;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;

  // A fast ball on a keeper is saved, not scored through them: deflect it
  // out of the goalmouth and let the rebound go loose. The deflect is
  // deliberately slower than the save threshold, or the same frame would
  // save the rebound again and again.
  if (world.phase === 'play' && speed > 300) {
    for (const p of world.players) {
      if (!p.keeper) continue;
      if (dist(p.x, p.y, b.x, b.y) <= PHYSICS.playerRadius + PHYSICS.ballRadius + 4) {
        const away = p.team === 'foxes' ? 1 : -1;
        const up = b.y < PITCH.midY ? -1 : 1;
        b.vx = away * 190;
        b.vy = up * 150;
        b.possessor = null;
        b.tackleBy = null;
        b.tackleT = 0;
        world.shotFlash = 0.7;
        logEvent(world, 'save', `${p.team} keeper`);
        return;
      }
    }
  }

  const r = PHYSICS.ballRadius;
  const mouthTop = PITCH.midY - PITCH.goalMouth / 2;
  const mouthBottom = PITCH.midY + PITCH.goalMouth / 2;
  const inMouth = b.y > mouthTop && b.y < mouthBottom;

  // Top and bottom boards always bounce.
  if (b.y < PITCH.top + r) {
    b.y = PITCH.top + r;
    b.vy = Math.abs(b.vy) * PHYSICS.ballBounce;
  } else if (b.y > PITCH.bottom - r) {
    b.y = PITCH.bottom - r;
    b.vy = -Math.abs(b.vy) * PHYSICS.ballBounce;
  }

  // Goals only count while the match is live: without this guard the ball
  // sitting in the net re-awards the same goal every frame. A goal is the
  // ball's centre crossing the line inside the mouth — dribbling it over
  // counts exactly like a shot, so no velocity test is made.
  if (world.phase === 'play') {
    if (b.x <= PITCH.left + r) {
      if (inMouth) {
        awardGoal(world, 'herons');
        return;
      }
      b.x = PITCH.left + r;
      b.vx = Math.abs(b.vx) * PHYSICS.ballBounce;
    } else if (b.x >= PITCH.right - r) {
      if (inMouth) {
        awardGoal(world, 'foxes');
        return;
      }
      b.x = PITCH.right - r;
      b.vx = -Math.abs(b.vx) * PHYSICS.ballBounce;
    }
  } else {
    if (b.x < PITCH.left + r) {
      b.x = PITCH.left + r;
      b.vx = Math.abs(b.vx) * PHYSICS.ballBounce;
    } else if (b.x > PITCH.right - r) {
      b.x = PITCH.right - r;
      b.vx = -Math.abs(b.vx) * PHYSICS.ballBounce;
    }
  }
}

/** Move one player toward a target point, honouring stamina. */
export function stepPlayer(world, p, tx, ty, sprint, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  let speed = PHYSICS.playerSpeed;
  let sprinting = false;
  if (sprint && p.stamina > 0 && d > 4) {
    speed = PHYSICS.sprintSpeed;
    sprinting = true;
    p.stamina = Math.max(0, p.stamina - PHYSICS.sprintDrainPerSec * dt);
  } else {
    p.stamina = Math.min(PHYSICS.staminaMax, p.stamina + PHYSICS.staminaRegenPerSec * dt);
  }
  if (p.stamina < PHYSICS.tiredBelow) speed = Math.min(speed, PHYSICS.tiredSpeed);
  if (d > 2) {
    const step = Math.min(d, speed * dt);
    p.x += (dx / d) * step;
    p.y += (dy / d) * step;
    p.facing = dx >= 0 ? 1 : -1;
    p.mx = dx / d;
    p.my = dy / d;
  }
  p.vx = sprinting ? 1 : 0;
  // Keep players on the pitch (keepers may step a little into their net).
  const margin = p.keeper ? PITCH.goalDepth : 0;
  p.x = clamp(p.x, PITCH.left - margin, PITCH.right + margin);
  p.y = clamp(p.y, PITCH.top, PITCH.bottom);
}

/** Who has the ball right now: the possessor, or nobody while it is loose. */
export function trappingPlayer(world) {
  return world.ball.possessor;
}

/** Kick the ball from a player toward a point, with a given speed. */
export function kickBall(world, from, tx, ty, speed) {
  const dx = tx - from.x;
  const dy = ty - from.y;
  const d = Math.hypot(dx, dy) || 1;
  world.ball.vx = (dx / d) * speed;
  world.ball.vy = (dy / d) * speed;
  world.ball.lastTouch = from.team;
  world.ball.possessor = null;
  world.ball.tackleBy = null;
  world.ball.tackleT = 0;
  from.kickCooldown = PHYSICS.kickCooldownSec;
}

/** A pass: pick the teammate best aligned with the aim direction. */
export function passBall(world, from, aimX, aimY) {
  let best = null;
  let bestScore = -Infinity;
  const ax = aimX - from.x;
  const ay = aimY - from.y;
  const aLen = Math.hypot(ax, ay) || 1;
  for (const p of world.players) {
    if (p.team !== from.team || p === from) continue;
    const dx = p.x - from.x;
    const dy = p.y - from.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) continue;
    const align = (dx * ax + dy * ay) / (d * aLen); // 1 = straight at the aim
    const score = align * 2 - d / 500;
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  if (!best) return false;
  // Lead the receiver slightly so the ball arrives at their run.
  kickBall(world, from, best.x + best.vx * 0.3, best.y + best.vy * 0.3, PHYSICS.passSpeed);
  logEvent(world, 'pass', `${from.team} -> ${best.slot}`);
  return true;
}

/** A shot: at the goal the player's team attacks, with charge power. */
export function shootBall(world, from, charge) {
  const targetX = from.team === 'foxes' ? PITCH.right + 10 : PITCH.left - 10;
  // Aim at the far post from the shooter: high when low, low when high.
  const post = from.y < PITCH.midY ? 1 : -1;
  const targetY = PITCH.midY + post * PITCH.goalMouth * 0.26;
  const speed = PHYSICS.shotSpeed * (1 + 0.35 * charge);
  kickBall(world, from, targetX, targetY, speed);
  world.shotFlash = 0.7;
  logEvent(world, 'shot', `${from.team} charge=${charge.toFixed(2)}`);
}

/**
 * Possession: pickups, dribbling, and tackles.
 * A slow loose ball is picked up by the nearest player. The carrier keeps
 * it glued just ahead of their run until they pass, shoot, or an opponent
 * stays on them for a tackle window (0.4 s) and steals it. Without the
 * window, possession would flip every frame to whoever is nearest and no
 * attack could ever develop.
 */
const TACKLE_WINDOW_SEC = 0.8;

export function stepPossession(world, dt) {
  const b = world.ball;
  const speed = Math.hypot(b.vx, b.vy);

  if (!b.possessor) {
    if (speed > 260) return; // a fast ball is not picked up mid-flight
    let best = null;
    let bestD = Infinity;
    for (const p of world.players) {
      const d = dist(p.x, p.y, b.x, b.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best && bestD <= PHYSICS.trapRadius) {
      b.possessor = best;
      b.lastTouch = best.team;
    }
    return;
  }

  const carrier = b.possessor;
  // The ball rides just ahead of the carrier's run.
  const dirLen = Math.hypot(carrier.mx, carrier.my) || 1;
  const ox = (carrier.mx / dirLen) * (PHYSICS.playerRadius + PHYSICS.ballRadius + 2);
  const oy = (carrier.my / dirLen) * (PHYSICS.playerRadius + PHYSICS.ballRadius + 2);
  const wantX = carrier.x + (carrier.mx === 0 && carrier.my === 0 ? carrier.facing * (PHYSICS.playerRadius + PHYSICS.ballRadius + 2) : ox);
  const wantY = carrier.y + (carrier.mx === 0 && carrier.my === 0 ? 0 : oy);
  b.x += (wantX - b.x) * Math.min(1, dt * 16);
  b.y += (wantY - b.y) * Math.min(1, dt * 16);
  b.vx = 0;
  b.vy = 0;

  // Tackle: the nearest opponent on the carrier, held for a window.
  let foe = null;
  let foeD = Infinity;
  for (const p of world.players) {
    if (p.team === carrier.team) continue;
    const d = dist(p.x, p.y, carrier.x, carrier.y);
    if (d < foeD) {
      foeD = d;
      foe = p;
    }
  }
  if (foe && foeD <= PHYSICS.trapRadius + 6) {
    if (b.tackleBy === foe) {
      b.tackleT += dt;
      if (b.tackleT >= TACKLE_WINDOW_SEC) {
        b.possessor = foe;
        b.lastTouch = foe.team;
        b.tackleBy = null;
        b.tackleT = 0;
        logEvent(world, 'tackle', `${foe.team} steals from ${carrier.team}`);
      }
    } else {
      b.tackleBy = foe;
      b.tackleT = 0;
    }
  } else {
    b.tackleBy = null;
    b.tackleT = 0;
  }
}
