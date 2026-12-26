// Ebene 1: baut aus dem Layout die sichtbare Welt.
import { baueArena } from './arenen.js';
import { baumpilze } from './baumpilze.js';
import * as THREE from 'three';
import { feuer, feuerDa, feuerMesh } from './feuer.js';
import { baueZelt } from './himmel.js';
import { still, unterTage } from './scenegraph.js';
import { kacheln } from './cells.js';
import { hatWasser, hatWA, Wasser, Enten, Libellen, Fische, treibend, moor, rasterH } from './wasser.js';
import { lib, instantiate, instanzen, StaticBatch, Scatter, libMat, werte, WIND, FOLIAGE, FROST, merke, GESETZT, ansicht } from './assets.js';
import { meadowView } from './windhain.js';
import { prepareMood1, buildMood1 } from './mood1.js';
import { prepareCozy1, buildCozy1, houseParts, winMat } from './cozy1.js';
import { softPoints } from './dunst.js';
import { sfx } from './audio.js';
import { haintor } from './tore.js';
import { waldschrein } from './ziele.js';
import { fangeisen, wespennester, pfeilfallen } from './fallen.js';
import { FLOOR2, imHaus, FELD1 } from './layout1.js';
import { planteile } from './dorf.js';
import { SEE } from './weite1.js';
import { MH, hatMH, GRENZEN, lage, wiesenboden, wolken, schwarm, grobHalm } from './morgenhain.js';
import { kleinstufen } from './blumenwerk.js';
import { Horizont } from './horizont.js';
import { RFT, moveMaterial } from './rfmove.js';
import { baueStuben, draussen } from './stubenwerk.js';
import { gridHeights } from './placing.js';
import { festAuf } from './stand.js';
import { Spuren, neigung } from './spuren.js';
import { GLOW } from './fx.js';
import { acker, verwischen, fransen, wegenden } from './bodenbild.js';
import { makeRng } from './rng.js';
import { grottenGelaende } from './grottenbau.js';
import { Hoehle, hoehleDa } from './hoehle.js';

const lam = (color, x = {}) => new THREE.MeshLambertMaterial({ color, ...x });
const up = new THREE.Vector3(0, 1, 0);
// Flach auf dem Gelände: kippt den Baustein in die Hangneigung und setzt ihn auf den tiefsten Punkt seiner Grundfläche,
// damit Wegsteine, Bodenplatten und Kiesel am Hang nicht in der Luft schweben (rad = halbe Breite der Grundfläche)
const WIRFT = /^(Barrel|Crate|FarmCrate|Stall|PropWagon|Cart|Bench|Cauldron|CageSmall|AnvilLog|Bucket|Whetstone|Dummy|Skull|Pot|ChainCoil|BearTrap|Stool|WeaponStand|Candles|Kuerbis|Column|Statue|RW_(Stump|Well|Menhir|Sign)|Bienenkoerbe|Vogelscheuche|Blumenwagen|Heuballen|Vogelhaus)/;   // steht auf der Wiese und bekommt einen Kontaktschatten
const FLAT = /^(Picknick|Floor|RockPath|Pebble|Bricks|Brick$|ChainCoil|Rope|BearTrap|Pot\dBroken|AxeBronze)/;
function onSlope(H, x, z, rot = 0, s = 1, rad = 0.6, sink = 0.02) {
  const e = Math.max(0.3, rad), hx0 = H(x - e, z), hx1 = H(x + e, z), hz0 = H(x, z - e), hz1 = H(x, z + e);
  const n = new THREE.Vector3(hx0 - hx1, 2 * e, hz0 - hz1).normalize(), q = new THREE.Quaternion().setFromUnitVectors(up, n).multiply(new THREE.Quaternion().setFromAxisAngle(up, rot));
  const y = Math.min(H(x, z), (hx0 + hx1 + hz0 + hz1) / 4) - sink;
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s));
}
function mtx(x, y, z, rot = 0, s = 1) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, rot), new THREE.Vector3(s, s, s)); }

function colored(geo, color, darkBottom = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo; const n = g.attributes.position.count; const c = new Float32Array(n * 3); const col = new THREE.Color(color);
  g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
  for (let i = 0; i < n; i++) { const k = 1 - darkBottom * (1 - (g.attributes.position.getY(i) - y0) / (y1 - y0 || 1)); c[i * 3] = col.r * k; c[i * 3 + 1] = col.g * k; c[i * 3 + 2] = col.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g;
}
function mergeGeos(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const g of list) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); out.computeBoundingBox(); return out;
}
function skyDome(cols = [[0.78, 0.89, 0.97], [0.20, 0.47, 0.86]]) {
  return new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { cH: { value: new THREE.Vector3(...cols[0]) }, cZ: { value: new THREE.Vector3(...cols[1]) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 cH; uniform vec3 cZ; varying vec3 vP; void main(){ vec3 d = normalize(vP); float h = clamp(d.y, 0.0, 1.0);
      vec3 col = mix(cH, cZ, pow(h, 0.55));
      vec3 sun = normalize(vec3(-0.45, 0.62, -0.64)); float s = max(dot(d, sun), 0.0);
      col += vec3(1.0,0.88,0.66) * (pow(s, 600.0) * 3.0 + pow(s, 12.0) * 0.22 + pow(s, 3.0) * 0.06);
      gl_FragColor = vec4(col, 1.0); }` }));
}

let DETAIL = null;
// Kachelbare Feinstruktur für den Boden (Halme, Krümel): wird über die große Bodentextur gelegt, damit es aus der Nähe nicht verwaschen wirkt
function detailTexture(r) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#868686'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? 'rgba(60,60,60,0.22)' : 'rgba(190,190,190,0.2)'; g.beginPath(); g.arc(r() * 512, r() * 512, 1 + r() * 5, 0, 6.3); g.fill(); }
  g.lineCap = 'round';
  for (let i = 0; i < 5200; i++) { const x = r() * 512, y = r() * 512, a = -1.57 + (r() - 0.5) * 1.4, l = 5 + r() * 11; g.strokeStyle = i % 3 ? 'rgba(210,210,210,0.3)' : 'rgba(50,50,50,0.3)'; g.lineWidth = 0.8 + r() * 1.2; for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// Quader mit Holzmaserung aus der Trim-Textur (u längs der langen Seite, v im hellen oder dunklen Holzstreifen)
function plankBox(x0, x1, y0, y1, z0, z1, v0 = 0.04, v1 = 0.26) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), p = g.attributes.position, uv = g.attributes.uv;
  const lx = x1 - x0, ly = y1 - y0, lz = z1 - z0, long = lx >= lz && lx >= ly ? 0 : lz >= ly ? 2 : 1, off = (x0 * 7.3 + z0 * 3.1 + y0) % 1;
  for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], t = long === 0 ? (q[2] - z0) / (lz || 1) : long === 2 ? (q[0] - x0) / (lx || 1) : (q[0] - x0) / (lx || 1); uv.setXY(i, off + q[long] * 0.45, v0 + (v1 - v0) * Math.max(0, Math.min(1, t))); }
  return g;
}
function beam(a, b, w) { // Kantholz zwischen zwei Punkten
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(), g = plankBox(-w / 2, w / 2, 0, len, -w / 2, w / 2, 0.36, 0.56);
  g.applyMatrix4(new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), new THREE.Vector3(1, 1, 1))); return g;
}

let FEUER = null;   // Flammenstoffe des Lagerfeuers (einmal, für alle Karten)
// Wasser des Teichs je Stimmung (Bildschirmfarben): tief, flach, Ton des Grundes, Klarheit
const WASSERTON = {
  tag: { tief: [0.02, 0.36, 0.42], flach: [0.34, 0.76, 0.70], grund: [1.1, 1.05, 0.92], klar: 1.0 }, nacht: { tief: [0.03, 0.12, 0.26], flach: [0.22, 0.42, 0.60], grund: [0.8, 0.9, 1.1], klar: 1.1 },
  herbst: { tief: [0.16, 0.24, 0.28], flach: [0.62, 0.62, 0.48], grund: [1.05, 0.95, 0.8], klar: 1.1 }, gewitter: { tief: [0.07, 0.16, 0.19], flach: [0.34, 0.46, 0.46], grund: [0.8, 0.85, 0.85], klar: 0.8 },
};
// Himmel, bis die Rundum-Aufnahme für die Spiegelung fertig ist: [am Horizont, oben]
const WASSERHIMMEL = { nacht: [0x1c1a3a, 0x0c0c22], herbst: [0xf09070, 0xb86a80], gewitter: [0x5a6068, 0x33383e] };
export function buildWorld1(source, scene, Q = 1) {
  const L = meadowView(source);
  const r = makeRng(L.seed ^ 0x77aa);
  const group = still(new THREE.Group()); scene.add(group);
  const H = L.oberAt || L.heightAt, I = new THREE.Matrix4();   // sichtbares Gelände (heightAt ist in der Moosgrotte deren Boden)
  // Stimmung (Tag, Nacht, Herbst, Gewitter): zusätzliche Kerzen und Lichter kommen vor dem Aufbau dazu
  L.statics = [...L.statics]; L.small = [...L.small];
  const prep = prepareMood1(L, H, makeRng(L.seed ^ 0x5157)), MD = prep.M, PAL = MD.pal;
  // Gemütliches: Bänke und Blumen an den Häusern, Wäscheleinen, Fenster als Lichtquellen
  const cozyPrep = prepareCozy1(L, H, makeRng(L.seed ^ 0xc02e));
  // Nichts wächst in der Stube: Pilze, Weizen, Büsche und Wegsteine, die in ein Haus oder einen Turm ragen, fallen weg (Breite des Modells zählt mit)
  for (const k of ['small', 'wheat', 'grass', 'bushes', 'stones', 'flowers']) L[k] = L[k].filter(q => { const B = lib[q.n]?.box; return !imHaus(L, q.x, q.z, B ? Math.max(0.25, Math.hypot(Math.max(-B.min.x, B.max.x), Math.max(-B.min.z, B.max.z)) * (q.s || 1) * (k === 'grass' || k === 'flowers' ? 0.62 : 1) + 0.05) : 0.25); });
  if (L.traps) { const zu = (o, d) => L.traps.some(t => Math.hypot(t.x - o.x, t.z - o.z) < d); L.small = L.small.filter(o => !zu(o, /Mushroom/.test(o.n) ? 0.8 + 0.7 * (o.s || 1) : 0.9)); L.bushes = L.bushes.filter(o => !zu(o, 1 + o.s)); }   // nichts wächst durch eine Falle oder verdeckt sie
  const amStamm = baumpilze(L, H);
  prep.src = prep.src.filter(q => !q.cold || !imHaus(L, q.x, q.z, 0.5));   // auch der Schein der Leuchtpilze
  if (MD.pool) for (const w of cozyPrep.windows) if (w.y - H(w.x, w.z) < 3.2) prep.src.push({ x: w.x + w.nx * 1.3, z: w.z + w.nz * 1.3, y: 0.3, c: 0xffb468, k: 0.55, win: true });
  if (MD.pool) for (const l of cozyPrep.lampen) prep.src.push({ x: l.x, z: l.z, y: l.y - H(l.x, l.z), c: 0xffb060, k: 0.7 });
  // Laterne am Steg des Teichs (Kit wasser.glb): Lichtpunkt der Flamme in der Welt
  const stegD = hatWasser() && L.steg && lib.WA_Steg?.licht?.[0], stegL = stegD ? (() => { const S = L.steg, c = Math.cos(S.rot), s = Math.sin(S.rot); return { x: S.x + stegD[0] * c + stegD[2] * s, y: S.y + stegD[1], z: S.z - stegD[0] * s + stegD[2] * c }; })() : null;
  if (stegL && MD.pool) prep.src.push({ x: stegL.x, z: stegL.z, y: stegL.y - H(stegL.x, stegL.z), c: 0xffb060, k: 0.7 });
  FOLIAGE.value = MD.fol;
  // Weite Sicht: Dunst beginnt erst in der Ferne
  scene.fog = new THREE.Fog(MD.fog, (40 + 50 * Q) * MD.near, (150 + 130 * Q) * MD.far);
  scene.background = new THREE.Color(MD.fog); scene.fog.horizont = new Horizont(H, FELD1.m);
  const zelt = baueZelt(L.variant, { group, H, r: L.R }), sky = zelt ? new THREE.Group() : skyDome(MD.sky); sky.renderOrder = -10; group.add(sky);

  // ---- Wolken (ein Mesh)
  const GZ = GRENZEN(), HD = MH.an;
  { const parts = []; const base = new THREE.IcosahedronGeometry(1, 1), neu = [];
    for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = 190 + r() * 240, cx = Math.cos(a) * d, cy = 74 + r() * 50, cz = Math.sin(a) * d, sc = 6 + r() * 8, n = 4 + Math.floor(r() * 5);
      if (HD) { neu.push({ x: cx, y: cy, z: cz, s: new THREE.Vector3(1, 1.1, 1.55).multiplyScalar(sc * (1.0 + n * 0.1)), rot: r() * 6.283, art: i }); continue; }
      for (let k = 0; k < n; k++) { const g = base.clone().scale((1.6 + r() * 1.6) * sc, (0.8 + r() * 0.6) * sc, (1.3 + r()) * sc).translate(cx + ((k - n / 2) * 1.5 + r()) * sc, cy + r() * 0.8 * sc, cz + (r() * 2 - 1) * sc); parts.push(colored(g, 0xffffff, 0.22)); } }
    var clouds = zelt ? new THREE.Group() : HD ? wolken(neu, new THREE.Vector3(L.sun.x, L.sun.y, L.sun.z)) : new THREE.Mesh(mergeGeos(parts.map(p => { p.computeVertexNormals(); return p; })), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); group.add(clouds); }

  // ---- Licht
  const hemi = new THREE.HemisphereLight(0xd8e8ff, 0x6f7f4a, 1.55); group.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.6); sun.position.set(L.sun.x, L.sun.y, L.sun.z).multiplyScalar(100); group.add(sun);

  // ---- Bodentextur: Wiese, Wege, Erde, gemalte Schatten
  const TEX = MH.leicht ? 2560 : 3072, SIZE = FELD1.m, NETZ = FELD1.n, px = (v) => (v / SIZE + 0.5) * TEX, pm = TEX / SIZE;
  const SE = L.ort?.see || null;   // Spiegelsee (weite1.js)
  const cv = document.createElement('canvas'); cv.width = cv.height = TEX; const g = cv.getContext('2d');
  g.fillStyle = PAL.base; g.fillRect(0, 0, TEX, TEX);
  for (let i = 0; i < 34000; i++) { const x = r() * TEX, y = r() * TEX, rad = 3 + r() * 22; g.fillStyle = PAL.blot[i % 4]; g.beginPath(); g.ellipse(x, y, rad, rad * (0.5 + r() * 0.5), r() * 3, 0, 6.3); g.fill(); }
  // Waldboden dunkler
  for (let i = 0; i < 10600; i++) { const x = (r() - 0.5) * SIZE, z = (r() - 0.5) * SIZE; const f = L.forest(x, z); if (f < 0.3) continue; g.fillStyle = `rgba(${PAL.forest[0]},${PAL.forest[1]},${PAL.forest[2]},${0.25 * f})`; g.beginPath(); g.arc(px(x), px(z), (3 + r() * 5) * pm, 0, 6.3); g.fill(); }
  // Verwischen: die Farbflecken sollen ineinander laufen, aus der Nähe sah man sonst ihre Ränder als Ringe im Gras
  verwischen(g, 5);
  // Erde um Häuser, Lager, Tor, Türme, Ruinen
  const dirt = (x, z, rad, col = 'rgba(150,128,88,0.55)') => { const gr = g.createRadialGradient(px(x), px(z), rad * pm * 0.3, px(x), px(z), rad * pm); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(150,128,88,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px(x), px(z), rad * pm, 0, 6.3); g.fill(); };
  for (const h of L.houses) dirt(h.x, h.z, 8);
  const gf = L.gate.toW(0, 8);
  dirt(L.hamlet.x, L.hamlet.z, 9); dirt(L.camp.x, L.camp.z, L.camp.r + 4, 'rgba(110,92,70,0.8)'); dirt(gf[0], gf[1], 12, 'rgba(120,118,110,0.6)'); dirt(L.grove.x, L.grove.z, 8, 'rgba(140,150,110,0.5)'); dirt(L.start.x, L.start.z, 5);
  dirt(L.pond.x, L.pond.z, L.pond.r + 3, 'rgba(96,110,70,0.8)'); dirt(L.farm.x, L.farm.z, 6); dirt(L.shrine.x, L.shrine.z, 8, 'rgba(150,150,130,0.6)');
  for (const T of L.towers) dirt(T.x, T.z, 7, 'rgba(130,120,100,0.6)'); for (const R of L.ruins) dirt(R.x, R.z, 8, 'rgba(120,120,104,0.6)'); dirt(L.tower.x, L.tower.z, 6, 'rgba(120,118,110,0.5)');
  // Boden der großen Orte: Burghof, Tempel und Lager festgetreten, Ufer des Sees schlammig
  for (const o of L.gross || []) { if (o.k === 'see') { dirt(o.x, o.z, SEE.r + 4, 'rgba(96,110,70,0.8)'); dirt(o.x, o.z, 6, 'rgba(130,140,90,0.6)'); } else dirt(o.x, o.z, { burg: 25, linde: 10, tempel: 15, baum: 12, aqua: 9, riesen: 12, friedhof: 11, karawane: 11, garten: 9 }[o.k] || 9, { burg: 'rgba(128,112,84,0.8)', tempel: 'rgba(140,136,112,0.7)', friedhof: 'rgba(96,92,70,0.7)', baum: 'rgba(110,104,64,0.6)' }[o.k] || 'rgba(146,126,86,0.55)'); if (o.k === 'burg') dirt(...o.toW(0, 6), 17, 'rgba(150,132,98,0.7)'); }
  acker(g, L.field, { px, pm, w: makeRng(L.seed ^ 0x51c3), boden: PAL.blot });
  // Wege
  const drawPaths = (w, col) => { g.strokeStyle = col; g.lineWidth = w * pm; g.lineCap = g.lineJoin = 'round'; for (const p of L.paths) { g.beginPath(); p.forEach(([x, z], i) => { if (!i) g.moveTo(px(x), px(z)); else { const [ax, az] = p[i - 1]; g.quadraticCurveTo(px(ax), px(az), px((ax + x) / 2), px((az + z) / 2)); } }); g.lineTo(px(p.at(-1)[0]), px(p.at(-1)[1])); g.stroke(); } };
  // Wegenden laufen in einem Trampelfleck aus statt in einer runden Kappe
  for (const [x, z] of wegenden(L.paths)) { dirt(x, z, 4.2, 'rgba(160,138,92,0.75)'); dirt(x, z, 2.6, 'rgba(179,154,104,0.8)'); }
  drawPaths(4.6, 'rgba(120,135,70,0.5)'); drawPaths(3.2, '#a08a5c'); drawPaths(2.4, '#b39a68');
  // Trampelpfade von den Türen zum Weg, Anschluss des Hauptwegs an den Torvorplatz
  const pfad = (P, w, col) => { g.strokeStyle = col; g.lineWidth = w * pm; g.lineCap = g.lineJoin = 'round'; g.beginPath(); P.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](px(x), px(z))); g.stroke(); };
  for (const q of L.pfade || []) if (q.w > 2) { pfad(q.p, 4.6, 'rgba(120,135,70,0.5)'); pfad(q.p, 3.2, '#a08a5c'); pfad(q.p, 2.4, '#b39a68'); } else { pfad(q.p, q.w + 0.9, 'rgba(120,128,72,0.4)'); pfad(q.p, q.w, 'rgba(150,130,86,0.62)'); pfad(q.p, q.w * 0.55, 'rgba(176,152,104,0.6)'); }
  // Ausgefranste Ränder: Grasbüschel ragen in den Weg, Erde tritt über den Rand (eigener Zufall)
  { const o = { px, pm, w: makeRng(L.seed ^ 0x3f1d), boden: PAL.blot, weg: 'rgba(166,143,96,0.55)' }; for (const p of L.paths) fransen(g, p, { ...o, breit: 3.2 }); for (const q of L.pfade || []) fransen(g, q.p, { ...o, breit: q.w, dicht: 0.4 }); verwischen(g, 1.4); }
  { const c = L.camp, f = L.fire, o = L.campOffen; dirt(c.x, c.z, c.r, 'rgba(134,110,74,0.62)'); if (o != null) for (let k = 0; k < 15; k++) { const s = k / 14, w = Math.sin(s * 5 + c.x) * 0.9; dirt(c.x + Math.cos(o) * (c.r + 1.5) * (1 - s) + (f.x - c.x) * s - Math.sin(o) * w, c.z + Math.sin(o) * (c.r + 1.5) * (1 - s) + (f.z - c.z) * s + Math.cos(o) * w, 3.1 - 0.8 * s, `rgba(158,134,92,${(0.34 - 0.2 * s).toFixed(2)})`); } dirt(f.x, f.z, 2.6, 'rgba(58,48,40,0.75)'); }   // festgetretene Erde im Lager, Asche um das Feuer
  for (let i = 0; i < 18000; i++) { const x = (r() - 0.5) * L.R * 2.05, z = (r() - 0.5) * L.R * 2.05; if (L.pathDist(x, z) > 1.5) continue; g.fillStyle = r() < 0.5 ? 'rgba(140,118,80,0.5)' : 'rgba(190,170,125,0.5)'; g.beginPath(); g.arc(px(x), px(z), 1 + r() * 2.5, 0, 6.3); g.fill(); }
  // Gemalte Schatten (fallen von der Sonne weg)
  const sx = -L.sun.x / L.sun.y, sz = -L.sun.z / L.sun.y;
  const shadow = (x, z, rx, rz, h, a = 0.34) => { const cx = px(x + sx * h * 0.5), cz = px(z + sz * h * 0.5), rad = Math.max(rx, rz) * pm; const gr = g.createRadialGradient(cx, cz, rad * 0.2, cx, cz, rad); gr.addColorStop(0, `rgba(20,40,30,${a})`); gr.addColorStop(1, 'rgba(20,40,30,0)'); g.fillStyle = gr; g.save(); g.translate(cx, cz); g.rotate(Math.atan2(sz, sx)); g.scale(1 + h * 0.12, rz / Math.max(rx, rz)); g.beginPath(); g.arc(0, 0, rad, 0, 6.3); g.fill(); g.restore(); };
  for (const t of L.trees) { const b = lib[t.n]?.box; if (!b) continue; const w = (b.max.x - b.min.x) * 0.5 * t.s; shadow(t.x, t.z, w * 1.15, w * 1.05, b.max.y * t.s * 0.55, (t.n.startsWith('Dead') || t.n === 'RW_Dead') ? 0.16 : 0.36); }
  for (const h of L.houses) shadow(h.x, h.z, h.l * 0.9, h.w * 0.85, 5, 0.42);
  for (const k of L.rocks) shadow(k.x, k.z, 1.8 * k.s, 1.6 * k.s, 1.2 * k.s, 0.3);
  for (const b of L.bushes) shadow(b.x, b.z, 1.3 * b.s, 1.2 * b.s, 0.8, 0.26);
  shadow(L.tower.x, L.tower.z, 5, 4, 9, 0.42); shadow(L.gate.x, L.gate.z, 12, 5, 4, 0.4); for (const T of L.towers) shadow(T.x, T.z, 4.5, 4, 7, 0.42); for (const R of L.ruins) shadow(R.x, R.z, 6, 5, 2.5, 0.3);
  prep.paint?.(g, px, pm);   // Stimmung: Laub, Pfützen …
  const gt = new THREE.CanvasTexture(cv); gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8; source.kartengrund = { tex: gt, size: SIZE };
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, NETZ, NETZ).rotateX(-Math.PI / 2);
  { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i))); geo.computeVertexNormals(); }
  const groundMat = new THREE.MeshLambertMaterial({ map: gt });
  { const det = DETAIL || (DETAIL = detailTexture(makeRng(4711)));   // Feinstruktur aus der Nähe (einmal erzeugt, bleibt über alle Runs erhalten)
    groundMat.onBeforeCompile = (sh) => { if (HD && MH.boden) { wiesenboden(sh); return; } sh.uniforms.uDetail = { value: det }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDetail;').replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= texture2D(uDetail, vMapUv * 85.0).rgb * 1.9 * (0.75 + 0.25 * texture2D(uDetail, vMapUv * 11.0).g * 1.9);'); };
    groundMat.userData.det = det; }
  const ausHaus = draussen(L), verdeckt = ausHaus.zelle; if (L.grotte && hoehleDa()) grottenGelaende(L.grotte, geo, H, L.oberFein, SIZE, NETZ, groundMat, group, kacheln, verdeckt)();   // Loch im Hang über der Moosgrotte
  const ground = kacheln(group, geo, groundMat, 16, verdeckt, { n: NETZ + 1, stufen: MH.leicht ? [26, 60] : [52, 110] });   // im Haus: nur zeichnen, was durch die Tür zu sehen ist
  // Wege: Wagenrillen, Stiefel und Hufe im festgetretenen Boden (eigener Zufall)
  { const S = new Spuren({ hoehe: gridHeights(H, SIZE, NETZ), seed: L.seed ^ 0x6ae5, ton: 0xb09a80, kraft: 0.7, rand: 0.3, weit: 20, frei: (x, z) => Math.hypot(x, z) < L.R + 4 && !L.col.resolve({ x, z }, 0.2) && Math.hypot(x - L.pond.x, z - L.pond.z) > L.pond.r + 2 && !(SE && Math.hypot(x - SE.x, z - SE.z) < SEE.r + 2) && neigung(H, x, z) < 0.6 });
    for (const p of L.paths) { S.wagen(p); S.wanderer(p, 0.45); S.wanderer(p, 0.3, 'hirsch'); }
    for (const o of L.statics) { const B = lib[o.n]?.box; if (!B || !WIRFT.test(o.n) || o.on || o.y != null || Math.abs(o.dy || 0) > 0.3 || imHaus(L, o.x, o.z, 0.1)) continue; const k = o.s || 1, c = Math.cos(o.rot || 0), w = Math.sin(o.rot || 0), mx = (B.min.x + B.max.x) / 2 * k, mz = (B.min.z + B.max.z) / 2 * k, hx = (B.max.x - B.min.x) / 2 * k * 0.86, hz = (B.max.z - B.min.z) / 2 * k * 0.86; if (Math.max(hx, hz) < 3.6) S.schatten(o.x + mx * c + mz * w, o.z - mx * w + mz * c, o.rot || 0, hx, hz, Math.min(1, 0.3 + 0.7 * B.max.y * k), 0.25 + 0.1 * Math.min(3, hx + hz)); }
    for (const l of L.lanterns) S.schatten(l.x, l.z, l.rot, 0.2, 0.2, 0.9, 0.3);
    for (const p of cozyPrep.pumpkins || []) S.schatten(p.x, p.z, p.rot, 0.24 * p.s, 0.24 * p.s, 0.8, 0.22);
    S.build(group); }
  const far = new THREE.Mesh(new THREE.RingGeometry(SIZE / 2 - 10, 520, 48).rotateX(-Math.PI / 2), lam(PAL.far)); far.position.y = 6; group.add(far);
  { const parts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + r() * 0.3, d = SIZE / 2 + 60 + r() * 90; const s = 50 + r() * 50; parts.push(colored(new THREE.SphereGeometry(1, 12, 6).scale(s, s * (0.25 + r() * 0.2), s).translate(Math.cos(a) * d, 2, Math.sin(a) * d), new THREE.Color(PAL.hills).lerp(new THREE.Color(0x7aa6c8), 0.3).getHex(), 0.2)); } group.add(new THREE.Mesh(mergeGeos(parts), new THREE.MeshLambertMaterial({ vertexColors: true }))); }

  // ---- Teich mit leichtem Wellenspiel
  const WC = cozyPrep.C.water;
  const waterMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, cD: { value: new THREE.Vector3(...WC[0]) }, cS: { value: new THREE.Vector3(...WC[1]) }, cG: { value: new THREE.Vector3(...WC[2]) }, rain: { value: cozyPrep.C.rain || 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform vec3 cD; uniform vec3 cS; uniform vec3 cG; uniform float rain; varying vec2 vU; void main(){ float d = length(vU - 0.5) * 2.0;
      float w = sin(vU.x * 46.0 + t * 1.3) * sin(vU.y * 40.0 - t * 1.1) * 0.5 + sin((vU.x + vU.y) * 24.0 + t * 0.8) * 0.5;
      vec3 c = mix(cD, cS, clamp(0.35 + 0.3 * w + 0.35 * d * d, 0.0, 1.0)) + cG * pow(max(w, 0.0), 8.0) * 0.4;
      if (rain > 0.0) { vec2 g = vU * 22.0, id = floor(g), f = fract(g) - 0.5; float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453), ph = fract(t * 0.8 + h);
        c += cG * smoothstep(0.05, 0.0, abs(length(f - (vec2(h, fract(h * 7.3)) - 0.5) * 0.4) - ph * 0.42)) * (1.0 - ph) * 0.3 * rain; }
      gl_FragColor = vec4(c, smoothstep(1.0, 0.9, d) * 0.9); }` });
  const teichY = H(L.pond.x, L.pond.z) + 1.05, gelaendeH = rasterH(H, SIZE, NETZ);
  const see = hatWasser() ? new Wasser(group, { flaechen: [{ ...L.pond, y: teichY }, ...(SE ? [{ x: SE.x, z: SE.z, r: SEE.r + 1, y: SE.wasser }] : [])], H: gelaendeH, farben: WASSERTON[L.variant] || WASSERTON.tag, licht: { hemi, sonne: sun }, regen: cozyPrep.C.rain || 0, sonnenGlanz: L.variant === 'gewitter' ? 0 : L.variant === 'nacht' ? 0.6 : 1, himmel: WASSERHIMMEL[L.variant],
    lichter: prep.src.filter(q => !q.cold).map(q => ({ x: q.x, z: q.z, y: H(q.x, q.z) + (q.y || 0.6), c: q.c, k: q.k, d: Math.hypot(q.x - L.pond.x, q.z - L.pond.z) })).filter(q => q.d < 34).sort((q, w) => q.d - w.d) }) : null;
  let fische = null, enten = null, libellen = null; if (see) {   // Seerosen in Gruppen am Rand, Kois in der Mitte, ein Schwarm Kleinfische
    const rs = makeRng(L.seed ^ 0x3ea5), P = L.pond, rosen = []; for (let k = 0; k < 5; k++) { const a = k * 1.257 + rs() * 0.9, d = P.r * (0.48 + rs() * 0.34), zahl = 2 + Math.floor(rs() * 3); for (let i = 0; i < zahl; i++) { const w = rs() * 6.283, e = i ? 0.9 + rs() * 0.7 : 0, x = P.x + Math.cos(a) * d + Math.cos(w) * e, z = P.z + Math.sin(a) * d + Math.sin(w) * e; if (teichY - gelaendeH(x, z) < 0.22) continue; rosen.push({ n: L.variant === 'nacht' ? (rs() < 0.6 ? 'Seerose_Blau' : 'Seerose_3') : ['Seerose_1', 'Seerose_2', 'Seerose_3', 'Lotus_Rosa'][Math.floor(rs() * 4)], x, z, rot: rs() * 6.283, s: 0.75 + rs() * 0.5 }); } }
    if (hatWA('Boot')) rosen.push({ n: 'Boot', x: L.steg.boot.x, z: L.steg.boot.z, rot: L.steg.boot.rot });
    const fern = rosen.filter(o => o.n === 'Boot' || Math.hypot(o.x - L.steg.x, o.z - L.steg.z) > 2.4 && Math.hypot(o.x - L.steg.boot.x, o.z - L.steg.boot.z) > 2.6); treibend(group, see, fern, teichY);
    if (L.variant !== 'gewitter') { enten = new Enten(group, see, { x: P.x, z: P.z, r: P.r, y: teichY, H: gelaendeH, frei: [{ ...L.steg.boot, r: 1.4 }, { x: L.steg.x, z: L.steg.z, r: 1.3 }] }); if (L.variant !== 'nacht') libellen = new Libellen(group, fern.filter(o => o.n !== 'Boot').map(o => ({ x: o.x, y: teichY + 0.03, z: o.z })), Q > 0.6 ? 5 : 3); }
    fische = new Fische(group, see, [{ n: 'Koi_Rot', zahl: 3, s: 1.25 }, { n: 'Koi_Gold', zahl: 2, s: 1.3 }, { n: 'Koi_Weiss', zahl: 2, s: 1.2 }, { n: 'Fischlein', zahl: Q > 0.6 ? 14 : 8, tempo: 0.7, tiefe: 0.24, schwarm: true }], { x: P.x, z: P.z, r: P.r, y: teichY, H: gelaendeH }); }
  // Spiegelsee: Seerosen in Gruppen, ein vertäutes Boot, Fische hinter der Insel und zwei Entenfamilien in den Buchten links und rechts des Damms
  const belebt = []; if (see && SE) { const rs = makeRng(L.seed ^ 0x51ee), rosen = []; for (let k = 0; k < 11; k++) { const a = rs() * 6.283, d = 9.5 + rs() * 6.5; for (let i = 0, n = 2 + Math.floor(rs() * 3); i < n; i++) { const w = rs() * 6.283, e = i ? 0.9 + rs() * 0.8 : 0, lx = Math.cos(a) * d + Math.cos(w) * e, lz = Math.sin(a) * d + Math.sin(w) * e, [x, z] = SE.toW(lx, lz); if (SE.wasser - gelaendeH(x, z) < 0.24) continue; rosen.push({ n: L.variant === 'nacht' ? (rs() < 0.6 ? 'Seerose_Blau' : 'Seerose_3') : ['Seerose_1', 'Seerose_2', 'Seerose_3', 'Lotus_Rosa'][Math.floor(rs() * 4)], x, z, rot: rs() * 6.283, s: 0.85 + rs() * 0.6 }); } }
    const teppich = new THREE.Group(); group.add(teppich); treibend(teppich, see, rosen, SE.wasser); belebt.push({ update: (dt, t, cam) => { teppich.visible = Math.hypot(cam.x - SE.x, cam.z - SE.z) < 78; } }); const bucht = (lx, lz) => { const [x, z] = SE.toW(lx, lz); return { x, z, r: 5.4, y: SE.wasser, H: gelaendeH }; };
    if (L.variant !== 'gewitter') { belebt.push(new Enten(group, see, bucht(12.4, -1)), new Enten(group, see, { ...bucht(-12.4, -2), kueken: 4 })); if (L.variant !== 'nacht' && rosen.length) belebt.push(new Libellen(group, rosen.map(o => ({ x: o.x, y: SE.wasser + 0.03, z: o.z })), 4)); }
    belebt.push(new Fische(group, see, [{ n: 'Koi_Rot', zahl: 2, s: 1.35 }, { n: 'Koi_Gold', zahl: 3, s: 1.4 }, { n: 'Fischlein', zahl: 8, tempo: 0.7, tiefe: 0.24, schwarm: true }], bucht(0, -12.4))); }
  if (!see) { const water = new THREE.Mesh(new THREE.CircleGeometry(L.pond.r + 1.5, 40).rotateX(-Math.PI / 2), waterMat); water.position.set(L.pond.x, teichY, L.pond.z); group.add(water); }

  // ---- Feste Bausteine (zusammengefasst je Gebiet und Material). Alles außer der Einrichtung ist immer sichtbar.
  const cell = (v, size) => Math.floor(v / size), FZ = HD ? 15 : 22, ck = (x, z) => `s${cell(x, FZ)},${cell(z, FZ)}`;
  const INST = HD ? 60000 : 0, fixed = new StaticBatch({ stufen: HD ? GZ.fest : undefined, verdeckt, inst: INST, grob: MH.leicht }), houses = fixed, marks = fixed, inside = new StaticBatch({ range: MH.leicht ? 25 : 40, stufen: HD ? GZ.fest : undefined, verdeckt }), stuben = baueStuben(L, group, HD ? GZ.fest : undefined, L.variant === 'gewitter' ? null : new THREE.Vector3(...(MD.dir || [L.sun.x, L.sun.y, L.sun.z])).normalize());   // Häuser, Türme, Findlinge: alles in denselben Netzen
  // Kleines Gerät (Krüge, Bücher, Ware, Kisten, Kerzen, Riesenpilze) und Wegsteine reichen nicht bis zum Horizont: von dort sieht man sie nicht, bezahlt sie aber
  const kram = new StaticBatch({ range: MH.leicht ? 70 : 115, stufen: HD ? GZ.fest : undefined, verdeckt, inst: INST, grob: MH.leicht }), mass = (n, k = 1) => { const B = (lib['MH_' + n] || lib[n])?.box; return B && !B.isEmpty() ? Math.max(B.max.x - B.min.x, B.max.y - B.min.y, B.max.z - B.min.z) * k : 99; };
  // Mittelgroßes (Bänke, Karren, Laternen, Säulen, Zäune, Felsen) endet erst hinter gut 120 m: Auf der großen Karte reicht der Blick sonst 300 m weit über alles auf einmal
  const mittel = new StaticBatch({ range: MH.leicht ? 122 : 190, stufen: HD ? GZ.fest : undefined, verdeckt, inst: INST, grob: MH.leicht }), wohin = (n, k = 1) => { if (/^RockPath/.test(n)) return kram; const m = mass(n, k); return m < 2 || (m < 5.2 && ansicht(lib['MH_' + n] ? 'MH_' + n : n, k) < 1.8) ? kram : m < 5.2 ? mittel : fixed; };
  const foundMat = lam(0x8a8378), wood = libMat('MI_WoodTrim') || lam(0x6a4a2a), stone = libMat('MI_UnevenBrick') || lam(0x7a766c);
  for (const h of L.houses) {
    const base = mtx(h.x, h.y, h.z, h.rot);
    const grp = !HD && Math.hypot(h.x - L.hamlet.x, h.z - L.hamlet.z) < 30 ? 'weiler' : h.id; // die drei Häuser des Weilers als ein Gebiet
    for (const p of h.pieces) { const m = new THREE.Matrix4().multiplyMatrices(base, mtx(p.x, p.y, p.z, p.r, p.s || 1)); if (/^RW_House/.test(p.n)) { merke(p.n, m, houseParts(p.n)); for (const q of houseParts(p.n)) houses.addGeo(q.geo, q.mat, m, grp, q.stufen); } else houses.add(p.n, m, grp); }
    if (hatMH('Sockel_' + h.type)) houses.add('MH_Sockel_' + h.type, base, grp); else houses.addGeo(new THREE.BoxGeometry(h.w + 0.5, 1.6, h.l + 0.5), foundMat, new THREE.Matrix4().multiplyMatrices(base, mtx(0, -0.82, 0)), grp);
  }
  const poleGeo = new THREE.CylinderGeometry(0.07, 0.09, 5.2, 6).translate(0, 2.6, 0), poleMat = lam(0x4a3524);
  const baseY = new Map(), low = (x, z, e) => Math.min(H(x, z), H(x + e, z), H(x - e, z), H(x, z + e), H(x, z - e));   // tiefster Punkt der Grundfläche
  const fest = festAuf(H);   // Felsen
  const windBushes = new StaticBatch({ lod: ['near', 512], stufen: HD ? [GZ.klein[0], GZ.fest[1], GZ.fest[2], GZ.fest[3]] : undefined, verdeckt }), c12 = (o) => HD ? `${cell(o.x, 12)},${cell(o.z, 12)}` : big(o);
  // Türme und Kapelle der großen Orte: Baupläne aus dem Dorfkit in anderer Größe
  for (const b of L.grossbau || []) for (const p of planteile(b.plan) || []) { const m = mtx(b.x, b.y, b.z, b.rot, b.s).multiply(mtx(p.x, p.y, p.z, p.r, p.s || 1)); fixed.add(p.n, m, `g${cell(b.x + p.y, 22)},${cell(b.z, 22)}`); }
  for (const s of L.statics) {
    if (s.y != null) { if (lib[s.n]) (s.nah ? kram : wohin(s.n, s.s)).add(s.n, mtx(s.x, s.y + (s.dy || 0), s.z, s.rot, s.s), ck(s.x, s.z)); continue; }   // feste Höhe (weite1.js)
    if (s.on) { wohin(s.n, s.s).add(s.n, mtx(s.x, (baseY.get(s.on) ?? H(s.x, s.z)) + s.dy, s.z, s.rot, s.s), ck(s.x, s.z)); continue; }   // steht auf einem anderen Baustein
    if (s.n === '_pole' && hatMH('Stange')) { fixed.add('MH_Stange', mtx(s.x, H(s.x, s.z) + s.dy, s.z, s.x * 3), ck(s.x, s.z)); continue; }
    if (s.n === '_pole') { fixed.addGeo(poleGeo, poleMat, mtx(s.x, H(s.x, s.z) + s.dy, s.z), ck(s.x, s.z)); continue; }
    // Größe der Grundfläche: flache Dinge folgen dem Hang, stehende Dinge sitzen auf dem tiefsten Punkt ihrer Grundfläche (schweben nie)
    const bx = (lib['RW_' + s.n] || lib[s.n])?.box, rad = bx && !bx.isEmpty() ? Math.max(bx.max.x - bx.min.x, bx.max.z - bx.min.z) / 2 * s.s : 0.5;
    if (s.n === 'AxeBronze') { fixed.add(s.n, onSlope(H, s.x, s.z, s.rot, s.s, 0.4, -0.015).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)), ck(s.x, s.z)); continue; }   // liegt auf der Seite
    if (s.n === 'PropWagon') { const M = onSlope(H, s.x, s.z, s.rot, s.s, 1.2, 0.02); mittel.add(s.n, M, ck(s.x, s.z)); continue; }   // Wagen folgen dem Hang
    if (FLAT.test(s.n)) { wohin(s.n, s.s).add(s.n, onSlope(H, s.x, s.z, s.rot, s.s, rad, 0.03 - s.dy), ck(s.x, s.z)); continue; }
    const y = low(s.x, s.z, Math.min(rad * 0.7, 2)) + s.dy; baseY.set(s, y);
    if (HD && lib[s.n]?.laubneu) { windBushes.add(s.n, mtx(s.x, y, s.z, s.rot, s.s), c12(s)); continue; }   // Obstbäume und Hecken wiegen sich und färben sich im Herbst wie die übrigen Kronen
    wohin(s.n, s.s).add(s.n, mtx(s.x, y, s.z, s.rot, s.s), ck(s.x, s.z));
  }
  { const base = mtx(L.tower.x, H(L.tower.x, L.tower.z) - 0.1, L.tower.z, L.tower.rot); for (const p of L.towerPieces) marks.add(p.n, new THREE.Matrix4().multiplyMatrices(base, mtx(p.x, p.y, p.z, p.r, p.s || 1)), 'ruine'); }
  // Wachtürme: Mauern, Boden, Zwischendecke aus Dielen mit Luke, Leiter, Einrichtung
  const glowPts = [];
  for (const T of L.towers) {
    const base = mtx(T.x, T.y, T.z, T.rot), at = (m) => new THREE.Matrix4().multiplyMatrices(base, m);
    for (const p of T.pieces) marks.add(p.n, at(mtx(p.x, p.y, p.z, p.r, p.s || 1)), T.id);
    if (hatMH('Turmausbau')) { marks.add('MH_Sockel_Turm', at(I), T.id); marks.add('MH_Turmausbau', at(I), T.id); } else {
    marks.addGeo(new THREE.BoxGeometry(4.5, 1.6, 4.5), foundMat, at(mtx(0, -0.82, 0)), T.id);
    { const fl = new THREE.BoxGeometry(3.9, 0.06, 3.9).translate(0, 0.0, 0), uv = fl.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.6, uv.getY(i) * 1.6); marks.addGeo(fl, stone, at(I), T.id); }
    // Dielen des Obergeschosses, die Luke (hinten links) bleibt offen
    for (let z = -1.92; z < 1.9; z += 0.32) { const hatch = z < -0.72; marks.addGeo(plankBox(hatch ? -0.72 : -1.92, 1.92, FLOOR2 - 0.07, FLOOR2, z + 0.01, Math.min(1.92, z + 0.31)), wood, at(I), T.id); }
    for (const z of [-0.6, 0.9]) marks.addGeo(plankBox(-1.92, 1.92, FLOOR2 - 0.24, FLOOR2 - 0.07, z - 0.09, z + 0.09, 0.36, 0.56), wood, at(I), T.id);
    // Leiter durch die Luke
    for (const lx of [-1.56, -1.0]) marks.addGeo(beam(new THREE.Vector3(lx, 0, -0.95), new THREE.Vector3(lx, FLOOR2 + 0.75, -1.72), 0.07), wood, at(I), T.id);
    for (let k = 1; k <= 11; k++) { const t = k / 12.2; marks.addGeo(beam(new THREE.Vector3(-1.56, (FLOOR2 + 0.75) * t, -0.95 - 0.77 * t), new THREE.Vector3(-1.0, (FLOOR2 + 0.75) * t, -0.95 - 0.77 * t), 0.05), wood, at(I), T.id); }
    }
    for (const [n, lx, y, lz, rot, sc] of T.furniture) if (lib[n]) inside.add(n, at(mtx(lx, y, lz, rot, sc)), T.id);
    { const [gx, gz] = T.toW(1.52, -0.2); glowPts.push(gx, T.y + 2.24, gz); }
  }
  for (const l of L.lanterns) merke('RW_Lantern', mtx(l.x, H(l.x, l.z) - 0.05, l.z, l.rot), houseParts('RW_Lantern'));
  for (const l of L.lanterns) for (const q of houseParts('RW_Lantern')) mittel.addGeo(q.geo, q.mat, mtx(l.x, H(l.x, l.z) - 0.05, l.z, l.rot), ck(l.x, l.z), q.stufen);
  for (const s of L.stones) if (!(L.arrows || []).some(a => Math.hypot(a.x - s.x, a.z - s.z) < 1.4)) kram.add(s.n, onSlope(H, s.x, s.z, s.rot, s.s, (lib[s.n]?.box ? Math.max(lib[s.n].box.max.x - lib[s.n].box.min.x, lib[s.n].box.max.z - lib[s.n].box.min.z) / 2 : 0.6) * s.s, 0.035), ck(s.x, s.z));

  // ---- Laternenlicht, Fackeln und Schreinfeuer als Leuchtpunkte
  for (const l of L.lanterns) glowPts.push(l.x + Math.cos(-l.rot) * 0.82, H(l.x, l.z) + 2.5, l.z + Math.sin(-l.rot) * 0.82);
  for (const t of [...L.torches, ...(L.fackeln || [])]) glowPts.push(t.x, H(t.x, t.z) + t.y, t.z);
  if (stegL) glowPts.push(stegL.x, stegL.y, stegL.z);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glowPts, 3));
  const lanternGlow = new THREE.Points(gg, new THREE.PointsMaterial({ color: 0xffc070, size: 1.5, map: GLOW, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); group.add(lanternGlow);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(L.shrineLights.flatMap(p => [p.x, H(p.x, p.z) + p.y, p.z]), 3));
  const shrineGlow = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0x7affc8, size: 1.3, map: GLOW, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); group.add(shrineGlow);
  const geister = waldschrein(group, { mitte: { x: L.shrine.x, y: H(L.shrine.x, L.shrine.z), z: L.shrine.z }, truhe: L.shrineChest, laternen: L.shrineLights.map(p => ({ x: p.x, y: H(p.x, p.z) + p.y, z: p.z })), leicht: Q < 1 });   // Waldgeister und Bannkreis (ziele.js)

  // ---- Bewuchs: Bäume, Büsche und Felsen sind immer zu sehen (keine Sichtgrenze); nur Gras und Kleinpflanzen laufen in der Ferne weich aus
  // Bäume in zwei Detailstufen, je Baum umgeschaltet: bis TREE Meter das volle Modell (als Instanz, Laub wiegt sich im Wind),
  // dahinter derselbe Baum als Fern-Variante ('<Name>_fern', zu wenigen großen Netzen zusammengefasst). Nichts blendet aus.
  const TREE = Math.round(38 + 20 * Q);
  const TN = HD ? GZ.baum : TREE, trees = new Scatter(TN), treesMid = HD ? new Scatter(TREE, TN) : null, treesFar = new StaticBatch({ lod: ['far', TREE], stufen: HD ? GZ.weit : undefined, verdeckt }), rim = fixed;
  const riesen = HD && MH.leicht ? new StaticBatch({ lod: ['far', TREE], verdeckt }) : null;   // Riesenbäume (Weltenbaum, 2,5-fach) auf der Brille: auch fern das mittlere Modell, die Fernform zerfällt bei dieser Größe in Platten
  const big = (o) => `${cell(o.x, 24)},${cell(o.z, 24)}`;
  for (const t of L.trees) {
    const y = H(t.x, t.z) - 0.32;
    if (!lib[t.n + '_fern']) { rim.add(t.n, mtx(t.x, y, t.z, t.rot, t.s), big(t)); continue; }   // Waldrand: schon stark vereinfacht
    trees.add(t.n, t.x, y, t.z, t.rot, t.s); treesMid?.add(lib[t.n + '_mittel'] ? t.n + '_mittel' : t.n, t.x, y, t.z, t.rot, t.s); if (riesen && t.s > 1.8 && lib[t.n + '_mittel']) riesen.add(t.n + '_mittel', mtx(t.x, y, t.z, t.rot, t.s), big(t)); else treesFar.add(t.n + '_fern', mtx(t.x, y, t.z, t.rot, t.s), big(t));
  }
  // Gras ebenso: nah jeder Halm, bis GRASS Meter eine leichtere, ausgedünnte Fernstufe; Blumen und Getreide bis GRASS, Kleinpflanzen bis 44 m
  const GRASS = Math.round(40 + 50 * Q), GN = GZ.gras, halme = HD;   // halme: nahes Gras als Instanzen (als ein Netz wären es 60 MB)
  const GM = halme && !MH.leicht ? [9, 19] : null, gMitte = GM ? [new Scatter(GM[1], GM[0]), new Scatter(GN, GM[1], 'auslauf')] : [];   // PC: Halme ab 9 m und ab 19 m aus den bildgeprüften Fernstufen (halb und ein Viertel so viele Dreiecke)
  const gNear = halme ? (GM ? new Scatter(GM[0]) : new Scatter(GN, 0, 'near')) : new StaticBatch({ lod: ['near', GN], range: GN, verdeckt }), gFar = new StaticBatch({ lod: ['band', [GN, GRASS]], range: GRASS, verdeckt });
  const KS = HD ? GZ.klein : undefined, deko = new StaticBatch({ lod: ['near', GRASS - 15], range: GRASS - 15, stufen: KS, verdeckt }), KW = HD && MH.leicht ? 36 : 44, klein = new StaticBatch({ lod: ['near', KW], range: KW, stufen: KS, verdeckt }), mid = fixed;
  // Blumen und Kleinpflanzen als Instanzen (als ein Netz lägen sie auf der großen Karte mit 400 MB im Speicher der Brille)
  const BST = kleinstufen(MH.leicht), dekoI = HD ? new Scatter(MH.leicht ? 58 : GRASS - 15, 0, 'near', BST) : null, kleinI = HD ? new Scatter(KW, 0, 'near', BST) : null; const c24 = o => `${cell(o.x, 9)},${cell(o.z, 9)}`, c36 = o => `${cell(o.x, 14)},${cell(o.z, 14)}`, c64 = o => `${cell(o.x, 18)},${cell(o.z, 18)}`;
  for (const b of [trees, treesMid, gNear, dekoI, kleinI, ...gMitte]) if (b instanceof Scatter) b.verdeckt = ausHaus.kugel;
  const JUNG = MH.leicht ? 4 : 5, HALME = [...new Set(L.grass.map(o => o.n))].filter(n => lib[n] && !/Reed|Wheat/.test(n));
  let gi = 0, gFarN = 0; const keep = () => Q >= 1 || (gi++ * 0.618) % 1 < 0.45 + 0.55 * Q;
  const wasserY = L.pond ? H(L.pond.x, L.pond.z) + 1.05 : -1e9, nass = (o) => Math.hypot(o.x - L.pond.x, o.z - L.pond.z) < L.pond.r + 3.5 && H(o.x, o.z) < wasserY - 0.04 || !!SE && Math.hypot(o.x - SE.x, o.z - SE.z) < SEE.r + 4 && H(o.x, o.z) < SE.wasser - 0.04;   // im Teich wächst nur Schilf
  const halm = (n, ...lage) => { gNear.add(n, ...lage); gMitte.forEach((b, k) => b.add(grobHalm(n, k), ...lage)); };
  const mitschrift = GESETZT.an; GESETZT.an = false;   // Halme kommen nicht auf die Weltenkarte
  for (const o of L.grass) { if (!keep() || (nass(o) && !/Reed/.test(o.n))) continue; const y = H(o.x, o.z) - 0.03; if (halme) halm(o.n, o.x, y, o.z, o.rot, o.s); else gNear.add(o.n, mtx(o.x, y, o.z, o.rot, o.s), c24(o));
    if (HD) for (let k = 0; k < JUNG; k++) {   // junge Büschel dicht um jeden Halm, außen kleiner: nur nah, damit aus Einzelhalmen Grasinseln werden
      const w = o.rot * 7.3 + k * 2.4 + o.x, h = Math.abs(Math.sin(o.z * 3.1 + k * 1.7)), d = 0.2 + 0.95 * h * Math.sqrt(h), x = o.x + Math.cos(w) * d, z = o.z + Math.sin(w) * d, yy = H(x, z) - 0.03, sk = o.s * (0.86 - 0.4 * h) * (0.85 + 0.3 * Math.abs(Math.sin(w * 5)));
      if (L.pathDist(x, z) < 1.6 || imHaus(L, x, z, 0.15) || (L.pond && Math.hypot(x - L.pond.x, z - L.pond.z) < L.pond.r + 1.2)) continue; const n = k % 3 === 1 && !/Reed/.test(o.n) ? HALME[Math.floor(Math.abs(w * 97)) % HALME.length] : o.n;
      if (halme) halm(n, x, yy, z, w, sk); else gNear.add(n, mtx(x, yy, z, w, sk), c24(o));
    }
    if ((gFarN++ * 0.618) % 1 < 0.62) gFar.add(lib[o.n + '_fern'] ? o.n + '_fern' : o.n, mtx(o.x, y, o.z, o.rot, o.s * 1.25), c64(o)); }
  GESETZT.an = mitschrift;
  const blume = (o) => { const y = (/Group/.test(o.n) ? low(o.x, o.z, 0.5 * o.s) : H(o.x, o.z)) - 0.03; if (dekoI) dekoI.add(o.n, o.x, y, o.z, o.rot, o.s); else deko.add(o.n, mtx(o.x, y, o.z, o.rot, o.s), c64(o)); };
  for (const list of [L.flowers, L.wheat]) for (const o of list) if (keep() && !nass(o)) { blume(o);
    if (HD && /Single/.test(o.n)) for (let k = 0; k < (MH.leicht ? 1 : 2); k++) {   // Geschwister dicht daneben, kleiner: Blumen stehen in Tuffs statt einzeln
      const w = o.rot * 5.1 + k * 2.6, d = 0.22 + 0.4 * Math.abs(Math.sin(o.x * 5.3 + k)), q = { n: o.n, x: o.x + Math.cos(w) * d, z: o.z + Math.sin(w) * d, rot: w * 3.7, s: o.s * (0.62 + 0.24 * Math.abs(Math.sin(o.z * 7.1 + k))) };
      if (L.pathDist(q.x, q.z) > 1.45 && !imHaus(L, q.x, q.z, 0.2) && !nass(q)) blume(q); } }
  // Ufer des Teichs: Steg mit Laterne, Steinbänder, Rohrkolben und ein Stück Treibholz (Kit wasser.glb), in den Lücken bleibt freies Ufer
  if (see && hatWA('Steg')) { const S = L.steg, rs = makeRng(L.seed ^ 0x5e1f), P = L.pond, am = (n, a, off, y, dreh, sc = 1) => { const d = S.ufer(a) + off, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d; fixed.add(n, mtx(x, y, z, Math.atan2(-Math.cos(a), -Math.sin(a)) + dreh, sc), ck(x, z)); };
    fixed.add('WA_Steg', mtx(S.x, teichY, S.z, S.rot), ck(S.x, S.z)); let holz = 0;
    for (let k = 0; k < 13; k++) { const a = S.a + 0.42 + k * 0.42 + rs() * 0.16; if (a > S.a + 5.85) break; const w = rs(); if (w < 0.34) am('WA_Ufersteine_2', a, 0.05, teichY - 0.02, (rs() - 0.5) * 0.3, 0.9 + rs() * 0.4); else if (w < 0.55) am('WA_Ufersteine_1', a, 0.1, teichY - 0.02, rs() * 6.283, 0.9 + rs() * 0.5); else if (w < 0.86) am('WA_Rohrkolben_Gruppe', a, -0.45, teichY - 0.12, rs() * 6.283, 0.75 + rs() * 0.3); else if (!holz) { holz = 1; am('WA_Treibholz', a, -0.1, teichY, 1.2 + rs() * 0.6); } } }
  for (const o of L.small) if (keep() && !(nass(o) && !/Pebble|Rock/.test(o.n))) { const y = H(o.x, o.z) - (/^Plant_7/.test(o.n) ? 0.09 : 0.03); if (kleinI) kleinI.add(o.n, o.x, y, o.z, o.rot, o.s); else klein.add(o.n, mtx(o.x, y, o.z, o.rot, o.s), c36(o)); }
  for (const o of amStamm) klein.add(o.n, o.m, (HD ? c24 : c36)(o));
  // Supply centers to the existing wind shader without fading bushes inside the map.
  for (const o of L.bushes) (o.n.startsWith('RW_') || lib[o.n]?.hd ? windBushes : mid).add(o.n, mtx(o.x, H(o.x, o.z) - 0.1, o.z, o.rot, o.s), c12(o));
  for (const o of L.rocks) (mass(o.n, o.s) < 9 ? mittel : mid).add(o.n, mtx(o.x, fest(o.n, o.x, o.z, o.rot, o.s, low(o.x, o.z, (/Big|Crag|Flint/.test(o.n) ? 2 : 1) * o.s) - 0.15 * o.s), o.z, o.rot, o.s), HD ? ck(o.x, o.z) : big(o));
  for (const b of [fixed, mittel, kram, inside, trees, ...(treesMid ? [treesMid] : []), treesFar, ...(riesen ? [riesen] : []), gNear, ...gMitte, gFar, deko, klein, windBushes, ...(HD ? [dekoI, kleinI] : [])]) b.build(group);

  // ---- Bewegliche Teile: Tor, Lagerfeuer mit Rauchsäule, Vögel
  const G = L.gate, gp = (lx, lz) => { const [x, z] = G.toW(lx, lz); return [x, H(G.x, G.z), z]; };
  const gate = instantiate('DoorsGothicArchCovered'); gate.scale.setScalar(1.55); { const [x, y, z] = gp(0, -0.25); gate.position.set(x, y, z); gate.rotation.y = G.rot; } group.add(gate);
  const lock = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffc040, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); lock.scale.setScalar(1.1); { const [x, y, z] = gp(0, 0.15); lock.position.set(x, y + 1.9, z); } group.add(lock);
  // Hinter dem Tor: das Portal zum Frostschloss (wirbelndes Eis, Raureif an den Rändern)
  const portalU = { t: { value: 0 }, open: { value: 0 } };
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.4), new THREE.ShaderMaterial({ uniforms: portalU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t; uniform float open; varying vec2 vU;
      void main(){ vec2 p = (vU - vec2(0.5, 0.42)) * vec2(1.0, 1.35); float d = length(p), a = atan(p.y, p.x);
        float arch = smoothstep(0.02, 0.0, vU.y < 0.62 ? max(abs(vU.x - 0.5) - 0.46, 0.0) : length((vU - vec2(0.5, 0.62)) * vec2(1.0, 1.55)) - 0.46);
        float sw = sin(a * 3.0 + d * 14.0 - t * 2.6) * 0.5 + 0.5, fl = fract(sin(dot(floor(vU * vec2(36.0, 48.0) + vec2(0.0, -t * 2.0)), vec2(12.9898, 78.233))) * 43758.5453);
        vec3 c = mix(vec3(0.12, 0.42, 0.85), vec3(0.78, 0.96, 1.0), sw * (1.0 - d)) + step(0.985, fl) * 0.8;
        float rim = smoothstep(0.32, 0.46, max(abs(vU.x - 0.5), 0.0)); c += vec3(0.85, 0.95, 1.0) * rim * 0.5;
        gl_FragColor = vec4(c * open, arch * open * 0.92); }` }));
  { const [x, y, z] = gp(0, -0.6); portal.position.set(x, y + 2.3, z); portal.rotation.y = G.rot; } group.add(portal);
  // Kleine Einzelteile (jedes ein eigener Zeichenaufruf) nur in der Nähe zeigen
  const nah = [], nurNah = (o, weit) => { nah.push([o, weit * weit]); return o; };
  const arena = baueArena(L, group, { hoehe: H, grenzen: MH.leicht ? [9, 19, 34, 65] : [32, 75], verdeckt, hof: L.variant === 'nacht' ? 0.5 : 0.22 });
  const fireLight = new THREE.PointLight(0xff8a3a, 0, 22, 1.4); fireLight.position.set(L.fire.x, H(L.fire.x, L.fire.z) + 1.6 + (L.fire.hoch || 0), L.fire.z); group.add(fireLight);
  if (arena); else if (hatMH('Lagerfeuer')) { const feuer = instantiate('MH_Lagerfeuer'); feuer.position.set(L.fire.x, H(L.fire.x, L.fire.z), L.fire.z); group.add(feuer); feuer.traverse(o => { if (o.isMesh && o.userData.mov) nurNah(o, 60); }); }
  else { const logs = new THREE.Group(); const lg0 = new THREE.CylinderGeometry(0.1, 0.12, 1.5, 6), lm = lam(0x2a1c12); for (let i = 0; i < 5; i++) { const lg = new THREE.Mesh(lg0, lm); lg.rotation.set(1.1, i * 1.26, 0, 'YXZ'); lg.position.y = 0.45; logs.add(lg); } logs.position.set(L.fire.x, H(L.fire.x, L.fire.z), L.fire.z); group.add(logs); }
  // Flammen über der Glut: die Kerzenflammen des Kits in groß (sie flackern im Vertex-Shader), außen orange, innen gelb
  if (arena && feuerDa()); else if (feuerDa()) { const m = feuerMesh(feuer({ x: 0, y: 0.10, z: 0, bx: 1.25, h: 2.05, funken: 14 })); m.position.set(L.fire.x, H(L.fire.x, L.fire.z), L.fire.z); group.add(m); nurNah(m, 90); }
  else if (hatMH('Lagerfeuer')) { const F = (lib.MH_Candles_1?.parts || []).filter(p => p.mov && /Flamme/.test(p.mat.name)), [aussen, innen] = FEUER ||= [['Feuer_aussen', 0xff5a10], ['Feuer_innen', 0xffa030]].map(([name, color]) => moveMaterial(new THREE.MeshBasicMaterial({ name, color, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false }))), y0 = H(L.fire.x, L.fire.z) + 0.1;
    [[0, 0, 6.6, 8.6, aussen], [0.2, 0.1, 4.6, 6.0, aussen], [-0.2, 0.12, 5.0, 6.8, aussen], [0.02, -0.2, 4.6, 5.6, aussen], [0, 0.02, 3.8, 5.4, innen], [0.12, 0.1, 2.6, 3.4, innen], [-0.12, 0.08, 2.8, 3.8, innen]].forEach(([x, z, k, h, mat], i) => { const p = F[i % F.length]; if (!p) return; const v = p.mov.piv, m = new THREE.Mesh(p.geo, mat);
      m.scale.set(k, h, k); m.position.set(L.fire.x + x - v.x * k, y0 - (v.y - 0.03) * h, L.fire.z + z - v.z * k); group.add(m); }); }
  // Rauchsäule über dem Lager: weithin sichtbarer Wegweiser zum Waldriesen
  const SMOKE = MH.leicht ? 26 : 38, smoke = softPoints(SMOKE, 0x5a5a64, 7), sP = smoke.geometry.attributes.position, sA = smoke.geometry.attributes.al, sS = smoke.geometry.attributes.ps; smoke.renderOrder = 1; group.add(smoke);
  const fireY = H(L.fire.x, L.fire.z) + (L.fire.hoch || 0);
  // Vögel: kleine Schwärme kreisen am Himmel
  const birds = [];
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, 0, 0, -0.25, 1.1, 0.0, -0.05], 3)); wing.computeVertexNormals();
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x24242c, side: THREE.DoubleSide });
  for (let f = 0; f < 3; f++) { const cx = (r() - 0.5) * 120, cz = (r() - 0.5) * 120, rad = 30 + r() * 30, hgt = 26 + r() * 14, n = 4 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) birds.push({ cx, cz, rad: rad + i * 1.8, hgt: hgt + (i % 3) * 1.2, ph: i * 0.22 + f * 2, sp: 0.16 + f * 0.03 }); }
  // alle Flügel in einem Zeichenaufruf (zwei Instanzen je Vogel)
  const vogel = hatMH('Vogel') ? schwarm('MH_Vogel', birds.length, { beidseitig: true, grob: MH.leicht ? 3 : 2 }) : null; if (vogel) group.add(vogel.gruppe);
  const birdMesh = vogel ? null : new THREE.InstancedMesh(wing, birdMat, birds.length * 2); if (birdMesh) { birdMesh.frustumCulled = false; birdMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(birdMesh); }
  const bB = new THREE.Matrix4(), bR = new THREE.Matrix4(), bW = new THREE.Matrix4(), bS = new THREE.Matrix4().makeScale(0.7, 0.7, 0.7), bFlip = new THREE.Matrix4().makeScale(-1, 1, 1);

  // ---- Fallen: Fangeisen (offen, schnappen zu), Trittplatten der Pfeilfallen, Wespennester, Sumpflöcher
  const trapM = (L.traps || []).map(t => onSlope(H, t.x, t.z, t.rot || 0, 1.35, 0.6, -0.01)), trapAuf = instanzen(group, 'BearTrapOpen', trapM), trapZu = instanzen(group, 'BearTrapClosed', trapM, false), trapSt = trapM.map(() => ({ zu: 0, da: true })), schnapp = (i, zu, da = trapSt[i].da) => { trapSt[i].zu = zu; trapSt[i].da = da; trapAuf.zeige(i, da && zu === 0); trapZu.zeige(i, da && zu === 1); };   // zu: 0 offen, 1 zu, 2 schnappt gerade (fallen.js)
  const eisen = fangeisen(group, trapM, (i, zu) => zu === undefined ? trapSt[i].zu : schnapp(i, zu), { leicht: Q < 1 });
  const slabMat = lam(0x7a7468), runeMat = new THREE.MeshBasicMaterial({ color: 0xff7040, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const plates = (L.arrows || []).map((a) => { const g = new THREE.Group(), y = H(a.x, a.z); g.position.set(a.x, y, a.z); g.rotation.y = a.rot;
    const slab = hatMH('Trittplatte') ? instantiate('MH_Trittplatte') : new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 1.3), slabMat); slab.position.y = 0.04; g.add(slab); if (hatMH('Trittplatte')) g.add(instantiate('MH_Trittplatte_Rahmen'));
    const rm = runeMat.clone(), rune = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 4).rotateX(-Math.PI / 2), rm); if (HD) { rune.position.y = 0.108; slab.add(rune); } else { rune.position.y = 0.105; g.add(rune); } group.add(nurNah(g, 60));
    const slit = hatMH('Pfeilschlitz') ? instantiate('MH_Pfeilschlitz') : new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.06), new THREE.MeshBasicMaterial({ color: 0x0a0806 })); const sy = H(a.sx, a.sz) + 1.15, dx = a.x - a.sx, dz = a.z - a.sz, l = Math.hypot(dx, dz) || 1; slit.position.set(a.sx + dx / l * 0.17, sy, a.sz + dz / l * 0.17); slit.rotation.y = Math.atan2(dx, dz); group.add(nurNah(slit, 40));
    return { g, slab, slit, rm, a }; }), pfalle = pfeilfallen(group, plates.map(p => ({ x: p.a.x, z: p.a.z, sx: p.a.sx, sz: p.a.sz, platte: p.slab, rune: p.rm, schlitz: p.slit })), { hoehe: H, leicht: Q < 1, pfeil: hatMH('Fallenpfeil') ? () => { const q = instantiate('MH_Fallenpfeil'); q.scale.set(1.4, 1.4, 0.55); return q; } : null });   // Runenspur, Rückstoß, Nachladen (fallen.js)
  // Aufhängung eines Wespennests: ein Ast seines Baums seitlich vom Stamm, unter dem das Nest frei hängt (das Seil endet 1 m über der Mitte)
  const ast = (n) => {
    const q = n.tree, teile = (lib[q.n]?.parts || []).filter(p => !/leaf|leaves|crown|laub/i.test(p.mat.name)), c = Math.cos(q.rot) * q.s, s = Math.sin(q.rot) * q.s, y0 = H(q.x, q.z) - 0.32, holz = [];
    for (const p of teile) { const P = werte(p.geo.attributes.position); for (let i = 0; i < P.length; i += 3) holz.push([q.x + P[i] * c + P[i + 2] * s, y0 + P[i + 1] * q.s, q.z - P[i] * s + P[i + 2] * c]); }
    for (const [ab, von, bis, frei] of [[0.7, 3.2, 6, 0.45], [0.5, 2.7, 8, 0.36]]) {   // zweiter Anlauf mit mehr Spielraum
      const wahl = []; for (const h of holz) { const rr = Math.hypot(h[0] - q.x, h[2] - q.z), hoch = h[1] - H(h[0], h[2]); if (rr > ab && rr < 3.2 && hoch > von && hoch < bis) wahl.push([Math.abs(hoch - n.y - 1) + 0.5 * Math.hypot(h[0] - n.x, h[2] - n.z), h]); }
      wahl.sort((a, b) => a[0] - b[0]); const w = wahl.find(([, h]) => !holz.some(v => Math.hypot(v[0] - h[0], v[2] - h[2]) < frei && v[1] > h[1] - 1.55 && v[1] < h[1] - 0.45)); if (w) return w[1];
    }
    return null;
  };
  const nestMat = new THREE.MeshLambertMaterial({ vertexColors: true }), nests = (L.nests || []).map((n) => { const geo = new THREE.SphereGeometry(0.34, 10, 10).scale(1, 1.45, 1), P = geo.attributes.position, col = [];
      for (let i = 0; i < P.count; i++) { const k = 0.5 + 0.5 * Math.sin(P.getY(i) * 26); col.push(0.42 + 0.28 * k, 0.3 + 0.2 * k, 0.12 + 0.06 * k); } geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const g = new THREE.Group(), a = ast(n), hd = hatMH('Wespennest'), y0 = a ? a[1] - 1 : H(n.x, n.z) + n.y; g.position.set(a ? a[0] : n.x, y0, a ? a[2] : n.z); nurNah(g, 70); if (hd) { g.add(instantiate('MH_Wespennest')); group.add(g); return { g, y0, n, st: 0, v: 0, hd }; } const body = new THREE.Mesh(geo, nestMat); g.add(body); const hole = new THREE.Mesh(new THREE.CircleGeometry(0.07, 8), new THREE.MeshBasicMaterial({ color: 0x120c06 })); hole.position.set(0, -0.15, 0.33); g.add(hole);
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 4), lam(0x3a2a18)); rope.position.y = 0.75; g.add(rope); group.add(g); return { g, y0, n, st: 0, v: 0 }; });
  const nester = wespennester(group, nests, { hoehe: H, leicht: Q < 1 });   // reißen ab, platzen, der Schwarm steigt auf
  const bogMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } }, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; varying vec2 vU; void main(){ float d = length(vU) * 2.0; float w = sin(vU.x * 31.0 + t * 0.7) * sin(vU.y * 27.0 - t * 0.5);
      vec3 c = mix(vec3(0.16, 0.12, 0.07), vec3(0.26, 0.22, 0.12), 0.5 + 0.5 * w); float bub = 0.0; for (int i = 0; i < 4; i++) { float fi = float(i); vec2 b = vec2(sin(fi * 2.3 + floor(t * 0.5 + fi * 0.37) * 1.7), cos(fi * 1.7 + floor(t * 0.5 + fi * 0.37) * 2.1)) * 0.3; float ph = fract(t * 0.5 + fi * 0.37); bub += smoothstep(0.05, 0.0, abs(length(vU - b) - ph * 0.08)) * (1.0 - ph); }
      c += vec3(0.4, 0.35, 0.2) * bub; gl_FragColor = vec4(c, smoothstep(1.0, 0.8, d) * 0.92); }` });
  const sumpf = hatWasser() && L.bogs?.length ? moor(group, L.bogs, gelaendeH, { hemi, sonne: sun }) : null;
  if (!sumpf) for (const b of L.bogs || []) { const m = new THREE.Mesh(new THREE.CircleGeometry(b.r, 24).rotateX(-Math.PI / 2), bogMat); m.position.set(b.x, H(b.x, b.z) + 0.04, b.z); group.add(m); }
  const resetTraps = () => { trapM.forEach((m, i) => schnapp(i, 0)); eisen.zu(); nester?.zu(); for (const n of nests) { n.st = 0; n.v = 0; if (!nester) { n.g.position.y = n.y0; n.g.rotation.set(0, 0, 0); } } };
  const mood = buildMood1(L, prep, { group, scene, Q, H, zelt, sky, clouds, birds: vogel?.gruppe || birdMesh, hemi, sun, ground, groundMat, lanternGlow });
  const cozy = buildCozy1(L, cozyPrep, { group, H, Q });
  const lampK = cozyPrep.C.lamp; lanternGlow.material.opacity = 0.35 + 0.65 * lampK;
  const hoehle = L.grotte && hoehleDa() ? new Hoehle(L, { group, scene, mood: { sun, hemi }, feuer: fireLight, tor: new THREE.Color(MD.fog).lerp(new THREE.Color(0xffffff), L.variant === 'nacht' ? 0.1 : 0.35) }) : null;
  let gateOpen = 0, gateTarget = 0, emitAcc = 0, shrineState = 0;
  const hain = haintor(gate, { boden: H, leicht: MH.leicht });
  const tmp = new THREE.Vector3();
  return {
    sperre: (x, y, z, B, b) => unterTage(L.grotte, hoehle, B, b) || verdeckt(x, y, z, B, b),
    group, ground, mood, hoehle, nebelBasis: hoehle?.basis || null, foliage: MD.fol,
    sunDir: L.variant === 'nacht' || L.variant === 'gewitter' ? null : new THREE.Vector3(...(MD.dir || [L.sun.x, L.sun.y, L.sun.z])).normalize(), sunOccluders: [],
    setGateOpen(v) { gateTarget = v ? 1 : 0; if (v) hain.auf(); else hain.zu(); },
    // Ereignisse der Ebene: Schrein (1 = Prüfung läuft, 2 = bestanden)
    trapFx(ev) { if (plates[ev.i]) { pfalle.los(ev.i); sfx('locked'); } },
    onObj(ev) { if (ev.k === 'fangeisen') { if (trapM[ev.i] && trapSt[ev.i].zu === 0) eisen.schnapp(ev.i); return; } if (ev.k === 'nest') { const n = nests[ev.i]; if (n && !n.st) { n.st = 1; n.v = 0; if (nester) nester.los(n); else sfx('fizzle'); } return; } if (ev.k === 'schrein') { shrineState = ev.st; geister.stand(ev.st); shrineGlow.material.color.set(ev.st === 1 ? 0xff5a3a : ev.st === 2 ? 0xffd870 : 0x7affc8); } },
    reset() { pfalle.zu(); resetTraps(); gateTarget = 0; gateOpen = 0; hain.zu(); shrineState = 0; geister.zu(); shrineGlow.material.color.set(0x7affc8); },
    update(dt, t, camPos, fx) {
      hoehle?.vor(); RFT.value = t; stuben.update(t); WIND.value = t * mood.windSpeed; FOLIAGE.value = mood.foliage; FROST.value = 0; waterMat.uniforms.t.value = t;
      arena?.update(dt, t, camPos); mood.update(dt, t, camPos, fx); cozy.update(dt, t, camPos, mood.windSpeed);
      bogMat.uniforms.t.value = t; see?.update(dt, t, camPos, fx); fische?.update(dt, t, camPos); enten?.update(dt, t, camPos); libellen?.update(dt, t, camPos); for (const b of belebt) b.update(dt, t, camPos); sumpf?.update(t);
      pfalle.update(dt, camPos, fx);
      eisen.update(dt, t, camPos, fx); if (nester) nester.update(dt, t, camPos, fx); else for (const n of nests) { if (n.st === 0) { n.g.rotation.z = Math.sin(t * 1.3 + n.n.x) * 0.06; continue; } if (n.st === 1) { n.v -= 9.8 * dt; n.g.position.y += n.v * dt; n.g.rotation.z += dt * 2; const gy = H(n.g.position.x, n.g.position.z) + 0.3; if (n.g.position.y <= gy) { n.g.position.y = gy; n.st = 2; n.g.rotation.z = 1.4; if (fx) fx.emit(tmp.set(n.g.position.x, gy, n.g.position.z), 18, 0x8a6a3a, { speed: 1.6, life: 0.6, gravity: 4 }); } } }
      if (HD) for (let i = 0; i < trapM.length; i++) { const e = trapM[i].elements; schnapp(i, trapSt[i].zu, (e[12] - camPos.x) ** 2 + (e[14] - camPos.z) ** 2 < 2500); }
      for (const [o, w] of nah) { const p = o.parent === group ? o.position : L.fire; o.visible = (p.x - camPos.x) ** 2 + (p.z - camPos.z) ** 2 < w; }
      sky.position.copy(camPos).setY(0);
      for (let i = 0; i < birds.length; i++) { const o = birds[i], a = t * o.sp + o.ph, fl = Math.sin(t * 7 + o.ph * 9) * 0.7;
        bB.makeRotationY(-a).multiply(bS).setPosition(o.cx + Math.cos(a) * o.rad, o.hgt + Math.sin(a * 3) * 1.5, o.cz + Math.sin(a) * o.rad);
        if (vogel) { vogel.setze(i, bB, fl * 0.8 + 0.12); continue; }
        birdMesh.setMatrixAt(i * 2, bW.multiplyMatrices(bB, bR.makeRotationZ(fl)));
        birdMesh.setMatrixAt(i * 2 + 1, bW.multiplyMatrices(bB, bR.makeRotationZ(-fl)).multiply(bFlip)); }
      if (vogel) vogel.fertig(); else birdMesh.instanceMatrix.needsUpdate = true;
      // Tor
      hain.update(dt, t, fx); gateOpen += ((gateTarget ? hain.offen : 0) - gateOpen) * Math.min(1, dt * 5);
      lock.material.opacity = (gateTarget ? 0 : 1) * (0.7 + Math.sin(t * 3) * 0.3); portalU.open.value = gateOpen; portalU.t.value = t; if (fx && gateOpen > 0.5 && Math.random() < dt * 14) { const [qx, qz] = G.toW((Math.random() - 0.5) * 2.8, -0.8); fx.emit(tmp.set(qx, H(G.x, G.z) + 0.4 + Math.random() * 3.6, qz), 1, 0xd8f4ff, { speed: 0.6, life: 1.6, gravity: 0.4, jitter: 0.3 }); }
      // Lagerfeuer nur in der Nähe, die Rauchsäule immer
      const fd = Math.hypot(camPos.x - L.fire.x, camPos.z - L.fire.z);
      fireLight.intensity = fd < 60 ? 26 + Math.sin(t * 11) * 4 + Math.sin(t * 23) * 3 : 0;
      if (fx && fd < 70) { emitAcc += dt * 34; const n = Math.floor(emitAcc); emitAcc -= n; if (n) fx.emit(tmp.set(L.fire.x, fireLight.position.y - 1.2, L.fire.z), n, Math.random() < 0.5 ? 0xff7a20 : 0xffc040, { speed: 0.6, life: 0.9, gravity: -2.4, spread: 0.7, drag: 1, jitter: 0.5 }); }
      // unten schmal und dicht, oben breit und dünn; alle Wölkchen ziehen denselben Bogen
      for (let i = 0; i < SMOKE; i++) { const k = (t * 0.045 + i / SMOKE) % 1; sP.setXYZ(i, L.fire.x + Math.sin(k * 6 - t * 0.12) * k * 2.6 + k * k * 11 + Math.sin(i * 2.4) * k * 1.2, fireY + 2 + k * 46, L.fire.z + Math.cos(k * 5 - t * 0.1) * k * 2.2 + Math.cos(i * 1.7) * k * 1.2); sA.setX(i, 0.62 * Math.min(1, k * 9) * Math.pow(1 - k, 1.3)); sS.setX(i, 0.3 + k * 1.5); }
      sP.needsUpdate = sA.needsUpdate = sS.needsUpdate = true;
      lanternGlow.material.size = (1.1 + 0.8 * lampK) + Math.sin(t * 9) * 0.06; geister.update(dt, t, camPos, fx); shrineGlow.material.size = 1.3 + Math.sin(t * (shrineState === 1 ? 14 : 5)) * 0.15;
      // Schwebende Pollen und Lichtpunkte nahe beim Spieler
      if (fx && Math.random() < dt * 5) { const a = Math.random() * 6.283, d = 3 + Math.random() * 11; tmp.set(camPos.x + Math.cos(a) * d, 0, camPos.z + Math.sin(a) * d); tmp.y = H(tmp.x, tmp.z) + 0.4 + Math.random() * 1.8; fx.emit(tmp, 1, 0xfff4c0, { speed: 0.18, life: 3.2, gravity: -0.04 }); }
      hoehle?.nach(dt, t, camPos);
    },
  };
}
