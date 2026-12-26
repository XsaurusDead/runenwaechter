// Ebene 1, fünf Orte aus dem Bausatz stage1_neu (Morgenbauten): Mühlenhof, Wichteldorf, Marktwiese, Alte Wacht, Feengrund. Dazu Feldkapelle (Friedhof) und Steinbogenbrücke
// (Spiegelsee). Reine Daten wie weite1.js. Begehbare Böden, Treppen und Plattformen stehen in L.podeste: { x, z, R, y, toL, f(lx, lz) → Höhen über y, leiter }.
export const MORGENORTE = [
  { k: 'muehlenhof', name: 'Mühlenhof', r: 17, eben: 14, von: 0.34, bis: 0.84, tor: 15 },
  { k: 'wichtel', name: 'Wichteldorf', r: 17, eben: 14, von: 0.34, bis: 0.86, tor: 15 },
  { k: 'markt', name: 'Marktwiese', r: 15, eben: 13, von: 0.30, bis: 0.80, tor: 13 },
  { k: 'wacht', name: 'Alte Wacht', r: 15, eben: 12, von: 0.36, bis: 0.88, tor: 13 },
  { k: 'feen', name: 'Feengrund', r: 13, eben: 11, von: 0.36, bis: 0.88, tor: 11 },
];
const PI = Math.PI, hyp = Math.hypot, zu = (x, z) => Math.atan2(-x, -z);   // Drehung zur Ortsmitte

// Bauteil mit eigenem Achsenkreuz: Mauern und Kreise in seinen Koordinaten. oben = zählt (auch) auf dem oberen Stockwerk
export function stueck(w, c, name, lx, lz, rot = 0, ly = 0) {
  const { L } = c, C = Math.cos(rot), N = Math.sin(rot), p = (x, z) => [lx + x * C + z * N, lz - x * N + z * C], W = (x, z) => w.o.toW(...p(x, z)); if (name) w.T('MH_' + name, lx, lz, ly, rot);
  return { p, W, rot,
    wand: (ax, az, bx, bz, r = 0.21) => { L.col.addSeg(...W(ax, az), ...W(bx, bz), r, 'wall').genau = true; }, kreis: (x, z, r, tag = 'wall') => { L.col.addCircle(...W(x, z), r, tag).genau = true; },
    flach: (ax, az, bx, bz, r) => { const k = L.col.addSeg(...W(ax, az), ...W(bx, bz), r, 'prop'); k.genau = true; k.niedrig = true; },   // hüfthoch: Schüsse gehen darüber
    owand: (ax, az, bx, bz, r = 0.1) => L.colUp.addSeg(...W(ax, az), ...W(bx, bz), r, 'wall'), okreis: (x, z, r) => L.colUp.addCircle(...W(x, z), r, 'wall'),
    boden: (R, f, leiter = null) => { const [x, z] = W(0, 0), [ox, oz] = [x, z], a = w.o.rot + rot, ca = Math.cos(a), sa = Math.sin(a); L.podeste.push({ x, z, R, y: w.y + ly, f, leiter, toL: (X, Z) => { const dx = X - ox, dz = Z - oz; return [dx * ca - dz * sa, dx * sa + dz * ca]; } }); },
    ding: (n, x, z, y = 0, r = 0, s = 1) => { const [a, b] = p(x, z); w.T(n, a, b, ly + y, rot + r, s); }, truhe: (x, z, r = 0, y = 0.03) => { const [a, b] = p(x, z); w.truhe(a, b, rot + r, y); }, licht: (x, z, y) => w.fackel(...p(x, z), y) };
}
const bogen = (B, r, a0, a1, n, d = 0.2, oben = false) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; (oben ? B.owand : B.wand)(Math.sin(a) * r, Math.cos(a) * r, Math.sin(b) * r, Math.cos(b) * r, d); } };

// ---- einzelne Bauten samt Wänden und Böden
export function kapelle(w, c, x, z, rot = 0) {
  const B = stueck(w, c, 'Kapelle', x, z, rot); for (const s of [-1, 1]) { B.wand(s * 2.54, -4.2, s * 2.54, 4.2); B.wand(s * 0.92, 4.19, s * 2.54, 4.19); for (const b of [-1.55, -0.1, 1.35, 2.7]) B.flach(s * 1.05, b, s * 2.0, b, 0.2); } B.wand(-2.54, -4.19, 2.54, -4.19); B.flach(-0.7, -3.4, 0.7, -3.4, 0.4);
  B.boden(5.2, (a, b) => Math.abs(a) < 2.4 && Math.abs(b) < 4.5 ? [0.14] : []); return B;
}
function muehle(w, c, x, z, rot) {
  const B = stueck(w, c, 'Wassermuehle', x, z, rot); for (const s of [-1, 1]) B.wand(s * 2.39, -2.89, s * 2.39, 2.89); B.wand(-2.39, -2.89, 2.39, -2.89); B.wand(-2.39, 2.89, -1.76, 2.89); B.wand(-0.04, 2.89, 2.39, 2.89); B.wand(3.7, -1.9, 3.7, 1.9, 1.0); B.kreis(3.6, -4.6, 0.6); B.kreis(3.4, -6.6, 1.3); B.kreis(3.4, 2.6, 0.8);
  B.kreis(0.55, -1.65, 0.95, 'prop'); B.kreis(-1.6, -2.1, 0.5, 'prop'); B.kreis(-1.85, 0.1, 0.3, 'prop'); B.boden(4.4, (a, b) => Math.abs(a) < 2.4 && Math.abs(b) < 3.2 ? [0.12] : []); B.truhe(-1.5, -1.0 + 0.0, PI / 2, 0.14); return B;
}
function schmiede(w, c, x, z, rot) {
  const B = stueck(w, c, 'Schmiede', x, z, rot); B.wand(-2.8, -2.3, 2.8, -2.3, 0.25); B.flach(-2.8, -2.3, -2.8, 2.2, 0.2); for (const [a, b] of [[-2.85, 2.4], [-1, 2.4], [1, 2.4], [2.85, 2.4], [2.85, 0]]) B.kreis(a, b, 0.16); B.flach(-2.0, -1.55, -0.7, -1.55, 0.55); B.kreis(0.55, 0.1, 0.36, 'prop'); B.flach(1.7, -1.5, 2.4, -1.5, 0.35); B.kreis(-1.9, 0.9, 0.35, 'prop');
  B.boden(4.2, (a, b) => Math.abs(a) < 3.1 && Math.abs(b) < 2.6 ? [0.08] : []); B.licht(-1.35, -1.3, 1.1); return B;
}
function gewaechshaus(w, c, x, z, rot) {
  const B = stueck(w, c, 'Gewaechshaus', x, z, rot); for (const s of [-1, 1]) { B.wand(s * 1.9, -2.8, s * 1.9, 2.8, 0.15); B.wand(s * 0.8, 2.8, s * 1.9, 2.8, 0.15); B.flach(s * 1.3, -2.4, s * 1.3, 2.2, 0.45); } B.wand(-1.9, -2.8, 1.9, -2.8, 0.15); B.boden(3.4, (a, b) => Math.abs(a) < 1.9 && Math.abs(b) < 3 ? [0.08] : []); return B;
}
export function riesenbaum(w, c, x, z, rot) {
  const B = stueck(w, c, 'Riesenbaum', x, z, rot); bogen(B, 2.42, 0.42, 2 * PI - 0.42, 15, 0.42); B.kreis(1.25, 2.55, 0.4); B.kreis(-1.25, 2.55, 0.4); B.boden(3, (a, b) => hyp(a, b) < 2.1 || Math.abs(a) < 0.8 && b > 0 && b < 2.9 ? [0.10] : []); B.truhe(0, -1.35, 0, 0.12); B.licht(0, 0.2, 1.5); return B;
}
const TREPPE = (b) => b < 2.55 || b > 6.75 ? null : 3.4 * Math.min(1, Math.max(0, (6.7 - b) / 4.2));
export function baumhaus(w, c, x, z, rot) {
  const B = stueck(w, c, 'Baumhaus', x, z, rot), Y = 3.4; B.kreis(1.55, -1.15, 0.95); for (const [a, b] of [[-2.55, -2.1], [-2.55, 2.3], [2.55, -2.1], [2.55, 2.3]]) B.kreis(a, b, 0.2); for (const s of [-1, 1]) B.wand(1.9 + s * 0.62, 2.6, 1.9 + s * 0.62, 6.6, 0.06); B.wand(1.35, 4.0, 2.45, 4.0, 0.1); B.kreis(-3.2, 1.2, 0.3, 'prop');
  // oben: Geländer, Häuschen mit Tür, Stamm
  for (const s of [-1, 1]) B.owand(1.9 + s * 0.62, 2.5, 1.9 + s * 0.62, 6.6, 0.06); for (const [a, b, d, e] of [[1.28, 2.42, -2.62, 2.42], [-2.62, 2.42, -2.62, 0.35], [2.52, 2.42, 2.62, 2.42], [2.62, 2.42, 2.62, -2.22], [2.62, -2.22, 0.9, -2.22], [-2.57, -2.22, 0.67, -2.22], [-2.57, -2.22, -2.57, 0.38], [0.67, -2.22, 0.67, 0.38], [-2.57, 0.38, -2.1, 0.38], [-0.95, 0.38, 0.67, 0.38]]) B.owand(a, b, d, e, 0.09);
  B.okreis(1.55, -1.15, 0.86); B.boden(8, (a, b) => { const H = []; if (Math.abs(a) < 2.75 && b > -2.35 && b < 2.6) H.push(Y); if (Math.abs(a - 1.9) < 0.75) { const h = TREPPE(b); if (h != null) H.push(h); } return H; }); return B;
}
// Zwei Ausgucke, dazwischen die Hängebrücke (12,6 m entlang der x-Achse); Leitern bei +z, Truhe auf dem zweiten
export function ausgucke(w, c, x, z, rot) {
  const { L } = c, M = stueck(w, c, 'Haengebruecke', x, z, rot, 3.4), Y = 3.4; M.boden(4.3, (a, b) => Math.abs(b) < 0.75 && Math.abs(a) < 4.1 ? [-0.55 * (1 - (a / 4) ** 2)] : []); for (const s of [-1, 1]) M.owand(-4.1, s * 0.56, 4.1, s * 0.56, 0.08);
  for (const s of [-1, 1]) { const B = stueck(w, c, 'Ausguckbaum', ...M.p(s * 6.3, 0), rot + (s > 0 ? PI : 0)), q = s > 0 ? PI : 0; void q; B.kreis(0, 0, 0.85); B.flach(-0.5, 2.18, 0.5, 2.18, 0.05); B.okreis(0, 0, 0.6);
    for (let i = 0; i < 8; i++) { const a = PI / 8 + i * PI / 4, b = a + PI / 4, m = (a + b) / 2, g = Math.round(m / (PI / 4)) % 8; if (g === 0 || g === 2) continue; B.owand(Math.sin(a) * 2.2, Math.cos(a) * 2.2, Math.sin(b) * 2.2, Math.cos(b) * 2.2, 0.08); }   // offen: Leiter (+z) und Brücke (+x)
    B.boden(3.3, (a, b) => hyp(a, b) < 2.42 ? [Y] : [], [-0.5, 0.5, 2.4, 3.3, Y]); if (s > 0) { const [a, b] = B.p(-1.3, -0.9); w.truhe(a, b, B.rot + 1.0, Y + 0.02, true); L.colUp.addCircle(...B.W(-1.3, -0.9), 0.45, 'chest'); } }
  return M;
}
export function turmruine(w, c, x, z, rot) {
  const B = stueck(w, c, 'Ruine_Turm', x, z, rot); bogen(B, 2.36, 0.33, 2 * PI - 0.33, 16, 0.32); bogen(B, 2.36, 0, 2 * PI, 16, 0.32, true); const s0 = (s) => -0.62 - 2.95 * s; bogen(B, 0.98, s0(0.24), s0(0.96), 6, 0.05); bogen(B, 0.98, s0(0.24), s0(0.96), 6, 0.05, true);
  B.boden(2.9, (a, b) => { const d = hyp(a, b), H = d < 2.2 || Math.abs(a) < 0.75 && b > 0 ? [0.08] : []; let w0 = Math.atan2(a, b); if (w0 > 0) w0 -= 2 * PI; if (w0 > -0.4) w0 -= 2 * PI; if (d > 0.85 && d < 2.3) { const s = (-0.62 - w0) / 2.95; if (s >= -0.02 && s <= 1.02) H.push(3.05 * Math.min(1, Math.max(0.04, s))); if (w0 <= -3.5 && w0 >= -5.3) H.push(3.05); } return H; });
  const T = [Math.sin(-4.9) * 1.55, Math.cos(-4.9) * 1.55]; { const [a, b] = B.p(...T); w.truhe(a, b, B.rot + 1.35 + PI, 3.07, true); } return B;
}
export function tempelruine(w, c, x, z, rot) {
  const B = stueck(w, c, 'Ruine_Tempel', x, z, rot); B.boden(4.4, (a, b) => { const d = hyp(a, b); return d < 3.5 ? [0.54] : d < 3.85 ? [0.36] : d < 4.2 ? [0.18] : []; }); B.kreis(0, 0, 0.75, 'prop'); return B;
}

export const MORGENBAU = {
  // Mühlenhof: Wassermühle, offene Schmiede, Gewächshaus, Hühner, Bienen und Beete um einen Hof
  muehlenhof(w, o, c) {
    const { D, T } = w; muehle(w, c, -5.6, -3.6, 0.12); schmiede(w, c, 8.4, -4.4, zu(8.4, -6.4)); gewaechshaus(w, c, -9.6, 7.0, 1.75);
    { const B = stueck(w, c, 'Huehnerstall', 9.4, 5.0, -PI / 2); B.flach(-2.4, -1.6, 2.4, -1.6, 0.15); B.flach(-2.4, 1.7, 2.4, 1.7, 0.1); B.flach(-2.4, -1.6, -2.4, 1.7, 0.1); B.flach(2.4, -1.6, 2.4, 1.7, 0.1); B.kreis(-1.1, -0.6, 1.0); }
    { const B = stueck(w, c, 'Gemuesebeet', -4.0, 9.9, 0.1); B.flach(-2, -1.5, 2, -1.5, 0.1); B.flach(-2, 1.5, 2, 1.5, 0.1); B.flach(-2, -1.5, -2, 1.5, 0.1); B.flach(2, -1.5, 2, 1.5, 0.1); }
    { const B = stueck(w, c, 'Bienenhaus', 2.6, -11.0, 0.1); B.wand(-1.9, -0.1, 1.9, -0.1, 0.5); } { const B = stueck(w, c, 'Heuwagen', 5.0, 10.6, 1.15); B.wand(0, -0.9, 0, 1.0, 0.85); } T('MH_Vogeltraenke', 0.8, 3.6, 0, 0, 1, 0.5);
    for (const [n, x, z, r, s, k] of [['Barrel', 4.4, -1.0, 0, 1.1, 0.42], ['Heuballen', 6.6, 8.2, 0.4, 1, 0.85], ['Heuballen', 11.6, 0.6, 1.2, 1, 0.85], ['AnvilLog', 4.4, -6.6, 1, 1.1, 0.5], ['Bench', -1.6, 0.9, 0.2, 1, 0.6], ['CrateWooden', -0.4, -1.6, 0.4, 1, 0.5], ['FarmCrateCarrot', -1.2, 8.2, 0.5, 1.3, 0.4], ['FarmCrateApple', -10.4, 2.2, 0.8, 1.3, 0.4], ['BucketWooden_1', 1.6, 2.6, 0, 1.2, 0], ['Vogelscheuche', -7.0, 12.0, 0.4, 1, 0.25], ['Cart', 3.4, 5.0, 2.4, 1, 1.1]]) D(n, x, z, r, s, k);
    for (const [x, z] of [[-1.9, 12.6], [1.9, 12.6], [-6.9, 3.4], [5.0, 1.4]]) w.laterne(x, z, w.q() * 6); w.blumen(0, 0, 13, 26, ['Flower_1_Single', 'Flower_3_Single', 'Flower_2_Single']); w.truhe(4.6, -9.0, 0.3);
    w.camp = [['wolf', 'wolf', 'rat', 'rat'], 1.0, 7.0, { tight: 3 }]; w.camp2 = [['spider', 'spider', 'snake'], -1.0, -8.6, { tight: 2.5 }];
  },
  // Wichteldorf: hohler Riesenbaum, Baumhaus mit Treppe, zwei Ausgucke mit Hängebrücke
  wichtel(w, o, c) {
    const { D, q, qr } = w; riesenbaum(w, c, -0.6, -7.6, 0.05); baumhaus(w, c, -8.6, 2.6, 0.3); ausgucke(w, c, 9.0, 0.4, -PI / 2);
    { const B = stueck(w, c, 'Riesenpilze', -8.6, -8.2, 0.6); B.kreis(0, 0, 0.5); B.kreis(-1.9, 0.9, 0.38); B.kreis(1.7, 1.05, 0.32); } { const B = stueck(w, c, 'Riesenpilze', 3.4, 10.2, 2.4); B.kreis(0, 0, 0.5); B.kreis(-1.9, 0.9, 0.38); B.kreis(1.7, 1.05, 0.32); }
    D('Pilzhaus', 3.9, -11.2, -0.35, 1, 1.55); D('Pilzhaus', -9.4, 9.8, 2.2, 1, 1.55); for (const [x, z] of [[-3.6, -3.6], [2.4, -3.8], [-1.6, 7.0], [5.4, 4.8]]) D('Feenpilze', x, z, q() * 6, qr(0.9, 1.3), 0.45);
    for (let i = 0; i < 40; i++) { const a = q() * 6.283, d = qr(3.2, 13.4); w.klein(['Mushroom_RedCap', 'Fern_1', 'Mushroom_Common', 'Fern_2', 'Clover_2'][i % 5], Math.cos(a) * d, Math.sin(a) * d, qr(0.9, 1.7)); }
    for (const [x, z] of [[-1.9, 12.4], [1.9, 12.4], [-3.3, -4.6], [2.3, -4.7], [4.6, 0.4]]) w.laterne(x, z, q() * 6); D('Bench', 1.6, 5.4, 0.4, 1, 0.6); D('Bench', -2.4, 1.0, 1.9, 1, 0.6); w.blumen(0, 0, 13, 26, ['Flower_7_Single', 'Flower_7_Group', 'Flower_4_Single', 'Flower_1_Single']);
    w.camp = [['wasp', 'wasp', 'wasp', 'rat', 'rat'], 1.5, 1.5, { fly: true }]; w.camp2 = [['spider', 'spider', 'spider'], 4.4, -7.4, { tight: 2 }];
  },
  // Marktwiese: Maibaum, vier Stände, Pavillon, Spielplatz, gedeckte Tafeln unter Lampions
  markt(w, o, c) {
    const { D, T } = w; T('MH_Maibaum', 0, 0.6, 0, 0.2, 1, 0.45); for (const [n, x, z] of [['Obst', -7.2, 4.4], ['Brot', -8.0, -1.4], ['Stoffe', 7.2, 4.4], ['Traenke', 8.0, -1.4]]) { const B = stueck(w, c, 'Marktstand_' + n, x, z, zu(x, z - 0.6)); B.wand(-0.95, 0, 0.95, 0, 0.5); }
    { const B = stueck(w, c, 'Rosenpavillon', 0, -8.8, 0); bogen(B, 2.2, 0.42, 2 * PI - 0.42, 12, 0.1); B.boden(3.6, (a, b) => hyp(a, b) < 2.35 ? [0.3] : Math.abs(a) < 0.9 && b > 0 && b < 3.0 ? [0.15] : []); }
    { const B = stueck(w, c, 'Spielplatz', -8.0, -8.2, 0.75); B.kreis(-2.6, -1.6, 1.0); B.flach(0.4, -1.55, 3.4, -1.55, 0.3); B.flach(-0.5, 1.3, 2.2, 1.3, 0.5); }
    for (const [x, z, r] of [[6.6, -7.4, 0.5], [9.6, -9.0 + 1.6, -0.5]]) { const B = stueck(w, c, 'Tafel_gedeckt', x, z, r); B.flach(-0.8, 0, 0.8, 0, 0.75); } for (const [x, z, r] of [[7.9, -5.0, 0], [-4.4, 9.4, 0.5], [4.4, 9.4, -0.5]]) { const B = stueck(w, c, 'Lampionkette', x, z, r); for (const s of [-1, 1]) B.kreis(s * 3, 0, 0.14); }
    for (const [n, x, z, r, s, k] of [['Barrel', -9.6, 1.6, 0, 1.1, 0.42], ['BarrelApples', -9.0, 6.6, 0, 1.1, 0.42], ['FarmCrateApple', -5.2, 6.4, 0.4, 1.3, 0.4], ['CrateWooden', 9.8, 1.6, 0.3, 1, 0.5], ['Blumenwagen', 9.0, 7.8, 2.4, 1, 1.0], ['Bench', -3.6, -3.2, 0.9, 1, 0.6], ['Bench', 3.6, -3.2, -0.9, 1, 0.6], ['Bench', -4.2, 2.6, 1.8, 1, 0.6], ['Bench', 4.2, 2.6, -1.8, 1, 0.6], ['Heuballen', -11.2, 3.4, 0.4, 1, 0.85]]) D(n, x, z, r, s, k);
    for (const [x, z] of [[-1.9, 11.6], [1.9, 11.6], [-3.2, -6.2], [3.2, -6.2]]) w.laterne(x, z, w.q() * 6); w.blumen(0, 0, 13, 26, ['Flower_1_Single', 'Flower_2_Single', 'Flower_7_Single', 'Flower_4_Single']); w.truhe(0, -9.6, 0, 0.32); w.rast = true;
  },
  // Alte Wacht: Turmruine mit Wendeltreppe zur Truhe, Säulentempel mit Sonnenscheibe, zugewachsener Torbogen
  wacht(w, o, c) {
    const { D, T, q, qr } = w; tempelruine(w, c, 2.6, -5.0, 0); turmruine(w, c, -7.4, 3.2, zu(-7.4, 3.2)); { const B = stueck(w, c, 'Ruine_Bogen', 0, 10.8, 0); for (const s of [-1, 1]) B.wand(s * 1.75, 0, s * 2.95, 0, 0.42); }
    for (const [x, z, s, r] of [[7.6, 4.2, 1.6, 0.6], [9.0, 0.4, 1.5, -1.2], [-7.6, -5.2, 1.6, 1.0]]) { T('WallBroken', x, z, -0.05, r, s); const a = Math.cos(r) * s * 0.9, b = Math.sin(r) * s * 0.9; w.seg(x - a, z + b, x + a, z - b, 0.35); } for (const [x, z] of [[5.6, 7.4], [-3.6, 7.0], [-5.0, -9.0]]) { T('ColumnRoundShort', x, z, -0.2, q() * 6, 1.7); w.kreis(x, z, 0.5); }
    T('MH_Lagerfeuer', 6.0, 1.4, 0, 0, 1.0, 0.75); w.fackel(6.0, 1.4, 0.7); for (const [n, x, z, r, s, k] of [['Bench', 4.2, 2.4, 1.2, 0.8, 0.5], ['WeaponStand', -3.4, -8.4, 0.6, 1.2, 0.6], ['Bricks', -4.0, 5.6, 1, 1.6, 0], ['Bricks', 8.2, 2.6, 2, 1.4, 0], ['Skull', -1.4, 4.2, 0.6, 1.2, 0], ['Barrel', 7.8, -0.8, 0, 1, 0.4], ['CrateWooden', 8.6, 5.8, 0.4, 1, 0.5]]) D(n, x, z, r, s, k);
    for (let i = 0; i < 26; i++) { const a = q() * 6.283, d = qr(4, 11.5); w.klein(['Fern_1', 'Plant_7_Big', 'Fern_2', 'Clover_2'][i % 4], Math.cos(a) * d, Math.sin(a) * d, qr(0.9, 1.5)); } w.blumen(0, 0, 11, 30, ['Flower_3_Single', 'Flower_4_Single', 'Flower_3_Group']); for (const [x, z] of [[-3.8, 11.9], [3.8, 11.9], [-2.2, -1.6]]) w.laterne(x, z, q() * 6); w.truhe(-1.4, -9.6, 0.2);
    w.camp = [['snake', 'snake', 'wolf', 'wolf'], 1.5, 3.4, { tight: 3 }]; w.camp2 = [['wasp', 'wasp', 'wasp'], 2.0, -9.6, { fly: true }];
  },
  // Feengrund: Wasserfall mit Truhe hinter dem Schleier, Feenring, Riesenpilze, Stammbrücke. Wer hier ruht, erholt sich
  feen(w, o, c) {
    const { D, q, qr } = w; { const B = stueck(w, c, 'Felswasserfall', 0, -6.6, 0); for (const [a, b, r] of [[-2.9, -0.9, 1.35], [2.9, -0.9, 1.35], [-1.5, -2.6, 1.3], [1.5, -2.6, 1.3], [0, -3.0, 1.2]]) B.kreis(a, b, r, 'rock'); B.truhe(0, -0.75, 0, 0.1); }
    stueck(w, c, 'Feenring', 0, 3.4, 0.2).boden(2.7, (a, b) => hyp(a, b) < 2.3 ? [0.04] : []); { const B = stueck(w, c, 'Riesenpilze', -6.8, 0.8, 1.1); B.kreis(0, 0, 0.5); B.kreis(-1.9, 0.9, 0.38); B.kreis(1.7, 1.05, 0.32); }
    { const B = stueck(w, c, 'Baumstammbruecke', 7.0, 0.8, PI / 2 + 0.2); for (const s of [-1, 1]) B.flach(-3.2, s * 0.66, 3.2, s * 0.66, 0.08); B.boden(5, (a, b) => { const x = Math.abs(a); return Math.abs(b) < 0.62 && x < 4.7 ? [x < 3.35 ? 0.95 : x < 3.8 ? 0.74 : x < 4.2 ? 0.47 : 0.2] : []; }); }
    for (let i = 0; i < 36; i++) { const a = q() * 6.283, d = qr(3.4, 11); w.klein(['Mushroom_Common', 'Fern_1', 'Fern_2', 'Mushroom_RedCap', 'Clover_2'][i % 5], Math.cos(a) * d, Math.sin(a) * d, qr(0.9, 1.7)); } for (const [x, z] of [[-4.6, -3.6], [9.4, -5.6], [-4.4, 7.2]]) D('Feenpilze', x, z, q() * 6, qr(0.9, 1.3), 0.45);
    D('Bench', 4.0, 6.6, -2.4, 1, 0.6); D('StatueFox', -5.6, -6.2, 0.7, 0.9, 0.7); w.laterne(-1.9, 9.4, PI); w.laterne(1.9, 9.4, 0); w.blumen(0, 0, 10.5, 34, ['Flower_7_Single', 'Flower_7_Group', 'Flower_4_Single', 'Flower_4_Group', 'Flower_1_Single']); w.rast = true;
  },
};
