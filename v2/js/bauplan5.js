// Schwarze Festung der Ebene 5: wo die Bausteine aus dem Kit b5/b5f stehen. Reine Rechnung ohne Darstellung (stadt5.js setzt sie in die Welt).
// Vom Vorsprung führen zwei Kettenbrücken zu den Festungsinseln: links die Kolossschmiede, rechts der Seelenkerker. Von dort hängen zwei längere
// Brücken zur Wachinsel in der Mitte – zwei Rundwege neben dem geraden Damm. Im See ringsum steht die Ringmauer mit Türmen, im Norden die Zitadelle.
const { atan2, hypot, sin, cos, PI, asin } = Math;
export const FESTUNG = { r: 9, y: 2.0, x: 27, z: 57, halb: 1.28 };

// Rahmen einer Insel: W(u, v) mit v zur Mitte der Halle (Schauseite), u quer dazu und auf beiden Inseln nach Norden positiv
export function inselrahmen(s) { const x = s * FESTUNG.x, z = FESTUNG.z, rot = -s * PI / 2; return { s, x, z, y: FESTUNG.y, r: FESTUNG.r, rot, W: (u, v) => [x - s * v, z - u], blick: (du, dv) => atan2(-s * dv, -du) }; }
// Steg von Kreis a nach Kreis b: L = Länge des Modells, h = Durchhang
export function steg(n, a, b, L, h) {
  const dx = b.x - a.x, dz = b.z - a.z, l = hypot(dx, dz), ux = dx / l, uz = dz / l, m = (a.r + (l - b.r)) / 2, t0 = m - L / 2;
  return { n, L, h, ux, uz, ax: a.x + ux * t0, az: a.z + uz * t0, bx: a.x + ux * (t0 + L), bz: a.z + uz * (t0 + L), ya: a.y, yb: b.y, x: a.x + ux * m, z: a.z + uz * m, y: (a.y + b.y) / 2, rot: atan2(-uz, ux), kipp: asin((b.y - a.y) / L) };
}
export function stegort(s, x, z) { const dx = x - s.ax, dz = z - s.az; return [dx * s.ux + dz * s.uz, dx * s.uz - dz * s.ux]; }   // [längs, quer]
export function steghoehe(s, x, z) { const t = Math.max(0, Math.min(1, stegort(s, x, z)[0] / s.L)); return s.ya + (s.yb - s.ya) * t - s.h * 4 * t * (1 - t); }

export function festungsgrund(ledge, island) {
  const inseln = [-1, 1].map(inselrahmen);
  return { inseln, stege: inseln.flatMap(i => [steg('BrueckeA', ledge, i, 9.3, 0.40), steg('BrueckeB', island, i, 15.4, 0.95)]) };
}

export function festung(L, col) {
  const G = L.festung, bauten = [], feuer = [], licht = [], fern = [], teile = {}, { ledge, island } = L, O = [1.0, 0.44, 0.12], V = [0.46, 0.24, 0.95];
  const setz = (n, x, z, y, rot, s = 1, o = {}) => { const b = { n: 'B5_' + n, x, z, y, rot, s, ...o }; bauten.push(b); return b; };
  const kreis = (x, z, r) => col.addCircle(x, z, r, 'haus'), seg = (P, r) => { for (let i = 0; i + 1 < P.length; i++) col.addSeg(...P[i], ...P[i + 1], r, 'haus'); };
  const glut = (x, y, z, r, c = O) => licht.push({ x, y, z, r, c });
  const flamme = (x, y, z, b, h, funken = 5) => feuer.push({ x, y, z, b, h, funken });

  // ---- Torhaus um die Mündung des Gangs, Wachhäuser und Statuen am Rand des Vorsprungs
  setz('Tor', 0, 81.6, ledge.y, PI, 1, { gross: 1 }); for (const s of [-1, 1]) {
    kreis(s * 5.15, 81.6, 2.6); seg([[s * 2.75, 80.3], [s * 2.75, 83]], 0.28); kreis(s * 3.15, 79.85, 0.62); flamme(s * 3.15, ledge.y + 1.42, 79.85, 0.8, 1.3); glut(s * 3.15, ledge.y + 2, 79.6, 7);
    setz('Wachhaus', s * 12.2, 73.4, ledge.y, atan2(-s * 12.2, -5.4)); { const w = atan2(-s * 12.2, -5.4), c = cos(w), n = sin(w), P = (a, b) => [s * 12.2 + a * c + b * n, 73.4 - a * n + b * c]; seg([P(-1.8, -1), P(-1.8, 1.6), P(1.8, 1.6), P(1.8, -1)], 0.28); const f = P(-1.6, 2.55); kreis(...f, 0.45); flamme(f[0], ledge.y + 0.52, f[1], 0.52, 0.9, 3); glut(f[0], ledge.y + 1.2, f[1], 5); }
    setz('Statue', s * 7.9, 75.3, ledge.y, atan2(-s * 7.9, -7.3), 0.94); kreis(s * 7.9, 75.3, 1.02);
  }
  setz('Medaillon', ledge.x, ledge.z, ledge.y + 0.004, PI, 1.3, { flach: 1 });
  // ---- Brücken: Kollision nur an den Pylonen, das Geländer hält walk() (layout5.js)
  for (const s of G.stege) { setz(s.n, s.x, s.z, s.y, s.rot, 1, { kipp: s.kipp }); for (const e of [-1, 1]) for (const q of [-1, 1]) { const x = s.x + s.ux * e * (s.L / 2 + 0.05) + s.uz * q * 1.92, z = s.z + s.uz * e * (s.L / 2 + 0.05) - s.ux * q * 1.92; kreis(x, z, 0.44); if (q > 0) glut(x, (e < 0 ? s.ya : s.yb) + 3.4, z, 5); } }

  // ---- Westinsel: Kolossschmiede
  { const I = G.inseln[0], P = I.W, y = I.y, r = (u, v) => I.blick(u, v);
    setz('Schmiede', ...P(0, -7.1), y, r(0, 1), 1, { gross: 1 }); seg([P(-5.1, -10.2), P(-5.1, -3.9), P(-2.4, -3.75), P(0, -4.0), P(2.4, -3.75), P(5.1, -3.9), P(5.1, -10.2)], 0.42); kreis(...P(0, -4.9), 1.6); kreis(...P(0, -7), 3.4);
    for (const s of [-1, 1]) { const [x, z] = P(s * 3.35, -2.9); kreis(x, z, 0.6); flamme(x, y + 1.17, z, 0.7, 1.2); const [kx, kz] = P(s * 3.5, -8.8); flamme(kx, y + 11.6, kz, 1.5, 2.8, 9); } glut(...[P(0, -2.4)].flatMap(([x, z]) => [x, y + 1.6, z]), 10, [1.5, 0.62, 0.16]);
    const [hx, hz] = P(-5.6, 0.4), hr = r(1, 0.12); setz('Hammerwerk', hx, hz, y, hr); teile.hammer = { x: hx, z: hz, y: y + 1.32, rot: hr }; col.addCircle(hx, hz, 1.05, 'haus'); for (const s of [-1, 1]) { const c = cos(hr), n = sin(hr); kreis(hx + s * 1.75 * c, hz - s * 1.75 * n, 0.72); teile[s < 0 ? 'zahnrad' : 'zahnrad2'] = { x: hx + s * 2.3 * c, z: hz - s * 2.3 * n, y: y + 3.2, rot: hr + PI / 2, s: s < 0 ? 1 : 0.62 }; } glut(hx, y + 1.9, hz, 5);
    const [kx, kz] = P(6.3, -0.4), kr = r(1, -0.25); setz('Kran', kx, kz, y, kr); kreis(kx, kz, 0.95); teile.tiegel = { x: kx + sin(kr) * 3.6, z: kz + cos(kr) * 3.6, y: y + 5.62, rot: kr };
    setz('Medaillon', I.x, I.z, y + 0.004, r(0, 1), 0.86, { flach: 1 }); for (const [u, v] of [[-7.6, 3.4], [7.5, 3.9]]) { const [x, z] = P(u, v); setz('Laterne', x, z, y, 0.4); kreis(x, z, 0.32); glut(x, y + 2.3, z, 5); }
    teile.truhen = [{ id: 'l5s', u: 5.0, v: -2.5 }].map(q => { const [x, z] = P(q.u, q.v); return { id: q.id, x, z, rot: r(-0.5, 1) }; }); }
  // ---- Ostinsel: Seelenkerker
  { const I = G.inseln[1], P = I.W, y = I.y, r = (u, v) => I.blick(u, v);
    setz('Kerker', ...P(0, -6.7), y, r(0, 1), 1, { gross: 1 }); kreis(...P(0, -6.7), 3.55); seg([P(-1.5, -3.2), P(-1.4, -2.5), P(1.4, -2.5), P(1.5, -3.2)], 0.3); glut(...[P(0, -2.3)].flatMap(([x, z]) => [x, y + 1.8, z]), 8, V); glut(...[P(0, -6.7)].flatMap(([x, z]) => [x, y + 12, z]), 14, V);
    const [bx, bz] = P(5.2, 0.2); setz('Brunnen', bx, bz, y, r(-1, 0.2)); kreis(bx, bz, 2.0); glut(bx, y + 1.6, bz, 7, V); teile.brunnen = { x: bx, z: bz, y: y + 0.95 }; const [tx, tz] = P(0, -6.7); teile.turm = { x: tx, z: tz, y: y + 12 };
    for (const [u, v, a, b] of [[-6.6, 1.6, 0.9, -0.5], [-5.6, -3.6, 0.6, 0.8]]) { const [x, z] = P(u, v); setz('Galgen', x, z, y, r(a, b)); kreis(x, z, 0.72); const q = r(a, b); glut(x + sin(q) * 1.6, y + 2.4, z + cos(q) * 1.6, 5, V); }
    setz('Medaillon', I.x, I.z, y + 0.004, r(0, 1), 0.86, { flach: 1 }); for (const [u, v] of [[-7.7, 3.3], [7.5, 4.0]]) { const [x, z] = P(u, v); setz('Laterne', x, z, y, 0.4); kreis(x, z, 0.32); glut(x, y + 2.3, z, 5); }
    teile.truhen.push(...[{ id: 'l5k', u: 2.7, v: -2.4 }].map(q => { const [x, z] = P(q.u, q.v); return { id: q.id, x, z, rot: r(-0.35, 1) }; })); }
  L.lager5 = [[0, ['brute', 'hound', 'imp'], 'l5schmiede'], [1, ['watcher', 'spitter', 'watcher'], 'l5kerker']].map(([i, mobs, id]) => { const [x, z] = G.inseln[i].W(0, 1.6); return { id, x, z, mobs, tight: 2.4, wake: 15 }; });

  // ---- Kulisse im See: Zitadelle im Norden, Ringmauer auf beiden Seiten mit einem Turm an jeder Ecke. w = Winkel von Süden (+z) aus
  const LAVA = -2.6, ort = (w, d) => [sin(w) * d, cos(w) * d], ferne = (n, x, z, rot, s = 1) => fern.push({ n: 'B5_' + n, x, z, y: LAVA, rot, s }), RING = 61, W0 = asin(15.1 / RING), DW = 2 * asin(15.2 / RING);
  ferne('Zitadelle', 0, -64.6, 0, 0.86); for (const s of [-1, 1]) flamme(s * 3.95, LAVA + 3.1, -58.5, 1.5, 2.6, 8);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const a = PI - W0 - DW * i, b = a - DW, [ax, az] = ort(s * a, RING), [bx, bz] = ort(s * b, RING), mx = (ax + bx) / 2, mz = (az + bz) / 2; ferne('Viadukt', mx, mz, atan2(-mx, -mz));
    const n = s < 0 ? ['TurmB', 'TurmA', 'TurmC'][i] : ['TurmB', 'TurmC', 'TurmA'][i]; ferne(n, bx, bz, atan2(-bx, -bz)); if (n === 'TurmB') flamme(bx, LAVA + 14.3, bz, 3.2, 5.2, 12);
  }
  for (const [n, w, d, k] of [['TurmA', 0.98, 63, 0.92], ['TurmB', -0.98, 62, 0.95]]) { const [x, z] = ort(w, d); ferne(n, x, z, atan2(-x, 20 - z), k); if (n === 'TurmB') flamme(x, LAVA + 13.6, z, 3.0, 5.0, 12); }
  Object.assign(L, { bauten: bauten.map(b => ({ ...b })), festbauten: bauten, festfern: fern, festfeuer: feuer, festlicht: licht, festteile: teile });
}
