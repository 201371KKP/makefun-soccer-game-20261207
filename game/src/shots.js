// Ember Kick — screenshot staging: build each shot through the real rules.
// One job: turn ?shot=start|play|goal|end into a world worth picturing.
// Every preset starts from a fresh world and plays the real update loop
// forward (AI on both sides, seeded), so each screenshot is a real render
// of the game, never a posed mock-up.

import { MATCH, PITCH } from './config.js';
import { startMatch } from './world.js';
import { stepGame } from './update.js';

// A tiny seeded RNG so presets render the same scene every run.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Run the real update loop for `seconds` of game time, AI on both sides. */
export function simulate(world, seconds, seed) {
  const rand = seededRandom(seed);
  const realRandom = Math.random;
  Math.random = rand;
  try {
    const dt = 1 / 60;
    const steps = Math.round(seconds / dt);
    for (let i = 0; i < steps; i++) {
      stepGame(world, null, null, dt);
      if (world.phase === 'fulltime') break;
    }
  } finally {
    Math.random = realRandom;
  }
}

const SHOTS = {
  // Title screen over a fresh pitch.
  start(world) {
    // Fresh world already sits on the title phase.
  },
  // Mid-match: real AI-vs-AI play from kick-off, until the ball is live.
  play(world) {
    startMatch(world);
    for (let i = 0; i < 6; i++) {
      simulate(world, 4, 11 + i);
      if (world.phase === 'play') break;
    }
  },
  // A goal: a Foxes striker finishes from the edge of the box, then the
  // banner goes up. The ball really crosses the line; the keeper is beaten
  // to the far post. Retried with the keeper further out if a save happens.
  goal(world) {
    for (let attempt = 0; attempt < 3; attempt++) {
      startMatch(world);
      world.phase = 'play';
      const striker = world.players.find((p) => p.team === 'foxes' && p.slot === 3);
      const keeper = world.players.find((p) => p.team === 'herons' && p.keeper);
      striker.x = PITCH.right - 210;
      striker.y = PITCH.midY - 40;
      keeper.y = PITCH.midY + 95 + attempt * 10;
      world.ball.x = striker.x + 20;
      world.ball.y = striker.y;
      world.ball.vx = 640;
      world.ball.vy = 40;
      world.ball.lastTouch = 'foxes';
      simulate(world, 1.2, 7 + attempt);
      if (world.phase === 'goal') return;
    }
  },
  // Full time: a whole AI-vs-AI match, played through at speed.
  end(world) {
    startMatch(world);
    simulate(world, MATCH.durationSec + 5, 42);
    if (world.phase !== 'fulltime') {
      world.clock = 0.01;
      simulate(world, 1, 43);
    }
  },
};

export function applyShot(world, shot) {
  const fn = SHOTS[shot] || SHOTS.start;
  fn(world);
  return shot in SHOTS ? shot : 'start';
}

export function shotNames() {
  return Object.keys(SHOTS);
}
