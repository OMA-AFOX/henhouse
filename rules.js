// The whole game, without any pictures. The scoreboard keeps a copy of this file to check scores, so change both together.
// The path runs from 0 (where the fox comes in) to 1 (the hens). Everything moves in steps of a sixtieth of a second.
export const DT = 1 / 60, PLACES = ['yard', 'orchard', 'meadow', 'kennel', 'snow', 'storm'];
export const COVER = 0.047, BROAD = 0.072; // how close to a bush, or to the cow, counts as hidden
const SPEED = 0.128, MOVING = 0.3, HEN = 3, GOLD = 9, DOG = 0.17, COW = 0.066;
const randomSource = (seed) => () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; };

export function raid(seed) {
  const rand = randomSource(seed), between = ([a, b]) => a + rand() * (b - a);
  const s = { t: 0, mode: 'play', hens: 0, score: 0, eggsTaken: 0, x: 0, v: 0, beam: 0, news: [] };
  const away = () => (s.place === 'storm' ? [0.8, Math.max(1.5, 2.6 - s.hens * 0.05)] : s.place === 'meadow' ? [0.9, 2.1] : [Math.max(0.75, 1.7 - s.hens * 0.08), Math.max(1.4, 3.1 - s.hens * 0.14)]);
  const look = () => (s.place === 'storm' ? [0.3, 0.45] : s.place === 'meadow' ? [1.4, 2.7] : [0.9, Math.min(2.4, 1.5 + s.hens * 0.08)]);
  const say = (what, more) => s.news.push({ what, ...more }), add = (points, what, more) => { s.score += points; say(what, { points, ...more }); };

  function enter() {
    const n = s.hens, again = n >= PLACES.length, place = PLACES[n % PLACES.length], extra = again ? rand() : 1;
    Object.assign(s, { place, mode: 'play', since: 0, x: 0, v: 0, torch: 'away', beam: 0, noise: 0, hot: false, lit: false, gold: place === 'storm', night: Math.max(27, 36 - n), leaves: [], ice: [], dog: null, cow: null, eggs: [] });
    s.dawn = s.night; s.timer = between(away()) + 0.5;
    const count = place === 'meadow' ? 0 : again ? 1 : 2; s.covers = Array.from({ length: count }, (_, i) => ((i + 0.35 + rand() * 0.4) / count) * 0.8 + 0.08);
    if (place === 'orchard') s.leaves = [[0.2, 0.33], [0.55, 0.7]].map(([a, b]) => { const by = rand() * 0.08 - 0.04; return [a + by, b + by]; });
    if (place === 'snow') s.ice = [[0.16, 0.4], [0.56, 0.84]];
    if (place === 'kennel') s.dog = { x: 0.42 + rand() * 0.2, awake: 0 }; else if (extra < 0.45 && place !== 'storm') s.dog = { x: 0.35 + rand() * 0.35, awake: 0 };
    if (place === 'meadow') s.cow = { x: 0.1, dir: 1 };
    for (let tries = 0; s.eggs.length < 2 && tries < 24; tries++) { const e = 0.14 + rand() * 0.76; if ([...s.covers.map((c) => [c, 0.08]), ...s.eggs.map((o) => [o.x, 0.2])].every(([o, far]) => Math.abs(o - e) > far)) s.eggs.push({ x: e, got: false, held: 0 }); }
    say('enter');
  }
  const inside = (list) => list.some(([a, b]) => s.x > a && s.x < b);
  s.hidden = () => s.covers.some((c) => Math.abs(c - s.x) < COVER) || Boolean(s.cow && Math.abs(s.cow.x - s.x) < BROAD);
  /** A loud noise brings the torch round early */
  function startle(what) { s.noise = 0; say(what); if (s.torch === 'away') { s.torch = 'warn'; s.sure = true; s.timer = 0.42; say('warn'); } else if (s.torch === 'look') s.timer += 0.4; }
  function over(why) { s.mode = 'over'; s.why = why; s.since = 0; say(why); }

  /** One step. `held` is 1 while the button is down. */
  s.step = (held) => {
    s.t++; s.since += DT; s.news = []; if (s.mode === 'over') return; s.beam += ((s.torch === 'look' ? 1 : 0) - s.beam) * Math.min(1, DT * 13);
    if (s.mode === 'home') { s.torch = 'away'; if (s.since > 2.1) { s.news = []; enter(); } return; }
    s.v += (held - s.v) * Math.min(1, DT * (inside(s.ice) ? 3.2 : 9)); s.x += s.v * SPEED * DT; s.dawn -= DT; s.timer -= DT;
    if (s.cow) { s.cow.x += s.cow.dir * COW * DT; if (s.cow.x > 0.93) s.cow.dir = -1; if (s.cow.x < 0.1) s.cow.dir = 1; }

    let loud = s.v > 0.5 && inside(s.leaves) ? 1.75 : 0; const near = s.dog ? Math.max(0, 1 - Math.abs(s.dog.x - s.x) / DOG) : 0;
    if (s.dog) { s.dog.awake = Math.max(0, s.dog.awake - DT); loud += Math.sqrt(near) * Math.max(0, s.v - 0.2) * 1.9; if (s.dog.awake > 0 && s.dog.awake < 1.2 && near > 0 && s.v > MOVING && s.torch === 'away') { s.dog.awake = 1.7; startle('bark'); } }
    s.noise = Math.max(0, s.noise + (loud - 0.62) * DT);
    if (s.noise >= 1) { if (near > 0) { s.dog.awake = 1.7; startle('bark'); } else startle('crunch'); }

    if (s.timer <= 0) {
      if (s.torch === 'away') { s.torch = 'warn'; s.sure = false; s.timer = s.place === 'storm' ? 0.55 : Math.max(0.6, 0.82 - s.hens * 0.06); say('warn'); }
      else if (s.torch === 'warn') {
        if (!s.sure && s.hens >= 3 && s.place !== 'storm' && rand() < 0.2) { s.torch = 'away'; s.timer = between([0.7, 1.5]); say('hm'); } // he thinks better of it
        else { s.torch = 'look'; s.timer = between(look()); s.lit = false; s.hot = s.v > MOVING && !s.hidden(); say('look'); }
      } else { s.torch = 'away'; s.timer = between(away()); if (s.hens >= 5 && s.place !== 'storm' && rand() < 0.2) s.timer = 0.55; } // and sometimes he turns straight back
    }
    if (s.torch === 'look' && s.beam > 0.75) { if (s.v > MOVING && !s.hidden()) return over('caught'); if (!s.lit) { s.lit = true; if (s.hot) add(1, 'phew'); } }
    for (const e of s.eggs) if (!e.got) { if (Math.abs(e.x - s.x) < 0.034 && s.v < 0.2) { e.held += DT; if (e.held > 0.3) { e.got = true; s.eggsTaken++; add(1, 'egg', { x: e.x }); } } else e.held = 0; }
    if (s.dawn <= 0) return over('dawn');
    if (s.x >= 1) { s.hens++; s.mode = 'home'; s.since = 0; add(s.gold ? GOLD : HEN, 'hen', { gold: s.gold }); }
  };
  enter(); return s;
}

/** Plays a list of [step, held] changes again and returns the score, or -1 if the run couldn't have happened */
export function play(seed, moves) {
  const s = raid(seed); let next = 0, held = 0;
  while (s.mode !== 'over' && s.t < 216000) { if (moves[next]?.[0] === s.t) { if (s.mode !== 'play') return -1; held = moves[next++][1]; } s.step(held); if (s.mode === 'home') held = 0; }
  return s.mode === 'over' && next === moves.length ? s.score : -1;
}
