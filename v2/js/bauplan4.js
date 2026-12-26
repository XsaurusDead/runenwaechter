// Bauplan der Ebene 4 (Bausteine aus assets/bauten/b4 und b4d, gebaut mit tools/bauten/b4.py und b4_stadt.py): die versunkene Oasenstadt. In der Mitte der
// See, am Ostufer die Prachtstraße mit Basar, Läden und Sonnenturm, gegenüber der Palast, dazwischen Gärten, Pavillon, Schöpfrad und der Wasserturm am Ende
// des Aquädukts. Zwei Lapistore im Süden und Norden; der Hauptweg zur großen Pyramide führt mitten hindurch. Vorderseite aller Bausteine ist +Z.
// Ortsangaben: u = quer zur Straße (Osten positiv, in jeder zweiten Karte gespiegelt), v = nach Süden (zum Start), Ursprung in der Mitte des Sees.
export const STADT = { weg: 14, tor: 33, r: 37, see: 10.5 };   // Straße bei u = 14, Tore bei v = ±33, Halbmesser der Stadt, des Sees

// Lage der Stadt: C = { x, z, rot (Richtung +v), s (±1 Spiegelung), y }
export function stadtrahmen(C) {
  const c = Math.cos(C.rot), n = Math.sin(C.rot); C.W = (u, v) => [C.x + C.s * u * c + v * n, C.z - C.s * u * n + v * c];
  C.uv = (x, z) => { const dx = x - C.x, dz = z - C.z; return [C.s * (dx * c - dz * n), dx * n + dz * c]; };
  C.blick = (f) => C.rot + C.s * f;                                    // Blickrichtung f: 0 = Süden, π/2 = Osten
  C.laengs = (f) => C.rot + C.s * f + (C.s < 0 ? Math.PI : 0);          // für Stücke mit gleicher Vorder- und Rückseite: +x zeigt immer nach (cos f, -sin f)
  return C;
}
// Begehbare Stufen: Höhe über dem Stadtboden an Stadtpunkt (u, v)
export function podest(u, v) {
  const a = v, b = u + 24.5;                                             // Palast: a entlang der Front, b nach vorn
  if (Math.abs(a) < 9.6 && b > 3.4 && b < 9.0) { if (Math.abs(a) < 3.45 && b > 6.75) return 0.95 * Math.max(0, Math.min(1, (9.05 - b) / 2.3)); return b < 7.0 ? 0.95 : 0; }
  const d = Math.hypot(u - 8.3, v - 10.4); return d < 3.5 ? 0.37 * Math.max(0, Math.min(1, (3.5 - d) / 0.45)) : 0;   // Pavillon
}

// K = { C, setz(n, x, z, rot, o), seg(ax, az, bx, bz, r), circle(x, z, r), fuss(x, z, rot, halbe Breite, halbe Tiefe),
// licht(x, z, y, art, k, o), feuer(x, z, y, bx, h), truhe(id, x, z, rot), lager(id, x, z, mobs, o), rad, fall, brunnen, tauben, boot }
// Bausteine der Stadt mit Hindernissen, Licht und Feuer; auch die großen Orte draußen (weite4.js) bauen damit
export function stuecke(K) {
  const { C } = K, { W } = C, O = Math.PI / 2;
  const rahmen = (x, z, rot) => { const c = Math.cos(rot), s = Math.sin(rot); return (a, b) => [x + a * c + b * s, z - a * s + b * c]; };
  const kreis = (P, a, b, rr) => K.circle(...P(a, b), rr);
  const kasten = (P, x0, x1, z0, z1, rr = 0.25) => { const A = x0 + rr, B = x1 - rr, C_ = z0 + rr, D = z1 - rr; for (const [a, b, d, e] of [[A, C_, B, C_], [B, C_, B, D], [B, D, A, D], [A, D, A, C_]]) K.seg(...P(a, b), ...P(d, e), rr); K.fuss(...P((x0 + x1) / 2, (z0 + z1) / 2), P.rot, (x1 - x0) / 2, (z1 - z0) / 2); };
  const setz = (n, u, v, rot, o) => { const [x, z] = W(u, v); K.setz('B4_' + n, x, z, rot, o); const P = rahmen(x, z, rot); P.rot = rot; return P; };
  const bau = (n, u, v, f, o) => setz(n, u, v, C.blick(f), o), lang = (n, u, v, f, o) => setz(n, u, v, C.laengs(f), o);
  const lampe = (u, v, f = 0) => { const P = bau('Laterne', u, v, f); kreis(P, 0, 0, 0.4); for (const s of [-1, 1]) K.licht(...P(s * 0.68, 0), 2.45, 'lamp', s < 0 ? 0.9 : 0.45, { glanz: 0.55 }); };

  const tor = (u, v, f) => { const P = bau('Tor', u, v, f); for (const e of [-1, 1]) { kasten(P, e < 0 ? -7.5 : 2.55, e < 0 ? -2.55 : 7.5, -2.1, 2.1, 0.3); K.feuer(...P(e * 5.3, 0), 12.05, 0.95, 1.7); for (const z of [-1, 1]) K.licht(...P(e * 3.05, z * 2.35), 3.6, 'lamp', 0.9, { glanz: 0.5 }); } K.licht(...P(0, 0), 4.6, 'lamp', 1.0, { glanz: 0.6 }); };
  const mauer = (u, v, f) => { const P = lang('Mauer', u, v, f); K.seg(...P(-3.4, 0), ...P(3.4, 0), 0.95); K.fuss(...P(0, 0), P.rot, 4, 0.75); };
  const bruch = (u, v, f) => { const P = lang('MauerBruch', u, v, f); K.seg(...P(-2.6, 0), ...P(1.9, 0), 0.85); kreis(P, 2.9, 0.1, 0.9); K.fuss(...P(-0.4, 0), P.rot, 2.6, 0.75); };
  const turm = (u, v, f) => { const P = bau('Wachturm', u, v, f); kreis(P, 0, 0, 2.75); K.fuss(...P(0, 0), P.rot, 2.1, 2.1); K.feuer(...P(0, 0), 9.1, 0.95, 1.7); };
  const hausA = (u, v, f) => { const P = bau('HausA', u, v, f); kasten(P, -3.6, 3.6, -3.75, 3.1); kreis(P, 1.95, 3.35, 0.35); kreis(P, 0.85, 3.4, 0.35); kreis(P, 3.0, 3.4, 0.35); for (const x of [0.55, 3.35]) kreis(P, x, 4.55, 0.16); for (const [x, z, q] of [[-3.35, 3.6, 0.45], [-2.65, 3.55, 0.3], [3.75, 3.5, 0.4], [0.15, 3.55, 0.4]]) kreis(P, x, z, q); for (const x of [-2.25, -0.42]) K.licht(...P(x, 3.7), 2.0, 'lamp', 0.9, { glanz: 0.5 }); };
  const hausB = (u, v, f) => { const P = bau('HausB', u, v, f); kasten(P, -3.2, 3.2, -3.2, 3.45); for (const [x, z, q] of [[-2.8, 3.95, 0.45], [2.9, 3.95, 0.4], [3.5, 3.3, 0.35]]) kreis(P, x, z, q); for (const x of [-2.25, 2.25]) K.licht(...P(x, 3.85), 2.1, 0x48d8c8, 0.85, { glanz: 0.5 }); K.licht(...P(0, 4.2), 2.2, 'lamp', 0.7, { glanz: 0 }); };
  const hausC = (u, v, f) => { const P = bau('HausC', u, v, f); kasten(P, -4.2, 4.2, -2.85, 1.2); for (const x of [-4.05, -1.35, 1.35, 4.05]) kreis(P, x, 2.75, 0.3); K.seg(...P(1.8, 2.95), ...P(3.7, 2.95), 0.4); for (const [x, z, q] of [[-3.7, 3.6, 0.5], [-3.0, 3.75, 0.35], [-2.45, 3.5, 0.4], [4.45, 2.0, 0.45], [4.5, 1.2, 0.35]]) kreis(P, x, z, q); for (const [x, c] of [[-2.7, 'lamp'], [0, 0x48d8c8], [2.7, 'lamp']]) K.licht(...P(x, 2.2), 2.4, c, 0.8, { glanz: 0.45 }); K.licht(...P(2.55, 0.6), 4.3, 'fire', 0.6, { glanz: 0.3 }); };
  const hausD = (u, v, f) => { const P = bau('HausD', u, v, f); kasten(P, -2.95, 2.95, -2.75, 2.75); kreis(P, 0, 3.0, 0.75); for (const [x, z, q] of [[2.4, 3.2, 0.42], [3.1, 2.7, 0.35], [-2.3, 3.2, 0.42]]) kreis(P, x, z, q); for (const x of [-1.35, 1.35]) K.licht(...P(x, 3.2), 2.4, 'lamp', 0.9, { glanz: 0.5 }); };
  const sonnenturm = (u, v, f) => { const P = bau('Sonnenturm', u, v, f); kasten(P, -2.9, 2.9, -2.9, 2.9, 0.4); kreis(P, 0, 3.1, 0.8); K.feuer(...P(0, 0), 16.6, 0.75, 1.5); K.licht(...P(0, 3.4), 3.4, 'lamp', 0.9, { glanz: 0 }); };
  const stand = (u, v, f) => { const P = bau('Stand', u, v, f); kasten(P, -1.6, 1.6, -0.95, 1.0, 0.3); K.licht(...P(0, 1.1), 2.1, 'lamp', 0.9, { glanz: 0.5 }); };
  const garten = (u, v, f) => { const P = bau('Garten', u, v, f); kasten(P, -4.95, 4.95, -3.6, 3.7); kreis(P, 0, 4.35, 1.0); for (const s of [-1, 1]) { kreis(P, s * 4.2, 4.2, 0.45); K.licht(...P(s * 2.4, 4.4), 1.5, s < 0 ? 0x48d8c8 : 'lamp', 0.8, { glanz: 0 }); } };
  const brunnen = (u, v, f = 0) => { const P = bau('Springbrunnen', u, v, f); kreis(P, 0, 0, 2.3); K.fuss(...P(0, 0), P.rot, 2.0, 2.0); K.licht(...P(0, 1.0), 2.4, 0x58e0e8, 0.8, { glanz: 0.25 }); K.brunnen?.(...P(0, 0)); };
  const taubenturm = (u, v, f) => { const P = bau('Taubenturm', u, v, f); kreis(P, 0, 0, 2.45); K.fuss(...P(0, 0), P.rot, 1.9, 1.9); K.tauben?.(...P(0, 0)); };
  const pavillon = (u, v, f) => { const P = bau('Pavillon', u, v, f); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; kreis(P, Math.cos(a) * 2.9, -Math.sin(a) * 2.9, 0.22); } for (const k of [2, 3, 4, 5, 6]) { const a = k / 8 * Math.PI * 2, ap = 2.68, h = 0.95, q = (t) => { const x = t * h, z = ap; return [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)]; }; K.seg(...P(...q(-1)), ...P(...q(1)), 0.12); } kreis(P, 0, -0.35, 0.6); K.licht(...P(0, 0), 2.7, 'lamp', 1.3, { glanz: 0.6 }); K.fuss(...P(0, 0), P.rot, 2.4, 2.4); };
  const platte = (u, v, f) => { const [x, z] = W(u, v); K.setz('B4_Pflaster', x, z, C.laengs(f), { flach: 1 }); }, palme = (n, u, v, f, s = 1) => { const P = bau('Palme' + n, u, v, f, { s }); kreis(P, 0, 0, n === 'A' ? 0.36 : 0.7); };
  return { rahmen, kreis, kasten, setz, bau, lang, lampe, tor, mauer, bruch, turm, hausA, hausB, hausC, hausD, sonnenturm, stand, garten, brunnen, taubenturm, pavillon, platte, palme };
}

export function stadt(K) {
  const { C } = K, { W } = C, O = Math.PI / 2, { rahmen, kreis, kasten, setz, bau, lang, lampe, tor, mauer, bruch, turm, hausA, hausB, hausC, hausD, sonnenturm, stand, garten, brunnen, taubenturm, pavillon, platte, palme } = stuecke(K);

  // ---------------------------------------------------------------- Tore und Stadtmauer
  for (const s of [1, -1]) tor(STADT.weg, s * STADT.tor, s > 0 ? 0 : Math.PI);
  for (const s of [1, -1]) { mauer(25.6, s * 33, 0); mauer(2.4, s * 33, 0); mauer(-5.6, s * 33, 0); turm(-12.0, s * 33, s > 0 ? 0.6 : 2.6); turm(32.2, s * 33, s > 0 ? -0.5 : Math.PI + 0.5); }
  mauer(32.6, 26.4, O); mauer(32.6, 18.4, O); mauer(32.6, 10.4, O); bruch(32.6, 3.6, O); bruch(32.6, -9.4, -O); mauer(32.6, -16.2, O); mauer(32.6, -24.2, O);

  // ---------------------------------------------------------------- Ostseite: Basar über der Straße, Läden, Sonnenturm
  { const P = bau('Basar', STADT.weg, 21.4, 0); for (const s of [-1, 1]) { K.seg(...P(s * 2.55, -4.2), ...P(s * 2.55, 4.2), 0.55); for (const z of [-4.6, -2.3, 0, 2.3, 4.6]) kreis(P, s * 3.75, z, 0.2); kreis(P, s * 3.4, s > 0 ? -3.5 : 4.0, 0.5); } for (const [z, c] of [[-3.45, 'lamp'], [-1.15, 0x48d8c8], [1.15, 0xff7048], [3.45, 'lamp']]) K.licht(...P(0, z), 2.6, c, 1.0, { glanz: 0.5 }); K.fuss(...P(-2.6, 0), P.rot, 1.0, 4.4); K.fuss(...P(2.6, 0), P.rot, 1.0, 4.4); }
  hausA(23.9, 23.6, -O); hausC(24.4, 13.4, -O); hausB(24.2, -10.6, -O); hausD(24.2, -19.6, -O);
  sonnenturm(25.4, 4.0, -O);
  stand(10.0, -13.0, O - 0.2); stand(19.4, -26.4, -O + 0.15);

  // ---------------------------------------------------------------- Westufer: Palast mit Freitreppe; oben auf der Terrasse eine Truhe im Iwan
  { const P = bau('Palast', -24.5, 0, O); K.fuss(...P(0, -0.3), P.rot, 9.3, 7.1);
    const zaun = [[-3.55, 9.0], [-3.55, 6.55], [-9.4, 6.55], [-9.4, 3.3], [-9.4, -7.0], [9.4, -7.0], [9.4, 3.3], [9.4, 6.55], [3.55, 6.55], [3.55, 9.0]]; for (let i = 0; i + 1 < zaun.length; i++) K.seg(...P(...zaun[i]), ...P(...zaun[i + 1]), 0.3);
    for (const s of [-1, 1]) { kreis(P, s * 9.0, 4.9, 1.3); kreis(P, s * 3.75, 7.85, 0.65); K.seg(...P(s * 9.4, 3.3), ...P(s * 4.9, 3.3), 0.35); K.seg(...P(s * 4.6, 3.4), ...P(s * 2.75, 5.5), 0.1); K.seg(...P(s * 3.0, 5.45), ...P(s * 2.35, 5.45), 0.35); K.seg(...P(s * 4.4, 3.3), ...P(s * 3.3, 5.3), 0.3); K.seg(...P(s * 2.3, 5.4), ...P(s * 2.3, 4.2), 0.25); kreis(P, s * 4.35, 5.0, 0.45); kreis(P, s * 2.45, 6.3, 0.42); K.feuer(...P(s * 3.75, 8.85), 1.75, 0.6, 1.1); for (const q of [6.0, 8.1]) K.licht(...P(s * q, 3.6), 3.4, q < 7 ? 'lamp' : 0x48d8c8, 0.8, { glanz: 0.45 }); }
    K.seg(...P(-2.2, 4.15), ...P(2.2, 4.15), 0.2); K.licht(...P(0, 5.1), 5.0, 'lamp', 1.4, { glanz: 0.7 }); K.licht(...P(0, 9.6), 1.6, 'lamp', 0.8, { glanz: 0 }); K.truhe('c_palast', ...P(0, 4.75), P.rot); K.lager('l4_palast', ...P(0, 11.0), ['grabwaechter', 'grabgeist'], { wake: 13, tight: 1.4 }); }

  // ---------------------------------------------------------------- Nordufer: hängender Garten, Haus des Teppichhändlers, Wasserturm mit Aquädukt
  garten(-5.4, -23.0, 0);
  hausA(5.0, -24.0, 0);
  { const r = 17.4, k = Math.SQRT1_2, P = bau('Wasserturm', -r * k, -r * k, Math.PI / 4); kasten(P, -1.55, 1.55, -1.55, 1.55, 0.3); kreis(P, 0, 2.55, 2.0); K.fall?.(P); K.licht(...P(0, 3.0), 1.6, 0x58e0e8, 1.0, { glanz: 0.3 });
    for (let i = 0; i < 4; i++) { const d = r + 5.4 + 8 * i, Q = lang('Aquaedukt', -d * k, -d * k, Math.PI * 0.75); for (const a of [-4, 0, 4]) if (a > -4 || i === 0) kreis(Q, -a, 0, 0.78); K.fuss(...Q(0, 0), Q.rot, 4, 0.6); } }

  // ---------------------------------------------------------------- Südufer: Brunnenplatz, Kuppelhaus, Töpferei, Taubenturm; Schöpfrad im See, Pavillon am Wasser
  brunnen(-3.6, 17.0, 0);
  hausB(1.4, 26.2, Math.PI); hausC(-14.8, 21.4, 2.54);
  taubenturm(-23.4, 18.6, 2.2);
  { const P = bau('Schoepfrad', -6.2, 7.2, O, { tief: -1.25 }); for (const s of [-1, 1]) K.seg(...P(s * 1.35, -1.7), ...P(s * 1.35, 1.7), 0.4); K.rad?.(P); }
  pavillon(8.3, 10.4, O);
  K.boot?.(W(0, 0));

  // ---------------------------------------------------------------- Straße: Platten, runder Platz mit Sternmosaik, Laternen, Palmen
  for (const [a, b] of [[37.5, 1], [-37.5, -1]]) for (let v = a; Math.abs(v) > 5.4; v -= b * 4) for (const s of [-1, 1]) platte(STADT.weg + s * 1.52, v, v % 8 > 4 ? 0 : Math.PI);
  { const [x, z] = W(15.2, -1.0); K.setz('B4_Platz', x, z, C.rot, { flach: 1 }); }
  for (const u of [21.2, 25.2, 29.2]) platte(u, -2.7, O);
  for (const v of [-3.0, 0, 3.0]) platte(-13.4, v, 0);
  for (const [u, v, f] of [[17.9, 28.4, 0], [10.3, 28.2, 0], [18.4, 9.2, O], [10.6, -11.0, O], [18.9, -7.2, O], [19.0, 0.9, O], [18.3, -14.8, O], [10.4, -19.4, O], [18.3, -30.2, 0], [-13.6, 6.4, O], [-13.6, -6.4, O], [-8.4, 13.6, 0.8], [3.4, 15.6, 0], [3.0, -15.8, 0]]) lampe(u, v, f);
  for (const [n, u, v, f, s] of [['A', 10.4, 3.4, 0.4, 0.96], ['B', -12.6, 10.2, 1.2, 1], ['A', -13.0, -9.6, 2.1, 1.08], ['B', 1.6, -13.0, 0.2, 1], ['A', -10.6, 13.0, 4.0, 0.94], ['A', 6.6, 16.6, 3.0, 1.04], ['A', 20.8, 1.0, 5.1, 0.95], ['B', 20.6, -5.2, 2.6, 0.9], ['A', -16.8, 14.2, 1.0, 1.1], ['B', 28.6, -3.0, 0, 1], ['A', -14.0, -27.6, 2.0, 1.05], ['B', -18.0, 28.4, 0.6, 1.05], ['A', -30.6, 13.0, 1.6, 1.1], ['A', -31.4, -12.4, 3.6, 1.12], ['B', 8.4, 30.4, 4.4, 0.9]]) palme(n, u, v, f, s);
  K.lager('l4_weg1', ...W(15.4, -3.0), ['schakal', 'schakal'], { wake: 13 }); K.lager('l4_markt', ...W(-6.0, 22.6), ['mumie', 'wuestenkobra'], { wake: 13 });
}
