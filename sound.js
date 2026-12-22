// Every sound is made here on the spot, so there are no audio files.
let ctx = null, out = null, noise = null, night = null, muted = false;

export function wake() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    crickets();
  }
  ctx.resume();
}
export function mute(on) { muted = on; if (out) out.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.03); }
export const isMuted = () => muted;

function tone(from, to, length, volume, { type = 'sine', wait = 0, pan = 0 } = {}) {
  if (!ctx) return;
  const o = ctx.createOscillator(), v = ctx.createGain(), p = ctx.createStereoPanner(), t = ctx.currentTime + wait;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length); p.pan.value = pan;
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(volume, t + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(v).connect(p).connect(out); o.start(t); o.stop(t + length + 0.02);
}
function rustle(length, volume, pitch, pan = 0) {
  if (!ctx) return;
  const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain(), p = ctx.createStereoPanner(), t = ctx.currentTime;
  n.buffer = noise; f.type = 'bandpass'; f.frequency.value = pitch; f.Q.value = 0.9; p.pan.value = pan;
  v.gain.setValueAtTime(volume, t); v.gain.exponentialRampToValueAtTime(0.0001, t + length);
  n.connect(f).connect(v).connect(p).connect(out); n.start(t, Math.random() * 0.7, length);
}
function crickets() {
  clearInterval(night);
  night = setInterval(() => { if (document.hidden || muted) return; const pan = Math.random() * 1.6 - 0.8, pitch = 4100 + Math.random() * 500; for (let i = 0; i < 3; i++) tone(pitch, pitch * 0.98, 0.05, 0.006, { wait: i * 0.075, pan }); }, 780);
}
export const step = (pan) => rustle(0.09, 0.09, 900 + Math.random() * 500, pan);
export const creak = () => { tone(210, 330, 0.16, 0.07, { type: 'triangle', pan: 0.5 }); tone(260, 420, 0.2, 0.06, { type: 'triangle', wait: 0.17, pan: 0.5 }); };
export const click = () => { rustle(0.03, 0.16, 3200, 0.5); };
export const cluck = () => { for (const [i, w] of [0, 0.13, 0.24, 0.42].entries()) tone(i === 3 ? 900 : 620, i === 3 ? 420 : 430, i === 3 ? 0.26 : 0.09, 0.08, { type: 'sawtooth', wait: w, pan: 0.3 }); };
export const caught = () => { tone(740, 180, 0.5, 0.12, { type: 'square' }); tone(330, 90, 0.8, 0.12, { type: 'sawtooth', wait: 0.08 }); };
export const rooster = () => { for (const [f, g, w, l] of [[520, 700, 0, 0.18], [700, 780, 0.2, 0.18], [780, 1050, 0.4, 0.3], [1050, 520, 0.7, 0.7]]) tone(f, g, l, 0.08, { type: 'sawtooth', wait: w }); };
export const win = () => { for (const [i, f] of [523, 659, 784].entries()) tone(f, f, 0.22, 0.06, { type: 'triangle', wait: i * 0.09 }); };
