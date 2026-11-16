// Every sound is synthesised with WebAudio: noise bursts, filtered sweeps, a drum, and a
// low drone under the caves. Nothing is loaded.

let ctx = null;
let master = null;
let noiseBuf = null;
let drone = null;
let volume = 0.6;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = volume;
  master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === "suspended") c.resume();
}

export function setVolume(v) {
  volume = v;
  if (master) master.gain.value = v;
}

function env(gain, t, a, peak, dur) {
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + a);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

function tone(type, f0, f1, dur, peak = 0.2, delay = 0) {
  const c = ensure();
  if (!c || volume <= 0) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  env(g, t, 0.005, peak, dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur, f0, f1, peak = 0.2, type = "bandpass", q = 1, delay = 0) {
  const c = ensure();
  if (!c || volume <= 0) return;
  const t = c.currentTime + delay;
  const s = c.createBufferSource();
  s.buffer = noiseBuf;
  const f = c.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  const g = c.createGain();
  env(g, t, 0.004, peak, dur);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.05);
}

const last = {};
function throttle(key, ms) {
  const now = performance.now();
  if (now - (last[key] ?? 0) < ms) return false;
  last[key] = now;
  return true;
}

export const sfx = {
  swing: () => throttle("swing", 60) && noise(0.12, 3000, 600, 0.12, "bandpass", 0.8),
  hit: () => throttle("hit", 40) && (tone("triangle", 160, 60, 0.12, 0.18), noise(0.06, 1200, 300, 0.12)),
  crit: () => throttle("crit", 60) && (tone("square", 420, 120, 0.14, 0.1), noise(0.1, 4000, 800, 0.15)),
  hurt: () => throttle("hurt", 120) && (tone("sawtooth", 140, 50, 0.2, 0.14), noise(0.12, 800, 200, 0.1, "lowpass")),
  shoot: () => throttle("shoot", 50) && noise(0.08, 2200, 900, 0.09, "highpass", 0.6),
  spirit: () => throttle("spirit", 50) && tone("sine", 900, 1500, 0.12, 0.08),
  fire: () => throttle("fire", 70) && noise(0.35, 400, 1600, 0.16, "lowpass", 0.7),
  boom: () => throttle("boom", 80) && (tone("sine", 120, 35, 0.45, 0.32), noise(0.4, 900, 120, 0.22, "lowpass")),
  zap: () => throttle("zap", 60) && (tone("square", 1800, 300, 0.12, 0.07), noise(0.15, 6000, 2000, 0.1, "highpass")),
  drum: () => { tone("sine", 110, 45, 0.5, 0.45); tone("sine", 110, 45, 0.5, 0.35, 0.22); noise(0.08, 400, 100, 0.12, "lowpass"); },
  slam: () => throttle("slam", 80) && (tone("sine", 90, 30, 0.5, 0.4), noise(0.3, 600, 80, 0.25, "lowpass")),
  coin: () => throttle("coin", 50) && (tone("sine", 1320, 1320, 0.08, 0.08), tone("sine", 1760, 1760, 0.12, 0.07, 0.06)),
  item: () => { tone("triangle", 660, 660, 0.12, 0.09); tone("triangle", 990, 990, 0.2, 0.09, 0.08); },
  rare: () => { [523, 659, 784, 1046].forEach((f, k) => tone("triangle", f, f, 0.25, 0.08, k * 0.07)); },
  potion: () => { for (let k = 0; k < 4; k++) tone("sine", 300 + k * 90, 500 + k * 120, 0.08, 0.07, k * 0.05); },
  level: () => { [392, 523, 659, 784, 1046].forEach((f, k) => tone("triangle", f, f, 0.35, 0.1, k * 0.09)); },
  death: () => { tone("sawtooth", 220, 40, 1.4, 0.2); noise(1.2, 600, 60, 0.15, "lowpass"); },
  roar: () => { tone("sawtooth", 180, 50, 1.4, 0.3); tone("sawtooth", 120, 40, 1.6, 0.25, 0.1); noise(1.3, 900, 100, 0.3, "lowpass", 0.5); },
  door: () => { tone("sine", 220, 440, 0.4, 0.12); tone("sine", 330, 660, 0.5, 0.1, 0.1); },
  click: () => tone("triangle", 880, 660, 0.05, 0.05),
  nope: () => throttle("nope", 300) && tone("square", 180, 140, 0.12, 0.05),
  victory: () => { [392, 523, 659, 784, 659, 784, 1046].forEach((f, k) => tone("triangle", f, f, 0.45, 0.11, k * 0.16)); },
};

// A low two-oscillator drone for the caves; the village gets a softer, brighter one.
export function setAmbience(kind) {
  const c = ensure();
  if (!c) return;
  if (drone) {
    const old = drone;
    old.g.gain.setTargetAtTime(0.0001, c.currentTime, 0.6);
    setTimeout(() => old.oscs.forEach((o) => o.stop()), 2500);
    drone = null;
  }
  if (!kind) return;
  const g = c.createGain();
  g.gain.value = 0.0001;
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = kind === "town" ? 900 : 380;
  const base = kind === "town" ? 196 : kind === "boss" ? 55 : 65;
  const oscs = [base, base * 1.5, base * 1.007].map((freq, k) => {
    const o = c.createOscillator();
    o.type = k === 1 ? "sine" : "triangle";
    o.frequency.value = freq;
    o.connect(f);
    o.start();
    return o;
  });
  const lfo = c.createOscillator();
  const lg = c.createGain();
  lfo.frequency.value = 0.08;
  lg.gain.value = 120;
  lfo.connect(lg).connect(f.frequency);
  lfo.start();
  oscs.push(lfo);
  f.connect(g).connect(master);
  g.gain.setTargetAtTime(kind === "town" ? 0.035 : 0.06, c.currentTime, 1.5);
  drone = { g, oscs };
}
