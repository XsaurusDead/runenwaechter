// Bauplan der Ebene 2 (Bausteine aus assets/bauten/b2 und b2d, gebaut mit tools/bauten/b2.py): Ringmauer, Türme, Torhaus, Bergfried und Klippen des
// Frostschlosses, dazu Bergdorf, Windmühle und Feuerwarten im Tal. Vorderseite aller Bausteine ist +Z; Ursprung unten Mitte, Maße in Metern.
// K = { L, col, S, light, chest, camp, r, rnd } aus layout2.js.

// Rechteckige Mauern um einen Baustein: Kasten im Raum des Bausteins, rr = Dicke
const kasten = (K, x, z, rot, x0, x1, z0, z1, rr = 0.3) => {
  const c = Math.cos(rot), s = Math.sin(rot), W = (a, b) => [x + a * c + b * s, z - a * s + b * c], A = x0 + rr, B = x1 - rr, C = z0 + rr, D = z1 - rr;
  for (const [a, b, d, e] of [[A, C, B, C], [B, C, B, D], [B, D, A, D], [A, D, A, C]]) K.col.addSeg(...W(a, b), ...W(d, e), rr, 'wall');
  return W;
};
const kreis = (K, W, a, b, r, tag = 'wall') => K.col.addCircle(...W(a, b), r, tag);

// Haus: Baustein mit Mauern, Vorbauten, Licht an der Tür
const HAUS = {
  A: (K, x, z, rot) => { const W = kasten(K, x, z, rot, -3.15, 3.15, -3.55, 3.55); kreis(K, W, -1.35, 3.95, 0.85); kreis(K, W, 3.6, 2.2, 0.6); kreis(K, W, 3.6, 1.6, 0.5); licht(K, W(-0.4, 4.4), 2.3, 'lamp', 1.0); return W; },
  B: (K, x, z, rot) => { const W = kasten(K, x, z, rot, -4.2, 4.2, -2.8, 2.8); kreis(K, W, 4.0, 2.95, 1.35); kreis(K, W, -1.7, 2.9, 0.8); licht(K, W(-0.7, 3.8), 2.2, 'lamp', 1.0); return W; },
  C: (K, x, z, rot) => { const W = kasten(K, x, z, rot, -2.0, 2.0, -2.3, 2.3); kreis(K, W, -0.75, 2.4, 0.75); licht(K, W(0.2, 3.3), 2.2, 'lamp', 0.9); return W; },
  D: (K, x, z, rot) => { const W = kasten(K, x, z, rot, -4.75, 4.75, -3.15, 3.15); kasten(K, x, z, rot, -2.6, 2.6, 2.6, 5.0); kreis(K, W, 0, 5.0, 0.75); for (const [a, b] of [[-3.9, 3.6], [-3.3, 3.65], [3.7, 3.6]]) kreis(K, W, a, b, 0.4); for (const sd of [-1, 1]) licht(K, W(sd * 1.6, 5.4), 2.2, 'lamp', 1.0); return W; },
  Kapelle: (K, x, z, rot) => { const W = kasten(K, x, z, rot, -2.9, 2.9, -3.75, 3.75); kreis(K, W, 0, -3.7, 1.6); kreis(K, W, 0, 3.9, 0.9); for (const sd of [-1, 1]) { kreis(K, W, sd * 1.15, 4.9, 0.2); } licht(K, W(0, 5.4), 2.2, 'candle', 1.1); return W; },
};
// Licht am Haus: [x, z] des Grundrisses, Höhe y
function licht(K, [x, z], y, c, k) { K.light(x, y, z, c, k); }
export const haus = (K, art, x, z, rot) => { K.S(art === 'Kapelle' ? 'B2_Kapelle' : 'B2_Haus' + art, x, z, rot, 1, -0.06); return HAUS[art](K, x, z, rot); };
export const laterne = (K, x, z, rot) => { K.S('B2_Laterne', x, z, rot, 1, -0.04, 0.2, 'lantern'); K.light(x + Math.sin(rot) * 0.75, 2.05, z + Math.cos(rot) * 0.75, 'lamp', 0.95); };

// Bergdorf um einen runden Platz: Gasthof, drei Häuser, Stabkirche; offen zum Weg (+Z). o = Rahmen des Orts (toW), r = 17
export const DORF_R = 17;
export function dorf(K, o) {
  const an = (a, d) => o.toW(Math.sin(a) * d, Math.cos(a) * d), zur = (a) => o.rot + a + Math.PI, { S, r } = K, P = (a, d) => [...an(a, d)];
  haus(K, 'D', ...an(Math.PI, 11.4), zur(Math.PI)); haus(K, 'B', ...an(1.93, 11.6), zur(1.93)); haus(K, 'A', ...an(0.92, 12.6), zur(0.92)); haus(K, 'C', ...an(-2.02, 11.2), zur(-2.02)); const KW = haus(K, 'Kapelle', ...an(-1.08, 13.0), zur(-1.08));
  S('B2_Brunnen', ...o.toW(2.6, 0.6), o.rot + 0.5, 1, -0.05, 1.4, 'wall');
  S('RF_Schmucktanne', ...o.toW(-2.9, -1.2), o.rot + r() * 6, 1.15, -0.05, 0.5); { const [x, z] = o.toW(-2.9, -1.2); K.light(x, 2.2, z, 'candle', 0.9, { nurSchein: 1 }); }
  { const [x, z] = o.toW(0.3, 5.0); K.L.fires.push({ x, z, r: 3.4 }); S('RF_Lagerfeuer', x, z, r() * 6, 1, -0.02, 0.75, 'feuer'); K.light(x, 1.0, z, 'fire', 1.5, { fire: 1 }); }
  for (const a of [0.42, -0.45]) laterne(K, ...an(a, 14.2), o.rot + a + Math.PI * (a > 0 ? 1.5 : 0.5)); laterne(K, ...an(1.42, 8.6), zur(1.42)); laterne(K, ...an(-1.56, 8.4), zur(-1.56)); laterne(K, ...an(2.55, 7.9), zur(2.55));
  S('RF_Schneemann', ...an(-0.72, 6.6), zur(-0.72) + 0.3, 1, -0.05, 0.6); S('RF_Schlitten', ...an(1.46, 11.9), zur(1.46) + 1.4, 1, 0, 1.0); S('RF_Holzstapel', ...an(-2.52, 9.4), zur(-2.52) + 0.3, 1, 0, 0.8);
  S('RF_Kiste', ...an(2.42, 9.2), zur(2.42) + 0.4, 1, 0, 0.55); S('RF_Fass', ...an(2.31, 9.0), 1, 1, 0, 0.42); S('RF_Fass', ...an(-1.62, 11.4), 2, 0.95, 0, 0.42); S('RF_Kiste', ...an(-1.53, 11.1), zur(-1.53), 0.85, 0, 0.5);
  S('RF_Wegweiser', ...an(0.62, 15.6), o.rot + 0.4, 1, -0.05, 0.3); for (const a of [0.30, -0.31]) S('RF_Zaun', ...an(a, 16.4), o.rot + a, 1, 0, 0, 'ding', { seg: [1.5, 0.15] });
  { const [x, z] = KW(3.9, 1.4); K.chest('c_dorf', x, z, zur(-1.08) + Math.PI / 2); }
  K.camp('l3_dorf', ...o.toW(0, 1.5), ['frostwolf', 'frostritter', 'schneegeist']);
}
// Windmühle: die Flügel dreht world2.js (L.muehlen)
export function muehle(K, o) {
  const { S, r } = K; S('B2_Muehle', o.x, o.z, o.rot, 1, -0.08); K.col.addCircle(o.x, o.z, 2.75, 'wall'); { const [x, z] = o.toW(0, 3.0); K.col.addCircle(x, z, 0.8, 'wall'); }
  licht(K, o.toW(0.9, 3.5), 2.1, 'lamp', 1.0); (K.L.muehlen ||= []).push({ x: o.x, z: o.z, rot: o.rot, dy: -0.08, ph: r() * 6 });
  laterne(K, ...o.toW(-3.0, 5.6), o.rot + Math.PI / 2); S('RF_Kiste', ...o.toW(-3.6, 1.8), o.rot + 0.4, 1, 0, 0.55); S('RF_Fass', ...o.toW(-3.4, 0.7), 0, 1, 0, 0.42); S('RF_Schlitten', ...o.toW(4.6, 2.8), o.rot - 0.5, 1, 0, 1.0); S('RF_Holzstapel', ...o.toW(3.9, -1.2), o.rot + 1.4, 1, 0, 0.8);
  for (const [lx, lz, q] of [[-6.0, -1.6, 1.45], [-5.4, -4.4, 0.9], [6.2, -2.0, -1.4]]) S('RF_Zaun', ...o.toW(lx, lz), o.rot + q, 1, 0, 0, 'ding', { seg: [1.5, 0.15] });
  K.chest('c_muehle', ...o.toW(0, -4.2), o.rot + Math.PI); K.camp('l3_muehle', ...o.toW(0, 5.5), ['schneegeist', 'frostwolf']);
}
// Feuerwarte: Turm mit Signalfeuer auf der Plattform (weithin sichtbar)
export function warte(K, o, i) {
  const { S } = K; S('B2_Warte', o.x, o.z, o.rot, 1, -0.08); K.col.addCircle(o.x, o.z, 2.4, 'wall'); { const [x, z] = o.toW(0, 2.6); K.col.addCircle(x, z, 0.75, 'wall'); }
  (K.L.warten ||= []).push({ x: o.x, z: o.z }); licht(K, o.toW(0.8, 3.1), 2.0, 'lamp', 0.9); S('RF_Kiste', ...o.toW(3.0, 0.6), o.rot + 0.3, 1, 0, 0.55); S('RF_Fass', ...o.toW(3.0, -0.6), 1, 1, 0, 0.42); S('RF_Waffenstaender', ...o.toW(-3.2, 0.8), o.rot + Math.PI / 2, 1, 0, 0.6);
  K.camp('l3_warte' + i, ...o.toW(0, 4.6), ['frostritter']);
}

// ---------------------------------------------------------------- Frostschloss
// Türme rund um die Mauer: Nummer der Mauerecke -> [Bauart, Maßstab]. 0 ist das Tor, 9 der Bergfried; am Minentor (4/5 oder 13/14) stehen immer zwei
const TUERME = { 1: ['C', 0.94], 3: ['A', 1.0], 5: ['B', 1.06], 7: ['A', 0.92], 11: ['B', 0.96], 13: ['A', 1.04], 15: ['B', 1.0], 17: ['C', 0.94] }, FUSS = { A: 2.75, B: 2.8, C: 2.0 };
export function burg(K, { mineStueck, ang, eck, yawOut }) {
  const { L, S, col } = K, C = L.castle, N = 18, Y = (dy) => ({ y: C.h + dy }), T = { ...TUERME }; for (const i of [mineStueck, mineStueck + 1]) T[i] ||= ['C', 0.9];
  for (let i = 0; i < N; i++) {
    const [x0, z0] = eck(i), [x1, z1] = eck(i + 1), am = (ang(i) + ang(i + 1)) / 2, chord = Math.hypot(x1 - x0, z1 - z0);
    if (i === 0 || i === N - 1 || i === N / 2 - 1 || i === N / 2 || i === mineStueck) continue;   // am Tor, am Bergfried und am Minentor keine Mauerstücke
    S(i % 2 ? 'B2_MauerA' : 'B2_MauerB', (x0 + x1) / 2, (z0 + z1) / 2, yawOut(am), 1, 0, 0, 'ding', { ...Y(-0.06), sx: chord / 7.75 }); col.addSeg(x0, z0, x1, z1, 0.95, 'wall');
    const mx = (x0 + x1) / 2 + Math.cos(am) * 1.1, mz = (z0 + z1) / 2 + Math.sin(am) * 1.1, tx = -Math.sin(am), tz = Math.cos(am); for (const q of i % 2 ? [-3.86, 0, 3.86] : [-3.86, 3.86]) col.addCircle(mx + tx * q, mz + tz * q, 0.62, 'wall');   // Strebepfeiler
  }
  for (const [i, [art, s]] of Object.entries(T)) { const a = ang(+i), d = C.wallR + (art === 'C' ? 1.3 : 1.8), x = C.x + Math.cos(a) * d, z = C.z + Math.sin(a) * d; S('B2_Turm' + art, x, z, yawOut(a), s, 0, 0, 'ding', Y(-0.1)); col.addCircle(x, z, FUSS[art] * s, 'wall'); C.towers.push({ x, z, big: art !== 'C' }); }
  // Torhaus: Durchgang 4,2 m zwischen zwei Rundtürmen
  const g = C.gate; S('B2_Tor', g.x, g.z, 0, 1, 0, 0, 'ding', Y(-0.04)); for (const sd of [-1, 1]) { col.addSeg(g.x + sd * 2.95, g.z - 0.6, g.x + sd * 2.95, g.z + 0.6, 0.85, 'wall'); col.addCircle(g.x + sd * 4.75, g.z + 0.35, 2.15, 'wall'); const [px, pz] = eck(sd < 0 ? 1 : N - 1); col.addSeg(g.x + sd * 6.0, g.z - 0.3, px, pz, 0.8, 'wall'); }
  for (const sd of [-1, 1]) K.light(g.x + sd * 2.9, C.h + 4.2, g.z + 1.9, 'rune', 0.6, { abs: 1 });
  // Bergfried: Palas mit vier Ecktürmen und dem 48 m hohen Mittelturm
  const q = C.keep; S('B2_Bergfried', q.x, q.z, 0, 1, 0, 0, 'ding', Y(-0.06)); { const x0 = q.x - 7.2, x1 = q.x + 7.2, zf = q.z + 4.7, zb = q.z - 5.0; for (const l of [[x0, zf, x1, zf], [x0, zf, x0, zb], [x1, zf, x1, zb], [x0, zb, x1, zb]]) col.addSeg(...l, 0.45, 'wall'); for (const [a, b, rr] of [[-6.3, 3.3, 2.25], [6.3, 3.3, 2.25], [-6.0, -3.6, 2.55], [6.0, -3.6, 2.4]]) col.addCircle(q.x + a, q.z + b, rr, 'wall'); }
}
// Basaltklippen rund um den Burgberg (9 m breit); offen bleibt nur die Prunktreppe
export function klippen(K, H) {
  const { L, r } = K, C = L.castle, R = C.P + 6.4, a0 = Math.asin((C.stairs.w / 2 + 7.0) / R), n = Math.round((Math.PI * 2 - 2 * a0) * R / 8.6), da = (Math.PI * 2 - 2 * a0) / n; L.klippen = [];
  const F = ['B2_FelsA', 'B2_FelsC', 'B2_FelsB', 'B2_FelsC', 'B2_FelsA']; for (let i = 0; i < n; i++) { const a = Math.PI / 2 + a0 + da * (i + 0.5), x = C.x + Math.cos(a) * R, z = C.z + Math.sin(a) * R, tx = -Math.sin(a), tz = Math.cos(a); let y = 1e9; for (const q of [-4.4, -2.2, 0, 2.2, 4.4]) y = Math.min(y, H(x + tx * q + Math.cos(a) * 1.4, z + tz * q + Math.sin(a) * 1.4)); y = Math.min(y, C.h - 3);
    L.klippen.push({ n: F[(i + (seedArt(L.seed))) % 5], x, z, rot: Math.atan2(Math.cos(a), Math.sin(a)), y: y - 0.15, sy: (C.h + 0.15 - y) / 7.65, sx: da * R / 8.6 }); }
}
const seedArt = (s) => Math.abs(s | 0) % 5;
