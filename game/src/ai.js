// Ember Kick — AI: teammates support, opponents press, keepers guard.
// One job: decide where every non-human player runs and when they kick.

import { PHYSICS, PITCH, TEAMS } from './config.js';
import { dist, passBall, shootBall, stepPlayer, trappingPlayer } from './physics.js';
import { formationSpot } from './world.js';

function attackDir(teamKey) {
  return teamKey === 'foxes' ? 1 : -1;
}

function goalX(teamKey) {
  // The x of the goal a team attacks.
  return teamKey === 'foxes' ? PITCH.right : PITCH.left;
}

/** Where a goalkeeper stands: on the line, tracking the ball's height. */
export function keeperTarget(world, keeper) {
  const b = world.ball;
  const lineX = keeper.team === 'foxes' ? PITCH.left + 14 : PITCH.right - 14;
  // Cut the angle: when an opposing carrier is very close, step a little
  // off the line toward them — never far enough to leave the goal open.
  const ownGoalX = keeper.team === 'foxes' ? PITCH.left : PITCH.right;
  const out = keeper.team === 'foxes' ? 1 : -1;
  if (b.possessor && b.possessor.team !== keeper.team && Math.abs(b.x - ownGoalX) < 140) {
    return { x: lineX + out * 40, y: b.y };
  }
  const ballNear = Math.abs(b.x - lineX) < 260;
  const y = PITCH.midY + (b.y - PITCH.midY) * (ballNear ? 0.55 : 0.25);
  return { x: lineX, y };
}

/** Decide one AI player's target point for this frame. */
export function aiTarget(world, p) {
  const b = world.ball;
  const dir = attackDir(p.team);
  const teamHasBall = b.lastTouch === p.team;
  const iTrap = trappingPlayer(world) === p;

  if (p.keeper) return keeperTarget(world, p);

  if (iTrap) {
    // With the ball: drive at the goal, veering away from the nearest foe.
    const gx = goalX(p.team);
    let tx = gx;
    let ty = PITCH.midY;
    let nearestFoe = null;
    let nearestD = Infinity;
    for (const q of world.players) {
      if (q.team === p.team) continue;
      const d = dist(p.x, p.y, q.x, q.y);
      if (d < nearestD) {
        nearestD = d;
        nearestFoe = q;
      }
    }
    if (nearestFoe && nearestD < 90) {
      // Sidestep the presser instead of running straight into them.
      ty += (p.y < nearestFoe.y ? -1 : 1) * 110;
      tx = p.x + dir * 200;
    }
    return { x: tx, y: ty };
  }

  if (teamHasBall) {
    // Support: hold a lane ahead of the ball carrier.
    const spot = formationSpot(p.team === 'foxes' ? TEAMS.foxes : TEAMS.herons, p.slot, b.x);
    return { x: spot.x + dir * 90, y: spot.y * 0.7 + b.y * 0.3 };
  }

  // Defending: the nearest outfielder presses the ball, the rest goal-side.
  let presser = null;
  let pressD = Infinity;
  for (const q of world.players) {
    if (q.team !== p.team || q.keeper) continue;
    const d = dist(q.x, q.y, b.x, b.y);
    if (d < pressD) {
      pressD = d;
      presser = q;
    }
  }
  if (presser === p) return { x: b.x, y: b.y };
  const spot = formationSpot(p.team === 'foxes' ? TEAMS.foxes : TEAMS.herons, p.slot, b.x);
  const ownGoalX = p.team === 'foxes' ? PITCH.left : PITCH.right;
  return { x: (spot.x + ownGoalX) / 2 + (b.x - spot.x) * 0.2, y: spot.y * 0.6 + b.y * 0.4 };
}

/** Decide whether an AI ball-carrier kicks, and what kind of kick. */
export function aiKick(world, p) {
  if (p.kickCooldown > 0) return;
  if (p.keeper) {
    // Distribute at once: a keeper must never hold the ball on the line.
    const upfield = { x: p.x + attackDir(p.team) * 320, y: PITCH.midY + (Math.random() - 0.5) * 240 };
    passBall(world, p, upfield.x, upfield.y);
    return;
  }
  const b = world.ball;
  const gx = goalX(p.team);
  const dGoal = Math.abs(gx - b.x);
  const shootingLane =
    Math.abs(b.y - PITCH.midY) < PITCH.goalMouth * 0.9 || dGoal < 260;

  if (dGoal < 380 && shootingLane) {
    shootBall(world, p, 0.4 + Math.random() * 0.4);
    return;
  }
  // Pressed hard in our own half: clear it upfield to a teammate.
  let nearestFoe = Infinity;
  for (const q of world.players) {
    if (q.team === p.team) continue;
    nearestFoe = Math.min(nearestFoe, dist(p.x, p.y, q.x, q.y));
  }
  if (nearestFoe < 70) {
    const upfield = { x: p.x + attackDir(p.team) * 300, y: PITCH.midY + (Math.random() - 0.5) * 200 };
    passBall(world, p, upfield.x, upfield.y);
  }
}

/** Run one AI frame for every player the human does not drive. */
export function stepAI(world, human, dt) {
  for (const p of world.players) {
    if (p === human) continue;
    if (p.kickCooldown > 0) p.kickCooldown -= dt;
    const t = aiTarget(world, p);
    // The ball-carrier sprints at the goal; a presser only sprints when it
    // is close enough to actually make the tackle, so a good run can beat
    // it; a keeper sprints when stepping out to cut the angle.
    const isCarrier = trappingPlayer(world) === p;
    const ballNear = dist(p.x, p.y, world.ball.x, world.ball.y) < 50;
    const ownGoalX = p.team === 'foxes' ? PITCH.left : PITCH.right;
    const rushing =
      p.keeper &&
      world.ball.possessor &&
      world.ball.possessor.team !== p.team &&
      Math.abs(world.ball.x - ownGoalX) < 140;
    const sprint = p.keeper ? rushing : isCarrier || ballNear;
    stepPlayer(world, p, t.x, t.y, sprint, dt);
    if (trappingPlayer(world) === p) aiKick(world, p);
  }
}
