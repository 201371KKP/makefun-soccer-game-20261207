// Ember Kick — world state: players, ball, score, clock and phases.
// One job: build a fresh match and move it through its phases.
// Physics and AI live in physics.js and ai.js; this file owns the rules.

import { FORMATION, MATCH, PHYSICS, PITCH, TEAMS } from './config.js';

export function createPlayer(team, slot, x, y) {
  return {
    team: team.key,
    slot, // 0 is the goalkeeper
    keeper: slot === 0,
    x,
    y,
    vx: 0,
    vy: 0,
    stamina: PHYSICS.staminaMax,
    kickCooldown: 0,
    mx: 0, // last move direction, for dribbling the ball ahead
    my: 0,
    facing: team.home ? 1 : -1, // +1 faces right, -1 faces left
    homeX: x,
    homeY: y,
  };
}

export function formationSpot(team, slot, ballX) {
  const f = FORMATION[slot];
  const x = team.home
    ? PITCH.left + f.x * (PITCH.right - PITCH.left)
    : PITCH.right - f.x * (PITCH.right - PITCH.left);
  // Outfield players shade toward the ball; the keeper holds the line.
  const shade = slot === 0 ? 0 : 0.12;
  const y = PITCH.top + f.y * (PITCH.bottom - PITCH.top);
  return { x: x + (team.home ? 1 : -1) * shade * (ballX - x) * 0.25, y };
}

export function createWorld() {
  const players = [];
  for (const team of [TEAMS.foxes, TEAMS.herons]) {
    for (let slot = 0; slot < 4; slot++) {
      const spot = formationSpot(team, slot, PITCH.midX);
      players.push(createPlayer(team, slot, spot.x, spot.y));
    }
  }
  return {
    phase: 'title', // title | kickoff | play | goal | fulltime
    phaseT: 0,
    clock: MATCH.durationSec,
    score: { foxes: 0, herons: 0 },
    ball: { x: PITCH.midX, y: PITCH.midY, vx: 0, vy: 0, lastTouch: null, possessor: null, tackleBy: null, tackleT: 0 },
    players,
    controlled: null, // index into players: the Foxes outfielder the human drives
    goalScorer: null, // 'foxes' | 'herons' | null, while the banner shows
    goalFlash: 0, // crowd excitement, 0..1, decays after a goal
    shotFlash: 0, // brief crowd murmur after a shot on goal
    charge: 0, // 0..1 shot charge while Space is held
    winner: null, // 'foxes' | 'herons' | 'draw', at full time
    message: '',
    events: [], // short log for the playtest hook: { t, kind, detail }
  };
}

export function logEvent(world, kind, detail) {
  world.events.push({ t: +(MATCH.durationSec - world.clock).toFixed(2), kind, detail });
  if (world.events.length > 200) world.events.shift();
}

export function placeKickoff(world, concedingTeamKey) {
  // After a goal the conceding team restarts from the centre spot.
  for (const p of world.players) {
    const spot = formationSpot(p.team === 'foxes' ? TEAMS.foxes : TEAMS.herons, p.slot, PITCH.midX);
    p.x = spot.x;
    p.y = spot.y;
    p.homeX = spot.x;
    p.homeY = spot.y;
    p.vx = 0;
    p.vy = 0;
    p.kickCooldown = 0;
  }
  // The kickoff taker's home spot is the centre spot for this restart, so
  // they stay on the ball through the kickoff pause instead of drifting
  // away and leaving a tie the other side would win on array order.
  const taker = world.players.find((p) => p.team === concedingTeamKey && p.slot === 3);
  if (taker) {
    taker.x = PITCH.midX;
    taker.y = PITCH.midY;
    taker.homeX = PITCH.midX;
    taker.homeY = PITCH.midY;
  }
  world.ball.x = PITCH.midX;
  world.ball.y = PITCH.midY;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.lastTouch = concedingTeamKey;
  world.ball.possessor = null;
  world.ball.tackleBy = null;
  world.ball.tackleT = 0;
  world.phase = 'kickoff';
  world.phaseT = MATCH.kickoffPauseSec;
  world.goalScorer = null;
  world.charge = 0;
}

export function startMatch(world) {
  world.score = { foxes: 0, herons: 0 };
  world.clock = MATCH.durationSec;
  world.winner = null;
  world.goalFlash = 0;
  world.shotFlash = 0;
  world.events = [];
  placeKickoff(world, 'foxes'); // the Foxes kick off the match
  logEvent(world, 'kickoff', 'Ember Foxes vs Harbor Herons');
}

export function awardGoal(world, scoringTeamKey) {
  world.score[scoringTeamKey] += 1;
  world.goalScorer = scoringTeamKey;
  world.goalFlash = 1;
  world.phase = 'goal';
  world.phaseT = MATCH.goalPauseSec;
  const team = scoringTeamKey === 'foxes' ? TEAMS.foxes : TEAMS.herons;
  world.message = `GOAL! ${team.name} score`;
  logEvent(world, 'goal', `${scoringTeamKey} ${world.score.foxes}-${world.score.herons}`);
}

export function endMatch(world) {
  world.phase = 'fulltime';
  world.phaseT = 0;
  if (world.score.foxes > world.score.herons) world.winner = 'foxes';
  else if (world.score.herons > world.score.foxes) world.winner = 'herons';
  else world.winner = 'draw';
  logEvent(world, 'fulltime', `${world.score.foxes}-${world.score.herons} winner=${world.winner}`);
}

/** Advance the clock and the phase machine. Called once per frame. */
export function tickWorld(world, dt) {
  if (world.goalFlash > 0) world.goalFlash = Math.max(0, world.goalFlash - dt * 0.45);
  if (world.shotFlash > 0) world.shotFlash = Math.max(0, world.shotFlash - dt * 0.9);

  if (world.phase === 'kickoff' || world.phase === 'goal') {
    world.phaseT -= dt;
    if (world.phaseT <= 0) {
      if (world.phase === 'goal') {
        // The team that conceded restarts.
        placeKickoff(world, world.goalScorer === 'foxes' ? 'herons' : 'foxes');
      } else {
        world.phase = 'play';
      }
    }
    return;
  }

  if (world.phase !== 'play') return;
  world.clock -= dt;
  if (world.clock <= 0) {
    world.clock = 0;
    endMatch(world);
  }
}

/** The outfield Fox nearest the ball becomes the human-controlled player. */
export function pickControlled(world) {
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < world.players.length; i++) {
    const p = world.players[i];
    if (p.team !== 'foxes' || p.keeper) continue;
    const d = (p.x - world.ball.x) ** 2 + (p.y - world.ball.y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  world.controlled = best;
}

export function controlledPlayer(world) {
  return world.controlled === null ? null : world.players[world.controlled];
}

export function clockText(world) {
  const s = Math.max(0, Math.ceil(world.clock));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
