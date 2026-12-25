// Henhouse: hold to creep, let go to freeze. The rules are in rules.js, the 3D world is in scene.js.
import { DT, PLACES, raid } from './rules.js';
import { makeScene } from './scene.js';
import * as sound from './sound.js';
import { pausing } from './pause.js';
import { arcade } from './scores.js';

const $ = (id) => document.getElementById(id), canvas = $('stage'), body = document.body.classList, board = arcade('henhouse');
const KEY = 'henhouse-best-score', store = { get: () => { try { return Number(localStorage.getItem(KEY)) || (Number(localStorage.getItem('henhouse-best')) || 0) * 3; } catch { return 0; } }, set: (n) => { try { localStorage.setItem(KEY, n); } catch { /* private mode */ } } };
const CARDS = {
  yard: ['The farmyard', 'Creep when he looks away. Bushes hide you.'],
  orchard: ['The orchard', 'Dry leaves are loud. Tap, tap, tap to tiptoe.'],
  meadow: ['The meadow', 'Nowhere to hide, except behind the cow.'],
  kennel: ['The dog', 'Let him sleep. Stop when his ears go up.'],
  snow: ['The frozen yard', 'Ice is slippery, so let go early.'],
  storm: ['The storm', 'Lightning tonight. But look, a golden hen!'],
};
// v is where the show has got to: title, play, home (carrying a hen off) or over
let s = raid(7), moves = [], was = 0, held = false, last = 0, acc = 0, best = store.get(), stride = 0, raids = 0, world = null;
const v = { mode: 'title', since: 0, back: false, escape: 0, cut: true, held: false, news: [] }; s.raid = 0; s.covers = [0.3, 0.62]; s.eggs = [];
try { world = makeScene(canvas); } catch (e) { console.error(e); $('text').textContent = 'This game needs 3D graphics, and this browser has them switched off.'; $('go').hidden = true; }
const resize = () => world?.resize(innerWidth, innerHeight); addEventListener('resize', resize); resize();
const hud = () => { $('score').textContent = s.score; $('best').textContent = `Best ${best}`; }; hud();

let hide; function card() { const [name, tip] = CARDS[s.place], again = s.hens >= PLACES.length; $('card').children[0].textContent = again ? `${name}, again` : name; $('card').children[1].textContent = again && s.dog && s.place !== 'kennel' ? 'Someone’s left the dog out.' : again ? 'Only one place to hide this time.' : tip; $('card').classList.add('on'); clearTimeout(hide); hide = setTimeout(() => $('card').classList.remove('on'), 4600); }
function pop(text, x, y, kind = '') { const p = world.screen(x, y), n = document.createElement('b'); n.textContent = text; n.className = kind; n.style.left = `${Math.max(64, Math.min(innerWidth - 64, p.x))}px`; n.style.top = `${p.y}px`; $('pops').append(n); setTimeout(() => n.remove(), 1200); }

function start() {
  sound.wake(); board.hide(); s = raid(board.begin()); s.raid = ++raids; moves = []; held = false; was = 0; acc = 0; Object.assign(v, { mode: 'play', since: 0, back: false, escape: 0, cut: true }); $('panel').hidden = true; body.remove('fade'); body.add('playing'); hud(); card(); sound.place(s.place);
}
function finish(why) {
  v.mode = 'over'; v.since = 0; held = false; $('card').classList.remove('on'); if (why === 'dawn') sound.rooster(); else { sound.caught(); navigator.vibrate?.(90); }
  const record = s.score > best; if (record) { best = s.score; store.set(best); }
  $('title').textContent = why === 'dawn' ? 'Dawn breaks' : 'Spotted!'; $('text').textContent = `${why === 'dawn' ? 'The rooster gave you away.' : s.place === 'storm' ? 'The lightning lit you up.' : 'He saw you move.'} You got away with ${s.hens === 1 ? '1 hen' : `${s.hens} hens`}${s.eggsTaken ? ` and ${s.eggsTaken === 1 ? '1 egg' : `${s.eggsTaken} eggs`}` : ''}, for ${s.score} ${s.score === 1 ? 'point' : 'points'}. ${record ? 'That’s your best yet.' : `Your best is ${best}.`}`; $('go').textContent = 'Try again';
  setTimeout(() => { $('panel').hidden = false; body.remove('playing'); $('go').focus({ preventScroll: true }); hud(); board.end(s.score, moves); sound.place('yard'); }, 1500);
}
function news(n) {
  v.news.push(n); const x = world?.spot(s.x) ?? 0;
  if (n.what === 'warn') s.place === 'storm' ? sound.rumble() : sound.creak(); if (n.what === 'look') s.place === 'storm' ? sound.thunder() : sound.click(); if (n.what === 'hm') sound.hm();
  if (n.what === 'crunch') { sound.crunch(); pop('Crunch!', x, 1.7, 'bad'); } if (n.what === 'bark') { sound.bark(); pop('Woof!', world.spot(s.dog.x), 2.2, 'bad'); }
  if (n.what === 'egg') { sound.egg(); pop('+1 egg', x, 1.9); } if (n.what === 'phew') { sound.phew(); pop('Phew! +1', x, 2.1, 'good'); }
  if (n.what === 'hen') { v.mode = 'home'; v.since = 0; v.back = true; held = false; was = 0; sound.cluck(); sound.win(n.gold); pop(n.gold ? `Golden hen! +${n.points}` : `+${n.points}`, x - 0.5, 2.2, n.gold ? 'gold' : ''); }
  if (n.what === 'enter') { s.raid = ++raids; Object.assign(v, { mode: 'play', since: 0, back: false, escape: 0, cut: true }); body.remove('fade'); card(); sound.place(s.place); if (s.cow) sound.moo(); }
  if (n.what === 'caught' || n.what === 'dawn') finish(n.what); if (n.points) hud();
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (pause.on) { world?.draw(s, v, 0); return; }
  for (acc += dt; acc >= DT; acc -= DT) {
    v.since += DT;
    if (v.mode === 'play' || v.mode === 'home') {
      const down = v.mode === 'play' && held ? 1 : 0; if (v.mode === 'play' && down !== was) { moves.push([s.t, down]); was = down; }
      s.step(down); for (const n of s.news) news(n); if (v.mode === 'home') { v.escape -= DT * 5.5; if (v.since > 1.6) body.add('fade'); if (v.since > 1.95 && v.ready !== s.hens) { v.ready = s.hens; world?.prepare(PLACES[s.hens % PLACES.length]); } }
      if (v.mode === 'play') { stride += s.v * DT; if (stride > 0.19) { stride = 0; sound.step(s.x * 1.2 - 0.7, s.place === 'snow' ? 'snow' : s.leaves.some(([a, b]) => s.x > a && s.x < b) ? 'leaves' : ''); } }
    } else if (v.mode === 'over') { s.beam += (1 - s.beam) * Math.min(1, DT * 13); s.v *= 1 - Math.min(1, DT * 12); }
  }
  if (v.mode === 'play') $('dawn').style.transform = `scaleX(${Math.max(0, s.dawn / s.night)})`;
  sound.hold(v.mode === 'play' ? s.torch : 'away'); v.held = held; world?.draw(s, v, dt); v.news.length = 0;
}
const pause = pausing({ can: () => v.mode === 'play' || v.mode === 'home', change: () => { held = false; } });
requestAnimationFrame(frame);

// ---------- input: one button, however you like to press it ----------
const hold = (on) => { if (v.mode === 'play') held = on; };
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); hold(true); }); addEventListener('pointerup', () => hold(false)); addEventListener('pointercancel', () => hold(false)); addEventListener('blur', () => hold(false));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (e.code === 'Space' && v.mode !== 'title' && v.mode !== 'over') { e.preventDefault(); hold(true); } }); addEventListener('keyup', (e) => { if (e.code === 'Space') hold(false); });
$('go').addEventListener('click', start);
$('sound').addEventListener('click', (e) => { sound.mute(!sound.isMuted()); e.currentTarget.textContent = sound.isMuted() ? 'Sound off' : 'Sound on'; e.currentTarget.blur(); }); if (sound.isMuted()) $('sound').textContent = 'Sound off';
window.__game = { get s() { return s; }, get moves() { return moves; }, v, world, start, hold, news };
