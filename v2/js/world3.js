// Ebene 3 – Die verlassene Kohlemine: baut aus dem Layout die sichtbare Welt.
// Der Fels entsteht aus dem Raster (Sohle, Stöße, Firste, Schluchtwände mit gemeinsamen Eckpunkten, dadurch überall dicht).
// Licht: das Meiste ist vorab in die Eckfarben gerechnet (Lampen mit Sichtprüfung), dazu ein Punktlicht am Spieler, eines am Portal, eines an der Lore.
// Fallen (Bohlen über dem Schacht, Druckplatten, Dampf, Lore) zeigt die Welt nur an: ausgelöst werden sie vom Spielleiter über Ereignisse.
// Texturen und Materialien liegen einmal im Modul (bleiben über alle Runs erhalten), alles andere gibt dispose() wieder frei.
import * as THREE from 'three';
import { still } from './scenegraph.js';
import { werte, FOLIAGE as FOL0, FROST } from './assets.js';
import { lib as allKits, StaticBatch, updateChunks, disposeGroup } from './assets.js';
import { GLOW } from './fx.js';
import { NOISE } from './hubsky.js';
import { Zellwerk } from './cells.js';
import { hatWasser, pfuetzen, hallenseen } from './wasser.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Wetter } from './wetter.js';
import { hatHimmel, istLeicht, bild } from './himmel.js';
import { nimmLuft } from './luft.js';
import { makeRng } from './rng.js';
import { PIT_FALL } from './layout3.js';
import { mineSfx } from './mine_sfx.js';
import { lader } from './lader.js';
import { rauchen, EH, hatEH, lichtfeld, grubenzeit, grubenlicht, sichtfeld, felsschale, spielart, kammern, tuerstock, verzug, balken, grubenbatch, anDenFels, haengt } from './erzherz.js';
import { dampfstrahl } from './erzkampf.js';
import { schachtbohlen, lorenbruch, beilwind } from './einsturz.js';
import { instantiate } from './assets.js';
import { portalauftritt } from './tore.js';
import { steinschlag, tropfsteine } from './fallen.js';
import { RFT } from './rfmove.js';
import { Spuren } from './spuren.js';
import { baueArena, arenaDa, arenaStoffe, aussenstoffe } from './arenen.js';
import { stadtDa, hoehlenschale, baueStadt, saalschale, baueSaele, aufsetzen } from './stadt3.js';

// Bewegte Erzlicht-Bausteine: Schwungrad der Dampfwinde, Bohrkopf, Kern der Druse, Flammen im Feuerkorb. Sie kommen als
// Einzeldateien mit Idle-Clip und stehen als eigene Objekte in der Mine (alles andere ist zu Gebietsnetzen zusammengefasst).
const LIVE = {};
export async function loadErzLive() {
  const ld = lader;
  await Promise.all(['Dampfwinde', 'Bohrer', 'Geode', 'Feuerkorb'].map(async (n) => {
    if (LIVE[n]) return;
    try { const g = await ld.loadAsync(`assets/erzlicht/EL_${n}.glb`); g.scene.traverse(o => { if (o.geometry) o.geometry.userData.shared = true; }); LIVE[n] = { scene: g.scene, clip: g.animations[0] }; }
    catch (e) { console.warn('Erzlicht-Animation fehlt (Baustein steht dann still):', n); }
  }));
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), AX = V(1, 0, 0);
const M4 = () => new THREE.Matrix4();
const WIRFT = /^(Fels_|Barrel|BucketWooden|Holzstapel|Seilrolle|Kohlehaufen|Leuchtpilz|Stalagmit|Skull|CrateWooden|Balkenschutt|Helm|Schubkarre|Vesper|Prellbock|Geroell|Lore$|Lore_Kipp|Kerzen|Knochen|Foerderkorb|Felssaeule|Kristall|Amethyst|Dampfwinde|Bohrer|Feuerkorb|Geode|Feldbett|Kohleofen|Lampentisch|Warnschild|Wegweiser|Leiter|Werkzeug|Z_Ei|Z_Kokon)/;   // steht auf der Sohle und bekommt einen Kontaktschatten
const mtx = (x, y, z, rot = 0, s = 1, lean = 0) => { const q = new THREE.Quaternion().setFromAxisAngle(UP, rot); if (lean) q.multiply(new THREE.Quaternion().setFromAxisAngle(AX, lean)); return M4().compose(V(x, y, z), q, typeof s === 'number' ? V(s, s, s) : s); };
const CHUNK = 15; // Rasterzellen je Gebiet (12 m)
const LAMP = 3.4; // Stärke der Lampe am Spieler
const DEPTH = PIT_FALL + 0.5; // Sohle der Schluchten
const C4 = [[0, 0], [-1, 0], [0, -1], [-1, -1]];

// Material, das die Eckfarbe als vorab berechnetes Licht behandelt (statt als Farbe der Oberfläche):
// Ergebnis = Oberfläche × (gebackenes Licht + echte Lichter)
function bakeify(m) {
  m.vertexColors = true;
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vColor.rgb * diffuseColor.rgb;'); };
  m.customProgramCacheKey = () => 'mine-bake'; m.userData.shared = true; return m;
}
const baked = new Map();
function bakedMat(src, tint) {
  const key = src.uuid + (tint ?? '');
  if (baked.has(key)) return baked.get(key);
  const m = src.clone(); if (tint != null) m.color.multiply(new THREE.Color(tint));
  baked.set(key, bakeify(m)); return m;
}
function findMat(name, fallback) {
  for (const e of Object.values(allKits)) for (const p of e.parts) if (p.mat.name === name) return p.mat;
  return new THREE.MeshLambertMaterial({ color: fallback, name });
}

// ================================================================ Gemalte Texturen (1024 px, kachelbar) mit Relief aus der Helligkeit
function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, srgb = true, repeat = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
// Relief: dunkel = tief. Aus der (leicht geglätteten) Helligkeit wird die Neigung der Oberfläche
function reliefFrom(src, strength) {
  const n = src.width, d = src.getContext('2d').getImageData(0, 0, n, n).data, h = new Float32Array(n * n), b = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) h[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
  for (let y = 0; y < n; y++) { const yu = ((y + n - 1) % n) * n, yd = ((y + 1) % n) * n, y0 = y * n; for (let x = 0; x < n; x++) { const xl = (x + n - 1) % n, xr = (x + 1) % n; b[y0 + x] = (h[y0 + x] * 4 + h[y0 + xl] + h[y0 + xr] + h[yu + x] + h[yd + x]) / 8; } }
  const out = canvas(n), g = out.getContext('2d'), img = g.createImageData(n, n), o = img.data;
  for (let y = 0; y < n; y++) { const yu = ((y + n - 1) % n) * n, yd = ((y + 1) % n) * n, y0 = y * n; for (let x = 0; x < n; x++) {
    const dx = (b[y0 + (x + 1) % n] - b[y0 + (x + n - 1) % n]) * strength, dy = (b[yd + x] - b[yu + x]) * strength, l = 1 / Math.hypot(dx, dy, 1), k = (y0 + x) * 4;
    o[k] = (-dx * l * 0.5 + 0.5) * 255; o[k + 1] = (dy * l * 0.5 + 0.5) * 255; o[k + 2] = (l * 0.5 + 0.5) * 255; o[k + 3] = 255; } }
  g.putImageData(img, 0, 0); return tex(out, false);
}
function paintRock(r, S = 1024) {
  const c = canvas(S), g = c.getContext('2d'), k = S / 512;
  g.fillStyle = '#5a5e6a'; g.fillRect(0, 0, S, S);
  const wrap = (fn) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.save(); g.translate(ox, oy); fn(); g.restore(); } };
  // große weiche Wolken: der Fels ist nicht überall gleich hell
  for (let i = 0; i < 16; i++) { const x = r() * S, y = r() * S, s = (60 + r() * 110) * k, dark = r() < 0.55, a = 0.1 + r() * 0.14; wrap(() => { const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, dark ? `rgba(26,30,40,${a})` : `rgba(176,186,198,${a * 0.7})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); }); }
  // Schichtung: wellige Bänder mit harter Schichtfuge an der Oberkante
  for (let i = 0; i < 38; i++) {
    const y = r() * S, h = (5 + r() * 24) * k, a = r() * 6.283, a2 = r() * 6.283, amp = (3 + r() * 9) * k, m1 = 1 + Math.floor(r() * 3), m2 = 2 + Math.floor(r() * 3), dark = r() < 0.55, al = dark ? 0.1 + r() * 0.2 : 0.05 + r() * 0.12;
    const top = (x) => y + Math.sin(x / S * 6.283 * m1 + a) * amp, bot = (x) => y + h + Math.sin(x / S * 6.283 * m2 + a2) * amp;
    wrap(() => { g.fillStyle = dark ? `rgba(34,38,48,${al})` : `rgba(168,178,190,${al})`; g.beginPath(); g.moveTo(-10, top(-10)); for (let x = -10; x <= S + 10; x += 12) g.lineTo(x, top(x)); for (let x = S + 10; x >= -10; x -= 12) g.lineTo(x, bot(x)); g.closePath(); g.fill();
      g.strokeStyle = `rgba(14,16,24,${0.25 + al})`; g.lineWidth = 1.2 * k; g.beginPath(); for (let x = -10; x <= S + 10; x += 12) x === -10 ? g.moveTo(x, top(x)) : g.lineTo(x, top(x)); g.stroke();
      g.strokeStyle = 'rgba(205,214,224,0.13)'; g.lineWidth = 1 * k; g.beginPath(); for (let x = -10; x <= S + 10; x += 12) x === -10 ? g.moveTo(x, top(x) + 1.6 * k) : g.lineTo(x, top(x) + 1.6 * k); g.stroke(); });
  }
  // Flecken
  for (let i = 0; i < 240; i++) { const x = r() * S, y = r() * S, s = (6 + r() * 34) * k, q = 0.3 + r() * 0.5, rot = r() * 3, dark = r() < 0.5, a = dark ? 0.07 + r() * 0.13 : 0.04 + r() * 0.07; wrap(() => { g.fillStyle = dark ? `rgba(30,34,44,${a})` : `rgba(190,200,210,${a})`; g.beginPath(); g.ellipse(x, y, s, s * q, rot, 0, 7); g.fill(); }); }
  // Klüfte und Haarrisse: dunkle Linie, daneben eine helle Kante
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 64; i++) {
    let x = r() * S, y = r() * S; const pts = [[x, y]], big = i < 20, n = big ? 6 : 3 + Math.floor(r() * 3);
    for (let q = 0; q < n; q++) { x += (r() - 0.5) * (big ? 30 : 50) * k; y += (big ? 14 + r() * 34 : (r() - 0.3) * 26) * k; pts.push([x, y]); }
    const a = 0.25 + r() * 0.35, w = (big ? 1.4 + r() * 1.6 : 0.7 + r() * 0.9) * k;
    wrap(() => { g.strokeStyle = `rgba(12,14,22,${a})`; g.lineWidth = w; g.beginPath(); pts.forEach(([px, py], q) => q ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
      g.strokeStyle = 'rgba(205,215,225,0.16)'; g.lineWidth = Math.max(1, w * 0.6); g.beginPath(); pts.forEach(([px, py], q) => q ? g.lineTo(px + w * 0.9, py + w * 0.7) : g.moveTo(px + w * 0.9, py + w * 0.7)); g.stroke(); });
  }
  // Abplatzungen: kleine helle Bruchflächen mit Schatten an der Unterkante
  for (let i = 0; i < 170; i++) { const x = r() * S, y = r() * S, s = (3 + r() * 9) * k, a0 = r() * 6.283, p = [0, 1, 2, 3].map(q => [x + Math.cos(a0 + q * 1.57 + r() * 0.6) * s * (0.6 + r() * 0.5), y + Math.sin(a0 + q * 1.57 + r() * 0.6) * s * (0.4 + r() * 0.4)]), al = 0.07 + r() * 0.1;
    wrap(() => { g.fillStyle = `rgba(14,16,22,${al * 2})`; g.beginPath(); p.forEach(([px, py], q) => q ? g.lineTo(px + 1.5 * k, py + 2 * k) : g.moveTo(px + 1.5 * k, py + 2 * k)); g.closePath(); g.fill(); g.fillStyle = `rgba(196,206,216,${al})`; g.beginPath(); p.forEach(([px, py], q) => q ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); g.fill(); }); }
  // Kohleadern: schwarze Linsen mit Glanzpunkten
  for (let i = 0; i < 14; i++) { const x = r() * S, y = r() * S, w = (18 + r() * 60) * k, h = (2 + r() * 5) * k, a = (r() - 0.5) * 0.4, gl = [0, 1, 2, 3, 4].map(() => [(r() - 0.5) * 1.6, (r() - 0.5) * 1.2, 0.6 + r()]);
    wrap(() => { g.fillStyle = 'rgba(10,11,16,0.62)'; g.beginPath(); g.ellipse(x, y, w, h, a, 0, 7); g.fill(); g.fillStyle = 'rgba(150,170,200,0.4)'; for (const [u, v, s] of gl) g.fillRect(x + u * w * 0.5, y + v * h * 0.5, s * 1.5 * k, s * k); }); }
  // Körnung
  for (let i = 0; i < 3400; i++) { const q = r(); g.fillStyle = q < 0.45 ? 'rgba(220,230,240,0.10)' : q < 0.93 ? 'rgba(18,20,28,0.17)' : 'rgba(120,190,200,0.16)'; g.fillRect(r() * S, r() * S, (1 + r() * 2.4) * k * 0.8, (1 + r() * 2.4) * k * 0.8); }
  return c;
}
function paintFloor(r, S = 1024) {
  const c = canvas(S), g = c.getContext('2d'), k = S / 512;
  g.fillStyle = '#56555a'; g.fillRect(0, 0, S, S);
  const wrap = (fn) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.save(); g.translate(ox, oy); fn(); g.restore(); } };
  // festgetretener Lehm und Kohlestaub in weichen Feldern
  for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S, s = (40 + r() * 110) * k, q = r(), a = 0.12 + r() * 0.16; wrap(() => { const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, q < 0.5 ? `rgba(18,18,22,${a})` : q < 0.8 ? `rgba(120,108,96,${a * 0.6})` : `rgba(70,92,104,${a * 0.6})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); }); }
  // nasse Stellen: dunkel mit kleinen Glanzlichtern
  for (let i = 0; i < 14; i++) { const x = r() * S, y = r() * S, bl = [0, 1, 2, 3, 4].map(() => [(r() - 0.5) * 50 * k, (r() - 0.5) * 50 * k, (14 + r() * 30) * k, 0.5 + r() * 0.5, r() * 3]), sp = [0, 1, 2, 3, 4, 5].map(() => [(r() - 0.5) * 60 * k, (r() - 0.5) * 60 * k]);
    wrap(() => { g.fillStyle = 'rgba(8,11,16,0.22)'; for (const [u, v, s, q, a] of bl) { g.beginPath(); g.ellipse(x + u, y + v, s, s * q, a, 0, 7); g.fill(); } g.fillStyle = 'rgba(160,200,214,0.28)'; for (const [u, v] of sp) g.fillRect(x + u, y + v, 2.4 * k, 1.1 * k); }); }
  // Platten und Schotter: jedes Steinchen mit Schatten unten rechts und Licht oben links
  const stone = (x, y, s, q, rot, tone, al) => wrap(() => { g.fillStyle = `rgba(10,10,14,${al * 0.9})`; g.beginPath(); g.ellipse(x + s * 0.22, y + s * 0.26, s, s * q, rot, 0, 7); g.fill(); g.fillStyle = `rgba(${tone},${tone},${tone + 8},${al})`; g.beginPath(); g.ellipse(x, y, s, s * q, rot, 0, 7); g.fill(); g.fillStyle = `rgba(215,222,230,${al * 0.32})`; g.beginPath(); g.ellipse(x - s * 0.25, y - s * 0.25, s * 0.5, s * q * 0.4, rot, 0, 7); g.fill(); });
  for (let i = 0; i < 46; i++) stone(r() * S, r() * S, (9 + r() * 16) * k, 0.5 + r() * 0.4, r() * 3, 70 + Math.floor(r() * 50), 0.5 + r() * 0.25);
  for (let i = 0; i < 1100; i++) stone(r() * S, r() * S, (1.4 + r() * 4.2) * k, 0.55 + r() * 0.4, r() * 3, 50 + Math.floor(r() * 90), 0.45 + r() * 0.4);
  // Kohlebröckchen
  for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S, s = (1.5 + r() * 3.5) * k; wrap(() => { g.fillStyle = 'rgba(8,9,12,0.8)'; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x + s * 0.2, y + s); g.lineTo(x - s, y + s * 0.3); g.closePath(); g.fill(); g.fillStyle = 'rgba(150,170,200,0.3)'; g.fillRect(x - s * 0.3, y - s * 0.5, s * 0.6, s * 0.3); }); }
  // feine Risse im Lehm
  g.lineCap = 'round';
  for (let i = 0; i < 40; i++) { let x = r() * S, y = r() * S; const pts = [[x, y]]; for (let q = 0; q < 4; q++) { x += (r() - 0.5) * 60 * k; y += (r() - 0.5) * 60 * k; pts.push([x, y]); } const a = 0.14 + r() * 0.2; wrap(() => { g.strokeStyle = `rgba(10,10,14,${a})`; g.lineWidth = (0.7 + r() * 0.8) * k; g.beginPath(); pts.forEach(([px, py], q) => q ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke(); }); }
  for (let i = 0; i < 5200; i++) { g.fillStyle = r() < 0.5 ? 'rgba(225,230,236,0.09)' : 'rgba(12,12,16,0.2)'; g.fillRect(r() * S, r() * S, (0.8 + r() * 1.8) * k, (0.8 + r() * 1.8) * k); }
  return c;
}
// Aufleger für die Sohle, vier Felder: Pfütze | Ruß / Kalkspur | Kohlestaub
function paintDecals(r) {
  const c = canvas(1024), g = c.getContext('2d'); g.scale(2, 2);
  const blob = (cx, cy, R, n, fill, sq = 1) => { g.fillStyle = fill; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = r() * R * 0.5, s = R * (0.3 + r() * 0.35); g.beginPath(); g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d * sq, s, s * (0.6 + r() * 0.4) * sq, r() * 3, 0, 7); g.fill(); } };
  // Pfütze: nasser Rand, dunkles Wasser, darin Spiegelungen
  blob(128, 128, 104, 9, 'rgba(10,13,18,0.3)'); blob(128, 128, 84, 9, 'rgba(5,8,13,0.86)');
  g.save(); g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 9; i++) { const x = 60 + r() * 136, y = 60 + r() * 136, w = 12 + r() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, w); gr.addColorStop(0, `rgba(150,196,214,${0.22 + r() * 0.3})`); gr.addColorStop(1, 'rgba(150,196,214,0)'); g.fillStyle = gr; g.fillRect(x - w, y - w, w * 2, w * 2); }
  g.strokeStyle = 'rgba(190,225,240,0.5)'; g.lineWidth = 1.4; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(90 + r() * 76, 90 + r() * 76, 8 + r() * 22, 3 + r() * 8, r() * 3, r() * 3, r() * 3 + 2); g.stroke(); } g.restore();
  // Ruß
  // Ein geschlossener dunkler Kreis sieht aus wie ein Loch: Ruß und Kohlestaub liegen deshalb in vielen dünnen, unruhigen Wolken mit einzelnen Körnern
  const wolke = (cx, cy, R, n, a, farbe) => { for (let i = 0; i < n; i++) { const w = r() * 6.283, d = Math.sqrt(r()) * R * 0.72, x = cx + Math.cos(w) * d, y = cy + Math.sin(w) * d, s = Math.min(R - d, R * (0.10 + r() * 0.24)), gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, `rgba(${farbe},${a * (0.5 + r())})`); gr.addColorStop(1, `rgba(${farbe},0)`); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); } };
  const korn = (cx, cy, R, n) => { for (let i = 0; i < n; i++) { const w = r() * 6.283, d = Math.sqrt(r()) * R, x = cx + Math.cos(w) * d, y = cy + Math.sin(w) * d, s = 0.5 + r() * r() * 2.6; g.fillStyle = `rgba(18,17,20,${0.35 + r() * 0.4})`; g.beginPath(); for (let k = 0; k < 5; k++) { const q = k * 1.257 + r() * 0.7, l = s * (0.6 + r() * 0.6); g.lineTo(x + Math.cos(q) * l, y + Math.sin(q) * l); } g.fill(); g.fillStyle = `rgba(120,118,126,${r() * 0.4})`; g.fillRect(x - s * 0.4, y - s * 0.6, s * 0.7, s * 0.35); } };
  wolke(384, 128, 112, 46, 0.075, '12,10,12'); korn(384, 128, 96, 120);
  // Kalkspur: heller, streifiger Belag quer über die Sohle (hier schlägt der Dampf auf)
  for (let i = 0; i < 46; i++) { const y = 296 + r() * 176, x0 = 30 + r() * 40, x1 = 226 - r() * 40, a = 0.05 + r() * 0.12; const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(196,208,206,0)'); gr.addColorStop(0.3, `rgba(196,208,206,${a})`); gr.addColorStop(0.8, `rgba(196,208,206,${a})`); gr.addColorStop(1, 'rgba(196,208,206,0)'); g.fillStyle = gr; g.fillRect(x0, y, x1 - x0, 2 + r() * 9); }
  // Kohlestaub
  wolke(384, 384, 114, 60, 0.11, '10,10,13'); korn(384, 384, 104, 420);
  return c;
}
function paintWeb() {
  const c = canvas(128), g = c.getContext('2d');
  g.strokeStyle = 'rgba(210,225,230,0.85)'; g.lineWidth = 1.3;
  for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; g.beginPath(); g.moveTo(2, 2); g.lineTo(2 + Math.cos(a) * 124, 2 + Math.sin(a) * 124); g.stroke(); }
  for (let k = 1; k <= 6; k++) { g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2, rr = k * 19 * (i % 2 ? 0.93 : 1.0); const x = 2 + Math.cos(a) * rr, y = 2 + Math.sin(a) * rr; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  return c;
}
// Dampf: weiche, längs gestreifte Schwaden (in Strahlrichtung kachelbar)
function paintSteam(r) {
  const c = canvas(256, 64), g = c.getContext('2d');
  for (let i = 0; i < 70; i++) { const x = r() * 256, y = 32 + (r() - 0.5) * 36, w = 20 + r() * 60, h = 3 + r() * 9, a = 0.06 + r() * 0.12; for (const ox of [-256, 0, 256]) { const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, w); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.translate(0, y); g.scale(1, h / w); g.translate(0, -y); g.fillStyle = gr; g.fillRect(x + ox - w, y - w, w * 2, w * 2); g.restore(); } }
  const t = tex(c, true); t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

// Alles, was über die Runs hinweg bestehen bleibt (wird beim Entsorgen einer Welt übersprungen)
let SH = null;
const erzTime = { value: 0 };
function shared() {
  if (SH) return SH;
  const r = makeRng(20249), rock = EH.an ? canvas(4) : paintRock(r), floor = EH.an ? canvas(4) : paintFloor(r);
  const keep = (o) => { o.userData.shared = true; return o; };
  const flat = keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  // Einfarbige Bausteine: Farbe pro Ecke, das gebackene Licht (samt Eigenleuchten) als eigene Größe „bake“
  flat.onBeforeCompile = (sh) => {
    sh.uniforms.erzTime = erzTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 bake;
        attribute vec3 erz;
        varying vec3 vBake;
        uniform float erzTime;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float phase = erzTime * 2.35619 + erz.y;
        transformed.x += erz.x * sin(phase);
        transformed.z += erz.x * 0.39 * cos(phase);
        vBake = bake * (1.0 + erz.z * sin(phase * 0.667));`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBake;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vBake;');
  };
  flat.customProgramCacheKey = () => 'mine-flat-erzlicht';
  const tri = keep(new THREE.RingGeometry(0.4, 0.56, 3)); tri.rotateX(-Math.PI / 2);
  SH = {
    rock: bakeify(new THREE.MeshLambertMaterial({ map: tex(rock), normalMap: reliefFrom(rock, 5), normalScale: new THREE.Vector2(1, 1), flatShading: true })),
    floor: bakeify(new THREE.MeshLambertMaterial({ map: tex(floor), normalMap: reliefFrom(floor, 6), normalScale: new THREE.Vector2(1, 1) })),
    decal: bakeify(new THREE.MeshLambertMaterial({ map: tex(paintDecals(r), true, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
    flat,
    glow: keep(new THREE.PointsMaterial({ map: GLOW, size: 1.5, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true })),
    web: keep(new THREE.MeshBasicMaterial({ map: tex(paintWeb(), true, false), transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, color: 0x9ab0b4 })),
    rockDyn: keep(new THREE.MeshLambertMaterial({ color: 0x6e6860, emissive: 0x15100c, flatShading: true })),
    rune: keep(new THREE.MeshBasicMaterial({ color: 0xff5a28, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })),
    spark: keep(new THREE.SpriteMaterial({ map: GLOW, color: 0xffa050, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })),
    steam: paintSteam(r), tri,
  };
  return SH;
}

export function buildWorld3(L, scene, Q = 1) {
  FOL0.value = 0;
  const S = shared(), HD = EH.an;   // HD: Kit Erzherz ist geladen (erzherz.js); was dort fehlt, kommt weiter aus dem alten Bausatz
  // Only this world receives the replacements. The hub and other stages keep their own kits.
  const lib = Object.create(allKits);
  for (const [id, entry] of Object.entries(allKits)) {
    if (!id.startsWith('EL_') || id.endsWith('_fern')) continue;
    const name = id.slice(3); if (hatEH(name)) continue;
    const chosen = Q < 0.7 && allKits[id + '_fern'] || entry;
    lib[name] = chosen;
    for (const p of chosen.parts) p.geo.userData.erzName = name;
  }
  const r = makeRng((L.seed * 31 + 7) >>> 0);
  const group = still(new THREE.Group()); group.name = 'mine'; scene.add(group);
  const { GS, X0, Z0, CW, CH, walk, pitCell } = L;
  const HY = (L.first || 3.15) / 3.15, WZ = L.weit ? 1.35 : 1;   // Ausbau größer als der Bausatz: Höhe und Tiefe der Türstöcke
  const range = 27 + 11 * Q; // Sichtweite der Gebiete; dahinter schluckt die Dunkelheit alles
  const mehr = { v: 0, nebel: 0 };   // in der Wächterhalle und vor ihrem Tor sieht man bis zur Wand gegenüber
  // Stimmung: Nebelfarbe und -weite, Grundlicht, Lampe am Spieler
  // Alle Stimmungen mit warmem Öllicht: dunkle, warme Schatten statt kaltem Blau; jede hat dazu ihren eigenen Ton
  const VARC = { standard: { fog: 0x0e0a08, bg: 0x090706, amb: [0.046, 0.036, 0.027], near: 2.5, far: 1, lamp: 0xffd0a0, hemi: [0x8a7058, 0x1a1410, 0.32], dust: 0xd8b888, glow: 1.6, lk: 1.45, soft: 11, tint: 0xf4dcc4, tintF: 0xf0dcc8 },
    lava: { fog: 0x220b05, bg: 0x160603, amb: [0.075, 0.026, 0.012], near: 3, far: 1, lamp: 0xffc49a, hemi: [0xb85c3a, 0x220a06, 0.44], dust: 0xffa060, glow: 1.5, lk: 1.1, soft: 9, tint: 0xffdcc8, tintF: 0xf8d8c4 },
    zerfall: { fog: 0x100d0a, bg: 0x0a0807, amb: [0.04, 0.033, 0.025], near: 2, far: 0.9, lamp: 0xffd8a8, hemi: [0x7a6a52, 0x18140e, 0.3], dust: 0xe0cca8, glow: 1.5, lk: 1.4, soft: 10.5, tint: 0xecdcc8, tintF: 0xe8dac8 },
    nebel: { fog: 0x252c2a, bg: 0x131817, amb: [0.04, 0.046, 0.044], near: 0.6, far: 0.62, lamp: 0xffe0bc, hemi: [0x7a8a80, 0x1a1e1c, 0.38], dust: 0xc8c8b4, glow: 2.4, lk: 1.35, soft: 10.5, tint: 0xe6e2d8, tintF: 0xe4e0d6 } };
  const VC = VARC[L.variant] || VARC.standard;
  S.rock.color.set(VC.tint); S.floor.color.set(VC.tintF); S.decal.color.set(VC.tintF);
  const fog = new THREE.Fog(VC.fog, VC.near, (range - 1.5) * VC.far), background = new THREE.Color(VC.bg);
  const PP = (p, a, y, q) => p.horiz ? V(a, y, q) : V(q, y, a); // Punkt an einer Schlucht: a längs der Strecke, q quer

  // ================================================================ Gebackenes Licht
  const hash = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const moebel = []; if (HD) kammern(L, hash, (n, m) => moebel.push([n, m]));   // Plätze und ihre Lampen vor dem Licht festlegen
  const LB = 8, buckets = new Map(), LR = 13;
  for (const l of L.lamps) for (let bx = Math.floor((l.x - (l.R || LR)) / LB); bx <= Math.floor((l.x + (l.R || LR)) / LB); bx++) for (let bz = Math.floor((l.z - (l.R || LR)) / LB); bz <= Math.floor((l.z + (l.R || LR)) / LB); bz++) { const k = bx * 1000 + bz; (buckets.get(k) || buckets.set(k, []).get(k)).push(l); }
  const AMB = VC.amb;
  function light(x, y, z, out, los = true) {
    let R = AMB[0], G = AMB[1], B = AMB[2];
    const list = buckets.get(Math.floor(x / LB) * 1000 + Math.floor(z / LB));
    if (list) for (const l of list) {
      const dx = x - l.x, dy = y - l.y, dz = z - l.z, dh = Math.hypot(dx, dz), d = Math.hypot(dh, dy);
      const lr = l.R || LR; if (d > lr) continue;
      if (los && dh > 1.2) { const n = Math.ceil(dh / 0.45); let hit = false; for (let i = 1; i < n - 1; i++) { if (!L.walkAt(l.x + dx * i / n, l.z + dz * i / n)) { hit = true; break; } } if (hit) continue; }
      const k = l.k * 1.15 * (l.hidden ? 1 : VC.lk) / (1 + d * d / (l.soft || VC.soft)) * (1 - d / lr) * (1 - d / lr);
      R += l.c[0] * k; G += l.c[1] * k; B += l.c[2] * k;
    }
    out[0] = R; out[1] = G; out[2] = B; return out;
  }

  if (HD) lichtfeld(L, AMB, VC, LR);
  const verdeckt = HD ? sichtfeld(L, range + 4, mehr) : null;
  const HO = L.hoehle, grosseHoehle = HD && !!HO && stadtDa(), TOR = HO ? { x: HO.gx, z: HO.zS - 0.1 } : { x: L.entry.x, z: L.entry.z + 3.7 };   // große Höhle mit der Bergmannsstadt (stadt3.js), im Süden das Tor nach draußen

  // ================================================================ Fels: Sohle, Stöße, Firste und Schluchtwände aus dem Raster
  const FRAC = [0, 0.2, 0.48, 0.8, 1], LEAN = [0, -0.1, -0.2, 0.05, 0.5], AMP = [0, 0.15, 0.22, 0.2, 0.22], TOP = 4;
  // Wo etwas am Stoß hängt (Rohr, Erzader, Leiter), bleibt der Fels glatter, sonst schwebt es vor der Wand
  const calmSpots = [...L.props.filter(p => p.wall || p.flat || p.lean), ...L.vents.map(v => ({ x: v.px, z: v.pz })), ...(HD ? [{ n: 'Door', x: TOR.x, z: TOR.z }] : []), ...(L.moebel || []).filter(q => HD && haengt(q[2])).map(q => ({ n: q[2], x: q[0], z: q[1] }))];
  const calm = (x, z) => { for (const c of calmSpots) { const w = HD && /Door|Arch/.test(c.n || '') ? 2.6 : 1.5; if (Math.abs(c.x - x) < w && Math.abs(c.z - z) < w) return w > 2 ? 0 : 0.2; } return 1; };
  const vcache = new Map(), tmpL = [0, 0, 0];
  // Eckpunkt (i, j) des Rasters auf Höhe level 0..4: Lage und gebackene Farbe
  function vert(i, j, level) {
    const key = (i * 1024 + j) * 8 + level; let v = vcache.get(key); if (v) return v;
    const x = X0 + i * GS, z = Z0 + j * GS;
    // Richtung zum begehbaren Raum (Summe über die vier Zellen um die Ecke)
    let nx = 0, nz = 0, open = 0, pits = 0;
    for (const [di, dj] of C4) { const w = walk(i + di, j + dj); if (w) open++; if (pitCell(i + di, j + dj)) pits++; const s = w ? 1 : -1; nx += s * (di + 0.5); nz += s * (dj + 0.5); }
    const nl = Math.hypot(nx, nz), edge = open > 0 && open < 4;
    if (nl > 1e-6) { nx /= nl; nz /= nl; }
    const H = L.ceilAt(x, z);
    let px = x, pz = z, py = FRAC[level] * H;
    if (edge) {
      const c = level < TOP ? calm(x, z) : 1, a = hash(i, j, level) * 6.283, m = hash(j, i, level + 7) * AMP[level] * c;
      const band = level && level < TOP ? Math.sin(x * 0.8 + z * 1.1 + level * 2.3) * 0.08 * c : 0, ln = (LEAN[level] * c + band) * (H / 3.15);
      px += nx * ln + Math.cos(a) * m; pz += nz * ln + Math.sin(a) * m;
    } else if (level === 0 && pits > 0 && pits < 4) { px += (hash(i, j, 5) - 0.5) * 0.2; pz += (hash(j, i, 6) - 0.5) * 0.2; } // Abbruchkante der Schlucht: nicht wie mit dem Lineal
    if (level === TOP) py += (hash(i, j, 11) - 0.5) * 0.4;
    if (!HD) light(x + nx * 0.35, Math.max(0.2, py - 0.2), z + nz * 0.35, tmpL);
    const tint = level === 0 ? 0.92 + hash(i, j, 3) * 0.2 : level === TOP ? 0.72 : 0.85 + hash(i, j, level + 20) * 0.25;
    v = { x: px, y: py, z: pz, r: tmpL[0] * tint, g: tmpL[1] * tint, b: tmpL[2] * tint, ao: level === 0 ? (edge ? 0.55 : pits ? 0.8 : 1) : level === TOP ? (edge ? 0.5 : 0.72) : level === 1 ? 0.86 : 0.98 };
    vcache.set(key, v); return v;
  }
  // Eckpunkt einer Schluchtwand in der Tiefe k 1..3 (0 = Kante, gemeinsam mit der Sohle)
  const PY = [0, -0.8, -3.1, -DEPTH], PLEAN = [0, 0.2, -0.14, 0.22], PAMP = [0, 0.14, 0.3, 0.24], PTINT = [1, 0.8, 0.62, 0.5];
  function pvert(i, j, k) {
    if (!k) return vert(i, j, 0);
    const key = (i * 1024 + j) * 8 + 4 + k; let v = vcache.get(key); if (v) return v;
    const x = X0 + i * GS, z = Z0 + j * GS;
    let nx = 0, nz = 0; // zeigt aus der Schlucht hinaus in den Fels
    for (const [di, dj] of C4) { const s = pitCell(i + di, j + dj) ? -1 : 1; nx += s * (di + 0.5); nz += s * (dj + 0.5); }
    const nl = Math.hypot(nx, nz); if (nl > 1e-6) { nx /= nl; nz /= nl; }
    let px = x, pz = z, py = PY[k] + (hash(i, j, 30 + k) - 0.5) * (k === 3 ? 0.5 : 0.3);
    if (nl > 1e-6) { const a = hash(i, j, 40 + k) * 6.283, m = hash(j, i, 50 + k) * PAMP[k]; px += nx * PLEAN[k] + Math.cos(a) * m; pz += nz * PLEAN[k] + Math.sin(a) * m; }
    if (!HD) light(x - nx * 0.4, py + 0.3, z - nz * 0.4, tmpL);
    const tint = PTINT[k] * (0.85 + hash(i, j, 60 + k) * 0.3);
    v = { x: px, y: py, z: pz, r: tmpL[0] * tint, g: tmpL[1] * tint, b: tmpL[2] * tint, ao: PTINT[k] };
    vcache.set(key, v); return v;
  }
  const saalDa = grosseHoehle && !!L.saele?.length && arenaDa(3) && aussenstoffe(3, 'WE3_');   // große Hallen am Rand (saele3.js)
  const shell = new Map(); // Gebiet -> { rock, floor, cx, cz }
  const part = () => ({ pos: [], col: [], uv: [] });
  const bucket = (i, j) => { const k = Math.floor(i / CHUNK) + ',' + Math.floor(j / CHUNK); let b = shell.get(k); if (!b) { b = { rock: part(), floor: part(), cx: (Math.floor(i / CHUNK) + 0.5) * CHUNK * GS + X0, cz: (Math.floor(j / CHUNK) + 0.5) * CHUNK * GS + Z0 }; shell.set(k, b); } return b; };
  const TR = 3.2, TF = 2.4; // Meter je Wiederholung der Fels- und der Sohlentextur
  const tri = (b, a, c, d, mode) => { for (const v of [a, c, d]) { b.pos.push(v.x, v.y, v.z); b.col.push(v.r, v.g, v.b); if (mode === 1) b.uv.push((v.x + v.z) / TR, v.y / TR); else if (mode === 2) b.uv.push(v.x / TF, v.z / TF); else b.uv.push(v.x / TR, v.z / TR); } };
  const schale = HD ? felsschale(L, calm) : null, quad = HD ? schale.quad : (b, p0, p1, p2, p3, mode) => { tri(b, p0, p1, p2, mode); tri(b, p0, p2, p3, mode); };
  // Halle der Zwergenkönige: Mauer, Kuppel und Boden kommen aus dem Baukasten. 1 = kein Fels und keine Sohle, 2 = nur Sohle (Rand, Nische und Torlaibung)
  const AH = L.arena, bau3 = L.arenaBau && arenaDa(3), inHalle = (i, j) => { if (!bau3) return 0; const x = X0 + (i + 0.5) * GS - AH.x, z = Z0 + (j + 0.5) * GS - AH.z, d = Math.hypot(x, z); return d < 18.6 ? 1 : d < 21.2 || z > 0 && Math.abs(x) < 3.4 && z < 22.2 ? 2 : 0; };
  for (let j = 1; j < CH - 1; j++) for (let i = 1; i < CW - 1; i++) {
    if (!walk(i, j)) continue; const halle = inHalle(i, j); if (halle === 1) continue; if (grosseHoehle && Z0 + (j + 0.5) * GS > HO.zN || saalDa && L.imSaal[i + j * CW]) { bucket(i, j); continue; }
    bucket(i, j); const b = HD ? schale.bucket(i, j) : bucket(i, j), pit = pitCell(i, j);
    if (pit) quad(b.rock, pvert(i, j, 3), pvert(i, j + 1, 3), pvert(i + 1, j + 1, 3), pvert(i + 1, j, 3), 0);
    else quad(b.floor, vert(i, j, 0), vert(i, j + 1, 0), vert(i + 1, j + 1, 0), vert(i + 1, j, 0), 2);
    if (halle) continue;
    quad(b.rock, vert(i, j, TOP), vert(i + 1, j, TOP), vert(i + 1, j + 1, TOP), vert(i, j + 1, TOP), 0);
    // Stöße zu den vier Nachbarn (Ecken so geordnet, dass die Fläche in den Gang zeigt), in Schluchten zusätzlich die Wand nach unten
    const sides = [[i, j, i + 1, j, 0, -1], [i + 1, j, i + 1, j + 1, 1, 0], [i + 1, j + 1, i, j + 1, 0, 1], [i, j + 1, i, j, -1, 0]];
    for (const [ai, aj, bi, bj, di, dj] of sides) {
      if (!walk(i + di, j + dj)) for (let k = 0; k < TOP; k++) quad(b.rock, vert(ai, aj, k), vert(bi, bj, k), vert(bi, bj, k + 1), vert(ai, aj, k + 1), 1);
      if (pit && !pitCell(i + di, j + dj)) for (let k = 0; k < 3; k++) quad(b.rock, pvert(ai, aj, k + 1), pvert(bi, bj, k + 1), pvert(bi, bj, k), pvert(ai, aj, k), 1);
    }
  }
  const sitz = grosseHoehle ? hoehlenschale(L, schale, vert, TOR) : null, sitze = saalDa ? L.saele.map(s => saalschale(L, schale, vert, s)) : [];
  if (saalDa) aufsetzen(L, shell);
  const chunks = [], chunkOf = new Map();
  const werk = new Zellwerk(still(new THREE.Group()), { range, mehr, verdeckt }); group.add(werk.parent);   // Fels, Sohle und Gerät: je Material ein Netz (cells.js)
  const shellGeo = (p) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2)); g.computeVertexNormals(); return g; };
  if (HD) schale.bau(werk, VC); else {
  werk.ausTeilen([...shell].map(([key, b]) => ({ key, geo: shellGeo(b.rock) })), S.rock);
  werk.ausTeilen([...shell].filter(([, b]) => b.floor.pos.length).map(([key, b]) => ({ key, geo: shellGeo(b.floor) })), S.floor); }
  for (const [k, b] of shell) {
    const cg = new THREE.Group(); group.add(cg);   // bewegliche Teile des Gebiets
    const c = { key: k, x: b.cx, z: b.cz, r: CHUNK * GS * 0.75, group: cg, range }; chunks.push(c); chunkOf.set(k, c);
  }
  const ckey = (x, z) => Math.floor((x - X0) / GS / CHUNK) + ',' + Math.floor((z - Z0) / GS / CHUNK);
  const attach = (o, x, z) => { (chunkOf.get(ckey(x, z))?.group || group).add(o); return o; }; // bewegliche Teile hängen am Gebiet (gleiche Sichtweite)

  // ================================================================ Ausbau und Gerät (zusammengefasst je Gebiet und Material)
  const batch = HD ? grubenbatch(range, verdeckt, mehr) : new StaticBatch({ range, mehr }), steht = [], setze = (name, m) => { const n = lib[name]?.hd === 'EH' ? name : 'EH_' + name; if (Math.abs(m.elements[13]) < 0.3 && (WIRFT.test(name) || /^Tuerstock/.test(name))) steht.push([n, m]); return batch.add(n, m); };   // setze: Baustein aus Erzherz, Licht kommt aus dem Lichtfeld
  const freiteile = [], setzeFrei = (n, m) => freiteile.push([n, m]);   // Bausteine anderer Baukästen, eigener Stapel
  const tmpC = [0, 0, 0];
  // Geometrie mit einheitlichem gebackenem Licht am Standort versehen und einreihen
  function put(geo, mat, m, lx, ly, lz, k = 1, tint) {
    light(lx, ly, lz, tmpC, L.walkAt(lx, lz));
    const g = geo.clone(), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = tmpC[0] * k; col[i * 3 + 1] = tmpC[1] * k; col[i * 3 + 2] = tmpC[2] * k; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    batch.addGeo(g, bakedMat(mat, tint), m, HD ? '' : ckey(lx, lz));
  }
  // Einfarbige Teile (der ganze Minen-Bausatz) landen ohne Rücksicht auf ihr Material in EINEM Mesh je Gebiet
  const flat = new Map(), nm = new THREE.Matrix3(), tv = V();
  const glowOf = (mat) => { const e = mat.emissive; return (e && (e.r + e.g + e.b) > 0.01) ? (/Kristall/.test(mat.name) ? 1.0 : /Rune|Pilz/.test(mat.name) ? 1.1 : 1.6) : 0; };
  // b = Sammelbecken { pos, nor, col, bake }, lr = Licht am Standort, emis = andere Leuchtfarbe (Warnlampen)
  function flatInto(b, geo, mat, m, lr, k = 1, emis = null, kTri = null) {
    const G = geo.attributes, C = G.color, P = werte(G.position), N = werte(G.normal), F = C && werte(C), fs = C?.itemSize;
    const I = geo.index?.array, n = I ? I.length : G.position.count, e = emis || mat.emissive;
    const id = geo.userData.erzName, painted = id && C;
    const swing = id === 'Kette' || id === 'Grubenlampe' || id === 'Grubenlampe_Gruen';
    const phase = m.elements[12] * .61 + m.elements[14] * .47;
    const ei = id ? Math.min(1, glowOf(mat)) : glowOf(mat);
    const pulse = id && ei && !emis && !/Warn|Licht|Gruen/.test(mat.name) ? .13 : 0;
    const dim = /Kristall/.test(mat.name) ? .22 : 1;
    b.erz ||= [];
    nm.getNormalMatrix(m); const mr = mat.color.r * dim, mg = mat.color.g * dim, mb = mat.color.b * dim, er = ei ? e.r * ei : 0, eg = ei ? e.g * ei : 0, eb = ei ? e.b * ei : 0;
    for (let q = 0; q < n; q++) {
      const i = I ? I[q] : q, kk = kTri ? k * kTri(Math.floor(q / 3)) : k;
      tv.fromArray(P, i * 3).applyMatrix4(m);
      b.pos.push(tv.x, tv.y, tv.z);
      b.erz.push(swing ? Math.max(0, m.elements[13]-tv.y)*.081 : 0, phase, pulse);
      tv.fromArray(N, i * 3).applyMatrix3(nm).normalize();
      b.nor.push(tv.x, tv.y, tv.z);
      const r = painted ? F[i * fs] * dim : mr, g = painted ? F[i * fs + 1] * dim : mg, a = painted ? F[i * fs + 2] * dim : mb;
      b.col.push(r,g,a);
      b.bake.push(r*lr[0]*kk+er, g*lr[1]*kk+eg, a*lr[2]*kk+eb);
    }
  }
  const flatGeo = (b) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); g.setAttribute('bake', new THREE.Float32BufferAttribute(b.bake, 3)); g.setAttribute('erz', new THREE.Float32BufferAttribute(b.erz, 3)); return g; };
  function putFlat(geo, mat, m, lx, ly, lz, k = 1, emis, kTri) {
    light(lx, ly, lz, tmpC, L.walkAt(lx, lz)); // Teile, die im Fels stecken (Säulen, Geröll), ohne Sichtprüfung
    const ck = ckey(lx, lz); let b = flat.get(ck); if (!b) { b = { pos: [], nor: [], col: [], bake: [] }; flat.set(ck, b); }
    flatInto(b, geo, mat, m, tmpC, k, emis, kTri);
  }
  // Baustein setzen. o: { k Helligkeit, lean Neigung, lx/ly/lz Messpunkt des Lichts, emis Leuchtfarbe }
  const model = (name, x, y, z, rot = 0, s = 1, k = 1, o = {}) => { const e = lib[name]; if (!e) { console.warn('Baustein fehlt:', name); return; } const m = mtx(x, y, z, rot, s, o.lean || 0); if (o.roll) m.multiply(M4().makeRotationZ(o.roll)); if (o.lang) m.multiply(M4().makeScale(1, 1, o.lang)); if (e.hd === 'EH') { setze(o.eben ? name : spielart(name, x, z), m); return; } for (const p of e.parts) (p.mat.map ? put : putFlat)(p.geo, p.mat, m, o.lx ?? x, o.ly ?? y + 1.0, o.lz ?? z, k, p.mat.map ? undefined : o.emis); };

  // ---- Holz: Stämme und Bretter mit der Holztextur des Dorf-Pakets (Maserung längs)
  const woodSrc = findMat('MI_WoodTrim', 0x6a4a2c);
  const WOOD_NEW = 0xc8b8a0, WOOD_OLD = 0x7a8a72;
  function log0(a, b, rad, dark = true) {
    const d = b.clone().sub(a), len = d.length(), g = new THREE.CylinderGeometry(rad * 0.94, rad, len, 7, 1);
    const uv = g.attributes.uv, u0 = r() * 3, v0 = dark ? 0.37 : 0.04, vh = dark ? 0.18 : 0.22;
    for (let i = 0; i < uv.count; i++) { const cu = uv.getX(i), cv = uv.getY(i); uv.setXY(i, u0 + cv * len / 2.0, v0 + cu * vh); }
    g.applyMatrix4(M4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), V(1, 1, 1)));
    return g;
  }
  function board0(cx, cy, cz, sx, sy, sz, rotY = 0, rotZ = 0) {
    const g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv, u0 = r() * 3, long = Math.max(sx, sz);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * long / 2.0, 0.05 + uv.getY(i) * 0.2);
    g.applyMatrix4(M4().makeRotationY(rotY).multiply(M4().makeRotationZ(rotZ))); g.translate(cx, cy, cz); return g;
  }
  const merge = (list) => { // einfache Zusammenfassung (position, normal, uv)
    let n = 0; for (const g of list) n += (g.index ? g.index.count : g.attributes.position.count);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return out;
  };
  // Türstock: zwei Stempel, eine Kappe. w = lichte Breite der Strecke
  function frameGeo(w, kind) {
    const h = w / 2, parts = [];
    if (kind === 'neu' || kind === 'alt') {
      const sag = kind === 'alt' ? 0.16 + r() * 0.14 : 0;
      parts.push(log0(V(-h + 0.16, 0, 0), V(-h + 0.4, 2.9, 0), 0.115), log0(V(h - 0.16, 0, 0), V(h - 0.4 - (kind === 'alt' ? 0.12 : 0), 2.9 - sag * 0.4, 0), 0.115));
      if (sag) { parts.push(log0(V(-h + 0.12, 2.98, 0), V(0.1, 2.98 - sag, 0), 0.125), log0(V(-0.05, 2.9 - sag, 0), V(h - 0.2, 2.94 - sag * 0.4, 0), 0.12)); parts.push(log0(V(-h + 0.3, 1.5, 0.05), V(-h + 1.25, 2.85, 0.05), 0.07)); }
      else { parts.push(log0(V(-h + 0.1, 2.99, 0), V(h - 0.1, 2.99, 0), 0.125)); parts.push(board0(-h + 0.52, 2.86, 0, 0.26, 0.09, 0.2), board0(h - 0.52, 2.86, 0, 0.26, 0.09, 0.2));
        // Kopfbänder und Keile: der neue Ausbau ist sauber gezimmert
        parts.push(log0(V(-h + 0.34, 2.2, 0.04), V(-h + 1.0, 2.9, 0.04), 0.06), log0(V(h - 0.34, 2.2, 0.04), V(h - 1.0, 2.9, 0.04), 0.06)); }
    } else { // gebrochen: ein Stumpf steht, Kappe hängt schräg, zweiter Stempel liegt
      parts.push(log0(V(-h + 0.16, 0, 0), V(-h + 0.34, 2.2, 0.1), 0.115), log0(V(-h + 0.3, 2.3, 0), V(h * 0.4, 0.2, 0.5), 0.12), log0(V(h - 0.5, 0.12, -0.6), V(h - 0.2, 0.14, 1.5), 0.11), log0(V(h - 0.16, 0, 0), V(h - 0.22, 0.9, -0.05), 0.115));
    }
    return merge(parts);
  }
  const frameCache = new Map();
  let freshFrame = 0; const ecken = new Map(), ort = (q) => q.x.toFixed(1) + '|' + q.z.toFixed(1);   // freie Innenecke der alten Türstöcke (dort hängen die Spinnweben)
  for (const [nr, f] of L.frames.entries()) {
    const key = f.w.toFixed(1) + f.kind + (f.kind === 'neu' ? Math.floor(r() * 2) : Math.floor(r() * 3));
    let g = frameCache.get(key); if (!g) { g = frameGeo(f.w, f.kind); frameCache.set(key, g); }
    const m = M4().compose(V(f.x, -Math.abs(Math.sin(f.tilt)) * (f.w / 2 - 0.16), f.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.rot, f.tilt)), V(1, 1, 1));   // schiefer Türstock: beide Stempel stehen auf der Sohle, keiner hängt
    if (f.kind === 'neu' && ++freshFrame % 4 === 1) {
      m.scale(V(f.w / 4, HY, WZ)); if (hatEH('Strecke')) { setze('Strecke', m); continue; }
      for (const p of lib.Strecke.parts) putFlat(p.geo, p.mat, m, f.x, 2.2, f.z, 1.24);
      continue;
    }
    const hd = HD && tuerstock(f.w, f.kind, nr * 5 + (nr >> 2)); if (hd) { m.scale(V(hd.sx, HY, WZ)); if (nr % 2) m.multiply(M4().makeRotationY(Math.PI)); setze(hd.name, m); if (f.kind === 'alt') ecken.set(ort(f), m.clone().multiply(mtx(f.w > 3.6 ? 1.41 : 1.01, 2.66, 0.02, Math.PI))); continue; }
    m.scale(V(1, HY, WZ)); put(g, woodSrc, m, f.x, 2.2, f.z, 1, f.kind === 'neu' ? WOOD_NEW : WOOD_OLD);
  }
  // Verzug: Bretter unter der Firste zwischen zwei Türstöcken
  for (const [nr, p] of L.planks.entries()) {
    const hd = HD && verzug(p.w, p.old, nr); if (hd) { setze(hd.name, mtx(p.x, 0, p.z, p.rot + (nr % 3 === 1 ? Math.PI : 0), V(hd.sx, HY, 1.5))); continue; }
    const parts = [], n = Math.floor(p.w / 0.5);
    for (let i = 0; i < n; i++) { if (r() < (p.old ? 0.4 : 0.15)) continue; const x = -p.w / 2 + 0.45 + i * (p.w - 0.9) / Math.max(1, n - 1); const droop = p.old && r() < 0.3 ? 0.35 : 0; parts.push(board0(x, 3.1 - droop * 0.5, 0, 0.2, 0.035, 2.5, (r() - 0.5) * 0.06, 0).applyMatrix4(M4().makeRotationX(droop * 0.25))); }
    if (parts.length) put(merge(parts), woodSrc, mtx(p.x, 0, p.z, p.rot), p.x, 2.6, p.z, 0.9, p.old ? WOOD_OLD : WOOD_NEW);
  }
  // Königsstrecken: Steinbögen, Wandpfeiler, Pflaster (Bauteile der Wächterhalle und der Stadt im Licht der Grube)
  if (HD) { for (const b of L.boegen || []) model('Portalbogen', b.x, 0, b.z, b.rot, V(b.w / 6.25, 1.04, 0.85), 1);
    if (saalDa) { for (const b of L.pfeiler) if (allKits.WE3_Pfeiler) setzeFrei('WE3_Pfeiler', mtx(b.x, 0, b.z, b.rot, V(0.68, 0.66, 0.6))); for (const b of L.pflaster) if (allKits.B3_Pflaster) setzeFrei('B3_Pflaster', mtx(b.x, 0, b.z, b.rot)); } }
  // Wegweiser: Pfahl mit Pfeilbrett in Richtung des richtigen Wegs
  for (const s of L.signs) {
    model('Wegweiser',s.x,0,s.z,s.dir-Math.PI/2,1,1.3);
  }
  // Kohleflöz: schwarzes, kantiges Band am Stoß. Jede Bruchfläche fängt das Licht anders (Glanzkohle)
  const coalMat = findMat('Mine_Kohle', 0x17181e), coalGlint = findMat('Mine_Kohleglanz', 0x2c3442);
  // Hinter den Brocken liegt eine zerklüftete Kohleschicht, sonst schiene zwischen ihnen der braune Fels durch. Gleicher Stoff wie die Brocken, also kein eigener Zeichenaufruf
  const schicht = new Map(), kohleschicht = (name, nr) => {
    const teil = lib['EH_' + name]?.parts.find(p => p.geo.attributes.uv && p.geo.attributes.color); if (!teil) return null; const k = name + nr % 4; if (schicht.has(k)) return schicht.get(k);
    const G = teil.geo.attributes, X = [-0.5, -0.27, 0, 0.27, 0.5], Y = [0.36, 0.66, 1.0, 1.4, 1.8], P = [], I = [], z01 = (i, j, q) => { const s = Math.sin(i * 12.9898 + j * 78.233 + (nr % 4) * 37.7 + q * 4.1) * 43758.5453; return s - Math.floor(s); };
    for (let j = 0; j < 5; j++) for (let i = -1; i < 6; i++) { const rand = i < 0 || i > 4, u = Math.max(0, Math.min(4, i)); P.push(X[u] + (u % 4 ? (z01(u, j, 1) - 0.5) * 0.12 : 0), Y[j] + (z01(u % 4 ? u : 0, j, 2) - 0.5) * (j % 4 ? 0.12 : 0.24), rand ? -0.3 : j % 4 && u % 4 ? -0.05 + z01(u, j, 3) * 0.06 : j % 4 ? -0.08 : -0.12); }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const a = j * 7 + i; I.push(a, a + 1, a + 8, a, a + 8, a + 7); }
    const g = new THREE.BufferGeometry(), n = P.length / 3, F = new Float32Array(n * G.color.itemSize).fill(0.13), T = new Float32Array(n * 2); if (G.color.itemSize === 4) for (let i = 3; i < F.length; i += 4) F[i] = 1; for (let i = 0; i < n; i++) { T[i * 2] = G.uv.getX(0); T[i * 2 + 1] = G.uv.getY(0); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(F, G.color.itemSize)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); const e = { geo: g, mat: teil.mat }; schicht.set(k, e); return e;
  };
  for (const s of L.seams) {
    const along = s.horiz ? [1, 0] : [0, 1], out = s.horiz ? [0, s.side] : [s.side, 0];
    const wx = s.x + out[0] * (s.w / 2), wz = s.z + out[1] * (s.w / 2), n = Math.ceil(s.len / 0.42), pos = [], shine = [];
    const pt = (t, y, d) => [wx + along[0] * t - out[0] * d, y, wz + along[1] * t - out[1] * d];
    if (hatEH('Floez_1')) {   // Meterstücke, Schauseite in den Gang; an Öffnungen bleibt die Wand frei
      const N = Math.max(1, Math.round(s.len)), sx = s.len / N, rot = Math.atan2(-out[0], -out[1]);
      for (let i = 0; i < N; i++) { const t = -s.len / 2 + (i + 0.5) * sx, frei = (q, d) => { const w = pt(t + q * sx, 0, d); return L.walkAt(w[0], w[2]); }; let d = 0.2; while (d > -1.8 && frei(0, d)) d -= 0.1;   // bis an den echten Fels
        if (d === 0.2 || d <= -1.8 || frei(-0.42, d - 0.12) || frei(0.42, d - 0.12)) continue; const w = pt(t, 0, d + 0.07); const name = 'Floez_' + (1 + (i + Math.round(s.x) & 1)), m = mtx(w[0], 0, w[2], rot, V(sx * 1.04, 1, 1)), k = kohleschicht(name, i); setze(name, m); if (k) batch.addGeo(k.geo, k.mat, m); }
      continue;
    }
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const t = -s.len / 2 + i * s.len / n, end = i === 0 || i === n ? 0.5 : 1;
      { const q = pt(t, 0, -0.2); if (L.walkAt(q[0], q[2])) { prev = null; continue; } }   // hier ist keine Wand (Kammer, Kreuzung): Band aussetzen
      const row = [pt(t, 0.95 + (0.6 + r() * 0.4) * end, 0.0), pt(t + (r() - 0.5) * 0.16, 1.28 + r() * 0.12, (0.07 + r() * 0.08) * end), pt(t + (r() - 0.5) * 0.2, 0.92 + r() * 0.14, (0.11 + r() * 0.1) * end), pt(t + (r() - 0.5) * 0.16, 0.6 + r() * 0.1, (0.06 + r() * 0.08) * end), pt(t, 0.95 - (0.5 + r() * 0.25) * end, 0.01)];
      if (prev) for (let q = 0; q < 4; q++) for (const [a, b, c] of [[prev[q], prev[q + 1], row[q]], [row[q], prev[q + 1], row[q + 1]]]) { pos.push(...a, ...b, ...c); shine.push(r() < 0.14 ? 1.5 + r() * 1.1 : 0.45 + r() * 0.45); }
      prev = row;
    }
    const mk = (flip) => { const p = pos.slice(); if (flip) for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
    // beide Seiten sichtbar machen (Reihenfolge der Ecken hängt von der Wandseite ab)
    const lx = wx - out[0] * 0.6, lz = wz - out[1] * 0.6;
    putFlat(mk(false), coalGlint, M4(), lx, 1.2, lz, 1.3, null, (t) => shine[t]); putFlat(mk(true), coalGlint, M4(), lx, 1.2, lz, 1.3, null, (t) => shine[t]);
  }
  // Gleise, Drehplatten, Loren, Geröll, Kisten …
  // Anchors on the actual roof, including the taller station chambers.
  const cable = new THREE.CylinderGeometry(.013,.013,1,5);
  const chainMetal = new THREE.MeshLambertMaterial({color:0x8997a9});
  function suspend(x,y,z) {
    const h = Math.max(.12,L.ceilAt(x,z) - y + .42);
    if (hatEH('Haengeseil')) { setze('Haengeseil', mtx(x, y + h / 2 - .022, z, 0, V(1, h, 1))); if (hatEH('Deckenhaken')) setze('Deckenhaken', mtx(x, Math.min(L.ceilAt(x, z) + 0.04, y + h), z, x * 7)); return; }
    putFlat(cable,chainMetal,mtx(x,y+h/2-.022,z,0,V(1,h,1)),x,y-.23,z);
  }
  const drips = [], finds = ['Proben','Helm','Vesper','Kerzen','Vermessung','Marken'];
  let crate = 0;
  for (const q of L.rails) model('Gleis', q.x, 0.0, q.z, q.rot, 1, 1, { lang: q.l });
  for (const o of L.leben || []) setze(o.n, mtx(o.x, o.y, o.z, o.rot, o.s));   // Seitengrotten (lebensplan.js)
  const live = [];
  for (const p of L.props) {
    if (hatEH(p.n) && ['Dampfwinde', 'Bohrer', 'Geode', 'Feuerkorb'].includes(p.n)) { setze(p.n, mtx(p.x, p.y, p.z, p.rot, p.s)); continue; }   // Bewegung steckt im Kit
    if (LIVE[p.n]) { live.push(p); continue; }   // bewegte Bausteine: eigene Objekte, siehe unten
    // Messpunkt des Lichts: an der Firste darunter, am Stoß ein Stück im Gang
    const o = p.top ? { ly: p.y - 0.9 } : (p.wall || p.flat) ? { lx: p.x - Math.sin(p.rot) * 0.55, lz: p.z - Math.cos(p.rot) * 0.55, ly: p.y + (p.wall ? 0 : 1) } : p.lean ? { lean: p.lean, lx: p.x - Math.sin(p.rot) * 0.4, lz: p.z - Math.cos(p.rot) * 0.4 } : {};
    // Was am Stoß hängt, wird an den echten Fels gesetzt: In Kammern und an Kreuzungen liegt die Wand weiter außen als die
    // gedachte Streckenwand, dort schwebte die Erzader sonst frei im Gang. Ist kein Fels in Reichweite, entfällt das Teil.
    let px = p.x, pz = p.z;
    if ((p.wall || p.flat) && p.n !== 'Dampfrohr') {
      const ox = Math.sin(p.rot), oz = Math.cos(p.rot); let d = -0.7, hit = false;
      for (; d <= 3.2; d += 0.05) if (!L.walkAt(p.x + ox * d, p.z + oz * d)) { hit = true; break; }
      if (!hit) continue;
      const want = p.wall ? d + 0.03 : d - 0.03;                       // Erzadern stecken leicht im Fels, Werkzeug und Leitern lehnen davor
      if (Math.abs(want - (p.wall ? 0.02 : -0.02)) > 0.08) { px = p.x + ox * want; pz = p.z + oz * want; if (o.lx != null) { o.lx = px - ox * 0.55; o.lz = pz - oz * 0.55; } }
    }
    if (p.n === 'Kette') suspend(px,p.y,pz);
    // Keep parked vehicles on the floor when there is no track underneath.
    let y = p.y;
    if (p.roll) o.roll = p.roll; else if (p.n === 'Lore' || p.n === 'Lore_Ladung') {
      y = L.rails.some(q => { const laengs = q.rot ? q.x-px : q.z-pz, quer = q.rot ? q.z-pz : q.x-px; return Math.abs(quer) < .6 && Math.abs(laengs) < 1.25 * q.l; }) ? .15 : .006;
    }
    const eh = lib[p.n]?.hd === 'EH'; if (eh && (p.n === 'CrateWooden' || p.n === 'BucketWooden_1')) y -= .035;   // steht im Schotter statt knapp darüber
    if (p.n === 'CrateWooden') {
      // Fund auf dem Deckel. Bei der Sprengstoffkiste liegt der Deckel schräg: Der Fund liegt mit ihm schräg; Kerzen und Markentafel brauchen eine gerade Kiste.
      const find = finds[crate++ % finds.length], schief = eh && spielart(p.n, px, pz) === 'CrateWooden_2'; o.eben = find === 'Kerzen' || find === 'Marken';
      if (schief && !o.eben) model(find, px + .15 * p.s * Math.cos(p.rot), y + .708 * p.s, pz - .15 * p.s * Math.sin(p.rot), p.rot, p.s, 1.65, { roll: .226 }); else model(find, px, y + (eh ? .774 : .8) * p.s, pz, p.rot, p.s, 1.65);
    }
    model(p.n, px, y, pz, p.rot, p.s, p.k || 1, o);
    if (p.n === 'Stalaktit') drips.push([p.x, p.y - 1.0 * p.s, p.z]);
  }
  // Kleine Brocken am Fuß der Stöße (aus dem Raster gestreut, überall gleich für denselben Seed)
  for (let j = 2; j < CH - 2; j++) for (let i = 2; i < CW - 2; i++) {
    if (!walk(i, j) || pitCell(i, j) || hash(i, j, 91) > 0.075) continue;
    const dx = (walk(i - 1, j) ? 0 : -1) + (walk(i + 1, j) ? 0 : 1), dz = (walk(i, j - 1) ? 0 : -1) + (walk(i, j + 1) ? 0 : 1); if (!dx && !dz) continue;
    const x = X0 + (i + 0.5 + dx * (0.2 + hash(i, j, 92) * 0.2)) * GS, z = Z0 + (j + 0.5 + dz * (0.2 + hash(j, i, 93) * 0.2)) * GS, big = hash(i, j, 94) < 0.3, name = big ? 'Fels_1' : 'Fels_3', s = big ? 0.5 + hash(i, j, 95) * 0.4 : 0.7 + hash(i, j, 95) * 0.9;
    if (L.pitAt(x, z, -1.2) || L.taken.hit(L.taken.rect(x, z, 0.42 * s, 0.36 * s), 0.02)) continue;
    model(name, x, -(lib[name]?.box.min.y ?? 0) * s - 0.04, z, hash(i, j, 96) * 6.28, s, 1, { ly: 0.6 });
  }
  if (HD) anDenFels(L, schale, moebel);
  for (const [n, m] of moebel) setze(n, m);
  // Lampen: Modell am Haken, Leuchtpunkt als Sprite. Das Glas richtet sich nach dem wirklichen Schein, denn die Stimmungen färben die Lampen um
  const glas = (c) => c[2] > Math.max(c[0], c[1] * 0.75) && hatEH('Grubenlampe_Kristall') ? 'Grubenlampe_Kristall' : c[1] > c[0] ? 'Grubenlampe_Gruen' : 'Grubenlampe';
  const glowPos = [], glowCol = [];
  for (const l of L.lamps) {
    if (l.hidden) continue;
    const haengt = !l.crystal || HD && l.leuchte, ly = l.leuchte ? 2.35 : l.y;
    if (haengt) suspend(l.x,ly+.34,l.z);
    if (haengt) model(HD ? glas(l.c) : l.green ? 'Grubenlampe_Gruen' : 'Grubenlampe', l.x, ly + 0.34, l.z, l.leuchte ? l.x * 7 : r() * 6.28, 1, 1.5, l.warn ? { emis: new THREE.Color(1.0, 0.5, 0.16) } : { emis: new THREE.Color(l.c[0] * 0.85, l.c[1] * 0.85, l.c[2] * 0.85) });
    if (EH.an && l.crystal && !l.leuchte) {   // der Schein sitzt im Kristall selbst; Licht ohne Kristall (an der Dampfwinde) bekommt keinen
      let n = null, d = 1.7; for (const p of L.props) if (/Kristall|Amethyst/.test(p.n)) { const e = Math.hypot(p.x - l.x, p.z - l.z); if (e < d) { d = e; n = p; } }
      if (!n && l.c[2] > l.c[0]) continue;
      if (n) { const f = n.n === 'Amethyst' ? [0.42, 0.16, 0.62] : [0.05, 0.40, 0.34]; glowPos.push(n.x, n.y + 0.55 * (n.s || 1), n.z); glowCol.push(...f); continue; }
    }
    glowPos.push(l.x, ly + (l.crystal && !l.leuchte ? 0.1 : 0), l.z); const k = l.crystal ? 0.55 : 0.9; const m = Math.max(...l.c) || 1, hd = (c) => EH.an ? (c / m) ** 1.7 * m * 0.62 : c;   // Schein farbig statt weiß
    glowCol.push(hd(l.c[0]) * k, hd(l.c[1]) * k, hd(l.c[2]) * k);
  }
  cable.dispose();
  chainMetal.dispose();
  // Bewegte Bausteine aufstellen: Farbe je Ecke, das Licht des Standorts als feste Grundhelligkeit, Eigenleuchten aus der Datei
  const liveFx = live.map((p) => {
    const src = LIVE[p.n], root = src.scene.clone(true); root.position.set(p.x, p.y, p.z); root.rotation.y = p.rot; root.scale.setScalar(p.s);
    light(p.x, p.y + 1.0, p.z, tmpC, true); const bake = { value: new THREE.Vector3(tmpC[0], tmpC[1], tmpC[2]) }, mats = new Map();
    root.traverse((o) => { if (!o.isMesh) return; let m = mats.get(o.material);
      if (!m) { m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: o.material.emissive ? o.material.emissive.clone() : new THREE.Color(0) });
        m.onBeforeCompile = (sh) => { sh.uniforms.uBake = bake; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uBake;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * uBake;'); };
        m.customProgramCacheKey = () => 'erz-live'; mats.set(o.material, m); }
      o.material = m; });
    group.add(root);
    const mixer = src.clip ? new THREE.AnimationMixer(root) : null; if (mixer) { const a = mixer.clipAction(src.clip); a.play(); mixer.setTime((p.x * 1.7 + p.z * 0.9) % 8 + 8); }
    return { root, mixer, x: p.x, z: p.z };
  });
  let fireT = 0;
  for (const p of L.props) if (p.n === 'Leuchtpilz') { glowPos.push(p.x, 0.3, p.z); glowCol.push(0.04, 0.2, 0.17); }
  for (const p of L.props) if (p.n === 'Kerzen') { glowPos.push(p.x, 0.36 * p.s, p.z); glowCol.push(0.155, 0.082, 0.024); }
  const glowGeo = new THREE.BufferGeometry(); glowGeo.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3)); glowGeo.setAttribute('color', new THREE.Float32BufferAttribute(glowCol, 3));
  const glows = new THREE.Points(glowGeo, S.glow); glows.frustumCulled = false; group.add(glows);
  // Eingang: das Dungeon-Tor von Ebene 1 im Rücken
  { const e = L.entry, k = HO ? 1.35 : 1, z = HO ? TOR.z - 0.05 : e.z + (HD ? 3.57 : 3.72); model('DoorsGothicArch', TOR.x, 0, z, Math.PI, k, 1.2); model('ArchGothic', TOR.x, 0, z + (HD ? 0.06 : 0.1), Math.PI, V(0.86 * k, 0.9 * k, k), 1.2); }
  const town = grosseHoehle ? baueStadt(L, group, { verdeckt, leicht: EH.leicht, sitz }) : null, saele = saalDa ? baueSaele(L, group, { verdeckt, leicht: EH.leicht, sitze }) : null;
  if (freiteile.length) { for (const n of new Set(freiteile.map(f => f[0]))) for (const p of allKits[n].parts) grubenlicht(p.mat, 0.3); const b = new StaticBatch({ stufen: EH.leicht ? [9, 20, 40] : [18, 46], verdeckt, range, mehr, cell: 8 }); for (const [n, m] of freiteile) b.add(n, m); b.build(group); }
  // Portal der Wächterhalle
  model('Portalbogen', L.portal.x, 0, L.portal.z, 0, 0.92, 1.6);

  // ================================================================ Schluchten: Schwellen, Brücke, Reste der abgerissenen Brücke, Bohlen über dem alten Schacht
  const covers = new Map();
  for (const p of L.pits) {
    const mid = (p.a0 + p.a1) / 2, span = p.a1 - p.a0, lat = p.lat, cxw = p.cx, czw = p.cz;
    const deep = [], top = [], holz = HD && hatEH('Rundholz_1') && hatEH('Bruecke_Bohle_1'); let hn = Math.round(cxw);
    const log = holz ? (a, b, rad) => { const q = balken(a, b, rad, hn++); setze(q.name, q.m); return null; } : log0, board = holz ? (cx, cy, cz, sx, sy, sz, rotY = 0, rotZ = 0) => { const quer = sz > sx, len = quer ? sz : sx, bre = quer ? sx : sz, steil = sy > 0.3; const m = M4().makeTranslation(cx, cy, cz).multiply(M4().makeRotationY(rotY + (quer && !steil ? Math.PI / 2 : 0))).multiply(M4().makeRotationZ(rotZ + (steil ? Math.PI / 2 : 0))); m.scale(steil ? V(sy, 0.8, Math.max(sx, sz) / 0.24) : V(len, sy / 0.05, bre / 0.24)); setze(hn++ % 3 ? 'Bruecke_Bohle_1' : 'Bruecke_Bohle_2', m); return null; } : board0;
    const oben = (l) => l.filter(Boolean);
    // Tropfsteine und Trümmer auf dem Grund
    for (let k = 0; k < 4; k++) { const a = p.a0 + 0.6 + r() * (span - 1.2), q = p.q0 + 0.5 + r() * (p.q1 - p.q0 - 1.0), c = PP(p, a, 0, q); model('Stalagmit', c.x, -DEPTH + 0.1, c.z, r() * 6.28, 1.2 + r() * 1.3, 1.4); }
    if (p.kind !== 'boden') for (const a of [p.a0 - 0.14, p.a1 + 0.14]) top.push(log(PP(p, a, -0.1, p.q0 + 0.15), PP(p, a, -0.1, p.q1 - 0.15), 0.13)); // Schwellen an beiden Kanten
    if (p.kind === 'bruecke') {
      const hw = p.bridge - 0.15;
      for (const s of [-1, 1]) { top.push(log(PP(p, p.a0 - 0.6, -0.17, lat + s * 0.5), PP(p, p.a1 + 0.6, -0.17, lat + s * 0.5), 0.1), log(PP(p, p.a0 - 0.3, 0.05, lat + s * (hw - 0.05)), PP(p, p.a1 + 0.3, 0.05, lat + s * (hw - 0.05)), 0.055, false)); }
      // Bohlenbelag: liegt dicht, ein paar Bohlen sind schief oder gerissen (trägt trotzdem überall)
      for (let a = p.a0 - 0.28; a < p.a1 + 0.3; a += 0.27) { const w = hw * 2 - (r() < 0.2 ? 0.25 : 0), off = (r() - 0.5) * 0.06, c = PP(p, a, -0.03, lat + off); top.push(p.horiz ? board(c.x, c.y, c.z, 0.23, 0.05, w, (r() - 0.5) * 0.05) : board(c.x, c.y, c.z, w, 0.05, 0.23, (r() - 0.5) * 0.05)); }
      // zwei Böcke tragen die Brücke aus der Tiefe
      for (const f of [0.3, 0.7]) { const a = p.a0 + span * f; if (hatEH('Bruecke_Bock')) { const c = PP(p, a, -0.18, lat); setze('Bruecke_Bock', mtx(c.x, c.y, c.z, p.horiz ? Math.PI / 2 : 0, V(1, (DEPTH - 0.18) / 7, 1))); continue; } deep.push(log(PP(p, a, -DEPTH, lat - 1.05), PP(p, a, -0.24, lat - 0.5), 0.1), log(PP(p, a, -DEPTH, lat + 1.05), PP(p, a, -0.24, lat + 0.5), 0.1), log(PP(p, a, -0.3, lat - 0.85), PP(p, a, -0.3, lat + 0.85), 0.09), log(PP(p, a, -1.0, lat - 0.62), PP(p, a, -3.4, lat + 0.86), 0.06), log(PP(p, a, -1.0, lat + 0.62), PP(p, a, -3.4, lat - 0.86), 0.06)); }
    } else if (p.kind === 'bruch') {
      // abgerissen: an beiden Kanten ragen Stümpfe der Längsbalken hinaus und hängen durch, in der Mitte steht ein gebrochener Bock
      for (const [a, s] of [[p.a0, 1], [p.a1, -1]]) for (const q of [-0.5, 0.5]) { const len = 0.35 + r() * 0.5; top.push(log(PP(p, a - s * 0.7, -0.17, lat + q), PP(p, a + s * len, -0.3 - r() * 0.25, lat + q), 0.1)); if (r() < 0.6) { const c = PP(p, a + s * (len - 0.05), -0.62, lat + q * 1.1); top.push(p.horiz ? board(c.x, c.y, c.z, 0.04, 0.7, 0.2, 0, s * 0.25) : board(c.x, c.y, c.z, 0.2, 0.7, 0.04, 0, 0)); } }
      deep.push(log(PP(p, mid - 0.3, -DEPTH, lat - 1.0), PP(p, mid + 0.1, -1.9, lat - 0.55), 0.1), log(PP(p, mid + 0.4, -DEPTH, lat + 1.0), PP(p, mid - 0.5, -3.6, lat + 0.2), 0.1), log(PP(p, mid - 1.6, -DEPTH + 0.2, lat - 0.9), PP(p, mid + 1.4, -DEPTH + 0.5, lat + 0.7), 0.09), log(PP(p, mid + 1.8, -DEPTH + 0.15, lat - 0.4), PP(p, mid + 0.2, -DEPTH + 0.3, lat + 1.3), 0.09));
      // die Lore, die mit der Brücke abgestürzt ist
      { const c = PP(p, mid + 0.7, 0, lat + 0.35); model('Lore', c.x, -DEPTH + 0.62, c.z, 0.7, 1, 1.5, { lean: 1.25 }); const d = PP(p, mid - 0.9, 0, lat - 0.3); model('Balkenschutt', d.x, -DEPTH + 0.15, d.z, 1.1, 1.1, 1.4); const g = PP(p, mid - 0.2, 0, lat + 0.9); model('Kohlehaufen', g.x, -DEPTH + 0.0, g.z, 2, 0.9, 1.5); }
    } else {
      // morsche Bohlen über dem Schacht: jede ein eigenes Teil, damit sie beim Einbruch einzeln fallen
      const cover = { p, planks: [], st: 0, t: 0 }; covers.set(p.id, cover);
      const lenP = span + 0.5, n = Math.floor((p.q1 - p.q0) / 0.27), woodOld = bakedMat(woodSrc, WOOD_OLD);
      light(cxw, 0.4, czw, tmpC);
      for (let i = 0; i < n; i++) {
        const q = p.q0 + 0.15 + i * ((p.q1 - p.q0 - 0.3) / Math.max(1, n - 1)), short = r() < 0.2 ? 0.55 + r() * 0.3 : 1, sh = (r() < 0.5 ? -1 : 1) * (1 - short) * lenP / 2;
        const g = p.horiz ? board0(0, 0, 0, lenP * short, 0.045, 0.24) : board0(0, 0, 0, 0.24, 0.045, lenP * short), col = new Float32Array(g.attributes.position.count * 3), k = 0.75 + r() * 0.4;
        for (let v = 0; v < col.length; v += 3) { col[v] = tmpC[0] * k; col[v + 1] = tmpC[1] * k; col[v + 2] = tmpC[2] * k; }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const eh = hatEH('Boden_Bohle') ? instantiate('EH_Boden_Bohle') : null, m = eh ? new THREE.Group() : new THREE.Mesh(g, woodOld); if (eh) { eh.rotation.y = p.horiz ? 0 : Math.PI / 2; eh.scale.set(lenP * short / 1.6 * (i % 2 ? 1 : -1), 1, i % 2 ? 1 : -1); m.add(eh); }
        const c = PP(p, mid + sh, 0.03 + r() * 0.025, q); m.position.copy(c); m.rotation.set((r() - 0.5) * 0.05, (r() - 0.5) * 0.07, (r() - 0.5) * 0.05);
        attach(m, cxw, czw); cover.planks.push({ m, home: c.clone(), rot: m.rotation.clone(), vy: 0, w: V((r() - 0.5) * 5, (r() - 0.5) * 2, (r() - 0.5) * 5), delay: r() * 0.25 });
      }
      // zwei Querriegel darunter (bleiben stehen und zeigen nach dem Einbruch, wo der Belag lag)
      for (const f of [0.22, 0.78]) deep.push(log(PP(p, p.a0 + span * f, -0.09, p.q0 - 0.1), PP(p, p.a0 + span * f, -0.09, p.q1 + 0.1), 0.07));
    }
    if (oben(top).length) put(merge(top), woodSrc, M4(), cxw, 0.6, czw, 1.15, p.kind === 'bruch' ? WOOD_OLD : WOOD_NEW);
    if (oben(deep).length) put(merge(deep), woodSrc, M4(), cxw, -2.4, czw, 1.5, WOOD_OLD);
  }

  const lachen = [];
  // ================================================================ Aufleger auf der Sohle: Pfützen, Ruß, Kalkspuren des Dampfs, Kohlestaub
  {
    const pos = [], col = [], uv = [], nor = [];
    const add = (tile, x, z, hx, hz, rot, k, y = 0.012) => {
      if (L.pitAt(x, z, -Math.max(hx, hz)) || !L.walkAt(x, z)) return;
      light(x, 0.3, z, tmpC); const tx = tile % 2, ty = tile >> 1, c = Math.cos(rot), s = Math.sin(rot);
      const P = [[-hx, -hz, 0, 0], [-hx, hz, 0, 1], [hx, hz, 1, 1], [-hx, -hz, 0, 0], [hx, hz, 1, 1], [hx, -hz, 1, 0]];
      for (const [px, pz, u, v] of P) { pos.push(x + px * c - pz * s, y, z + px * s + pz * c); nor.push(0, 1, 0); col.push(tmpC[0] * k, tmpC[1] * k, tmpC[2] * k); uv.push((tx + 0.02 + u * 0.96) / 2, 1 - (ty + 0.02 + v * 0.96) / 2); }
    };
    for (const d of L.decals) { if (d.k === 'pfuetze' && hatWasser()) { if (!L.pitAt(d.x, d.z, -d.s * 0.8) && L.walkAt(d.x, d.z)) lachen.push({ x: d.x, z: d.z, r: d.s * 0.78, y: 0 }); } else if (d.k === 'pfuetze') add(0, d.x, d.z, d.s * 0.8, d.s * 0.8, d.rot, 1.7); else add(1, d.x, d.z, d.s * 0.9, d.s * 0.9, d.rot, 1); }
    for (const v of L.vents) add(2, v.x, v.z, v.horiz ? 0.95 : v.w / 2 - 0.1, v.horiz ? v.w / 2 - 0.1 : 0.95, v.horiz ? Math.PI / 2 : 0, 1.5, 0.016);
    for (const p of L.props) if (p.n === 'Kohlehaufen' && p.y > -1) add(3, p.x, p.z, 1.3 * p.s, 1.3 * p.s, p.x, 1);
    if (pos.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const m = new THREE.Mesh(g, S.decal); m.frustumCulled = false; m.renderOrder = 1; m.matrixAutoUpdate = false; group.add(m); }
  }

  if (flat.size) werk.ausTeilen([...flat].map(([key, b]) => ({ key, geo: flatGeo(b) })), S.flat);
  flat.clear();   // die Sammellisten (60 MB) hingen sonst bis zum nächsten Weltbau im Speicher
  if (L.webs.length && hatEH('Spinnweben_1')) L.webs.forEach((w, i) => { const s = 0.85 + r() * 0.35, e = ecken.get(ort(w)), n = i % 2 && hatEH('Spinnweben_3') ? 'Spinnweben_3' : 'Spinnweben_1'; if (e) setze(n, e.clone().scale(V(s, s, s))); });   // vor dem Zusammenbauen, sonst fehlen sie; ohne stehenden Türstock keine Webe, sie hinge sonst hinter dem Fels
  // Kontaktschatten unter allem, was auf der Sohle steht, und an den Füßen der Türstöcke; dazu Stiefelspuren im Kohlenstaub (eigener Zufall)
  if (HD) {
    const S = new Spuren({ hoehe: () => 0, seed: L.seed ^ 0x3d17, ton: 0x4a3a30, kraft: 0.9, rand: 0, weit: 26, frei: (x, z) => L.walkAt(x, z) && !L.pitAt(x, z, -0.5) && !L.col.resolve({ x, z }, 0.3) }), v = V();
    for (const [n, m] of steht) {
      const B = lib[n]?.box, e = m.elements; if (!B) continue; const kx = Math.hypot(e[0], e[2]), kz = Math.hypot(e[8], e[10]), rot = Math.atan2(e[8], e[10]), stelle = (x, z, hx, hz, k, rand) => { v.set(x, 0, z).applyMatrix4(m); if (!L.pitAt(v.x, v.z, -Math.max(hx, hz))) S.schatten(v.x, v.z, rot, hx, hz, k, rand); };
      if (/Tuerstock/.test(n)) { for (const x of [B.min.x + 0.24, B.max.x - 0.24]) stelle(x, 0, 0.14, 0.14, 0.75, 0.26); continue; }
      const hx = (B.max.x - B.min.x) / 2 * kx, hz = (B.max.z - B.min.z) / 2 * kz; stelle((B.min.x + B.max.x) / 2, (B.min.z + B.max.z) / 2, hx * 0.9, hz * 0.9, 0.85, 0.16 + 0.12 * Math.min(2, hx + hz));
    }
    S.streue(7, 'mensch', 60, 9); S.build(group);
  }
  werk.fertig(); batch.build(group);
  // Halle der Zwergenkönige: Baukasten, Boden und Feuer lesen dasselbe Lichtfeld wie der Fels
  if (HD) for (const m of arenaStoffe(3)) grubenlicht(m, 0.3);
  const halle = baueArena(L, group, { hoehe: () => 0, verdeckt, grenzen: EH.leicht ? [11, 24, 46] : [20, 40], hof: 0.34, sicht: 75 });

  // Spinnweben: durchscheinende Dreiecke in den oberen Ecken der alten Türstöcke
  if (L.webs.length && !hatEH('Spinnweben_1')) {
    const pos = [], uv = [];
    for (const w of L.webs) { const m = mtx(w.x, 0, w.z, w.rot), h = w.w / 2 - 0.35, s = 1.15 + r() * 0.5; const a = V(w.side * h, 2.9, 0).applyMatrix4(m), b = V(w.side * (h - s), 2.92, 0).applyMatrix4(m), c = V(w.side * (h - 0.12), 2.9 - s, 0).applyMatrix4(m); pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); uv.push(0, 1, 1, 1, 0, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const webs = new THREE.Mesh(g, S.web); webs.frustumCulled = false; group.add(webs);
  }

  // ================================================================ Echte Lichter: Himmelslicht (schwach), Lampe am Spieler, Portal, Laterne der Lore
  group.add(new THREE.HemisphereLight(VC.hemi[0], VC.hemi[1], VC.hemi[2]));
  const LW = L.lamps.filter(l => !l.deep).map(l => ({ x: l.x, y: l.y, z: l.z, k: l.k * (l.hidden ? 0.7 : 1.5), c: new THREE.Color(...l.c).getHex() })), hallwasser = hallenseen(group, L.teiche || [], LW);
  const wasserlachen = pfuetzen(group, lachen.filter(l => !(L.moebel || []).some(q => Math.hypot(q[0] - l.x, q[1] - l.z) < l.r + 1.0)), { licht: { hemi: new THREE.HemisphereLight(0xffe6cc, 0x8a7a6a, 0.95) }, lichter: LW, farben: { tief: [0.03, 0.05, 0.07], flach: [0.12, 0.16, 0.18], grund: [0.42, 0.42, 0.45], klar: 1 }, himmel: [VC.fog, VC.bg].map(c => new THREE.Color(c).lerp(new THREE.Color(0x9a8c7e), 0.55).getHex()) });   // im Wasser steht der beleuchtete Fels, nicht der schwarze Nebel
  const myLamp = new THREE.PointLight(VC.lamp, LAMP, 16, 1.2); group.add(myLamp);
  // Glutschacht: in jeder Schlucht brodelt tief unten Lava
  let lavaMat = null;
  if (L.variant === 'lava') {
    lavaMat = new THREE.ShaderMaterial({ fog: false, uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float t; varying vec3 vW; ${NOISE}
        void main(){ vec2 p = vW.xz * 0.45; float a = fbm(vec3(p + vec2(t * 0.06, t * 0.04), t * 0.05)); float b = fbm(vec3(p * 2.3 - vec2(t * 0.05, 0.0) + a, 2.0));
          float crust = smoothstep(0.42, 0.62, b); vec3 hot = mix(vec3(1.0, 0.32, 0.04), vec3(1.0, 0.82, 0.32), smoothstep(0.3, 0.7, a));
          gl_FragColor = vec4(mix(hot, vec3(0.16, 0.04, 0.02), crust * 0.85), 1.0); }` });
    for (const p of L.pits) { const m = new THREE.Mesh(new THREE.PlaneGeometry(p.x1 - p.x0 + 0.6, p.z1 - p.z0 + 0.6).rotateX(-Math.PI / 2), lavaMat); m.position.set((p.x0 + p.x1) / 2, -DEPTH + 0.55, (p.z0 + p.z1) / 2); group.add(m); }   // kein eigenes Punktlicht je Schlucht (teuer auf der Quest): die Glut steckt im gebackenen Licht
  }
  // Glutschacht: fließende Lavarinnen am Stoß (eine Fläche, Fließrichtung je Rinne) und glühende Risse im Boden
  let flowMat = null, crackMat = null;
  if (L.lavaStrips?.length) {
    // Fläche ringsum 0,3 m größer als die Rinne: der Rand ist ausgefranst, mit dunkler Kruste, Glutsaum und runden Enden
    const pos = [], lage = [], halb = [], dirs = [], idx = [], R = 0.3; let n = 0;
    for (const b of L.lavaStrips) { const y = 0.035, dx = b.horiz ? b.dir : 0, dz = b.horiz ? 0 : b.dir, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, hx = (b.x1 - b.x0) / 2, hz = (b.z1 - b.z0) / 2;
      for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = u * (hx + R), z = v * (hz + R); pos.push(cx + x, y, cz + z); lage.push(x, z); halb.push(hx, hz); dirs.push(dx, dz); } idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); n += 4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('lage', new THREE.Float32BufferAttribute(lage, 2)); g.setAttribute('halb', new THREE.Float32BufferAttribute(halb, 2)); g.setAttribute('fdir', new THREE.Float32BufferAttribute(dirs, 2)); g.setIndex(idx);
    flowMat = new THREE.ShaderMaterial({ fog: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: { t: { value: 0 } },
      vertexShader: 'attribute vec2 fdir, lage, halb; varying vec3 vW; varying vec2 vD, vL, vH; void main(){ vD = fdir; vL = lage; vH = halb; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float t; varying vec3 vW; varying vec2 vD, vL, vH; ${NOISE}
        void main(){ float r = 0.29; vec2 k = abs(vL) - vH + r; float sd = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - r + (fbm(vec3(vW.xz * 2.3, 7.0)) - 0.42) * 0.42;
          if (sd > 0.24) discard;
          vec2 side = vec2(-vD.y, vD.x); float along = dot(vW.xz, vD), across = dot(vW.xz, side); vec2 p = vec2(along * 0.9 - t * 0.55, across * 2.2);
          float a = fbm(vec3(p, t * 0.05)), b = fbm(vec3(p * 2.6 + a, 3.0)), crust = smoothstep(0.5, 0.72, b);
          vec3 hot = mix(vec3(1.0, 0.3, 0.03), vec3(1.0, 0.86, 0.36), smoothstep(0.35, 0.75, a)), lava = mix(hot, vec3(0.2, 0.05, 0.02), crust * 0.75);
          vec3 rand = mix(vec3(1.0, 0.24, 0.03), vec3(0.15, 0.075, 0.055) * (0.35 + 0.9 * b), smoothstep(-0.08, -0.03, sd));
          vec3 col = mix(lava, rand, smoothstep(-0.13, -0.07, sd)); float al = 1.0 - smoothstep(0.0, 0.05, sd);
          float schein = (1.0 - al) * pow(clamp(1.0 - sd / 0.24, 0.0, 1.0), 2.0) * 0.42;
          gl_FragColor = vec4(mix(vec3(1.0, 0.26, 0.04), col, al), max(al, schein)); }` });
    group.add(new THREE.Mesh(g, flowMat));
  }
  if (L.variant === 'lava' && L.cracks?.length) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'), rr = makeRng(5150);
    q.lineCap = q.lineJoin = 'round';
    const crack = (x, y, a, len, w, d) => { if (d > 4 || len < 8) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; for (const [lw, col] of [[w * 5, 'rgba(255,90,10,0.25)'], [w * 2.2, 'rgba(255,140,30,0.8)'], [w, 'rgba(255,236,150,1)']]) { q.strokeStyle = col; q.lineWidth = lw; q.beginPath(); q.moveTo(x, y); q.lineTo(x2, y2); q.stroke(); }
      crack(x2, y2, a + (rr() - 0.5) * 0.9, len * 0.75, w * 0.8, d + 1); if (rr() < 0.55) crack(x2, y2, a + (rr() < 0.5 ? 1 : -1) * (0.6 + rr() * 0.6), len * 0.55, w * 0.65, d + 1); };
    for (let i = 0; i < 5; i++) crack(128, 128, i * 1.26 + rr() * 0.5, 34 + rr() * 16, 3.2, 0);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    crackMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -3 });
    const parts = L.cracks.map(k => new THREE.PlaneGeometry(k.s * 2, k.s * 2).rotateX(-Math.PI / 2).rotateY(k.rot).translate(k.x, 0.04, k.z));
    const m = new THREE.Mesh(mergeGeometries(parts), crackMat); m.renderOrder = 4; group.add(m);
  }
  // Nebelgrube: Irrlichter, die langsam durch die Strecken schweben
  let wispPts = null;
  if (L.variant === 'nebel' && L.wisps?.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(L.wisps.length * 3), 3)); wispPts = new THREE.Points(g, new THREE.PointsMaterial({ map: GLOW, size: 0.9, color: 0x7affd8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); wispPts.frustumCulled = false; group.add(wispPts); }
  const irr = wispPts && hatEH('Irrlicht') ? allKits.EH_Irrlicht.parts.map(p => { const m = new THREE.InstancedMesh(p.geo, p.still || p.mat, L.wisps.length); m.frustumCulled = false; m.visible = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m); return m; }) : null;
  // Holzsplitter: brechen Bohlen ein oder zerschellt eine Lore, fliegen ein paar Späne und bleiben kurz liegen
  const tmpM = new THREE.Matrix4(), spaene = hatEH('Holzsplitter_1') ? Array.from({ length: 12 }, (_, i) => { const m = instantiate('EH_Holzsplitter_' + (i % 3 + 1)); m.visible = false; group.add(m); return { m, v: V(), w: V(), t: 0 }; }) : [];
  const splittern = (x, z, bx, bz, y = 0.15) => { for (const q of spaene) { q.t = 5 + Math.random() * 2; q.liegt = false; q.m.visible = true; q.m.scale.setScalar(0.8 + Math.random() * 0.7); q.m.position.set(x + (Math.random() - 0.5) * bx, y, z + (Math.random() - 0.5) * bz); q.m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); q.v.set((Math.random() - 0.5) * 3.4, 2 + Math.random() * 2.4, (Math.random() - 0.5) * 3.4); q.w.set(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7); } };
  // Nebelgrube: weiche Schwaden ziehen dicht über der Sohle (ein Punktnetz rund um den Spieler, im Shader bewegt)
  let mist = null; const VW = L.variant, W = hatHimmel(['dunst']) ? new Wetter(group, { leicht: istLeicht(), karte: false, wind: VW === 'nebel' ? [0.45, 0.2] : [0.25, 0.1], sonne: [0, 1, 0] }) : null;
  if (W) {
    if (VW === 'nebel') W.teppich({ y: 0.10, farbe: [0.42, 0.52, 0.47], dichte: 0.52 }).schwaden({ n: 90, farbe: [0.44, 0.55, 0.49], dichte: 0.62, hoehe: 1.5, breite: 3.0, B: 30, y: 0.02, zug: 0.5, licht: 0.7 }).schwaden({ n: 34, farbe: [0.30, 0.46, 0.41], dichte: 0.42, hoehe: 3.0, breite: 3.6, B: 34, y: 0.4, zug: 0.8, licht: 0.6 }).staub({ n: 130, farbe: [0.62, 0.92, 0.80], hell: 0.4, hoehe: 5, dichte: 0.45 });
    else if (VW === 'lava') W.glut({ n: 150, hoehe: 7, tempo: 0.9 }).staub({ n: 170, farbe: [0.36, 0.28, 0.25], hell: 0.4, asche: true, groesse: 0.009, hoehe: 5, dichte: 0.8 }).schwaden({ n: 44, farbe: [0.42, 0.17, 0.09], dichte: 0.42, hoehe: 1.4, breite: 3, B: 30, y: 0.02 });
    else W.staub({ n: VW === 'zerfall' ? 380 : 240, farbe: VW === 'zerfall' ? [0.98, 0.92, 0.80] : [0.95, 0.84, 0.64], hell: 0.5, hoehe: 5, dichte: VW === 'zerfall' ? 0.62 : 0.5 }).schwaden({ n: 34, farbe: [0.30, 0.275, 0.24], dichte: 0.30, hoehe: 1.1, breite: 3, B: 30, y: 0.02, licht: 0.7 });
    if (wispPts) wispPts.material.opacity = 0;
  }
  if (L.variant === 'nebel' && !W) {
    const N = Math.round(90 + 70 * Q), pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = Math.random(); pos[i * 3 + 1] = Math.random(); pos[i * 3 + 2] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, cam: { value: V() }, map: { value: GLOW } },
      vertexShader: `uniform float t; uniform vec3 cam; varying float vA; void main(){ float B = 22.0; vec3 p;
        p.x = cam.x + (fract(position.x - cam.x / B + t * 0.006 * (position.z - 0.5)) - 0.5) * B; p.z = cam.z + (fract(position.y - cam.z / B + t * 0.004) - 0.5) * B; p.y = 0.25 + position.z * 1.6 + sin(t * 0.3 + position.x * 20.0) * 0.15;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = length(p.xz - cam.xz); vA = 0.12 * smoothstep(11.0, 6.0, d) * smoothstep(0.6, 2.5, -mv.z); gl_PointSize = (260.0 + position.z * 220.0) / max(-mv.z, 0.5); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'uniform sampler2D map; varying float vA; void main(){ vec4 c = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vec3(0.7, 0.74, 0.68), c.a * vA); }' });
    mist = new THREE.Points(g, mat); mist.frustumCulled = false; mist.renderOrder = 6; group.add(mist);
  }
  // Verfallene Stollen: Lichtschächte aus Rissen in der Firste (weicher, nach unten breiter werdender Kegel, Staub darin)
  let shaftMat = null; const shaftDust = [];
  const schaechte = [...(L.shafts || []), ...(HO && L.lichtschacht ? [L.lichtschacht] : [])];
  if (schaechte.length) {
    shaftMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, defines: W ? { STAUB: 1 } : {}, uniforms: { t: { value: 0 }, dunst: { value: bild('dunst') || null } },
      vertexShader: 'varying vec2 vU; varying vec3 vN; varying vec3 vV; varying float vNah; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vNah = distance(cameraPosition, w.xyz); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float t; varying vec2 vU; varying vec3 vN; varying vec3 vV; varying float vNah; ${NOISE}
        #ifdef STAUB
        uniform sampler2D dunst;
        #endif
        void main(){ float rim = abs(dot(normalize(vN), normalize(vV)));
          #ifdef STAUB
          float n = texture2D(dunst, vec2(vU.x * 1.0 + t * 0.004, vU.y * 0.35 + t * 0.011)).r * 0.9 + smoothstep(0.40, 0.85, texture2D(dunst, vec2(vU.x * 3.0 + vU.y * 0.05 + t * 0.003, 0.3 + vU.y * 0.03)).g) * 1.6 - 0.25;
          #else
          float n = fbm(vec3(vU.x * 6.0, vU.y * 2.0 - t * 0.05, t * 0.03));
          #endif

          float a = pow(rim, 1.6) * smoothstep(0.0, 0.25, vU.y) * smoothstep(1.0, 0.75, vU.y) * (0.55 + 0.45 * n) * ${W ? 0.34 : 0.2};
          #ifdef GROSS
          a *= 0.62 * smoothstep(1.0, 9.0, vNah);
          #endif
          gl_FragColor = vec4(vec3(1.0, 0.9, 0.7) * a, 1.0); }` });
    const gross = shaftMat.clone(); gross.defines = { ...shaftMat.defines, GROSS: 1 }; gross.uniforms = shaftMat.uniforms;   // der breite Schacht der Stadt: zarter, und wer darin steht, sieht hindurch
    for (const s of schaechte) {
      const h = s.y + 0.4, g = new THREE.CylinderGeometry(s.r * 0.45, s.r * 1.6, h, s.gross ? 28 : 16, 1, true).translate(0, h / 2, 0), m = new THREE.Mesh(g, s.gross ? gross : shaftMat);
      m.position.set(s.x, -0.05, s.z); m.rotation.z = s.tilt; m.renderOrder = 7; group.add(m);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(s.r * 0.55, 10).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff0d0, fog: false })); hole.position.set(s.x + Math.sin(-s.tilt) * h * 0.98, s.y - 0.02, s.z); group.add(hole);
      shaftDust.push(s);
    }
  }
  // Durchgang zur versunkenen Wüste: glimmt rot, nach dem Sieg lodert er orange
  const portalLight = new THREE.PointLight(0xff5a20, 2, 26, 1.0); portalLight.position.set(L.portal.x, 2.4, L.portal.z + 2.5); group.add(portalLight);
  const cartLight = new THREE.PointLight(0xff9a50, 0, 11, 1.3); group.add(cartLight);
  const portal = portalauftritt(group, { ort: new THREE.Vector3(L.portal.x, 1.12, L.portal.z + 0.05), bodenY: 1.12, r: 1.78, farben: [0x2a0402, 0xe0480e, 0xffc060], ruhe: 0.34, runen: 18, vor: 0.55, leicht: EH.leicht });   // Funken, Runenkranz, Iris, Schlund (tore.js)
  let portalOpen = 0, portalTarget = 0;

  // ================================================================ Fallen: bewegliche Teile
  const cam = V(), tmp = V(), tmp2 = V();
  let now = 0;
  const vol = (x, z, reach = 26) => Math.max(0, 1 - Math.hypot(cam.x - x, cam.z - z) / reach);
  // Steinschlag (Wächter und Druckplatten): Brocken fallen von der Firste
  const rockGeo = lib.Fels_2?.parts[0].geo, rockMat = lib.Fels_2?.hd === 'EH' ? lib.Fels_2.parts[0].mat : S.rockDyn;
  const schlag = rockGeo ? steinschlag(group, { geo: rockGeo, mat: rockMat, boden: (x, z) => L.groundAt(x, z), decke: (x, z) => Math.min(8, L.ceilAt(x, z) - 0.6), leicht: EH.leicht, klang: (x, z) => mineSfx('krach', vol(x, z, 26) * 0.7) }) : null;   // Brocken zerspringen am Boden (fallen.js)
  const rockfall = (x, z, delay) => schlag?.los(x, z, delay);
  // Druckplatten: glimmende Rune über der Platte, nach dem Auslösen bleibt Schutt liegen
  const plateFx = new Map();
  L.plates.forEach((q, i) => {
    const rune = hatEH('Runenplatte') ? instantiate('EH_Runenplatte') : new THREE.Mesh(S.tri, S.rune); rune.position.set(q.x, hatEH('Runenplatte') ? 0.06 : 0.1, q.z); attach(rune, q.x, q.z);
    const rubble = new THREE.Group(); rubble.visible = false; attach(rubble, q.x, q.z);
    for (let k = 0; k < 6; k++) { const name = k < 2 ? 'Fels_2' : k < 4 ? 'Fels_1' : 'Fels_3', e = lib[name]; if (!e) continue; const a = hash(i, k, 71) * 6.283, d = k ? 0.5 + hash(i, k, 72) * 1.3 : 0.1, s = (k < 2 ? 0.55 : 0.8) + hash(i, k, 73) * 0.4; const m = new THREE.Mesh(e.parts[0].geo, e.hd === 'EH' ? e.parts[0].mat : S.rockDyn); m.scale.setScalar(s); m.position.set(q.x + Math.cos(a) * d, -e.box.min.y * s - 0.05, q.z + Math.sin(a) * d); m.rotation.y = a * 3; rubble.add(m); }
    plateFx.set(q.id, { q, rune, rubble, st: 0, t: 0 });
  });
  // Dampf: Strahl quer durch die Strecke (zwei gekreuzte Flächen, zur Wand hin breiter und blasser)
  const ventFx = L.vents.map((v) => {
    const dir = v.horiz ? V(0, 0, -v.side) : V(-v.side, 0, 0), noz = V(v.px + dir.x * 0.6, 1.15, v.pz + dir.z * 0.6), len = v.w - 0.8;
    const pos = [], uv = [], col = [], N = 6;
    for (const plane of [0, 1]) for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, h0 = 0.1 + 0.62 * t0, h1 = 0.1 + 0.62 * t1, a0 = Math.sin(Math.min(1, t0 * 5) * 1.57) * (1 - t0 * 0.8), a1 = Math.sin(Math.min(1, t1 * 5) * 1.57) * (1 - t1 * 0.8);
      const P = (t, h) => plane ? [t * len, 0, h] : [t * len, h, 0];
      for (const [t, h, a, vv] of [[t0, -h0, a0, 0], [t1, -h1, a1, 0], [t1, h1, a1, 1], [t0, -h0, a0, 0], [t1, h1, a1, 1], [t0, h0, a0, 1]]) { pos.push(...P(t, h)); uv.push(t * 1.5, vv); col.push(1, 1, 1, a); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    const mat = new THREE.MeshBasicMaterial({ map: S.steam, color: 0xb4ccd4, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
    const mesh = new THREE.Mesh(g, mat); mesh.position.copy(noz); mesh.rotation.y = Math.atan2(-dir.z, dir.x); mesh.visible = false; mesh.renderOrder = 2; attach(mesh, v.x, v.z);
    return { v, dir, noz, len, mesh, mat, t: -1, w: 0, d: 0, acc: 0 };
  });
  // Lore: steht am fernen Ende der Strecke, rollt nach dem Auslösen heran und kippt am Ende aus dem Gleis
  const cartFx = L.carts.map((c) => {
    const b = { pos: [], nor: [], col: [], bake: [] }, amb = [0.3, 0.27, 0.25];
    for (const name of ['Lore', 'Lore_Ladung']) for (const p of (lib[name]?.hd ? [] : lib[name]?.parts || [])) flatInto(b, p.geo, p.mat, M4(), amb, 1);
    let ladung = null; const g = new THREE.Group(), hd = hatEH('Lore') && hatEH('Lore_Ladung'), raeder = []; if (hd) { const lo = instantiate('EH_Lore', { still: true }), la = ladung = instantiate('EH_Lore_Ladung', { still: true }); g.add(lo, la); lo.traverse(o => { if (o.isMesh && o.userData.mov && Math.abs(o.userData.mov.ax.x) > 0.9 && o.userData.mov.piv.y < 0.35) raeder.push(o); }); for (const o of raeder) { const pv = new THREE.Group(); pv.position.copy(o.userData.mov.piv); o.position.sub(pv.position); lo.add(pv); pv.add(o); o.userData.achse = pv; } }
    else g.add(new THREE.Mesh(flatGeo(b), S.flat));
    const lampS = new THREE.Sprite(S.spark); lampS.position.set(0, .716, -.87); lampS.scale.setScalar(0.01); g.add(lampS);
    const yaw = c.horiz ? (c.ux > 0 ? -Math.PI / 2 : Math.PI / 2) : (c.uz > 0 ? Math.PI : 0); // Nase (−z des Bausteins) in Fahrtrichtung
    group.add(g);
    const stop = V(c.x1 + (c.horiz ? 0 : 1.1), 0.42, c.z1 + (c.horiz ? 1.1 : 0));
    const fxc = { c, g, lampS, yaw, raeder, stop, ladung: hd ? ladung : null, st: 0, t: 0, w: 1, v: 5, s: 0, acc: 0 };
    return fxc;
  });
  const cartPark = (f) => { f.st = 0; f.t = 0; f.s = 0; f.g.position.set(f.c.x0, .15, f.c.z0); f.g.rotation.set(0, f.yaw, 0); f.lampS.scale.setScalar(0.01); for (const k of f.c.stop) k.off = true; };
  const cartWreck = (f) => { f.st = 4; f.g.position.copy(f.stop); f.g.rotation.set(0, f.yaw + 0.5, f.c.horiz ? -1.35 : 1.35, 'YXZ'); f.lampS.scale.setScalar(0.01); for (const k of f.c.stop) k.off = false; };
  cartFx.forEach(cartPark);
  const bohlen = schachtbohlen(group, covers, { tiefe: DEPTH, leicht: EH.leicht, klang: (n, x, z, k) => mineSfx('krach', vol(x, z, 18) * 0.45 * k) }), unfall = lorenbruch(group, cartFx, { leicht: EH.leicht, frei: (q, r) => (L.colFor ? L.colFor(0) : L.col).resolve(q, r), klang: (n, x, z, k) => mineSfx(n === 'krach' ? 'krach' : 'klick', vol(x, z, n === 'krach' ? 30 : 14) * k) });   // Bohlen brechen, Loren verunglücken (einsturz.js)

  // Ereignisse der Fallen vom Spielleiter (level2.js reicht sie durch)
  function hazard(ev) {
    if (ev.k === 'm2dampf') { const f = ventFx[ev.i]; if (!f) return; f.t = 0; f.w = ev.w; f.d = ev.d; f.hiss = false; f.eh = dampfstrahl(f.noz, f.dir, f.len, ev.w, ev.d); mineSfx('zisch', vol(f.v.x, f.v.z, 18)); }
    else if (ev.k === 'm2lore') { const f = cartFx[ev.i]; if (!f || f.st) return; f.st = 1; f.t = 0; f.w = ev.w; f.v = ev.v; mineSfx('rollen', vol(f.c.tx, f.c.tz, 40), ev.w + f.c.len / ev.v); }
    else if (ev.k === 'm2knarren') { const c = covers.get(ev.id); if (!c || c.st) return; c.st = 1; c.t = 0; mineSfx('knarren', vol(c.p.cx, c.p.cz, 16)); }
  }
  function onObj(ev) {
    if (ev.k === 'tropf') { dropObj(ev); return; }
    if (ev.k === 'portal') { portalTarget = 1; portal.auf(); }
    else if (ev.k === 'einbruch') { const c = covers.get(ev.id); L.setPit(ev.id, true); if (c && c.st < 2) { c.st = 2; c.t = 0; bohlen.los(ev.id); splittern(c.p.cx, c.p.cz, c.p.x1 - c.p.x0, c.p.z1 - c.p.z0); mineSfx('bersten', vol(c.p.cx, c.p.cz, 22)); } }
    else if (ev.k === 'falle') { const f = plateFx.get(ev.id); if (!f || f.st) return; f.st = 1; f.t = 0; f.d = ev.d ?? 1.3; mineSfx('klick', vol(f.q.x, f.q.z, 16)); for (let k = 0; k < 5; k++) { const a = k * 1.26 + f.q.x, d = k ? 0.9 + (k % 2) * 0.7 : 0; rockfall(f.q.x + Math.cos(a) * d, f.q.z + Math.sin(a) * d, f.d + k * 0.05); } }
    else if (ev.k === 'lore_ende') { const f = cartFx.find(q => q.c.id === ev.id); if (!f || f.st === 4) return; if (!f.st) { cartWreck(f); return; } for (const k of f.c.stop) k.off = false; if (f.st < 3) { f.st = 3; f.t = 0; unfall.springt(f); } }
  }
  function reset() {
    resetDrops();
    portalOpen = portalTarget = 0; portal.zu(); for (const q of spaene) q.m.visible = false; schlag?.zu();
    L.resetHazards();
    for (const c of covers.values()) { c.st = 0; c.t = 0; for (const k of c.planks) { k.m.visible = true; k.m.position.copy(k.home); k.m.rotation.copy(k.rot); k.vy = 0; } }
    for (const f of plateFx.values()) { f.st = 0; f.rune.visible = true; f.rune.scale.setScalar(1); f.rubble.visible = false; }
    for (const f of ventFx) { f.t = -1; f.mesh.visible = false; }
    bohlen.zu(); unfall.zu(); cartFx.forEach(cartPark); cartLight.intensity = 0;
  }

  // ---- Pendelbeile und lose Tropfsteine (bewegliche Teile; die Uhrzeit bestimmt den Takt, damit alle Geräte dasselbe sehen)
  const steel = new THREE.MeshLambertMaterial({ color: 0x9aa4ae, emissive: 0x1a1e24 }), edgeMat = new THREE.MeshBasicMaterial({ color: 0xd8e4ee }), beamMat = new THREE.MeshLambertMaterial({ color: 0x4a3420 });
  const bladeGeo = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.62, 0.05); sh.quadraticCurveTo(0, -0.62, 0.62, 0.05); sh.quadraticCurveTo(0, -0.28, -0.62, 0.05); return new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025); })();
  const pend = (L.pendels || []).map((q) => { const pivot = new THREE.Group(); pivot.position.set(q.x, Math.min(q.len + 0.55, L.ceilAt(q.x, q.z) - 0.12), q.z); pivot.rotation.y = q.horiz ? -Math.PI / 2 : 0; group.add(pivot);   // so schwingt das Beil auf derselben Seite, auf der die Simulation trifft
    const swing = new THREE.Group(); pivot.add(swing);
    if (hatEH('Pendelbeil')) { const b = instantiate('EH_Pendelbeil'), h = instantiate('EH_Pendel_Balken'); b.scale.set(q.len / 2.5, q.len / 2.5, 1.2); swing.add(b); h.rotation.y = Math.PI / 2; h.scale.x = (q.w + 0.6) / 2.8; pivot.add(h); return { q, swing, last: 0 }; }
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, q.len - 0.35, 6), steel); rod.position.y = -(q.len - 0.35) / 2; swing.add(rod);
    const blade = new THREE.Mesh(bladeGeo, steel); blade.position.y = -q.len + 0.32; swing.add(blade);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.012, 3, 24, Math.PI * 0.8).rotateZ(Math.PI * 1.1), edgeMat); edge.position.y = -q.len + 0.62; swing.add(edge);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(q.w + 0.6, 0.22, 0.24), beamMat); beam.rotation.y = Math.PI / 2; pivot.add(beam);
    return { q, swing, last: 0 }; });
  const wind = pend.length && hatEH('Pendelbeil') ? beilwind(pend, { leicht: EH.leicht }) : null;
  // Risse im Deckenfels rund um einen lockeren Tropfstein: gezackte, spitz auslaufende Sprünge mit Abzweigen
  const rissGeo = (() => { const p = []; const sprung = (x, z, a, l, w, tiefe) => { const n = 5; for (let i = 0; i < n; i++) { const k0 = i / n, k1 = (i + 1) / n, b = a + Math.sin(i * 12.9 + a * 7.7) * 0.55, x1 = x + Math.cos(b) * l / n, z1 = z + Math.sin(b) * l / n, w0 = w * (1 - k0), w1 = w * (1 - k1), nx = -Math.sin(b), nz = Math.cos(b);
      p.push(x - nx * w0, 0, z - nz * w0, x + nx * w0, 0, z + nz * w0, x1 + nx * w1, 0, z1 + nz * w1, x - nx * w0, 0, z - nz * w0, x1 + nx * w1, 0, z1 + nz * w1, x1 - nx * w1, 0, z1 - nz * w1); if (tiefe && i === 2) sprung(x1, z1, b + (Math.sin(a * 5) > 0 ? 0.8 : -0.8), l * 0.45, w * 0.55, 0); x = x1; z = z1; } };
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.sin(i * 5.3) * 0.25; sprung(Math.cos(a) * 0.24, Math.sin(a) * 0.24, a, 0.42 + 0.3 * Math.abs(Math.sin(i * 2.7)), 0.024, 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; })();
  const dropGeo = new THREE.ConeGeometry(0.3, 1.7, 7).rotateX(Math.PI).translate(0, -0.85, 0);
  const drops = (L.drops || []).map((d) => { const m = hatEH('Tropfsteinfalle') ? instantiate('EH_Tropfsteinfalle') : new THREE.Mesh(dropGeo, S.rockDyn); m.scale.set(d.s, Math.min(d.s, (d.y - 2.0) / 1.7), d.s); m.position.set(d.x, d.y, d.z); group.add(m);   // breit und gedrungen: die Spitze lauert über den Köpfen, nicht mitten im Gang
    const crack = new THREE.Mesh(rissGeo, new THREE.MeshBasicMaterial({ color: 0x120d0a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); crack.position.set(d.x, d.y - 0.02, d.z); crack.scale.setScalar(d.s); group.add(crack);
    return { d, m, st: 0, t: 0, v: 0 }; });
  const resetDrops = () => { for (const r of drops) { r.st = 0; r.t = 0; r.v = 0; r.m.position.y = r.d.y; r.m.rotation.set(0, 0, 0); r.m.visible = true; } zapfen?.zu(); };
  const zapfen = hatEH('Tropfsteinfalle') ? tropfsteine(group, drops.map(r => ({ m: r.m, x: r.d.x, z: r.d.z, y0: r.d.y, s: r.d.s })), { hoehe: (x, z) => L.groundAt(x, z), leicht: EH.leicht, hell: 0.8, klang: (n, d) => mineSfx(n === 'zapfenbruch' ? 'krach' : 'knarren', vol(d.x, d.z, n === 'zapfenbruch' ? 26 : 18)) }) : null;
  const dropObj = (ev) => { const r = drops[ev.i]; if (!r) return; if (zapfen) { if (ev.st === 1) zapfen.warnen(ev.i); else if (ev.st === 2) zapfen.los(ev.i); return; } if (ev.st === 1 && r.st === 0) { r.st = 1; r.t = 0; mineSfx('knarren', vol(r.d.x, r.d.z, 18)); } else if (ev.st === 2) { if (r.st < 2) { r.st = 2; r.v = 0; } } };

  let dustAcc = 0, dripT = 0, mistAcc = 0, falling = false;
  return {
    sperre: verdeckt,
    group, fog, background, mehr, chunks, rockfall, hazard, onObj, reset,
    dispose() { disposeGroup(group); },
    update(dt, t, camPos, fx) {
      wasserlachen?.update(dt, t, camPos, fx); hallwasser?.update(dt, t, camPos, fx); now = t; erzTime.value = t; if (HD) { grubenzeit(t); RFT.value = t; } cam.copy(camPos); FROST.value = 0;
      updateChunks(chunks, camPos);
      halle?.update(dt, t, camPos); town?.update(dt, t, camPos, fx); saele?.update(dt, t, camPos);
      { const d = Math.hypot(camPos.x - L.arena.x, camPos.z - L.arena.z), k = Math.max(0, Math.min(1, (L.arena.r + 11 - d) / 2.5)), w = k * k * (3 - 2 * k), f = (range - 1.5) * VC.far, weit = d + L.arena.r + 8; mehr.v = Math.max(0, weit - range) * w; mehr.nebel = Math.max(0, weit + 1 - f) * w; fog.far = f + mehr.nebel; fog.near = VC.near + Math.max(0, weit * (L.variant === 'nebel' ? 0.42 : 0.7) - VC.near) * w;
        if (saalDa) for (const s of L.saele) { const [u, v] = s.zu(camPos.x, camPos.z); if (Math.abs(u) > s.A + 1 || v < -9) continue; const k = Math.max(0, Math.min(1, (v + 9) / 6)), w = k * k * (3 - 2 * k), weit = Math.hypot(Math.abs(u) + s.A, Math.abs(v - s.B) + s.B) + 3; mehr.v = Math.max(mehr.v, Math.max(0, weit - range) * w); mehr.nebel = Math.max(mehr.nebel, Math.max(0, weit * (L.variant === 'nebel' ? 1.1 : 1.6) + 1 - f) * w); fog.far = f + mehr.nebel; fog.near = Math.max(fog.near, VC.near + Math.max(0, weit * (L.variant === 'nebel' ? 0.2 : 0.45) - VC.near) * w); }
        if (HO) { const k = Math.max(0, Math.min(1, (camPos.z - HO.zN + 9) / 6)), w = k * k * (3 - 2 * k); if (w > 0) { const weit = Math.hypot(Math.abs(camPos.x - HO.x) + HO.A, Math.abs(camPos.z - HO.z) + HO.B) + 3; mehr.v = Math.max(mehr.v, Math.max(0, weit - range) * w); mehr.nebel = Math.max(mehr.nebel, Math.max(0, weit * (L.variant === 'nebel' ? 1.05 : 1.5) + 1 - f) * w); fog.far = f + mehr.nebel; fog.near = Math.max(fog.near, VC.near + Math.max(0, weit * (L.variant === 'nebel' ? 0.15 : 0.5) - VC.near) * w); } } }
      for (const a of liveFx) { const d = Math.hypot(a.x - camPos.x, a.z - camPos.z); a.root.visible = d < 46; if (a.mixer && d < 30) a.mixer.update(dt); }
      if (fx && L.fires?.length) { fireT -= dt; if (fireT <= 0) { fireT = 0.05; for (const f of L.fires) if (Math.hypot(f.x - camPos.x, f.z - camPos.z) < 18) { fx.emit(tmp.set(f.x + (Math.random() - 0.5) * 0.3, f.y, f.z + (Math.random() - 0.5) * 0.3), 1, Math.random() < 0.5 ? 0xffa030 : 0xff5a14, { speed: 0.5, life: 0.7, gravity: -1.6 }); } } }
      myLamp.position.set(camPos.x, camPos.y + 0.25, camPos.z); myLamp.intensity = LAMP * (1 + Math.sin(t * 13) * 0.02) * (L.variant === 'zerfall' ? 0.9 + 0.1 * Math.sin(t * 2.7) * Math.sin(t * 7.1) : 1);
      if (flowMat) flowMat.uniforms.t.value = t; if (crackMat) crackMat.opacity = 0.8 + Math.sin(t * 1.7) * 0.15;
      if (wispPts) { const P = wispPts.geometry.attributes.position; L.wisps.forEach((w, i) => { const s = Math.sin(t * 0.22 + w.ph) * w.len / 2; P.setXYZ(i, w.x + (w.horiz ? s : Math.sin(t * 0.7 + w.ph) * 0.5), 1.1 + Math.sin(t * 0.9 + w.ph * 2) * 0.35, w.z + (w.horiz ? Math.sin(t * 0.7 + w.ph) * 0.5 : s)); }); P.needsUpdate = true; wispPts.material.size = 0.8 + Math.sin(t * 3) * 0.12;
        if (irr) { let n = 0; L.wisps.forEach((w, i) => { const x = P.getX(i), z = P.getZ(i); if (Math.hypot(x - camPos.x, z - camPos.z) > 26) return; const a = Math.cos(t * 0.22 + w.ph) * 0.11 * w.len, b = Math.cos(t * 0.7 + w.ph) * 0.35, vx = w.horiz ? a : b, vz = w.horiz ? b : a; tmpM.makeRotationY(Math.atan2(-vx, -vz)).scale(tmp.setScalar(0.62 + 0.06 * Math.sin(t * 2.6 + w.ph))).setPosition(x, P.getY(i), z); for (const m of irr) m.setMatrixAt(n, tmpM); n++; }); for (const m of irr) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } }
      for (const q of spaene) { if (!q.m.visible) continue; q.t -= dt; const o = q.m.position; if (q.t < 0) { q.m.visible = false; continue; } if (q.t < 0.5) q.m.scale.multiplyScalar(Math.max(0, 1 - dt * 5)); if (q.liegt) { if (L.groundAt(o.x, o.z) < o.y - 0.3) q.liegt = false; else continue; }
        q.v.y -= 9.8 * dt; o.addScaledVector(q.v, dt); q.m.rotation.x += q.w.x * dt; q.m.rotation.y += q.w.y * dt; q.m.rotation.z += q.w.z * dt; const b = L.groundAt(o.x, o.z) + 0.05; if (o.y < b && q.v.y < 0) { o.y = b; if (q.v.y < -2) { q.v.multiplyScalar(0.35); q.v.y *= -1; q.w.multiplyScalar(0.4); } else { q.liegt = true; q.m.rotation.set(0, q.m.rotation.y, 0); } } }
      if (lavaMat) { lavaMat.uniforms.t.value = t; if (fx && !W && Math.random() < dt * 6) { const a = Math.random() * 6.283, d = 1 + Math.random() * 7; tmp.set(camPos.x + Math.cos(a) * d, 0.2 + Math.random() * 2.5, camPos.z + Math.sin(a) * d); fx.emit(tmp, 1, Math.random() < 0.6 ? 0xff7a20 : 0xffc040, { speed: 0.3, life: 2.2, gravity: -0.35, spread: 1 }); } }
      { const nowS = (Date.now() + (L.uhr || 0)) / 1000; for (const p of pend) { const q = p.q, th = Math.sin(nowS * 6.2832 / q.per + q.ph) * q.amp; p.swing.rotation.z = th;
          if (Math.sign(th) !== Math.sign(p.last) && Math.hypot(q.x - camPos.x, q.z - camPos.z) < 14) mineSfx('zisch', vol(q.x, q.z, 14) * 0.6); p.last = th; } wind?.update(dt, t, camPos, fx); }
      if (zapfen) zapfen.update(dt, t, camPos, fx); else for (const r of drops) { if (r.st === 1) { r.t += dt; r.m.rotation.z = Math.sin(t * 40) * 0.03 * Math.min(1, r.t * 2); if (fx && Math.random() < dt * 14) fx.emit(tmp.set(r.d.x, r.d.y - 0.1, r.d.z), 1, 0x9a8f80, { speed: 0.2, life: 0.7, gravity: 4 }); }
        else if (r.st === 2 && r.m.visible) { r.v -= 14 * dt; r.m.position.y += r.v * dt; if (r.m.position.y - 1.6 * r.m.scale.y <= 0) { r.m.position.y = 0.2; r.m.rotation.set(1.45, 0, 0.3); r.st = 3; if (fx) fx.emit(tmp.set(r.d.x, 0.3, r.d.z), 30, 0x8a8478, { speed: 3, life: 0.7, gravity: 5 }); mineSfx('krach', vol(r.d.x, r.d.z, 26)); } } }
      if (W) { W.lichter([myLamp, cartLight]); W.update(dt, t, camPos); } nimmLuft(null); if (mist) { mist.material.uniforms.t.value = t; mist.material.uniforms.cam.value.copy(camPos); }
      if (shaftMat) { shaftMat.uniforms.t.value = t; if (fx) for (const s of shaftDust) if (Math.hypot(s.x - camPos.x, s.z - camPos.z) < 16 && Math.random() < dt * 6) fx.emit(tmp.set(s.x + (Math.random() - 0.5) * s.r * 1.6, 0.3 + Math.random() * (s.y - 0.6), s.z + (Math.random() - 0.5) * s.r * 1.6), 1, 0xfff0c8, { speed: 0.04, life: 3.2, gravity: 0.03, drag: 0.6 }); }
      if (L.variant === 'zerfall' && fx && !W && Math.random() < dt * 4) { const a = Math.random() * 6.283, d = 1 + Math.random() * 6; tmp.set(camPos.x + Math.cos(a) * d, 0.5 + Math.random() * 2.4, camPos.z + Math.sin(a) * d); fx.emit(tmp, 1, 0xb8b0a0, { speed: 0.05, life: 3.5, gravity: 0.04, spread: 1 }); }   // Staub in der Luft
      glows.material.size = VC.glow + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.04;
      portal.update(dt, t, fx); portalOpen = portal.offen; portalLight.intensity = 2 + portalOpen * 5 + portal.U.uB.value * 9 + Math.sin(t * 2.1) * 0.3;
      schlag?.update(dt, t, camPos, fx);
      // Sturz in eine Schlucht: Windgeräusch für den, der fällt
      { const down = L.groundAt(camPos.x, camPos.z) < -1; if (down && !falling) mineSfx('sturz', 1); falling = down; }
      // Druckplatten
      S.rune.opacity = 0.5 + Math.sin(t * 3.2) * 0.25;
      for (const f of plateFx.values()) { if (!f.st) continue; f.t += dt; if (f.st === 1) { f.rune.scale.setScalar(1 + f.t * 5); if (f.t > 0.35) f.rune.visible = false; if (f.t > f.d + 0.1) { f.st = 2; f.rubble.visible = true; } } }
      // Bohlen über dem Schacht: erst knarren und wackeln sie, dann brechen sie weg
      bohlen.update(dt, t, camPos, fx); unfall.update(dt, camPos);
      // Dampf
      for (const f of ventFx) {
        if (f.t < 0) continue; f.t += dt;
        const on = f.t >= f.w, end = f.w + f.d, near = Math.hypot(camPos.x - f.v.x, camPos.z - f.v.z) < 24;
        if (on && !f.hiss) { f.hiss = true; mineSfx('dampf', vol(f.v.x, f.v.z, 20), f.d); }
        if (f.t > end + 0.35) { f.t = -1; f.mesh.visible = false; continue; }
        const k = on ? Math.min(1, (f.t - f.w) / 0.12) * Math.min(1, Math.max(0, (end + 0.35 - f.t) / 0.35)) : 0;
        f.mesh.visible = !f.eh; f.mat.opacity = on ? 0.62 * k : 0.16 * (f.t / f.w); f.mesh.scale.set(on ? 0.3 + 0.7 * k : 0.22, 1, 1);
        if (fx && near) { f.acc += dt * (on ? 70 : 16); while (f.acc > 1) { f.acc--; if (on && f.t < end) fx.emit(f.noz, 1, Math.random() < 0.5 ? 0xd4e6ec : 0x9ab4be, { speed: f.len / 0.42, dir: f.dir, spread: 0.2, life: 0.5, drag: 0.6, gravity: -0.8 }); else if (!on) fx.emit(f.noz, 1, 0xb8ccd4, { speed: 0.9, dir: f.dir, spread: 0.6, life: 0.5, gravity: -0.7 }); } }
      }
      S.steam.offset.x = -t * 1.7;
      // Lore
      let cl = 0;
      for (const f of cartFx) {
        const c = f.c; f.g.visible = Math.hypot(camPos.x - f.g.position.x, camPos.z - f.g.position.z) < range + 4;
        if (f.st === 1 || f.st === 2) {
          f.t += dt;
          if (f.st === 1) { const e = Math.min(1, f.t / f.w); f.g.rotation.z = Math.sin(t * 46) * 0.03 * e; f.g.position.y = .15 + Math.max(0, Math.sin(t * 21)) ** 6 * 0.03 * e; if (f.t >= f.w) { f.st = 2; f.g.rotation.z = 0; } }
          else { f.s = Math.min(c.len, (f.t - f.w) * f.v); const stoss = (d) => { const u = ((f.s + d) % 1.6) / 1.6; return Math.sin(Math.min(1, u * 3.2) * Math.PI) * Math.exp(-u * 2); }, vo = stoss(0.42), hi = stoss(-0.42 + 1.6); f.g.position.set(c.x0 + c.ux * f.s, .15 + (vo + hi) * 0.014, c.z0 + c.uz * f.s); f.g.rotation.set((vo - hi) * 0.035, f.yaw, Math.sin(f.s * 1.9) * 0.035 + Math.sin(t * 27) * 0.012, 'YXZ'); if (f.ladung) f.ladung.position.y = (vo + hi) * 0.012; for (const o of f.raeder) o.userData.achse.rotation.x = -f.s / 0.15; if (f.s >= c.len) { f.st = 3; f.t = 0; unfall.springt(f); } }
          const glow = Math.min(1, f.t / 0.5) * (0.85 + Math.sin(t * 40) * 0.15); f.lampS.scale.setScalar(0.9 * glow + 0.01); cl = 7 * glow; cartLight.position.set(f.g.position.x + c.ux * .94, .94, f.g.position.z + c.uz * .94);
          if (fx && f.g.visible) { f.acc += dt * (f.st === 2 ? 60 : 14); while (f.acc > 1) { f.acc--; fx.emit(tmp.set(f.g.position.x + (Math.random() - 0.5) * 0.7, 0.12, f.g.position.z + (Math.random() - 0.5) * 0.7), 1, Math.random() < 0.6 ? 0xffb040 : 0xff6a20, { speed: 2.2, dir: tmp2.set(-c.ux, 0.5, -c.uz), spread: 0.7, life: 0.35, gravity: 5 }); } }
        } else if (f.st === 3) { // springt aus dem Gleis und kippt gegen den Stoß (bis das Ende vom Spielleiter bestätigt ist)
          f.t += dt; cl = 7 * Math.max(0, 1 - f.t / 0.4); f.lampS.scale.setScalar(0.9 * Math.max(0, 1 - f.t / 0.5) + 0.01); if (unfall.lauf(f, dt, fx)) cartWreck(f);
        }
        if (f.burst && fx) { f.burst = false; splittern(f.stop.x, f.stop.z, 0.8, 0.8, 0.7); fx.emit(tmp.copy(f.stop).setY(0.6), 50, 0x8a8478, { speed: 4, life: 0.8, gravity: 4 }); fx.emit(tmp, 30, 0xffa040, { speed: 5, life: 0.4, gravity: 6 }); fx.emit(tmp, 24, 0x15161c, { speed: 3, life: 1.0, gravity: 7 }); }
      }
      cartLight.intensity += (cl - cartLight.intensity) * Math.min(1, dt * 12);
      if (!fx) return;
      rauchen(L, dt, camPos, fx);
      // Staub im Lampenlicht
      dustAcc += dt * 5; while (dustAcc > 1) { dustAcc--; fx.emit(tmp.set(camPos.x + (Math.random() - 0.5) * 7, 0.4 + Math.random() * 2.2, camPos.z + (Math.random() - 0.5) * 7), 1, VC.dust, { speed: 0.06, life: 2.6, gravity: -0.03, drag: 0.5 }); }
      // Tropfen von den Tropfsteinen in der Nähe
      dripT -= dt; if (dripT <= 0) { dripT = 0.12 + Math.random() * 0.2; const d = drips[Math.floor(Math.random() * drips.length)]; if (d && Math.hypot(d[0] - camPos.x, d[2] - camPos.z) < 14) fx.emit(tmp.set(d[0], d[1], d[2]), 1, 0x9ad4e6, { speed: 0.02, life: 0.85, gravity: 9, drag: 0 }); }
      // Dunst steigt aus den Schluchten: so erkennt man den Abgrund schon von weitem
      mistAcc += dt * 9; while (mistAcc > 1) { mistAcc--; const p = L.pits[Math.floor(Math.random() * L.pits.length)]; if (p && p.open && Math.hypot(p.cx - camPos.x, p.cz - camPos.z) < 18) fx.emit(tmp.set(p.x0 + Math.random() * (p.x1 - p.x0), -2.5 + Math.random() * 2, p.z0 + Math.random() * (p.z1 - p.z0)), 1, 0x2a8a96, { speed: 0.25, dir: UP, spread: 0.4, life: 2.4, gravity: -0.35, drag: 0.4 }); }
      if (portalOpen > 0.5 && Math.random() < dt * 14) fx.emit(tmp.set(L.portal.x + (Math.random() - 0.5) * 3, 0.5 + Math.random() * 3, L.portal.z + 0.3), 1, Math.random() < 0.5 ? 0xff6a20 : 0xffc040, { speed: 0.5, life: 1.2, gravity: -0.6 });
    },
  };
}
