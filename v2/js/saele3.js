// Große Hallen der Ebene 3 (nur Zahlen, ohne three.js): Am West- und Ostrand des Irrgartens öffnen sich bis zu sechs Höhlen von 31 × 31 m und 14 m Höhe,
// jede mit eigenem Thema. Gebaut wird mit den Häusern und Türmen der Bergmannsstadt (B3_…), den Säulen, Königen und Öfen der Wächterhalle (WE3_…, im Licht der
// Grube) und dem Gerät der Mine. Dazu die Königsstrecken: Gänge, in denen steinerne Bögen statt Holz den Berg tragen.
//   u = quer zur Blickrichtung beim Eintreten (rechts vom Eingang aus gesehen negativ), v = Tiefe ab der Öffnung, Mitte (0, B). rot 0 schaut in die Halle hinein.
const PI = Math.PI, EXP = 3;
export const SAAL = { A: 15.5, B: 15.5 };
// Querschnitt: [Weite (Anteil des Umrisses), Höhe in m]
export const SAALPROFIL = [[1, 0], [1.02, 2.8], [1.03, 5.6], [1.0, 7.9], [0.95, 9.8], [0.86, 11.3], [0.72, 12.5], [0.53, 13.4], [0.32, 14.0], [0.15, 14.3], [0.05, 14.4]];
const OFFEN = 3.125;   // halbe Breite der Strecke an der Öffnung
export const THEMEN = { foerder: 'Förderhalle', siedlung: 'Geistersiedlung', kristall: 'Kristalldom', schmiede: 'Zwergenschmiede', gruft: 'Königsgruft', pilz: 'Pilzsee' };

function saal(px, pz, dx, dz, thema, nr) {
  const { A, B } = SAAL, lx = dz, lz = -dx, rot = Math.atan2(dx, dz);
  const W = (u, v) => [px + lx * u + dx * v, pz + lz * u + dz * v], zu = (x, z) => [(x - px) * lx + (z - pz) * lz, (x - px) * dx + (z - pz) * dz];
  const rhoL = (u, v) => (Math.abs(u / A) ** EXP + Math.abs((v - B) / B) ** EXP) ** (1 / EXP), rho = (x, z) => { const [u, v] = zu(x, z); return rhoL(u, v); };
  const randL = (a) => { const c = Math.cos(a), s = Math.sin(a), d = 1 / (Math.abs(c / A) ** EXP + Math.abs(s / B) ** EXP) ** (1 / EXP); return [c * d, B + s * d]; };   // Umriss in Richtung a: 0 = +u, π/2 = gegenüber der Öffnung
  const kuppel = (r) => { if (r >= SAALPROFIL[3][0]) return SAALPROFIL[3][1]; for (let i = 3; i + 1 < SAALPROFIL.length; i++) { const [a, h] = SAALPROFIL[i], [b, g] = SAALPROFIL[i + 1]; if (r >= b) return h + (g - h) * (a - r) / (a - b); } return SAALPROFIL.at(-1)[1]; };
  const [x, z] = W(0, B);
  return { nr, thema, name: THEMEN[thema], px, pz, dx, dz, rot, x, z, r: A, A, B, W, zu, rho, rhoL, randL, kuppel, hoch: (X, Z) => kuppel(rho(X, Z)),
    boden: (X, Z) => { const [u, v] = zu(X, Z); return v > 0 && (v < 3.2 && Math.abs(u) < OFFEN || rhoL(u, v) < 0.95); } };
}

// Wo Hallen hinpassen: an jedem zweiten Kreuz der äußeren Spalten. frei(n) sagt, ob das Kreuz eine Halle bekommen darf
export function planeSaele({ NX, NZ, GS, nodeX, nodeZ, r, frei }) {
  const liste = [], feld = null, T = r.shuffle(Object.keys(THEMEN));
  for (let j = 0; j < NZ - 1; j += 2) for (const s of [-1, 1]) { const n = (s < 0 ? 0 : NX - 1) + j * NX; if (!frei(n)) continue;
    const S = saal(nodeX(n) + (s < 0 ? -5 : 6) * GS, nodeZ(n) + GS / 2, s, 0, T[liste.length % T.length], liste.length); S.n = n; liste.push(S); }
  return { liste, feld, nah: (x, z) => liste.some(S => { const [u, v] = S.zu(x, z); return v > -1.3 && S.rhoL(u, v) < 1.13; }), bei: (x, z) => { for (const S of liste) { const [u, v] = S.zu(x, z); if (v > 0 && S.rhoL(u, v) < 1.03) return S; } return null; } };
}

// Wandkette für die Kollision: folgt dem Umriss, an der Öffnung schließt sie an die Strecke an
export function saalwand(S, seg) {
  const P = [S.W(OFFEN + 0.12, -0.2), S.W(OFFEN + 0.25, 0.75)], a0 = -Math.atan2(S.B, 4.4), n = 44; for (let i = 0; i <= n; i++) { const [u, v] = S.randL(a0 + (PI - 2 * a0) * i / n); P.push(S.W(u * 0.955, S.B + (v - S.B) * 0.955)); }
  P.push(S.W(-OFFEN - 0.25, 0.75), S.W(-OFFEN - 0.12, -0.2)); for (let i = 0; i + 1 < P.length; i++) seg(...P[i], ...P[i + 1], 0.25);
}

// ---------------------------------------------------------------- Einrichtung
// K = { setz(n, x, z, rot, o), seg, circle, licht(x, z, y, art, k, R, soft), feuer(x, z, b, h, y), prop(n, x, z, rot, s, solid, y), gleis(x0, z0, dx, dz, von, bis), truhe(id, x, z, rot), lager(id, x, z, mobs, tight, wake),
//       lava(x0, z0, x1, z1, horiz), teich(x, z, r), rad(P), r, heiss, frei(x, z, rr) }
export function richteSaal(S, K) {
  const { r } = K, q = (a, b) => a + r() * (b - a), wege = [[0, 2.2], [0, 7.5]];
  const rahmen = (u, v, rot) => { const c = Math.cos(rot), s = Math.sin(rot); return (a, b) => S.W(u + a * c + b * s, v - a * s + b * c); };
  const bau = (n, u, v, rot, o) => { const [x, z] = S.W(u, v); K.setz(n, x, z, rot + S.rot, o); return rahmen(u, v, rot); };
  const kreis = (P, a, b, rr) => K.circle(...P(a, b), rr), kasten = (P, x0, x1, z0, z1, rr = 0.25) => { const A = x0 + rr, B = x1 - rr, C = z0 + rr, D = z1 - rr; for (const [a, b, d, e] of [[A, C, B, C], [B, C, B, D], [B, D, A, D], [A, D, A, C]]) K.seg(...P(a, b), ...P(d, e), rr); };
  const licht = (P, a, b, y, art, k, R, soft) => K.licht(...P(a, b), y, art, k, R, soft);
  // Stück an der Wand in Richtung a, Rücken zum Fels, vor = Abstand der Mitte vom Umriss
  const wand = (n, a, vor, o = {}) => { const [u, v] = S.randL(a), [ua, va] = S.randL(a - 0.06), [ub, vb] = S.randL(a + 0.06), l = Math.hypot(ub - ua, vb - va), nu = -(vb - va) / l, nv = (ub - ua) / l, rot = Math.atan2(nu, nv);
    let s = 1; if (o.y) for (let i = 0; i + 1 < SAALPROFIL.length; i++) { const [w, h] = SAALPROFIL[i], [b, g] = SAALPROFIL[i + 1]; if (o.y >= h && o.y < g) s = w + (b - w) * (o.y - h) / (g - h); }
    const U = u * s + nu * vor, V = S.B + (v - S.B) * s + nv * vor, [x, z] = S.W(U, V); K.setz(n, x, z, rot + S.rot, { ...o, sx: o.s, sy: o.sy || o.s, sz: o.s }); return rahmen(U, V, rot); };
  const lampe = (u, v, rot = 0) => { const P = bau('B3_Lampe', u, v, rot); kreis(P, 0, 0, 0.26); licht(P, 0, 0, 2.7, 'lampe', 2.2, 11, 6); };
  const ding = (n, u, v, rot, s = 1, solid = 0, y = 0) => { const [x, z] = S.W(u, v); K.prop(n, x, z, rot + S.rot, s, solid, y); };
  // lose Dinge um einen Punkt: Buchstabe je Stück
  const ART = { B: ['Barrel', 1, 0.4, 0.45], C: ['CrateWooden', 1, 0.5, 0.6], K: ['Kohlehaufen', 1.3, 0.8, 0.95], E: ['BucketWooden_1', 1.1, 0, 0.3], H: ['Holzstapel', 1, 0.6, 1.0], S: ['Schubkarre', 1, 0.5, 0.8], P: ['Leuchtpilz', 1.7, 0, 0.5], X: ['Kristall', 1.3, 0.55, 0.7], F: ['Fels_2', 1.1, 0.8, 0.95], T: ['Stalagmit', 1.7, 0.55, 0.7], W: ['Werkzeug', 1, 0, 0.5], R: ['Seilrolle', 1.2, 0.3, 0.45], Q: ['Skull', 1.2, 0, 0.3], N: ['Knochen', 1.2, 0, 0.5], Z: ['Kerzen', 1.3, 0, 0.3], A: ['Amethyst', 2.0, 0.55, 0.7] };
  const um = (u, v, rad, text) => { for (const c of text) { const [n, s, so, rr] = ART[c]; for (let i = 0; i < 14; i++) { const a = q(0, 6.283), d = i ? rad * q(0.25, 1) : rad * 0.2, U = u + Math.cos(a) * d, V = v + Math.sin(a) * d, [x, z] = S.W(U, V); if (S.rhoL(U, V) > 0.9 || Math.abs(U) < 2.4 && V < 8 || !K.frei(x, z, rr)) continue; K.prop(n, x, z, q(0, 6.28), s * q(0.9, 1.12), so, 0, rr);
        if (n === 'Kerzen') K.licht(x, z, 0.6, 'lampe', 0.55, 4.5, 3); if (n === 'Leuchtpilz') K.licht(x, z, 0.5, 'pilz', 0.7, 5.5, 3); if (n === 'Kristall') K.licht(x, z, 0.9, 'kristall', 0.7, 6, 3.5); break; } } };
  // Fuß der Wände: Fels, Kristalle, Pilze je nach Thema; Tropfsteine an der Kuppel
  const saum = (mix, n = 34) => { for (let i = 0; i < n; i++) { const a = -PI / 2 + (i + 0.5 + q(-0.3, 0.3)) / n * 2 * PI, [u0, v0] = S.randL(a), w = q(0.9, 0.93), U = u0 * w, V = S.B + (v0 - S.B) * w; if (V < 4 && Math.abs(U) < 5) continue; const c = mix[Math.floor(r() * mix.length)], [N, s, so, rr] = ART[c], [x, z] = S.W(U, V); if (!K.frei(x, z, rr * 0.8, 0.965)) continue; K.prop(N, x, z, q(0, 6.28), s * q(0.8, 1.5), so, 0, rr * 0.8);
      if (c === 'P' && i % 2) K.licht(x, z, 0.5, 'pilz', 0.6, 5, 3); if (c === 'X' && i % 2) K.licht(x, z, 0.8, 'kristall', 0.7, 6, 3.5); if (c === 'A' && i % 2) K.licht(x, z, 0.8, 'kristall2', 0.7, 6, 3.5); } };
  const decke = (n = 20, gr = [1.8, 3.6]) => { for (let i = 0; i < n; i++) { const a = q(0, 6.283), d = Math.sqrt(r()) * 0.86, u = Math.cos(a) * d * S.A, v = S.B + Math.sin(a) * d * S.B, [x, z] = S.W(u, v); K.prop('Stalaktit', x, z, q(0, 6.28), q(...gr), 0, S.hoch(x, z) + 0.15, 0, true); } };
  const gleich = (s) => ({ sx: s, sy: s, sz: s });
  const grund = (art, k, y = 6) => { const [x, z] = S.W(0, S.B); K.licht(x, z, y, art, k, 24, 60); };
  const becken = (u, v) => { const P = bau('WE3_Becken', u, v, 0), [x, z] = P(0, 0); kreis(P, 0, 0, 0.95); K.feuer(x, z, 1.1, 1.6, 1.3); licht(P, 0, 0, 2.2, 'feuer', 2.2, 12, 7); };

  if (S.thema === 'foerder') {   // Förderhalle: Turm über dem Schacht, Erzspeicher, Kran, Gleise mit Drehscheibe, Halden
    grund('lampe', 1.5);
    { const P = bau('EH_Foerderturm_Gross', 1.4, 19.5, 0, gleich(0.86)); kasten(P, -2.9, 2.9, -2.45, 2.45); for (const z of [-1.25, 1.25]) kreis(P, -6.2, z, 0.75); licht(P, 0, 3.4, 2.8, 'lampe', 1.6, 12); licht(P, -4.4, 2.9, 2.2, 'lampe', 1.2, 9); licht(P, 0, 0, 9, 'lampe', 1.1, 11); }
    { const P = bau('EH_Erzbunker', 10.2, 17.5, -PI / 2 - 0.25); for (const x of [-2.2, 2.2]) for (const z of [-1.75, 1.75]) kreis(P, x, z, 0.58); kreis(P, 0, 0, 1.15); licht(P, 0, 3.4, 2.4, 'lampe', 1.4, 10); }
    { const P = bau('EH_Drehkran', -7.4, 8.8, 0.4, gleich(0.85)); kreis(P, -0.2, 0, 1.75); licht(P, 0, 2.2, 2.6, 'lampe', 1.0, 8); }
    { const P = bau('EH_Pumpwerk', -11.4, 20.2, PI / 2 + 0.22); kasten(P, -5.2, 5.4, -1.95, 1.95); licht(P, -2.6, 2.8, 2.2, 'lampe', 1.4, 9); licht(P, 2.6, 2.8, 2.4, 'lampe', 1.2, 9); }
    { const P = bau('EH_Steinbrecher', 10.6, 9.0, -1.876, gleich(0.85)); kasten(P, -4.1, -1.2, -1.25, 1.25); kasten(P, -1.2, 4.4, -0.8, 0.8); licht(P, 0, 2.2, 2.2, 'lampe', 1.2, 9); }
    { const P = wand('B3_Steg', PI + 0.35, 0.75); for (const x of [-3.7, -1.25, 1.25, 3.7]) kreis(P, x, 1.75, 0.3); kreis(P, 4.5, 1.9, 0.45); for (const x of [-1.25, 1.25]) licht(P, x, 2.3, 3, 'lampe', 0.9, 8); }
    { const P = wand('B3_Stollen', 0.85, 0.9); K.seg(...P(-3.3, 0), ...P(3.3, 0), 1.0); kreis(P, 2.35, 1.35, 0.7); for (const s of [-1, 1]) licht(P, s * 1.8, 1.7, 2.4, 'lampe', 0.9, 7); }
    K.gleis(...S.W(0, 0), S.dx, S.dz, -6, 9.55); ding('Drehplatte', 0, 10.5, 0); { const [x, z] = S.W(0, 10.5); K.gleis(x, z, S.W(1, 0)[0] - S.px, S.W(1, 0)[1] - S.pz, 0.95, 7.6); K.gleis(x, z, S.px - S.W(1, 0)[0], S.pz - S.W(1, 0)[1], 0.95, 4.4); }
    ding('Lore', 6.4, 10.5, PI / 2, 1, 0.62, 0.1); ding('Lore_Ladung', 6.4, 10.5, PI / 2, 1, 0, 0.1); ding('Prellbock', 7.9, 10.5, PI / 2, 1, 0.45); ding('Lore', -3.4, 10.5, PI / 2, 1, 0.62, 0.1); ding('Lore', 0, 5.2, 0, 1, 0.62, 0.1); ding('Lore_Ladung', 0, 5.2, 0, 1, 0, 0.1);
    ding('Foerderkorb', -5.6, 22.2, 0.3, 1, 1.2);
    for (const [u, v, a] of [[4.4, 7.0, 0], [-4.2, 14.4, 0], [6.6, 24.8, 0], [-7.6, 22.6, 0]]) lampe(u, v, a);
    um(8.6, 7.0, 2.6, 'KKHB'); um(-8.0, 25.0, 3, 'KKCS'); um(10.8, 23.6, 2.4, 'CCBE'); um(-10.4, 6.8, 2.2, 'HBR'); um(3.6, 26.8, 2.6, 'KSW'); saum('FFTKF'); decke(16);
    wege.push([-2.4, 16.4], [-7, 18], [6.6, 14], [-2.5, 25], [7.2, 21.5]); K.truhe('saal', ...S.W(1.4, 27.2), PI + S.rot); K.lager('a', ...S.W(-3.4, 16.4), ['kumpel', 'kumpel', 'kumpel'], 1.6, 16); K.lager('b', ...S.W(3.2, 25.6), ['kumpel', 'geist', 'geist'], 1.4, 14);
  } else if (S.thema === 'siedlung') {   // Geistersiedlung: Häuser um einen Platz, Stände, Lagerfeuer
    grund('lampe', 1.4);
    K.setz('B3_Platz', ...S.W(0, 13.4), S.rot, { flach: 1 }); for (const v of [2.4, 6.6]) for (const s of [-1, 1]) K.setz('B3_Pflaster', ...S.W(s * 1.02, v), (s > 0 ? 0 : PI) + S.rot, { flach: 1 });
    { const P = bau('B3_HausB', 0, 25.4, PI); kasten(P, -4.35, 4.35, -3.05, 3.05); for (const x of [-4.0, -1.35, 1.35, 4.0]) kreis(P, x, 4.9, 0.34); for (const [a, b] of [[-3.6, 4.2], [-3.0, 4.35], [3.5, 4.2]]) kreis(P, a, b, 0.45); for (const x of [-2.7, 2.7]) licht(P, x, 5.2, 2.3, 'lampe', 1.5, 10); licht(P, 0, 5.6, 5, 'lampe', 0.9, 9); }
    { const P = bau('B3_HausA', 9.6, 17.6, -PI / 2 - 0.3); kreis(P, 0, 0, 3.05); kreis(P, 0, 3.4, 0.7); kreis(P, -2.4, 2.5, 0.42); kreis(P, -2.95, 1.9, 0.4); kreis(P, 2.75, 1.5, 0.6); licht(P, 0, 4.0, 2.2, 'lampe', 1.4, 10); }
    { const P = bau('B3_HausC', -9.8, 17.2, PI / 2 + 0.25); kasten(P, -2.65, 2.65, -2.95, 2.95); kasten(P, -0.35, 2.4, 3.3, 4.25, 0.2); licht(P, 0.4, 4.6, 2.2, 'lampe', 1.4, 10); }
    { const P = bau('B3_HausC', 9.4, 8.0, -PI / 2 + 0.35); kasten(P, -2.65, 2.65, -2.95, 2.95); kasten(P, -0.35, 2.4, 3.3, 4.25, 0.2); licht(P, 0.4, 4.6, 2.2, 'lampe', 1.3, 9); }
    { const P = bau('B3_Stand', -7.6, 8.4, PI / 2 + 0.3); kasten(P, -1.7, 1.7, -0.75, 1.0, 0.25); licht(P, 0, 1.5, 2.1, 'lampe', 1.1, 7); }
    { const P = wand('B3_FelsB', PI - 0.75, 1.4); K.seg(...P(-2.6, 0.4), ...P(2.6, 0.4), 0.7); licht(P, 0, 2.8, 2.3, 'lampe', 1.0, 9); }
    K.lagerfeuer(...S.W(0, 13.4)); ding('Holzstapel', 2.6, 15.4, 0.8, 0.9, 0.55); ding('Vesper', -1.6, 14.6, 0.5, 1.2); ding('Helm', -1.9, 12.4, 1, 1);
    { const P = bau('EH_Zwergentafel', 4.4, 11.9, PI / 2, gleich(0.74)); kasten(P, -2.6, 2.6, -1.15, 1.15); licht(P, 0, 0, 2.2, 'lampe', 1.6, 9, 6); }   // Festtafel am Feuer: die Geister feiern noch immer
    for (const [u, v] of [[-3.6, 9.2], [4.0, 18.4], [-4.4, 19.6]]) lampe(u, v);
    um(-11.2, 11.6, 2.2, 'BBCE'); um(5.6, 21.6, 2, 'BCK'); um(-6.2, 22.6, 2.2, 'HBE'); um(12.0, 12.6, 1.6, 'CB'); um(-4.4, 5.6, 1.8, 'SK'); um(7.4, 27.0, 1.8, 'ZQN'); saum('FFTPX'); decke(16);
    wege.push([-4.6, 13.4], [1.9, 9.6], [0, 18.4], [-7.4, 22.6], [6.6, 22.4]); K.truhe('saal', ...S.W(-7.0, 26.2), PI - 0.6 + S.rot); K.lager('a', ...S.W(0, 17.6), ['geist', 'geist', 'geist'], 1.8, 15); K.lager('b', ...S.W(-6.4, 23.6), ['geist', 'kumpel', 'kumpel'], 1.2, 12);
  } else if (S.thema === 'kristall') {   // Kristalldom: Teich mit einer Kristallkrone, Drusen und Kanzeln an den Wänden, Geoden
    grund('kristall', 1.7); K.teich(...S.W(0, 16.5), 6.4, 'kristall');
    const gross = (n, u, v, s, art, y = 0, rr = 0.36) => { ding(n, u, v, q(0, 6.28), s, rr * s, y); const [x, z] = S.W(u, v); K.licht(x, z, 0.8 * s, art, 1.3 + s * 0.18, 8 + s, 6 + s * 2); };
    gross('Kristall', 0, 16.5, 6.2, 'kristall', -0.5, 0.4); gross('Kristall', 2.6, 15.0, 3.4, 'kristall2', -0.4); gross('Kristall', -2.5, 17.9, 3.8, 'kristall', -0.4); gross('Amethyst', -1.7, 13.8, 4.2, 'kristall2', -0.3); gross('Amethyst', 2.2, 19.0, 4.6, 'kristall2', -0.3);
    for (const [u, v, s, n, a] of [[10.8, 11.6, 3.6, 'Kristall', 'kristall2'], [-11.0, 21.2, 3.0, 'Amethyst', 'kristall2'], [-5.6, 27.0, 3.0, 'Kristall', 'kristall']]) gross(n, u, v, s, a, -0.25);
    for (const a of [0.2, 2.75, PI / 2]) { const P = wand('EH_Kristallader_Wand', a, 0.35); K.seg(...P(-4.4, 0.9), ...P(4.4, 0.9), 1.1); licht(P, -1.6, 3.4, 2.4, 'kristall', 1.6, 10); licht(P, 2.2, 3.0, 3.6, 'kristall2', 1.1, 9); }
    for (const [u, v, w, k] of [[-10.0, 9.2, 0.6, 0.9], [9.2, 23.2, 2.4, 1]]) { const P = bau('EH_Kristallader_Boden', u, v, w, gleich(k)); kreis(P, 0.1, -0.1, 2.75 * k); licht(P, 0, 0, 2.6, 'kristall', 1.9, 11, 7); }
    for (const [u, v, w] of [[-5.6, 11.0, 0.4], [6.4, 12.6, 2.2], [-4.6, 22.6, 4.1], [5.0, 23.8, 5.3]]) { const [x, z] = S.W(u, v), y = S.hoch(x, z); K.setz('EH_Kristallader_Decke', x, z, w, { y: y + 0.35 }); K.licht(x, z, y - 3, 'kristall', 1.4, 11, 9); }
    { const P = bau('EH_Kristallschleife', 8.4, 7.4, -0.64); kasten(P, -2.7, 2.4, -1.2, 1.75); licht(P, 0, 2.4, 2.0, 'lampe', 1.2, 8); }
    [[PI / 2, 8.6], [0.9, 9.0], [2.3, 8.8], [-0.35, 9.2], [PI + 0.35, 8.7], [1.25, 6.4], [1.95, 6.6]].forEach(([a, y], i) => { const P = wand('B3_Druse', a, 0.4, { y, s: 1.0 + (i % 3) * 0.2 }); licht(P, 0, 2.6, y, i % 2 ? 'kristall' : 'kristall2', 1.8, 11, 9); });
    for (const [u, v, w] of [[-7.6, 24.4, 2.4], [8.6, 18.0, -1.4], [-9.6, 15.0, 1.5]]) ding('Geode', u, v, w, 1.7, 1.5);
    um(-5.0, 9.0, 2.6, 'XAX'); um(5.4, 25.6, 2.6, 'XAP'); um(-8.0, 6.4, 1.8, 'XF'); saum('XAXFXA', 40); decke(20, [2, 4]);
    wege.push([-7.8, 12.5], [7.8, 14], [0, 25.2], [-4.4, 23.4], [6, 21.5]); K.truhe('saal', ...S.W(0, 27.6), PI + S.rot); K.lager('a', ...S.W(-7, 18.6), ['skorpion', 'skorpion', 'skorpion'], 1.5, 15); K.lager('b', ...S.W(2.6, 25), ['geist', 'geist', 'skorpion'], 1.4, 14);
  } else if (S.thema === 'schmiede') {   // Zwergenschmiede: Schmelzöfen der Könige, Lavarinne, Ambosse, vier Säulen
    grund('glut', 1.25);
    for (const [a, n] of [[PI / 2 - 0.58, 'Ader'], [PI / 2 + 0.58, 'Ader'], [0.38, 'Ofen'], [PI - 0.38, 'Ofen']]) { const P = wand('WE3_' + n, a, 0.55); K.seg(...P(-3.8, 0.5), ...P(3.8, 0.5), 0.6); if (n === 'Ofen') { K.seg(...P(-1.05, 0.95), ...P(1.05, 0.95), 0.95); licht(P, 0, 2.6, 1.6, 'glut', 4.0, 13, 9); K.feuer(...P(0, 1.7), 0.9, 0.8, 1.0, true); } else { K.seg(...P(-2.6, 0.75), ...P(2.6, 0.75), 0.5); licht(P, 0, 2.4, 2.6, 'kristall', 1.8, 10, 7); } }
    for (const s of [-1, 1]) for (const v of [9.2, 21.6]) { const u = s * 7.6, [x, z] = S.W(u, v), P = bau('WE3_Saeule', u, v, 0, { sy: (S.hoch(x, z) + 0.7) / 11.7 }); kreis(P, 0, 0, 1.46); for (const [a, b] of [[1.12, 1.04], [-1.12, 1.04], [1.12, -1.04], [-1.12, -1.04]]) kreis(P, a, b, 0.32); licht(P, -s * 2, 0, 1.6, 'rune', 1.2, 8, 5); }
    { const [x0, z0] = S.W(-0.7, 12.2), [x1, z1] = S.W(0.7, 20.3); K.lava(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), Math.abs(S.dx) > 0.5); for (const v of [13.5, 16.5, 19.5]) K.licht(...S.W(0, v), 0.4, 'glut', 1.6, 7, 4); }
    for (const [u, v, w] of [[-3.8, 18.0, 0.5], [4.0, 19.0, -0.6]]) { const P = bau('WE3_Amboss', u, v, w); kreis(P, 0, 0, 0.72); kreis(P, -0.85, 0.35, 0.45); kreis(P, 1.05, 0.2, 0.42); licht(P, 0, 1.2, 1.6, 'glut', 0.9, 6, 4); }
    becken(-4.6, 6.2); becken(4.6, 6.2);
    { const P = bau('EH_Hochofen', 0, 25.2, PI, gleich(0.9)); kasten(P, -4.05, 4.05, -4.0, 0.4); kasten(P, -3.0, 3.0, 0.2, 2.4); K.seg(...P(0, 2.4), ...P(0, 4.9), 0.8); licht(P, 0, 4.4, 1.8, 'glut', 4.5, 15, 10); licht(P, 0, 4.0, 6, 'glut', 1.6, 12, 8); }
    { const P = bau('EH_Giesserei', 10.6, 15.6, -PI / 2); kasten(P, -3.6, 3.7, -1.8, 1.4); licht(P, 0, 1.8, 1.4, 'glut', 3.0, 11, 7); }
    { const P = bau('EH_Runenamboss', -10.6, 15.0, PI / 2); kasten(P, -2.6, 2.8, -1.4, 1.1); licht(P, 1.7, 1.8, 1.8, 'glut', 2.4, 10, 6); licht(P, -1.2, 1.8, 2.0, 'glut', 1.2, 7, 5); }
    { const P = wand('EH_Zahnradwand', PI + 0.44, 0.45); K.seg(...P(-3.8, 0.4), ...P(3.8, 0.4), 0.6); licht(P, 0, 2.8, 3.4, 'lampe', 1.6, 11); }
    ding('Lore', 4.4, 13.2, 1.2, 1, 0.62); ding('Lore_Ladung', 4.4, 13.2, 1.2, 1, 0); ding('Kohleofen', -3.6, 11.4, 0.4, 1, 0.5);
    um(10.2, 19.6, 2, 'KKS'); um(-10.0, 11.6, 2, 'KHB'); um(6.6, 25.4, 2, 'CCE'); um(-7.2, 26.4, 1.8, 'KW'); um(10.2, 10.0, 1.8, 'CB'); saum('FFKTF'); decke(12);
    wege.push([-4.4, 14.4], [4.6, 16.4], [-6.6, 18], [4.2, 24.6]); K.truhe('saal', ...S.W(8.6, 24.6), -PI + 0.7 + S.rot); K.lager('a', ...S.W(-4.4, 21.2), ['kumpel', 'kumpel', 'kumpel'], 1.3, 15); K.lager('b', ...S.W(5.6, 18.4), ['kumpel', 'kumpel', 'geist'], 1.3, 15);
  } else if (S.thema === 'gruft') {   // Königsgruft: zwei Säulenreihen, steinerne Könige in den Wänden, Runen im Boden
    grund('rune', 1.35);
    for (const [a, s] of [[PI / 2 - 0.62, 1], [PI / 2 + 0.62, 1], [0.3, 1], [PI - 0.3, 1], [-0.32, 1], [PI + 0.32, 1]]) { const P = wand('WE3_Koenig', a, 0.5, { s }); K.seg(...P(-3.8, 0.35), ...P(3.8, 0.35), 0.55); K.seg(...P(-0.95, 1.1), ...P(0.95, 1.1), 0.72); licht(P, 0, 3.4, 1.4, 'feuer', 1.7, 9, 6); licht(P, 0, 2.6, 5, 'rune', 1.0, 9, 6); }
    for (const s of [-1, 1]) for (const v of [7.6, 14.6]) { const u = s * 5.9, [x, z] = S.W(u, v), P = bau('WE3_Saeule', u, v, 0, { sx: 0.86, sz: 0.86, sy: (S.hoch(x, z) + 0.7) / 11.7 }); kreis(P, 0, 0, 1.28); for (const [a, b] of [[1.12, 1.04], [-1.12, 1.04], [1.12, -1.04], [-1.12, -1.04]]) kreis(P, a * 0.86, b * 0.86, 0.3); licht(P, -s * 1.9, 0, 1.6, 'rune', 1.1, 8, 5); }
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) K.setz('B3_Pflaster', ...S.W(s * 1.02, 2.4 + i * 4), (s > 0 ? 0 : PI) + S.rot, { flach: 1 });
    { const P = bau('EH_Zwergentor', 0, 22.2, PI, gleich(0.72)); for (const s of [-1, 1]) { K.seg(...P(s * 2.2, -0.65), ...P(s * 2.2, 0.75), 0.5); K.seg(...P(s * 2.2, 0.1), ...P(s * 4.4, 0.1), 0.95); K.seg(...P(s * 3.6, 1.9), ...P(s * 4.6, 1.9), 1.05); K.seg(...P(s * 1.95, -2.3), ...P(s * 1.95, -1.0), 0.25); kreis(P, s * 5.65, 1.5, 0.5); licht(P, s * 5.65, 2.2, 2.0, 'feuer', 0.9, 8, 5); } licht(P, 0, 3.4, 5.4, 'rune', 0.9, 10, 7); licht(P, 0, -1.6, 2.6, 'lampe', 1.4, 8); }
    { const P = bau('EH_Goldlager', 0, 28.0, PI, gleich(0.8)); kasten(P, -2.4, 2.4, -1.6, 1.1); licht(P, 0, 2.6, 2.0, 'lampe', 1.3, 9); }
    for (const v of [10.8, 17.2]) { const [x, z] = S.W(0, v), y = S.hoch(x, z); K.setz('EH_Kronleuchter', x, z, v, { y: y + 0.1 }); K.licht(x, z, y - 5, 'lampe', 2.0, 15, 12); }
    for (const v of [11.1, 18.1]) for (const s of [-1, 1]) becken(s * 5.9, v); ding('Runenplatte', 0, 16.0, 0, 1.9); { const [x, z] = S.W(0, 16.0); K.licht(x, z, 0.8, 'rune', 1.6, 9, 5); }
    um(-10.4, 14.6, 2, 'ZQN'); um(10.4, 14.6, 2, 'ZQZ'); um(-3.4, 26.4, 1.6, 'ZZQ'); um(3.4, 26.4, 1.6, 'ZZN'); um(-10, 21.0, 1.8, 'ZQ'); um(10, 21.0, 1.8, 'QN'); um(-9.6, 7.6, 1.6, 'NZ'); um(9.6, 7.6, 1.6, 'QZ'); decke(10);
    wege.push([0, 14], [0, 22], [-9.4, 11.5], [9.4, 11.5], [-9.4, 18], [9.4, 18]); K.truhe('saal', ...S.W(0, 25.7), PI + S.rot); K.lager('a', ...S.W(0, 16.0), ['geist', 'geist', 'geist', 'geist'], 2, 16); K.lager('b', ...S.W(8.8, 17.6), ['kumpel', 'kumpel'], 1.1, 13);
  } else {   // Pilzsee: unterirdischer See, Riesenpilze, Felspfeiler, eine Fischerhütte am Ufer
    grund('pilz', 1.6); K.teich(...S.W(2.6, 18.2), 7.8, 'wasser');
    const pilz = (u, v, s) => { ding('Leuchtpilz', u, v, q(0, 6.28), s, s > 3 ? 0.13 * s : 0, -0.03 * s); const [x, z] = S.W(u, v); K.licht(x, z, 0.35 * s, 'pilz', 1.0 + s * 0.16, 6 + s, 5 + s); };
    for (const [u, v, s] of [[-6.4, 9.2, 6.4], [-8.4, 11.2, 4.4], [-4.8, 11.6, 3.4], [9.6, 9.4, 7.4], [11.2, 12.0, 4.6], [7.4, 8.0, 3.4], [-3.0, 26.6, 6.8], [-0.6, 27.4, 4.2], [11.2, 23.6, 5.6], [9.2, 26.0, 3.6], [-11.4, 24.4, 4.2]]) pilz(u, v, s);
    for (const [u, v, s] of [[-11.4, 7.8, 1.9], [9.4, 28.0, 2.1]]) { const [x, z] = S.W(u, v), h = S.hoch(x, z) + 0.8; K.setz('EH_Felssaeule', x, z, q(0, 6.28), { sx: s, sz: s, sy: h / 5.6 }); K.circle(x, z, 0.86 * s); }
    { const P = bau('EH_Zwergenwaechter', 2.6, 18.2, PI, { ...gleich(1.05), y: -0.12 }); kasten(P, -2.25, 2.25, -1.95, 1.95); for (const [a, b] of [[-3.2, 1.6], [3.2, 1.6], [0, -3.2]]) licht(P, a, b, 0.9, 'pilz', 1.9, 10, 7); licht(P, 0, 3.4, 6, 'pilz', 1.0, 10, 7); }   // steinerner König mitten im See
    { const P = wand('EH_Quellkopf', 1.34, 2.35); K.seg(...P(-2.6, -1.2), ...P(2.6, -1.2), 0.9); kasten(P, -2.9, 2.9, -0.6, 3.3); licht(P, 0, 1.4, 1.6, 'kristall', 2.4, 12, 8); licht(P, 0, 3.6, 4.6, 'kristall', 1.2, 10, 7); }
    { const P = bau('B3_HausC', -9.8, 18.6, PI / 2 + 0.1); kasten(P, -2.65, 2.65, -2.95, 2.95); kasten(P, -0.35, 2.4, 3.3, 4.25, 0.2); licht(P, 0.4, 4.6, 2.2, 'lampe', 1.6, 10); } lampe(-5.6, 22.6);
    for (const a of [0.1, 2.0, -0.45]) { const P = wand('B3_Druse', a, 0.4, { y: 8.4, s: 1.1 }); licht(P, 0, 2.6, 8.4, 'kristall', 1.5, 10, 9); }
    um(-6.4, 14.8, 1.6, 'BER'); um(-7.2, 24.2, 1.8, 'CBH'); um(-2.6, 8.4, 2, 'PPP'); um(8.0, 13.0, 1.6, 'PP'); um(12.2, 17.8, 1.4, 'PF'); um(4, 7.4, 1.8, 'PT'); saum('PPTFPT', 38); decke(24, [2, 4.4]);
    wege.push([-5.4, 13.6], [6.2, 11], [-6, 21.5], [-1.4, 23.4], [8.6, 23.4]); K.truhe('saal', ...S.W(12.0, 20.4), -PI / 2 + S.rot); K.lager('a', ...S.W(5.8, 12.4), ['skorpion', 'skorpion', 'skorpion'], 1.6, 15); K.lager('b', ...S.W(-3.4, 23.6), ['fledermaus', 'fledermaus', 'fledermaus', 'kumpel'], 1.5, 15);
  }
  return wege.map(([u, v]) => S.W(u, v));
}

// Königsstrecken: Steinbögen (EH_Portalbogen) statt Türstöcke, an den Stößen Wandpfeiler und Feuerkörbe. Wählt bis zu n Strecken ohne Gefahr, gern in der Nähe der Hallen
export function koenigsstrecken(edges, S, r, n) {
  const l = edges.filter(e => !e.broken && !e.old).map(e => [e, r() * 1.4 - (S.some(q => q.n === e.a || q.n === e.b) ? 0.8 : 0) - (e.rail ? 0.2 : 0)]).sort((a, b) => a[1] - b[1]); for (const [e] of l.slice(0, n)) e.stein = true;
}
