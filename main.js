// Henhouse: hold to creep, let go to freeze.
// Progress runs from 0 (the fence) to 1 (the hens), so every screen shape is equally hard.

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
const canvas = $('stage');
const g = canvas.getContext('2d');
const store = {
  get: () => { try { return Number(localStorage.getItem('henhouse-best')) || 0; } catch { return 0; } },
  set: (v) => { try { localStorage.setItem('henhouse-best', v); } catch { /* private mode */ } },
};
const between = ([a, b]) => a + Math.random() * (b - a);

const s = { mode: 'title', hens: 0, best: store.get(), x: 0, v: 0, t: 0, dawn: TUNE.night, held: false, torch: 'away', timer: 1.5, beam: 0, bushes: [], flash: 0 };
$('best').textContent = s.best;

let W = 0, H = 0, dpr = 1;
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
}
addEventListener('resize', resize);
resize();

function newYard() {
  s.x = 0; s.v = 0; s.torch = 'away'; s.timer = between(TUNE.away(s.hens)) + 0.4; s.beam = 0; s.dawn = TUNE.night;
  const count = s.hens < 3 ? 2 : 1;
  s.bushes = Array.from({ length: count }, (_, i) => (i + 0.35 + Math.random() * 0.4) / count * 0.8 + 0.08);
}

function start() {
  s.mode = 'play'; s.hens = 0; s.held = false;
  $('hens').textContent = 0;
  $('panel').hidden = true;
  newYard();
}

function over(title, text) {
  s.mode = 'over'; s.held = false; s.flash = 1;
  const record = s.hens > s.best;
  if (record) { s.best = s.hens; store.set(s.best); $('best').textContent = s.best; }
  $('title').textContent = title;
  $('text').textContent = `${text} ${s.hens === 1 ? 'You got away with 1 hen' : `You got away with ${s.hens} hens`}${record ? ', your best yet.' : '.'}`;
  $('go').textContent = 'Try again';
  setTimeout(() => { $('panel').hidden = false; $('go').focus({ preventScroll: true }); }, 700);
}

const hidden = () => s.bushes.some((b) => Math.abs(b - s.x) < 0.035);

function step(dt) {
  s.t += dt;
  s.flash = Math.max(0, s.flash - dt * 1.5);
  const target = s.torch === 'look' ? 1 : 0;
  s.beam += (target - s.beam) * Math.min(1, dt * 14);
  if (s.mode !== 'play') return;

  s.v += ((s.held ? 1 : 0) - s.v) * Math.min(1, dt * TUNE.accel);
  s.x += s.v * TUNE.speed * dt;
  s.dawn -= dt;
  $('dawn').style.transform = `scaleX(${Math.max(0, s.dawn / TUNE.night)})`;

  s.timer -= dt;
  if (s.timer <= 0) {
    if (s.torch === 'away') { s.torch = 'warn'; s.timer = TUNE.warn; }
    else if (s.torch === 'warn') { s.torch = 'look'; s.timer = between(TUNE.look(s.hens)); }
    else { s.torch = 'away'; s.timer = between(TUNE.away(s.hens)); }
  }
  if (s.torch === 'look' && s.beam > 0.75 && s.v > TUNE.caughtSpeed && !hidden()) return over('Spotted!', 'He saw you move.');
  if (s.dawn <= 0) return over('Dawn breaks', 'The rooster gave you away.');
  if (s.x >= 1) { s.hens += 1; $('hens').textContent = s.hens; newYard(); }
}

// ---------- drawing ----------
const px = (p) => W * 0.09 + p * (W * 0.66);

function hill(y, amp, len, off, colour) {
  g.fillStyle = colour; g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, y + Math.sin(x / len + off) * amp);
  g.lineTo(W, H); g.fill();
}

function fox(x, y, u) {
  const walk = s.v > 0.05 ? s.t * 11 : 0;
  const low = s.v < 0.3 ? 2 : 0;
  g.save(); g.translate(x, y + low); g.scale(u, u);
  g.strokeStyle = '#7a2f12'; g.lineWidth = 5; g.lineCap = 'round';
  [-20, -12, 12, 20].forEach((lx, i) => {
    const swing = walk ? Math.sin(walk + (i % 2 ? Math.PI : 0)) * 7 : 0;
    g.beginPath(); g.moveTo(lx, -14); g.lineTo(lx + swing, 0 - low); g.stroke();
  });
  g.fillStyle = '#f26a2e';
  g.beginPath(); g.ellipse(0, -21, 29, 12, 0, 0, 7); g.fill();
  const wag = Math.sin(s.t * 2.4) * 0.12;
  g.save(); g.translate(-26, -23); g.rotate(0.35 + wag);
  g.beginPath(); g.ellipse(-20, 0, 23, 9, 0, 0, 7); g.fill();
  g.fillStyle = '#fff1dc'; g.beginPath(); g.ellipse(-36, 0, 8, 6, 0, 0, 7); g.fill(); g.restore();
  g.fillStyle = '#f26a2e';
  g.beginPath(); g.moveTo(20, -38); g.lineTo(22, -52); g.lineTo(31, -42); g.lineTo(37, -51); g.lineTo(41, -37); g.lineTo(60, -26); g.lineTo(34, -17); g.lineTo(20, -24); g.fill();
  g.fillStyle = '#fff1dc'; g.beginPath(); g.moveTo(60, -26); g.lineTo(34, -17); g.lineTo(36, -25); g.fill();
  g.fillStyle = '#1b0f0a'; g.beginPath(); g.arc(59, -26, 2.6, 0, 7); g.arc(39, -33, 2.2, 0, 7); g.fill();
  g.restore();
}

function bush(x, y, u) {
  g.fillStyle = '#16402f';
  for (const [dx, dy, r] of [[-24, -14, 20], [0, -26, 25], [25, -14, 20], [0, -8, 26]]) { g.beginPath(); g.arc(x + dx * u, y + dy * u, r * u, 0, 7); g.fill(); }
}

function farmer(x, y, u) {
  const facing = s.beam > 0.5 ? -1 : 1;
  g.save(); g.translate(x, y); g.scale(u * facing, u);
  g.fillStyle = '#2b3a78'; g.fillRect(-13, -58, 26, 44); g.fillRect(-12, -16, 10, 16); g.fillRect(2, -16, 10, 16);
  g.fillStyle = '#e9b48a'; g.beginPath(); g.arc(0, -70, 12, 0, 7); g.fill();
  g.fillStyle = '#c79a4b'; g.fillRect(-20, -79, 40, 5); g.fillRect(-11, -91, 22, 13);
  g.fillStyle = '#ffe9a8'; g.fillRect(13, -46, 15, 8);
  g.restore();
  if (s.torch === 'warn' && s.mode === 'play') {
    g.fillStyle = '#ffd27a'; g.font = `800 ${34 * u}px ui-rounded, system-ui, sans-serif`; g.textAlign = 'center';
    g.fillText('!', x, y - 100 * u - Math.sin(s.t * 20) * 3);
  }
}

function coop(x, y, u) {
  g.save(); g.translate(x, y); g.scale(u, u);
  g.fillStyle = '#4a2330'; for (const lx of [-46, 40]) g.fillRect(lx, -18, 6, 18);
  g.fillStyle = '#a63a3a'; g.fillRect(-52, -86, 104, 70);
  g.fillStyle = '#5c2032'; g.beginPath(); g.moveTo(-64, -84); g.lineTo(0, -128); g.lineTo(64, -84); g.fill();
  g.fillStyle = '#ffcf70'; g.fillRect(-30, -66, 24, 24); g.fillRect(10, -66, 24, 24);
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-17, -48, 8, 7, 0, 0, 7); g.arc(-10, -56, 4, 0, 7); g.fill();
  g.fillStyle = '#e2442f'; g.fillRect(-12, -63, 5, 4);
  g.restore();
}

function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ground = H * 0.74, u = Math.min(1.5, Math.max(0.62, Math.min(W / 820, H / 620)));
  const late = 1 - s.dawn / TUNE.night;
  const sky = g.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, '#0d1535'); sky.addColorStop(0.7, '#27336e'); sky.addColorStop(1, `rgb(${70 + late * 170}, ${70 + late * 60}, ${130 - late * 30})`);
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fdf3df';
  for (let i = 0; i < 60; i++) { g.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(i * 9 + s.t * 0.7)); g.fillRect((i * 197.3) % W, (i * 83.7) % (ground * 0.65), 2, 2); }
  g.globalAlpha = 1;
  g.beginPath(); g.arc(W * 0.24, H * 0.2, 34 * u + 8, 0, 7); g.fill();
  g.fillStyle = '#141e47'; g.beginPath(); g.arc(W * 0.24 + 15 * u, H * 0.2 - 9 * u, 31 * u + 6, 0, 7); g.fill();
  hill(ground - 74 * u, 18, 190, 0, '#1c2a5c'); hill(ground - 34 * u, 12, 130, 2, '#1a3352'); hill(ground, 0, 1, 0, '#1d4a3a');
  g.fillStyle = '#173c30'; g.fillRect(0, ground + 26 * u, W, H);

  const fx = W * 0.845, foxX = px(s.x), y = ground + 14 * u;
  coop(W * 0.94, ground + 4 * u, u);
  if (s.beam > 0.02) {
    const ox = fx - 28 * u, oy = y - 42 * u, reach = W * 1.1 * s.beam;
    const light = g.createLinearGradient(ox, 0, ox - W * 0.9, 0);
    light.addColorStop(0, `rgba(255, 236, 170, ${0.7 * s.beam})`); light.addColorStop(1, 'rgba(255, 236, 170, .14)');
    g.fillStyle = light; g.beginPath(); g.moveTo(ox, oy - 4); g.lineTo(ox - reach, oy - 90 * u); g.lineTo(ox - reach, y + 30 * u); g.lineTo(ox, oy + 6); g.fill();
  }
  farmer(fx, y, u);
  fox(foxX, y, u);
  for (const b of s.bushes) bush(px(b), y + 8 * u, u);
  if (s.flash > 0) { g.fillStyle = `rgba(255, 240, 190, ${s.flash * 0.6})`; g.fillRect(0, 0, W, H); }
}

let last = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  step(dt); draw(); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- input: one button, however you like to press it ----------
const hold = (on) => { if (s.mode === 'play') s.held = on; };
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); hold(true); });
addEventListener('pointerup', () => hold(false));
addEventListener('pointercancel', () => hold(false));
addEventListener('blur', () => hold(false));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (e.code === 'Space' && s.mode === 'play') { e.preventDefault(); hold(true); } });
addEventListener('keyup', (e) => { if (e.code === 'Space') hold(false); });
$('go').addEventListener('click', start);

window.__game = s; // handy for tuning from the console
