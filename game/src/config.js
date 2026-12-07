// Ember Kick — configuration: pitch, teams, physics and match rules.
// One job: every number the rest of the game reads, in one place.

export const VIEW = { width: 1280, height: 720 };

// The pitch, in canvas pixels. Goals sit on the left and right ends.
export const PITCH = {
  left: 70,
  right: 1210,
  top: 100,
  bottom: 650,
  goalMouth: 132, // height of the goal opening, centred on midfield height
  goalDepth: 26, // how deep the drawn net is, outside the touchline
  midX: 640,
  midY: 375,
};

export const MATCH = {
  durationSec: 120, // a full match lasts two minutes
  kickoffPauseSec: 1.2,
  goalPauseSec: 1.8,
  goalWinLead: 0, // no golden goal: the clock decides
};

export const PHYSICS = {
  ballRadius: 8,
  ballFriction: 1.15, // exponential damping per second
  ballMaxSpeed: 640,
  ballBounce: 0.55, // restitution off the boards
  playerRadius: 13,
  playerSpeed: 235, // px per second, base
  sprintSpeed: 322,
  tiredSpeed: 192, // below 25 stamina
  staminaMax: 100,
  sprintDrainPerSec: 26,
  staminaRegenPerSec: 14,
  tiredBelow: 25,
  passSpeed: 430,
  shotSpeed: 560,
  shotChargeMaxSec: 0.6, // holding shoot charges power up to +35%
  trapRadius: 26, // a player this close to the ball controls it
  kickCooldownSec: 0.22,
};

export const TEAMS = {
  foxes: {
    key: 'foxes',
    name: 'Ember Foxes',
    short: 'FOX',
    home: true, // defends the left goal, attacks right
    kit: '#ff7a1a',
    kitDark: '#c2410c',
    trim: '#fff7ed',
    keeperKit: '#facc15',
  },
  herons: {
    key: 'herons',
    name: 'Harbor Herons',
    short: 'HER',
    home: false,
    kit: '#0e9aa7',
    kitDark: '#155e75',
    trim: '#ecfeff',
    keeperKit: '#e879f9',
  },
};

// Formation spots, as fractions of the pitch from a team's own goal line
// (x) and from the top touchline (y). Index 0 is the goalkeeper.
export const FORMATION = [
  { x: 0.04, y: 0.5 }, // keeper
  { x: 0.3, y: 0.24 }, // left back
  { x: 0.3, y: 0.76 }, // right back
  { x: 0.52, y: 0.5 }, // striker
];

export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  pass: ['KeyX'],
  shoot: ['Space'],
  restart: ['KeyR'],
  start: ['Enter', 'Space'],
};

export const COLORS = {
  grassA: '#3f9e4d',
  grassB: '#379147',
  line: 'rgba(255,255,255,0.85)',
  board: 'rgba(10, 26, 16, 0.82)',
  boardText: '#f8fafc',
  crowdA: '#fbbf24',
  crowdB: '#38bdf8',
  crowdC: '#f472b6',
  crowdD: '#e2e8f0',
  ball: '#f8fafc',
  ballShadow: 'rgba(0,0,0,0.30)',
  title: '#fff7ed',
  accent: '#fbbf24',
};
