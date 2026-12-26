// Das Magierschloss (Hub): große Bibliothek unter der Sternenkuppel, zwei Treppen zur Empore, dahinter zwölf eigene Räume auf zwei Stockwerken.
// Grundriss, Möbel und Kollision stehen in schlossplan.js, Bausätze unter assets/schloss (tools/schloss). Hier wird daraus gebaut, beleuchtet und bewegt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { feuer, feuerMesh } from './feuer.js';
import { still } from './scenegraph.js';
import { lib, creatures, StaticBatch } from './assets.js';
import { Spuren } from './spuren.js';
import { GLOW } from './fx.js';
import { makeRng } from './rng.js';
import { LEVELS } from './progress.js';
import { nimmLuft } from './luft.js';
import { fensterStoff } from './himmel.js';
import { makeNightSky, MOON_DIR } from './hubsky.js';
import { RFT } from './rfmove.js';
import { MO, fernstufen, teile as moTeile, lichter, gruppe, macheLeitern, macheTor } from './mondschloss.js';
import { zauberbilder } from './zauberbilder.js';
import { makeTier, oben } from './lebenswelt.js';
import { macheGlobus } from './globus.js';
import { macheBesensaal } from './besensaal.js';
import { raumstoff, istRaumstoff, falteFarbe, gitterAus, belichte, teile, sichtbareRaeume, hinterWand, FLACKER } from './schlossraum.js';
import { macheTueren } from './schlosstueren.js';
import { schilderbogen } from './schlossschilder.js';
import { museumBau, macheMuseum } from './museum.js';
import { macheSpiegel } from './spiegel.js';
import { macheSchlossdinge } from './schlossdinge.js';
import { REGT } from './schlossregung.js';
import { macheLeute } from './schlossleute.js';
import { macheTrophaeen } from './trophaeen.js';
import { macheKarte } from './schlosskarte.js';
import { FEST } from './festzeit.js';
import { schmuecke } from './winterfest.js';
import { A, SEG, EC, OG, WANDH, KUPPEL, GEL, WAND, TR, RAUM, RAUMLISTE, TUEREN, FELD_EG, FELD_OG, BUEHNEN, zurMitte, pol, inWelt, makeHubLayout } from './schlossplan.js';

export { makeHubLayout };
const PI = Math.PI, G = PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
export const lage = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), typeof s === 'number' ? V(s, s, s) : Array.isArray(s) ? V(...s) : s);
const KIT = /^(HB|SB|SM|SD|TP|WI|UE|KA)_/, FEHLT = new Set(), fehlt = (n) => { if (!FEHLT.has(n)) { FEHLT.add(n); console.warn('Baustein fehlt:', n); } };

export async function ladeSchloss(loadKit, leicht) {
  await Promise.all(['hb', 'sb', 'sm', 'sd', 'tp', 'ue', 'ka', ...(FEST ? ['wi'] : [])].map(async (n) => { const u = `assets/schloss/${n}`; await loadKit(u + (leicht ? '_mobil' : '') + '.glb').catch(e => console.warn('Bausatz fehlt:', n, e.message)); await fernstufen(u + (leicht && /^(tp|sm|wi|hb|sb|sd|ka)$/.test(n) ? '_mobil' : '') + '_fern.bin').catch(e => console.warn('Fernstufen fehlen, alles bleibt fein:', n, e)); }));
  for (const n in lib) if (KIT.test(n) && lib[n + '_fern']) for (const p of lib[n].parts) { const f = lib[n + '_fern'].parts.find(q => q.mat === p.mat)?.geo; if (f) p.stufen = [f, f]; }   // Tanne, Girlande (PC): nah aus einzelnen Nadeln, ab der ersten Grenze aus Wedeln
  const stoffe = new Set(); for (const [n, e] of Object.entries(lib)) if (KIT.test(n)) for (const p of e.parts) stoffe.add(p.mat);   // jeder Stoff einmal: alle Bausteine eines Kits teilen sich ihn
  for (const m of stoffe) { if (!m.emissiveMap) m.emissive.set(0); else m.emissiveIntensity = 1; if (m.normalMap) m.normalScale.set(1.6, 1.6 * Math.sign(m.normalScale.y || 1)); }
}

// ---- Licht je Raum: Grundhelligkeit von oben und unten, Farbe der Lampen, Kraft
const WARM = [1.0, 0.70, 0.40], GOLD = [1.0, 0.76, 0.46], FEUER = [1.0, 0.50, 0.20], MOND = [0.44, 0.58, 1.0];
const LICHT = {
  halle: { oben: [0.30, 0.30, 0.40], unten: [0.30, 0.235, 0.19], lampe: GOLD, k: 1 },
  laden: { oben: [0.27, 0.23, 0.31], unten: [0.24, 0.18, 0.17], lampe: WARM, k: 1.05 }, stab: { oben: [0.27, 0.25, 0.20], unten: [0.24, 0.19, 0.14], lampe: WARM, k: 1.05 },
  kostuem: { oben: [0.33, 0.27, 0.26], unten: [0.29, 0.22, 0.19], lampe: GOLD, k: 1.1 }, salon: { oben: [0.23, 0.17, 0.14], unten: [0.23, 0.16, 0.12], lampe: WARM, k: 0.85 },
  ruhm: { oben: [0.32, 0.28, 0.21], unten: [0.30, 0.24, 0.16], lampe: GOLD, k: 1.15 }, museum: { oben: [0.20, 0.22, 0.29], unten: [0.18, 0.17, 0.18], lampe: GOLD, k: 1.0 },
  flur: { oben: [0.25, 0.21, 0.20], unten: [0.25, 0.19, 0.15], lampe: WARM, k: 0.95 }, zimmer: { oben: [0.25, 0.21, 0.20], unten: [0.25, 0.19, 0.15], lampe: WARM, k: 0.95 },
  sternwarte: { oben: [0.20, 0.25, 0.42], unten: [0.17, 0.17, 0.22], lampe: WARM, k: 0.75 }, garten: { oben: [0.27, 0.35, 0.42], unten: [0.21, 0.25, 0.17], lampe: GOLD, k: 0.85 },
  besen: { oben: [0.25, 0.27, 0.33], unten: [0.24, 0.20, 0.17], lampe: GOLD, k: 1.05 },
  uebung: { oben: [0.26, 0.26, 0.27], unten: [0.26, 0.205, 0.155], lampe: GOLD, k: 1.0 },
};
for (const q of Object.values(LICHT)) { q.oben = q.oben.map(x => x * 1.28); q.unten = q.unten.map(x => x * 1.30); q.k *= 1.16; }
export const lichtVon = (id) => LICHT[id.startsWith('zimmer') ? 'zimmer' : id];

// ---- Ein Raum: eigene Gruppe, eigenes Netzbündel, eigene Lampen
const TON = new Map();
function getoent(geo, ton) {
  const k = geo.uuid + '|' + ton; let g = TON.get(k); if (g) return g; const c = new THREE.Color(ton), n = geo.attributes.position.count, F = new Float32Array(n * 3); for (let i = 0; i < n; i++) { F[i * 3] = c.r; F[i * 3 + 1] = c.g; F[i * 3 + 2] = c.b; }
  g = new THREE.BufferGeometry(); g.setIndex(geo.index); for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]); g.setAttribute('color', new THREE.BufferAttribute(F, 3)); g.boundingBox = geo.boundingBox; g.userData = { shared: true, fern: geo.userData.fern, weit: geo.userData.weit }; TON.set(k, g); return g;
}
const FEIN = new Map(), fein = (geo, kante) => { const k = geo.uuid + kante; if (!FEIN.has(k)) FEIN.set(k, teile(geo, kante)); return FEIN.get(k); };
const FLACH = /^(SB_(Parkett|Fliesen|Platten|Tapete_T|Laibung\d)|HB_(Boden|Medaillon|Wand_T))$/;
// Leuchtende Stücke der Sammlung: Stelle des Lichts, Kraft, Farbe
const LEUCHT = { SD_Lampe_Glut: [[0, 0.20, 0.10], 0.85, [1.0, 0.52, 0.22]], SD_Lampe_Stern: [[0, 0.26, 0.12], 0.80, [1.0, 0.82, 0.42]], SD_Lampe_Pilz: [[0, 0.16, 0.12], 0.80, [1.0, 0.66, 0.36]], SD_Lampe_Mond: [[0, 0.22, 0.12], 0.85, [0.62, 0.74, 1.0]], SD_Lichterkette: [[0, -0.25, 0.35], 0.7, [1.0, 0.80, 0.52]] };
export class Raumbau {
  constructor(r, group) {
    this.r = r; this.id = r.id; this.g = still(new THREE.Group()); this.g.name = 'raum_' + r.id; group.add(this.g); this.licht = lichtVon(r.id);
    this.batch = new StaticBatch({ cell: 1.5, roh: true, jeStoff: true, verdeckt: hinterWand(r.id), ...(MO.leicht ? { stufen: [6, 10] } : { stufen: [9, 15] }) }); this.lampen = []; this.glanz = []; this.flammen = []; this.funken = []; this.steht = []; this.scheiben = []; this.schilder = []; this.zeit = 0;
  }
  // Lage im Raummaß → Weltlage
  M(x, y, z, ry = 0, s = 1) { const [wx, wz] = inWelt(this.r, x, z); return lage(wx, this.r.y + y, wz, this.r.ry + ry, s); }
  P(x, y, z) { const [wx, wz] = inWelt(this.r, x, z); return V(wx, this.r.y + y, wz); }
  // Baustein mit Weltlage setzen
  setz(name, m, ton = null, wahl = null) {
    const e = lib[name]; if (!e) return fehlt(name); const eigen = KIT.test(name), L = name.startsWith('MO_') ? moTeile(name.slice(3), ton) : e.parts;
    for (const p of L) { if (wahl && !wahl(p)) continue; globalThis.RW_STAT?.(this.id, name, p.geo); if (p.mov) { this.batch.addGeo(p.geo, p.mat, m, '', p.stufen); continue; } let geo = p.geo; if (FLACH.test(name)) geo = fein(geo, 0.62); if (eigen && ton != null) geo = getoent(geo, ton); this.batch.addGeo(geo, raumstoff(p.mat, eigen), m, '', p.stufen); }
  }
  geo(geo, mat, m = new THREE.Matrix4()) { this.batch.addGeo(geo, raumstoff(mat), m); }
  lampe(p, k, o = {}) { this.lampen.push({ x: p.x, y: p.y, z: p.z, c: o.c || this.licht.lampe, k: k * (o.roh ? 1 : this.licht.k), r: o.r ?? 0.55, w2: (o.weit ?? 9) ** 2, feuer: o.feuer ?? 0.12, wichtig: k }); }
  schein(p, g = 0.5) { this.glanz.push([p, g]); }
  // Möbel im Raummaß: Name, x, z, Drehung, { s Maßstab, y Höhe, ton Farbe }
  moebel(name, x, z, ry = 0, o = {}) {
    const s = o.s ?? 1, e = lib[name]; if (!e) return fehlt(name); let y = o.y ?? 0; const sy = Array.isArray(s) ? s[1] : s, b = e.box;
    if (/Teppich/.test(name)) y += 0.012; else if (y === 0 && b.min.y < -0.008 && b.min.y > -0.08) y -= b.min.y * sy;
    const hallenboden = this.id === 'halle' && y > 4 ? 0 : 0, m = this.M(x, y + hallenboden, z, ry, s); const regt = REGT[name]; this.setz(name, m, o.ton ?? null, regt ? (p) => (!o.wahl || o.wahl(p)) && regt(p) : o.wahl); if (regt) (this.regt ||= []).push({ name, m });   // bewegliche Teile übernimmt schlossregung.js
    if (!/_T$|Teppich|Kordel|Bannkreis/.test(name) && (y < 0.1 || Math.abs(y - OG) < 0.1 && this.id === 'halle')) this.steht.push([b, m, /Table|Tisch|Theke|Bench|Stool|Chair|Sessel|Workbench|tisch|Podest|Sofa/.test(name), /Pflanze|Candel|CandleStickStand|Rund|Globus|Podest|sockel|Fuss|Orrery|Puppe|Korb|Barrel|Stool/.test(name)]);
    if (name.startsWith('MO_')) { const L = lichter(name.slice(3)); if (L.length) { const mid = V(); for (const l of L) { const q = V(...l).applyMatrix4(m); mid.add(q); this.schein(q, 0.34); } mid.multiplyScalar(1 / L.length); if (name !== 'MO_Kamin') this.lampe(mid.add(V(0, 0.05, 0)), 0.42 * L.length ** 0.7, { r: 0.35, weit: 4.5, feuer: 0.5 }); } }
    const G = LEUCHT[name]; if (G) this.lampe(V(...G[0]).applyMatrix4(m), G[1], { c: G[2], r: 0.3, weit: 4.5, feuer: 0.1 }); if (name === 'SD_Lichterkette') for (let i = 1; i < 36; i += 2) { const s = Math.abs(Math.sin(PI * i / 12)); this.schein(V(-1.15 + 2.3 * i / 36, -0.22 * s ** 0.8 - 0.045, 0.035 + 0.02 * s).applyMatrix4(m), 0.15); }
    return m;
  }
  wandlampe(m) { this.setz('SM_Wandlampe', m); const p = V(0, 0.10, 0.23).applyMatrix4(m); this.lampe(V(0, 0.12, 0.34).applyMatrix4(m), 1.9, { r: 0.5, weit: 7 }); this.schein(p, 0.62); }
  haengelampe(x, z, decke, k = 5.2) { const y = Math.min(decke - 1.10, 3.1), m = this.M(x, y, z); this.setz('SM_Haengelampe', m); if (decke - 1.10 > y + 0.02) this.batch.addGeo(STANGE, raumstoff(MESSING), this.M(x, y + 1.08, z, 0, [1, decke - y - 1.08, 1]));
    const c = V(0, 0.22, 0).applyMatrix4(m); this.lampe(c, k, { r: 0.8, weit: 11 }); for (let i = 0; i < 6; i++) this.schein(V(Math.cos(i * PI / 3) * 0.48, 0.22, Math.sin(i * PI / 3) * 0.48).applyMatrix4(m), 0.42); }
  // Fensterscheibe hinter dem Maßwerk; das Mondlicht fällt als sanfte Lampe herein
  scheibe(m, w, h, y, tief) { this.scheiben.push([m.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, -tief)), w, h]); this.lampe(V(0, y, 0.55).applyMatrix4(m), 0.62 * w * h / 3, { c: MOND, r: 1.2, weit: 7, feuer: 0, roh: true }); }
  feuerstelle(m, y, z, b, h, s = 1) { const p = V(0, y, z).applyMatrix4(m), q = V(1, 0, 0).transformDirection(m), quer = Math.abs(q.x) > 0.5; this.flammen.push(...feuer({ x: p.x, y: p.y, z: p.z, bx: quer ? b : b * 0.45, bz: quer ? b * 0.45 : b, h, funken: 6 })); this.lampe(V(0, y + 0.45, z + 0.75).applyMatrix4(m), 5.5 * s, { c: FEUER, r: 0.7, weit: 11, feuer: 1 }); this.schein(V(0, y + 0.35, z + 0.1).applyMatrix4(m), 2.0 * s); this.funken.push([V(0, y + 0.4, z).applyMatrix4(m), s]); }

  // ---- Wände aus dem Feldcode, Boden, Decke, Lampen, Möbel
  waende() {
    const r = this.r, h = r.b / 2;
    this.wandlage = { tuer: this.M(0, 0, 0, PI), hinten: this.M(0, 0, -r.t), links: this.M(-h, 0, -r.t / 2, PI / 2), rechts: this.M(h, 0, -r.t / 2, -PI / 2) };
    for (const [wand, W] of Object.entries(this.wandlage)) this.feldwand(W, wand === 'tuer' || wand === 'hinten' ? r.b : r.t, r.wand[wand]);
  }
  // Ein Wandstück der Länge L aus Feldern (Code siehe schlossplan.js), W: Lage seiner Mitte am Boden
  feldwand(W, L, code, ecke = true) {
    if (!code) return; const r = this.r, hoch = r.h - 4, BREIT = { T: 2, W: 4, h: 1, F: 2, f: 3, D: 3, d: 2, '-': 2 }, f = L / [...code].reduce((a, c) => a + BREIT[c], 0); let x = -L / 2;
    const an = (n, X, s = 1, ton = null, y = 0, sy = 1) => { const m = W.clone().multiply(lage(X, y, 0, 0, [s, sy, 1])); this.setz('SB_' + n, m, ton); return m; };
    if (ecke) this.setz('SB_Ecke', W.clone().multiply(lage(-L / 2, 0, 0)));
    [...code].forEach((c, i) => {
      const b = BREIT[c] * f, X = x + b / 2; x += b; if (c === '-') return; const T = r.tapete;
      if (c === 'T' || c === 'h') { const s = b / 2; an('Sockel', X, s); an('Tapete_T', X, s, T); an('Gesims', X, s); }
      else if (c === 'W') for (const q of [-1, 1]) { const s = b / 4, x2 = X + q * s; an('Sockel', x2, s); an('Tapete_T', x2, s, T); an('Gesims', x2, s); }
      else if (c === 'F') { an('Sockel', X, f); const m = an('Fenster2', X, f); an('Fenster2_T', X, f, T); an('Gesims', X, f); this.scheibe(m, 1.42, 2.16, 2.32, 0.255); }
      else if (c === 'f') { const m = an('Fenster3', X, f); an('Fenster3_T', X, f, T); an('Gesims3', X, f); this.scheibe(m, 2.5, 3.05, 1.98, 0.545); }
      else if (c === 'D') { an('Tuerwand3', X, f); an('Tuerwand3_T', X, f, T); an('Gesims3', X, f); }
      else if (c === 'd') { an('Tuerwand2', X, f); an('Tuerwand2_T', X, f, T); an('Gesims', X, f); }
      if (hoch > 0.05) this.oberwand(W, X, b, 3.62, r.h - 0.38);
      if (i < code.length - 1) an('Pfosten', x, 1);
    });
  }
  // Tapete von y0 bis y1 und das Gesims darüber (hohe Räume, Sturz über den Bühnen)
  oberwand(W, X, b, y0, y1) { const sy = (y1 - y0) / 2.45; this.setz('SB_Tapete_T', W.clone().multiply(lage(X, y0 - 1.22 * sy, 0, 0, [b / 2, sy, 1])), this.r.tapete); this.setz('SB_Gesims', W.clone().multiply(lage(X, this.r.h - 4, 0, 0, [b / 2, 1, 1]))); }
  bodenDecke() {
    const r = this.r, nx = Math.max(1, Math.round(r.b / 2)), nz = Math.max(1, Math.round(r.t / 2)), sx = r.b / nx / 2, sz = r.t / nz / 2;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -r.b / 2 + (i + 0.5) * r.b / nx, z = -(j + 0.5) * r.t / nz; this.setz('SB_' + r.boden, this.M(x, 0, z, 0, [sx, 1, sz])); if (r.decke === 'Decke' || r.decke === 'Balkendecke') this.setz('SB_' + r.decke, this.M(x, r.h, z, 0, [sx, 1, sz])); if (r.decke === 'Balkendecke') for (const p of hinterlage()) this.batch.addGeo(p.geo, raumstoff(p.mat, true), this.M(x + 0.03, r.h + 0.012, z - 0.03, 0, [sx, 1, sz])); }
  }
  einrichten() {
    const r = this.r; for (const [n, x, z, ry, o] of r.moebel) { const m = this.moebel(n, x, z, ry, o); if (n === 'MO_Kamin') { if (lib.MO_Kaminfeuer) { this.setz('MO_Kaminfeuer', m, null, p => !p.mat.userData.feuer); for (const p of lib.MO_Kaminfeuer.parts) if (p.mat.userData.feuer) { const f = new THREE.Mesh(p.geo.clone(), p.mat); f.geometry.userData = {}; f.matrixAutoUpdate = false; f.matrix.copy(m); f.frustumCulled = false; f.renderOrder = 2; f.name = 'feuer'; this.g.add(f); this.feuernetz = f; } } this.lampe(V(0, 1.15, 0.85).applyMatrix4(m), 5.5, { c: FEUER, r: 0.7, weit: 11, feuer: 1 }); this.schein(V(0, 1.12, 0.0).applyMatrix4(m), 1.9); this.funken.push([V(0, 1.05, 0.05).applyMatrix4(m), 0.9]); } }
    for (const [x, z] of r.haenge || []) this.haengelampe(x, z, r.h - 0.02, r.id.startsWith('zimmer') || r.id === 'flur' ? 3.6 : 5.6);
    for (const [wand, p] of r.wandlicht || []) { const W = { tuer: [p, 0, PI], hinten: [p, -r.t, 0], links: [-r.b / 2, p, PI / 2], rechts: [r.b / 2, p, -PI / 2] }[wand]; this.wandlampe(this.M(W[0], 2.12, W[1], W[2]).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.0))); }
    for (const [x, z] of r.ampeln || []) this.batch && lib.MO_Blumenampel && this.setz('MO_Blumenampel', this.M(x, r.h + (r.ampelhoch || 0), z, x * 3));
  }
  // ---- Alles zusammenfassen und das Licht in die Ecken rechnen
  fertig() {
    this.batch.build(this.g); const netze = []; this.g.traverse(o => { if (o.isMesh && o.userData.zellen) netze.push(o); });
    const roh = netze.filter(m => m.geometry.index).map(m => ({ pos: m.geometry.attributes.position.array, idx: m.geometry.index.array, zahl: m.userData.zellen.ganz })); this.gitter = gitterAus(roh, this.id === 'halle' ? 0.34 : 0.25);
    const raum = { oben: this.licht.oben, unten: this.licht.unten, boden: this.r.y }; let ecken = 0;
    for (const m of netze) if (istRaumstoff(m.material)) { belichte(m.geometry, this.lampen, raum, this.gitter); falteFarbe(m); ecken += m.geometry.attributes.position.count; const T = m.geometry.attributes; for (const k of ['licht', 'richt']) T[k].onUpload(function () { this.array = null; }); }
    this.ecken = ecken;
    if (this.scheiben.length) { const P = [], N = [], U = [], I = []; for (const [m, w, h] of this.scheiben) { const o = P.length / 3, n = V(0, 0, 1).transformDirection(m); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(...V(a * w / 2, b * h / 2, 0).applyMatrix4(m).toArray()); N.push(n.x, n.y, n.z); U.push(a / 2 + 0.5, b / 2 + 0.5); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); SCHEIBE ||= fensterStoff({ arch: false, netz: true, sprossen: false }); const m = new THREE.Mesh(g, SCHEIBE); m.name = 'scheiben'; this.g.add(m); }
    if (this.flammen.length) { const m = this.feuernetz = feuerMesh(this.flammen); m.name = 'feuer'; m.frustumCulled = false; this.g.add(m); }
    if (this.glanz.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.glanz.flatMap(([p]) => [p.x, p.y, p.z]), 3)); g.setAttribute('gross', new THREE.Float32BufferAttribute(this.glanz.map(q => q[1]), 1)); const m = new THREE.Points(g, glanzstoff()); m.renderOrder = 4; this.g.add(m); }
    // Kontaktschatten unter den Möbeln und am Fuß der Wände
    const S = new Spuren({ hoehe: () => this.r.y + 0.004, frei: () => true, seed: 11, ton: 0x5a4334, kraft: 1, rand: 0, weit: 30 }), v = V(); let etage = null; if (this.id === 'halle') { etage = new Spuren({ hoehe: () => OG + 0.004, frei: () => true, seed: 12, ton: 0x5a4334, kraft: 1, rand: 0, weit: 30 }); }
    for (const [B, m, offen, rund] of this.steht) { const e = m.elements, kx = Math.hypot(e[0], e[2]), kz = Math.hypot(e[8], e[10]), hx = (B.max.x - B.min.x) / 2 * kx, hz = (B.max.z - B.min.z) / 2 * kz; if (hx < 0.05) continue; v.set((B.min.x + B.max.x) / 2, 0, (B.min.z + B.max.z) / 2).applyMatrix4(m); (etage && e[13] > 3 ? etage : S).schatten(v.x, v.z, Math.atan2(e[8], e[10]), hx * (rund ? 0.78 : 0.95), hz * (rund ? 0.78 : 0.95), offen ? 0.72 : 0.92, 0.14 + 0.1 * Math.min(2, hx + hz)); }
    S.build(this.g); etage?.build(this.g);
    if (this.schilder.length) this.g.add(this.bogen = schilderbogen(this.schilder, this.schildform));
    this.batch = null;
  }
}
const STANGE = new THREE.CylinderGeometry(0.014, 0.014, 1, 6).translate(0, 0.5, 0), MESSING = new THREE.MeshLambertMaterial({ color: 0xb8842c, name: 'Messing' }), HOLZ = new THREE.MeshLambertMaterial({ color: 0x4a2c18, name: 'Dunkelholz' });
let SCHEIBE = null, GLANZ = null;
// Lichthöfe der Lampen: je Raum ein Aufruf, jede Lampe mit eigener Größe
function glanzstoff() {
  if (GLANZ) return GLANZ; GLANZ = new THREE.PointsMaterial({ map: GLOW, color: 0xffb45c, size: 1, opacity: 0.5, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); GLANZ.onBeforeCompile = (s) => { s.uniforms.uFlacker = FLACKER; s.vertexShader = s.vertexShader.replace('uniform float size;', 'uniform float size; attribute float gross; uniform float uFlacker;').replace('gl_PointSize = size;', 'gl_PointSize = size * gross * (1.0 + uFlacker * 0.4 * sin(position.x * 9.0 + position.z * 7.0));'); }; GLANZ.customProgramCacheKey = () => 'lampenglanz'; return GLANZ;
}

// Dunkle Rückwand hinter den Wandfeldern der Halle und eine Anschlagleiste in jedem Türbogen: Haarspalte zwischen Bausteinen (Türsturz und Gesims, Flügel und Bogen, Fugen der Fernstufen)
// zeigten sonst den Nachthimmel. Ein Netz, ein Aufruf.
const spitzbogen = (w, unten, k, s, n = 14) => { const h = s - k, R = (w * w + h * h) / (2 * w), P = [[-w, unten]]; for (let i = 0; i < n; i++) { const y = k + h * i / n; P.push([-(Math.sqrt(R * R - (y - k) ** 2) - (R - w)), y]); } P.push([0, s]); for (let i = P.length - 2; i >= 0; i--) P.push([-P[i][0], P[i][1]]); return P.map(([x, y]) => new THREE.Vector2(x, y)); };
function rueckwand(wand) {
  const D = 0.37, b = (A + D) * Math.tan(PI / SEG) + 0.01, T = [], fuge = (m, z, umriss, loch) => { const f = new THREE.Shape(umriss); if (loch) f.holes.push(new THREE.Path(loch)); const g = new THREE.ShapeGeometry(f, 1); g.deleteAttribute('uv'); g.deleteAttribute('normal'); T.push(g.translate(0, 0, z).applyMatrix4(m)); };
  for (let k = 0; k < SEG; k++) for (const [n, y, u, o] of [[FELD_EG[k], 0, -0.05, OG], [FELD_OG[k], OG, 0, KUPPEL - OG]]) {
    const m = wand(k, y), tuer = n === 'HB_Torwand', loch = tuer ? spitzbogen(0.98, u + 0.001, 2.0, 2.985) : n === 'HB_Portal' ? spitzbogen(1.34, u + 0.001, 2.45, 4.0) : n === 'HB_Fenster' ? spitzbogen(1.08, 0.77, 2.75, 3.90) : null;
    fuge(m, -D, [[-b, u], [b, u], [b, o], [-b, o]].map(q => new THREE.Vector2(...q)), loch); if (tuer) fuge(m, -0.012, spitzbogen(0.956, 0.02, 2.0, 2.956), spitzbogen(0.926, 0.0201, 2.0, 2.918));
  }
  const m = new THREE.Mesh(mergeGeometries(T), new THREE.MeshBasicMaterial({ color: 0x140b06, side: THREE.DoubleSide, name: 'Rueckwand' })); m.name = 'rueckwand'; return m;
}

// ================================================================ Aufbau
export function buildHub(L, scene) {
  const r = makeRng(4242), group = still(new THREE.Group()); group.name = 'hub'; scene.add(group); const T0 = performance.now(), B = {};
  for (const q of RAUMLISTE) B[q.id] = new Raumbau(q, group);

  // ---------------- Halle
  const H = B.halle, a15 = (k) => k * 15 * G, wand = (k, y) => { const [x, z] = pol(A, a15(k)); return lage(x, y, z, zurMitte(a15(k))); }, eck = (k, y, R = EC) => { const [x, z] = pol(R, a15(k + 0.5)); return lage(x, y, z, zurMitte(a15(k + 0.5))); }, dreh = (g, y) => lage(0, y, 0, zurMitte(g * G));
  for (let k = 0; k < SEG; k++) {
    H.setz(FELD_EG[k], wand(k, 0)); H.setz('HB_Saeule', eck(k, 0)); H.setz('HB_Konsole', eck(k, WANDH)); H.setz('HB_Empore', wand(k, OG)); H.setz('HB_Boden', dreh(k * 15, 0));
    H.setz(FELD_OG[k], wand(k, OG)); H.setz('HB_Saeule', eck(k, OG)); H.setz('HB_Kranz', wand(k, OG + WANDH)); if (FELD_OG[k] === 'HB_Fenster') H.scheibe(wand(k, OG), 2.5, 3.4, 2.33, 0.41);
    if (k !== 6) H.setz('HB_Gelaender', (() => { const [x, z] = pol(GEL, a15(k)); return lage(x, OG, z, zurMitte(a15(k))); })()); if (k !== 5 && k !== 6) H.setz('HB_Pfosten', eck(k, OG, GEL / Math.cos(PI / SEG)));
    if (k % 2 === 0) { H.setz('HB_Rippe', (() => { const m = eck(k, KUPPEL); return m; })()); for (const n of [1, 2, 3]) H.setz('HB_Ring' + n, dreh((k + 1.5) * 15, KUPPEL)); }
  }
  for (const k of [5, 6]) H.setz('HB_Pfosten', eck(k, OG, GEL / Math.cos(PI / SEG)));
  H.g.add(rueckwand(wand));
  H.setz('HB_Balkon', dreh(90, OG)); H.setz('HB_Auge', lage(0, KUPPEL, 0)); H.setz('HB_Medaillon', lage(0, 0, 0, PI));
  for (let i = 0; i < TR.n; i++) { const w = TR.unten - (TR.unten - TR.oben) / TR.n * (i + 0.5), y = i * OG / TR.n; H.setz('HB_Stufe_L', dreh(90 + w, y)); H.setz('HB_Stufe_R', dreh(90 - w, y)); }
  // Lampen der Halle: Laternen unter der Empore, Wandlampen an den Säulen, der Lichterkranz, Mondlicht durch die Kuppel
  for (let k = 0; k < SEG; k++) {
    const oben = k % 3 === 1; if (k % 2 && ![5, 6].includes(k) && lib.MO_Laterne) { const [x, z] = pol(11.35, a15(k + 0.5)), m = lage(x, OG - 0.92, z, a15(k)); H.setz('MO_Laterne', m); for (const l of lichter('Laterne')) H.schein(V(...l).applyMatrix4(m), 0.5); H.lampe(V(x, OG - 1.15, z), 2.3, { r: 0.6, weit: 8, feuer: 0.3 }); }
    if (oben) { const m = eck(k, OG + 2.05); m.multiply(lage(0, 0, 0.33)); H.wandlampe(m); }
  }
  const KRANZ = 8.6; for (let i = 0; i < 5; i++) { const [x, z] = pol(2.6, i / 5 * 2 * PI); H.lampe(V(x, KRANZ - 0.3, z), 5.2, { r: 3.2, weit: 17, feuer: 0.05 }); }
  H.lampe(V(0, 2.7, 0), 2.2, { c: [0.5, 0.78, 1.0], r: 2.4, weit: 6, feuer: 0 });
  H.lampe(V(-2.6, 17.5, -5.5), 26, { c: MOND, r: 60, weit: 40, feuer: 0, roh: true });
  { const m = wand(6, 0); H.feuerstelle(m, 0.10, 0.36, 1.25, 0.85, 1.15); if (lib.MO_Holzscheite) for (const [x, q] of [[-0.2, 1.4], [0.22, 1.75]]) H.setz('MO_Holzscheite', m.clone().multiply(lage(x, 0.04, 0.42, q, 0.95))); }
  H.einrichten();
  // Bücher und Kerzen auf den Lesetischen
  for (const [n, x, z, ry, o] of RAUM.halle.moebel) if (n === 'MO_TableLarge') { const c = Math.cos(ry), s = Math.sin(ry), auf = (name, lx, lz, q, k = 1) => H.moebel(name, x + lx * c + lz * s, z - lx * s + lz * c, ry + q, { y: 0.695, s: k }); auf('MO_MD_BookOpen', -0.45, 0.12, r() * 0.6, 0.3); auf('MO_BookStack_1', 0.72, -0.12, r() * 3); auf('MO_CandleStickTriple_hub', 0.12, -0.05, 0, 0.9); auf('MO_Scroll_1', 0.45, 0.2, r() * 2); auf('MO_Mug', -0.9, -0.2, r() * 6); void o; }
  // Portal im Norden: Torflügel, dahinter wirbelt das Tor in der Farbe der gewählten Ebene
  const bogen = [[0.02, 1.36], [2.45, 1.36]]; for (let i = 1; i <= 14; i++) { const y = 2.45 + 1.56 * i / 14, w = 1.32, R = (w * w + 1.53 * 1.53) / (2 * w); bogen.push([y, Math.max(0.02, Math.sqrt(Math.max(0, R * R - (y - 2.45) ** 2)) - (R - w) + 0.04)]); }
  const tor = lib.MO_DoorsGothicArch ? macheTor(bogen, 1.2) : null; if (tor) { tor.root.position.set(0, 0, -A - 0.16); H.g.add(tor.root); }

  // ---------------- Räume
  const dachGeo = [];
  for (const q of RAUMLISTE) {
    if (q.id === 'halle') continue; const b = B[q.id]; b.waende(); b.bodenDecke(); if (q.id === 'garten') glasdach(b); if (q.id === 'sternwarte') sternkuppel(b); if (q.id === 'museum') museumBau(b); b.einrichten();
    if (q.id.startsWith('zimmer')) b.setz('SB_Laibung2', b.M(0, 0, 0.4, 0, [1, 1, 0.4])); else { b.setz('SB_Laibung3', b.M(0, 0, WAND - A, 0, [1, 1, WAND - A])); }
  } void dachGeo;
  // Schilder über den Türen
  for (const t of TUEREN) { if (t.von !== 'halle') continue; const q = RAUM[t.nach], m = lage(t.x, t.y + 3.64, t.z, t.ry).multiply(lage(0, 0, 0.142)); H.schilder.push({ m, w: 1.98, h: 0.42, text: q.name, icon: q.icon, farbe: q.farbe }); }
  B.flur.schildform = { feld: [600, 172], hell: 1.0 };
  // Türschilder der Schlafzimmer tragen den Namen dessen, der darin wohnt
  for (const t of TUEREN) if (t.platz !== undefined) B.flur.schilder.push({ m: lage(t.x, t.y + 3.03, t.z, t.ry).multiply(lage(0, 0, 0.085)), w: 0.87, h: 0.25, text: RAUM[t.nach].name, icon: 'bett', farbe: RAUM[t.nach].farbe, platz: t.platz });
  for (const t of TUEREN) if (t.platz !== undefined) { const b = B[t.nach]; b.schildform = B.flur.schildform; b.schilder.push({ m: b.M(0, 3.03, 0, PI).multiply(lage(0, 0, 0.085)), w: 0.87, h: 0.25, text: 'Zum Flur', icon: 'flur', farbe: RAUM[t.nach].farbe }); }   // innen über derselben Tür
  H.schilder.push({ m: lage(0, 4.29, -A, 0).multiply(lage(0, 0, 0.265)), w: 1.7, h: 0.36, text: 'Abenteuertor', icon: 'globus', farbe: '#ffd070' });

  if (FEST) schmuecke(B);
  const M = { group, B, r, lage, V, L, H, tor };
  return vollende(M, L, group, B, r, T0, KRANZ);
}

// ---- Glasdach des Wintergartens: Satteldach aus Eichensparren, darüber der Himmel
function glasdach(b) {
  const r = b.r, h = r.b / 2, first = 1.7; r.ampelhoch = 0.45; const balken = (p, q, w, d) => { const a = V(...p), c = V(...q), m = a.clone().add(c).multiplyScalar(0.5), l = a.distanceTo(c), x = c.clone().sub(a).normalize(), y = UP.clone().addScaledVector(x, -UP.dot(x)).normalize(), z = x.clone().cross(y); b.batch.addGeo(BALKEN, raumstoff(HOLZ), b.M(0, 0, 0).multiply(new THREE.Matrix4().makeBasis(x.clone().multiplyScalar(l), y.multiplyScalar(d), z.multiplyScalar(w)).setPosition(m))); };
  for (let i = 0; i <= 5; i++) { const z = -r.t * i / 5; for (const s of [-1, 1]) balken([s * h, r.h, z], [0, r.h + first, z], 0.10, 0.16); }
  for (const k of [0.34, 0.68]) for (const s of [-1, 1]) balken([s * h * (1 - k), r.h + first * k + 0.05, 0], [s * h * (1 - k), r.h + first * k + 0.05, -r.t], 0.05, 0.05);
  balken([0, r.h + first, 0.0], [0, r.h + first, -r.t], 0.14, 0.2); for (const z of [-0.02, -r.t + 0.02]) { balken([-h, r.h + 0.02, z], [h, r.h + 0.02, z], 0.12, 0.14); for (const x of [-0.5, 0, 0.5]) balken([x * h * 1.1, r.h, z], [x * h * 1.1, r.h + first * (1 - Math.abs(x) * 1.1), z], 0.07, 0.07); }
  for (const z of [-r.t / 5 * 1, -r.t / 5 * 2, -r.t / 5 * 3, -r.t / 5 * 4]) balken([-h, r.h + 0.02, z], [h, r.h + 0.02, z], 0.09, 0.12);
  b.lampe(b.P(1.5, 7.5, -r.t / 2), 9, { c: MOND, r: 14, weit: 14, feuer: 0, roh: true });
}
const BALKEN = new THREE.BoxGeometry(1, 1, 1, 6, 1, 1);
// Zwischen den Brettern der Balkendecke bleiben haarfeine Fugen, durch die man ins Leere sieht: dieselben Bretter liegen leicht versetzt noch einmal dahinter
let bretter = null;
function hinterlage() {
  return bretter ||= (lib.SB_Balkendecke?.parts || []).map(p => { const P = p.geo.attributes.position, N = p.geo.attributes.normal, I = p.geo.index.array, l = []; for (let i = 0; i < I.length; i += 3) if ([0, 1, 2].every(k => Math.abs(P.getY(I[i + k]) + 0.04) < 0.004 && N.getY(I[i + k]) < -0.9)) l.push(I[i], I[i + 1], I[i + 2]); const geo = p.geo.clone(); geo.userData = { shared: true }; geo.setIndex(l); return { geo, mat: p.mat, n: l.length }; }).filter(p => p.n);
}
// ---- Kuppel der Sternwarte: dieselben Rippen und Ringe wie in der Halle, nur kleiner; die Ecken der Decke füllt ein Sternenkranz
function sternkuppel(b) {
  const r = b.r, k = 0.405, R = A * k, c = V(0, r.h, -r.t / 2), kreis = 48, P = [], N = [], U = [], I = [], h = r.b / 2;
  for (let i = 0; i < kreis; i++) { const w = i / kreis * 2 * PI, m = Math.max(Math.abs(Math.cos(w)), Math.abs(Math.sin(w))); for (const q of [0, 0.5, 1]) { const rr = R * (1 - q) + h / m * q; P.push(Math.cos(w) * rr, 0, Math.sin(w) * rr); N.push(0, -1, 0); U.push(Math.cos(w) * rr / 2.2, Math.sin(w) * rr / 2.2); } }
  for (let i = 0; i < kreis; i++) { const o = i * 3, n = (i + 1) % kreis * 3; for (const q of [0, 1]) I.push(o + q, n + q, o + q + 1, n + q, n + q + 1, o + q + 1); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const o = P.length / 3, i0 = Math.round(Math.atan2(t, s) / (2 * PI) * kreis + kreis) % kreis; void i0; for (const [x, z] of [[s * h, t * h], [s * h, t * h * 0.9], [s * h * 0.9, t * h]]) { P.push(x, 0, z); N.push(0, -1, 0); U.push(x / 2.2, z / 2.2); } s * t > 0 ? I.push(o, o + 1, o + 2) : I.push(o, o + 2, o + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); b.batch.addGeo(g, raumstoff(new THREE.MeshLambertMaterial({ map: sternstoff(), side: THREE.DoubleSide, name: 'Sternendecke' })), b.M(c.x, c.y, c.z));
  for (let i = 0; i < SEG; i++) { const w = i / SEG * 2 * PI, [x, z] = pol(R, w); b.setz('HB_Kranz', b.M(x, r.h - 0.30, c.z + z, zurMitte(w), [k, 0.42, k])); if (i % 2 === 0) { const [ex, ez] = pol(EC * k, w + PI / SEG); b.setz('HB_Rippe', b.M(ex, r.h + 0.02, c.z + ez, zurMitte(w + PI / SEG), k)); for (const n of [1, 2, 3]) b.setz('HB_Ring' + n, b.M(0, r.h + 0.02, c.z, zurMitte((i + 1.5) * 15 * G), k)); } }
  b.setz('HB_Auge', b.M(0, r.h + 0.02, c.z, 0, k)); b.lampe(b.P(-1.5, 9.5, c.z - 1), 16, { c: MOND, r: 22, weit: 16, feuer: 0, roh: true });
}
let STERNSTOFF = null; function sternstoff() {
  if (STERNSTOFF) return STERNSTOFF; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#1a2a5c'; g.fillRect(0, 0, 256, 256); const r = makeRng(5); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${40 + r() * 40},${60 + r() * 50},${130 + r() * 60},0.25)`; g.fillRect(r() * 256, r() * 256, 6 + r() * 14, 3 + r() * 5); }
  const stern = (x, y, R) => { g.fillStyle = '#e8c060'; g.beginPath(); for (let i = 0; i < 16; i++) { const w = i / 16 * 6.283, q = i % 2 ? R * 0.34 : i % 4 ? R * 0.62 : R; g.lineTo(x + Math.cos(w) * q, y + Math.sin(w) * q); } g.fill(); }; stern(64, 64, 26); stern(192, 192, 26); stern(192, 64, 11); stern(64, 192, 11); STERNSTOFF = new THREE.CanvasTexture(c); STERNSTOFF.wrapS = STERNSTOFF.wrapT = THREE.RepeatWrapping; STERNSTOFF.colorSpace = THREE.SRGBColorSpace; STERNSTOFF.anisotropy = 4; return STERNSTOFF;
}

// ================================================================ Leben im Schloss
const BILDER = [   // Raum, Wand, Stelle, Höhe der Mitte, Motiv, Breite, Höhe
  ['laden', 'tuer', -2.5, 2.42, 'Alchemist', 0.86, 1.15], ['laden', 'tuer', 2.5, 2.42, 'Zauberin', 0.86, 1.13], ['stab', 'tuer', -2.5, 2.42, 'Muehle', 1.45, 1.06], ['salon', 'hinten', 0, 3.12, 'Drachenhort', 1.15, 0.83],
  ['flur', 'links', -6.5, 2.35, 'Magier', 0.72, 0.93], ['ruhm', 'tuer', -2.5, 2.42, 'Vulkan', 1.45, 1.06], ['sternwarte', 'tuer', -2.5, 2.42, 'Sternkarte', 0.95, 1.27], ['garten', 'tuer', -2.5, 2.42, 'See', 1.45, 1.06], ['salon', 'tuer', -2.5, 2.42, 'Mine', 1.4, 1.02],
  ...['Phoenixnest', 'Sternenwal', 'Pilzdorf', 'Mondkatze'].map((motiv, i) => ['zimmer' + i, 'tuer', 1.95 * RAUM['zimmer' + i].u, 1.98, motiv, 0.85, 1.10]),   // jedes Schlafzimmer hat sein eigenes Bild
];
function vollende(M, L, group, B, r, T0, KRANZ) {
  const { H, tor } = M;
  const zauber = zauberbilder(H.g), haenge = (b, motiv, m, w, h) => { const p = V().setFromMatrixPosition(m), n = V(0, 0, 1).transformDirection(m), da = zauber.liste.length; if (!zauber.haenge(motiv, 0, w, h, p.x, p.y, p.z, Math.atan2(n.x, n.z))) return null; const q = zauber.liste[da]; q.raum = b.id; q.motiv = motiv; q.ort = p; q.hoch = h; b.g.add(q.m); return q; };
  haenge(H, 'Schloss', (() => { const [x, z] = pol(A - 0.50, 90 * G); return lage(x, 2.80, z, zurMitte(90 * G)); })(), 1.72, 1.32);
  for (const [raum, wand, p, y, motiv, w, h] of BILDER) { const b = B[raum], q = RAUM[raum]; const [x, z, ry] = { tuer: [p, -0.05, PI], hinten: [p, -q.t + 0.05, 0], links: [-q.b / 2 + 0.05, p, PI / 2], rechts: [q.b / 2 - 0.05, p, -PI / 2] }[wand]; haenge(b, motiv, b.M(x, y, z, ry), w, h); }
  for (const b of Object.values(B)) b.fertig();

  // ---- Himmel über Kuppel, Sternwarte und Wintergarten
  const sky = makeNightSky(V(0, 0, 0), 90); group.add(sky.group);
  // ---- Türen
  const tueren = macheTueren(TUEREN.map(t => ({ ...t, farbe: RAUM[t.nach].farbe })), (d) => { const a = B[d.von], b = B[d.nach]; return [[...a.lampen.filter(l => Math.hypot(l.x - d.x, l.z - d.z) < 8 && Math.abs(l.y - d.y) < 5), ...b.lampen.filter(l => Math.hypot(l.x - d.x, l.z - d.z) < 8)], { oben: a.licht.oben, unten: a.licht.unten, boden: d.y }]; }, group);

  // ---- Bewegliche Lichter für Figuren, Hände und Tiere: immer gleich viele, sie wandern zu den Lampen des Raums, in dem man steht
  const himmelslicht = new THREE.HemisphereLight(0xffffff, 0xffffff, PI), mond = new THREE.DirectionalLight(0x9ab6ff, 0.5); himmelslicht.color.setRGB(...lichtVon('halle').oben); himmelslicht.groundColor.setRGB(...lichtVon('halle').unten); mond.position.copy(MOON_DIR).multiplyScalar(40); group.add(himmelslicht, mond, mond.target);
  const globus = macheGlobus(H.g, r, group); globus.licht.intensity = 5;
  const lichtpool = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffd0a0, 0, 11, 1.7); l.userData = { lampe: null, k: 0 }; group.add(l); return l; }); let poolT = 0;
  const verteile = (raum, p) => { const L = B[raum].lampen.filter(l => l.wichtig < 20 && l.c !== MOND), w = (l) => l.k / (2.5 + (l.x - p.x) ** 2 + (l.y - p.y) ** 2 + (l.z - p.z) ** 2); const best = L.sort((a, b) => w(b) - w(a)).slice(0, 4); const frei = best.filter(l => !lichtpool.some(q => q.userData.lampe === l)); for (const q of lichtpool) if (!best.includes(q.userData.lampe)) q.userData.naechste = frei.shift() || null; };
  const poolSchritt = (dt, fl) => { for (const q of lichtpool) { const u = q.userData; if (u.naechste !== undefined) { u.k = Math.max(0, u.k - dt * 5); if (u.k === 0) { u.lampe = u.naechste; u.naechste = undefined; if (u.lampe) { q.position.set(u.lampe.x, u.lampe.y, u.lampe.z); q.color.setRGB(...u.lampe.c); } } } else u.k = Math.min(1, u.k + dt * 4); q.intensity = u.lampe ? u.lampe.k * 2.6 * u.k * (1 + u.lampe.feuer * fl) : 0; } };

  // ---- Lichterkranz, Irrlichter, fliegende Bücher
  const crown = new THREE.Group(); crown.position.y = KRANZ; H.g.add(crown); if (lib.MO_Lichterkranz) { crown.add(gruppe('Lichterkranz')); const pts = lichter('Lichterkranz').flat(), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); crown.add(new THREE.Points(pg, new THREE.PointsMaterial({ map: GLOW, color: 0xffd890, size: 0.8, opacity: 0.8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); }
  const WISPS = 22, wp = new Float32Array(WISPS * 3), wc = new Float32Array(WISPS * 3), wisps = []; for (let i = 0; i < WISPS; i++) { wisps.push({ r: 2.5 + r() * 8.5, y: 2.6 + r() * 9.5, a: r() * 6.28, sp: (0.04 + r() * 0.07) * (r() < 0.5 ? 1 : -1), ph: r() * 6.28, bob: 0.3 + r() * 0.6 }); const c = new THREE.Color(r() < 0.7 ? 0xffd890 : 0x9ad8ff); wc.set([c.r, c.g, c.b], i * 3); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3).setUsage(THREE.DynamicDrawUsage)); wg.setAttribute('color', new THREE.BufferAttribute(wc, 3)); const wispPts = new THREE.Points(wg, new THREE.PointsMaterial({ map: GLOW, vertexColors: true, size: 0.42, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); wispPts.frustumCulled = false; H.g.add(wispPts);
  // Bücher kreisen, tauschen die Höhe, und ab und zu fliegt eines ins Regal und kommt an anderer Stelle wieder heraus
  const buecher = []; if (lib.MO_Flatterbuch) for (let i = 0; i < 7; i++) { const o = gruppe('Flatterbuch', { takt: i * 1.7 }); o.scale.setScalar(0.3); H.g.add(o); buecher.push({ o, r: 4.0 + r() * 3.6, y: 3.6 + r() * 5.5, a: i / 7 * 6.28 + r(), sp: (0.05 + r() * 0.05) * (i % 2 ? 1 : -1), ph: r() * 6, reise: 0, warte: 8 + r() * 30, ziel: V(), von: V() }); }
  const buchflug = (f, dt, t) => {
    f.a += dt * f.sp; const kx = Math.cos(f.a) * f.r, kz = Math.sin(f.a) * f.r, ky = f.y + Math.sin(t * 0.6 + f.ph) * 0.25; if (f.reise === 0 && (f.warte -= dt) < 0) { f.reise = 1; f.t = 0; const k = [2, 4, 8, 10, 14, 16, 20, 22][Math.floor(Math.random() * 8)] * 15 * G, y = Math.random() < 0.5 ? 1.2 + Math.random() * 2 : OG + 1.2 + Math.random() * 2, [x, z] = pol(12.75, k + (Math.random() - 0.5) * 0.12); f.ziel.set(x, y, z); f.aus = k; }
    if (f.reise === 1) { f.t += dt / 4.2; const e = Math.min(1, f.t), s = e * e * (3 - 2 * e); f.o.position.set(kx, ky, kz).lerp(f.ziel, s); f.o.rotation.set(0, Math.atan2(f.ziel.x - kx, f.ziel.z - kz), 0); const n = e > 0.86 ? (1 - e) / 0.14 : 1; f.o.scale.setScalar(0.3 * Math.max(0.001, n)); if (e >= 1) { f.reise = 2; f.t = 0; f.o.visible = false; f.pause = 2 + Math.random() * 4; M.glitzer?.(f.ziel); } return; }
    if (f.reise === 2) { if ((f.t += dt) > f.pause) { f.reise = 3; f.t = 0; f.o.visible = true; } return; }
    if (f.reise === 3) { f.t += dt / 4.2; const e = Math.min(1, f.t), s = e * e * (3 - 2 * e); f.o.position.copy(f.ziel).lerp(TMP.set(kx, ky, kz), s); f.o.rotation.y = Math.atan2(kx - f.ziel.x, kz - f.ziel.z); f.o.scale.setScalar(0.3 * Math.min(1, e / 0.14 + 0.001)); if (e >= 1) { f.reise = 0; f.warte = 14 + Math.random() * 40; } return; }
    if (f.wirbel > 0) { f.wirbel -= dt; const w = f.wirbel / 1.6; f.o.position.set(kx, ky + Math.sin(w * PI) * 0.7, kz); f.o.rotation.set(0, -f.a + w * w * 14, Math.sin(w * PI) * 1.1); return; }
    f.o.position.set(kx, ky, kz); f.o.rotation.set(Math.sin(t * 0.4 + f.ph) * 0.25, -f.a + (f.sp > 0 ? 0 : PI) , Math.sin(t * 0.3 + f.ph) * 0.2);
  }, TMP = V();
  // ---- Rollleitern an den Regalen
  let rollen = null; if (lib.MO_Rollleiter) { const R = 12.42; rollen = macheLeitern([[-37, 0], [-112, 0], [203, 0], [30, 0], [-22, OG], [-112, OG], [160, OG], [30, OG]].map(([g, y]) => { const a = g * G, [x, z] = pol(R, a); return { a, y, m: lage(x, y, z, zurMitte(a)) }; }), R, 11.6); H.g.add(rollen.root); }
  // ---- Tiere
  const tiere = [], wuerfel = makeRng(77), frei = (x, z) => Math.hypot(x, z) < 11.3 && !L.col.nah(x, z, 0.24); let katze = null, eule = null;
  if (creatures.schlosskatze) { katze = makeTier({ id: 'schlosskatze', x: 0.6, z: 9.9, r: 6.5, yaw: 0.4 }, () => 0, frei, wuerfel); tiere.push([katze, 'halle']); }
  if (creatures.schlosseule) { const b = B.sternwarte, p = b.P(4.6, 1.424, -9.6); eule = makeTier({ id: 'schlosseule', x: p.x, z: p.z, y: p.y, r: 0, yaw: b.r.ry - 0.6 }, () => 0, () => true, wuerfel); tiere.push([eule, 'sternwarte']); }
  for (const [c, raum] of tiere) B[raum].g.add(c.root);

  const museum = macheMuseum(B.museum, { leicht: MO.leicht, siege: (k) => h.siege(k), ton: (n) => h.ton?.(n) });
  const spiegel = macheSpiegel([...RAUMLISTE.filter(q => q.id.startsWith('zimmer')).map(q => ({ raum: q.id, m: B[q.id].M(2.74 * q.u, 0, -2.05, -q.u * PI / 2, 0.95).multiply(lage(0, 0, 0.065)), form: [0.80, 0.25, 2.85, 2.85] })), { raum: 'kostuem', m: B.kostuem.M(4.1, 0, -6.1, -0.5).multiply(lage(0, 0, 0.004)), form: [0.46, 0.16, 1.75, 2.35] }], { group, raeume: B, leicht: MO.leicht, quellen: (id) => [...tueren.liste.filter(q => q.nach === id).map(q => q.root), ...h.spiegeln(id)] });
  // Seitenflügel des Ankleidespiegels: schräg gestelltes Glas mit einem weichen Abbild der Schneiderei (nur der mittlere Spiegel spiegelt wirklich)
  { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'), v = g.createLinearGradient(0, 0, 0, 256); [[0, '#5c4438'], [0.16, '#8a5a50'], [0.42, '#a8748c'], [0.62, '#8c5c74'], [0.72, '#6a4436'], [1, '#7a4c34']].forEach(([k, f]) => v.addColorStop(k, f)); g.fillStyle = v; g.fillRect(0, 0, 128, 256);
    const fleck = (x, y, r, f) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, f); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 256); }; fleck(92, 74, 46, 'rgba(255,214,150,0.85)'); fleck(30, 108, 40, 'rgba(120,70,130,0.6)'); fleck(64, 236, 80, 'rgba(190,120,80,0.45)');
    g.globalCompositeOperation = 'screen'; g.translate(64, 128); g.rotate(-0.42); for (const [x, b, a] of [[-46, 26, 0.20], [-10, 8, 0.13], [38, 40, 0.15]]) { const q = g.createLinearGradient(x, 0, x + b, 0); q.addColorStop(0, 'rgba(215,230,255,0)'); q.addColorStop(0.5, `rgba(215,230,255,${a})`); q.addColorStop(1, 'rgba(215,230,255,0)'); g.fillStyle = q; g.fillRect(x, -220, b, 440); }
    const bild = new THREE.CanvasTexture(c); bild.colorSpace = THREE.SRGBColorSpace; const b = 0.34, u = 0.16, k = 1.75, o = 2.1, H = o - k, r = (b * b + H * H) / (2 * b), f = new THREE.Shape(), w = Math.atan2(H, r - b); f.moveTo(-b, u); f.lineTo(b, u); f.lineTo(b, k); f.absarc(b - r, k, r, 0, w, false); f.absarc(r - b, k, r, PI - w, PI, false); f.lineTo(-b, u);
    const geo = new THREE.ShapeGeometry(f, 6), P = geo.attributes.position, UV = geo.attributes.uv; for (let i = 0; i < P.count; i++) UV.setXY(i, (P.getX(i) + b) / (2 * b), (P.getY(i) - u) / (o - u)); const mat = new THREE.MeshBasicMaterial({ map: bild });
    for (const i of [-1, 1]) { const m = new THREE.Mesh(geo, mat); m.applyMatrix4(B.kostuem.M(4.1, 0, -6.1, -0.5).multiply(lage(i * 0.5, 0, 0, -i * 0.55)).multiply(lage(i * 0.36, 0, 0.006))); m.name = 'Spiegelfluegel'; m.userData.ohneSpiegel = true; B.kostuem.g.add(m); } }
  const TORFARBE = [0x58d878, 0x78c8ff, 0xb080ff, 0xffc050, 0xff5a28].map(c => new THREE.Color(c)), blick = V(); let raum = 'halle', torT = -99, gewaehlt = 0, ecken = 0; for (const b of Object.values(B)) ecken += b.ecken;
  // Was das Spiel beisteuert (main.js setzt es): VR oder Bildschirm, Zeigerrichtung, eigener Platz, Namen, Mitspieler, Erfolge prüfen, Blende, Gewand wechseln, aufbrechen
  const ctx = { vr: () => false, zeiger: () => null, platz: () => 0, name: (i) => RAUM['zimmer' + i].name, sende() {}, erfolg() {}, neu() {}, blende() {}, gewand: () => null, aufbruch() {}, look: () => null };
  const h = {
    // Namen der vier Schläfer (leer: das Zimmer ist frei)
    zimmerschilder(N) { B.flur.schilder.forEach((q, i) => { if (q.platz === undefined) return; const zimmer = RAUM['zimmer' + q.platz].name; B.flur.bogen.userData.neu(i, N[q.platz] ? { text: N[q.platz], sub: zimmer } : { text: zimmer, sub: '' }); }); },
    ctx, group, buecher, fog: new THREE.Fog(0x14101c, 60, 160), background: new THREE.Color(0x0a0812), stations: L.stations, raeume: B, tueren, globus, tor, rollen, katze, eule, zauber, crown, ton: null, kamera: null, bauzeit: Math.round(performance.now() - T0), ecken,
    get raum() { return raum; }, leute: () => null, extras: [museum], M, museum, spiegel, spiegeln: () => [], siege: () => 0,
    setLevel(i) { gewaehlt = i; globus.setLevel(i); }, get level() { return gewaehlt; },
    update(dt, t, cam, fx) {
      raum = L.raumBei(cam.x, cam.z, cam.y - 1.5).id; if (h.kamera) h.kamera.getWorldDirection(blick); else blick.set(0, 0, 1); const S = h.alles ? new Set(Object.keys(B)) : sichtbareRaeume(raum, cam, blick.x, blick.z, tueren.liste); h.sicht = S; for (const k in B) B[k].g.visible = S.has(k);
      sky.group.visible = S.has('halle') || S.has('garten') || S.has('sternwarte'); for (const q of tueren.liste) q.root.visible = S.has(q.von) || S.has(q.nach);
      const fl = Math.sin(t * 11) * 0.5 + Math.sin(t * 23.7) * 0.32 + Math.sin(t * 5.3) * 0.3; FLACKER.value = fl * 0.12; RFT.value = t; if (SCHEIBE) SCHEIBE.uniforms.t.value = t;
      nimmLuft(null); if (sky.group.visible) sky.update(dt, t, Math.min(2, window.devicePixelRatio || 1) * 1.2);
      const Li = lichtVon(raum), k = Math.min(1, dt * 3); himmelslicht.color.lerp(FA.setRGB(...Li.oben), k); himmelslicht.groundColor.lerp(FA.setRGB(...Li.unten), k); if ((poolT -= dt) < 0) { poolT = 0.4; verteile(raum, cam); } poolSchritt(dt, FLACKER.value); if (!B.halle.g.visible) globus.licht.intensity = 0;
      tueren.update(dt, h.leute() || [{ x: cam.x, y: cam.y - 1.6, z: cam.z }], h.ton);
      if (S.has('halle')) {
        globus.update(dt, t, cam); crown.rotation.y = t * 0.05; crown.position.y = KRANZ + Math.sin(t * 0.5) * 0.08; for (let i = 0; i < WISPS; i++) { const w = wisps[i], a = w.a + t * w.sp; wp[i * 3] = Math.cos(a) * (w.r + Math.sin(t * 0.21 + w.ph) * 0.8); wp[i * 3 + 1] = w.y + Math.sin(t * 0.37 + w.ph) * w.bob; wp[i * 3 + 2] = Math.sin(a) * (w.r + Math.cos(t * 0.17 + w.ph) * 0.8); } wg.attributes.position.needsUpdate = true;
        for (const f of buecher) buchflug(f, dt, t); rollen?.update(dt, cam); if (tor) { const d = cam.y < 3.6 ? Math.hypot(cam.x, cam.z + A) : 99; if (tor.update(dt, t, d < (tor.offen ? 4.6 : 3.8), TORFARBE[gewaehlt] || TORFARBE[0]) && t - torT > 12) { torT = t; h.ton?.('portal'); } }
      }
      for (const [c, q] of tiere) c.update(dt, cam, S.has(q) && c.sichtbar(cam)); zauber.update(dt, t, cam, (x, y, z, K) => false); for (const e of h.extras) e.update?.(dt, t, cam, S, fx); spiegel.update(dt, t, cam, S, fx, raum, blick); h.dinge.update(dt, t, cam, S, fx, raum); h.personen.update(dt, t, cam, S); h.trophaeen.update(dt, t, S); h.karte.update(dt, t, cam, S, fx, blick);
      if (fx) { for (const q of S) for (const [p, s] of B[q].funken) if (Math.random() < dt * 5 * s) fx.emit(TMP.copy(p).add(V((Math.random() - 0.5) * 0.9 * s, (Math.random() - 0.3) * 0.4, (Math.random() - 0.5) * 0.2)), 1, Math.random() < 0.5 ? 0xff8a30 : 0xffd060, { speed: 0.35, life: 1.0, gravity: -1.2, jitter: 0.5 }); M.glitzer = (p) => fx.emit(p, 14, 0xffe0a0, { speed: 0.6, life: 0.9, gravity: -0.2 }); }
    },
  }, FA = new THREE.Color();
  h.dinge = macheSchlossdinge(h, M, group, { leicht: MO.leicht }); h.personen = macheLeute(h, M, group); h.trophaeen = macheTrophaeen(h, M); h.tafeln = h.personen.tafeln; h.karte = macheKarte(h, M, group); h.besensaal = macheBesensaal(h, M, { gewand: () => ctx.gewandDatei?.() }); if (h.besensaal) h.extras.push(h.besensaal);
  return h;
}
