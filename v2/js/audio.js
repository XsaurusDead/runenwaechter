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
  blatt: () => { noise(0.22, 0.12, 'bandpass', 700, 3400, 0, 0.8); noise(0.12, 0.07, 'highpass', 2600, 1400, 0.16); },
  buchauf: () => { tone('triangle', 1500, 900, 0.05, 0.05); noise(0.30, 0.12, 'bandpass', 420, 2400, 0.08, 0.7); tone('sine', 520, 1040, 0.5, 0.035); },
  buchzu: () => { noise(0.16, 0.10, 'bandpass', 2200, 420, 0, 0.8); tone('sine', 150, 70, 0.12, 0.12); },
  draw: () => tone('sine', 520, 700, 0.12, 0.05),
  jump: () => { noise(0.16, 0.1, 'bandpass', 900, 2600); tone('sine', 260, 420, 0.12, 0.05); },
  dash: () => { noise(0.26, 0.26, 'bandpass', 500, 3600, 0, 0.9); noise(0.22, 0.12, 'highpass', 3800, 1500, 0.07); tone('sine', 190, 420, 0.16, 0.07); },
  besenauf: () => { noise(0.75, 0.22, 'bandpass', 260, 2900, 0, 0.8); tone('sine', 180, 540, 0.6, 0.07); [523, 659, 880, 1175].forEach((f, i) => tone('sine', f, f * 1.01, 0.7, 0.035, 0.18 + i * 0.07)); },
  besenab: () => { noise(0.45, 0.16, 'bandpass', 1800, 240, 0, 0.8); tone('sine', 420, 150, 0.4, 0.06); },
  besentick: () => { tone('triangle', 980, 940, 0.09, 0.07); tone('sine', 490, 470, 0.12, 0.05); },
  besenleer: () => { noise(1.1, 0.18, 'bandpass', 2200, 180, 0, 0.8); [784, 587, 440, 330].forEach((f, i) => tone('sine', f, f * 0.94, 0.6, 0.045, i * 0.13)); },
  besenbereit: () => { noise(0.4, 0.08, 'bandpass', 500, 2600, 0, 0.8); [587, 880, 1175].forEach((f, i) => tone('sine', f, f, 0.5, 0.04, i * 0.08)); },
  besenfund: () => { noise(0.9, 0.14, 'bandpass', 500, 4200, 0, 0.9); [392, 523, 659, 784, 1047, 1319].forEach((f, i) => { tone('sine', f, f, 0.9, 0.05, i * 0.08); tone('triangle', f / 2, f / 2, 0.6, 0.03, i * 0.08); }); },
  land: () => { noise(0.14, 0.16, 'lowpass', 700, 120); tone('sine', 110, 55, 0.12, 0.16); },
  umfall: () => { noise(0.16, 0.22, 'lowpass', 520, 90); tone('sine', 95, 45, 0.14, 0.2); noise(0.1, 0.05, 'bandpass', 1400, 700, 0.09); },   // Körper schlägt auf
  umfallk: () => { noise(0.1, 0.13, 'lowpass', 900, 160); tone('sine', 150, 70, 0.08, 0.09); },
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
  // Mythischer Zauber: tiefer Paukenschlag, aufsteigender Moll-Chor, langes Grollen
  mythos: () => { tone('sine', 72, 30, 1.6, 0.5); noise(1.4, 0.4, 'lowpass', 900, 60); [110, 131, 165, 220, 262].forEach((f, i) => { tone('sawtooth', f, f * 1.004, 1.5, 0.05, 0.08 + i * 0.09); tone('sine', f * 2, f * 2.01, 1.2, 0.05, 0.12 + i * 0.09); }); noise(1.1, 0.12, 'highpass', 2600, 7000, 0.35); },
  grollen: () => { tone('sine', 52, 34, 1.8, 0.42); noise(1.7, 0.3, 'lowpass', 260, 60); },
  glas: () => { noise(0.4, 0.32, 'highpass', 8200, 3200); for (let i = 0; i < 7; i++) tone('sine', 2100 + i * 410, 1700 + i * 380, 0.3, 0.05, i * 0.025); },
  fels: () => { noise(0.5, 0.5, 'lowpass', 900, 90); tone('sine', 120, 42, 0.42, 0.42); noise(0.35, 0.18, 'bandpass', 1500, 500, 0.06); },
  raben: () => { for (let i = 0; i < 3; i++) { tone('sawtooth', 620 - i * 60, 380, 0.16, 0.05, i * 0.13); noise(0.13, 0.1, 'bandpass', 1500, 900, i * 0.13, 3); } },
  geist: () => { tone('sine', 340, 880, 0.5, 0.12); tone('sawtooth', 900, 240, 0.9, 0.06, 0.25); noise(1.0, 0.24, 'bandpass', 900, 2600, 0.2, 2); },
  rune: () => { [660, 880, 1320].forEach((f, i) => tone('triangle', f, f * 1.01, 0.6, 0.1, i * 0.1)); },
  levelUp: () => { [392, 523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.35, 0.16, i * 0.09)); },
  enemyShoot: () => { tone('sine', 300, 120, 0.4, 0.15); },
  slamWarn: () => { tone('sawtooth', 60, 110, 0.9, 0.2); },
  // Bosswerk (bosswerk.js): Wurzeln und Fels brechen auf, Eis splittert, Wellen rollen, Wind, Atem, Strahl, Lore, Hieb, Phasenwechsel
  bwwurzel: () => { noise(0.42, 0.45, 'lowpass', 900, 90); for (let i = 0; i < 4; i++) noise(0.05, 0.3, 'bandpass', 1400 - i * 220, 700, i * 0.035, 5); tone('sawtooth', 95, 48, 0.32, 0.16); },
  bweis: () => { noise(0.34, 0.34, 'highpass', 5200, 1800); for (let i = 0; i < 6; i++) tone('sine', 1500 + Math.random() * 2400, 900 + Math.random() * 900, 0.14, 0.05, i * 0.022); noise(0.3, 0.32, 'lowpass', 700, 90); },
  bwfels: () => { noise(0.5, 0.5, 'lowpass', 1100, 60); for (let i = 0; i < 3; i++) noise(0.07, 0.26, 'bandpass', 620 - i * 130, 260, 0.03 + i * 0.05, 3); tone('sine', 78, 32, 0.4, 0.34); },
  bwwoge: () => { noise(1.1, 0.4, 'lowpass', 240, 1100); tone('sine', 44, 70, 0.9, 0.3); noise(0.9, 0.18, 'bandpass', 700, 1700, 0.2, 1.2); },
  bwwind: () => { noise(1.2, 0.26, 'bandpass', 420, 1300, 0, 3); noise(1.0, 0.14, 'bandpass', 900, 380, 0.25, 4); },
  bwatem: () => { noise(1.6, 0.42, 'bandpass', 520, 1500, 0, 0.8); noise(1.5, 0.2, 'highpass', 3200, 1600, 0.05); tone('sawtooth', 62, 48, 1.4, 0.12); },
  bwstrahl: () => { tone('sawtooth', 210, 222, 0.5, 0.06); tone('sine', 420, 436, 0.5, 0.07); noise(0.45, 0.08, 'bandpass', 2600, 3400, 0, 5); },
  bwlore: () => { for (let i = 0; i < 9; i++) noise(0.05, 0.24, 'bandpass', 1900, 1500, i * 0.075, 9); tone('triangle', 1480, 1400, 0.7, 0.08); noise(0.9, 0.3, 'lowpass', 300, 160); },
  bwhieb: () => { noise(0.24, 0.3, 'bandpass', 500, 2300, 0, 1.6); tone('sine', 120, 60, 0.2, 0.18, 0.04); },
  bwwende: () => { tone('sawtooth', 48, 190, 1.5, 0.2); tone('sawtooth', 72, 285, 1.5, 0.12, 0.04); noise(1.6, 0.35, 'bandpass', 180, 2400, 0, 1.4); [196, 233, 294, 392].forEach((f, i) => tone('triangle', f, f * 1.02, 1.2, 0.07, 0.2 + i * 0.2)); },
  slam: () => { noise(0.7, 0.6, 'lowpass', 600, 40); tone('sine', 60, 25, 0.7, 0.5); },
  buzz: () => { const f = 170 + Math.random() * 50; for (let i = 0; i < 3; i++) tone('sawtooth', f + (i % 2) * 26, f + 14 - (i % 2) * 20, 0.1, 0.022, i * 0.08); noise(0.3, 0.03, 'bandpass', 900, 700, 0, 4); },   // Käferschwarm
  spawn: () => { noise(0.6, 0.15, 'bandpass', 200, 900, 0, 4); },
  portal: () => { tone('sine', 200, 800, 1.2, 0.2); noise(1.2, 0.15, 'bandpass', 400, 2000, 0, 5); },
  // Truhe: Riegel klackt, Deckel knarrt und schlägt an, Dreiklang mit Glitzern, dazu prasseln Münzen (zeitgleich mit truhen.js)
  chest: () => { noise(0.05, 0.16, 'bandpass', 1900, 900, 0, 4); tone('sine', 150, 80, 0.10, 0.16, 0.09); for (let i = 0; i < 4; i++) tone('sawtooth', 120 + i * 26 + Math.random() * 16, 150 + i * 30, 0.045, 0.016, 0.12 + i * 0.045); noise(0.12, 0.16, 'lowpass', 620, 130, 0.36);
    tone('triangle', 330, 330, 0.15, 0.12, 0.10); [523, 659, 784, 1046].forEach((f, i) => { tone('triangle', f, f, 0.5, 0.09, 0.18 + i * 0.07); tone('sine', f * 2, f * 2, 0.7, 0.025, 0.22 + i * 0.07); });
    for (let i = 0; i < 13; i++) { const t = 0.62 + i * 0.075 + Math.random() * 0.07, f = 2900 + Math.random() * 2300; tone('sine', f, f * 0.985, 0.09, 0.022 * (1 - i / 17), t); tone('sine', f * 1.51, f * 1.5, 0.05, 0.011, t); } },
  // Tore und Sperren (zeitgleich mit tore.js): Querbretter bersten, Bohlen schlagen auf, Eis reißt, zerspringt und klirrt, etwas rammt gegen die Barrikade
  torbruch: () => { noise(0.10, 0.5, 'bandpass', 1300, 500, 0, 1.2); noise(0.45, 0.34, 'lowpass', 900, 120); tone('sine', 92, 40, 0.35, 0.34); for (let i = 0; i < 6; i++) noise(0.05, 0.20, 'bandpass', 1700 - i * 160, 700, 0.05 + i * 0.05 + Math.random() * 0.03, 3); for (let i = 0; i < 9; i++) tone('sawtooth', 74 + i * 9 + Math.random() * 14, 84 + i * 10, 0.13, 0.024, 0.34 + i * 0.12); noise(1.3, 0.10, 'lowpass', 420, 240, 0.34); },
  brett: () => { const f = 170 + Math.random() * 90; tone('triangle', f, f * 0.7, 0.09, 0.16); noise(0.07, 0.20, 'bandpass', 700 + Math.random() * 300, 380, 0, 2); tone('triangle', f * 1.3, f, 0.06, 0.07, 0.11); },
  eisriss: () => { for (let i = 0; i < 5; i++) { const t = i * 0.055 + Math.random() * 0.04; noise(0.035, 0.24, 'bandpass', 2600 + Math.random() * 2600, 1600, t, 5); tone('sine', 900 + Math.random() * 1200, 260, 0.05, 0.07, t); } tone('sine', 190, 120, 0.3, 0.08); },
  eisbruch: () => { noise(0.14, 0.55, 'highpass', 2400, 1500); noise(0.8, 0.30, 'bandpass', 3600, 1200, 0.02, 1.2); tone('sine', 84, 34, 0.5, 0.38); for (let i = 0; i < 16; i++) { const t = 0.05 + i * 0.055 + Math.random() * 0.05, f = 2100 + Math.random() * 3600; tone('sine', f, f * 0.97, 0.16, 0.034 * (1 - i / 20), t); tone('sine', f * 1.47, f * 1.45, 0.09, 0.016, t); } },
  eissplitter: () => { for (let i = 0; i < 3; i++) { const f = 2400 + Math.random() * 3000, t = i * 0.04; tone('sine', f, f * 0.96, 0.12, 0.028, t); } noise(0.05, 0.06, 'highpass', 3000, 2200); },
  herzschlag: () => { tone('sine', 62, 36, 0.20, 0.5); tone('sine', 50, 30, 0.22, 0.34, 0.17); tone('triangle', 392, 370, 0.30, 0.05); tone('sine', 1176, 1100, 0.35, 0.03, 0.02); },
  portalfunke: () => { for (let i = 0; i < 9; i++) tone('sine', 420 * Math.pow(1.122, i), 440 * Math.pow(1.122, i), 0.22, 0.045, i * 0.105); noise(0.95, 0.07, 'bandpass', 1400, 5200, 0, 3); tone('sawtooth', 70, 190, 1.0, 0.035); },
  portalauf: () => { noise(0.9, 0.42, 'lowpass', 2600, 160); tone('sine', 150, 42, 0.8, 0.34); tone('triangle', 330, 660, 0.7, 0.07, 0.04); [392, 523, 659, 784].forEach((f, i) => tone('sine', f, f, 1.6, 0.05, 0.12 + i * 0.05)); noise(1.6, 0.06, 'bandpass', 700, 1800, 0.25, 1.5); },
  steinwach: () => { [98, 147, 196, 294].forEach((f, i) => { tone('sine', f, f * 1.01, 1.3, 0.10, i * 0.16); tone('triangle', f * 2, f * 2.02, 0.9, 0.03, i * 0.16); }); noise(1.1, 0.10, 'lowpass', 260, 420, 0.3); tone('sine', 588, 882, 0.8, 0.05, 0.5); },
  fangeisen: () => { noise(0.05, 0.4, 'highpass', 2600, 5200); [1840, 2630, 3410, 4720].forEach((f, i) => tone('sine', f, f * 0.995, 0.55 - i * 0.09, 0.07 - i * 0.012, 0.004)); tone('triangle', 420, 160, 0.10, 0.22); tone('sine', 110, 52, 0.18, 0.3); noise(0.12, 0.10, 'bandpass', 3200, 1800, 0.09, 4); noise(0.10, 0.07, 'bandpass', 3000, 1700, 0.24, 4); },
  kette: () => { for (let i = 0; i < 5; i++) { const f = 2200 + Math.random() * 1800; tone('sine', f, f * 0.97, 0.07, 0.03, i * 0.045); noise(0.03, 0.05, 'bandpass', f, f * 0.8, i * 0.045, 6); } tone('sine', 90, 55, 0.12, 0.14); },
  nestriss: () => { for (let i = 0; i < 4; i++) tone('sawtooth', 176 + i * 13, 236 + i * 17, 0.55, 0.022, i * 0.03); noise(0.20, 0.13, 'bandpass', 1700, 700, 0.36, 2); noise(0.05, 0.18, 'highpass', 1800, 3600, 0.41); },
  nestplatz: () => { noise(0.22, 0.34, 'lowpass', 1500, 260); for (let i = 0; i < 6; i++) noise(0.05, 0.10, 'bandpass', 900 + Math.random() * 1600, 500, i * 0.045, 2); tone('sine', 120, 60, 0.16, 0.2); for (let i = 0; i < 5; i++) { tone('sawtooth', 190 + i * 11, 250 + i * 19, 1.0, 0.024, 0.08 + i * 0.05); tone('sawtooth', 250 + i * 19, 205 + i * 9, 1.8, 0.020, 1.0 + i * 0.07); } },
  seebruch: () => { noise(0.07, 0.42, 'highpass', 1500, 3400); tone('sine', 320, 70, 0.28, 0.24); for (let i = 0; i < 9; i++) { const f = 900 + Math.random() * 2600; tone('sine', f, f * 0.7, 0.10, 0.035, 0.03 + i * 0.05); noise(0.04, 0.11, 'bandpass', f, f * 0.6, 0.03 + i * 0.05, 3); } noise(0.8, 0.34, 'lowpass', 1300, 240, 0.12); noise(1.4, 0.10, 'bandpass', 700, 300, 0.4, 1.5); for (let i = 0; i < 6; i++) tone('sine', 260 + Math.random() * 200, 460 + Math.random() * 260, 0.09, 0.04, 0.5 + i * 0.13); },
  geysirwarn: () => { noise(1.1, 0.16, 'lowpass', 110, 260); for (let i = 0; i < 8; i++) { const f = 180 + Math.random() * 200; tone('sine', f, f * 1.8, 0.08, 0.05, i * 0.13 + Math.random() * 0.05); } },
  geysir: () => { noise(0.35, 0.36, 'lowpass', 300, 2600); noise(1.7, 0.26, 'bandpass', 1500, 900, 0.10, 0.8); noise(1.6, 0.18, 'lowpass', 420, 160, 0.05); tone('sine', 70, 42, 0.5, 0.26); noise(1.2, 0.10, 'highpass', 3600, 2200, 1.3); },
  speere: () => { noise(0.06, 0.30, 'highpass', 2200, 5200); for (let i = 0; i < 5; i++) { const f = 2400 + Math.random() * 1900; tone('sine', f, f * 0.985, 0.5, 0.026, i * 0.022); noise(0.03, 0.12, 'bandpass', f, f * 0.7, i * 0.022, 4); } tone('triangle', 260, 90, 0.10, 0.2); for (let i = 0; i < 5; i++) noise(0.03, 0.06, 'bandpass', 900, 600, 0.75 + i * 0.21, 4); },
  zapfenriss: () => { const f = 1400 + Math.random() * 1600; noise(0.04, 0.20, 'bandpass', f, f * 0.6, 0, 3); tone('sine', f * 1.4, f, 0.09, 0.05); if (Math.random() < 0.6) noise(0.03, 0.12, 'bandpass', f * 1.3, f, 0.07, 4); },
  zapfenbruch: () => { noise(0.30, 0.45, 'lowpass', 3800, 300); tone('sine', 150, 46, 0.35, 0.32); for (let i = 0; i < 14; i++) { const f = 1700 + Math.random() * 3900; tone('sine', f, f * 0.95, 0.14, 0.034, 0.02 + i * 0.035 + Math.random() * 0.03); } noise(0.7, 0.10, 'highpass', 4200, 2600, 0.12); },
  sonnenring: (k = 0) => { const f = [523, 659, 784][k % 3]; tone('sine', f, f, 1.4, 0.09); tone('sine', f * 2.76, f * 2.75, 0.7, 0.03); tone('triangle', f / 2, f / 2, 0.9, 0.05); noise(0.12, 0.05, 'highpass', 5000, 3000); },
  sonnenwach: () => { [131, 196, 262, 330, 392, 523].forEach((f, i) => { tone('triangle', f, f, 2.2, 0.06, i * 0.03); tone('sine', f * 2, f * 2, 1.8, 0.03, i * 0.03); }); noise(1.0, 0.25, 'lowpass', 1800, 200); tone('sine', 90, 45, 0.7, 0.28); },
  geister: () => { for (let i = 0; i < 5; i++) { const f = 520 + i * 90; tone('sine', f, f * 1.5, 0.7, 0.05, i * 0.12); tone('sine', f * 1.5, f * 0.8, 0.8, 0.04, 0.5 + i * 0.12); } noise(1.6, 0.09, 'bandpass', 500, 1500, 0, 3); tone('sawtooth', 62, 58, 1.4, 0.05); },
  geisterfroh: () => { [659, 784, 988, 1175, 1319, 1568].forEach((f, i) => tone('sine', f, f * 1.02, 0.6, 0.05, i * 0.16)); noise(2.0, 0.05, 'bandpass', 1500, 4200, 0, 3); },
  siegelbruch: () => { noise(0.35, 0.10, 'bandpass', 400, 3800, 0, 2); noise(1.2, 0.5, 'lowpass', 3200, 140, 0.02); tone('sine', 120, 34, 0.9, 0.36, 0.02); for (let i = 0; i < 12; i++) { const f = 1500 + Math.random() * 3800; tone('sine', f, f * 0.94, 0.16, 0.035, 0.04 + i * 0.05); } [294, 440, 587, 880].forEach((f, i) => tone('triangle', f, f, 1.5, 0.05, 0.25 + i * 0.07)); },
  runenschlag: () => { [587, 880, 1175].forEach((f, i) => tone('sine', f, f, 1.1, 0.07, i * 0.06)); tone('sine', 98, 70, 0.5, 0.18); },
  steintor: () => { noise(0.44, 0.42, 'lowpass', 340, 120); noise(0.36, 0.12, 'bandpass', 900, 600, 0.02, 2); tone('sine', 58, 40, 0.30, 0.34, 0.26); tone('sawtooth', 44, 40, 0.36, 0.05); },
  ramme: () => { tone('sine', 70, 34, 0.32, 0.5); noise(0.18, 0.34, 'lowpass', 520, 90); noise(0.10, 0.16, 'bandpass', 1500, 700, 0.03, 3); tone('sawtooth', 130, 96, 0.16, 0.03, 0.08); },
  buy: () => { [784, 1046, 1318].forEach((f, i) => tone('square', f, f, 0.15, 0.07, i * 0.06)); },
  deny: () => { tone('square', 160, 120, 0.25, 0.1); },
  ambush: () => { noise(0.9, 0.25, 'bandpass', 180, 90, 0, 6); tone('sawtooth', 70, 55, 0.9, 0.12); tone('sawtooth', 104, 80, 0.7, 0.06, 0.1); },
  join: () => { [523, 784].forEach((f, i) => tone('triangle', f, f, 0.25, 0.1, i * 0.1)); },
  down: () => { [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f, 0.4, 0.12, i * 0.15)); },
  lock: () => { tone('triangle', 880, 1320, 0.12, 0.14); tone('sine', 1760, 1760, 0.25, 0.08, 0.08); },
  cork: () => { tone('sine', 300, 900, 0.07, 0.25); noise(0.08, 0.2, 'bandpass', 1500, 800, 0, 2); },
  gulp: () => { tone('sine', 180, 120, 0.12, 0.15); },
  bird: () => { const f = 2200 + Math.random() * 1400; for (let i = 0; i < 3; i++) tone('sine', f, f * (1.2 + Math.random() * 0.3), 0.09, 0.035, i * 0.13 + Math.random() * 0.04); },
  // ---- Schloss: Türen, Vorhänge, Tiere und alles zum Anfassen
  tuerAuf: () => { tone('sine', 210, 150, 0.09, 0.10); noise(0.05, 0.14, 'bandpass', 1500, 900, 0, 4); for (let i = 0; i < 5; i++) tone('sawtooth', 150 + i * 14 + Math.random() * 20, 168 + i * 16, 0.10, 0.011, 0.10 + i * 0.085); noise(0.7, 0.05, 'lowpass', 420, 260, 0.08); },
  tuerZu: () => { noise(0.55, 0.045, 'lowpass', 300, 420); noise(0.16, 0.22, 'lowpass', 520, 90, 0.5); tone('sine', 96, 52, 0.18, 0.20, 0.5); noise(0.04, 0.10, 'bandpass', 1900, 1300, 0.57, 5); },
  vorhangAuf: () => { noise(0.9, 0.10, 'bandpass', 900, 2600, 0, 0.7); for (let i = 0; i < 9; i++) tone('triangle', 2300 + Math.random() * 700, 2100, 0.05, 0.018, 0.08 + i * 0.085); },
  vorhangZu: () => { noise(0.9, 0.10, 'bandpass', 2400, 700, 0, 0.7); for (let i = 0; i < 9; i++) tone('triangle', 2200 + Math.random() * 600, 2000, 0.05, 0.016, 0.05 + i * 0.085); },
  schrank: () => { for (let i = 0; i < 4; i++) tone('sawtooth', 190 + i * 22, 210 + i * 24, 0.08, 0.012, i * 0.07); noise(0.5, 0.10, 'bandpass', 700, 1900, 0.2, 0.7); tone('triangle', 1900, 1700, 0.06, 0.03, 0.5); },
  schnurren: () => { for (let k = 0; k < 2; k++) for (let i = 0; i < 22; i++) noise(0.04, k ? 0.10 : 0.13, 'lowpass', 260, 150, k * 1.15 + i * 0.046, 2); },
  miau: () => { tone('sawtooth', 620, 880, 0.16, 0.045); tone('sawtooth', 880, 520, 0.34, 0.05, 0.15); tone('sine', 1240, 1760, 0.16, 0.03); tone('sine', 1760, 1040, 0.34, 0.035, 0.15); },
  gong: () => { for (const [f, d, v] of [[196, 3.2, 0.20], [392, 2.4, 0.10], [523, 1.8, 0.06], [784, 1.1, 0.035]]) { tone('sine', f, f * 0.998, d, v); tone('sine', f * 1.003, f, d * 0.9, v * 0.6, 0.01); } noise(0.08, 0.08, 'bandpass', 1200, 700, 0, 2); },
  harfe1: () => { [262, 330, 392, 523, 659, 784, 1046].forEach((f, i) => { tone('triangle', f, f, 1.3, 0.09, i * 0.11); tone('sine', f * 2, f * 2, 0.7, 0.025, i * 0.11); }); },
  harfe2: () => { [1046, 880, 698, 523, 440, 349, 262].forEach((f, i) => { tone('triangle', f, f, 1.4, 0.08, i * 0.13); tone('sine', f * 2, f * 2, 0.7, 0.022, i * 0.13); }); },
  harfe3: () => { [294, 370, 440, 587, 740, 587, 880].forEach((f, i) => { tone('triangle', f, f, 1.3, 0.09, i * 0.14); tone('sine', f * 2, f * 2, 0.6, 0.025, i * 0.14); }); },
  uhu: () => { for (const [t, d, f] of [[0, 0.22, 392], [0.34, 0.12, 380], [0.52, 0.62, 372]]) { tone('sine', f, f * 0.94, d, 0.16, t); tone('triangle', f * 0.5, f * 0.47, d, 0.05, t); noise(d, 0.02, 'bandpass', 500, 420, t, 3); } },
  alraune: () => { for (let i = 0; i < 5; i++) { const f = 900 + Math.random() * 300; tone('sawtooth', f, f * 1.35, 0.14, 0.055, i * 0.15); tone('square', f * 1.01, f * 0.8, 0.14, 0.03, i * 0.15 + 0.07); } noise(0.7, 0.07, 'bandpass', 2200, 3000, 0, 3); },
  blubbern: () => { for (let i = 0; i < 9; i++) { const f = 160 + Math.random() * 260; tone('sine', f, f * 2.1, 0.09, 0.10, i * 0.10 + Math.random() * 0.05); } noise(0.9, 0.04, 'lowpass', 500, 300); },
  feuerpulver: () => { noise(0.9, 0.30, 'bandpass', 500, 2200, 0, 0.8); noise(0.7, 0.12, 'highpass', 4500, 2500, 0.06); tone('sine', 120, 240, 0.5, 0.12); for (let i = 0; i < 6; i++) tone('sine', 1300 + Math.random() * 1500, 900, 0.18, 0.022, 0.12 + i * 0.07); },
  schachzug: () => { noise(0.18, 0.05, 'bandpass', 700, 1100, 0, 1.2); noise(0.04, 0.28, 'bandpass', 1100, 600, 0.17, 2.5); tone('sine', 240, 150, 0.06, 0.16, 0.17); },
  schachschlag: () => { noise(0.05, 0.34, 'bandpass', 1500, 600, 0, 2); tone('sine', 300, 110, 0.12, 0.2); for (let i = 0; i < 6; i++) tone('sine', 1500 + Math.random() * 1700, 700, 0.14, 0.03, 0.03 + i * 0.03); noise(0.3, 0.1, 'highpass', 3800, 1600, 0.04); },
  schach: () => { [659, 880].forEach((f, i) => tone('triangle', f, f, 0.45, 0.10, i * 0.14)); tone('sine', 330, 330, 0.6, 0.06); },
  wurf: () => { noise(0.16, 0.13, 'bandpass', 900, 3400, 0, 1.6); tone('sine', 700, 1500, 0.10, 0.03); },
  treffer: () => { noise(0.05, 0.32, 'lowpass', 1600, 300); tone('sine', 190, 90, 0.10, 0.22); tone('triangle', 720, 700, 0.12, 0.03, 0.02); },
  volltreffer: () => { noise(0.05, 0.32, 'lowpass', 1600, 300); tone('sine', 190, 90, 0.10, 0.22); [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, f, 0.35, 0.11, 0.05 + i * 0.07)); },
  daneben: () => { noise(0.07, 0.16, 'bandpass', 900, 400, 0, 2); tone('sine', 240, 130, 0.16, 0.07); },
  naehen: () => { for (let i = 0; i < 14; i++) { noise(0.022, 0.12, 'bandpass', 2200, 1500, i * 0.062, 4); tone('square', 180, 150, 0.02, 0.018, i * 0.062); } },
  drehbank: () => { tone('sawtooth', 70, 190, 0.5, 0.05); tone('sawtooth', 190, 185, 1.4, 0.045, 0.45); tone('sawtooth', 185, 60, 0.6, 0.04, 1.8); noise(1.3, 0.09, 'bandpass', 1800, 2600, 0.5, 1.5); },
  klingel: () => { [1568, 2093].forEach((f, i) => { tone('sine', f, f, 0.9, 0.07, i * 0.13); tone('sine', f * 2.76, f * 2.76, 0.3, 0.02, i * 0.13); }); },
  tee: () => { noise(1.5, 0.05, 'bandpass', 900, 1700, 0, 3); for (let i = 0; i < 16; i++) { const f = 520 + i * 26 + Math.random() * 90; tone('sine', f, f * 1.25, 0.06, 0.035, 0.08 + i * 0.085); } },
  giessen: () => { noise(1.2, 0.09, 'highpass', 2600, 3400); for (let i = 0; i < 12; i++) { const f = 900 + Math.random() * 900; tone('sine', f, f * 1.4, 0.05, 0.022, i * 0.09); } },
  klappern: () => { for (let i = 0; i < 16; i++) { const f = 620 + Math.random() * 980, w = i * 0.042 + Math.random() * 0.02; tone('triangle', f, f * 0.92, 0.045, 0.085, w); noise(0.025, 0.10, 'bandpass', f * 1.6, f, w, 4); } tone('sawtooth', 74, 46, 0.9, 0.05, 0.12); noise(0.9, 0.05, 'lowpass', 260, 120, 0.12); },
  // Haushalt: Besen, Rundflug, gefallener Stern, Rüstung, Feder, Stricknadeln, Niesen
  kehren: () => { noise(0.26, 0.045, 'bandpass', 2300, 3600, 0, 0.7); noise(0.16, 0.02, 'highpass', 5200, 4200, 0.05, 0.6); },
  besenflug: () => { noise(1.3, 0.11, 'bandpass', 320, 1500, 0, 1.2); tone('sine', 260, 620, 0.9, 0.05); [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, f, 0.35, 0.03, 0.10 + i * 0.08)); },
  sternfall: () => { for (let i = 0; i < 9; i++) tone('sine', 2637 - i * 170, 2560 - i * 170, 0.30, 0.022, i * 0.17); noise(1.8, 0.018, 'bandpass', 5200, 1800, 0, 3); },
  sternauf: () => { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone('sine', f, f, 0.55, 0.05, i * 0.055)); },
  ruestung: () => { for (let i = 0; i < 7; i++) { const w = i * 0.055 + Math.random() * 0.03, f = 900 + Math.random() * 1500; tone('square', f, f * 0.97, 0.05, 0.012, w); noise(0.05, 0.05, 'bandpass', f * 1.7, f, w, 6); } tone('sine', 320, 180, 0.5, 0.025, 0.1); },
  gloeckchen: () => { [1568, 1976, 2349, 3136, 2349, 3136, 3951].forEach((f, i) => { tone('sine', f, f * 0.998, 1.1, 0.042, i * 0.085); tone('sine', f * 2.76, f * 2.74, 0.35, 0.010, i * 0.085); }); for (let i = 0; i < 10; i++) noise(0.03, 0.020, 'bandpass', 7800, 7000, i * 0.07 + Math.random() * 0.02, 6); },
  schneekugel: () => { noise(0.35, 0.05, 'bandpass', 1500, 3200, 0, 1.6); [1319, 1568, 2093, 1760, 1568, 1319, 1047].forEach((f, i) => { tone('sine', f, f, 0.8, 0.036, 0.18 + i * 0.21); tone('triangle', f * 2, f * 2, 0.25, 0.010, 0.18 + i * 0.21); }); noise(3.2, 0.020, 'bandpass', 900, 1600, 0.3, 0.8); },
  auspacken: () => { for (let i = 0; i < 6; i++) noise(0.07, 0.09, 'bandpass', 2200 + Math.random() * 2600, 1200, i * 0.075, 1.1); tone('triangle', 420, 880, 0.16, 0.06, 0.42); },
  hellebarde: () => { tone('sine', 130, 62, 0.22, 0.24); noise(0.06, 0.16, 'lowpass', 1200, 300); tone('triangle', 1760, 1730, 0.5, 0.025, 0.01); tone('triangle', 2489, 2450, 0.4, 0.016, 0.01); },
  kratzen: () => { for (let i = 0; i < 4; i++) noise(0.045, 0.018, 'bandpass', 3400 + Math.random() * 1600, 2600, i * 0.065, 2.4); },
  nadeln: () => { tone('triangle', 1480 + Math.random() * 260, 1300, 0.028, 0.03); noise(0.02, 0.025, 'bandpass', 3200, 2400, 0, 3); },
  niesen: () => { noise(0.22, 0.04, 'bandpass', 900, 1900, 0, 2); noise(0.30, 0.16, 'bandpass', 2600, 700, 0.34, 1.1); tone('triangle', 720, 380, 0.22, 0.07, 0.34); },
  klopfen: () => { for (const w of [0, 0.19]) { noise(0.05, 0.20, 'lowpass', 900, 260, w); tone('sine', 230, 120, 0.09, 0.16, w); } },
  quietsch: () => { tone('sine', 880, 1480, 0.09, 0.07); tone('sine', 1480, 1040, 0.14, 0.06, 0.09); noise(0.16, 0.03, 'bandpass', 1800, 1200, 0, 2); },
  mobile: () => { [1046, 1318, 1568, 1318, 1760, 1568, 2093].forEach((f, i) => { tone('sine', f, f, 0.9, 0.05, i * 0.16); tone('triangle', f * 2, f * 2, 0.3, 0.014, i * 0.16); }); },
  kristall: () => { [1318, 1760, 2637].forEach((f, i) => { tone('sine', f, f * 1.004, 1.1, 0.045, i * 0.09); tone('sine', f * 1.007, f, 1.0, 0.025, i * 0.09 + 0.02); }); },
  // Fallhammer der Kolossschmiede (Ebene 5): k = Nähe 0..1
  hammer: (k = 1) => { tone('sine', 92, 38, 0.55, 0.30 * k); noise(0.16, 0.22 * k, 'lowpass', 900, 160); for (const [f, d, v] of [[417, 1.5, 0.050], [1113, 0.9, 0.030], [1987, 0.5, 0.016]]) tone('sine', f, f * 0.996, d, v * k, 0.01); },
  wave: () => { tone('sawtooth', 110, 110, 0.8, 0.1); tone('sawtooth', 165, 165, 0.8, 0.08, 0.05); },
};

let still = false;
export const stumm = (v) => { still = v; };   // nachgereichter Weltstand: Dinge ändern sich, ohne dass alles auf einmal klingt
export function sfx(name, k) { if (still) return; try { SFX[name]?.(k); } catch (e) { /* stumm */ } }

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
// Fahrtwind auf dem Besen: k = Lautstärke 0..1, v = Tempo 0..1 (heller und lauter). 0, 0 schaltet ab
let wind = null;
export function fahrtwind(k, v) {
  if (!ctx) return; if (!wind) { if (!k) return; const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 0.7; g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start(); wind = { f, g }; }
  const t = ctx.currentTime; wind.f.frequency.setTargetAtTime(260 + 1500 * v, t, 0.12); wind.g.gain.setTargetAtTime(k * (0.018 + 0.17 * v * v + 0.03 * v), t, 0.15);
}
