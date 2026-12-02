// Tiny synthesized sound effects. No audio files.
let ac = null;
let muted = false;
try {
  muted = localStorage.getItem('rc.muted') === '1';
} catch {}

export function unlock() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return;
    }
  }
  if (ac.state === 'suspended') ac.resume();
}
export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  try {
    localStorage.setItem('rc.muted', m ? '1' : '0');
  } catch {}
}
const ok = () => ac && !muted;

function tone(type, f0, f1, dur, vol = 0.3, when = 0) {
  const t = ac.currentTime + when;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur, vol, filterType, f0, f1, when = 0) {
  const t = ac.currentTime + when;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = filterType;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(ac.destination);
  src.start(t);
}

export function plop() {
  if (ok()) tone('sine', 420 + Math.random() * 120, 110, 0.16, 0.28);
}
export function crack() {
  if (!ok()) return;
  noise(0.08, 0.5, 'highpass', 2500, 1500);
  tone('square', 900, 300, 0.05, 0.08, 0.02);
  noise(0.25, 0.2, 'lowpass', 900, 200, 0.06);
}
export function pour() {
  if (!ok()) return;
  for (let i = 0; i < 6; i++) tone('sine', 200 + Math.random() * 80, 90, 0.12, 0.18, i * 0.16);
}
export function glob() {
  if (ok()) tone('sine', 160, 60, 0.18, 0.3);
}
export function ping() {
  if (!ok()) return;
  tone('triangle', 1400, 1350, 0.5, 0.2);
  tone('triangle', 2100, 2050, 0.4, 0.08, 0.02);
}
export function boom() {
  if (!ok()) return;
  noise(1.4, 0.9, 'lowpass', 1200, 80);
  tone('sine', 90, 28, 0.9, 0.7);
  noise(0.3, 0.3, 'highpass', 4000, 2000, 0.05); // glass
}
// Contents rattling around in glass. power 0..1
export function rattle(power = 0.5) {
  if (!ok()) return;
  noise(0.09, 0.12 + 0.25 * power, 'bandpass', 1800 + Math.random() * 1200, 700);
  if (Math.random() < 0.6) tone('triangle', 2400 + Math.random() * 1600, 1400, 0.05, 0.05 * power, 0.03);
  if (power > 0.5) tone('sine', 140, 60, 0.12, 0.2 * power, 0.02);
}
