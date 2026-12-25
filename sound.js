// The effects are made here on the spot. The tune is tune.mp3.
import { playTune, quiet } from './music.js';
let where = 'yard', wet = null;
let ctx = null, out = null, noise = null, night = null, tune = null, muted = quiet('henhouse');

export function wake() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = muted ? 0 : 1; out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    crickets(); tune = playTune(ctx, out, { length: 72.4528, volume: 0.4 });
  }
  ctx.resume();
}
export function mute(on) { muted = on; quiet('henhouse', on); if (out) out.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.03); }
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
  night = setInterval(() => { if (document.hidden || muted || ctx.state !== 'running' || where === 'snow' || where === 'storm') return; const pan = Math.random() * 1.6 - 0.8, pitch = 4100 + Math.random() * 500; for (let i = 0; i < 3; i++) tone(pitch, pitch * 0.98, 0.05, 0.006, { wait: i * 0.075, pan }); }, 780);
}
/** The tune drops when the farmer starts to turn, so the creak is easy to hear, and holds its breath while the torch is on the yard */
export const hold = (torch) => tune?.(torch === 'away' ? 1 : torch === 'warn' ? 0.4 : 0.6, torch === 'look' ? 700 : 18000, torch === 'away' ? 0.2 : 0.05);
export const step = (pan, on) => (on === 'leaves' ? rustle(0.13, 0.22, 2600 + Math.random() * 1500, pan) : on === 'snow' ? rustle(0.12, 0.12, 480 + Math.random() * 160, pan) : rustle(0.09, 0.09, 900 + Math.random() * 500, pan));
/** Rain for the storm, and silence from the crickets when it's cold */
export function place(name) {
  where = name; if (!ctx) return;
  if (!wet) { const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(); wet = ctx.createGain(); n.buffer = noise; n.loop = true; f.type = 'bandpass'; f.frequency.value = 2100; f.Q.value = 0.35; wet.gain.value = 0; n.connect(f).connect(wet).connect(out); n.start(); }
  wet.gain.setTargetAtTime(name === 'storm' ? 0.055 : 0, ctx.currentTime, 0.4);
}
export const crunch = () => { rustle(0.22, 0.5, 1900); rustle(0.1, 0.4, 3600); };
export const bark = () => { for (const w of [0, 0.2]) { tone(420, 170, 0.12, 0.2, { type: 'sawtooth', wait: w }); tone(210, 110, 0.13, 0.16, { type: 'square', wait: w }); } };
export const moo = () => { tone(150, 185, 0.35, 0.07, { type: 'sawtooth', wait: 0.5 }); tone(185, 118, 0.9, 0.08, { type: 'sawtooth', wait: 0.82 }); };
export const egg = () => { for (const [i, f] of [880, 1319].entries()) tone(f, f, 0.3, 0.07, { type: 'triangle', wait: i * 0.07 }); };
export const phew = () => { rustle(0.35, 0.1, 1500); tone(660, 990, 0.18, 0.05, { type: 'triangle', wait: 0.05 }); };
export const hm = () => { tone(150, 135, 0.16, 0.12, { type: 'triangle', pan: 0.5 }); tone(140, 112, 0.24, 0.12, { type: 'triangle', wait: 0.2, pan: 0.5 }); };
export const rumble = () => { rustle(0.6, 0.5, 130); tone(70, 48, 0.55, 0.12, { type: 'triangle' }); };
export const thunder = () => { rustle(0.12, 0.6, 2600); rustle(1.0, 0.9, 190); tone(90, 30, 1.1, 0.28, { type: 'triangle' }); };
export const creak = () => { tone(210, 330, 0.16, 0.12, { type: 'triangle', pan: 0.5 }); tone(260, 420, 0.2, 0.1, { type: 'triangle', wait: 0.17, pan: 0.5 }); };
export const click = () => { rustle(0.03, 0.16, 3200, 0.5); };
export const cluck = () => { for (const [i, w] of [0, 0.13, 0.24, 0.42].entries()) tone(i === 3 ? 900 : 620, i === 3 ? 420 : 430, i === 3 ? 0.26 : 0.09, 0.08, { type: 'sawtooth', wait: w, pan: 0.3 }); };
export const caught = () => { tone(740, 180, 0.5, 0.12, { type: 'square' }); tone(330, 90, 0.8, 0.12, { type: 'sawtooth', wait: 0.08 }); };
export const rooster = () => { for (const [f, g, w, l] of [[520, 700, 0, 0.18], [700, 780, 0.2, 0.18], [780, 1050, 0.4, 0.3], [1050, 520, 0.7, 0.7]]) tone(f, g, l, 0.08, { type: 'sawtooth', wait: w }); };
export const win = (gold) => { for (const [i, f] of (gold ? [523, 659, 784, 1047, 1319, 1568] : [523, 659, 784]).entries()) tone(f, f, 0.22, 0.06, { type: 'triangle', wait: i * 0.09 }); };
