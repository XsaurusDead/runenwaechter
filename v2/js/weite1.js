// Ebene 1, weite Karte: die großen Orte zwischen Dorf und Waldrand (Falkenburg, Lindenau, Spiegelsee, Weltenbaum, Säulentempel, Riesenkreis, Alter Friedhof,
// Karawanenlager, Aquädukt, Obstgarten). Reine Daten wie layout1.js: gleicher Seed = gleiche Karte auf jedem Gerät.
// waehleOrte() sucht die Plätze (vor dem Gelände), baueOrte() stellt sie auf (wenn das Gelände steht). Jeder Ort hat ein eigenes Koordinatensystem:
// Mitte = 0, +z zeigt zum Weg, der ihn anschließt.

import { MORGENORTE, MORGENBAU, kapelle, stueck } from './morgenorte.js';
// Name, Halbmesser des ganzen Ortes, ebene Fläche (0 = folgt dem Gelände), Abstand zur Kartenmitte (Anteil des Kartenhalbmessers), Lage des Zugangs vor der Mitte
export const ORTE1 = [
  { k: 'burg', name: 'Falkenburg', r: 28, eben: 24, von: 0.40, bis: 0.80, tor: 27 },
  { k: 'see', name: 'Spiegelsee', r: 25, eben: 0, von: 0.36, bis: 0.80, tor: 22 },
  { k: 'linde', name: 'Lindenau', r: 20, eben: 9, von: 0.36, bis: 0.82, tor: 13 },
  { k: 'tempel', name: 'Säulentempel', r: 18, eben: 15, von: 0.36, bis: 0.84, tor: 17 },
  { k: 'baum', name: 'Weltenbaum', r: 18, eben: 7, von: 0.34, bis: 0.80, tor: 10 },
  { k: 'aqua', name: 'Altes Aquädukt', r: 27, eben: 0, von: 0.36, bis: 0.80, tor: 7 },
  { k: 'riesen', name: 'Riesenkreis', r: 15, eben: 12, von: 0.36, bis: 0.86, tor: 12 },
  { k: 'friedhof', name: 'Alter Friedhof', r: 14, eben: 12, von: 0.40, bis: 0.86, tor: 12 },
  { k: 'karawane', name: 'Karawanenlager', r: 12, eben: 10, von: 0.30, bis: 0.82, tor: 10 },
  { k: 'garten', name: 'Obstgarten', r: 15, eben: 0, von: 0.34, bis: 0.84, tor: 12 },
  ...MORGENORTE,
];
const hyp = Math.hypot;

// Plätze suchen: frei von den Hauptorten (feld = [{ x, z, r }]) und den Hauptwegen, untereinander mit Abstand. Der freieste von vielen Würfen gewinnt
export function waehleOrte({ L, r, R, feld, pol, frame }) {
  const O = [];
  for (const T of ORTE1) {
    let best = null;
    for (let i = 0; i < 700; i++) {
      const p = pol(r() * 6.283, R * (T.von + (T.bis - T.von) * Math.sqrt(r()))); if (hyp(p.x, p.z) + T.r > R - 3) continue;
      let l = L.pathDist(p.x, p.z) - T.r * 0.9; for (const q of feld) l = Math.min(l, hyp(q.x - p.x, q.z - p.z) - q.r - T.r); for (const q of O) l = Math.min(l, hyp(q.x - p.x, q.z - p.z) - q.r - T.r);
      l = Math.min(l, 9) + r() * 3; if (!best || l > best.l) best = { ...p, l };
    }
    if (!best || best.l < -5) continue;   // kein Platz auf dieser Karte
    O.push(frame({ ...T, x: best.x, z: best.z, rot: 0 }));
  }
  return O;
}
// Zugang: der Ort dreht sich zum nächsten erreichbaren Knoten des Wegenetzes, der Weg endet am Zugang. knoten = [{ x, z }], feld = Orte, die der Weg nicht kreuzen soll
export function schliesseAn({ L, O, knoten, feld, addPath, way, face, frame }) {
  const quer = (a, b, q) => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return hyp(a.x + dx * t - q.x, a.z + dz * t - q.z); };
  const stoert = (a, b, o) => { let s = 0; for (const q of [...feld, ...O]) if (q !== o && hyp(q.x - a.x, q.z - a.z) > q.r + 1) s += Math.max(0, q.r + 2 - quer(a, b, q)); return s; };
  for (const o of O) {
    let best = null; for (const k of knoten) { const d = hyp(k.x - o.x, k.z - o.z), g = d + stoert(k, o, o) * 9; if (d > o.tor + 3 && (!best || g < best.g)) best = { k, g }; }
    if (!best) continue; o.rot = face(o.x, o.z, best.k.x, best.k.z); frame(o);
    const [x, z] = o.toW(0, o.tor), ziel = { x, z }; let p = way(best.k, ziel, 0.09); if (p.some(([a, b]) => [...feld, ...O].some(q => q !== o && q !== best.k.ort && hyp(q.x - a, q.z - b) < q.r * 0.92 && hyp(q.x - best.k.x, q.z - best.k.z) > q.r + 1))) p = way(best.k, ziel, 0.02);
    addPath(p); knoten.push({ x, z, ort: o });
  }
  // zwei bis drei Querwege zwischen Nachbarn, damit man im Kreis wandern kann
  const paare = []; for (let i = 0; i < O.length; i++) for (let j = i + 1; j < O.length; j++) { const a = zugang(O[i]), b = zugang(O[j]), d = hyp(a.x - b.x, a.z - b.z); if (d > 20 && d < 88) paare.push([d + stoert(a, b, O[i]) * 9, a, b]); }
  paare.sort((a, b) => a[0] - b[0]); let n = 0; for (const [g, a, b] of paare) { if (n >= 4 || g > 96) break; if (L.pathDist((a.x + b.x) / 2, (a.z + b.z) / 2) < 14) continue; addPath(way(a, b, 0.08)); n++; }
}
const zugang = (o) => { const [x, z] = o.toW(0, o.tor); return { x, z }; };

// Spiegelsee: Halbmesser des Wassers, Insel in der Mitte, Damm aus Trittsteinen zum Zugang
export const SEE = { r: 18, insel: 5.6, damm: 1.7 };
// Geländeformel des Sees (h = Höhe ohne See, eben = Höhe des Ufers)
export function seeHoehe(o, h, eben, x, z, smooth) {
  const dx = x - o.x, dz = z - o.z; let d = hyp(dx, dz); if (d > SEE.r + 14) return h; h += (eben - h) * smooth(SEE.r + 14, SEE.r + 4, d);
  const a = Math.atan2(dz, dx); let q = d; if (d > 7) q += 0.9 * Math.sin(a * 2 + o.x) + 0.6 * Math.sin(a * 3 + o.z) + 0.3 * Math.sin(a * 7 + o.x * 2);   // Buchten
  let tief = 1.6 * smooth(SEE.r + 4, SEE.r - 2.5, q); tief *= 1 - smooth(SEE.insel + 3.2, SEE.insel, d);   // die Insel ragt heraus
  const [lx, lz] = o.toL(x, z); if (lz > 0) tief *= 1 - smooth(SEE.damm + 2.6, SEE.damm, Math.abs(lx)) * 0.96;   // Damm
  return h - tief + 0.35 * smooth(SEE.insel + 1, 1, d);
}

// ---- Aufbau. c: { L, q (Würfel), S (Baustein mit Ausweichen), tryTree, felsKreis }
export function baueOrte(c) {
  const { L } = c; L.grossbau = []; L.fackeln = []; L.podeste = [];
  for (const o of L.gross) { o.y = L.heightAt(o.x, o.z); const w = werkzeug(c, o); (BAU[o.k] || MORGENBAU[o.k])(w, o, c); o.camp = w.camp; o.camp2 = w.camp2; o.rast = !!w.rast; }
}
function werkzeug(c, o) {
  const { L, q } = c, qr = (a, b) => a + q() * (b - a), w = {
    q, qr, o, y: o.y,
    // Baustein an festem Platz auf fester Höhe (über dem ebenen Boden des Ortes); col = Halbmesser oder Kapsel [ax, az, bx, bz, r] in Ortskoordinaten
    T(n, lx, lz, ly = 0, rot = 0, s = 1, col = 0) { const [x, z] = o.toW(lx, lz), e = { n, x, z, rot: o.rot + rot, s, dy: 0, y: (o.eben ? o.y : L.heightAt(x, z)) + ly }; L.statics.push(e); if (col) w.kreis(lx, lz, col); return e; },
    // kleines Gerät: weicht aus, wenn der Platz belegt ist, und steht auf dem Boden
    D(n, lx, lz, rot = 0, s = 1, col = 0, dy = 0) { const [x, z] = o.toW(lx, lz); return c.S(n, x, z, o.rot + rot, s, dy, col); },
    plan(name, lx, lz, ly = 0, rot = 0, s = 1) { const [x, z] = o.toW(lx, lz); L.grossbau.push({ plan: name, x, z, y: o.y + ly, rot: o.rot + rot, s }); },
    kreis(lx, lz, rad, tag = 'wall') { const [x, z] = o.toW(lx, lz), k = L.col.addCircle(x, z, rad, tag); k.genau = true; return k; },
    seg(ax, az, bx, bz, rad, tag = 'wall') { const k = L.col.addSeg(...o.toW(ax, az), ...o.toW(bx, bz), rad, tag); k.genau = true; return k; },
    truhe(lx, lz, rot = 0, ly = 0.03, oben = false) { const [x, z] = o.toW(lx, lz); L.chests.push({ id: 'c_' + o.k + (w.n = (w.n || 0) + 1), x, z, y: o.eben ? o.y + ly : undefined, rot: o.rot + rot, oben }); if (!oben) L.col.addCircle(x, z, 0.45, 'chest'); },
    laterne(lx, lz, rot = 0) { const [x, z] = o.toW(lx, lz); L.lanterns.push({ x, z, rot: o.rot + rot }); L.col.addCircle(x, z, 0.22, 'lantern'); },
    fackel(lx, lz, ly) { const [x, z] = o.toW(lx, lz); L.fackeln.push({ x, z, y: ly }); },
    blumen(lx, lz, rad, n, arten) { for (let i = 0; i < n; i++) { const a = q() * 6.283, d = Math.sqrt(q()) * rad, [x, z] = o.toW(lx + Math.cos(a) * d, lz + Math.sin(a) * d); if (L.pathDist(x, z) > 1.4) L.flowers.push({ n: arten[Math.floor(q() * arten.length)], x, z, rot: q() * 6.283, s: qr(0.42, 0.72) }); } },
    klein(n, lx, lz, s) { const [x, z] = o.toW(lx, lz); L.small.push({ n, x, z, rot: q() * 6.283, s }); },
    fels(n, lx, lz, s) { const [x, z] = o.toW(lx, lz), k = { n, x, z, rot: q() * 6.283, s }; L.rocks.push(k); c.felsKreis(L.col, k, 'rock'); },
    baum(n, lx, lz, s, col = 0) { const [x, z] = o.toW(lx, lz); L.trees.push({ n, x, z, rot: q() * 6.283, s, fest: true }); L.col.addCircle(x, z, col || 0.45 * s, 'tree'); },
    ring(n, rad, fn, a0 = 0) { for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; fn(Math.cos(a) * rad, Math.sin(a) * rad, a, i); } },
    // Turm oder Kapelle nach Plan (Grundriss 4 × 4 m, Tür bei x = 1 in der Wand +z): Mauern als Hindernis, die Tür bleibt offen
    turm(name, lx, lz, rot, s, offen = true) { w.plan(name, lx, lz, 0, rot, s); const C = Math.cos(rot), N = Math.sin(rot), p = (x, z) => [lx + (x * C + z * N) * s, lz + (-x * N + z * C) * s], W = (a, b, e, d) => w.seg(...p(a, b), ...p(e, d), 0.22 * s);
      W(-2, -2, 2, -2); W(-2, -2, -2, 2); W(2, -2, 2, 2); W(-2, 2, 0.36, 2); W(1.64, 2, 2, 2); if (!offen) W(0.36, 2, 1.64, 2); return (x, z) => p(x, z); },
  };
  return w;
}

// Ankunft (+z zeigt den Weg entlang): im Rücken der alte Torbogen, vorn Lampions über dem Weg, auf der einen Seite ein Picknick, auf der anderen das Lager eines Händlers
export function ankunft1(c, o) {
  const { L } = c; L.ankunft = o; o.y = L.heightAt(o.x, o.z); o.eben = 1; const w = werkzeug(c, o), { T, D } = w, frei = (x, z, r) => L.pathDist(...o.toW(x, z)) > r + 1.0;
  for (const a of [0, Math.PI]) T('MH_Ruine_Bogen', 0, -6.4, 0, a); for (const s of [-1, 1]) w.seg(s * 1.75, -6.4, s * 2.95, -6.4, 0.42);
  T('MH_Lampionkette', 0, 7.4, 0); for (const s of [-1, 1]) w.kreis(s * 3, 7.4, 0.14);
  if (frei(7.0, 2.2, 1.2)) { T('MH_Tafel_gedeckt', 7.0, 2.2, 0, 0.5); w.seg(7.0 - 0.7, 2.2 + 0.38, 7.0 + 0.7, 2.2 - 0.38, 0.75).niedrig = true; }
  if (frei(-7.4, -2.6, 1.4)) { D('PropWagon', -7.4, -2.6, 0.9, 1, 1.2); w.kreis(-9.3, -4.2, 0.6); } if (frei(-6.6, 3.0, 1)) { T('MH_Lagerfeuer', -6.6, 3.0, 0, 0, 1, 0.75); w.fackel(-6.6, 3.0, 0.7); }
  for (const [n, x, z, r, s, k] of [['MH_Vogeltraenke', 4.6, 5.9, 0, 1, 0.5], ['Bench', -8.7, 3.6, 1.8, 1, 0.6], ['Bench', -6.0, 5.2, 3.4, 1, 0.6], ['WeaponStand', -4.6, -4.2, 0.5, 1.15, 0.6], ['CrateWooden', -9.6, -0.4, 0.4, 1, 0.5], ['Barrel', -5.4, -1.2, 0, 1.05, 0.42], ['BarrelApples', 4.9, -1.2, 0, 1.1, 0.42], ['FarmCrateApple', 5.0, 0.2, 0.5, 1.3, 0.4], ['Blumenwagen', 7.6, -3.0, -0.9, 1, 1.0], ['BucketWooden_1', 5.9, -1.6, 0, 1.2, 0]]) if (frei(x, z, 0.7)) D(n, x, z, r, s, k);
  w.blumen(6.8, 1.6, 4.2, 15, ['Flower_1_Single', 'Flower_7_Single', 'Flower_4_Single']); w.blumen(-7.0, 1.0, 4.2, 13, ['Flower_3_Single', 'Flower_4_Single', 'Flower_2_Single']); if (frei(9.4, -0.6, 0.6)) w.truhe(9.6, -0.6, -Math.PI / 2);
  w.laterne(3.6, -4.8, Math.PI);
}

const HALB = (s, n) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * s);
const BAU = {
  // Falkenburg: Ringmauer aus Bruchstein mit vier Ecktürmen, Torhaus zum Weg, Bergfried hinten, Bresche in der Rückwand; im Hof Lagerleben
  burg(w) {
    const E = 17.6, S = 2.2, st = 4.4, { T, D, q, qr } = w, mauer = (n, lx, lz, rot, ly = 0) => T('NH_' + n, lx, lz, ly - 0.05, rot, S), feld = () => q() < 0.5 ? 'S_Feld_1' : 'S_Feld_2';
    for (const [k, x] of HALB(st, 6).entries()) {
      if (k !== 2 && k !== 3) mauer(k === 0 || k === 5 ? 'S_Fenster' : feld(), x, E, 0); 
      if (k === 2) mauer('S_Ruine_1', x, -E, Math.PI); else if (k !== 3) mauer(feld(), x, -E, Math.PI);   // Bresche hinten
      mauer(k === 1 ? 'S_Ruine_2' : feld(), E, x, Math.PI / 2); mauer(k === 4 ? 'S_Ruine_1' : k === 2 ? 'S_Fenster' : feld(), -E, x, -Math.PI / 2);
    }
    for (const k of [-1, 1]) { w.seg(k * 4.4, E, k * 13.2, E, 0.5); w.seg(E * k, -13.2, E * k, 13.2, 0.5); } w.seg(-13.2, -E, 0, -E, 0.5); w.seg(4.4, -E, 13.2, -E, 0.5);
    // zum Hof hin eine zweite Schale aus Bruchstein (die Bausteine sind innen verputzt wie ein Zimmer)
    for (const [k, x] of HALB(st, 6).entries()) { const innen = (...a) => { mauer(feld(), ...a).nah = true; }; if (k < 2 || k > 3) innen(x, E - 0.62, Math.PI); if (k !== 2 && k !== 3) innen(x, -E + 0.62, 0); if (k !== 1) innen(E - 0.62, x, -Math.PI / 2); if (k !== 4) innen(-E + 0.62, x, Math.PI / 2); }
    // Pflaster: Straße vom Tor zum Bergfried, Rund um den Brunnen; Beet mit Kirschbaum
    for (const z of [13.1, 10.1, 7.1, 4.1, 1.1]) for (const x of [-1.5, 1.5]) T('FloorSquareLarge', x, z, 0.03, Math.floor(q() * 4) * Math.PI / 2, 1.5); for (const [x, z] of [[4.5, 4.1], [4.5, 1.1], [-4.5, 1.1], [7.5, 1.6], [-7.5, 1.1]]) T('FloorSquareLarge', x, z, 0.02, 0, 1.5);
    w.baum('CherryBlossom_2', 11.4, -7.4, 0.8, 0.45); w.blumen(11.4, -7.4, 3.2, 16, ['Flower_4_Single', 'Flower_1_Single', 'Flower_4_Group']); for (const [x, z] of [[8.4, -4.9], [-3.9, 12.9], [3.9, 12.9]]) w.laterne(x, z, x > 0 ? Math.PI : 0); D('StallCartEmpty', 9.4, 10.2, -2.3, 1, 1.0); D('BarrelApples', 7.4, 10.8, 0, 1.1, 0.42); D('FarmCrateCarrot', 7.2, 9.6, 0.5, 1.3, 0.4); D('Banner_1', -5.0, -1.8, 0, 1.3, 0.12); D('Banner_2', 5.0, -1.8, 0, 1.3, 0.12);
    // Zinnen auf den heilen Mauern
    for (const [k, x] of HALB(st, 6).entries()) { if (k < 2 || k > 3) T('NH_T_Kranz', x, E, 7.1, 0, 1); if (k !== 2 && k !== 3) T('NH_T_Kranz', x, -E, 7.1, Math.PI, 1); if (k !== 1) T('NH_T_Kranz', E, x, 7.1, Math.PI / 2, 1); if (k !== 4) T('NH_T_Kranz', -E, x, 7.1, -Math.PI / 2, 1); }
    w.turm('t1', E, E, Math.PI, 2); w.turm('t0', -E, E, Math.PI / 2, 2); w.turm('t0', E, -E, -Math.PI / 2, 2); const kammer = w.turm('t2', -E, -E, 0, 2);
    // Torhaus: zwei Rundtürme und der Bogen dazwischen
    T('WallArchGothic', 0, E, 0, 0, 1.55); for (const k of [-1, 1]) { T('ColumnRound', k * 3.5, E + 1.0, 0, 0, 1.7); w.kreis(k * 3.9, E, 0.95); w.kreis(k * 3.5, E + 1.0, 0.6); T('FlagWall2', k * 3.5, E + 1.62, 4.0, 0, 1.3); w.fackel(k * 2.3, E + 0.8, 3.1); T('TorchMetal', k * 2.35, E + 0.45, 2.7, 0, 1.6); }
    for (const x of [-3, 0, 3]) for (const z of [E - 1.5, E + 1.5, E + 4.5]) T('FloorSquareLarge', x, z, 0.04, 0, 1.5);
    // Bergfried
    const f = w.turm('t1', 0, -6.5, 0, 2.3), [tx, tz] = f(-0.9, -1.0); w.truhe(tx, tz, 0.3, 0.06); for (const x of [-1, 1]) for (const z of [-1, 1]) { const [a, b] = f(x, z); T('FloorSquareLarge', a, b, 0.0, 0, 2.3); T('NH_Boden', a, b, 7.2, 0, 2.3); }
    { const [a, b] = f(1.2, -1.2); D('Barrel', a, b, 0, 1.2, 0.45); const [e, g] = f(-1.3, 0.8); D('WeaponStand', e, g, 1.57, 1.1, 0.5); const [h, i] = f(0.2, -1.5); D('Candles_2', h, i, 0, 1.3); }
    // Schatzkammer im hinteren Eckturm
    { const [a, b] = kammer(0.9, -1.1); w.truhe(a, b, 0, 0.05); for (const x of [-1, 1]) for (const z of [-1, 1]) { const [e, g] = kammer(x, z); T('FloorSquareLarge', e, g, 0, 0, 2); T('NH_Boden', e, g, 6.2, 0, 2); } const [e, g] = kammer(-1.1, -1); D('CrateWooden', e, g, 0.4, 1.2, 0.55); }
    // Hof: Brunnen, Feuer, Waffen, Übungspuppen, Karren, Stroh, Marktstand
    D('RW_Well', 7.2, 4.5, 0.4, 1, 1.3); D('Bench', 9.6, 6.2, 0.6, 1, 0.6); const fx = -6.4, fz = 5.2; T('MH_Lagerfeuer', fx, fz, 0, 0, 1.1, 0.8); w.fackel(fx, fz, 0.7); w.ring(4, 2.5, (x, z, a) => D('Bench', fx + x, fz + z, -a + Math.PI / 2, 0.75, 0.5), 0.5);
    for (const k of [0, 1, 2]) D('Dummy', 13.2, -2.5 - k * 2.6, -1.5, 1.15, 0.35); D('WeaponStand', 14.6, 1.0, -1.57, 1.25, 0.7); D('WeaponStand', -14.6, -4.0, 1.57, 1.25, 0.7); D('PropWagon', -12.2, 9.8, 0.7, 1, 1.2); D('Cart', 11.2, 12.4, 2.2, 1, 1.1); D('StallEmpty', -14.0, 3.0, 1.57, 1, 1.0);
    for (const [n, x, z, r, s, k] of [['Heuballen', 13.6, 8.6, 0.4, 1, 0.85], ['Heuballen', 14.2, 6.6, 1.3, 1, 0.85], ['Barrel', -13.8, 0.6, 0, 1.1, 0.42], ['Barrel', -13.0, 0.0, 1, 1.1, 0.42], ['CrateWooden', 9.8, 14.4, 0.2, 1.1, 0.55], ['CrateWooden', 8.6, 14.8, 0.7, 1, 0.5], ['AnvilLog', -10.8, -2.2, 0.8, 1.1, 0.5], ['Whetstone', -10.4, -3.9, 0.3, 1.1, 0.5], ['Cauldron', -9.6, 1.4, 0, 1.1, 0.5], ['CageSmall', 11.6, -11.4, 0.6, 1.4, 0.6], ['ChainCoil', 9.6, -12.6, 0, 1.3, 0], ['Skull', 6.5, -12.4, 0.6, 1.4, 0], ['BarrelHolder', -14.4, 6.6, 1.57, 1, 0.6]]) D(n, x, z, r, s, k);
    // Schutt an der Bresche
    for (const [x, z, s] of [[2.2, -E + 0.6, 1.8], [1.0, -E + 2.6, 1.4], [3.4, -E - 2.2, 1.6], [3.6, -E + 2.4, 1.2]]) D('Bricks', x, z, q() * 6, s); w.fels('Rock_Medium_2', 5.0, -E - 1.6, 0.8); w.fels('Rock_Medium_1', -1.4, -E - 2.4, 0.9);
    for (const k of [-1, 1]) { T('NH_T_Banner_R', k * 8.8, E + 0.62, 6.2, 0, 1.9); T('NH_T_Banner_R', k * 8.8, -E + 0.62, 6.2, 0, 1.9); w.laterne(k * 5.4, E + 6.5, k > 0 ? 0 : Math.PI); }
    w.camp = [['snake', 'snake', 'snake', 'wolf', 'wolf'], 0, 4, { tight: 5 }]; w.camp2 = [['spider', 'spider', 'snake', 'snake'], 8, -9, { tight: 3 }];
  },
  // Spiegelsee: Insel mit Säulenpavillon und Kirschbaum, Damm aus Trittsteinen, Schilf am Ufer
  see(w, o, c) {
    const { T, D } = w, { L } = c, R = SEE.r; w.insel = true;
    // Wasser ist Hindernis: Kreise füllen es dicht aus, Damm und Insel bleiben frei
    for (const [rad, n] of [[8.7, 22], [12.3, 32], [15.0, 40]]) w.ring(n, rad, (x, z) => { const breit = rad < 10 ? 1.75 : 1.95; if (z > 0 && Math.abs(x) < breit + 1.35) return; const [a, b] = o.toW(x, z); if (L.heightAt(a, b) < o.wasser - 0.45) L.col.addCircle(a, b, breit, 'water').genau = true; });
    { const zb = 11.9, B = stueck(w, c, null, 0, zb, Math.PI / 2, 0), [bx, bz] = o.toW(0, zb), y0 = Math.max(o.wasser + 0.05, L.heightAt(...o.toW(0, zb + 5.6)) - 0.1), e = { n: 'MH_Steinbogenbruecke', x: bx, z: bz, rot: o.rot + Math.PI / 2, s: 1, dy: 0, y: y0 }; L.statics.push(e);   // Steinbogenbrücke zur Insel
      B.boden(6.2, (a, b) => Math.abs(b) < 1.2 && Math.abs(a) <= 5.9 ? [y0 - w.y + 1.75 * Math.cos(Math.min(1, Math.abs(a) / 5.6) * Math.PI / 2) ** 1.35 + 0.05] : []); for (const s of [-1, 1]) B.wand(-5.4, s * 1.42, 5.4, s * 1.42, 0.12); }
    for (const z of [SEE.insel - 0.2, R + 0.4, R + 2.1]) { const k = Math.round(z); const [x, zz] = o.toW((k % 2 ? 0.18 : -0.18), z); L.stones.push({ n: k % 2 ? 'RockPath_Square_Wide' : 'RockPath_Round_Wide', x, z: zz, rot: w.q() * 6.283, s: 0.95 }); }
    const yi = (x, z) => L.heightAt(...o.toW(x, z)) - o.y; o.eben = 1; o.y = L.heightAt(o.x, o.z);
    w.ring(6, 3.5, (x, z, a, i) => { T(i === 4 ? 'ColumnRoundShort' : 'ColumnRound', x, z, -0.25, w.q() * 6, 1.05); w.kreis(x, z, 0.42); }, 0.52); T('FloorDiamond', 0, 0, 0.05, 0.4, 1.9); T('StatueFox', 0, -2.3, 0, 0, 1.15); w.kreis(0, -2.3, 0.85); w.truhe(0, -0.4, 0, 0.12); D('Candles_1', 1.5, -1.6, 0, 1.4); D('Candles_2', -1.5, -1.5, 1, 1.3);
    w.baum('CherryBlossom_2', -3.9, 2.6, 0.62, 0.36); w.blumen(0, 0, 5.2, 22, ['Flower_4_Single', 'Flower_4_Group', 'Flower_1_Single']); o.eben = 0;
    for (const k of [-1, 1]) { w.laterne(k * 2.6, R + 4.6, k > 0 ? 0 : Math.PI); } D('Bench', 5.2, R + 4.6, 0.35, 1, 0.6); D('Barrel', 6.9, R + 4.2, 0, 1, 0.4); D('BucketWooden_1', 7.6, R + 4.7, 0, 1.2);
    for (let i = 0; i < 60; i++) { const a = w.q() * 6.283, d = R + w.qr(0.2, 2.6), [x, z] = o.toW(Math.cos(a) * d, Math.sin(a) * d); if (L.pathDist(x, z) < 2) continue; L.grass.push({ n: 'RW_Reed', x, z, rot: w.q() * 6.283, s: w.qr(0.8, 1.35) }); }
    for (let i = 0; i < 9; i++) { const a = w.q() * 6.283, d = R + w.qr(3.5, 5.5), x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 5 && z > 0) continue; w.fels(['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'][i % 3], x, z, w.qr(0.4, 0.8)); }
    w.camp = [['snake', 'snake', 'spider', 'spider'], 9, R + 6, {}];
  },
  // Lindenau: Dorfplatz unter einer alten Linde (die drei Häuser stellt layout1.js auf)
  linde(w) {
    const { D, T } = w; w.baum('CommonTree_2', 0, 0, 1.75, 0.75); w.ring(5, 2.3, (x, z, a) => { if (Math.abs(a - Math.PI / 2) > 0.4) D('Bench', x, z, -a + Math.PI / 2, 0.8, 0.5); }, 0.31);
    D('RW_Well', 5.2, -3.6, 0.7, 1, 1.3); D('StallEmpty', -5.4, 3.2, 2.0, 1, 1.0); D('StallCartEmpty', 4.8, 4.4, 3.6, 1, 1.0); D('BarrelApples', -4.0, 4.6, 0, 1.1, 0.42); D('FarmCrateApple', -3.2, 5.2, 0.4, 1.3, 0.4); D('Blumenwagen', -6.0, -3.4, 0.9, 1, 1.0); D('Heuballen', 6.8, 0.9, 0.5, 1, 0.85); D('Barrel', 6.2, -1.2, 0, 1, 0.4);
    for (const [x, z] of [[-2.2, 7.6], [2.4, 7.6], [-7.8, 0], [7.9, -3.0]]) w.laterne(x, z, w.q() * 6); w.blumen(0, 0, 6.5, 26, ['Flower_1_Single', 'Flower_2_Single', 'Flower_7_Single', 'Flower_2_Group']);
    w.camp = [['rat', 'rat', 'rat', 'wolf'], 0, 4.5, { tight: 2 }];
  },
  // Säulentempel: Halle aus zwölf hohen Säulen auf Mosaikboden, hinten der steinerne Hirsch
  tempel(w) {
    const { T, D, q, qr } = w, s = 2.05; for (const x of HALB(4.4, 3)) for (const z of HALB(4.4, 6)) T(!x && Math.abs(Math.abs(z) - 6.6) < 1 ? 'FloorDiamond' : 'FloorSquareLarge', x, z, 0.03, (Math.floor(q() * 4)) * Math.PI / 2, 2.2);
    for (const k of [-1, 1]) for (const [i, z] of HALB(4.6, 6).entries()) { const bruch = (i * 7 + (k > 0 ? 3 : 0)) % 5 === 1; T(bruch ? 'ColumnRoundShort' : 'ColumnRound', k * 7.6, z, bruch ? -0.2 : -0.35, q() * 6, bruch ? 2.3 : s); w.kreis(k * 7.6, z, 0.72); if (bruch) { D('Bricks', k * 9.6, z + 0.6, q() * 6, 1.5); T('ColumnRoundShort', k * 9.4, z - 1.2, -0.7, q() * 6, 2.2); w.kreis(k * 9.4, z - 1.2, 0.6); } else if (i % 2) T('FlagWall2', k * 7.0, z, 4.4, -k * Math.PI / 2, 1.5); }
    T('WallArchGothic', 0, 13.8, -0.1, 0, 1.9); for (const k of [-1, 1]) { T('WallBroken', k * 5.6, 13.8, -0.05, 0, 1.9); w.seg(k * 3.0, 13.8, k * 7.4, 13.8, 0.45); w.fackel(k * 5.0, 9.0, 1.0); D('Candles_2', k * 5.0, 9.0, q() * 6, 1.7); D('Candles_1', k * 4.6, -4.0, q() * 6, 1.7); w.fackel(k * 4.6, -4.0, 0.9); T('StatueFox', k * 4.8, -9.6, 0, -k * 0.5, 1.35); w.kreis(k * 4.8, -9.6, 1.05); }
    T('StatueStag', 0, -11.0, -0.1, Math.PI / 2, 2.0); w.kreis(0, -11.0, 1.7); w.truhe(0, -7.6, 0, 0.1); D('Candles_1', 1.6, -7.8, 0, 1.4); D('Candles_1', -1.6, -7.8, 2, 1.4); D('Pot2', 5.9, 4.4, 0, 1.4, 0.4); D('Pot1Broken', -5.8, 2.2, 0, 1.3); D('Pot2Broken', 5.6, -1.2, 0, 1.3); D('Skull', -2.4, 5.2, 0.8, 1.2);
    for (let i = 0; i < 12; i++) w.klein(['Fern_1', 'Fern_2', 'Plant_7_Big'][i % 3], (i % 2 ? 1 : -1) * qr(8.4, 11), qr(-13, 13), qr(0.9, 1.4)); w.blumen(0, -11, 4, 14, ['Flower_3_Single', 'Flower_4_Single', 'Flower_3_Group']);
    w.camp = [['wasp', 'wasp', 'wasp', 'wasp', 'spider'], 0, -2, { fly: true }];
  },
  // Weltenbaum: ein Riese, unter dessen Krone Pilzhäuser, Feenpilze und Laternen stehen
  baum(w) {
    const { D, q, qr } = w; w.baum('TwistedTree_1', 0, 0, 2.5, 2.35); w.truhe(1.2, 3.3, 0.2, 0.05);
    for (const [a, d] of [[0.55, 9.5], [2.6, 10.5], [3.9, 9.0], [5.6, 11.0]]) { const x = Math.cos(a) * d, z = Math.sin(a) * d; D('Pilzhaus', x, z, Math.atan2(-x, -z), 1, 1.55); }
    w.ring(9, 6.3, (x, z, a, i) => { if (Math.abs(x) < 1.8 && z > 0) return; D('Feenpilze', x * qr(0.9, 1.1), z * qr(0.9, 1.1), q() * 6, qr(0.9, 1.4), 0.45); }, 0.2);
    for (let i = 0; i < 46; i++) { const a = q() * 6.283, d = qr(3.6, 14); w.klein(['Mushroom_RedCap', 'Mushroom_Common', 'Fern_1', 'Fern_2', 'Mushroom_Common', 'Clover_2'][i % 6], Math.cos(a) * d, Math.sin(a) * d, qr(0.9, i % 6 === 0 ? 2.2 : 1.6)); }
    for (const [x, z] of [[-2.6, 5.2], [2.8, 5.4], [-7.2, 2.0], [7.6, -2.6], [0.6, -7.8]]) w.laterne(x, z, q() * 6); D('StatueFox', -3.4, 7.6, 0.5, 1, 0.8); D('Bench', 4.6, 7.4, -0.5, 1, 0.6); w.blumen(0, 0, 13, 44, ['Flower_7_Single', 'Flower_7_Group', 'Flower_4_Single', 'Flower_1_Single']);
    w.camp = [['wasp', 'wasp', 'wasp', 'rat', 'rat'], 5, 9, { fly: true }];
  },
  // Aquädukt: eine Reihe hoher Bögen quer durchs Land, in der Mitte eingestürzt; der Weg endet unter dem höchsten Bogen
  aqua(w, o, c) {
    const { T, q } = w, { L } = c, B = 6.8, s = 1.7; for (const [i, x] of HALB(B, 7).entries()) { const bruch = i === 2 || i === 6; const h = Math.min(...[-B / 2, 0, B / 2].map(d => L.heightAt(...o.toW(x + d, 0)))) - o.y;
      if (!bruch) { for (const k of [-0.55, 0.55]) { const e = T('WallArchGothic', x, k, 0, k > 0 ? 0 : Math.PI, s); e.y = o.y + h - 0.25; }
        // zweites Stockwerk: kleinere Bögen, darauf die Wasserrinne
        if (i !== 1 && i !== 5) for (const d of [-1.7, 1.7]) { const e = T('WallArchRoundOvergrown', x + d, 0, 0, i % 2 ? Math.PI : 0, 0.8); e.y = o.y + h + 6.35; } else { const e = T('WallBroken', x + (i === 1 ? -1.8 : -2.0), 0, 0, 0, 1.6); e.y = o.y + h + 6.4; } } else { w.D('Bricks', x, 1.4, q() * 6, 2.0); w.D('Bricks', x + 1.6, -1.2, q() * 6, 1.6); w.fels('Rock_Medium_3', x - 1.2, -0.6, 0.9); const e = T('WallDoubleBroken', x + 1.2, 0.2, 0, 0.3, 1.8); e.y = o.y + h - 0.1; w.seg(x - 0.04, 0.58, x + 2.44, -0.18, 0.48); }
    }
    for (let i = 0; i <= 7; i++) { const x = (i - 3.5) * B; if (i === 7) continue; w.kreis(x, 0, 0.95); const [a, b] = o.toW(x, 0), y = L.heightAt(a, b) - o.y; const e = T('ColumnRound', x, 0, 0, q() * 6, 1.75); e.y = o.y + y - 0.4; }
    for (let i = 0; i < 14; i++) w.klein(['Fern_1', 'Fern_2', 'Plant_7_Big', 'Mushroom_Common'][i % 4], w.qr(-22, 22), w.qr(-2.6, 2.6), w.qr(0.9, 1.5)); w.truhe(-B * 1.05, -3.4, 0.4); w.D('PropWagon', 9.5, 5.5, 1.2, 1, 1.2); w.D('CrateWooden', 7.2, 4.6, 0.3, 1, 0.5); w.D('Barrel', 6.2, 5.2, 0, 1, 0.4);
    w.camp = [['wolf', 'wolf', 'wolf', 'snake'], -5, 6, {}];
  },
  // Riesenkreis: mannshohe und doppelt mannshohe Findlinge im Rund, in der Mitte ein Opferstein
  riesen(w) {
    const { T, D, q, qr } = w; w.ring(9, 8.8, (x, z, a, i) => { if (i === 2) return; const s = [2.3, 1.9, 2.1, 2.5, 1.8, 2.2][i % 6]; T('RW_Menhir', x, z, -0.35, -a + Math.PI / 2 + qr(-0.3, 0.3), s); w.kreis(x, z, 0.95 * s, 'rock'); }, 0.2);
    T('FloorDiamond', 0, 0, 0.05, 0.3, 2.2); T('RW_Menhir', 0, -1.4, -1.5, 0.4, 1.2); w.kreis(0, -1.4, 1.2, 'rock'); w.truhe(0, 1.3, 0, 0.1); w.ring(4, 4.2, (x, z) => { D('Candles_2', x, z, q() * 6, 1.4); w.fackel(x, z, 0.8); }, 0.78); w.blumen(0, 0, 8, 40, ['Flower_1_Single', 'Flower_1_Group', 'Flower_7_Single', 'Flower_3_Single']);
    for (let i = 0; i < 10; i++) w.klein('Pebble_Round_2', qr(-8, 8), qr(-8, 8), qr(1.4, 2.8)); w.camp = [['spider', 'spider', 'spider', 'spider', 'snake'], 0, 3, { tight: 4 }];
  },
  // Alter Friedhof: Kapelle mit Spitzhelm, Grabsteine in Reihen, tote Bäume, Kerzen
  friedhof(w, o, c) {
    const { T, D, q, qr } = w; { const B = kapelle(w, c, 0, -7.0, 0); B.truhe(0, -2.55, 0, 0.17); B.licht(0, -3.4, 1.6); }
    const stein = [['WallHalf', 0.55, 0.3], ['RW_Menhir', 0.42, 0.45], ['ColumnRoundShort', 0.62, 0.22], ['WallHalf', 0.48, 0.28], ['WallBroken', 0.42, 0.4]];
    for (const z of [-1.6, 2.0, 5.6]) for (const x of [-8.4, -5.8, -3.2, 3.2, 5.8, 8.4]) { if (q() < 0.12) continue; const [n, s, k] = stein[Math.floor(q() * stein.length)]; T(n, x + qr(-0.25, 0.25), z + qr(-0.2, 0.2), -0.06, qr(-0.16, 0.16), s); w.kreis(x, z, k, 'prop'); const p = q(); if (p < 0.4) { D('Candles_1', x + 0.3, z + 0.85, q() * 6, 0.9); if (p < 0.2) w.fackel(x + 0.3, z + 0.85, 0.5); } else if (p < 0.7) w.blumen(x, z + 0.9, 0.7, 4, ['Flower_3_Single', 'Flower_4_Single']); else if (p < 0.8) D('Skull', x + 0.4, z + 0.9, q() * 6, 0.9); }
    const P = [[-10.6, -12.4], [-10.6, 8.6], [10.6, 8.6], [10.6, -12.4]].map(([x, z]) => o.toW(x, z)); c.fence(...P[0], ...P[1]); c.fence(...P[1], ...o.toW(-2, 8.6)); c.fence(...o.toW(2, 8.6), ...P[2]); c.fence(...P[2], ...P[3]); c.fence(...P[3], ...P[0]);
    for (const k of [-1, 1]) { T('ColumnRoundShort', k * 2.1, 8.7, -0.1, 0, 1.3); w.kreis(k * 2.1, 8.7, 0.4); w.laterne(k * 3.4, 10.2, k > 0 ? 0 : Math.PI); } w.baum('DeadTree_2', -9, -7.6, 0.8); w.baum('DeadTree_3', 9.2, -6.0, 0.75); w.baum('DeadTree_2', 8.6, 11.2, 0.7); T('StatueFox', 0, 0.8, -0.05, 0, 0.9); w.kreis(0, 0.8, 0.7);
    w.camp = [['wasp', 'wasp', 'wasp', 'rat', 'rat'], 0, 4.5, { tight: 4 }];
  },
  // Karawanenlager: Planwagen im Kreis, Feuer, Marktstände, ein gefesselter Ballon
  karawane(w) {
    const { T, D, q } = w; T('MH_Lagerfeuer', 0, 0, 0, 0, 1.15, 0.85); w.fackel(0, 0, 0.8); w.ring(5, 2.9, (x, z, a, i) => D(i % 2 ? 'Stool' : 'Bench', x, z, -a + Math.PI / 2, i % 2 ? 1.2 : 0.8, i % 2 ? 0.3 : 0.5), 0.3);
    for (const [n, a, d, k] of [['PropWagon', 3.5, 7.2, 1.2], ['PropWagon', 4.5, 7.6, 1.2], ['Blumenwagen', 5.5, 7.2, 1.0], ['PropWagon', 0.1, 7.4, 1.2], ['StallCartEmpty', 2.6, 6.8, 1.0], ['StallEmpty', 0.95, 7.0, 1.0]]) { const x = Math.cos(a) * d, z = Math.sin(a) * d; D(n, x, z, Math.atan2(-x, -z) + (n === 'PropWagon' ? 1.35 : 0), 1, k); }
    D('Ballon', -3.4, -9.2, 0.6, 1, 0.95); D('Picknick', 4.4, -3.2, 0.4, 1); for (const [n, x, z, s, k] of [['Barrel', 5.6, 3.6, 1, 0.4], ['BarrelApples', 4.9, 4.4, 1, 0.4], ['CrateWooden', -5.2, 3.4, 1.1, 0.5], ['CrateWooden', -5.9, 2.4, 1, 0.5], ['FarmCrateCarrot', 3.8, 5.0, 1.3, 0.4], ['Cauldron', -1.9, 4.2, 1, 0.5], ['BucketMetal', -1.0, 4.8, 1.2, 0], ['Rope_2', -4.2, 1.2, 1.2, 0]]) D(n, x, z, q() * 6, s, k);
    for (const [x, z] of [[-3.0, 6.6], [3.0, 6.8], [-8.0, -1.4], [7.8, -4.0]]) w.laterne(x, z, q() * 6); w.truhe(-3.6, -5.0, 0.6, 0.03); w.rast = true;
  },
  // Obstgarten: Apfelbäume in Reihen, Hecken, Körbe, Bienenstöcke
  garten(w, o, c) {
    const { D, q, qr } = w; for (const x of HALB(5.4, 4)) for (const z of HALB(5.6, 3)) if (!(Math.abs(x) < 3 && z > 5)) w.baum('Apfelbaum', x + qr(-0.4, 0.4), z + qr(-0.4, 0.4), qr(0.9, 1.12), 0.36);
    for (const z of [-2.8, 2.8]) for (const x of [-9, -5.4, -1.8, 1.8, 5.4, 9]) if (q() < 0.75) { const [a, b] = o.toW(x, z); c.L.bushes.push({ n: 'Bush_Long_1', x: a, z: b, rot: o.rot + Math.PI / 2 + qr(-0.15, 0.15), s: qr(0.8, 1.0) }); }
    for (const [n, x, z, s, k] of [['BarrelApples', 2.4, 9.4, 1.1, 0.42], ['FarmCrateApple', 3.3, 9.0, 1.4, 0.4], ['FarmCrateApple', 3.6, 9.9, 1.4, 0.4], ['Bienenkoerbe', -11.2, 0.5, 1, 0.9], ['Vogelscheuche', 0.4, 0.2, 1, 0.25], ['Cart', -4.2, 10.0, 1, 1.1], ['BucketWooden_1', -2.2, 8.8, 1.2, 0], ['Vogelhaus', 5.6, 11.0, 1, 0.16], ['Bench', 8.4, 10.6, 1, 0.6]]) D(n, x, z, q() * 6, s, k);
    w.laterne(-1.9, 12.2, Math.PI); w.laterne(1.9, 12.2, 0); w.truhe(9.6, -9.4, 0.5); w.blumen(0, 0, 11, 40, ['Flower_1_Single', 'Flower_3_Single', 'Flower_2_Single', 'Flower_2_Group']); w.camp = [['wolf', 'wolf', 'rat', 'rat'], -6, -7, {}];
  },
};
