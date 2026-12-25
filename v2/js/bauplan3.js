// Bauplan der Ebene 3 (Bausteine aus assets/bauten/b3 und b3d, gebaut mit tools/bauten/b3.py und b3_stadt.py): die Bergmannsstadt in der großen Höhle am
// Eingang der Mine. Schenke, Pochwerk mit Wasserrad, Förderturm, Speicher, Schmiede, Knappenhäuser und Wohnungen im Fels, im Norden das Königstor, hinter
// dem die Stollen beginnen. Vorderseite aller Bausteine ist +Z; Ursprung unten Mitte, Maße in Metern.
// Ortsangaben: u = quer zur Hauptstraße (Osten positiv), v = Abstand vom Königstor nach Süden. Der Start liegt im Süden mit Blick auf die ganze Stadt.

// ---------------------------------------------------------------- Höhle: gerundetes Rechteck mit steilen Wänden und Kuppel
const HA = 22, HB = 19, EXP = 3;
// Querschnitt: [Weite (Anteil des Umrisses), Höhe in m]. Die Wand steht bis 8 m fast senkrecht, darüber wölbt sich die Kuppel bis 16,5 m
export const PROFIL = [[1, 0], [1.02, 2.6], [1.03, 5.2], [1.0, 7.8], [0.955, 10], [0.87, 12.1], [0.74, 13.8], [0.55, 15.1], [0.34, 16.0], [0.17, 16.45], [0.07, 16.6]];   // in der Mitte bleibt ein Schacht nach oben offen
const TORHOCH = 12.4, TORWEIT = 9.2;   // hinter dem Königstor steht der Fels senkrecht bis über dessen Giebel
export function hoehle(gx, zN) {
  const mz = zN + HB, rho = (x, z) => (Math.abs((x - gx) / HA) ** EXP + Math.abs((z - mz) / HB) ** EXP) ** (1 / EXP);
  const rand = (a) => { const c = Math.cos(a), s = Math.sin(a), d = 1 / (Math.abs(c / HA) ** EXP + Math.abs(s / HB) ** EXP) ** (1 / EXP); return [gx + c * d, mz + s * d]; };   // Punkt des Umrisses in Richtung a (0 = Osten, π/2 = Süden)
  const kuppel = (r) => { if (r >= PROFIL[3][0]) return PROFIL[3][1]; for (let i = 3; i + 1 < PROFIL.length; i++) { const [a, h] = PROFIL[i], [b, g] = PROFIL[i + 1]; if (r >= b) return h + (g - h) * (a - r) / (a - b); } return PROFIL.at(-1)[1]; };
  const amTor = (x, z) => { const u = Math.abs(x - gx); return z < mz ? Math.max(0, Math.min(1, (TORWEIT + 2.5 - u) / 2.5)) : 0; };   // 1 = Wand hinter dem Königstor
  const hoch = (x, z) => { const h = kuppel(rho(x, z)), t = amTor(x, z), v = z - zN; return t && v < 7 ? Math.max(h, t * (TORHOCH + Math.max(0, v) / 7 * 1.4)) : h; };
  return { x: gx, z: mz, gx, zN, zS: zN + 2 * HB, A: HA, B: HB, rho, rand, hoch, amTor, torhoch: TORHOCH, innen: (x, z) => z > zN - 0.05 && rho(x, z) < 1.0, gang: 2.0,
    // begehbar: bis dicht vor die Wand; das Königstor steht dem ganzen Fels vor, frei bleibt nur sein Durchgang
    boden: (x, z) => { const u = Math.abs(x - gx), v = z - zN; return v > 0 && (v < 3.4 && u < 8.2 ? u < 2.0 : rho(x, z) < 0.955); } };
}

// ---------------------------------------------------------------- Stadt
// K = { H (Höhle), setz(n, x, z, rot, o), seg, circle, licht(x, y, z, art, k, R), prop(n, x, z, rot, s, solid), truhe, lager, r }
export function stadt(K) {
  const { H, r } = K, W = (u, v) => [H.gx + u, H.zN + v];
  const rahmen = (x, z, rot) => { const c = Math.cos(rot), s = Math.sin(rot); return (a, b) => [x + a * c + b * s, z - a * s + b * c]; };
  const kasten = (P, x0, x1, z0, z1, rr = 0.25) => { const A = x0 + rr, B = x1 - rr, C = z0 + rr, D = z1 - rr; for (const [a, b, d, e] of [[A, C, B, C], [B, C, B, D], [B, D, A, D], [A, D, A, C]]) K.seg(...P(a, b), ...P(d, e), rr); };
  const kreis = (P, a, b, rr) => K.circle(...P(a, b), rr);
  const bau = (n, u, v, rot, o) => { const [x, z] = W(u, v); K.setz(n, x, z, rot, o); return rahmen(x, z, rot); };
  const lampe = (u, v, rot) => { const P = bau('B3_Lampe', u, v, rot); kreis(P, 0, 0, 0.24); K.licht(...P(0, 0), 2.7, 'lampe', 2.1, 9, 4.5); };

  // Königstor: Durchgang 4,3 m, davor zwei steinerne Wächter und Feuerschalen
  { const P = bau('B3_Tor', 0, 1.05, 0); for (const s of [-1, 1]) { kasten(P, s < 0 ? -7.6 : 2.15, s < 0 ? -2.15 : 7.6, -1.3, 0.9, 0.3); kreis(P, s * 5.4, 1.1, 1.35); kreis(P, s * 3.55, 2.05, 0.55); K.licht(...P(s * 3.55, 2.6), 2.4, 'feuer', 1.7, 12); K.feuer?.(...P(s * 3.55, 2.05), s); }
    K.licht(...P(0, 3.6), 7.5, 'rune', 0.9, 9); K.licht(...P(0, 0.2), 2.6, 'lampe', 0.9, 8); }
  // zwei Säulen tragen die Kuppel vor dem Tor
  for (const s of [-1, 1]) { const [x, z] = W(s * 6.5, 7.0), P = bau('B3_Saeule', s * 6.5, 7.0, 0, { sy: (H.hoch(x, z) + 0.5) / 12.14 }); kreis(P, 0, 0, 1.75); for (const [a, b] of [[0, 2.2], [-s * 2.2, 0]]) K.licht(...P(a, b), 5.0, 'lampe', 0.8, 9); }

  // Westen: Schenke, Pochwerk mit Mühlbach, Doppelhaus mit Laden, Wohnung im Fels
  { const P = bau('B3_HausB', -13.6, 14.4, Math.PI / 2); kasten(P, -4.35, 4.35, -3.05, 3.05); for (const x of [-4.0, -1.35, 1.35, 4.0]) kreis(P, x, 4.9, 0.34); for (const [a, b] of [[-3.6, 4.2], [-3.0, 4.35], [3.5, 4.2]]) kreis(P, a, b, 0.45);
    for (const x of [-2.7, 2.7]) K.licht(...P(x, 5.2), 2.3, 'lampe', 1.2, 9); K.licht(...P(0, 5.6), 5.0, 'lampe', 0.7, 9); K.licht(...P(4.9, 0), 2.0, 'lampe', 0.6, 6); }
  { const P = bau('B3_Pochwerk', -17.0, 26.4, Math.PI / 2); K.werk?.(P); K.licht(...P(-0.6, 3.2), 2.6, 'lampe', 1.1, 9); K.licht(...P(4.2, 1.6), 1.2, 'wasser', 1.0, 6); }
  { const P = bau('B3_HausC', -8.7, 32.5, 2.5); kasten(P, -2.65, 2.65, -2.95, 2.95); kasten(P, -0.35, 2.4, 3.3, 4.25, 0.2); K.licht(...P(0.4, 4.6), 2.2, 'lampe', 1.15, 9); }
  fels(K, 'B3_FelsA', -2.15, 1.5, [[-2.6, 2.4], [2.6, 2.4], [0, 2.7]]);

  // Osten: Förderturm, Speicher am Gleisende, Schmiede, Knappenhaus, zweite Wohnung im Fels
  { const P = bau('B3_Foerderturm', 11.0, 18.6, 0); K.turm?.(P); K.licht(...P(-1.8, 3.4), 2.8, 'lampe', 1.2, 11); K.licht(...P(4.8, 2.9), 2.2, 'lampe', 0.9, 8); K.licht(...P(-1.8, 0), 9.0, 'lampe', 0.9, 10); }
  { const P = bau('B3_Speicher', 17.4, 26.2, -Math.PI / 2); K.speicher?.(P); K.licht(...P(0, 3.6), 2.4, 'lampe', 1.1, 9); }
  { const P = bau('B3_Schmiede', 14.0, 7.8, -0.72); for (const [a, b] of [[-3.6, 3.0], [3.6, 3.0], [-3.6, -0.2], [3.6, -0.2]]) kreis(P, a, b, 0.55); kasten(P, -3.75, 3.75, -3.1, -2.6, 0.2); for (const s of [-1, 1]) K.seg(...P(s * 3.35, -2.8), ...P(s * 3.35, -0.2), 0.25); kasten(P, -1.6, 1.6, -2.7, -0.75, 0.2);
    kreis(P, 0, 0.5, 0.6); kreis(P, -2.35, 1.2, 0.65); kreis(P, -2.7, -1.6, 0.6); kreis(P, 2.4, -1.4, 0.7); kreis(P, 2.6, 1.4, 0.6); K.licht(...P(0, 0.4), 1.6, 'glut', 2.1, 11); K.esse?.(...P(0, -1.65)); for (const x of [-1.7, 1.7]) K.licht(...P(x, 3.6), 3.0, 'lampe', 0.9, 8); }
  { const P = bau('B3_HausA', 9.2, 32.8, -2.45); kreis(P, 0, 0, 3.05); kreis(P, 0, 3.4, 0.7); kreis(P, -2.4, 2.5, 0.42); kreis(P, -2.95, 1.9, 0.4); kreis(P, 2.75, 1.5, 0.6); K.licht(...P(0, 4.0), 2.2, 'lampe', 1.15, 9); }
  fels(K, 'B3_FelsB', 0.72, 1.4, [[-1.6, 2.2], [1.6, 2.2]]); fels(K, 'B3_FelsB', -0.30, 1.3, [[-1.6, 2.2]]);

  // Höhlenwand: Laufsteg der Hauer, verschlossener Seitenstollen, Kristallkanzel am Boden, große Drusen hoch über den Dächern
  { const P = wand(K, 'B3_Steg', Math.PI + 0.12, 0.75); for (const x of [-3.7, -1.25, 1.25, 3.7]) kreis(P, x, 1.75, 0.3); kreis(P, 4.5, 1.9, 0.45); for (const x of [-1.25, 1.25]) K.licht(...P(x, 2.3), 3.0, 'lampe', 0.8, 8); }
  { const P = wand(K, 'B3_Stollen', Math.PI - 0.80, 0.9); K.seg(...P(-3.3, 0), ...P(3.3, 0), 1.0); kreis(P, 2.35, 1.35, 0.7); for (const s of [-1, 1]) K.licht(...P(s * 1.8, 1.7), 2.4, 'lampe', 0.8, 7); K.licht(...P(0, 0.9), 0.9, 'kristall2', 0.9, 6); }
  { const P = wand(K, 'B3_Kanzel', Math.PI + 0.58, 0.7); kreis(P, 0, -0.2, 2.2); kreis(P, -1.9, -0.2, 1.4); kreis(P, 1.9, -0.3, 1.5); kreis(P, 0.4, 1.2, 1.0); K.licht(...P(0, 3.0), 1.6, 'kristall', 1.3, 9); K.licht(...P(1.6, 2.2), 4.6, 'kristall2', 0.8, 7); }
  [[2.95, 9.4], [3.75, 10.2], [-1.95, 9.8], [-1.19, 9.8], [-0.62, 9.6], [0.36, 9.2], [2.2, 9.8]].forEach(([w, y], i) => { const P = wand(K, 'B3_Druse', w, 0.5, { y, s: 1.0 + (i % 3) * 0.14 }); K.licht(...P(0, 2.6), y, i % 2 ? 'kristall' : 'kristall2', 1.5, 10, 9); });

  // Straße: Pflaster beiderseits der Gleise, runder Platz um die Drehscheibe, Marktstand, Kran am Gleis, Laternen
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) K.setz('B3_Pflaster', H.gx + s * 1.78, H.zN + 4.2 + i * 4, s > 0 ? 0 : Math.PI, { flach: 1 });
  K.setz('B3_Platz', H.gx, H.zN + 26.2, 0, { flach: 1 }); for (const [u, v, w] of [[-1.02, 32.2, 0], [1.02, 32.2, Math.PI], [-1.02, 36.22, 0], [1.02, 36.22, Math.PI], [-6.0, 26.0, Math.PI / 2], [-10.0, 26.0, -Math.PI / 2], [-6.4, 14.4, Math.PI / 2]]) K.setz('B3_Pflaster', H.gx + u, H.zN + v, w, { flach: 1 });
  { const P = bau('B3_Stand', -5.4, 21.4, Math.PI / 2 - 0.12); kasten(P, -1.7, 1.7, -0.75, 1.0, 0.25); K.licht(...P(0, 1.5), 2.1, 'lampe', 0.95, 7); }
  { const P = bau('B3_Kran', 8.0, 23.0, Math.PI / 2); kreis(P, 0, 0, 0.85); K.licht(...P(-1.4, 0), 2.6, 'lampe', 0.8, 7); }
  for (const [u, v, w] of [[3.3, 30.6, 0], [-3.5, 27.6, 0], [3.4, 22.6, 0], [-3.6, 17.2, 0], [3.4, 13.4, 0], [-3.4, 10.2, 0]]) lampe(u, v, w);
}
// Stück an der Höhlenwand in Richtung w (0 = Osten, π/2 = Süden), mit dem Rücken zum Fels; vor = Abstand der Mitte vom Umriss
function wand(K, n, w, vor, o = {}) {
  const { H } = K, [x0, z0] = H.rand(w), [xa, za] = H.rand(w - 0.06), [xb, zb] = H.rand(w + 0.06), l = Math.hypot(xb - xa, zb - za), nx = -(zb - za) / l, nz = (xb - xa) / l, rot = Math.atan2(nx, nz);
  let s = 1; if (o.y) for (let i = 0; i + 1 < PROFIL.length; i++) { const [a, h] = PROFIL[i], [b, g] = PROFIL[i + 1]; if (o.y >= h && o.y < g) s = a + (b - a) * (o.y - h) / (g - h); }   // oben neigt sich die Wand nach innen
  const x = H.x + (x0 - H.x) * s + nx * vor, z = H.z + (z0 - H.z) * s + nz * vor, c = Math.cos(rot), d = Math.sin(rot); K.setz(n, x, z, rot, { y: o.y || 0, sx: o.s, sy: o.s, sz: o.s }); return (a, b) => [x + a * c + b * d, z - a * d + b * c];
}
// Wohnung im Fels: steht an der Höhlenwand in Richtung w (0 = Osten, π/2 = Süden), vor = Abstand der Mitte von der Wand
function fels(K, n, w, vor, tueren) {
  const { H } = K, [x0, z0] = H.rand(w), [xa, za] = H.rand(w - 0.06), [xb, zb] = H.rand(w + 0.06), l = Math.hypot(xb - xa, zb - za), nx = -(zb - za) / l, nz = (xb - xa) / l, rot = Math.atan2(nx, nz), x = x0 + nx * vor, z = z0 + nz * vor, c = Math.cos(rot), s = Math.sin(rot), P = (a, b) => [x + a * c + b * s, z - a * s + b * c];
  K.setz(n, x, z, rot); const b = n === 'B3_FelsA' ? 4.1 : 3.2; K.seg(...P(-b + 0.6, 0.4), ...P(b - 0.6, 0.4), 0.7); K.licht(...P(0, 2.8), 2.3, 'lampe', 1.0, 9); K.licht(...P(0, 2.6), 6.5, 'lampe', 0.7, 9); void tueren;
}
