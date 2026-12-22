// Alle Geräusche werden live mit der Web Audio API erzeugt – keine Audiodateien nötig.
let ctx = null, master = null, amb = null, ambientNodes = [];
// Lautstärken (0..1), im Einstellungsmenü regelbar und im Browser gespeichert
const VOL = { ton: 1, umgebung: 1 };
try { for (const k of Object.keys(VOL)) { const v = parseFloat(localStorage.getItem('runenwaechter2.' + k)); if (v >= 0 && v <= 1) VOL[k] = v; } } catch (e) { /* egal */ }
const apply = () => { if (master) master.gain.value = 0.55 * VOL.ton; if (amb) amb.gain.value = 0.55 * VOL.umgebung; };
function vol(k, v) { if (v == null) return VOL[k]; VOL[k] = Math.max(0, Math.min(1, v)); try { localStorage.setItem('runenwaechter2.' + k, String(VOL[k])); } catch (e) { /* egal */ } apply(); return VOL[k]; }
export const sfxVolume = (v) => vol('ton', v);            // Effekte (Zauber, Treffer, Truhen, Fallen)
export const ambientVolume = (v) => vol('umgebung', v);   // Klangteppich der Gebiete
let noiseBuf = null;

export function initAudio() {
  if (ctx) { ctx.resume?.(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.connect(ctx.destination);
    amb = ctx.createGain(); amb.connect(ctx.destination); apply();
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { ctx = null; }
}
// Im Hintergrund still sein (Umgebungsklänge laufen in Schleife); danach wieder aufwecken, auch wenn der Browser den Ton selbst angehalten hat
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend?.(); else ctx?.resume?.(); });

function env(g, t, a, peak, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

function tone(type, f0, f1, dur, vol = 0.3, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  env(g, t, 0.01, vol, dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

function noise(dur, vol, filterType, f0, f1, delay = 0, q = 1) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = filterType; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = ctx.createGain();
  env(g, t, 0.01, vol, dur);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random()); s.stop(t + dur + 0.05);
}

const SFX = {
  draw: () => tone('sine', 520, 700, 0.12, 0.05),
  jump: () => { noise(0.16, 0.1, 'bandpass', 900, 2600); tone('sine', 260, 420, 0.12, 0.05); },
  land: () => { noise(0.14, 0.16, 'lowpass', 700, 120); tone('sine', 110, 55, 0.12, 0.16); },
  click: () => tone('triangle', 1100, 1400, 0.05, 0.06),
  missile: () => { tone('triangle', 900, 300, 0.18, 0.18); noise(0.15, 0.1, 'bandpass', 3000, 800); },
  fireball: () => { noise(0.45, 0.35, 'lowpass', 2500, 300); tone('sawtooth', 160, 60, 0.4, 0.12); },
  explode: () => { noise(0.8, 0.6, 'lowpass', 1800, 80); tone('sine', 90, 35, 0.6, 0.5); },
  lightning: () => { noise(0.35, 0.5, 'highpass', 6000, 1500); tone('square', 1800, 120, 0.25, 0.12); noise(0.6, 0.3, 'lowpass', 400, 60, 0.05); },
  frost: () => { noise(0.6, 0.3, 'highpass', 7000, 3000); for (let i = 0; i < 5; i++) tone('sine', 1800 + i * 330, 2400 + i * 300, 0.25, 0.05, i * 0.04); },
  heal: () => { [523, 659, 784, 1046].forEach((f, i) => tone('sine', f, f, 0.5, 0.12, i * 0.08)); },
  meteorCall: () => { tone('sawtooth', 80, 200, 0.8, 0.15); noise(0.9, 0.25, 'bandpass', 300, 1500); },
  fizzle: () => { noise(0.3, 0.15, 'bandpass', 1200, 200, 0, 3); tone('square', 220, 90, 0.25, 0.06); },
  locked: () => { tone('square', 300, 300, 0.12, 0.08); tone('square', 220, 220, 0.18, 0.08, 0.12); },
  hit: () => { noise(0.12, 0.25, 'bandpass', 900, 400, 0, 2); tone('square', 180, 90, 0.1, 0.08); },
  enemyDie: () => { tone('sawtooth', 300, 50, 0.5, 0.15); noise(0.4, 0.2, 'lowpass', 1200, 100); },
  hurt: () => { tone('sawtooth', 140, 70, 0.3, 0.3); noise(0.25, 0.3, 'lowpass', 800, 150); },
  coin: () => { tone('square', 1320, 1320, 0.06, 0.06); tone('square', 1760, 1760, 0.12, 0.06, 0.06); },
  potion: () => { tone('sine', 400, 900, 0.3, 0.15); },
  rune: () => { [660, 880, 1320].forEach((f, i) => tone('triangle', f, f * 1.01, 0.6, 0.1, i * 0.1)); },
  levelUp: () => { [392, 523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.35, 0.16, i * 0.09)); },
  enemyShoot: () => { tone('sine', 300, 120, 0.4, 0.15); },
  slamWarn: () => { tone('sawtooth', 60, 110, 0.9, 0.2); },
  slam: () => { noise(0.7, 0.6, 'lowpass', 600, 40); tone('sine', 60, 25, 0.7, 0.5); },
  spawn: () => { noise(0.6, 0.15, 'bandpass', 200, 900, 0, 4); },
  portal: () => { tone('sine', 200, 800, 1.2, 0.2); noise(1.2, 0.15, 'bandpass', 400, 2000, 0, 5); },
  chest: () => { tone('triangle', 330, 330, 0.15, 0.15); [523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.4, 0.1, 0.15 + i * 0.07)); },
  buy: () => { [784, 1046, 1318].forEach((f, i) => tone('square', f, f, 0.15, 0.07, i * 0.06)); },
  deny: () => { tone('square', 160, 120, 0.25, 0.1); },
  ambush: () => { noise(0.9, 0.25, 'bandpass', 180, 90, 0, 6); tone('sawtooth', 70, 55, 0.9, 0.12); tone('sawtooth', 104, 80, 0.7, 0.06, 0.1); },
  join: () => { [523, 784].forEach((f, i) => tone('triangle', f, f, 0.25, 0.1, i * 0.1)); },
  down: () => { [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f, 0.4, 0.12, i * 0.15)); },
  lock: () => { tone('triangle', 880, 1320, 0.12, 0.14); tone('sine', 1760, 1760, 0.25, 0.08, 0.08); },
  cork: () => { tone('sine', 300, 900, 0.07, 0.25); noise(0.08, 0.2, 'bandpass', 1500, 800, 0, 2); },
  gulp: () => { tone('sine', 180, 120, 0.12, 0.15); },
  bird: () => { const f = 2200 + Math.random() * 1400; for (let i = 0; i < 3; i++) tone('sine', f, f * (1.2 + Math.random() * 0.3), 0.09, 0.035, i * 0.13 + Math.random() * 0.04); },
  wave: () => { tone('sawtooth', 110, 110, 0.8, 0.1); tone('sawtooth', 165, 165, 0.8, 0.08, 0.05); },
};

let still = false;
export const stumm = (v) => { still = v; };   // nachgereichter Weltstand: Dinge ändern sich, ohne dass alles auf einmal klingt
export function sfx(name) { if (still) return; try { SFX[name]?.(); } catch (e) { /* stumm */ } }

// Leiser Hintergrund-Klangteppich pro Gebiet
export function setAmbient(kind) {
  if (!ctx) return;
  for (const n of ambientNodes) { try { n.stop(); } catch (e) {} }
  ambientNodes = [];
  const notes = { wiese: [98, 146.8, 196], wald: [55, 82.4, 110], moor: [46.2, 69.3, 92.5], berg: [65.4, 98, 130.8], vulkan: [41.2, 61.7, 82.4], mine: [43.7, 65.4, 87.3], lava: [36.7, 55, 73.4], frost: [61.7, 92.5, 138.6], wueste: [49, 73.4, 110], kristall: [55, 82.4, 123.5], himmel: [73.4, 110, 146.8] }[kind] || [55];
  const g = ctx.createGain(); g.gain.value = 0.035; g.connect(amb);
  for (const f of notes) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07 + Math.random() * 0.1;
    const lg = ctx.createGain(); lg.gain.value = f * 0.01;
    lfo.connect(lg).connect(o.frequency);
    o.connect(g); o.start(); lfo.start();
    ambientNodes.push(o, lfo);
  }
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kind === 'berg' ? 900 : kind === 'frost' ? 1150 : kind === 'wueste' ? 700 : kind === 'vulkan' ? 300 : 500;
  const ng = ctx.createGain(); ng.gain.value = kind === 'berg' ? 0.07 : kind === 'frost' ? 0.085 : kind === 'wueste' ? 0.06 : 0.04;
  s.connect(f).connect(ng).connect(amb); s.start();
  ambientNodes.push(s);
}
