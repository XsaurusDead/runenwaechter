// Ebene 2, weite Karte: fünfzehn große Orte zwischen Ankunft, Frostschloss und Gletscherrand. Reine Daten wie layout2.js: gleicher Seed = gleiche Karte.
// waehleOrte2() sucht die Plätze, schliesseAn2() legt die Wege, baueOrte2() stellt alles auf, wenn das Gelände steht. Jeder Ort hat ein eigenes
// Koordinatensystem: Mitte = 0, +z zeigt zum Weg, der ihn anschließt. Bausteine: RF_ und NZ_ (Reifkrone), B2_ (Bergdorf und Burg), WE2_ (Teile der Frosthalle
// aus der Bossarena mit normalem Tageslicht, aussenstoffe() in arenen.js).
import { haus, laterne } from './bauplan2.js';

// Name, Halbmesser des ganzen Ortes, ebene Fläche (0 = folgt dem Gelände), Abstand des Zugangs von der Mitte
export const ORTE2 = [
  { k: 'kloster', name: 'Frostkloster', r: 24, eben: 22, tor: 21 },
  { k: 'festung', name: 'Alte Grenzfestung', r: 23, eben: 21, tor: 20 },
  { k: 'markt', name: 'Wintermarkt', r: 22, eben: 20, tor: 18 },
  { k: 'tempel', name: 'Tempel des Nordlichts', r: 22, eben: 20, tor: 19 },
  { k: 'fischer', name: 'Eisfischerdorf', r: 21, eben: 20, tor: 18 },
  { k: 'graeber', name: 'Gräber der Frostkönige', r: 21, eben: 19, tor: 19 },
  { k: 'wasserfall', name: 'Gefrorener Wasserfall', r: 20, eben: 16, tor: 15 },
  { k: 'mammut', name: 'Mammutfriedhof', r: 19, eben: 16, tor: 15 },
  { k: 'iglu', name: 'Igludorf', r: 18, eben: 16, tor: 15 },
  { k: 'hain', name: 'Nordlichthain', r: 17, eben: 0, tor: 13 },
  { k: 'thermen', name: 'Dampfende Thermen', r: 17, eben: 15, tor: 14 },
  { k: 'turm', name: 'Turm des Eismagiers', r: 16, eben: 14, tor: 13 },
  { k: 'holz', name: 'Holzfällerlager', r: 16, eben: 14, tor: 13 },
  { k: 'schiff', name: 'Gestrandetes Langschiff', r: 17, eben: 15, tor: 14 },
  { k: 'steine', name: 'Steinkreis der Ahnen', r: 13, eben: 11, tor: 10 },
];
const hyp = Math.hypot, PI = Math.PI;

// luft(x, z, r): Abstand zu allem, was schon steht (negativ = belegt). Der freieste von vielen Würfen gewinnt
export function waehleOrte2({ q, R, luft, frame, sites }) {
  const O = [];
  for (const T of ORTE2) {
    let best = null; for (let i = 0; i < 700; i++) { const a = q() * 6.283, d = R * Math.sqrt(0.05 + 0.95 * q()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (d + T.r > R - 3) continue; const l = Math.min(luft(x, z, T.r), 11) + q() * 3; if (!best || l > best.l) best = { x, z, l }; }
    if (!best || best.l < 1.0) continue;   // kein Platz auf dieser Karte
    const o = frame({ ...T, x: best.x, z: best.z, rot: 0 }); O.push(o); sites.push(o);
  }
  return O;
}
// knoten: Punkte des Wegenetzes { x, z, ort? }; blocked(ax, az, bx, bz, ohne): wie stark eine Strecke durch Bauwerke, See oder Spalte führt
export function schliesseAn2({ q, O, knoten, blocked, addPath, frame, pathDist }) {
  const offen = [...O], strecke = (k, o, orte) => {
    let best = null; const rot0 = Math.atan2(k.x - o.x, k.z - o.z), probe = (m) => { const l = m || k, rot = Math.atan2(l.x - o.x, l.z - o.z), t = [o.x + Math.sin(rot) * o.tor, o.z + Math.cos(rot) * o.tor], P = m ? [[k.x, k.z], [m.x, m.z], t] : [[k.x, k.z], t]; let n = 0, len = 0; for (let i = 0; i + 1 < P.length; i++) { n += blocked(...P[i], ...P[i + 1], orte); len += hyp(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); } const w = n * 14 + len; if (!best || w < best.w) best = { w, P, rot, n }; };
    probe(null); const d = hyp(k.x - o.x, k.z - o.z); if (best.n) for (let i = 0; i < 46 && best.n; i++) { const s = 0.25 + q() * 0.6, b = (q() - 0.5) * (14 + i * 1.6); probe({ x: k.x + (o.x - k.x) * s + Math.cos(rot0) * b, z: k.z + (o.z - k.z) * s - Math.sin(rot0) * b }); } else if (d > 40) { const b = (q() - 0.5) * 12, m = { x: (k.x + o.x) / 2 + Math.cos(rot0) * b, z: (k.z + o.z) / 2 - Math.sin(rot0) * b }, w = best; probe(m); if (best === w && !blocked(k.x, k.z, m.x, m.z, orte) && !blocked(m.x, m.z, o.x, o.z, orte)) { best = null; probe(m); } }
    return best;
  };
  while (offen.length) {   // immer der Ort zuerst, der dem Wegenetz am nächsten liegt
    let i0 = 0, bd = 1e9; offen.forEach((o, i) => { for (const k of knoten) { const d = hyp(k.x - o.x, k.z - o.z) - o.r; if (d < bd) { bd = d; i0 = i; } } }); const o = offen.splice(i0, 1)[0];
    let best = null; for (const k of [...knoten].sort((a, b) => hyp(a.x - o.x, a.z - o.z) - hyp(b.x - o.x, b.z - o.z)).slice(0, 7)) { if (hyp(k.x - o.x, k.z - o.z) < o.tor + 2) continue; const b = strecke(k, o, [o, k.ort]); if (!best || b.w < best.w) best = b; }
    if (!best) continue; o.rot = best.rot; frame(o); addPath(best.P); knoten.push({ x: best.P.at(-1)[0], z: best.P.at(-1)[1], ort: o });
  }
  // Querwege zwischen Nachbarn: So wandert man im Kreis statt überall denselben Weg zurück
  const Z = knoten.filter(k => k.ort), paare = []; for (let i = 0; i < Z.length; i++) for (let j = i + 1; j < Z.length; j++) { const d = hyp(Z[i].x - Z[j].x, Z[i].z - Z[j].z); if (d > 24 && d < 96) paare.push([d, Z[i], Z[j]]); }
  paare.sort((a, b) => a[0] - b[0]); let n = 0; for (const [, a, b] of paare) { if (n >= 6) break; if (pathDist((a.x + b.x) / 2, (a.z + b.z) / 2) < 14 || blocked(a.x, a.z, b.x, b.z, [a.ort, b.ort])) continue; addPath([[a.x, a.z], [b.x, b.z]]); n++; }
}

// ---- Aufbau. K = { L, col, S, light, chest, camp, r, rnd } aus layout2.js (r = eigener Würfel der Orte)
export function baueOrte2(K) { for (const o of K.L.gross) { o.y = K.L.heightAt(o.x, o.z); BAU[o.k](werkzeug(K, o), o, K); } }
// Teile der Frosthalle, deren Ursprung in der Wand liegt: Höhe der Füße über dem Boden
const AB = { WE2_RitterFigur: 1.6 };
export function werkzeug(K, o) {
  const { L, r } = K, w = {
    welt: (x, z) => o.toW(x, z), q: r, qr: (a, b) => a + r() * (b - a), O: PI / 2,
    // T: feste Höhe über dem ebenen Boden · D: steht auf dem Schnee, wie er dort liegt
    T: (n, x, z, rot = 0, s = 1, cr = 0, p = {}) => { const [a, b] = o.toW(x, z); return K.S(n, a, b, o.rot + rot, s, 0, cr, p.tag || 'ding', { ...p, y: o.y + (p.ly || 0) - 0.05 - (AB[n] || 0) * s }); },
    D: (n, x, z, rot = 0, s = 1, cr = 0, dy = -0.04, p = {}) => { const [a, b] = o.toW(x, z); return K.S(n, a, b, o.rot + rot, s, dy, cr, p.tag || 'ding', p); },
    kreis: (x, z, r, tag = 'wand') => { const k = L.col.addCircle(...o.toW(x, z), r, tag); k.genau = true; return k; }, seg: (ax, az, bx, bz, r, tag = 'wand') => { const k = L.col.addSeg(...o.toW(ax, az), ...o.toW(bx, bz), r, tag); k.genau = true; return k; },
    an: (a, d) => [Math.sin(a) * d, Math.cos(a) * d],   // a = 0 liegt am Zugang; Blick nach außen = a, zur Mitte = a + π
    ring: (n, rad, fn, a0 = 0) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.2832; fn(Math.sin(a) * rad, Math.cos(a) * rad, a, i); } },
    // freistehende Wand aus Teilen der Frosthalle: zwei Felder Rücken an Rücken
    wand: (n, x, z, rot = 0, s = 1, hinten = n) => { w.T(n, x, z, rot, s); w.T(hinten, x, z, rot + PI, s); const c = Math.cos(rot) * 3.5 * s, d = Math.sin(rot) * 3.5 * s; w.seg(x - c, z + d, x + c, z - d, 1.0 * s); },
    // Mauerzug aus gleichen Stücken (Breite b), Schauseite zeigt nach außen (rechts der Laufrichtung a → b); luecke: Nummern, die eingestürzt sind
    zug: (n, b, ax, az, bx, bz, r = 0.9, luecke = [], s = 1) => { const dx = bx - ax, dz = bz - az, len = hyp(dx, dz), m = Math.max(1, Math.round(len / (b * s))), rot = Math.atan2(-dz, dx); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m, x = ax + dx * t, z = az + dz * t, h = len / m / 2; if (luecke.includes(i)) { w.D('RF_FelsKlein', x + w.qr(-1, 1), z + w.qr(-1, 1), r * 9, 1.2, 0.55); w.D('RF_Geroell', x, z, rot, 0.8, 0, -0.1); continue; } w.T(Array.isArray(n) ? n[i % n.length] : n, x, z, rot, s, 0, { sx: len / m / b / s }); w.seg(x - dx / len * (h - r * 0.6), z - dz / len * (h - r * 0.6), x + dx / len * (h - r * 0.6), z + dz / len * (h - r * 0.6), r); } },
    // Wachturm: drei Seiten zu, vorn offen
    wachturm: (x, z, rot) => { const c = Math.cos(rot), d = Math.sin(rot), P = (a, b) => [x + a * c + b * d, z - a * d + b * c]; w.seg(...P(-1.85, -1.95), ...P(1.85, -1.95), 0.2); for (const s of [-1.85, 1.85]) w.seg(...P(s, -1.95), ...P(s, 1.95), 0.2); },
    haus: (art, x, z, rot) => { haus(K, art, ...o.toW(x, z), o.rot + rot); },
    huette: (x, z, rot, s = 1) => { const e = w.D('RF_Blockhuette', x, z, rot, s, 3.0 * s, -0.06, { tag: 'prop' }), c = Math.cos(rot), d = Math.sin(rot), P = (a, b) => [x + a * c + b * d, z - a * d + b * c]; w.licht(...P(0.98 * s, 2.7 * s), 1.85 * s, 'lamp', 0.9); w.licht(...P(-1.4 * s, 3.2 * s), 1.3 * s, 'lamp', 0.4); return e; },
    // Jagdhütte zum Hineingehen: Wände als Strecken, die Tür bleibt offen
    jagd: (x, z, rot) => { w.T('RK_Jagdhuette', x, z, rot); const c = Math.cos(rot), d = Math.sin(rot), P = (a, b) => [x + a * c + b * d, z - a * d + b * c], S = (a, b, e, f) => w.seg(...P(a, b), ...P(e, f), 0.2); S(-2.8, 3.2, -0.95, 3.2); S(0.9, 3.2, 2.8, 3.2); S(-2.8, -3.2, 2.8, -3.2); S(-2.8, 3.2, -2.8, -3.2); S(2.8, 3.2, 2.8, -3.2); w.licht(...P(0, -0.6), 2.2, 'lamp', 1.1); w.licht(...P(0, 4.0), 2.0, 'lamp', 0.8); return P; },
    hunde: (L) => { for (const [x, z, a] of L) w.D('RK_Schlafhund', x, z, a, w.qr(0.9, 1.1), 0.4, -0.02); },
    schlitten: (x, z, a) => w.D('RK_Hundeschlitten', x, z, a, 1, 0, -0.03, { seg: [2.6, 0.5] }), eislicht: (x, z, s = 1) => { w.D('RK_Eislaterne', x, z, x * 2, s, 0.35 * s, -0.03, { tag: 'lantern' }); w.licht(x, z, 0.6 * s, 'crystal', 0.55); },
    iglu: (x, z, rot, s = 1) => { w.D('RF_Iglu', x, z, rot, s, 2.4 * s, -0.06, { tag: 'prop' }); const c = Math.cos(rot), d = Math.sin(rot); w.licht(x - 1.05 * s * c + 2.75 * s * d, z + 1.05 * s * d + 2.75 * s * c, 0.96 * s, 'lamp', 0.8); },
    lampe: (x, z, rot = 0) => laterne(K, ...o.toW(x, z), o.rot + rot), licht: (x, z, y, c, k = 1, p = {}) => K.light(...o.toW(x, z).flatMap((v, i) => i ? [y, v] : [v]), c, k, p),
    feuer: (x, z, s = 1, topf = false) => { const [a, b] = o.toW(x, z); L.fires.push({ x: a, z: b, r: 3.4 }); w.D('RF_Lagerfeuer', x, z, r() * 6, s, 0.75 * s, -0.02, { tag: 'feuer' }); K.light(a, 1.0, b, 'fire', 1.5, { fire: 1 }); if (topf) w.D('RF_Kochtopf', x + 1.7, z + 0.5, 0.4, 1, 0.5); },
    // Feuerbecken der Frosthalle mit kaltem Licht
    becken: (x, z, s = 1.1, c = 'rune') => { w.T('WE2_Becken', x, z, 0, s, 0.85 * s); w.licht(x, z, 1.7 * s, c, 1.0); },
    quelle: (x, z, rad) => { const [a, b] = o.toW(x, z); if (!o.eben) L.ebne(a, b, rad + 1.6); L.springs.push({ x: a, z: b, r: rad }); w.D('RF_Quelle', x, z, r() * 6, rad / 1.9, 0, -0.10); },
    kristall: (x, z, s = 1, gross = true, c = 0) => { const [a, b] = o.toW(x, z), rad = (gross ? 1.1 : 0.55) * s; L.crystals.push({ x: a, z: b, s, rad, rot: r() * 6.283, n: gross ? 'RF_KristallGross' : 'RF_KristallMittel', c }); L.col.addCircle(a, b, rad, 'kristall'); },
    klein: (n, x, z, s = 1, glow = 0) => { const [a, b] = o.toW(x, z); L.small.push({ n: 'RF_' + n, x: a, z: b, rot: r() * 6.283, s, ...(glow ? { glow: 1 } : {}) }); },
    baum: (n, x, z, s = 1) => { const [a, b] = o.toW(x, z); L.trees.push({ n: 'RF_' + n, x: a, z: b, rot: r() * 6.283, s, col: 1 }); L.col.addCircle(a, b, 0.4 * s, 'tree'); },
    truhe: (x, z, rot = 0) => { const [a, b] = o.toW(x, z); K.chest(`c_${o.k}${w.n = (w.n || 0) + 1}`, a, b, o.rot + rot); }, lager: (x, z, mobs, p = {}) => { const [a, b] = o.toW(x, z); K.camp(`l2_${o.k}${w.m = (w.m || 0) + 1}`, a, b, mobs, { wake: 18, ...p }); },
  };
  return w;
}
// Tannen und Gräser rund um einen Ort, außerhalb der Bauten (a0…a1: Winkel, d0…d1: Abstand)
const saum = (w, n, d0, d1, frei = 0.45) => { const N = ['TanneGross', 'TanneMittel', 'TanneKlein', 'TanneMittel', 'Frostbirke', 'TanneKahl']; for (let i = 0; i < n; i++) { const a = frei + (i + w.q() * 0.8) / n * (6.283 - 2 * frei), d = w.qr(d0, d1); w.baum(N[Math.floor(w.q() * N.length)], ...w.an(a, d), w.qr(0.8, 1.25)); } };
const halme = (w, n, d0, d1) => { for (let i = 0; i < n; i++) { const a = w.q() * 6.283, d = w.qr(d0, d1); w.klein(w.q() < 0.7 ? 'Schneegras' : w.q() < 0.5 ? 'Schneehaufen' : 'Frostfarn', ...w.an(a, d), w.qr(0.7, 1.2)); } };

// Ankunft: hinter dem Portal führt der Weg durch einen alten Torbogen. Links das Lager der Kundschafter (Zelte, Feuer, Schlittenhunde, Wachturm), rechts eine
// warme Quelle unter dem Nordlichtbaum und ein Mammut, das seit der Eiszeit im Eis steht. Hier kämpft niemand
export function ankunft2(K) {
  const { L } = K, o = L.ankunft; o.y = L.heightAt(o.x, o.z); const w = werkzeug(K, o), { O, qr } = w, weg = (x, z, r) => { const [a, b] = o.toW(x, z); return L.pathDist(a, b) > r + 1.4; }, zu = (x, z, a, b) => Math.atan2(a - x, b - z);
  w.T('RF_Bogen', 0, -9.0, 0, 1.15); for (const s of [-1, 1]) { w.kreis(s * 2.6, -9.0, 0.6); w.D('RF_Statue', s * 4.4, -5.2, -s * O, 1.15, 0.85, -0.04, { tag: 'wall' }); w.D('RF_Banner', s * 4.6, -9.0, 0, 1.2, 0.15); for (const z of [-2.6, -7.4, -12.6, -17.4]) w.eislicht(s * 3.1, z, 1.15); }
  // Lager der Kundschafter
  const fx = -9.4, fz = -8.0; if (weg(fx, fz, 1.6)) { w.feuer(fx, fz, 1.15, true); for (const a of [0.9, 2.6, 5.2]) w.D('RF_Baumstamm', fx + Math.sin(a) * 2.7, fz + Math.cos(a) * 2.7, a, 0.5, 0.5, -0.05); }
  for (const [x, z] of [[-14.6, -4.6], [-13.0, -13.4]]) if (weg(x, z, 2.6)) { w.D('RF_Zelt', x, z, zu(x, z, fx, fz), 1.05, 1.7, -0.05, { tag: 'zelt' }); w.licht(x + (fx - x) * 0.4, z + (fz - z) * 0.4, 1.6, 'lamp', 0.8); }
  if (weg(-18.4, -10.0, 2.4)) { w.T('RK_Wachturm', -18.4, -10.0, 1.2, 1, 0, { tag: 'wall' }); w.wachturm(-18.4, -10.0, 1.2); w.licht(-18.4, -10.0, 9.4, 'fire', 0.8); }
  if (weg(-7.6, -2.0, 2.4)) { w.schlitten(-8.0, -2.0, 0.25); w.hunde([[-5.4, -3.4, 1.0], [-6.6, -4.2, 3.0], [-4.9, -1.6, 5.0]]); }
  for (const [n, x, z, a, s, cr, p] of [['RK_Hundehuette', -11.6, 0.6, 2.6, 1, 1.0], ['RK_Skistaender', -16.6, -0.6, 2.2, 1, 0.5], ['RF_Waffenstaender', -9.2, -14.6, 0.4, 1.1, 0.65], ['RF_Kiste', -17.2, -6.6, 0.4, 1, 0.55], ['RF_Fass', -16.6, -7.8, 0, 1, 0.42], ['RF_Kiste', -10.6, -15.8, 1.0, 0.9, 0.5], ['RF_Holzstapel', -14.6, -9.2, O, 1, 0.8], ['RK_Fahnenreihe', -12.4, -18.4, 0.1, 0.9, 0, { seg: [4.2, 0.15] }], ['RK_Fellrahmen', -6.4, -13.4, 0.6, 1, 0, { seg: [0.8, 0.3] }],
    ['RF_Nordlichtbaum', 8.4, -4.4, 0.6, 1.7, 0.7, { tag: 'tree' }], ['RF_Schneemann', 6.4, 0.2, -2.2, 1.05, 0.65], ['RF_Eisschwan', 16.6, -3.2, -1.9, 1.6, 1.1], ['RF_Runenstein', 7.0, -14.8, -0.8, 1.3, 0.95, { tag: 'menhir' }], ['RF_Runenstein', 17.4, -16.8, -1.2, 1.4, 1.0, { tag: 'menhir' }]]) if (weg(x, z, 1.2)) w.D(n, x, z, a, s, cr, -0.04, p);
  if (weg(12.8, -11.6, 4.0)) { w.D('RK_Frostmammut', 12.8, -11.6, zu(12.8, -11.6, 0, -2.0), 1.1, 3.4, -0.08, { tag: 'eis' }); w.licht(10.6, -8.4, 2.6, 'crystal', 1.2); } if (weg(11.6, -3.6, 1.8)) w.quelle(11.6, -3.6, 1.8); w.licht(8.4, -4.4, 6.4, 0x7affc8, 1.0);
  for (const [x, z, s, c] of [[17.6, -8.0, 1.2, 1], [8.6, -17.6, 1.0, 0], [18.0, -12.6, 0.8, 0]]) if (weg(x, z, 1.4)) w.kristall(x, z, s, true, c);
  if (weg(-15.8, -2.2, 0.6)) w.truhe(-17.6, -3.0, O); w.lampe(-4.6, -11.4, PI); w.lampe(5.0, -11.6, PI); w.D('RF_Wegweiser', 3.9, -13.8, 0.4, 1, 0.3);
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, x = s * qr(4.6, 18), z = qr(-18, 1), [a, b] = o.toW(x, z); if (L.pathDist(a, b) > 3 && Math.hypot(x - 12.8, z + 11.6) > 4.4) w.klein(['Schneegras', 'Eisblume', 'Frostfarn', 'Leuchtpilze', 'Schneegras', 'Frostbeeren'][i % 6], x, z, qr(0.9, 1.3), i % 6 === 1 || i % 6 === 3); }
}
// Wegränder: alle paar Schritte etwas zu sehen (Beerenbüsche, Eislaternen, Zäune, Steinmänner, Holz, junge Tannen …), dazu Trittsteine auf dem Weg.
// ok(x, z, r): Platz neben dem Weg frei · weg(x, z): Wegstück ohne Brücke, Eis oder Ort
const RAND2 = ['busch', 'busch', 'licht', 'licht', 'licht', 'zaun', 'zaun', 'fels', 'fels', 'pilze', 'pilze', 'kristall', 'kristall', 'steinmann', 'holz', 'stamm', 'tannen', 'tannen', 'wehe', 'wehe', 'blumen', 'fahne', 'rar'], RAR2 = ['RF_Schneemann', 'RK_Knochenhaufen', 'RK_Eisskulptur_Wolf', 'RF_Runenstein', 'RK_Hundeschlitten'];
export function wegrand2({ L, S, light, r, ok, weg }) {
  const klein = (n, x, z, s, glow) => ok(x, z, 0.1) && L.small.push({ n: 'RF_' + n, x, z, rot: r() * 6.283, s, ...(glow ? { glow: 1 } : {}) }), qr = (a, b) => a + r() * (b - a); let stapel = [], sd = 1, rar = 0;
  for (const P of L.paths) for (let i = 0, rest = 6; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], len = hyp(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len; let t = rest;
    for (; t < len; t += qr(6.5, 9.5)) { const mx = ax + ux * t, mz = az + uz * t; if (!weg(mx, mz)) continue; if (r() < 0.62) { const q = qr(-0.4, 0.4); S('RF_Trittsteine', mx - uz * q, mz + ux * q, r() * 6.283, qr(0.8, 1.05), -0.02); }
      if (!stapel.length) stapel = RAND2.map(v => [r(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]); const k = stapel[stapel.length - 1], u = { zaun: 0.5, fels: 0.8, stamm: 1.3, holz: 0.9, rar: 1.2, tannen: 0.8 }[k] || 0.6; sd = -sd;
      for (const g of [sd, -sd]) { const d = u + qr(1.9, 2.6), x = mx - uz * g * d, z = mz + ux * g * d, zu = Math.atan2(uz * g, -ux * g), W = (a, b) => [x + ux * a - uz * g * b, z + uz * a + ux * g * b]; if (!ok(x, z, u)) continue; stapel.pop();
        if (k === 'busch') { klein('Busch', x, z, qr(0.75, 1.05)); klein('Frostbeeren', ...W(1.2, 0.3), qr(0.8, 1.1)); klein('Frostbeeren', ...W(-1.1, 0.5), qr(0.7, 1)); klein('Schneehaufen', ...W(0.3, 1.3), 0.8); }
        else if (k === 'licht') { S('RK_Eislaterne', x, z, r() * 6, qr(1.1, 1.4), -0.05, 0.4, 'lantern'); light(x, 0.7, z, 'crystal', 0.6); for (const a of [-0.7, 0.8]) klein('Eisblume', ...W(a, 0.3), qr(0.8, 1.1), 1); }
        else if (k === 'zaun') { for (const a of [-1.6, 1.6]) { const [e, f] = W(a, 0); if (ok(e, f, 0.3)) S('RF_Zaun', e, f, Math.atan2(-uz, ux), 1, -0.06, 0, 'ding', { seg: [1.45, 0.15] }); } klein('Schneegras', ...W(0.4, 0.4), 1); klein('Schneehaufen', ...W(-1.2, 0.7), 0.7); }
        else if (k === 'fels') { const s = qr(0.9, 1.35); S('RF_FelsKlein', x, z, r() * 6.283, s, -0.12, 0.55 * s, 'rock'); klein('Frostfarn', ...W(0.9, -0.2), 0.9); klein('Schneehaufen', ...W(-0.9, 0.5), 0.8); }
        else if (k === 'pilze') { S('RF_Stumpf', x, z, r() * 6.283, qr(0.7, 1), -0.06, 0.5); for (const a of [-0.9, 0.7, 1.3]) klein('Leuchtpilze', ...W(a, qr(-0.3, 0.7)), qr(0.7, 1.1), 1); }
        else if (k === 'kristall') { const s = qr(0.8, 1.2); S('RF_KristallMittel', x, z, r() * 6.283, s, -0.1, 0.5 * s, 'kristall'); light(x, 0.8, z, 'crystal', 0.5); klein('Eisbrocken', ...W(0.9, 0.3), 0.5); klein('Eisblume', ...W(-0.8, 0.2), 0.9, 1); }
        else if (k === 'steinmann') { S('RF_Steinmann', x, z, r() * 6, qr(0.9, 1.2), -0.05, 0.4); klein('Schneegras', ...W(0.6, 0.1), 1.1); }
        else if (k === 'holz') S('RF_Holzstapel', x, z, Math.atan2(-uz, ux), qr(0.8, 1), -0.06, 0.8);
        else if (k === 'stamm') S('RF_Baumstamm', x, z, Math.atan2(-uz, ux) + qr(-0.3, 0.3), 0.75, -0.08, 0, 'ding', { seg: [2.2, 0.36] });
        else if (k === 'tannen') for (const [a, b, n] of [[0, 0.2, 'TanneKlein'], [1.9, 0.9, 'TanneKlein'], [-2.0, 1.3, 'Frostbirke']]) { const [e, f] = W(a, b); if (!ok(e, f, 0.7)) continue; const s = n === 'TanneKlein' ? qr(0.7, 1.1) : 0.75; L.trees.push({ n: 'RF_' + n, x: e, z: f, rot: r() * 6.283, s, col: 1 }); L.col.addCircle(e, f, 0.3 * s, 'tree'); }
        else if (k === 'wehe') { klein('Schneewehe', ...W(0, 0.6), 0.8); for (const a of [-1.2, 0, 1.1]) klein('Schneegras', ...W(a, qr(-0.3, 0.3)), qr(0.8, 1.2)); }
        else if (k === 'blumen') for (let j = 0; j < 6; j++) klein(j % 3 ? 'Eisblume' : 'Schneegloeckchen', ...W(qr(-1.4, 1.4), qr(-0.3, 1.2)), qr(0.7, 1.1), j % 3 === 1);
        else if (k === 'fahne') { S('RF_Pfosten', x, z, zu, 0.95, -0.06, 0.4); klein('Schneehaufen', ...W(0.8, 0.3), 0.7); }
        else { const n = RAR2[rar++ % RAR2.length]; S(n, x, z, n === 'RK_Hundeschlitten' ? Math.atan2(-uz, ux) : zu, n === 'RK_Eisskulptur_Wolf' ? 1.2 : 1, -0.05, n === 'RK_Hundeschlitten' ? 0 : 0.8, 'ding', n === 'RK_Hundeschlitten' ? { seg: [2.2, 0.5] } : {}); }
        break; } }
    rest = Math.max(1, t - len); }
}
export const BAU = {
  // Frostkloster: Mauern mit vier Ecktürmen, Kapelle, Kreuzgarten mit Brunnen, Friedhof der Mönche und ein Schlafhaus
  kloster(w) {
    const { O } = w, X = 16.4, V = 15.2, H = -17.0; for (const [x, z, a] of [[-X, V, -0.8], [X, V, 0.8], [-X, H, -2.3], [X, H, 2.3]]) { w.T('RF_Mauerturm', x, z, a, 1, 2.5, { tag: 'wall' }); w.licht(x, z, 9.6, 'candle', 0.4); }
    w.zug('RF_Mauer', 7.7, 3.2, V, X - 2.4, V, 0.95); w.zug('RF_Mauer', 7.7, -X + 2.4, V, -3.2, V, 0.95); w.zug('RF_Mauer', 7.7, X - 2.4, H, -X + 2.4, H, 0.95); w.zug('RF_Mauer', 7.7, X, V - 2.4, X, H + 2.4, 0.95); w.zug('RF_Mauer', 7.7, -X, H + 2.4, -X, V - 2.4, 0.95, [2]);
    w.T('RF_Bogen', 0, V, 0, 1.1); for (const s of [-1, 1]) { w.kreis(s * 2.45, V, 0.55); w.T('RF_Kandelaber', s * 3.4, V + 2.4, 0, 1, 0.35, { tag: 'lantern' }); w.licht(s * 3.4, V + 2.4, 2.9, 'lamp', 1.0); }
    w.haus('Kapelle', 0, -8.6, 0); w.haus('C', 11.0, -10.0, -0.5); w.T('B2_Brunnen', 0, 5.4, 0.4, 1, 1.4, { tag: 'wall' }); for (const s of [-1, 1]) for (const z of [11.2, 1.4]) { w.T('RF_Statue', s * 3.6, z, -s * O, 1, 0.8, { tag: 'wall' }); }
    for (let i = 0; i < 11; i++) { const c = i % 3, z = 8.6 - Math.floor(i / 3) * 3.4; w.T('RF_Grabstein', -12.6 + c * 2.5, z, w.qr(-0.15, 0.15), w.qr(0.95, 1.2), 0.4); if (i % 4 === 1) w.klein('Eisblume', -12.6 + c * 2.5, z + 0.8, 1.1, 1); } w.T('RF_Sarkophag', -9.2, -6.0, 0.2, 1, 0, { seg: [1.2, 0.6] }); w.T('RF_Eisgrab', -13.2, -9.4, 0.7, 0.95, 1.0);
    w.T('RF_Glocke', 9.6, 9.6, -0.6, 1.1, 0, { seg: [1.4, 0.5] }); for (const [x, z, n] of [[7.2, 3.6, 'Frostbeeren'], [8.8, 2.2, 'Busch'], [10.8, 4.4, 'Frostbeeren'], [12.2, 1.6, 'Frostfarn'], [9.8, 0.2, 'Busch'], [7.4, 0.4, 'Eisblume'], [12.4, 4.2, 'Eisblume']]) w.klein(n, x, z, 1.1, n === 'Eisblume'); w.baum('Rankenbaum', 12.2, 10.6, 0.95); w.T('RF_Zauberbuch', 6.0, -4.4, -0.5, 1, 0.5); w.T('RF_Kerzen', 5.0, -4.6, 0, 1, 0.3); w.licht(5.0, -4.6, 1.0, 'candle', 0.8);
    for (const [x, z, a] of [[-4.8, -1.6, O], [5.4, 8.4, -O], [-5.4, 9.0, O], [11.6, -4.0, PI]]) w.lampe(x, z, a); for (const z of [12.6, 8.6]) for (const s of [-1, 1]) w.T('RF_Bodenplatte', s * 1.0, z, 0, 0.5, 0, { ly: 0.04 });
    w.truhe(-13.2, 12.0, 2.4); w.truhe(5.2, -14.4, PI); w.lager(0, 1.6, ['frostritter', 'frostlaterne', 'frostritter']); w.lager(-10, 2.0, ['schneegeist', 'schneegeist', 'schneegeist'], { wake: 12 }); halme(w, 16, 19, 23);
  },
  // Alte Grenzfestung: halb eingestürzter Mauerring mit drei Türmen, Zelte der Besatzung, Wachfeuer
  festung(w) {
    const { O } = w, X = 15.4, V = 14.0, H = -15.4, M = ['B2_MauerA', 'B2_MauerB']; w.T('B2_TurmB', -X, V, -0.8, 0.95, 2.7, { tag: 'wall' }); w.T('B2_TurmC', X, V, 0.8, 0.9, 1.9, { tag: 'wall' }); w.T('B2_TurmA', X, H, 2.3, 0.95, 2.65, { tag: 'wall' }); w.licht(-X, V, 14, 'fire', 0.7); w.licht(X, H, 14, 'fire', 0.7);
    w.zug(M, 7.75, 3.4, V, X - 2.0, V, 0.95); w.zug(M, 7.75, -X + 2.6, V, -3.4, V, 0.95); w.zug(M, 7.75, X, V - 2.2, X, H + 2.6, 0.95, [1]); w.zug(M, 7.75, X - 2.6, H, -X + 1.0, H, 0.95, [2]); w.zug(M, 7.75, -X, H + 1.0, -X, V - 2.6, 0.95, [0, 2]);
    w.T('RF_Bogen', 0, V, 0, 1.15); for (const s of [-1, 1]) { w.kreis(s * 2.6, V, 0.6); w.T('RF_Banner', s * 4.9, V + 1.45, 0, 1.2, 0.22); w.T('RF_Frostfackel', s * 3.4, V + 1.3, 0, 1.4, 0, { ly: 2.0 }); w.licht(s * 3.4, V + 1.7, 2.9, 'torch', 0.9); }
    w.T('RF_SaeuleBruch', -11.0, H + 2.6, 1, 1, 1.0); w.haus('A', 9.0, -8.2, -0.6);
    for (const [x, z, a] of [[-8.6, 7.6, 1.0], [-8.8, -7.0, 2.2]]) w.D('RF_Zelt', x, z, a + 0, 1.05, 1.7, -0.05, { tag: 'zelt' }); w.feuer(-4.2, 0.4, 1.1, true); for (const [x, z, a] of [[-5.8, 2.6, 0.9], [-6.2, -2.2, 2.4], [-2.6, -2.4, 4.0]]) w.D('RF_Schlafplatz', x, z, a, 1);
    w.D('RF_Waffenstaender', 4.6, 9.6, -0.2, 1.1, 0.65); w.D('RF_Waffenstaender', 7.4, 9.8, 0.2, 1.1, 0.65); w.D('RF_Kiste', 10.6, 7.2, 0.4, 1, 0.55); w.D('RF_Kiste', 11.4, 6.0, 1.0, 0.9, 0.5); w.D('RF_Fass', 11.8, 7.4, 0, 1, 0.42); w.D('RF_Fass', 12.4, 4.6, 0, 1, 0.42); w.schlitten(9.0, 3.6, 0.5); w.hunde([[10.8, 1.4, 1.0], [11.8, 2.4, 3.0], [9.6, 0.8, 5.0]]); w.D('RK_Hundehuette', 13.0, 0.2, -1.4, 1, 1.0); w.T('RK_Wachturm', -11.4, 1.6, 1.2, 1, 0, { tag: 'wall' }); w.wachturm(-11.4, 1.6, 1.2); w.licht(-11.4, 1.6, 9.4, 'fire', 0.8); w.D('RK_Skistaender', 2.0, 11.6, 0.1, 1, 0.5); w.D('RF_Holzstapel', 3.4, -11.6, 0.2, 1, 0.8); w.D('RF_Mammutschaedel', 0, -11.4, 0, 1.0, 1.4, -0.1); w.licht(0, -10.4, 1.2, 'rune', 0.5);
    for (const [x, z] of [[-4.6, 9.8], [5.6, 2.6], [2.4, -5.4]]) w.lampe(x, z, 0); w.truhe(-12.4, 10.6, 2.2); w.truhe(12.0, -12.2, -0.8); w.lager(-3, 3.4, ['frostritter', 'frostwolf', 'frostritter', 'frostwolf']); w.lager(4.6, -5.0, ['frostlaterne', 'frostritter'], { wake: 12 }); halme(w, 14, 18, 22);
  },
  // Wintermarkt: große geschmückte Tanne, Häuser im Halbkreis, Stände unter Fellzelten, Schneemänner und Eisfiguren
  markt(w) {
    const { O, an } = w; w.T('RF_Schmucktanne', 0, -1.0, 0.4, 2.0, 1.2, { tag: 'tree' }); for (const [y, k] of [[2.2, 1.0], [5.0, 0.9], [8.4, 0.7]]) w.licht(0, -1.0, y, 'candle', k); w.ring(7, 3.4, (x, z, a, i) => w.D(i % 2 ? 'RF_Kiste' : 'RF_Fass', x, z - 1.0, a, i % 2 ? 0.55 : 0.6, 0.32));
    w.haus('D', ...an(PI, 14.6), 0); w.haus('B', ...an(2.22, 15.2), 2.22 + PI); w.haus('A', ...an(-2.24, 15.4), -2.24 + PI); w.haus('C', ...an(1.5, 15.6), 1.5 + PI); w.haus('A', ...an(-1.46, 16.0), -1.46 + PI);
    // Stände: Zeltdach, davor Kiste und Fass als Theke
    for (const [a, d] of [[0.74, 11.6], [1.06, 10.0], [-0.72, 11.6], [-1.04, 10.2]]) { const [x, z] = an(a, d), r = a + PI; w.D('RF_Zelt', x, z, r, 0.95, 1.5, -0.05, { tag: 'zelt' }); const c = Math.cos(r), s = Math.sin(r), P = (u, v) => [x + u * c + v * s, z - u * s + v * c]; w.D('RF_Kiste', ...P(-1.5, 2.6), r, 0.9, 0.5); w.D('RF_Fass', ...P(1.5, 2.5), r, 0.9, 0.4); w.licht(...P(0, 2.4), 1.7, 'lamp', 0.7); }
    w.feuer(-4.6, 5.0, 1, true); w.feuer(5.2, -6.2, 1); w.D('RF_Schneemann', ...an(0.36, 13.6), 0.36 + PI, 1.1, 0.7); w.D('RF_Schneemann', ...an(-0.36, 13.4), -0.36 + PI + 0.3, 0.95, 0.6); for (const [a, s, n] of [[2.7, 1.15, 'RK_Eisskulptur_Wolf'], [-2.7, 1.1, 'RF_Eisschwan']]) { w.D(n, ...an(a, 7.0), a + PI, s, 0.8); w.licht(...an(a, 7.0), 1.6, 'crystal', 0.6); } for (const a of [0.98, -0.98]) w.D('RK_Fahnenreihe', ...an(a, 14.2), a, 0.9, 0, -0.05, { seg: [4.2, 0.15] }); w.ring(6, 5.2, (x, z) => w.eislicht(x, z - 1.0), 0.5); w.schlitten(...an(0.2, 11.2), 1.3); w.hunde([[...an(0.42, 10.6), 2.0], [...an(0.46, 11.8), 4.0]]);
    w.ring(8, 9.0, (x, z, a, i) => { if (i !== 4) w.lampe(x, z, a + PI); }, 0.39); w.D('RF_Schlitten', ...an(0.62, 15.4), 0.4, 1, 1.0); w.D('RF_Glocke', ...an(-0.52, 16.6), -0.5 + PI, 1, 0, -0.05, { seg: [1.4, 0.5] }); w.D('RF_Wegweiser', 3.0, 17.4, 0.3, 1, 0.3); w.D('RF_Holzstapel', ...an(1.86, 13.8), 0.6, 1, 0.8);
    w.truhe(...an(2.72, 13.8), 2.72 + PI); w.lager(0, 6.4, ['frostwolf', 'schneegeist', 'frostwolf', 'schneegeist']); halme(w, 14, 18.5, 21.5);
  },
  // Tempel des Nordlichts: offene Säulenhalle aus Eis, hinten der Thron, Fenster aus buntem Glas in frei stehenden Wänden
  tempel(w) {
    const { O } = w; for (const x of [-2.05, 2.05]) for (const z of [15.0, 10.9, 6.8, 2.7, -1.4, -5.5, -9.6]) w.T('RF_Bodenplatte', x, z, 0, 1, 0, { ly: 0.02 }); w.T('WE2_Thron', 0, -17.4, 0, 1.0); w.seg(-6.6, -17.2, 6.6, -17.2, 0.35); w.seg(-3.2, -15.9, 3.2, -15.9, 1.2); w.seg(-2.0, -14.6, 2.0, -14.6, 1.2); w.seg(-0.4, -13.3, 0.4, -13.3, 0.6); w.T('WE2_Ritter', -4.4, -17.5, PI, 1.0); w.T('WE2_Ritter', 4.4, -17.5, PI, 1.0); w.licht(0, -12.8, 3.4, 'rune', 1.3);
    for (const s of [-1, 1]) { [12.6, 6.4, 0.2, -6.0].forEach((z, i) => { if (s > 0 && i === 1) { w.T('RF_SaeuleBruch', s * 6.4, z, 0.6, 1.4, 1.2); return; } w.T('WE2_Saeule', s * 6.4, z, i * 1.3, 1.0, 1.45); });
      for (const z of [3.4, -4.6]) { w.wand('WE2_Fenster', s * 12.8, z, -s * O, 1.0); for (const g of ['WE2_Glas1', 'WE2_Glas2']) w.T(g, s * 12.8 - s * (g === 'WE2_Glas1' ? 0.35 : -0.35), z, -s * O + (g === 'WE2_Glas1' ? 0 : PI), 1.0); w.licht(s * 11.0, z, 3.6, s > 0 ? 0x7affc8 : 0xa88aff, 0.8); }
      w.wand('WE2_Ritter', s * 12.8, -12.4, -s * O, 1.0); w.T('WE2_Strebe', s * 12.6, 8.2, -s * O, 1.0, 0.8); w.becken(s * 3.6, -10.6, 1.25); w.becken(s * 3.8, 15.6, 1.1); w.T('RF_Statue', s * 9.4, 13.6, PI, 1.25, 0.95, { tag: 'wall' }); w.kristall(s * 15.6, -15.2, 1.4, true, s > 0 ? 1 : 0); w.kristall(s * 16.4, 8.4, 1.1, true); }
    w.T('WE2_Kristall', 9.0, 7.0, 0.6, 1.0, 1.3); w.T('RF_Runenkreis', 0, -2.6, 0, 1.3, 0, { ly: 0.10 }); w.T('RF_Schwebekristall', 0, -2.6, 0, 1.2, 0.9); w.licht(0, -2.6, 3.2, 'crystal', 1.0); w.T('RF_Frostaltar', 0, -10.8, 0, 1.0, 1.0);
    w.truhe(-3.0, -13.2); w.truhe(12.2, 14.0, -2.4); w.lager(0, 3.4, ['frostritter', 'frostlaterne', 'frostlaterne', 'frostritter']); w.lager(0, -7.4, ['schneegeist', 'schneegeist'], { wake: 12 }); halme(w, 14, 18, 21);
  },
  // Eisfischerdorf: Hütten rund um einen zugefrorenen Teich, Angellöcher, Schlitten und Räucherfeuer
  fischer(w) {
    const { O, an } = w; w.T('NZ_See', 0, -2.0, 0.6, 1.02, 0, { ly: 0.10 }); for (const [x, z, a] of [[3.6, -5.0, 2.0], [-1.6, -7.2, 1.0]]) { w.T('RK_Eisangelplatz', x, z, a, 1, 0, { ly: 0.13 }); w.T(a > 1.5 ? 'RF_Kiste' : 'RF_Fass', x + 1.6, z + 0.4, a, 0.75, 0.36, { ly: 0.1 }); }
    w.T('RK_Hundeschlitten', 0.6, -2.0, 0.7, 1, 0, { ly: 0.12, seg: [2.6, 0.5] }); w.T('RF_Eisscholle', 7.6, -4.0, 1, 0.9, 0.9, { ly: 0.05 }); w.T('RF_Eisscholle', -7.4, -5.6, 2, 0.8, 0.8, { ly: 0.05 });
    w.huette(...an(2.5, 15.6), 2.5 + PI); w.huette(...an(-2.36, 15.8), -2.36 + PI, 0.95); for (const [x, z, a] of [[-4.4, 0.2, 2.6], [5.0, 0.8, -2.2]]) { w.T('RK_Eisfischerhuette', x, z, a, 1, 1.5, { ly: 0.10, tag: 'wall' }); w.licht(x, z, 1.7, 'lamp', 0.8); } for (const [a, d, t] of [[1.24, 12.6, 0.2], [1.44, 13.0, 0.3], [-2.0, 12.4, 1.2]]) w.D('RK_Fischgestell', ...an(a, d), t + PI / 2, 1, 0, -0.04, { seg: [1.6, 0.4] }); w.D('RK_Bootswrack', ...an(1.42, 16.6), 0.5, 1.1, 0, -0.1, { seg: [1.7, 1.0] }); w.D('RK_Schlittenlager', ...an(-1.32, 15.6), -1.32 + PI, 1, 0, -0.04, { tag: 'wall' }); { const [x, z] = an(-1.32, 17.0), c = Math.cos(-1.32 + PI) * 2.5, d = Math.sin(-1.32 + PI) * 2.5; w.seg(x - c, z + d, x + c, z - d, 0.45); } w.haus('C', ...an(PI, 17.0), 0);
    for (const [a, d, r] of [[1.9, 14.6, 1.9 + O], [-1.86, 14.4, -1.86 + O], [0.62, 13.8, 0.6]]) { const [x, z] = an(a, d); w.D('RF_Zaun', x, z, r, 1, 0, 0, { seg: [1.5, 0.15] }); } w.feuer(...an(0.72, 10.8), 1, true); w.feuer(...an(-0.70, 11.4), 1); for (const [a, d, t] of [[0.95, 11.6, 1.0], [-0.95, 12.2, 4.0]]) w.D('RF_Schlafplatz', ...an(a, d), t, 1);
    w.D('RF_Holzstapel', ...an(1.0, 14.8), 0.6, 1, 0.8); w.D('RF_Fass', ...an(1.62, 12.2), 0, 1, 0.42); w.D('RF_Fass', ...an(1.68, 13.2), 0, 0.9, 0.4); w.D('RF_Kiste', ...an(-1.62, 11.8), 0.7, 1, 0.55); w.D('RF_Totempfahl', ...an(-0.36, 16.4), -0.36 + PI, 1.05, 0.55); w.D('RF_Schneemann', ...an(0.42, 15.4), 0.4 + PI, 1, 0.6);
    for (let i = 0; i < 16; i++) { const a = w.q() * 6.283; w.klein('Eisschilf', ...an(a, 11.2 + w.q() * 1.2).map((v, k) => k ? v - 2.0 : v), w.qr(0.8, 1.3)); } for (const a of [0.3, -0.3, 2.0, -1.9, 3.0]) w.lampe(...an(a, a > 1.5 || a < -1.5 ? 12.8 : 14.6), a + PI);
    w.truhe(...an(2.02, 17.2), 2.02 + PI); w.lager(0, 9.6, ['eisskorpion', 'frostwolf', 'frostwolf']); w.lager(0, -7.0, ['eisskorpion', 'eisskorpion'], { wake: 13 }); halme(w, 12, 18, 20.5);
  },
  // Gräber der Frostkönige: Allee aus steinernen Rittern, am Ende das Mausoleum mit den Sarkophagen
  graeber(w) {
    const { O } = w; for (const s of [-1, 1]) for (const z of [15.4, 10.2, 5.0, -0.2]) { w.T('RF_Bodenplatte', s * 5.2, z, 0, 0.62, 0, { ly: 0.06 }); w.T('WE2_RitterFigur', s * 5.2, z, -s * O, 1.45, 1.15, { ly: 0.10 }); if (z === 10.2 || z === -0.2) { w.T('RF_Kandelaber', s * 2.9, z + 2.6, 0, 1, 0.35, { tag: 'lantern' }); w.licht(s * 2.9, z + 2.6, 2.9, 'lamp', 0.9); } }
    w.T('WE2_Fenster', 0, -15.6, 0, 1.12); w.T('WE2_Eisfall', 0, -15.7, PI, 1.12); w.wand('WE2_Ritter', -8.2, -14.8, 0.18, 1.05); w.wand('WE2_Ritter', 8.2, -14.8, -0.18, 1.05); w.seg(-4.2, -15.8, 4.2, -15.8, 1.0); for (const s of [-1, 1]) { w.T('WE2_Strebe', s * 4.3, -15.2, 0, 1.0); w.T('RF_Eisgrab', s * 13.4, -9.4, -s * 0.9, 1.15, 1.2); w.T('RF_Statue', s * 12.8, -4.0, -s * O, 1.2, 0.9, { tag: 'wall' }); w.becken(s * 3.2, -8.4, 1.2, 'crystal'); }
    w.T('RF_Thron', 0, -12.6, 0, 0.95, 0, { seg: [2.2, 1.2] }); w.licht(0, -10.4, 2.6, 'heart', 1.1); for (const [x, z, a] of [[-6.8, -8.2, 0.5], [6.8, -8.2, -0.5], [-9.4, -2.4, O], [9.4, -2.4, -O]]) { w.T('RF_Sarkophag', x, z, a, 1.1, 0, { seg: [1.2, 0.6] }); w.licht(x, z, 1.9, 'crystal', 0.45); }
    for (const [x, z] of [[-10.6, 9.4], [-13.0, 6.2], [10.8, 8.4], [13.2, 11.0], [-9.8, 13.6], [11.4, 3.6], [-12.4, 1.8]]) w.T('RF_Grabstein', x, z, w.qr(-0.4, 0.4), w.qr(1, 1.3), 0.42); for (const [x, z] of [[-10.0, 8.4], [11.0, 9.4], [12.6, 4.4], [-12.0, 12.4]]) w.klein('Eisblume', x, z, 1.1, 1); w.T('RF_Runenstein', 0, 1.4, 0, 1.2, 0.9); w.licht(0, 1.9, 1.8, 'rune', 0.7); w.D('RF_Schatzhaufen', 2.6, -12.4, 0.5, 1.2, 0.6);
    w.truhe(-2.8, -11.4); w.truhe(14.0, -0.4, -O); w.lager(0, 6.6, ['frostritter', 'frostritter', 'schneegeist']); w.lager(0, -5.4, ['frostritter', 'frostlaterne', 'schneegeist'], { wake: 12 }); halme(w, 14, 17.5, 20.5);
  },
  // Gefrorener Wasserfall: Felskessel, in dessen Mitte ein Sturzbach zu Eis erstarrt ist; davor ein Becken mit Eisbrücke
  wasserfall(w, o, K) {
    const F = ['B2_FelsA', 'B2_FelsC', 'B2_FelsB'], fels = (n, x, z, a, s, o) => { w.T(n, x, z, a, s, 0, o); const c = Math.cos(a) * s, d = Math.sin(a) * s; w.seg(x - c * 3.6 - d * 3.0, z + d * 3.6 - c * 3.0, x + c * 3.3 - d * 3.0, z - d * 3.3 - c * 3.0, 1.75 * s); };   // auch von hinten fest
    for (const [i, a] of [2.02, 2.52, -2.02, -2.52].entries()) { const [x, z] = w.an(a, 15.4); fels(F[i % 3], x, z, a + PI, 1.05, { ly: 0.0 }); } fels('B2_FelsB', -5.6, -15.8, 0.12, 1.15); fels('B2_FelsC', 5.6, -15.8, -0.12, 1.15); fels('B2_FelsA', 0, -18.6, 0, 1.25);
    w.seg(-15.4, -4.4, -10.0, -12.6, 2.0); w.seg(15.4, -4.4, 10.0, -12.6, 2.0); w.seg(-10.0, -13.6, 10.0, -13.6, 2.0); w.T('RK_Frostfall', 0, -11.8, 0, 1.1); w.seg(-6.4, -13.2, 6.4, -13.2, 2.2); w.licht(0, -10.6, 3.6, 'crystal', 1.3); w.licht(-3.4, -10.8, 1.2, 0x7ad8ff, 0.8); w.licht(3.4, -10.8, 1.2, 0x7ad8ff, 0.8);
    w.T('NZ_See', 0, 0.2, 0.9, 0.62, 0, { ly: 0.10 }); w.T('RK_Eisbogenbruecke', 0, 1.2, 0, 1, 0, { ly: 0.05 }); for (const s of [-1, 1]) w.seg(-5.6, 1.2 + s * 1.6, 5.6, 1.2 + s * 1.6, 0.2, 'gelaender').niedrig = 1; { const [x, z] = w.welt(0, 1.2); K.L.stege.push({ x, z, c: Math.cos(o.rot), s: Math.sin(o.rot), y: o.y + 0.12, hoch: 1.55, l: 7, b: 1.3 }); } for (const [x, z, s] of [[-8.6, -8.4, 0.7], [8.4, -9.0, 0.8]]) w.D('RF_Eisnadeln', x, z, s * 7, s, 1.3 * s, -0.2); for (const [x, z, s, c] of [[-9.8, -6.8, 1.2, 0], [9.6, -7.4, 1.3, 1], [-11.4, -1.6, 0.8, 0], [11.2, 0.4, 0.9, 0]]) w.kristall(x, z, s, true, c); for (const [x, z] of [[-6.6, -1.9], [7.3, -2.3], [-5.6, -8.0], [6.0, -7.8]]) { w.klein('Leuchtpilze', x, z, 1.1, 1); w.klein('Eisblume', x + 0.8, z + 0.5, 1, 1); }
    w.D('RF_Gletscherfels', -13.4, 4.0, 0.7, 0.9, 1.9, -0.3); w.D('RF_Eisfels', 12.6, 6.2, 2, 1.1, 1.1, -0.1); w.D('RF_Eisschwan', -2.6, -1.8, 1.0, 1, 0.75); w.D('RF_Eisschwan', 2.4, 4.2, 4.0, 0.9, 0.7); w.lampe(4.4, 9.8, -1.2); w.lampe(-4.6, 9.4, 1.2); w.feuer(7.4, 5.0, 1); w.D('RF_Schlafplatz', 9.2, 4.2, 1.1, 1); w.D('RF_Kiste', 9.6, 6.0, 0.5, 0.9, 0.5);
    w.truhe(7.6, -5.2, -0.6); w.truhe(-9.2, -10.2, 0.8); w.lager(0, 6.4, ['eisskorpion', 'eisskorpion', 'frostlaterne', 'schneegeist']); saum(w, 7, 17, 19.5, 0.7); halme(w, 14, 9, 16);
  },
  // Mammutfriedhof: Gerippe von Riesen und Mammuts zwischen Eisnadeln
  mammut(w) {
    const G = (x, z, a, s) => { w.D('RF_Riesenrippen', x, z, a, s, 0, -0.15); const c = Math.cos(a) * 4.4 * s, d = Math.sin(a) * 4.4 * s, u = Math.sin(a) * 3.0 * s, v = Math.cos(a) * 3.0 * s; for (const q of [-1, 1]) w.seg(x - c * 0.6 + u * q, z + d * 0.6 + v * q, x + c * 0.77 + u * q, z - d * 0.77 + v * q, 0.4 * s, 'knochen'); };
    w.D('RK_Walgerippe', -1.0, -5.5, 0.35, 0.95, 0, -0.1); { const c = Math.cos(0.35), d = Math.sin(0.35); for (const q of [-1, 1]) w.seg(-1.0 - 7.4 * c + 2.9 * q * d, -5.5 + 7.4 * d + 2.9 * q * c, -1.0 + 7.4 * c + 2.9 * q * d, -5.5 - 7.4 * d + 2.9 * q * c, 0.7, 'knochen'); } G(8.4, 4.4, 1.9, 1.0); w.D('RF_Riesenschaedel', -12.0, -8.6, -1.2, 1.55, 2.6, -1.0, { tag: 'knochen' }); w.licht(-11.0, -8.0, 1.6, 'crystal', 0.9); for (const [x, z, a, s] of [[5.4, -14.4, 0.4, 1.35], [-8.6, 6.6, 1.7, 1.2], [13.4, -3.2, -1.0, 1.1], [1.8, 6.4, 2.7, 1.0], [-14.4, 3.6, 1.2, 1.0], [-2.4, -14.2, 0.1, 1.2]]) w.D('RF_Mammutschaedel', x, z, a, s, 1.4 * s, -0.2, { tag: 'knochen' });
    for (const [x, z, s] of [[-7.6, -13.2, 1.0], [11.4, -11.6, 1.2], [14.0, 8.0, 0.9], [-14.4, 8.6, 1.1]]) w.D('RF_Eisnadeln', x, z, s * 5, s, 1.5 * s, -0.25); w.D('RF_Eisgrab', 13.4, 2.0, -1.2, 1.1, 1.1, -0.1); w.D('RF_Totempfahl', 4.0, 12.6, 0, 1.15, 0.6); w.D('RF_Runenstein', -4.4, 11.8, 0.3, 1.05, 0.8); w.licht(-4.4, 12.1, 1.6, 'rune', 0.6); w.schlitten(-6.2, 11.6, 0.5); w.D('RK_Knochenhaufen', 5.8, 9.2, 0.4, 1.2, 0.9); w.D('RK_Knochenhaufen', -11.4, -13.0, 2.4, 1.3, 0.9); w.D('RF_Waffenstaender', -10.6, 9.4, 1.4, 1, 0.6);
    for (let i = 0; i < 10; i++) w.klein(i % 2 ? 'Eisbrocken' : 'Leuchtpilze', ...w.an(w.q() * 6.283, w.qr(3, 14)), w.qr(0.7, 1.1), i % 2 ? 0 : 1); w.lampe(3.4, 14.2, PI); w.truhe(-3.0, -5.4, 0.4); w.truhe(-13.6, -5.0, 1.6); w.lager(-2, 2.4, ['eisskorpion', 'eisskorpion', 'frostwolf', 'frostwolf']); w.lager(6, -5, ['frostritter', 'schneegeist'], { wake: 13 }); saum(w, 6, 17, 18.6, 0.8); halme(w, 16, 6, 17);
  },
  // Igludorf: Iglus im Kreis um Totempfahl und Feuer, Schneeburgen für die Schneeballschlacht
  iglu(w) {
    const { an } = w; w.D('RF_Totempfahl', 0, -1.6, 0, 1.45, 0.7); w.feuer(0, 2.6, 1.1, true); for (const [a, s] of [[0.98, 1.0], [1.86, 1.1], [2.72, 1.0], [-2.72, 1.05], [-1.86, 0.95], [-0.98, 1.1]]) w.iglu(...an(a, 11.2), a + PI, s);
    w.D('RF_Schneeburg', ...an(0.46, 12.6), 0.46 + PI + 0.4, 1, 0, 0, { seg: [1.8, 1.0] }); w.D('RF_Schneeburg', ...an(-0.46, 12.8), -0.46 + PI - 0.4, 1, 0, 0, { seg: [1.8, 1.0] }); for (const [x, z, a] of [[3.6, 7.8, 3.4], [-3.8, 8.0, 2.8], [6.0, 0.6, -1.4]]) w.D('RF_Schneemann', x, z, a, w.qr(0.85, 1.1), 0.65);
    for (const [x, z, a] of [[-2.4, 3.6, 1.0], [2.2, 4.2, 5.0], [-2.2, 0.8, 2.2]]) w.D('RF_Schlafplatz', x, z, a, 1); w.schlitten(-5.6, 0.6, 1.4); w.hunde([[-4.6, -2.0, 0.6], [-3.6, -3.0, 2.4], [-7.0, -2.0, 4.0], [4.0, 5.4, 1.0]]); w.D('RK_Hundehuette', 7.4, 3.6, -1.4, 1, 1.0); w.D('RK_Fischgestell', 3.6, -6.4, 0.3, 1, 0, -0.04, { seg: [1.6, 0.4] }); w.D('RK_Fellrahmen', -3.4, -7.0, -0.4, 1, 0, -0.04, { seg: [0.8, 0.3] }); for (const a of [1.42, -1.42]) w.D('RK_Fahnenreihe', ...an(a, 13.8), a, 0.9, 0, -0.05, { seg: [4.2, 0.15] }); w.D('RF_Holzstapel', 5.0, -4.4, 0.5, 1, 0.8); w.D('RF_Fass', 6.4, -3.6, 0, 1, 0.42); w.D('RF_Kiste', -5.6, -5.2, 0.5, 1, 0.55); w.D('RF_Nordlichtbaum', 0, -13.4, 0, 1.3, 0.6); w.licht(0, -13.4, 4.6, 0x7affd0, 0.9); w.D('RF_Eisangel', -7.2, 7.0, 0, 1, 0.6);
    for (const a of [0.2, -0.2, 1.42, -1.42, 2.3, -2.3]) w.lampe(...an(a, Math.abs(a) < 0.3 ? 14.6 : 8.4), a + PI); w.truhe(1.8, -9.6, 0.2); w.lager(0, 6.6, ['frostwolf', 'eisskorpion', 'frostwolf']); saum(w, 9, 15.8, 17.4, 0.6); halme(w, 14, 14, 17.5);
  },
  // Nordlichthain: ein uralter Nordlichtbaum, um ihn seine Schößlinge, warme Quellen und leuchtende Blumen
  hain(w) {
    const { an } = w; w.D('RF_Nordlichtbaum', 0, -1.0, 0.7, 2.5, 1.3, -0.1, { tag: 'tree' }); for (const [y, c, k] of [[9.6, 0x7affc0, 1.3], [7.2, 0xa88aff, 1.0], [4.4, 0x6ad8ff, 0.9]]) w.licht(0, -1.0, y, c, k); w.ring(7, 9.6, (x, z, a, i) => { if (!i) return; w.D('RF_Nordlichtbaum', x, z, a * 3, w.qr(0.95, 1.35), 0.5, -0.05, { tag: 'tree' }); w.licht(x, z, 4.2, i % 2 ? 0x7affc8 : 0x9a9aff, 0.7); });
    w.quelle(-4.8, 4.4, 1.9); w.quelle(5.6, 2.6, 1.6); for (let i = 0; i < 30; i++) { const a = w.q() * 6.283, d = w.qr(2.8, 13); w.klein(['Schneegloeckchen', 'Eisblume', 'Leuchtpilze', 'Frostfarn'][i % 4], ...an(a, d), w.qr(0.8, 1.3), i % 4 === 1 || i % 4 === 2 ? 1 : 0); } for (const [a, d, s] of [[2.6, 5.8, 1.0], [-2.4, 6.4, 1.1], [1.7, 13.2, 1.2], [-1.6, 13.0, 1.0]]) w.kristall(...an(a, d), s, d > 9, 0);
    w.D('RF_Schwebekristall', 3.2, 9.8, 0, 0.9, 0.8); w.D('RF_Schwebekristall', -3.2, 10.0, 0, 0.9, 0.8); w.D('RF_Frostaltar', 0, -5.6, 0, 1, 1.0); w.ring(8, 7.2, (x, z) => w.eislicht(x, z - 1.0, 1.1), 0.39); w.truhe(0, -7.6, PI); w.lager(0, 5.4, ['schneegeist', 'schneegeist', 'frostlaterne'], { wake: 14 }); saum(w, 8, 14.6, 16.4, 0.7);
  },
  // Dampfende Thermen: Badehäuser, warme Becken in Stufen, Laternen. Wer badet, heilt
  thermen(w) {
    const { an } = w; for (const [x, z, r] of [[0, -1.0, 3.2], [-6.2, 2.4, 2.2], [6.0, 3.0, 2.0], [-4.8, -7.0, 2.0], [5.4, -6.6, 2.3]]) { w.quelle(x, z, r); const n = Math.round(r * 2.4); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + w.q() * 0.5; if (w.q() < 0.35) continue; w.D(w.q() < 0.6 ? 'RF_FelsKlein' : 'RF_Eisbrocken', x + Math.cos(a) * (r + 1.5), z + Math.sin(a) * (r + 1.5), a * 3, w.qr(0.6, 1.0), 0, -0.05); } }
    w.huette(...an(2.62, 13.4), 2.62 + PI, 0.95); w.huette(...an(-2.62, 13.4), -2.62 + PI, 0.95); w.haus('C', ...an(PI, 13.6), 0); for (const [x, z, a] of [[-11.0, -1.4, 1.5], [11.2, -1.0, -1.5]]) w.D('RF_Zelt', x, z, a, 1, 1.6, -0.05, { tag: 'zelt' }); w.feuer(10.0, 5.8, 1); w.D('RF_Schlafplatz', 8.4, 7.0, 1.0, 1); w.D('RF_Fass', -9.0, 1.4, 0, 1, 0.42); w.D('RF_Fass', -9.6, 2.4, 0, 0.9, 0.4); w.D('RF_Holzstapel', 9.4, -7.6, 0.8, 1, 0.8); w.D('RF_Schneemann', -8.4, 7.6, 2.4, 1, 0.65); for (const a of [0.62, -0.62]) w.D('RK_Fahnenreihe', ...an(a, 13.0), a, 0.8, 0, -0.05, { seg: [3.8, 0.15] }); for (const [x, z] of [[-3.0, 3.8], [3.0, 3.6], [-3.4, -4.4], [3.0, -4.4]]) w.eislicht(x, z); w.D('RK_Eisskulptur_Wolf', 0, 9.8, 0, 1.1, 0.7);
    for (const [x, z, a] of [[-3.0, 7.4, 0.6], [3.2, 7.6, -0.6], [-8.6, -3.4, 1.4], [8.8, -3.0, -1.4], [0, -5.6, PI]]) w.lampe(x, z, a); for (let i = 0; i < 16; i++) w.klein(['Leuchtpilze', 'Frostfarn', 'Schneegloeckchen', 'Busch'][i % 4], ...an(w.q() * 6.283, w.qr(8.6, 12.4)), w.qr(0.8, 1.2), i % 4 ? 0 : 1); w.baum('Rankenbaum', -11.4, 7.6, 1.0); w.baum('Rankenbaum', 12.0, 9.2, 0.9);
    w.truhe(0, -9.4); w.lager(0, 5.8, ['schneegeist', 'frostwolf', 'schneegeist']); saum(w, 7, 15.4, 16.6, 0.7); halme(w, 10, 13, 16);
  },
  // Turm des Eismagiers: hoher Rundturm, Bannkreis aus Runensteinen, Bücher und schwebende Kristalle
  turm(w) {
    const { an } = w; w.T('B2_TurmA', 0, -3.0, 0, 1.12, 3.1, { tag: 'wall' }); w.licht(0, -3.0, 22, 'rune', 1.3); w.licht(0, 0.6, 2.6, 'lamp', 0.9); w.ring(9, 10.4, (x, z, a, i) => { if (!i) return; w.T('RF_Runenstein', x, z, a + PI, 1.05, 0.8, { tag: 'menhir' }); w.licht(x, z, 1.7, 'rune', 0.5); }); w.T('RF_Runenkreis', 0, 5.2, 0, 1.25, 0, { ly: 0.05 });
    for (const [x, z, s] of [[-5.4, 1.0, 1.0], [5.4, 1.0, 1.0], [0, -9.0, 1.2]]) { w.T('RF_Schwebekristall', x, z, 0, s, 0.85 * s); w.licht(x, z, 2.8 * s, 'crystal', 0.8); } w.T('RF_Zauberbuch', -3.2, 3.8, 0.7, 1.1, 0.5); w.T('RF_Zauberbuch', 3.4, 3.4, -0.7, 1, 0.5); w.T('RF_Eisspiegel', 6.6, -3.6, -1.5, 1.1, 0.6); w.T('RF_Eisspiegel', -6.6, -3.6, 1.5, 1.1, 0.6); for (const [x, z] of [[-2.4, 1.4], [2.4, 1.4], [-4.2, 4.6]]) { w.T('RF_Kerzen', x, z, x, 1, 0.3); w.licht(x, z, 1.0, 'candle', 0.6); }
    w.T('RF_Frostaltar', 0, 7.6, PI, 0.95, 0.95); w.kristall(-9.0, -9.6, 1.4, true, 1); w.kristall(9.4, -9.0, 1.2, true, 1); w.kristall(-12.0, 3.4, 0.9, true, 0); w.D('RF_Eisader', 11.6, 4.2, 1, 1, 1.2, -0.1); w.licht(11.6, 4.2, 1.2, 'crystal', 0.6);
    w.truhe(3.2, -7.8, 2.8); w.lager(0, 6.0, ['frostlaterne', 'frostlaterne', 'schneegeist'], { wake: 16 }); w.lager(0, -11.0, ['schneegeist', 'schneegeist'], { wake: 9, tight: 1.4 }); saum(w, 7, 14.2, 15.6, 0.7); halme(w, 12, 7, 14);
  },
  // Holzfällerlager: zwei Blockhütten, gefällte Stämme, Sägeplatz und ein großes Feuer
  holz(w) {
    const { an } = w; const J = w.jagd(-7.0, -6.6, 0.5); w.truhe(...J(-1.9, -2.3), 0.5); w.D('RK_Hundehuette', -12.2, -2.4, 1.0, 1, 1.0); w.hunde([[-11.2, -0.8, 1.0], [-9.8, -0.4, 3.0]]); w.D('RK_Skistaender', ...J(2.0, 4.2), 0.5, 1, 0.5); w.D('RK_Fellrahmen', ...J(-2.4, 5.0), 0.7, 1, 0, -0.04, { seg: [0.8, 0.3] }); w.huette(7.2, -8.4, -0.45); w.feuer(0, 0.6, 1.15, true); for (const [x, z, a] of [[-2.6, 1.2, 1.4], [2.0, -1.8, 5.4], [1.2, 3.2, 3.2]]) w.D('RF_Baumstamm', x * 1.25, z * 1.25, a, 0.5, 0.5, -0.05); for (const [x, z, a] of [[-10.4, 1.6, 0.3], [-10.0, 3.0, 0.36], [-10.8, 4.4, 0.25], [9.6, 6.6, 1.3]]) w.D('RF_Baumstamm', x, z, a, 1, 0, -0.08, { seg: [2.2, 0.45] });
    for (const [x, z, a] of [[8.8, -1.2, 1.5], [10.4, -1.0, 1.6], [9.4, 1.0, 1.45], [-1.6, -9.4, 0.1], [1.0, -9.8, -0.1]]) w.D('RF_Holzstapel', x, z, a, 1, 0.8); for (let i = 0; i < 12; i++) { const a = 0.7 + i / 12 * 4.9, [x, z] = an(a, w.qr(11.4, 14.4)); w.D('RF_Stumpf', x, z, w.q() * 6, w.qr(0.8, 1.25), 0.6, -0.05); } w.schlitten(5.8, 4.2, 0.8); w.D('RF_Waffenstaender', 3.0, -8.4, -0.3, 1, 0.6); w.D('RF_Kiste', 3.8, -5.6, 0.4, 1, 0.55); w.D('RF_Fass', 4.8, -5.0, 0, 1, 0.42); w.D('RF_Schneemann', -5.6, 6.4, 2.5, 1, 0.65);
    for (const [x, z, a] of [[-5.4, 10.6, 0.5], [5.4, 10.8, -0.5]]) w.D('RF_Zaun', x, z, a, 1, 0, 0, { seg: [1.5, 0.15] }); for (const [x, z, a] of [[3.2, 9.4, PI], [-3.4, 9.0, PI], [7.6, -3.0, -0.6]]) w.lampe(x, z, a); w.truhe(0.2, -11.8); w.lager(0, 5.0, ['frostwolf', 'frostwolf', 'frostritter']); saum(w, 12, 15, 16.2, 0.55); halme(w, 14, 6, 13);
  },
  // Gestrandetes Langschiff: vor Jahrhunderten im Eis eingefroren; die Nordleute haben daneben überwintert
  schiff(w) {
    const { an } = w, X = 0, Z = -4.6, a = 0.22, c = Math.cos(a), d = Math.sin(a), P = (u, v) => [X + u * c + v * d, Z - u * d + v * c]; w.T('NZ_See', X, Z, a, 1.0, 0, { ly: 0.10 }); w.T('RK_Langschiff', X, Z, a, 1, 0, { ly: 0.128 }); for (const u of [-6, -2, 2, 6]) w.kreis(...P(u, 0), 2.2); w.licht(...P(-4, 0), 3.4, 'lamp', 0.9); w.licht(...P(5, 0), 3.4, 'crystal', 1.0);
    for (const [u, v, s] of [[-9.6, 3.4, 0.9], [9.8, -3.2, 1.0], [-7.4, -4.6, 1.1], [7.8, 4.2, 0.8]]) w.D('RF_Eisnadeln', ...P(u, v), u, s, 1.3 * s, -0.2); w.D('RK_Schlittenlager', -9.4, 6.8, 2.2, 1, 0, -0.04, { tag: 'wall' }); { const e = 2.2, x = -9.4 - Math.sin(e) * 1.5, z = 6.8 - Math.cos(e) * 1.5, u = Math.cos(e) * 2.5, v = Math.sin(e) * 2.5; w.seg(x - u, z + v, x + u, z - v, 0.45); } w.D('RF_Zelt', 9.6, 7.0, -2.2, 1.05, 1.7, -0.05, { tag: 'zelt' });
    w.feuer(0, 6.2, 1.1, true); for (const [x, z, t] of [[-2.2, 7.4, 1.0], [2.4, 7.8, 5.0], [-3.3, 5.5, 0.3]]) w.D('RF_Schlafplatz', x, z, t, 1); w.D('RK_Bootswrack', 12.4, 1.0, 1.3, 1.1, 0, -0.1, { seg: [1.7, 1.0] }); w.D('RK_Fischgestell', -12.6, 1.4, 1.2, 1, 0, -0.04, { seg: [1.6, 0.4] }); w.D('RK_Eisangelplatz', ...P(3.4, 5.4), 1, 1, 0, 0.12); w.hunde([[-6.0, 8.6, 0.4], [-4.8, 9.6, 2.0]]); w.D('RF_Totempfahl', 4.6, 12.6, PI, 1.1, 0.6); w.D('RK_Fahnenreihe', -5.6, 12.6, -0.3, 0.85, 0, -0.05, { seg: [3.9, 0.15] }); w.D('RF_Kiste', 6.6, 9.4, 0.4, 1, 0.55); w.D('RF_Fass', 7.6, 9.8, 0, 1, 0.42); w.D('RF_Waffenstaender', -8.2, 10.2, 2.4, 1, 0.6); w.D('RF_Schatzhaufen', ...P(0, 3.4), 0.5, 1.1, 0.6); for (const [x, z, t] of [[4.2, 10.6, PI], [-3.6, 11.0, PI], [10.4, 3.8, -1.2]]) w.lampe(x, z, t);
    w.truhe(...P(-1.6, 3.6), a); w.truhe(...P(2.0, -4.2), a + PI); w.lager(0, 9.2, ['frostritter', 'frostwolf', 'frostritter']); w.lager(...P(0, -5.4), ['eisskorpion', 'schneegeist', 'eisskorpion'], { wake: 13 }); saum(w, 8, 15.6, 17, 0.6); halme(w, 14, 10, 16);
  },
  // Steinkreis der Ahnen: neun hohe Runensteine, in der Mitte ein schwebender Kristall
  steine(w) {
    const { an } = w; w.T('RK_Runensteinkreis', 0, 0, 0); for (let i = 0; i < 9; i++) { const a = (i + 0.75) * 0.698; w.kreis(Math.cos(a) * 5.4, Math.sin(a) * 5.4, 0.62, 'menhir'); if (i % 2) w.licht(Math.cos(a) * 5.0, Math.sin(a) * 5.0, 1.8, 'rune', 0.7); }
    w.D('RF_Schwebekristall', 0, 0, 0, 1.4, 1.0); w.licht(0, 0, 3.4, 'crystal', 1.3); for (const [a, s] of [[2.5, 1.0], [-2.5, 1.1]]) w.kristall(...an(a, 9.6), s, true, 1); w.D('RF_Frostaltar', 0, -9.4, 0, 1, 1.0); w.D('RK_Eisskulptur_Wolf', 3.6, 9.4, -0.4, 1.2, 0.8); w.D('RK_Eisskulptur_Wolf', -3.6, 9.4, 0.4, 1.2, 0.8); w.ring(7, 8.2, (x, z, a, i) => { if (i) w.eislicht(x, z, 1.1); });
    for (let i = 0; i < 12; i++) w.klein(['Eisblume', 'Leuchtpilze', 'Schneegloeckchen'][i % 3], ...an(w.q() * 6.283, w.qr(6.6, 11)), w.qr(0.9, 1.3), i % 3 < 2 ? 1 : 0); w.truhe(0, -7.4, PI); w.lager(0, 2.8, ['frostlaterne', 'frostritter', 'frostlaterne'], { wake: 15 }); saum(w, 7, 11.6, 12.8, 0.7);
  },
};
// Fundstücke am Wegrand: einzelne Hingucker zwischen den Orten [Baustein, Größe, Hindernis, Licht [Höhe, Farbe, Stärke]?]
export const FUNDE2 = [['RK_Eisskulptur_Wolf', 1.6, 1.1, [2.2, 'crystal', 0.6]], ['RK_Knochenhaufen', 1.4, 1.2], ['RK_Bootswrack', 1.2, 1.9], ['RK_Wachturm', 1, 2.0, [9.4, 'fire', 0.8]], ['RF_Riesenschaedel', 1.1, 1.8, [1.0, 'crystal', 0.7]], ['WE2_RitterFigur', 1.7, 1.3, null, 2.72], ['RF_Eisgrab', 1.4, 1.4, [1.2, 'crystal', 0.6]], ['RF_Schwebekristall', 1.3, 1.1, [3.4, 'crystal', 0.9]], ['RF_Mammutschaedel', 1.3, 1.8], ['RF_Glocke', 1.15, 1.6], ['RF_Eisschwan', 1.7, 1.2, [1.8, 'crystal', 0.5]], ['RF_Totempfahl', 1.3, 0.8], ['RF_Statue', 1.5, 1.1],
  ['WE2_Kristall', 1.2, 1.6, [2.0, 'crystal', 0.9]], ['RF_Nordlichtbaum', 1.7, 0.8, [6.6, 0x7affc8, 1.0]], ['RF_Iglu', 1, 2.5, [1.0, 'lamp', 0.7]], ['RF_Schneeburg', 1.1, 2.2], ['RF_Runenstein', 1.5, 1.1, [2.4, 'rune', 0.8]], ['WE2_Saeule', 1.1, 1.7], ['RF_Eisader', 1.4, 1.7, [1.6, 'crystal', 0.8]], ['RF_Sarkophag', 1.2, 1.4], ['RF_Frostaltar', 1.2, 1.2, [2.4, 'rune', 0.8]], ['WE2_Becken', 1.5, 1.2, [2.5, 'rune', 1.0]], ['RF_Schmucktanne', 1.2, 0.8, [2.4, 'candle', 0.9]], ['RF_Brunnen', 1, 2.1, [3.0, 'rune', 0.6]]];
