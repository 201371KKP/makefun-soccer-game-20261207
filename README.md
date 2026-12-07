# Ember Kick — sunset soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/201371KKP/makefun-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/201371KKP/makefun-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete, original 4-a-side soccer game, entered in the [make.fun "Make the best soccer game" bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

## Run it

```sh
python3 -m http.server --directory game 8000
# then open http://localhost:8000 in a desktop browser
```

A complete, original soccer game, built for the make.fun
"Make the best soccer game" bounty. It runs offline in a desktop
browser from its own static files: open `game/index.html`, no network needed.

## The game

Sunset at the Ember ground. The Ember Foxes (orange) host the Harbor
Herons (teal) for two minutes of 4-a-side football: a keeper and three
outfielders a side, a ball with real weight, and a crowd that loves a
screamer. Most goals wins; a draw is a draw, and the sunset belongs to
whoever earns it.

- A real match: kick-off, a 2:00 clock, goals, a full-time whistle and a
  win/lose/draw settlement — press R for a rematch
- You drive the Fox nearest the ball: move with WASD or arrows, sprint
  with Shift (stamina drains, and a tired player is slower), pass with X
  or a mouse click toward a point, hold Space to charge a shot and let go
  to strike
- Teammates who make runs and pressers who hunt the ball; a keeper who
  tracks the shot, steps out to cut the angle, and parries a fast ball
  into a loose rebound
- Possession that means something: a carrier dribbles the ball ahead of
  their run, a tackle takes a real hold to complete, and the team that
  concedes restarts from the centre spot
- A scoreboard and clock up top, a GOAL! banner and a crowd that erupts
  when the ball crosses the line
- Synthesised sounds (Web Audio, no files): kicks, whistles, the crowd
  going up for a goal

## Play

Serve the `game/` folder with any static server and open `index.html`, or
open it directly in a desktop browser. Screenshot scenes are staged with
`?shot=start|play|goal|end`, which plays the real rules forward from a
fresh world, so every screenshot is a real render of the game.

## Files

- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun
  library (`vendor/makefun-game.ts`, copied from the kit unchanged)
- `game/index.html` — the page
- `game/src/config.js` — pitch, teams, physics and match rules
- `game/src/world.js` — state, phases, kick-offs, goals, full time
- `game/src/physics.js` — ball, possession, tackles, keeper saves
- `game/src/ai.js` — runs, pressing, passing, shooting, keeper play
- `game/src/update.js` — one frame of the match, human and AI alike
- `game/src/render.js` — the pitch, the players, the crowd, the scoreboard
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised sound effects
- `game/src/main.js` — the game loop and wiring
- `game/src/shots.js` — screenshot staging through the real rules
- `screenshots/` — 4 real renders (1280×720 PNG): title, play, goal, ending

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
