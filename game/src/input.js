// Ember Kick — input: keyboard and mouse, with a tiny state of its own.
// One job: turn raw events into the game's intents (move, sprint, pass,
// shoot, start, restart), and remember the pointer for aiming passes.

import { KEYS } from './config.js';

export function createInput() {
  return {
    keys: new Set(),
    mouse: { x: 640, y: 375, down: false, clicked: false, clickX: 0, clickY: 0 },
    shootPressed: false, // edge: Space went down this frame
    shootHeld: false,
    shootReleased: false, // edge: Space went up this frame
    passPressed: false, // edge: X or click went down this frame
    startPressed: false,
    restartPressed: false,
  };
}

function codeIn(list, code) {
  return list.indexOf(code) !== -1;
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    if (codeIn(KEYS.shoot, e.code) || codeIn(KEYS.up, e.code) || codeIn(KEYS.down, e.code)) {
      e.preventDefault(); // Space and arrows must not scroll the page
    }
    if (!e.repeat) {
      if (codeIn(KEYS.shoot, e.code)) {
        input.shootPressed = true;
        input.shootHeld = true;
      }
      if (codeIn(KEYS.pass, e.code)) input.passPressed = true;
      if (codeIn(KEYS.start, e.code)) input.startPressed = true;
      if (codeIn(KEYS.restart, e.code)) input.restartPressed = true;
    }
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
    if (codeIn(KEYS.shoot, e.code)) {
      input.shootHeld = false;
      input.shootReleased = true;
    }
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.shootHeld = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    input.mouse.down = true;
    input.mouse.clicked = true;
    input.mouse.clickX = input.mouse.x;
    input.mouse.clickY = input.mouse.y;
    input.passPressed = true; // a click is a pass toward the click point
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

/** The move vector from the held keys, normalised. */
export function moveVector(input) {
  let x = 0;
  let y = 0;
  for (const c of input.keys) {
    if (codeIn(KEYS.left, c)) x -= 1;
    if (codeIn(KEYS.right, c)) x += 1;
    if (codeIn(KEYS.up, c)) y -= 1;
    if (codeIn(KEYS.down, c)) y += 1;
  }
  if (x === 0 && y === 0) return { x: 0, y: 0 };
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}

export function sprinting(input) {
  for (const c of input.keys) if (codeIn(KEYS.sprint, c)) return true;
  return false;
}

/** Clear the per-frame edges after the frame has read them. */
export function endFrameInput(input) {
  input.shootPressed = false;
  input.shootReleased = false;
  input.passPressed = false;
  input.startPressed = false;
  input.restartPressed = false;
  input.mouse.clicked = false;
}
