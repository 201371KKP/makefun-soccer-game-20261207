// Ember Kick — update: one frame of the match, for the live game and for
// the screenshot presets alike. One job: read input, drive the human and
// the AI, move the ball, and fire the sounds that belong to each event.

import { PHYSICS, PITCH } from './config.js';
import { passBall, shootBall, stepBall, stepPlayer, stepPossession } from './physics.js';
import { aiKick, aiTarget, stepAI } from './ai.js';
import { controlledPlayer, pickControlled, tickWorld } from './world.js';
import { endFrameInput, moveVector, sprinting } from './input.js';
import { playBounce, playCheer, playClick, playKick, playWhistle } from './audio.js';

/** Keep players from standing on top of each other: a keeper's body on the
 *  line is a real obstacle, so a striker must go around them, not through. */
export function separatePlayers(world) {
  const min = PHYSICS.playerRadius * 2;
  for (let i = 0; i < world.players.length; i++) {
    for (let j = i + 1; j < world.players.length; j++) {
      const a = world.players[i];
      const b = world.players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d >= min || d === 0) continue;
      const push = (min - d) / 2;
      const nx = dx / d;
      const ny = dy / d;
      a.x -= nx * push;
      a.y -= ny * push;
      b.x += nx * push;
      b.y += ny * push;
    }
  }
  // Same bounds as stepPlayer: outfielders stay on the pitch, keepers may
  // step a goal-depth into their net. The old ±26 clamp let a carrier (and
  // the ball glued to them) drift past a touchline.
  for (const p of world.players) {
    const margin = p.keeper ? PITCH.goalDepth : 0;
    p.x = Math.max(PITCH.left - margin, Math.min(PITCH.right + margin, p.x));
    p.y = Math.max(PITCH.top, Math.min(PITCH.bottom, p.y));
  }
}

function humanStep(world, input, audio, dt) {
  const human = controlledPlayer(world);
  if (!human) return;
  if (human.kickCooldown > 0) human.kickCooldown -= dt;

  const mv = moveVector(input);
  const tx = human.x + mv.x * 60;
  const ty = human.y + mv.y * 60;
  stepPlayer(world, human, tx, ty, sprinting(input), dt);

  const hasBall = world.ball.possessor === human;
  if (input.shootHeld && hasBall) {
    world.charge = Math.min(1, world.charge + dt / PHYSICS.shotChargeMaxSec);
  }
  if (input.shootReleased && hasBall && world.charge > 0) {
    shootBall(world, human, world.charge);
    playKick(audio);
    world.charge = 0;
  } else if (input.shootReleased) {
    world.charge = 0;
  }
  if (input.passPressed && hasBall) {
    const aimX = input.mouse.clicked ? input.mouse.clickX : human.x + human.facing * 200;
    const aimY = input.mouse.clicked ? input.mouse.clickY : human.y;
    if (passBall(world, human, aimX, aimY)) playKick(audio);
  }
}

/**
 * Advance the world one frame. `input` may be null (AI drives both sides,
 * used by the screenshot presets). Sounds play only when `audio` is given.
 */
export function stepGame(world, input, audio, dt) {
  const prevPhase = world.phase;
  const prevBallSpeed = Math.hypot(world.ball.vx, world.ball.vy);

  tickWorld(world, dt);

  if (world.phase === 'play') {
    pickControlled(world);
    const human = controlledPlayer(world);
    if (input) {
      humanStep(world, input, audio, dt);
    } else if (human) {
      // No human: the Foxes' controlled player is driven by the AI too.
      const t = aiTarget(world, human);
      stepPlayer(world, human, t.x, t.y, false, dt);
      if (world.ball.possessor === human) aiKick(world, human);
    }
    stepAI(world, human, dt);
    stepBall(world, dt);
    stepPossession(world, dt);
    separatePlayers(world);
  } else if (world.phase === 'kickoff' || world.phase === 'goal') {
    // Players drift back to their spots while the whistle blows.
    for (const p of world.players) {
      stepPlayer(world, p, p.homeX, p.homeY, false, dt);
    }
    if (world.phase === 'kickoff') {
      stepBall(world, dt);
    } else {
      // The ball rests in the net while the banner shows.
      world.ball.vx *= Math.exp(-3 * dt);
      world.ball.vy *= Math.exp(-3 * dt);
      world.ball.x += world.ball.vx * dt;
      world.ball.y += world.ball.vy * dt;
    }
  }

  if (audio) {
    if (world.phase === 'goal' && prevPhase !== 'goal') {
      playCheer(audio);
      playWhistle(audio, true);
    } else if (world.phase === 'play' && prevPhase === 'kickoff') {
      playWhistle(audio, false);
    } else if (world.phase === 'fulltime' && prevPhase !== 'fulltime') {
      playWhistle(audio, true);
    }
    const nowSpeed = Math.hypot(world.ball.vx, world.ball.vy);
    if (prevBallSpeed < 60 && nowSpeed > 300) playKick(audio);
    else if (world.phase === 'play' && Math.abs(world.ball.vy) > 200 && world.ball.y <= PITCH.top + 10) playBounce(audio);
  }

  if (input) endFrameInput(input);
}
