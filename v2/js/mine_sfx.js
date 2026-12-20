// Geräusche der Fallen in der Kohlemine: live erzeugt, mit eigenem kleinen Mischer (audio.js bleibt unberührt).
// Aufruf: mineSfx('dampf', lautstaerke 0..1). Ohne Ton-Ausgabe passiert einfach nichts.
import { sfxVolume } from './audio.js';
let ctx = null, out = null, buf = null;

function ready() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume?.(); out.gain.value = 0.5 * sfxVolume(); return true; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = 0.5 * sfxVolume(); out.connect(ctx.destination);
    buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { ctx = null; }
  return !!ctx;
}
function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function tone(type, f0, f1, dur, vol, delay = 0) {
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  env(g, t, 0.012, vol, dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, type, f0, f1, delay = 0, q = 1, attack = 0.012) {
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  env(g, t, attack, vol, dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}

const SFX = {
  // Dampf: kurzes Zischen als Warnung, dann der volle Strahl
  zisch: (v) => { noise(0.7, 0.10 * v, 'highpass', 5200, 3800, 0, 0.7, 0.2); },
  dampf: (v, d = 1.5) => { noise(d + 0.25, 0.34 * v, 'highpass', 2600, 4200, 0, 0.8, 0.06); noise(d + 0.1, 0.16 * v, 'bandpass', 900, 600, 0, 1.5, 0.05); },
  // Druckplatte: Stein rastet ein, die Firste knackt
  klick: (v) => { tone('square', 150, 70, 0.14, 0.2 * v); noise(0.08, 0.3 * v, 'bandpass', 1800, 700, 0, 2); noise(0.9, 0.2 * v, 'lowpass', 300, 90, 0.15, 1, 0.3); },
  // Morsche Bohlen: Knarren, dann Bersten
  knarren: (v) => { for (let i = 0; i < 4; i++) { tone('sawtooth', 95 + i * 22, 60 + i * 9, 0.3, 0.09 * v, i * 0.24); noise(0.07, 0.16 * v, 'bandpass', 900 + i * 300, 500, i * 0.24 + 0.1, 3); } },
  bersten: (v) => { for (let i = 0; i < 5; i++) noise(0.12, 0.42 * v, 'bandpass', 1500 - i * 180, 300, i * 0.07, 2); noise(1.0, 0.4 * v, 'lowpass', 500, 60, 0.1); tone('sine', 80, 30, 0.8, 0.3 * v, 0.1); },
  // Lore: Grollen der Räder, Aufprall
  rollen: (v, d = 2.5) => { noise(d, 0.36 * v, 'lowpass', 160, 420, 0, 1, 0.5); tone('sawtooth', 44, 62, d, 0.12 * v); for (let i = 0; i < Math.floor(d / 0.28); i++) tone('square', 620 + (i % 3) * 90, 420, 0.05, 0.05 * v, 0.3 + i * 0.28); },
  krach: (v) => { noise(0.7, 0.6 * v, 'lowpass', 2200, 90); tone('square', 520, 210, 0.3, 0.14 * v); tone('square', 833, 310, 0.25, 0.1 * v, 0.03); tone('sine', 70, 28, 0.7, 0.45 * v); },
  // Sturz in die Schlucht
  sturz: (v) => { noise(0.9, 0.22 * v, 'bandpass', 1400, 240, 0, 1.2, 0.25); tone('sine', 420, 110, 0.9, 0.07 * v); },
};

export function mineSfx(name, vol = 1, arg) { if (vol <= 0.02 || !SFX[name]) return; try { if (ready()) SFX[name](Math.min(1, vol), arg); } catch (e) { /* stumm */ } }
