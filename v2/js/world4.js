// Ebene 4 – Die versunkene Wüste: baut aus dem Layout die sichtbare Welt. Sandboden mit Dünen, Spuren und Treibsand (gemalt),
// Höhlendecke mit Tropfsteinen und Leuchten je Stimmung, die Oase mit leuchtendem Wasser. Alle Bauten, Figuren, Grabbeigaben,
// Felsen, Palmen und Lichtquellen kommen aus dem Wüsten-Paket „Sonnengrab“ (SG_…, nach Stoff zusammengefasst, bewegte Teile
// laufen im Shader). Beweglich gebaut sind nur der Siegelstein vor dem Tor, der Einsturzboden über dem Schacht, das rote
// Portal am Schachtgrund und das Sonnenportal, das nach dem Sieg aus dem Hallenboden steigt. Aus der Überarbeitung
// „Sonnenfeuer“ (SZ_…) kommen das Sonnentor (Clip „Open“), das Sonnenzeichen darüber, die Zwischenwände der Gruft, der
// Oasensee und der Deckenschmuck (Tropfsteine, Wurzeln, Sonnenkristall, Sternenhimmel, Glutadern); sie ersetzen die frühere
// Darstellung am selben Ort, die nur noch einspringt, wenn ein Modell fehlt.
import * as THREE from 'three';
import { UMRISS } from './umriss.js';
import { still, unterTage } from './scenegraph.js';
import { kacheln } from './cells.js';
import { hatWasser, Wasser, Fische, treibend, lichtAus } from './wasser.js';
import { lib, instantiate, eigenesMat, StaticBatch, Scatter, WIND, FOLIAGE, FROST, disposeGroup, spawnAnimated, Weitenwerk } from './assets.js';
import { RFT } from './rfmove.js';
import { GLOW } from './fx.js';
import { makeRng } from './rng.js';
import { buildMood4 } from './mood4.js';
import { Merger, stoneBox, mtx } from './ice2.js';
import { R4, FELD4, ceilAt, ceilY } from './layout4.js';
import { makeGround } from './stand.js';
import { Spuren, neigung } from './spuren.js';
import { lichthoefe } from './lichthof.js';
import { baueStadt4, stadtgrund } from './stadt4.js';
import { feuerDa } from './feuer.js';
import { verwischen, fransen, wegenden } from './bodenbild.js';
const WIRFT = /^(SG_(Pyr[A-Z][a-z]+_\w+|Amphoren|Brunnen|FelsKlein|FelsGross|Feuerschale|Geroell|Glutpilze|Gong|Handkarren|Kamel|Kanopen|Kisten|Knochen|Laterne|Marktstand|Obelisk|Saeule|SaeuleBruch|Stalagmit|Steinbloecke|Widdersphinx|Zelt|Saguaro|Kugelkakteen|Feigenkaktus|Drachenbaum|Wuestenschiff|Riesenhand|Toepferei)|SZ_(Glutbecken|Lotuslaterne|Schlangenfackel|Schreiberpult|Sonnenuhr)|WE4_(Anubis|Horus|Sachmet|Thot|Koloss|Obelisk|Saeule|Schatz|Barke))$/;   // steht im Sand
import { laeufer, kammersicht } from './kammerwerk.js';
import { baueArena, arenaDa, aussenstoffe, WELTLICHT } from './arenen.js';
import { QUELLE } from './weite4.js';
import { baueSonnenhalle, hohlePyramide } from './sonnenhalle.js';
import { pyrAussen } from './pyramidenbau.js';
import { sfx } from './audio.js';
import { sonnentor, portalauftritt, aufstieg } from './tore.js';
import { sonnensteine } from './ziele.js';
import { speere, druckplatten } from './fallen.js';
import { sternensturz } from './einsturz.js';
import { mineSfx } from './mine_sfx.js';
import { grottenGelaende } from './grottenbau.js';
import { Hoehle, hoehleDa } from './hoehle.js';
import { DG, SANDTON, hatDG, GRENZEN, feinstruktur, deckenbuckel, torweg, lichtschaechte, sandwirbel } from './duenenglanz.js';   // hochaufgelöste Fassung aller Bausteine (tritt in lib an die Stelle von SG_ und SZ_)
import { Horizont } from './horizont.js';
import { kleinstufen } from './blumenwerk.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });

export function buildWorld4(L, scene, Q = 1) {
  FOLIAGE.value = 0; FROST.value = 0;
  const r = makeRng((L.seed ^ 0x3e51) >>> 0), H = L.heightAt, G = L.great;
  const group = still(new THREE.Group()); group.name = 'wueste'; scene.add(group);
  const mood = buildMood4(L, { group, scene, Q, r }), MD = mood.M;
  const cell = (v, s) => Math.floor(v / s), ck = (x, z) => `w${cell(x, 22)},${cell(z, 22)}`;
  const LC = { lamp: MD.lamp, torch: MD.torch, fire: MD.night ? 0xffb45a : 0xff8a3a, rune: MD.rune, crystal: 0xff9a3c };
  const SAND = new THREE.Color().setRGB(...MD.sand);
  SANDTON.value.setRGB(...MD.sand.map(v => v * 0.87), THREE.SRGBColorSpace);   // Verwehungen an den Modellen im Ton des Bodens
  const stoneDark = lam(0xd6bd8c, { flatShading: true });   // Sandstein im Ton der Sonnengrab-Bauten (Tor, Zwischenwand der Gruft)
  const merge = new Merger(), HD = DG.an, GZ = HD ? GRENZEN() : {};
  aussenstoffe(4, 'WE4_');   // Teile des Tempels im Freien (weite4.js)
  const TEMPEL = L.arenaBau && arenaDa(4) && hohlePyramide();   // eigener Baukasten der Kampfhalle; fehlt er, bleibt die Halle des Modells
  const sicht = kammersicht(L), verdeckt = sicht.draussen; laeufer();   // in einer Pyramide: draußen nur zeichnen, was durch das Tor zu sehen ist
  const ceilB = new StaticBatch({ cell: 24, stufen: GZ.decke, verdeckt, inst: 60000, grob: DG.leicht });   // Deckenschmuck aus „Sonnenfeuer“ (immer sichtbar)
  // Was hier dazukommt, gehört zur Höhlendecke: Es zählt nicht in die Höhenkarte für Flugbesen (flugkarte.js)
  const alsDecke = (f) => { const vor = new Set(group.children); f(); for (const o of group.children) if (!vor.has(o)) o.traverse(q => { q.userData.keinDach = true; }); };
  // Hängt ein Modell an die Decke: Drehung yaw, Neigung nach dem Gefälle der Decke unter ihm (über die Länge len)
  const hang = (n, x, z, yaw, s, len = 4, dy = 0.2, flip = false) => {
    if (!lib[n]) return false;
    const c = Math.cos(yaw), sn = Math.sin(yaw), ax = c * len, az = -sn * len, bx = sn * len, bz = c * len;
    const gx = (ceilY(x + ax, z + az) - ceilY(x - ax, z - az)) / (2 * len), gz = (ceilY(x + bx, z + bz) - ceilY(x - bx, z - bz)) / (2 * len);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan(gz), yaw, Math.atan(gx), 'YXZ'));
    if (flip) q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI));
    ceilB.add(n, new THREE.Matrix4().compose(V(x, ceilY(x, z) + dy, z), q, V(s, s, s)), 'decke'); return true;
  };

  // ================================================================ Boden: Sandtextur (Rippeln, Fels an steilen Hängen, Wege, Treibsand, Oase)
  const TEX = DG.leicht ? 2560 : 3072, SIZE = FELD4.m, px = (v) => (v / SIZE + 0.5) * TEX, pm = TEX / SIZE;
  const cv = document.createElement('canvas'); cv.width = cv.height = TEX; const g = cv.getContext('2d');
  const sc = (k, a = 1) => `rgba(${Math.round(SAND.r * 255 * k)},${Math.round(SAND.g * 255 * k)},${Math.round(SAND.b * 255 * k)},${a})`;
  g.fillStyle = sc(0.86); g.fillRect(0, 0, TEX, TEX);
  for (let i = 0; i < 16000; i++) { const x = r() * TEX, y = r() * TEX, rad = 6 + r() * 40; g.fillStyle = i % 3 ? sc(0.78, 0.2) : sc(1.0, 0.35); g.beginPath(); g.ellipse(x, y, rad, rad * (0.3 + r() * 0.4), r() * 3, 0, 6.3); g.fill(); }
  // Windrippeln
  g.strokeStyle = sc(0.7, 0.16); g.lineWidth = 2; for (let i = 0; i < 4800; i++) { const x = r() * TEX, y = r() * TEX, l = 10 + r() * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.5, y + 3, x + l, y); g.stroke(); }
  // Fels an steilen Hängen (Höhlenwand); mit dem Felsbild des Kits (feinstruktur) nur ein Hauch, sonst stünden dunkle Schlieren am Hang
  g.lineCap = 'round';
  for (let i = 0; i < 44000; i++) { const x = (r() - 0.5) * SIZE, z = (r() - 0.5) * SIZE, e = 1.2, gx = (H(x + e, z) - H(x - e, z)) / (2 * e), gz = (H(x, z + e) - H(x, z - e)) / (2 * e), sl = Math.hypot(gx, gz); if (sl < 0.6) continue;
    const k = Math.min(1, (sl - 0.6) * 1.4), l = (1.2 + r() * 2.5) * pm, v = 70 + r() * 30 | 0; g.strokeStyle = `rgba(${v + 30},${v + 12},${v - 4},${(HD ? 0.07 : 0.4) * k})`; g.lineWidth = (0.3 + r() * 0.6) * pm; g.beginPath(); g.moveTo(px(x), px(z)); g.lineTo(px(x) + gx / sl * l, px(z) + gz / sl * l); g.stroke(); }
  verwischen(g, 3);
  stadtgrund(g, L, { px, pm, sc, nacht: !!MD.night });   // Grund der Oasenstadt
  // Wege: festgetretener Sand mit Spuren
  const drawPaths = (w, col) => { g.strokeStyle = col; g.lineWidth = w * pm; g.lineCap = g.lineJoin = 'round'; for (const p of L.paths) { g.beginPath(); p.forEach(([x, z], i) => { if (!i) g.moveTo(px(x), px(z)); else { const [ax, az] = p[i - 1]; g.quadraticCurveTo(px(ax), px(az), px((ax + x) / 2), px((az + z) / 2)); } }); g.lineTo(px(p.at(-1)[0]), px(p.at(-1)[1])); g.stroke(); } };
  for (const [x, z] of wegenden(L.paths)) { const gr = g.createRadialGradient(px(x), px(z), 0, px(x), px(z), 4.4 * pm); gr.addColorStop(0, sc(0.76, 0.85)); gr.addColorStop(0.4, sc(0.77, 0.6)); gr.addColorStop(1, sc(0.8, 0)); g.fillStyle = gr; g.beginPath(); g.arc(px(x), px(z), 4.4 * pm, 0, 6.3); g.fill(); }
  drawPaths(4.6, sc(0.8, 0.5)); drawPaths(2.8, sc(0.74, 0.8));
  { const w = makeRng(L.seed ^ 0x3f1d); for (const p of L.paths) fransen(g, p, { px, pm, w, breit: 2.9, boden: [sc(0.88, 0.5), sc(0.84, 0.55), sc(0.95, 0.4)], weg: sc(0.76, 0.55) }); verwischen(g, 1.6); }   // verwehte Ränder
  for (const p of L.paths) for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
    for (let t = 0; t < len; t += 0.7 + r() * 0.4) { const sd = Math.floor(t / 0.7) % 2 ? 1 : -1, x = ax + ux * t - uz * sd * 0.22, z = az + uz * t + ux * sd * 0.22; g.fillStyle = sc(0.6, 0.35); g.beginPath(); g.ellipse(px(x), px(z), 0.13 * pm, 0.07 * pm, Math.atan2(uz, ux), 0, 6.3); g.fill(); } }
  // Treibsand: glatte, dunklere Wirbel
  for (const q of L.quick) { const gr = g.createRadialGradient(px(q.x), px(q.z), 0, px(q.x), px(q.z), q.r * pm); gr.addColorStop(0, sc(0.62, 0.9)); gr.addColorStop(0.8, sc(0.7, 0.6)); gr.addColorStop(1, sc(0.8, 0)); g.fillStyle = gr; g.beginPath(); g.arc(px(q.x), px(q.z), q.r * pm, 0, 6.3); g.fill();
    g.strokeStyle = sc(0.55, 0.4); g.lineWidth = 0.12 * pm; for (let k = 0; k < 3; k++) { g.beginPath(); for (let a = 0; a < 12; a += 0.2) { const rr = (a / 12) * q.r * 0.9; g.lineTo(px(q.x + Math.cos(a + k * 2.1) * rr), px(q.z + Math.sin(a + k * 2.1) * rr)); } g.stroke(); } }
  // Lichtschächte: heller, weich auslaufender Schein auf dem Sand
  for (const q of L.statics) if (q.n === 'SG_Lichtschacht') { const R = 3.1 * (q.s || 1) * pm, gr = g.createRadialGradient(px(q.x), px(q.z), 0, px(q.x), px(q.z), R); gr.addColorStop(0, 'rgba(255,246,216,0.85)'); gr.addColorStop(0.42, 'rgba(255,240,204,0.6)'); gr.addColorStop(1, 'rgba(255,236,196,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px(q.x), px(q.z), R, 0, 6.3); g.fill(); }
  // Oase: nasser, dunkler Sand am Ufer
  { const o = L.oasis, gr = g.createRadialGradient(px(o.x), px(o.z), o.r * pm * 0.8, px(o.x), px(o.z), (o.r + 4) * pm); gr.addColorStop(0, sc(0.5, 0.95)); gr.addColorStop(1, sc(0.86, 0)); g.fillStyle = gr; g.beginPath(); g.arc(px(o.x), px(o.z), (o.r + 4) * pm, 0, 6.3); g.fill(); }
  // Sockel der Pyramiden: Plattenpflaster
  for (const p of L.pyramids) { g.save(); g.translate(px(p.x), px(p.z)); g.rotate(-p.rot); const s = (p.S / 2 + 3) * pm; g.fillStyle = sc(0.9, 0.85); g.fillRect(-s, -s, s * 2, s * 2); g.strokeStyle = sc(0.62, 0.5); g.lineWidth = 2; for (let k = -s; k <= s; k += 1.6 * pm) { g.beginPath(); g.moveTo(k, -s); g.lineTo(k, s); g.stroke(); g.beginPath(); g.moveTo(-s, k); g.lineTo(s, k); g.stroke(); }
    // Sand weht über den Rand des Pflasters
    const w = makeRng((L.seed ^ 0x77a1) + Math.round(p.x * 7)); for (let i = 0, n = Math.round(s * 8 / pm / 0.35); i < n; i++) { const t = (w() * 2 - 1) * s * 1.03, d = s + (0.25 - w() * w() * 2.6) * pm, k = Math.floor(w() * 4), x = k === 0 ? t : k === 1 ? d : k === 2 ? t : -d, y = k === 0 ? d : k === 1 ? t : k === 2 ? -d : t, q = (0.35 + w() * 0.9) * pm; g.fillStyle = sc(0.82 + w() * 0.1, 0.6); g.beginPath(); g.ellipse(x, y, q * 1.3, q * 0.8, w() * 3, 0, 6.3); g.fill(); }
    g.restore(); }
  verwischen(g, 1.2);
  const gt = new THREE.CanvasTexture(cv); gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8; L.kartengrund = { tex: gt, size: SIZE };
  const SEG = Q >= 1 ? 270 : FELD4.n, geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG).rotateX(-Math.PI / 2);
  const { HM, low, footR, onSlope, fest } = makeGround(L.sandAt || H, SIZE, SEG);   // Höhe des sichtbaren Geländenetzes: darauf stehen alle Dinge
  { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, HM.data[i]); geo.computeVertexNormals();
    // Über dem Schacht der großen Pyramide bleibt der Sand offen (der Hallenboden des Modells deckt den Rand ab)
    const I = geo.index.array, keep = [], hx = G.hole.x, hz = G.hole.z;
    for (let t = 0; t < I.length; t += 3) { let cx = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += p.getX(I[t + k]) / 3; cz += p.getZ(I[t + k]) / 3; } if (Math.hypot(cx - hx, cz - hz) > G.hole.r + 1.4 && !(TEMPEL && Math.max(Math.abs(cx - G.x), Math.abs(cz - G.z)) < 25)) keep.push(I[t], I[t + 1], I[t + 2]); }
    geo.setIndex(keep); }
  const gm = lam(0xffffff, { map: gt }); if (HD) feinstruktur(gm); if (L.grotte && hoehleDa()) grottenGelaende(L.grotte, geo, HM, L.sandAt, SIZE, SEG, gm, group, kacheln, verdeckt)();   // Loch im Hang über der Skorpiongruft
  kacheln(group, geo, gm, 16, verdeckt, { n: SEG + 1, stufen: DG.leicht ? [26, 60] : [52, 110], nie: (x, z) => HM(x, z) > ceilY(x, z) + 1 });
  // Spuren im Sand: Schlangen, Käfer und Schakale zwischen den Dünen, Stiefel auf den Wegen, nackte Füße rund um die Lager der Mumien (eigener Zufall)
  { const S = new Spuren({ hoehe: HM, seed: L.seed ^ 0x5a4d, ton: MD.night ? 0x7a80b4 : 0xc4a276, kraft: 0.85, rand: 0.45, frei: (x, z) => L.walk(x, z) && !L.col.resolve({ x, z }, 0.24) && Math.hypot(x - L.oasis.x, z - L.oasis.z) > L.oasis.r + 1.5 && !(L.quelle && Math.hypot(x - L.quelle.x, z - L.quelle.z) < QUELLE.r + 2) && !L.pyramids.some(p => { const [a, b] = p.toL(x, z); return Math.abs(a) < p.S / 2 + 1.5 && Math.abs(b) < p.S / 2 + 3 || p === L.pyramids[0] && Math.abs(a) < 5 && b > 0 && b < p.S / 2 + 17; }) && !(L.quick || []).some(k => Math.hypot(x - k.x, z - k.z) < k.r + 0.6) && neigung(H, x, z) < 0.6 }), q = S.r;
    for (let i = 0, k = 0, n = Q >= 1 ? 30 : 22; i < n && k < 400; k++) { const a = q() * 6.283, d = Math.sqrt(q()) * 130, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!S.frei(x, z)) continue; const P = S.weg(x, z, q() * 6.283, 9 + q() * 8, { schritt: 0.09, schlinger: 0.02, welle: 0.15 + q() * 0.07, laenge: 1.2 }); if (P.length > 40) { S.rille('schlange', P, 0.24, 0.85); i++; } }
    S.streue(Q >= 1 ? 42 : 30, 'kaefer', 130, 7); S.streue(Q >= 1 ? 26 : 18, 'fuchs', 130, 22);
    for (const c of L.camps || []) for (let i = 0; i < 2; i++) S.laufe('barfuss', c.x + (q() - 0.5) * 6, c.z + (q() - 0.5) * 6, q() * 6.283, 8 + q() * 8);
    for (const p of L.paths) S.wanderer(p);
    S.build(group); }

  // ================================================================ Höhlendecke mit Tropfsteinen, Leuchten je Stimmung
  { const S2 = 580, N = HD && !DG.leicht ? 234 : Q >= 1 ? 138 : 96, BU = !HD ? 0 : MD.deco === 'sterne' || MD.deco === 'glut' ? 0.2 : 0.9, cg = new THREE.PlaneGeometry(S2, S2, N, N).rotateX(Math.PI / 2), P = cg.attributes.position, col = [];
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, ceilY(x, z) - BU * deckenbuckel(x, z)); const k = 0.75 + 0.25 * Math.sin(x * 0.07 + z * 0.05); col.push(MD.rock[0] * k, MD.rock[1] * k, MD.rock[2] * k); }
    cg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); cg.computeVertexNormals();
    const cm = lam(0xffffff, { vertexColors: true, flatShading: !HD, side: THREE.DoubleSide }); if (HD) feinstruktur(cm, { decke: true });
    alsDecke(() => kacheln(group, cg, cm, 34, verdeckt, { n: N + 1, stufen: [60, 130], fehler: [0.25, 0.7], nie: (x, z) => ceilY(x, z) - BU * deckenbuckel(x, z) < HM(x, z) - 1.5 }));
    // Tropfsteine
    // Tropfsteine (SZ_Deckenzapfen, 7 m) und Wurzelhänge am Rand der Höhle
    const st = []; for (let i = 0; i < 130; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (R4 + 6), x = Math.cos(a) * d, z = Math.sin(a) * d, h = 3 + r() * 9, w = 0.6 + r() * 1.4;
      if ((L.zapfen || []).some(q => Math.hypot(q[0] - x, q[1] - z) < 3.4) || L.columns.some(q => Math.hypot(q.x - x, q.z - z) < q.r * 1.3 + 1.6)) continue;   // Platz ist belegt
      if (!hang('SZ_Deckenzapfen', x, z, r() * 6.283, h / 7, 1.5, 0.3)) st.push(new THREE.ConeGeometry(w, h, 6).rotateX(Math.PI).translate(x, ceilAt(x, z) - h / 2 + 1.5, z).toNonIndexed()); }
    const stm = lam(0xffffff, { color: new THREE.Color().setRGB(MD.rock[0] * 1.3, MD.rock[1] * 1.3, MD.rock[2] * 1.3), flatShading: true }); for (const c of st) merge.add(c, stm);
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283 + r() * 0.2, d = R4 - 14 + r() * 16; hang('SZ_Wurzelhang', Math.cos(a) * d, Math.sin(a) * d, r() * 6.283, 1 + r() * 0.5, 1.5, 0.4); }
  }
  const deco = [];
  if (MD.deco === 'sonne') {
    // Sonnenkristall in der Mitte der Decke: hängende, glühende Kristallsäulen
    const cm = new THREE.MeshBasicMaterial({ color: 0xfff0c8, fog: false });
    if (!hang('SZ_Sonnenkristall', 0, 0, r() * 6.283, 1.25, 6, 1.4)) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + r(), d = i ? 2 + r() * 7 : 0, h = 6 + r() * 10, x = Math.cos(a) * d, z = Math.sin(a) * d; const c = new THREE.Mesh(new THREE.CylinderGeometry(0, 1 + r(), h, 6).translate(0, -h / 2, 0), cm); c.position.set(x, ceilAt(x, z) + 1, z); c.rotation.set((r() - 0.5) * 0.4, r() * 6, (r() - 0.5) * 0.4); group.add(c); }
    if (mood.wetter) mood.wetter.strahlen(0, ceilAt(0, 0) - 6, 0, { groesse: MD.storm ? 40 : 52, k: MD.storm ? 0.7 : 1 }); else { const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffe8b0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: MD.storm ? 0.45 : 0.9 })); halo.position.set(0, ceilAt(0, 0) - 6, 0); halo.scale.setScalar(70); group.add(halo); deco.push(halo); }
  } else if (MD.deco === 'sterne') {
    // Glühwürmchen an der Decke wie ein Sternenhimmel
    // Sternenflecken aus „Sonnenfeuer“ (SZ_Sternenhimmel, umgedreht an der Decke); die Glühwürmchen nur noch dazwischen
    const patches = []; if (lib.SZ_Sternenhimmel) for (let i = 0, nP = Q >= 1 ? 48 : 30; i < nP * 4 && patches.length < nP; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (R4 + 4), x = Math.cos(a) * d, z = Math.sin(a) * d, s = 1.2 + r() * 0.6;
      if (patches.some(p => Math.hypot(p.x - x, p.z - z) < (p.s + s) * 8.5)) continue; patches.push({ x, z, s }); hang('SZ_Sternenhimmel', x, z, r() * 6.283, s, 8, -0.4, true); }
    if (mood.wetter) {   // Milchstraße aus Leuchtwürmern: dicht entlang eines Bandes quer über die Höhle, dazwischen Fäden mit Leuchttropfen
      const W = mood.wetter, N = W.zahl(6200), st = [], fa = [], band = (x, z) => Math.exp(-(((x * 0.62 - z * 0.78 + Math.sin(x * 0.05 + z * 0.03) * 12) / 36) ** 2));
      for (let i = 0; st.length < N && i < N * 8; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (R4 + 18), x = Math.cos(a) * d, z = Math.sin(a) * d, b = band(x, z); if (r() > 0.22 + b) continue; st.push([x, ceilY(x, z) - 0.5 - r() * 0.7, z, b]); }
      for (let i = 0; fa.length < W.zahl(900) && i < 12000; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (R4 - 8), x = Math.cos(a) * d, z = Math.sin(a) * d, k = Math.sin(x * 0.11 + 2) * Math.cos(z * 0.10); if (k < 0.25 || r() > 0.7) continue; fa.push([x, ceilY(x, z) - 0.3, z, 2.5 + r() * r() * 9]); }
      W.leuchtwuermer(st, fa); const sg = new THREE.PlaneGeometry(430, 430, 56, 56).rotateX(Math.PI / 2), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) sp.setY(i, ceilY(sp.getX(i), sp.getZ(i)) - 1.6); W.schimmer(sg, { k: 0.5 });
    } else {
    const n = Q >= 1 ? 2600 : 1600, pos = new Float32Array(n * 3), cl = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { let a = r() * 6.283, d = Math.sqrt(r()) * (R4 + 20), x = Math.cos(a) * d, z = Math.sin(a) * d; if (patches.some(p => Math.hypot(p.x - x, p.z - z) < p.s * 10)) { a += 3.1; x = Math.cos(a) * d; z = Math.sin(a) * d; } pos.set([x, ceilAt(x, z) - 0.6, z], i * 3); const c = new THREE.Color(r() < 0.8 ? 0x7ae8ff : 0xb8ffd8); cl.set([c.r, c.g, c.b], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    const pts = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.9, map: GLOW, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); group.add(pts); deco.push(pts); }
  } else if (MD.deco === 'glut') {
    // Lavaadern in Decke und Wand: glühende Risse
    const lm = new THREE.MeshBasicMaterial({ color: 0xff5a18, fog: false });
    // Glutadern aus „Sonnenfeuer“ (SZ_Glutader, 29 m) an der Decke; ohne das Modell gezogene Röhren
    const nV = Q >= 1 ? 56 : 36; let placed = 0; if (lib.SZ_Glutader) for (let i = 0; i < nV; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (R4 + 6); if (hang('SZ_Glutader', Math.cos(a) * d, Math.sin(a) * d, r() * 6.283, (0.7 + r() * 0.5) * (HD ? 1.5 : 1), 12, HD ? -0.5 : 0.1, HD)) placed++; }
    if (!placed) for (let i = 0; i < 40; i++) { let a = r() * 6.283, d = Math.sqrt(r()) * (R4 + 10), x = Math.cos(a) * d, z = Math.sin(a) * d; const pts = []; for (let k = 0; k < 8; k++) { pts.push(V(x, ceilAt(x, z) - 0.4, z)); a += (r() - 0.5) * 0.8; x += Math.cos(a) * 4; z += Math.sin(a) * 4; }
      group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.25 + r() * 0.3, 4), lm)); }
  }
  // ================================================================ Oase: leuchtendes Wasser (heilt); Palmen, Papyrus und Lotus sind Bausteine
  const oasis = L.oasis, waterMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...THREE.UniformsLib.fog, t: { value: 0 }, night: { value: MD.night ? 1 : 0 } },
    vertexShader: `varying vec2 vU;
      #include <fog_pars_vertex>
      void main(){ vU = uv - 0.5; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float t; uniform float night; varying vec2 vU;
      #include <fog_pars_fragment>
      void main(){ float d = length(vU) * 2.0, w = sin(d * 22.0 - t * 1.6) * 0.5 + 0.5 + sin(vU.x * 30.0 + t) * 0.15; vec3 c = mix(vec3(0.05, 0.42, 0.48), vec3(0.3, 0.85, 0.8), (1.0 - d) * 0.6 + w * 0.12); c += vec3(0.2, 0.7, 0.65) * night * 0.4;
        gl_FragColor = vec4(c, smoothstep(1.0, 0.9, d) * 0.9);
        #include <fog_fragment>
      }` });
  // Oasensee aus „Sonnenfeuer“ (10 m Radius, Seerosen treiben im Shader); ohne ihn die gezeichnete Wasserfläche
  const K = L.quelle, oasenY = oasis.y + 0.16, see = hatWasser() ? new Wasser(group, { flaechen: [{ x: oasis.x, z: oasis.z, r: oasis.r, y: oasenY }, ...(K ? [{ x: K.x, z: K.z, r: QUELLE.r, y: QUELLE.wasser, tiefe: (x, z) => { const t = QUELLE.wasser - HM(x, z); return Math.hypot(x - K.x, z - K.z) < QUELLE.r - 1.6 ? Math.max(t, -0.04) : t; } }] : [])], H: HM, licht: lichtAus(group), sonnenGlanz: MD.night ? 0.5 : 0.16, himmel: [MD.fog[0], new THREE.Color(MD.fog[0]).multiplyScalar(0.55).getHex()],
    farben: MD.night ? { tief: [0.02, 0.30, 0.42], flach: [0.25, 0.78, 0.82], grund: [1.1, 1.05, 1.0], klar: 1.6 } : { tief: [0.02, 0.44, 0.50], flach: [0.40, 0.88, 0.80], grund: [1.3, 1.15, 0.9], klar: 1.6 },
    lichter: L.lights.filter(l => Math.hypot(l.x - oasis.x, l.z - oasis.z) < 40 || K && Math.hypot(l.x - K.x, l.z - K.z) < 26).map(l => ({ x: l.x, z: l.z, y: l.abs ? l.y : H(l.x, l.z) + l.y, c: typeof l.c === 'number' ? l.c : LC[l.c] ?? 0xffffff, k: l.k })) }) : null;
  let fische = null; if (see) { const rs = makeRng(L.seed ^ 0x77a1), rosen = []; for (let k = 0; k < 6; k++) { const a = k * 1.05 + rs() * 0.8, d = oasis.r * (0.45 + rs() * 0.35), n = 1 + Math.floor(rs() * 3); for (let i = 0; i < n; i++) { const w = rs() * 6.283, e = i ? 0.9 + rs() * 0.6 : 0, x = oasis.x + Math.cos(a) * d + Math.cos(w) * e, z = oasis.z + Math.sin(a) * d + Math.sin(w) * e; if (oasenY - HM(x, z) < 0.2) continue; rosen.push({ n: MD.night ? ['Seerose_Blau', 'Lotus_Rosa'][Math.floor(rs() * 2)] : ['Lotus_Rosa', 'Lotus_Rosa', 'Seerose_1', 'Seerose_Blau'][Math.floor(rs() * 4)], x, z, rot: rs() * 6.283, s: 0.8 + rs() * 0.5 }); } }
    if (K) for (let i = 0; i < 26; i++) { const w = rs() * 6.283, d = QUELLE.insel + 2.2 + Math.sqrt(rs()) * (QUELLE.r - QUELLE.insel - 3.2), x = K.x + Math.cos(w) * d, z = K.z + Math.sin(w) * d, [lx, lz] = K.toL(x, z); if (QUELLE.wasser - HM(x, z) < 0.2 || lz > 0 && Math.abs(lx) < 3) continue; rosen.push({ n: ['Lotus_Rosa', 'Lotus_Rosa', 'Seerose_1', 'Seerose_Blau'][Math.floor(rs() * 4)], x, y: QUELLE.wasser, z, rot: rs() * 6.283, s: 0.9 + rs() * 0.6 }); }   // Lotusquellen: dicht bewachsen
    treibend(group, see, rosen, oasenY); fische = new Fische(group, see, [{ n: 'Koi_Gold', zahl: 5, s: 1.3, tiefe: 0.3 }, { n: 'Koi_Weiss', zahl: 2, s: 1.2, tiefe: 0.3 }, { n: 'Hoehlenfisch', zahl: 3, s: 2.2, tempo: 0.35, tiefe: 0.35 }, { n: 'Fischlein', zahl: Q >= 1 ? 16 : 8, tempo: 0.7, tiefe: 0.2, schwarm: true }], { x: oasis.x, z: oasis.z, r: oasis.r, y: oasenY, H: HM }); }
  if (see) r(); else if (lib.SZ_Oasensee) { const k = (oasis.r + 0.5) / 10, sea = instantiate('SZ_Oasensee'); sea.position.set(oasis.x, oasis.y + 0.08, oasis.z); sea.scale.set(k, 1, k); sea.rotation.y = r() * 6.283; group.add(sea); }
  else { const m = new THREE.Mesh(new THREE.CircleGeometry(oasis.r + 0.5, 48).rotateX(-Math.PI / 2), waterMat); m.position.set(oasis.x, oasis.y + 0.25, oasis.z); group.add(m); }

  // ================================================================ Pyramiden (Sonnengrab): die große mit Portal, Gang, Halle und Schacht, die kleinen mit S/24 skaliert
  const relics = [], glowPos = [], glowCol = [], srcL = [];
  const addGlow = (x, y, z, c, k) => { const q = new THREE.Color(c); glowPos.push(x, y, z); glowCol.push(q.r * k, q.g * k, q.b * k); };
  const fixed = new Weitenwerk({ stufen: GZ.fest, verdeckt, inst: 60000, grob: DG.leicht }, DG.leicht ? [140, undefined] : [200, undefined]), deko = new StaticBatch({ lod: ['near', 46], range: 46, stufen: GZ.klein, verdeckt });
  const rooms = new StaticBatch({ range: 160, enger: false, cell: 8, stufen: GZ.raum, verdeckt: sicht.drinnen }), hall = new StaticBatch({ range: 160, enger: false, cell: 10, stufen: GZ.raum, verdeckt: sicht.drinnen });   // Innenräume: von außen nur durch das Tor zu sehen
  const M4 = (x, y, z, rot = 0, s = 1, sy = 1, rx = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, rot, 0, 'YXZ')), V(s, s * sy, s));
  for (const p of L.pyramids) {
    fixed.add(p === G ? (TEMPEL ? 'AR4_Pyramide' : 'SG_Pyramide') : pyrAussen(p), M4(p.x, p.y, p.z, p.rot, p.sc), p === G ? 'gross' : ck(p.x, p.z));
    // Bemalte Decke im Eingangsgang (große Pyramide: zwei Felder, die sich über dem Sonnentor treffen, sonst klafft dort bei offenem Tor ein schwarzer Spalt)
    if (lib.WH_Gangdecke) for (const [z0, z1] of p === G ? [[26.02, 30.12], [30.12, 33.9]] : /Obsidian|Schief/.test(p.art) ? [] : [[9.42, 13.58]]) { const [x, z] = p.toW(0, (z0 + z1) / 2 * p.sc); fixed.add('WH_Gangdecke', new THREE.Matrix4().compose(V(x, p.y + (p === G ? 3.32 : 2.47) * p.sc, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), p.rot), V((p === G ? 4.24 : 2.98) / 3 * p.sc, 1, (z1 - z0) / 4.2 * p.sc)), p === G ? 'gross' : ck(p.x, p.z)); }
    for (const l of L.lights) if (l.pyr === p.id) srcL.push({ x: l.x, y: p.y + l.y, z: l.z, c: typeof l.c === 'number' ? l.c : LC[l.c] ?? LC.torch, k: 6 * l.k });
    // Zwischenwand der Grabkammer (Sandstein)
    for (const w of p.inner || []) { const [a0, b0] = w, len = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]), [cx, cz] = p.toW((a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2);
      if (lib.SZ_Zwischenwand) rooms.add('SZ_Zwischenwand', new THREE.Matrix4().compose(V(cx, p.y, cz), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), p.rot), V(len / 6, 3.3 * p.sc / 3, 1.25)), 'raum_' + p.id);
      else merge.add(stoneBox(len, 3.3 * p.sc, 0.9), stoneDark, mtx(cx, p.y + 1.65 * p.sc, cz, p.rot)); }
  }

  // ================================================================ Große Pyramide: Tor mit Siegelstein, Sonnenscheiben, Einsturz, rotes Portal, Sonnenportal
  // Sonnentor aus „Sonnenfeuer“ (Clip „Open“ senkt es 5,6 m ab); ohne das Modell eine Steinplatte, die der Code absenkt
  const torHD = hatDG('Sonnentor'), gate = torHD ? null : spawnAnimated('SZ_Sonnentor'), gateSlab = torHD ? instantiate('DG_Sonnentor') : gate ? gate.root : new THREE.Mesh(stoneBox(G.door + 0.5, 5.4, 0.8), stoneDark), gateY = gate || torHD ? G.y : G.y + 2.7;
  { const [x, z] = G.toW(0, G.S / 2 + 0.1); gateSlab.position.set(x, gateY, z); gateSlab.rotation.y = G.rot; } group.add(gateSlab);
  const openGate = (on) => { const a = gate?.actions.Open; if (!a) return; if (on) { a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play(); } else { a.stop(); gate.mixer.update(0); } };
  const seal = instantiate('SG_Siegelstein'); { const [x, z] = G.toW(0, 32.4); seal.position.set(x, G.y + 0.08, z); seal.rotation.y = G.rot; seal.scale.setScalar(0.88); } group.add(seal);
  // Drei Sonnen über dem Tor: je erwecktem Sonnenstein leuchtet eine auf. Mit „Sonnenfeuer“ ist es das Sonnenzeichen (die
  // Sonnen glimmen nur, bis alle erweckt sind) mit je einem Lichtkranz; ohne das Modell drei gezeichnete Scheiben
  const sign = lib.SZ_Sonnenzeichen ? instantiate('SZ_Sonnenzeichen') : null, signMats = [];
  if (sign) { const [x, z] = G.toW(0, 34.42); sign.position.set(x, G.y + 4.05, z); sign.rotation.y = G.rot; group.add(sign);
    const own = new Map(); sign.traverse(o => { if (!o.isMesh || !o.material.emissive) return; let m = own.get(o.material); if (!m) { m = eigenesMat(o.material); own.set(o.material, m); m.userData.base = { c: m.color.clone(), e: m.emissive.clone() }; signMats.push(m); } o.material = m; }); }
  const signGlow = (k) => { for (const m of signMats) { m.color.copy(m.userData.base.c).multiplyScalar(0.35 + 0.65 * k); m.emissive.copy(m.userData.base.e).multiplyScalar(0.2 + 0.8 * k); } };
  const suns = [-1, 0, 1].map((k) => { const [x, z] = G.toW(k * 1.15, sign ? 34.9 : 34.45);
    const m = sign ? new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffd860, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0 }))
      : new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: 0x6a5a40, side: THREE.DoubleSide, fog: false }));
    m.position.set(x, G.y + 4.05, z); if (sign) m.scale.setScalar(1.7); else m.rotation.y = G.rot; group.add(m); return m; });
  const sunOn = (s, on) => { if (!s) return; if (s.isSprite) s.material.opacity = on ? 0.95 : 0; else s.material.color.set(on ? 0xffd860 : 0x6a5a40); };
  signGlow(0); const erwacht = torHD ? sonnentor(gateSlab, seal, suns, { leicht: DG.leicht }) : null;   // Auge, Goldlinien, Absenken in Rucken, Sand (tore.js)
  // Einsturz: Bodenplatte über dem Schacht (zwölf Kacheln fallen einzeln), unten das rote Portal, dazu das Sonnenportal
  const hole = G.hole, floorG = TEMPEL ? new THREE.Group() : instantiate('SG_Einsturzboden', { still: true }); floorG.position.set(hole.x, G.y + 0.03, hole.z); if (!TEMPEL) group.add(floorG);
  // Sonnentempel: Bausteine, Boden, Feuer; Decke, Barke, Lichtkegel und Sandfälle. Von außen sichtbar erst, wenn das Tor offen steht
  const zuHalle = () => !L.gateCol.off, inTempel = (cx, cy, cz) => Math.max(Math.abs(cx - G.x), Math.abs(cz - G.z)) < G.hi && cy > G.y - 1, HB = [G.x - 27, G.y, G.z - 27, G.x + 27, G.y + 12, G.z + 27];
  const nichtDa = (cx, cy, cz, B, b) => !inTempel(cx, cy, cz) && zuHalle() || sicht.drinnen(cx, cy, cz, B, b);
  const arena = TEMPEL ? baueArena(L, group, { hoehe: () => G.y, verdeckt: nichtDa, grenzen: DG.leicht ? [10, 22, 44] : [24, 60], hof: 0, sturzbild: (p, L, m, r0) => sternensturz(p, L, m, { r0, leicht: DG.leicht, klang: (k) => mineSfx('krach', k) }) }) : null;
  const halle = TEMPEL ? baueSonnenhalle(L.arenaBau, group, G.y + 0.03, { leicht: DG.leicht, sichtbar: (x, y, z) => !nichtDa(x, y, z, HB, 0), ton: MD.halle || [1, 1, 1] }) : null;
  const tiles = []; for (const m of [...floorG.children]) { const mv = m.userData.mov; if (!mv) continue; const pv = new THREE.Group(); pv.position.copy(mv.piv); m.position.sub(mv.piv); pv.add(m); floorG.add(pv); tiles.push({ g: pv, v: 0, w: (r() - 0.5) * 3, d: m.name.endsWith('Teil12') ? 0.05 : 0.15 + r() * 0.55, p0: mv.piv.clone() }); }
  const portal = instantiate('SG_Hoellenportal'); portal.position.set(hole.x, G.y - 15.62, hole.z); portal.visible = false; group.add(portal);
  const portalLight = new THREE.PointLight(0xff4a18, 0, 18, 1.4); portalLight.position.set(hole.x, G.y - 11, hole.z); group.add(portalLight);   // leuchtet den Schacht aus, die Halle nur schwach
  const sunPortal = instantiate('SG_Portal'); sunPortal.position.set(G.portal.x, G.y - 5.4, G.portal.z); sunPortal.rotation.y = G.portal.rot; sunPortal.visible = false; group.add(sunPortal);
  if (torHD) for (const m of sunPortal.children.filter(m => m.userData.mov && !/Teil0$|Sonne_1$/.test(m.name) && m.geometry.boundingBox?.max.y < 4.2)) m.visible = false;   // die flache Spirale weicht dem Schlund aus tore.js
  sunPortal.position.y = G.y; const sonnenAuf = aufstieg(sunPortal, { tiefe: 5.4, dauer: 3.4, rucke: 5, breite: 2.7, leicht: DG.leicht }), sonnenGlut = portalauftritt(sunPortal, { ort: new THREE.Vector3(0, 2.32, -0.05), bodenY: 2.32, r: 1.46, vor: 0.4, farben: [0x3a0e02, 0xff8a1c, 0xffe28a], leicht: DG.leicht }); sonnenAuf.zu();
  // Ankunft: rot glühender Durchgang hinter dem Start (aus der Mine kommt man hier heraus)
  { const A = L.arrival, y = H(A.x, A.z); fixed.add(A.n, M4(A.x, y - 0.05, A.z, A.rot), ck(A.x, A.z)); if (!feuerDa()) addGlow(A.x, y + 2.4, A.z, 0xff5a20, 1.2); srcL.push({ x: A.x, y: y + 2.4, z: A.z, c: 0xff5a20, k: 6 }); }

  // ================================================================ Sonnensteine: der Lichtkranz wächst beim Aufladen (Ladekreis und Lichtsäule sind Effekte)
  for (const q of L.relics) {
    const p = L.pyramids.find(y => y.id === q.pyr), y = p.y;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffc040, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.35 })); halo.position.set(q.x, y + 3.0, q.z); halo.scale.setScalar(2.2); group.add(halo);
    srcL.push({ x: q.x, y: y + 3.0, z: q.z, c: 0xffc040, k: 5 });
    relics.push({ q, halo, y, st: 0, p: 0 });
  }
  const ringe = sonnensteine(group, relics.map(o => ({ x: o.q.x, y: o.y + 3.0, z: o.q.z, boden: o.y })), { leicht: DG.leicht });   // Himmelsringe, Sonnenkranz, Säule (ziele.js)

  // ================================================================ Bausteine aus der Karte (Sonnengrab und Kiesel)
  const LIEGT = /_(Duene|Sandhaufen|Geroell|Knochen|Treibsand|Teppich|Sonnenkreis|Wuestenrose|Riesengerippe|Oase)$/;   // Flaches und Liegendes folgt dem Hang
  const spitzen = [], drucktafeln = [];
  for (const s2 of L.statics) {
    if (!lib[s2.n]) continue;
    const e = Math.min(footR(s2.n, s2.s) * 0.7, 4); let y = s2.y ?? low(s2.x, s2.z, e) + (s2.dy || 0);
    if (s2.y == null && /_(Fels\w+|Stalagmit|Bernstein|SaeuleBruch|Steinbloecke)$/.test(s2.n)) y = fest(s2.n, s2.x, s2.z, s2.rot || 0, s2.s, y);
    // Felswände am Hang so tief setzen, dass auch die talseitige Kante im Sand steht
    if (HD && s2.y == null && s2.n.endsWith('_Hoehlenwand')) { const c = Math.cos(s2.rot || 0), w = Math.sin(s2.rot || 0); y = Math.min(y, Math.max(y - 5, Math.min(...[-1, -0.5, 0, 0.5, 1].map(u => H(s2.x + (u * 5.4 * c + 1.7 * w) * s2.s, s2.z + (1.7 * c - u * 5.4 * w) * s2.s))) - 0.15)); }
    const m = s2.y == null && LIEGT.test(s2.n) ? onSlope(s2.x, s2.z, s2.rot || 0, s2.s, Math.min(e, 3), s2.dy || 0) : M4(s2.x, y, s2.z, s2.rot || 0, s2.s, s2.sy || 1, s2.rx || 0);
    if (s2.n === 'SG_Druckplatte' && HD) { const q = L.plates.find(p => Math.hypot(p.x - s2.x, p.z - s2.z) < 0.05); if (q) { drucktafeln.push({ x: q.x, z: q.z, rot: G.rot, seite: q.side, M: m.clone() }); continue; } }   // sinken beim Betreten ein (fallen.js)
    if (s2.n === 'SG_Speerfalle' && HD) { spitzen.push({ x: s2.x, z: s2.z, r: 1.1, M: m.clone() }); continue; }   // stoßen einzeln zu (fallen.js)
    if (s2.room === 'gross') hall.add(s2.n, m, 'halle'); else if (s2.room) rooms.add(s2.n, m, 'raum_' + s2.room); else if (s2.deko) deko.add(s2.n, m, `${cell(s2.x, 14)},${cell(s2.z, 14)}`); else fixed.add(s2.n, m, ck(s2.x, s2.z));
  }
  { const [f, k] = { sonnengrotte: [[1.0, 0.72, 0.34], 0.52], sternenhoehle: [[0.50, 0.68, 1.0], 0.50], sandsturm: [[1.0, 0.72, 0.38], 0.38], glutsand: [[1.0, 0.50, 0.22], 0.44] }[L.variant] || [[1.0, 0.84, 0.54], 0.42], innen = L.pyramids.filter(p => p !== G && DG.hallenlicht[p.art]).map(p => { const M = M4(p.x, p.y, p.z, p.rot, p.sc), [a, b] = DG.hallenlicht[p.art]; return { u: a.c.clone().applyMatrix4(M).toArray(), o: b.c.clone().applyMatrix4(M).toArray(), r: a.r * p.sc, r1: b.r * p.sc, k: 1.15 }; }),
    m = lichtschaechte([...L.statics.filter(o => o.n === 'SG_Lichtschacht').map(o => ({ u: [o.x, o.y, o.z], o: [o.x, o.y + 14.25 * o.s * o.sy, o.z], r: 2.3 * o.s, r1: 1.22 * o.s })), ...innen], f, k, MD.storm ? 90 : 260), w = sandwirbel(L.statics.filter(o => o.n === 'SG_Sandwirbel').map(o => ({ x: o.x, y: o.y ?? low(o.x, o.z, 0.7) + (o.dy || 0), z: o.z, s: o.s || 1 })), { sonnengrotte: [0.90, 0.62, 0.30], sternenhoehle: [0.62, 0.62, 0.88], sandsturm: [0.80, 0.54, 0.27], glutsand: [0.76, 0.40, 0.20] }[L.variant] || [0.90, 0.62, 0.30]); if (m) group.add(m); if (w) group.add(w); }
  const stoesser = speere(group, spitzen, { leicht: DG.leicht }), tafeln = druckplatten(group, drucktafeln, { leicht: DG.leicht });
  // Hallenböden: Schatten unter Möbeln und am Fuß der Wände, dazu Spuren nackter Füße im Staub (eigener Zufall)
  { const da = (x, z) => L.pyramids.find(p => { const [a, b] = p.toL(x, z); return Math.abs(a) < p.hi && Math.abs(b) < p.hi; }), S = new Spuren({ hoehe: (x, z) => { const p = da(x, z) || L.pyramids.reduce((a, b) => Math.hypot(a.x - x, a.z - z) - a.S / 2 < Math.hypot(b.x - x, b.z - z) - b.S / 2 ? a : b); return p.y + 0.04 * p.sc + 0.022; }, seed: L.seed ^ 0x2c91, ton: 0x6e4a34, kraft: 0.8, rand: 0, weit: 34, frei: (x, z) => !!da(x, z) && !L.col.resolve({ x, z }, 0.3) }), q = S.r;
    const OHNE = /Laeufer|Sonnenkreis|Sandfall|Sandhaufen|Wurzelhang|Sonnenscheibe|Knochen|Speerfalle|Lotus$|Druckplatte|Pfeilfalle|Papyrus/, dinge = L.statics.filter(o => o.y != null && !OHNE.test(o.n) && lib[o.n]).concat(L.chests.map(c => ({ n: 'DG_Truhe', x: c.x, z: c.z, rot: c.rot, s: 1 })));
    for (const o of dinge) { const p = da(o.x, o.z), B = lib[o.n]?.box; if (!p || !B || (o.y != null && o.y > p.y + 0.35)) continue; const k = o.s || 1, c = Math.cos(o.rot || 0), w = Math.sin(o.rot || 0), fuss = /Palme|Seelenwaage/.test(o.n) ? 0.45 : 0, mx = fuss ? 0 : (B.min.x + B.max.x) / 2 * k, mz = fuss ? 0 : (B.min.z + B.max.z) / 2 * k, hx = fuss || (B.max.x - B.min.x) / 2 * k * 0.92, hz = fuss || (B.max.z - B.min.z) / 2 * k * 0.92;
      S.schatten(o.x + mx * c + mz * w, o.z - mx * w + mz * c, o.rot || 0, hx, hz, 0.85, 0.3 + 0.12 * Math.min(2, hx + hz)); }
    for (const p of L.pyramids) { if (p === G && TEMPEL) continue; const h = p.hi - 0.12, E = [[-h, h], [h, h], [h, -h], [-h, -h]].map(e => p.toW(...e)); const b = 1.1 * p.sc ** 0.5, d = p.door / 2 + 0.1; S.kante(...E[0], ...p.toW(-d, h), b, 0.75); S.kante(...p.toW(d, h), ...E[1], b, 0.75); for (let i = 1; i < 4; i++) S.kante(...E[i], ...E[(i + 1) % 4], b, 0.75); for (let i = 0; i < (p === G ? 5 : 3); i++) { const [x, z] = p.toW((q() - 0.5) * p.hi, (q() - 0.3) * p.hi); S.laufe('barfuss', x, z, q() * 6.283, 5 + q() * 6); } }
    S.build(group); }
  // Halme, Büsche, Blüten und Kiesel als Instanzen: Tausende Stück kosten so kaum Grafikspeicher
  const kleinI = HD ? new Scatter(DG.leicht ? 46 : 60, 0, 'near', kleinstufen(DG.leicht)) : null; const B6 = new Float32Array(6); if (kleinI) kleinI.verdeckt = (cx, cy, cz, x, z, q, y) => { B6[0] = x - q; B6[1] = y - q; B6[2] = z - q; B6[3] = x + q; B6[4] = y + q; B6[5] = z + q; return verdeckt(cx, cy, cz, B6, 0); };
  for (const o of L.small) if (lib[o.n]) if (kleinI) kleinI.add(o.n, o.x, low(o.x, o.z, footR(o.n, o.s) * 0.5) - 0.02, o.z, o.rot, o.s); else deko.add(o.n, onSlope(o.x, o.z, o.rot, o.s, footR(o.n, o.s) * 0.7, -0.02), `${cell(o.x, 14)},${cell(o.z, 14)}`);
  // Ufer der Oase: Steine und Kies einzeln an der wirklichen Wasserlinie, dazwischen offener Strand; Schilf im flachen Wasser
  if (hatDG('Uferstein1')) {
    const ru = makeRng((L.seed ^ 0x51a7) >>> 0), linie = (a) => { let d = oasis.r * 0.5; while (d < oasis.r && HM(oasis.x + Math.cos(a) * d, oasis.z + Math.sin(a) * d) < oasenY) d += 0.12; return d; };
    const steht = (n, a, d, s, y) => { const x = oasis.x + Math.cos(a) * d, z = oasis.z + Math.sin(a) * d; fixed.add(n, y == null ? onSlope(x, z, Math.atan2(-Math.cos(a), -Math.sin(a)) + (ru() - 0.5) * 0.7 + (ru() < 0.5 ? Math.PI : 0), s, 0.5, -0.05) : M4(x, y, z, ru() * 6.283, s), `u${cell(x, 8)},${cell(z, 8)}`); };   // kleine Zellen: nur das nahe Ufer ist fein
    for (let a = ru() * 0.4, ende = a + 6.283, strand = 0; a < ende; ) { const d = linie(a), k = ru();
      if (strand > 0) { strand--; if (ru() < 0.5) steht('DG_Uferstein3', a, d + 0.3 + ru() * 0.7, 0.6 + ru() * 0.4); a += 1.7 / d; continue; }   // Strand: nur vereinzelt Kies
      const n = k < 0.36 ? 'DG_Uferstein1' : k < 0.66 ? 'DG_Uferstein2' : 'DG_Uferstein3', s = 0.7 + ru() * 0.5; steht(n, a, d + 0.05 + ru() * 0.35, s); a += (n === 'DG_Uferstein3' ? 1.3 : 2.0) * s / d; if (ru() < 0.16) strand = 2 + Math.floor(ru() * 2); }
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + ru() * 0.4; for (let j = 0, m = 2 + Math.floor(ru() * 2); j < m; j++) { const b = a + j * 0.11 + ru() * 0.04, d = linie(b); let e = d - 0.25; while (e > d - 2.2 && oasenY - HM(oasis.x + Math.cos(b) * e, oasis.z + Math.sin(b) * e) < 0.16) e -= 0.12; steht('DG_Schilfguertel', b, e - ru() * 0.3, 0.8 + ru() * 0.4, oasenY); } }
  }
  const stadt = baueStadt4(L, group, { verdeckt, leicht: DG.leicht, nacht: !!MD.night, see: oasenY });   // Oasenstadt (stadt4.js)
  merge.build(group);
  alsDecke(() => ceilB.build(group)); for (const b of [fixed, deko, rooms, hall, ...(kleinI ? [kleinI] : [])]) b.build(group);

  // ================================================================ Lichtkreise auf dem Sand unter Feuerschalen, Laternen und Lagerfeuern (lichthof.js), Kontaktschatten unter allem, was draußen steht
  lichthoefe(group, L.lights.filter(l => !l.pyr && (!l.abs || l.stadt && l.y < 5.4) && !l.wall && (l.stadt || l.y < 4.6) && !L.pyramids.some(p => { const [a, b] = p.toL(l.x, l.z); return Math.abs(a) < p.S / 2 && Math.abs(b) < p.S / 2; })).map(l => ({ x: l.x, z: l.z, r: l.fire ? 5.5 : 1.6 + 0.9 * (l.stadt ? l.y - L.stadt.y : l.y), c: typeof l.c === 'number' ? l.c : LC[l.c] ?? 0xffffff, k: l.fire ? 1.3 : Math.min(1.2, l.k), feuer: l.c === 'fire' || l.c === 'torch' }))
    .concat(L.statics.filter(o => /^SG_(Bernstein|Glutpilze)$/.test(o.n) && o.y == null).map(o => o.n === 'SG_Bernstein' ? { x: o.x, z: o.z, r: 1.1 + 1.4 * (o.s || 1), c: 0xff9a30, k: 0.75 } : { x: o.x, z: o.z, r: 1.5, c: 0xff5a24, k: 0.55 })), { hoehe: HM, kraft: MD.night ? 0.42 : MD.storm ? 0.3 : MD.glow > 1.1 ? 0.34 : 0.2 });
  { const S = new Spuren({ hoehe: HM, seed: L.seed ^ 0x99, ton: MD.night ? 0x5a5f92 : 0xa07c52, kraft: 0.85, rand: 0, weit: 45, frei: () => true });
    for (const o of L.statics) if (/Riesengerippe$/.test(o.n)) { const c = Math.cos(o.rot || 0), w = Math.sin(o.rot || 0), fl = (mx, mz, hx, hz, k, rd) => S.schatten(o.x + mx * c + mz * w, o.z - mx * w + mz * c, o.rot || 0, hx, hz, k, rd); fl(1.4, 0, 6.6, 1.5, 0.5, 1.1); fl(-8.8, -0.3, 1.5, 0.75, 0.85, 0.5); }   // Schädel satt, unter den Rippen nur ein Hauch
    for (const o of L.statics) { const B = lib[o.n]?.box; if (!B || !WIRFT.test(o.n) || o.y != null && !o.ort || o.hang) continue; const k = o.s || 1, c = Math.cos(o.rot || 0), w = Math.sin(o.rot || 0), fuss = /Saguaro|Drachenbaum/.test(o.n) ? 0.42 : 0, mx = fuss ? 0 : (B.min.x + B.max.x) / 2 * k, mz = fuss ? 0 : (B.min.z + B.max.z) / 2 * k, hx = fuss || (B.max.x - B.min.x) / 2 * k * 0.86, hz = fuss || (B.max.z - B.min.z) / 2 * k * 0.86; if (Math.max(hx, hz) < (/Wuestenschiff|FelsGross/.test(o.n) ? 6 : 3.6)) S.schatten(o.x + mx * c + mz * w, o.z - mx * w + mz * c, o.rot || 0, hx, hz, 0.9 * Math.min(1, 0.25 + 0.75 * B.max.y * k), 0.3 + 0.1 * Math.min(3, hx + hz), B.max.y * k); }
    // Felswände, Säulen und große Felsen: Schatten entlang ihres Umrisses (umriss.js), sonst scheinen sie über dem Sand zu hängen
    for (const o of L.statics) { const U = /^SG_(Hoehlenwand|Felssaeule|Felsnadel|Felsbogen)$/.test(o.n) && (o.y == null || o.n === 'SG_Felssaeule') && UMRISS[o.n]; if (!U) continue; const k = o.s || 1, c = Math.cos(o.rot || 0), w = Math.sin(o.rot || 0);
      for (const q of U[1]) { const r = q.at(-1) * k; if (r < 0.45) continue; const [ax, az, bx, bz] = q.length === 3 ? [q[0], q[1], q[0], q[1]] : q, l = Math.hypot(bx - ax, bz - az) * k, n = l < 0.2 ? 1 : Math.ceil(l / (r * 1.5)) + 1;
        for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5, lx = (ax + (bx - ax) * t) * k, lz = (az + (bz - az) * t) * k; S.schatten(o.x + lx * c + lz * w, o.z - lx * w + lz * c, 0, r * 1.1, r * 1.1, 0.8, 0.6 + 0.3 * r, U[0] * k * 0.5); } } }
    if (stadt) for (const q of L.stadtfuss) S.schatten(q.x, q.z, q.rot, q.hx, q.hz, 0.9, 0.9);   // Häuser und Mauern der Stadt
    S.build(group); }

  // ================================================================ Leuchtpunkte und Lichter
  for (const l of L.lights) { const y = l.abs ? l.y : H(l.x, l.z) + l.y, c = typeof l.c === 'number' ? l.c : LC[l.c] ?? 0xffffff; if (!(l.fire && L.fires.some(f => Math.hypot(f.x - l.x, f.z - l.z) < 1))) { const f = feuerDa() && (l.fire || l.c === 'fire'); addGlow(l.x, y - (f ? 0.6 : 0), l.z, c, Math.min(1.4, l.glanz ?? l.k) * (f ? 0.4 : 1)); }   // im gerechneten Feuer nur ein sanfter Schein, keine Lichtkugel
    if (!l.fire && !l.pyr) srcL.push({ x: l.x, y, z: l.z, c, k: 6 * l.k }); if (l.fire && !L.fires.some(f => Math.hypot(f.x - l.x, f.z - l.z) < 1)) srcL.push({ x: l.x, y: y + 0.3, z: l.z, c, k: 7 * l.k }); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(glowCol, 3));
  const glows = new THREE.Points(gg, new THREE.PointsMaterial({ size: 1.3, map: GLOW, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); group.add(glows);
  const pool = []; for (let i = 0; i < (Q >= 1 ? 5 : 3); i++) { const pl = new THREE.PointLight(0xffa850, 0, 13, 1.5); group.add(pl); pool.push(pl); }
  const hand = MD.night || MD.storm ? new THREE.PointLight(0xffd8b0, MD.night ? 2.4 : 1.6, 11, 1.3) : null; if (hand) group.add(hand);
  const fireLight = new THREE.PointLight(LC.fire, 0, 14, 1.4);   // nachts goldener, sonst wird blauer Sand im Feuerschein rosa
  group.add(fireLight);
  const fires = L.fires.map(f => ({ ...f, y: H(f.x, f.z) }));
  for (const f of fires) addGlow(f.x, f.y + 0.5, f.z, 0xff9a40, 0.7);   // das Lagerfeuer selbst ist ein Baustein

  scene.fog.horizont = new Horizont((x, z) => { const h = HM(x, z); return h > ceilY(x, z) - 2 ? -1e3 : h; }, FELD4.m, 128, sicht.innen);   // am Kartenrand taucht der Sand durch die Decke: Dort sieht man ihn nicht mehr
  const nebel0 = [scene.fog.near, scene.fog.far]; let gateK = 0, holeT = -1, bebenT = 0, assignT = 0, emitAcc = 0;
  const tmp = V(), sealY = seal.position.y;
  const resetAll = () => {
    gateK = 0; openGate(false); erwacht?.zu(); gateSlab.position.y = gateY; gateSlab.visible = true; seal.position.y = sealY; seal.visible = true; for (const s of suns) sunOn(s, false); signGlow(0);
    for (const o of relics) { o.st = 0; o.p = 0; o.halo.material.opacity = 0.35; } ringe.zu(); stoesser.zu(); tafeln.zu();
    holeT = -1; arena?.heil(); floorG.visible = true; for (const l of tiles) { l.g.visible = true; l.g.position.copy(l.p0); l.g.rotation.set(0, 0, 0); l.v = 0; }
    portal.visible = false; portalLight.intensity = 0; sonnenAuf.zu(); sonnenGlut.zu(); sunPortal.visible = false; for (const c of G.portal.pfosten) c.off = true;
  };

  const hoehle = L.grotte && hoehleDa() ? new Hoehle(L, { group, scene, mood, feuer: fireLight, tor: new THREE.Color(MD.fog[0]).lerp(new THREE.Color(0xffffff), 0.2) }) : null;
  return {
    sperre: (x, y, z, B, b) => unterTage(L.grotte, hoehle, B, b) || sicht.figur(x, y, z, B, b),
    group, hoehle, nebelBasis: hoehle?.basis || null, fog: scene.fog, background: scene.background, sunDir: null, sunOccluders: [], foliage: 0,
    dispose() { disposeGroup(group); },
    reset: resetAll,
    trapFx(ev) { tafeln.los(ev.x, ev.z); },
    onObj(ev) {
      if (ev.k === 'w4relikt') { const o = relics[ev.i]; if (!o) return; if (ev.st === 1) { o.st = 1; o.p = ev.p ?? 0; ringe.laden(ev.i, o.p); } else if (ev.st === 2 && o.st !== 2) { o.st = 2; o.p = 1; o.burst = 1; ringe.wecken(ev.i); sunOn(suns[(ev.n || 1) - 1], true); } return; }
      if (ev.k === 'w4tor') { arena?.bruchreif(); gateK = 0.001; openGate(true); erwacht?.auf(); for (const s of suns) sunOn(s, true); signGlow(1); if (!erwacht) sfx('explode'); return; }
      if (ev.k === 'w4beben') { arena?.beben(1.7); bebenT = 1.7; return; }
      if (ev.k === 'w4einsturz') { holeT = 0; arena?.einsturz(); portal.visible = true; sunPortal.visible = true; return; }
    },
    update(dt, t, camPos, fx, andere) {
      hoehle?.vor(); FROST.value = 0; FOLIAGE.value = 0; WIND.value = t * (MD.storm ? 2.2 : 1); RFT.value = t * (MD.storm ? 1.4 : 1);
      mood.wetter?.lichter(pool); mood.update(dt, t, camPos);
      // Im Tempel gilt das eigene Licht der Halle: Sonne, Himmelsschein und Nebel der Höhle treten am Tor weich zurück
      if (halle) { const m = Math.max(Math.abs(camPos.x - G.x), camPos.z - G.z, G.z - camPos.z), k = Math.max(0, Math.min(1, (28.5 - m) / 4)), w = k * k * (3 - 2 * k); arena.update(dt, t, camPos); arena.sturzlauf(dt, t, fx); halle.update(dt, t, camPos); arena.gruppe.visible = halle.gruppe.visible;
        WELTLICHT.value = 0.25 + 0.75 * w; mood.hemi.intensity = MD.hemi[2] * (1 - 0.42 * w); mood.sun.intensity = MD.sun[1] * (1 - 0.72 * w); const f = 1 + 3 * w; scene.fog.near = nebel0[0] * f; scene.fog.far = nebel0[1] * f; }
      stadt?.update(dt, t, camPos, fx); waterMat.uniforms.t.value = t; see?.update(dt, t, camPos, fx); fische?.update(dt, t, camPos); if (gate) gate.mixer.update(dt); glows.material.size = 1.3 + Math.sin(t * 5) * 0.05;
      for (const d of deco) if (d.isPoints) d.material.opacity = 0.75 + Math.sin(t * 0.7) * 0.2;
      // Sonnensteine: der Lichtkranz wächst beim Aufladen; erweckt sprüht er Funken
      for (const o of relics) { const k = o.st === 2 ? 1 : o.p; o.halo.material.opacity = 0.35 + k * 0.15; o.halo.scale.setScalar(2.2 + k * 1.6);
        } ringe.update(dt, t, camPos, fx); stoesser.update(dt, t, camPos, fx, andere); tafeln.update(dt, camPos, fx);
      // Tor der großen Pyramide und Siegelstein sinken in den Boden
      erwacht?.update(dt, t, fx); if (!erwacht && gateK > 0 && gateK < 1) { gateK = Math.min(1, gateK + dt * 0.35); if (torHD) { const q = Math.min(1, gateK * 3) * (1 - gateK); gateSlab.position.y = gateY - torweg(gateK); const [x, z] = G.toW(Math.sin(t * 61) * 0.014 * q, G.S / 2 + 0.1); gateSlab.position.x = x; gateSlab.position.z = z; } else if (!gate) gateSlab.position.y = gateY - gateK * 5.6; seal.position.y = sealY - gateK * 3.8; if (fx && Math.random() < dt * 30) { const [x, z] = G.toW((Math.random() - 0.5) * G.door, G.S / 2 + 1.5); fx.emit(tmp.set(x, G.y + 0.3, z), 2, 0xd8b880, { speed: 1.5, life: 0.9, gravity: 2 }); } if (gateK >= 1) { gateSlab.visible = false; seal.visible = false; } }
      if (bebenT > 0) { bebenT -= dt; if (fx && Math.random() < 0.7) { const a = Math.random() * 6.283, d = hole.r * (0.3 + 0.75 * Math.random()); fx.emit(tmp.set(hole.x + Math.cos(a) * d, G.y + 0.1, hole.z + Math.sin(a) * d), 2, 0xe0b878, { speed: 1.6, life: 0.8, gravity: 3 }); } }
      // Einsturz: die zwölf Kacheln kippen und fallen, das Portal glüht auf, das Sonnenportal steigt aus dem Boden
      if (holeT >= 0) { holeT += dt; for (const l of tiles) { if (!l.g.visible || holeT < l.d) continue; l.v -= 9.8 * dt; l.g.position.y += l.v * dt; l.g.rotation.x += dt * l.w; l.g.rotation.z += dt * l.w * 0.6; if (l.g.position.y < -15) l.g.visible = false; }
        if (fx && holeT < 1.6 && Math.random() < 0.8) { const a = Math.random() * 6.283; fx.emit(tmp.set(hole.x + Math.cos(a) * hole.r, G.y + 0.2, hole.z + Math.sin(a) * hole.r), 3, 0xd0b080, { speed: 2, life: 1, gravity: 4 }); }
        portalLight.intensity = Math.min(1, holeT * 0.5) * (9 + Math.sin(t * 6) * 1.5);
        if (holeT > 1.5) { for (const c of G.portal.pfosten) c.off = false; sonnenAuf.auf(); sonnenAuf.update(dt, t, fx); if (sonnenAuf.k >= 1) sonnenGlut.auf(); sonnenGlut.update(dt, t, fx); } }
      // Lagerfeuer: Licht und Glut
      let bf = null, bd = 1e9; for (const f of fires) { const dd = Math.hypot(f.x - camPos.x, f.z - camPos.z); if (dd < bd) { bd = dd; bf = f; } }
      if (bf && bd < 45) { fireLight.position.set(bf.x, bf.y + 1.3, bf.z); fireLight.intensity = 14 + Math.sin(t * 11) * 3 + Math.sin(t * 23) * 2; if (fx) { emitAcc += dt * 18; while (emitAcc > 1) { emitAcc--; fx.emit(tmp.set(bf.x + (Math.random() - 0.5) * 0.4, bf.y + 0.5, bf.z + (Math.random() - 0.5) * 0.4), 1, Math.random() < 0.5 ? 0xff7a20 : 0xffc040, { speed: 0.6, life: 0.8, gravity: -2.4, spread: 0.6 }); } } } else fireLight.intensity = 0;
      // Punktlichter wandern zu den nahen Lichtquellen
      assignT -= dt; if (assignT <= 0) { assignT = 0.4; const near = srcL.map(s => [s, (s.x - camPos.x) ** 2 + (s.z - camPos.z) ** 2]).sort((a, b) => a[1] - b[1]);
        pool.forEach((pl, i) => { const s = near[i]?.[0]; if (!s || near[i][1] > 34 * 34) { pl.userData.s = null; pl.intensity = 0; return; } pl.userData.s = s; pl.color.set(s.c); pl.position.set(s.x, s.y, s.z); }); }
      for (const pl of pool) { const s = pl.userData.s; if (s) pl.intensity = s.k * MD.lights * (0.9 + Math.sin(t * 9 + s.x) * 0.06); }
      if (hand) hand.position.set(camPos.x, camPos.y + 0.4, camPos.z);
      hoehle?.nach(dt, t, camPos);
    },
  };
}
