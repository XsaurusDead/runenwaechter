// Begehbare Höhlen im Grasland (Ebene 1, Moosgrotte) und in der versunkenen Wüste (Ebene 4, Skorpiongruft). Reine Daten: gleicher Seed = gleiche Höhle.
// Bausteine, Boden, Wände und Eingang rechnet grotte2.js (dasselbe Steckkit wie die Eisgrotten); hier stehen Grundriss, Einrichtung, Truhen, Gegner und der
// Miniboss in der hintersten Halle. Gezeichnet wird alles in hoehle.js. Koordinaten: z = 0 am Kartenrand, −z in den Berg, Höhe relativ zum Eingang.
import { planeGrotte, grottenWaende } from './grotte2.js';
import { makeRng } from './rng.js';

const PI = Math.PI, O = PI / 2, hyp = Math.hypot, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gang = (x, z, L, y, rot = 0) => ({ art: 'gang', x, z, L, y, rot }), rampe = (x, z, y, rot = 0) => ({ art: 'rampe', x, z, y, rot });
const vorne = [{ art: 'gang', x: 0, z: 3.5, L: 4, y: 0, n: null, vorn: 5.5 }, rampe(0, -3, 0), gang(0, -12, 8, -4)];
export const HOEHLEN = {
  // Eingang → Pilzhalle, links das Spinnennest, rechts die Quellkammer → Wurzelhalle mit dem Sporenkönig
  1: { name: 'Moosgrotte', halle: 'Halle des Sporenkönigs', ein: [[0, 5]], teile: [...vorne, rampe(0, -21, -4),
    { art: 'halle', k: 'erste', x: 0, z: -37.5, y: -8, s: 1, aus: [0, O, -O, PI], zu: [] },
    gang(15.5, -37.5, 8, -8, O), { art: 'kammer', k: 'rechts', x: 26.5, z: -37.5, rot: 0, y: -8, aus: [-O], zu: [0, O] },
    gang(-15.5, -37.5, 8, -8, O), { art: 'kammer', k: 'links', x: -26.5, z: -37.5, rot: 0, y: -8, aus: [O], zu: [0, -O] },
    rampe(0, -54, -8), { art: 'halle', k: 'boss', x: 0, z: -76.25, y: -12, s: 1.5, aus: [0], zu: [O, -O, PI] }] },
  // Eingang → Knick → Urnenhalle, dahinter die Schatzkammer → Gruft der Skorpionkönigin, seitlich der Altar
  4: { name: 'Skorpiongruft', halle: 'Gruft der Skorpionkönigin', ein: [[0, 5]], teile: [...vorne, { art: 'kurve', x: 0, z: -22, rot: 0, y: -4 }, rampe(11, -22, -4, -O),
    { art: 'halle', k: 'erste', x: 27.5, z: -22, y: -8, s: 1, aus: [-O, O, PI], zu: [0] },
    gang(43, -22, 8, -8, O), { art: 'kammer', k: 'rechts', x: 54, z: -22, rot: 0, y: -8, aus: [-O], zu: [0, O] },
    rampe(27.5, -38.5, -8), { art: 'halle', k: 'boss', x: 27.5, z: -60.75, y: -12, s: 1.5, aus: [0, -O], zu: [O, PI] },
    gang(6.25, -60.75, 8, -12, O), { art: 'kammer', k: 'links', x: -4.75, z: -60.75, rot: 0, y: -12, aus: [O], zu: [0, -O] }] },
};

// Sucht am Kartenrand den freiesten Platz. orte: [{ x, z, r }], R: Abstand des Eingangs zur Mitte, nah: Zuschlag je Winkel (bevorzugte Richtung)
export function waehleHoehle(ebene, { seed, R, orte, nah = null }) {
  const r = makeRng((seed ^ 0x40e1e) >>> 0), a0 = r() * 6.2832; let best = null;
  for (let i = 0; i < 144; i++) { const a = a0 + i * 0.04363, x = Math.cos(a) * (R - 12), z = Math.sin(a) * (R - 12); let l = 60; for (const o of orte) l = Math.min(l, hyp(o.x - x, o.z - z) - (o.r || 8)); const w = Math.min(l, 24) + (nah ? nah(a) : 0); if (!best || w > best.w + 1e-6) best = { a, w, l }; }
  const G = planeGrotte({ winkel: best.a, R, r, plan: HOEHLEN[ebene] }); G.name = HOEHLEN[ebene].name; G.halleName = HOEHLEN[ebene].halle; G.ebene = ebene; G.platz = best.l; G.abstandMitte = R; const e = G.eingaenge[0]; e.name = G.name;
  // Wo über der Höhle nichts stehen darf: der freie Platz davor, der Hang am Tor und der Streifen, in dem der Gang noch dicht unter dem Boden liegt
  G.weg = (x, z, m = 0) => { const [p, q] = e.toL(x, z); return Math.abs(p) < 9.5 + m && q < 9 + m && q > -9 || Math.abs(p) < 3.4 + m && q >= 9 && q < 20 || q > -40 && q < 12 && G.abstand(x, z) < 1.2 + m; };
  return G;
}

// Wände, Durchgang im Kartenrand und Hang neben dem Tor. Rs: Halbmesser, an dem die Karte endet
export function baueHoehle(G, L, Rs) {
  const col = L.col, e = G.eingaenge[0]; col.R = Rs; grottenWaende(G, col); col.ausser = (x, z) => G.abstand(x, z) < 0.5; L.navR = Rs + 105;
  // Der Hang über dem Tor ist zu steil: Strecken vom Torbogen zum Kartenrand
  for (const s of [-1, 1]) { const P = [[3.6, 0], [6.4, -1.2], [9.8, -2.8], [14.2, -5.4], [17.5, -6.6 - (Rs - G.abstandMitte)]]; for (let i = 0; i + 1 < P.length; i++) { const c = col.addSeg(...e.toW(s * P[i][0], P[i][1]), ...e.toW(s * P[i + 1][0], P[i + 1][1]), 0.8, 'rand'); c.genau = true; } }
}

// Einrichtung: Höhen absolut, S = G.statics (Bausteine aus den Kits der Ebene), G.licht = eingebackene Lichter
export function richteHoehleEin(G, { L, chest, camp }) {
  const S = G.statics = [], q = G.wurf, qr = (a, b) => a + q() * (b - a), col = L.col, T = G.teile, licht = G.licht = [];
  const stelle = (n, x, z, y, rot = 0, s = 1, cr = 0, o = {}) => { const [a, b] = G.toW(x, z), e = { n, x: a, z: b, y: G.y0 + y, rot: G.rot + rot, s, ...o }; S.push(e); if (cr) { const c = col.addCircle(a, b, cr, 'ding'); c.genau = true; } if (o.seg) { const d = Math.cos(rot) * o.seg[0], f = Math.sin(rot) * o.seg[0], c = col.addSeg(...G.toW(x - d, z + f), ...G.toW(x + d, z - f), o.seg[1], 'ding'); c.genau = true; } return e; };
  const leuchte = (x, z, y, c, k = 1, r = 11) => { const [a, b] = G.toW(x, z); licht.push({ x: a, z: b, y: G.y0 + y, c, k, r }); };
  const W = G.ebene === 1 ? { a: 0x7dffc0, b: 0xffc869, wand: 0x9fe8b4, glut: 0xffb45c } : { a: 0xffc05a, b: 0xff8a64, wand: 0xffcf8c, glut: 0xff9440 };
  T.forEach((t, i) => { const s = t.s || 1;
    if (t.art === 'gang') { if (t.n !== null) leuchte(t.x, t.z, t.y + 2.2, i % 2 ? W.a : W.b, 1.0); }
    else if (t.art === 'rampe') leuchte(t.x, t.z, t.y + 0.6, W.a, 1.0, 12);
    else if (t.art === 'kurve') leuchte(t.x + 1.4, t.z + 1.4, t.y + 1.8, W.b, 1.0, 12);
    else { leuchte(t.x, t.z, t.y + 5.4 * s, W.wand, 2.0 * s, 15 * s); if (t.art === 'halle') [45, 135, 225, 315].forEach((g, j) => { const u = (g + 6 * (j % 2 ? -1 : 1)) * PI / 180, x = Math.sin(u) * 7 * s, z = Math.cos(u) * 7 * s, [a, b] = G.toW(t.x + x, t.z + z), c = col.addCircle(a, b, 1.2 * s, 'saeule'); c.genau = true; leuchte(t.x + x * 0.72, t.z + z * 0.72, t.y + 1.4 * s, j % 2 ? W.b : W.a, 1.2 * s, 9 * s); }); }
  });
  const M = Object.fromEntries(T.filter(t => t.k).map(t => [t.k, t])), im = (k) => { const t = M[k]; return { t, W: (x, z) => G.toW(t.x + x, t.z + z), T: (n, x, z, rot = 0, s = 1, cr = 0, o = {}) => stelle(n, t.x + x, t.z + z, t.y + (o.dy || 0), rot, s, cr, o), l: (x, z, y, c, k2, r) => leuchte(t.x + x, t.z + z, t.y + y, c, k2, r),
    truhe: (id, x, z, rot) => chest(id, ...G.toW(t.x + x, t.z + z), G.rot + rot), lager: (id, x, z, mobs, o) => camp(id, ...G.toW(t.x + x, t.z + z), mobs, o) }; };
  // Kranz aus Kleinkram an der Wand entlang: Winkel, die auf ein Tor zeigen, bleiben frei
  const kranz = (o, R, n, fn) => { for (let i = 0; i < n; i++) { const w = i / n * 6.2832 + qr(-0.12, 0.12); if (o.t.aus.some(g => Math.abs(Math.atan2(Math.sin(w - g), Math.cos(w - g))) < 3.0 / R)) continue; if (o.t.art === 'halle' && [0.785, 2.356, 3.927, 5.498].some(g => Math.abs(Math.atan2(Math.sin(w - g), Math.cos(w - g))) < 0.24)) continue; fn(Math.sin(w) * R, Math.cos(w) * R, w + PI, i); } };
  const E = G.eingaenge[0], tor = (n, x, z, rot, s, cr = 0, o = {}) => stelle(n, G.ein[0][0] + x, G.ein[0][1] + z, o.dy || 0, rot, s, cr, { draussen: true, ...o });
  if (G.ebene === 1) {
    { const o = im('erste'); kranz(o, 7.9, 22, (x, z, w, i) => o.T(['MH_Amanita', 'MH_Fern_2', 'MH_Mushroom_Common', 'MH_Plant_1_Big', 'MH_Mushroom_RedCap', 'MH_Fern'][i % 6], x, z, w, qr(1.1, 2.0)));
      o.T('MH_Riesenpilze', 0.4, 0.2, 0.6, 0.62, 1.7); o.l(0.4, 0.2, 2.6, W.a, 2.0, 12); o.T('MH_Crag', -5.4, 5.0, 0.8, 0.5, 0.9); o.T('MH_Stump', 4.6, -4.8, 1.2, 0.9, 0.6);
      o.truhe('c_hoehle1', 5.6, 4.9, PI + 0.85); o.lager('l1_hoehle1', 0, 3.4, ['rat', 'rat', 'spider', 'rat'], { wake: 13 }); }
    { const o = im('rechts'); o.T('MH_Feenring', -0.2, 0.2, 0.4, 0.72); o.T('MH_Lagerfeuer', 0.0, 0.0, 0.4, 0.8, 0.6); o.l(0, 0, 1.2, W.glut, 1.9, 9); L.fires?.push({ x: o.W(0, 0)[0], z: o.W(0, 0)[1], r: 2.6, tief: 1 }); o.T('MH_Bench', 0.4, 2.2, 0.1, 0.9, 0, { seg: [0.8, 0.3] }); o.T('MH_BarrelApples', 3.2, 2.2, 0.4, 0.9, 0.45); o.T('MH_FarmCrateApple', 2.6, 3.0, 1.2, 0.9, 0.45); o.T('MH_BucketWooden_1', 1.9, -2.5, 0, 1, 0.2);
      kranz(o, 4.3, 12, (x, z, w, i) => o.T(i % 2 ? 'MH_Mushroom_Common' : 'MH_Fern', x, z, w, qr(0.9, 1.5))); o.truhe('c_hoehle2', 3.5, -1.0, -O); }
    { const o = im('links'); for (const [x, z, s] of [[-2.6, 1.8, 1.0], [-1.2, 3.0, 0.8], [-3.3, -0.8, 0.9], [0.6, -3.2, 0.8]]) o.T('BW_Z_Kokon', x, z, x * 3, s, 0.4 * s); for (const [x, z] of [[-1.8, 0.9], [-2.4, 0.2], [-1.2, 2.0]]) o.T('BW_Z_Ei', x, z, z, 0.8); o.l(-1.5, 1.0, 1.4, 0xb8ff7a, 1.3, 8); o.T('MH_Skull', 1.6, 1.9, 0.6, 1.1); o.T('MH_Skull', -0.6, -2.2, 2.6, 1.0);
      o.truhe('c_hoehle3', -3.3, -2.4, 0.95); o.lager('l1_hoehle2', -0.6, 0.2, ['spider', 'spider', 'spider'], { wake: 9, tight: 1.8 }); }
    { const o = im('boss'); kranz(o, 12.3, 30, (x, z, w, i) => o.T(['MH_Amanita', 'MH_Fern_2', 'MH_Mushroom_RedCap', 'MH_Fern', 'MH_Mushroom_Laetiporus', 'MH_Plant_1_Big'][i % 6], x, z, w, qr(1.5, 2.8)));
      for (const [x, z, s, rot] of [[-7.4, -10.6, 1.0, 0.5], [7.8, -10.2, 0.95, 2.1]]) { o.T('MH_Riesenpilze', x, z, rot, s, 2.2 * s); o.l(x * 0.9, z * 0.9, 3.4, W.a, 1.8, 13); } o.T('BW_N_Pilz', 0, -11.4, 0, 2.2, 1.4); o.l(0, -9.6, 2.4, W.b, 1.8, 12); for (const [x, z, rot] of [[-10.6, 4.6, 0.7], [10.8, 4.2, 2.4]]) o.T('BW_N_Stumpf', x, z, rot, 1.0, 0.9);
      o.truhe('c_hoehle4', -3.0, -11.6, 0.15); o.truhe('c_hoehle5', 3.0, -11.6, -0.15); o.lager('l1_hoehlenboss', 0, -3.5, ['sporenkoenig'], { tight: 0, wake: 17 }); }
    // Vor dem Tor: bemooste Felsen, zwei Laternen, Farne und Pilze
    for (const s of [-1, 1]) { tor('MH_Crag', s * 6.6, -1.8, s * 0.7 + 1, 0.95, 1.4); tor('MH_Felsbrocken', s * 9.4, -1.9, s, 1.0, 1.0); tor('MH_Moss', s * 4.6, 0.1, s * 2, 0.8, 0.5); tor('MH_Lantern', s * 3.6, 2.2, s > 0 ? PI : 0, 1, 0.18); leuchte(s * 3.6, G.ein[0][1] + 2.2, 2.3, W.glut, 1.2, 8); for (const [x, z, n, k] of [[3.9, 1.0, 'MH_Fern_2', 1.3], [5.4, 1.2, 'MH_Amanita', 1.4], [7.6, 0.4, 'MH_Fern', 1.3], [6.2, 0.9, 'MH_Mushroom_Common', 1.4]]) tor(n, s * x, z, x * 7, k); }
  } else {
    { const o = im('erste'); kranz(o, 7.9, 18, (x, z, w, i) => o.T(['DG_Amphoren', 'DG_Knochen', 'DG_Uschebti', 'DG_Stalagmit', 'DG_Kanopen', 'DG_Geroell'][i % 6], x, z, w, qr(0.75, 1.0), 0.45)); o.T('DG_Sarkophag', 0, 1.2, O, 1.0, 0, { seg: [0.2, 1.15] }); o.l(0, 1.2, 2.2, W.a, 1.6, 10); for (const [x, z] of [[-3.0, -3.0], [3.0, -3.0]]) { o.T('DG_Feuerschale', x, z, 0, 1.0, 0.5); o.l(x, z, 1.8, W.glut, 1.7, 9); }
      o.truhe('c_hoehle1', -4.9, 5.6, PI - 0.7); o.lager('l4_hoehle1', 0, -3.6, ['sandskorpion', 'sandskorpion', 'mumie', 'sandskorpion'], { wake: 13 }); }
    { const o = im('rechts'); o.T('DG_Schatzhaufen', 2.6, -1.2, -O, 1.05, 1.1); o.T('DG_Goldsarg', 1.0, 3.6, 0, 0.9, 0, { seg: [0.9, 0.5] }); o.T('DG_Bastet', 3.6, 1.9, -2.2, 0.9, 0.5); o.T('DG_Salbgefaesse', -1.0, -3.6, 0.3, 0.9, 0.4); o.T('DG_Muenzen', 1.4, 0.7, 1, 1); o.T('DG_Muenzen', 2.0, -2.9, 2, 1); o.T('DG_Glutbecken', -2.9, 3.0, 0, 0.9, 0.45); o.l(-2.9, 3.0, 1.6, W.glut, 1.7, 9); o.l(2.2, -0.8, 1.8, 0xffd870, 1.6, 8); o.truhe('c_hoehle2', 3.9, -0.1 + 0.6, -O); o.truhe('c_hoehle3', 0.9, -3.7, 0); }
    { const o = im('links'); o.T('DG_Opfertisch', -1.6, 0, O, 1.0, 0, { seg: [0.2, 0.9] }); o.T('DG_Anubis', -3.9, 1.9, O + 0.25, 0.9, 0.6); o.T('DG_Horus', -3.9, -1.9, O - 0.25, 0.9, 0.6); o.T('DG_Weihrauch', -1.4, 1.9, 0, 0.9, 0.3); o.T('DG_Weihrauch', -1.4, -1.9, 0, 0.9, 0.3); o.l(-1.6, 0, 1.8, W.a, 1.8, 9); for (const [x, z] of [[0.9, 3.5], [0.9, -3.5]]) { o.T('DG_Schlangenfackel', x, z, 0, 0.95, 0.3); o.l(x, z, 2.0, W.glut, 1.5, 8); } o.truhe('c_hoehle4', -4.3, 0, O); o.lager('l4_hoehle2', 0.6, 0, ['grabgeist', 'grabgeist'], { wake: 9 }); }
    { const o = im('boss'); kranz(o, 12.2, 26, (x, z, w, i) => o.T(['DG_Knochen', 'DG_Stalagmit', 'DG_Amphoren', 'DG_Geroell', 'DG_Uschebti', 'DG_Sandhaufen'][i % 6], x, z, w, i % 6 === 5 ? 0.6 : qr(0.9, 1.25), i % 6 === 5 ? 0 : 0.5)); for (const s of [-1, 1]) { o.T('DG_Schlangenfackel', s * 4.2, -11.6, 0, 1.25, 0.35); o.l(s * 4.2, -11.4, 2.6, W.glut, 2.0, 12); o.T('DG_Feuerschale', s * 10.4, 4.6, 0, 1.2, 0.6); o.l(s * 10.2, 4.5, 2.0, W.glut, 1.9, 11); }
      o.T('DG_Skarabaeus', 0, -12.0, 0, 1.6, 1.1); o.l(0, -10.4, 2.4, 0xffd870, 1.8, 12); o.truhe('c_hoehle5', -2.3, -11.4, 0.1); o.truhe('c_hoehle6', 2.3, -11.4, -0.1); o.lager('l4_hoehlenboss', 0, -3.0, ['skorpionkoenigin'], { tight: 0, wake: 17 }); }
    // Vor dem Tor: Wächterstatuen und Schlangenfackeln
    for (const s of [-1, 1]) { tor(s > 0 ? 'DG_Anubis' : 'DG_Horus', s * 5.2, 0.9, s * -0.18, 1.35, 0.9); tor('DG_Schlangenfackel', s * 3.5, 2.4, 0, 1.0, 0.25); leuchte(s * 3.5, G.ein[0][1] + 2.4, 2.2, W.glut, 1.4, 9); tor('DG_FelsGross', s * 8.6, -1.6, s * 1.4, 0.9, 1.8); tor('DG_Geroell', s * 7.0, 1.6, s, 0.8); }
  }
  G.boss = im('boss').W(0, -3.5);
}
// Gelände über der Höhle: Außer dem Hang am Tor muss der Berg auch über Hallen und Kammern höher liegen als deren Kuppel
export function hoehlenDach(G, x, z, h) {
  h = G.dach(x, z, h); const [a, b] = G.toL(x, z); if (b > -14 || b < -110 || Math.abs(a) > 75) return h;
  for (const t of G.teile) { if (t.art !== 'halle' && t.art !== 'kammer') continue; const R = t.art === 'halle' ? 11.5 * t.s : 7.5, d = hyp(a - t.x, b - t.z), k = sm(R + 9, R + 2, d); if (k <= 0) continue; const z0 = G.y0 + t.y + (t.art === 'halle' ? 9.2 * t.s : 6) + 1.6; if (h < z0) h += (z0 - h) * k; }
  return h;
}
