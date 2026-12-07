// Ember Kick — main: the game loop and the wiring.
// One job: own the canvas, the clock, and the phase transitions that come
// from the player (start, restart); the match itself lives in update.js.

import { VIEW } from './config.js';
import { createWorld, startMatch } from './world.js';
import { stepGame } from './update.js';
import { render } from './render.js';
import { attachInput, createInput } from './input.js';
import { createAudio, ensureAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const world = createWorld();
const input = createInput();
const audio = createAudio();
attachInput(input, canvas);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // A screenshot preset: stage the world through the real rules, then hold
  // it still. No loop is needed; one render is the screenshot.
  applyShot(world, shot);
  render(ctx, world, 0);
} else {
  let last = performance.now();
  let started = false;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (world.phase === 'title') {
      if (input.startPressed || input.mouse.clicked) {
        ensureAudio(audio);
        startMatch(world);
        started = true;
      }
    } else if (world.phase === 'fulltime') {
      if (input.restartPressed) {
        ensureAudio(audio);
        startMatch(world);
      }
    }
    if (started || world.phase !== 'title') {
      stepGame(world, input, audio, dt);
    }
    render(ctx, world, now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Playtest hook: the CDP driver reads the match state and the console stays
// clean. Nothing in the game reads this back.
window.__game = {
  world,
  shot: shot || null,
  state() {
    return {
      phase: world.phase,
      clock: +world.clock.toFixed(2),
      score: { ...world.score },
      ball: { x: Math.round(world.ball.x), y: Math.round(world.ball.y) },
      controlled: world.controlled,
      winner: world.winner,
      events: world.events.slice(-8),
    };
  },
};
