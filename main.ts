// Ember Kick — the hand-in program (Node 22, standard library only).
// One job: copy this repository's game/ and screenshots/ beside this file
// into the hand-in directory, then write the dossier.json the judge reads
// with the vendored make.fun library. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The game itself is plain static files: game/index.html opens in desktop
// Chrome and plays with no network request. The screenshots are real
// renders of the game in headless Chrome, taken by tools/cdp-driver.mjs.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this competition (RULES.txt): the dossier text is
// capped at 160 KiB, at most 4 screenshots of 256 KiB each, game/ at most
// 993 files and 48 MiB, and no path under game/ over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// Copy the entry: the whole static game, then the screenshots beside it.
mkdirSync(out, { recursive: true });
const gameSrc = join(here, 'game');
if (!existsSync(join(gameSrc, 'index.html'))) fail('game/index.html is missing');
cpSync(gameSrc, join(out, 'game'), { recursive: true });
const shotsSrc = join(here, 'screenshots');
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(shotsSrc)) cpSync(shotsSrc, join(out, 'screenshots'), { recursive: true });

const shots = readdirSync(join(out, 'screenshots'))
  .filter((name) => !name.startsWith('.'))
  .sort();
if (shots.length < 3 || shots.length > 4) {
  fail(`screenshots/ holds ${shots.length} images, the competition wants 3 or 4`);
}

// Write the dossier the judge reads, byte for byte what the library writes.
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: no dossier.json written: buildDossier refuses this entry:');
    console.error(`  ${err.message}`);
    console.error('  checks on the copied output:');
    for (const line of quickChecks(out)) console.error(`  ${line}`);
    process.exit(1);
  }
  throw err;
}

const dossierBytes = lstatSync(join(out, 'dossier.json')).size;
console.log(`main.ts: wrote ${join(out, 'dossier.json')} (${dossierBytes} bytes)`);
console.log(`main.ts: game/ + ${shots.length} screenshots (${shots.join(', ')}) copied to ${out}`);

/** A short list of the likeliest reasons buildDossier refused, for the log. */
function quickChecks(dir: string): string[] {
  const found: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  for (const name of shots) {
    const path = join(shotsDir, name);
    const size = lstatSync(path).size;
    if (size > 262144) found.push(`screenshots/${name} is ${size} bytes (max 262144)`);
    const head = readFileSync(path).subarray(0, 8);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      found.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  let entries = 0;
  let bytes = 0;
  const stack = [join(dir, 'game')];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      entries++;
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) bytes += lstatSync(path).size;
      else found.push(`${path} is a link or special file, game/ holds plain files only`);
    }
  }
  if (entries > 993) found.push(`game/ has ${entries} files and directories (max 993)`);
  if (bytes > 50331648) found.push(`game/ files come to ${bytes} bytes (max 50331648)`);
  const indexBytes = lstatSync(join(dir, 'game', 'index.html')).size;
  if (indexBytes > 1048576) found.push(`game/index.html is ${indexBytes} bytes (max 1048576)`);
  if (found.length === 0) found.push('no quick check failed; see buildDossier’s own message above');
  return found;
}
