// Pretend players, for judging how hard it is. Run with: node design/bots.mjs
import { DT, PLACES, raid } from '../rules.js';
const KINDS = { new: { react: 0.36, spread: 0.13, tap: 0.2, eggs: 0.3, dog: 0.35, slip: 0.12 }, okay: { react: 0.27, spread: 0.08, tap: 0.7, eggs: 0.7, dog: 0.75, slip: 0.05 }, good: { react: 0.22, spread: 0.045, tap: 0.95, eggs: 1, dog: 0.97, slip: 0.015 } };
const gauss = () => Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(6.283 * Math.random());
export function run(k, seed = Math.floor(Math.random() * 2 ** 32), tell) {
  const s = raid(seed); let held = 0, stopAt = Infinity, goAt = 0, saw = 'away', tiptoe = false, wants = {}, slip = false; const ends = {};
  while (s.mode !== 'over' && s.t < 6e4) {
    const now = s.t * DT;
    if (s.torch !== saw) { if (s.torch === 'warn') { slip = Math.random() < k.slip; stopAt = now + Math.max(0.12, k.react + gauss() * k.spread) + (slip ? 0.35 : 0); } if (s.torch === 'away') { stopAt = Infinity; goAt = now + Math.max(0.1, k.react + gauss() * k.spread); } saw = s.torch; }
    for (const n of s.news) if (n.what === 'enter') { wants = s.eggs.map(() => Math.random() < k.eggs); tiptoe = Math.random() < k.tap; }
    let want = now >= goAt ? 1 : 0; if (now >= stopAt && !s.hidden()) want = 0;
    if (s.hidden() && s.torch !== 'away') want = s.cow ? (s.cow.x > s.x ? 1 : 0) : 0; // most wait where they are
    if (s.torch === 'look' && !s.hidden()) want = 0;
    const quiet = s.leaves.some(([a, b]) => s.x > a - 0.01 && s.x < b), dog = s.dog && Math.abs(s.dog.x - s.x) < 0.17;
    if (want && tiptoe && quiet && s.v > 0.45) want = 0; if (want && dog && Math.random() < k.dog && s.noise > 0.55) want = 0;
    if (s.torch === 'away') s.eggs.forEach((e, i) => { if (!e.got && wants[i] && Math.abs(e.x - s.x) < 0.02) want = 0; });
    if (s.cow && want && s.cow.x < s.x + 0.02 && s.hidden() && k.react < 0.3 && s.v > 0.45) want = 0; // keep level with the cow
    held = want; s.step(held);
  }
  return s;
}
if (process.argv[1]?.endsWith('bots.mjs')) for (const [name, k] of Object.entries(KINDS)) {
  const all = Array.from({ length: 1500 }, () => run(k)), by = (f) => all.map(f).sort((a, b) => a - b), at = (l, q) => l[Math.floor(l.length * q)], hens = by((s) => s.hens), score = by((s) => s.score), secs = by((s) => s.t / 60), ends = {};
  for (const s of all) { const w = `${PLACES[s.hens % 6]}${s.hens > 5 ? '+' : ''}${s.why === 'dawn' ? ' (dawn)' : ''}`; ends[w] = (ends[w] ?? 0) + 1; }
  console.log(name.padEnd(5), 'hens', [0.25, 0.5, 0.75, 0.95].map((q) => at(hens, q)).join('/'), ' score', [0.25, 0.5, 0.75, 0.95].map((q) => at(score, q)).join('/'), ' seconds', [0.25, 0.5, 0.75, 0.95].map((q) => Math.round(at(secs, q))).join('/'));
  let left = all.length; console.log('      lost there:', PLACES.map((p, i) => { const gone = all.filter((s) => s.hens === i).length, r = `${p} ${Math.round((gone / left) * 100)}%`; left -= gone; return r; }).join(', '), '| dawn', all.filter((s) => s.why === 'dawn').length);
}
