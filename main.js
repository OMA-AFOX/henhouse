// Henhouse: hold to creep, let go to freeze. The rules live here, the 3D world is in scene.js.
// Progress runs from 0 (the fence) to 1 (the hens), so every screen shape is equally hard.
import { makeScene } from './scene.js';
import * as sound from './sound.js';
import { pausing } from './pause.js';
import { arcade } from './scores.js';

// Every run starts from one random number and keeps a list of moves, so the scoreboard can play it again to check it.
const board = arcade('henhouse'), randomSource = (seed) => () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; };
const TICK = 1 / 60;
let random = Math.random, moves = [], ticks = 0, acc = 0;
function ranked() { board.hide(); random = randomSource(board.begin()); moves = []; ticks = 0; acc = 0; }

const TUNE = {
  speed: 0.115, // progress per second at full creep
  accel: 9, // how quickly the fox starts and stops
  caughtSpeed: 0.3, // share of full speed that counts as moving
  warn: 0.6, // seconds of warning before the torch swings round
  night: 40, // seconds before dawn
  away: (level) => [Math.max(0.7, 1.7 - level * 0.12), Math.max(1.3, 3.2 - level * 0.2)],
  look: (level) => [0.9, Math.min(2.4, 1.5 + level * 0.1)],
};

const $ = (id) => document.getElementById(id);
const store = {
  get: () => { try { return Number(localStorage.getItem('henhouse-best')) || 0; } catch { return 0; } },
  set: (v) => { try { localStorage.setItem('henhouse-best', v); } catch { /* private mode */ } },
};
const between = ([a, b]) => a + random() * (b - a);

// mode: title, play, caught (a short scene), home (carrying a hen off), over
const s = { mode: 'title', hens: 0, best: store.get(), x: 0, v: 0, dawn: TUNE.night, night: TUNE.night, held: false, torch: 'away', timer: 1.5, beam: 0, bushes: [0.3, 0.62], since: 0, stride: 0, escape: 0, back: false };
$('best').textContent = s.best;

let world;
try { world = makeScene($('stage')); } catch (e) { console.error(e); $('text').textContent = 'This game needs 3D graphics, and this browser has them switched off.'; $('go').hidden = true; }
const resize = () => world?.resize(innerWidth, innerHeight);
addEventListener('resize', resize); resize();

function newYard() {
  Object.assign(s, { x: 0, v: 0, torch: 'away', timer: between(TUNE.away(s.hens)) + 0.4, dawn: TUNE.night, escape: 0, back: false, mode: 'play' });
  const count = s.hens < 3 ? 2 : 1;
  s.bushes = Array.from({ length: count }, (_, i) => ((i + 0.35 + random() * 0.4) / count) * 0.8 + 0.08);
}

function start() {
  ranked();
  sound.wake(); s.beam = 0; s.hens = 0; s.held = false; $('hens').textContent = 0; $('panel').hidden = true; document.body.classList.add('playing'); newYard();
}

function over(title, text) {
  board.end(s.hens, moves);
  s.mode = 'caught'; s.since = 0; s.held = false;
  const record = s.hens > s.best;
  if (record) { s.best = s.hens; store.set(s.best); $('best').textContent = s.best; }
  $('title').textContent = title;
  $('text').textContent = `${text} ${s.hens === 1 ? 'You got away with 1 hen' : `You got away with ${s.hens} hens`}${record ? ', your best yet.' : '.'}`;
  $('go').textContent = 'Try again';
  setTimeout(() => { $('panel').hidden = false; document.body.classList.remove('playing'); $('go').focus({ preventScroll: true }); }, 1500);
}

const hidden = () => s.bushes.some((b) => Math.abs(b - s.x) < 0.045);

function step(dt) {
  s.since += dt;
  s.beam += ((s.torch === 'look' ? 1 : 0) - s.beam) * Math.min(1, dt * 13);
  if (s.mode === 'home') { // a little lap of honour before the next yard
    s.v = 1; s.escape -= dt * 5.5; s.torch = 'away';
    if (s.since > 1.5) { document.body.classList.add('fade'); } if (s.since > 1.85) { newYard(); s.cut = true; document.body.classList.remove('fade'); }
    return;
  }
  if (s.mode !== 'play') { s.v *= Math.max(0, 1 - dt * 12); return; }

  s.v += ((s.held ? 1 : 0) - s.v) * Math.min(1, dt * TUNE.accel);
  s.x += s.v * TUNE.speed * dt;
  s.stride += s.v * dt; if (s.stride > 0.19) { s.stride = 0; sound.step(s.x * 1.2 - 0.7); }
  s.dawn -= dt;
  $('dawn').style.transform = `scaleX(${Math.max(0, s.dawn / TUNE.night)})`;

  s.timer -= dt;
  if (s.timer <= 0) {
    if (s.torch === 'away') { s.torch = 'warn'; s.timer = TUNE.warn; sound.creak(); }
    else if (s.torch === 'warn') { s.torch = 'look'; s.timer = between(TUNE.look(s.hens)); sound.click(); }
    else { s.torch = 'away'; s.timer = between(TUNE.away(s.hens)); }
  }
  if (s.torch === 'look' && s.beam > 0.75 && s.v > TUNE.caughtSpeed && !hidden()) { sound.caught(); return over('Spotted!', 'He saw you move.'); }
  if (s.dawn <= 0) { sound.rooster(); return over('Dawn breaks', 'The rooster gave you away.'); }
  if (s.x >= 1) { s.hens += 1; $('hens').textContent = s.hens; s.mode = 'home'; s.since = 0; s.back = true; s.held = false; sound.cluck(); sound.win(); }
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (pause.on) { world?.draw(s, 0); return; }
  for (acc += dt; acc >= TICK; acc -= TICK) { if (s.mode === 'play' && Number(s.held) !== (moves.at(-1)?.[1] ?? 0)) moves.push([ticks, Number(s.held)]); step(TICK); ticks++; }
  sound.hold(s.mode === 'play' ? s.torch : 'away'); world?.draw(s, dt);
}
const pause = pausing({ can: () => s.mode === 'play' || s.mode === 'home', change: () => { s.held = false; } });
requestAnimationFrame(frame);

// ---------- input: one button, however you like to press it ----------
const canvas = $('stage'), hold = (on) => { if (s.mode === 'play') s.held = on; };
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); hold(true); });
addEventListener('pointerup', () => hold(false));
addEventListener('pointercancel', () => hold(false));
addEventListener('blur', () => hold(false));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (e.code === 'Space' && s.mode === 'play') { e.preventDefault(); hold(true); } });
addEventListener('keyup', (e) => { if (e.code === 'Space') hold(false); });
$('go').addEventListener('click', start);
$('sound').addEventListener('click', (e) => { sound.mute(!sound.isMuted()); e.currentTarget.textContent = sound.isMuted() ? 'Sound off' : 'Sound on'; e.currentTarget.blur(); }); if (sound.isMuted()) $('sound').textContent = 'Sound off';

window.__game = s; // handy for tuning from the console
