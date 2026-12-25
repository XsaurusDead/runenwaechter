// Drachenmuster: die besonderen Angriffe des Endbosses. Lavadrache (LAVA), Phönixdrache in der Luft (LUFT) und am Boden (LAND).
// Hier stehen die Regeln (rechnet nur der Spielleiter), die Bilder dazu in drachenbild.js. Eingetragen werden sie in level5.js.
// STUFE: ab welcher Schwierigkeit ein Angriff dazukommt (0 Leicht … 3 Experte); was fehlt, kommt immer vor.
// Bewegungen (atk) siehe azgoroth.js: 19 Schwanzspeer, 20 Lavastrom, 21 Einatmen, 22 Feuerring, 23/24 Ab- und Auftauchen, 25 Kataklysmus;
// Phönix 21 Krallenzug, 22 Schraubensturz, 23/24/25 Sonnenei, 26 Spiegelflug, 27 Randsturm, 28 Supernova.
import { PLAT_R } from './layout5.js';
import { TAU, lebt } from './bosskampf.js';
import { dinge as geh, amWeg } from './bossmuster.js';
import { werk, arena, thud, emitRing, eruption, fireball, flyTo, beside, SKY } from './feuerkampf.js';

const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000, { sin, cos, hypot, atan2, min, max, abs, PI, floor, sqrt } = Math;
const winkel = (a) => ((a + PI) % TAU + TAU) % TAU - PI, klemm = (x, a = 0, b = 1) => max(a, min(b, x)), weich = (x) => { x = klemm(x); return x * x * (3 - 2 * x); };
const zu = (e, T) => atan2(T.head.x - e.x, T.head.z - e.z), starr = (e, g) => { e.lockFace = true; e.rot = g; };
const ziel = (e, T) => (e.target?.alive ? e.target : T).head;
export const STUFE = {
  azgor: { spur: 1, walze: 1, stich: 1, panzer: 1, boee: 2, speere: 2, spalter: 2, stroeme: 2, schlund: 2, tornado: 3, kaefig: 3, kataklysmus: 3 },
  phoenix: { sow: 1, rad: 1, stomp: 1, kralle: 1, spiegel: 1, geister: 2, sicheln: 2, glutring: 2, finster: 2, sonnenei: 2, tornado: 3, helix: 3, randsturm: 3 },
};
export const kennt = (sim, key, k) => (STUFE[key][k] || 0) <= (sim.diff.stufe ?? 3);
// Steht eine Säule im Weg, endet der Weg davor
function bisSaeule(L, x0, z0, x1, z1, pad = 1.9) {
  let l = hypot(x1 - x0, z1 - z0); const dx = (x1 - x0) / (l || 1), dz = (z1 - z0) / (l || 1);
  for (const c of L.cover) { const t = (c.x - x0) * dx + (c.z - z0) * dz, off = abs((c.x - x0) * dz - (c.z - z0) * dx), n = c.r + pad; if (t > 0 && off < n) l = min(l, max(0, t - sqrt(n * n - off * off))); }
  return [x0 + dx * l, z0 + dz * l];
}

// ================================================================ Lavadrache
export const LAVA = {
  // Schwanzspeer: der Schwanz sticht über die Schulter ins Ziel, pumpt Lava in den Boden, dort schwillt eine Glutblase an und platzt
  stich(sim, e, T, ph) {
    const K = werk(sim, e), [tx, tz] = K.voraus(T, 0.25), W = 1.1, VOR = 6.0, R = 2.3, B = 5.4, DB = 1.6; e.atk = 19; e.tm.stich = 11 - ph; e.gcd = 0.9; starr(e, atan2(tx - e.x, tz - e.z));
    const q = hypot(tx - e.x, tz - e.z), sx = sin(e.rot), sz = cos(e.rot), weg = klemm(q - VOR, -1.2, 6), x0 = e.x, z0 = e.z, [ax, az] = arena(x0 + sx * weg, z0 + sz * weg), [x1, z1] = bisSaeule(sim.L, x0, z0, ax, az), x = x1 + sx * VOR, z = z1 + sz * VOR;
    const g0 = K.rnd(TAU), A = ph ? Array.from({ length: 2 + ph }, (_, i) => { const g = g0 + i * TAU / (2 + ph); return [x + sin(g) * 8.2, z + cos(g) * 8.2]; }).filter(([a, b]) => hypot(a, b) < PLAT_R - 1) : [];
    K.fx('stich', { x: r2(x), z: r2(z), r: R, d: W, b: B, dz: DB, A: A.flat().map(r2), ra: 2.7 }); K.hinweis('stich', 'Sein Schwanz pumpt Lava in den Boden – weg von der Glutblase!');
    K.laufe(0.62, (dt, t) => { if (e.atk !== 19) return; const k = weich(t / 0.6); e.x = x0 + (x1 - x0) * k; e.z = z0 + (z1 - z0) * k; e.jump = sin(k * PI) * min(1.4, hypot(x1 - x0, z1 - z0) * 0.3); }, 0.12);
    sim.setWind(e, W, () => {
      e.jump = 0; K.treffe((px, pz) => hypot(px - x, pz - z) < R, 1.1, { src: 'Schwanzspeer', melee: true });
      K.spaeter(DB, () => { K.treffe((px, pz) => hypot(px - x, pz - z) < B, 1.15, { src: 'Glutblase' }); sim.l3.hot.push({ x, z, r: B * 0.5, until: sim.time + 2.6 }); });
      A.forEach(([a, b], i) => K.spaeter(DB + 0.55 + i * 0.12, () => K.treffe((px, pz) => hypot(px - a, pz - b) < 2.7, 0.8, { src: 'Glutblase' })));
      sim.setActive(e, 0.95, () => {}, () => { e.lockFace = false; });
    });
  },
  // Lavaströme: er speit geschmolzenes Gestein, das sich in Mäandern durch die Arena frisst und sie teilt; zuletzt birst die Kruste
  stroeme(sim, e, T, ph) {
    const K = werk(sim, e), n = 3 + ph, W = 1.0, v = 14, b = 1.7, B = 3.9; e.atk = 20; e.tm.stroeme = 17 - ph; e.gcd = 1.3; starr(e, zu(e, T));
    const x0 = e.x + sin(e.rot) * 4.8, z0 = e.z + cos(e.rot) * 4.8, fluss = Array.from({ length: n }, (_, i) => {
      const g = e.rot + (i - (n - 1) / 2) * (n > 3 ? 0.5 : 0.58), f = K.rnd(TAU), A = 1.1 + K.rnd(0.7), w = 0.34 + K.rnd(0.12), P = [[x0, z0]];
      for (let s = 1.7; s < 58; s += 1.7) { const o = A * (sin(s * w + f) - sin(f)) * min(1, s / 6), x = x0 + sin(g) * s + cos(g) * o, z = z0 + cos(g) * s - sin(g) * o; if (hypot(x, z) > PLAT_R - 0.6) break; P.push([x, z]); } return P; }).filter(P => P.length > 2);
    const lang = max(...fluss.map(P => P.length)) * 1.8, TB = W + lang / v + 2.2, einmal = new Map();
    K.fx('stroeme', { P: fluss.map(P => P.flat().map(r2)), b, br: B, d: W, v, tb: r2(TB) }); K.hinweis('stroeme', 'Lavaströme! Bleib auf dem Stein dazwischen – die Kruste platzt am Ende breiter auf.');
    K.laufe(TB - W, (dt, t) => K.treffe((px, pz) => fluss.some(P => { const [q, s] = amWeg(P, px, pz); return q < b / 2 + 0.1 && s < v * t; }), 0.42, { einmal, ab: 0.7, slow: 0.4, src: 'Lavastrom' }), W);
    K.spaeter(TB, () => K.treffe((px, pz) => fluss.some(P => amWeg(P, px, pz)[0] < B / 2), 0.95, { src: 'Berstende Kruste' }));
    sim.setWind(e, W, () => sim.setActive(e, 1.45, () => {}, () => { e.lockFace = false; }));
  },
  // Schlund: er atmet ein und zieht alle vor ihm heran, beißt zu und speit alles in zwei Glutfächern wieder aus. Hinter ihm ist es ruhig
  schlund(sim, e, T, ph) {
    const K = werk(sim, e), W = 0.8, S = 1.8; e.atk = 21; e.tm.schlund = 15 - ph; e.gcd = 1.0; starr(e, zu(e, T)); const g = e.rot, mx = e.x + sin(g) * 4, mz = e.z + cos(g) * 4, vorn = (p, h) => abs(winkel(atan2(p.head.x - e.x, p.head.z - e.z) - g)) < h;
    K.fx('schlund', { x: r2(mx), z: r2(mz), g: r3(g), d: W, l: S, r: 7 }); K.hinweis('schlund', 'Er atmet ein! Lauf gegen den Sog an oder rette dich hinter ihn.');
    for (let i = 0; i < 4; i++) K.spaeter(W + i * S / 4, () => { for (const p of K.spieler()) if (vorn(p, 1.25)) sim.io.sendTo(p.id, { t: 'sog', x: r2(mx), z: r2(mz), r: 40, v: 2.2 + ph * 0.25, d: S / 4 + 0.15, vor: 0, kern: 0.8 }); });
    sim.setWind(e, W, () => sim.setActive(e, S + 0.2, () => {}, () => {
      if (!lebt(sim, e)) return; K.treffe((px, pz, p) => hypot(px - e.x, pz - e.z) < 7 && vorn(p, 0.85), 1.5, { src: 'Drachenschlund', melee: true }); K.fx('schnapp', { x: r2(mx + sin(g)), z: r2(mz + cos(g)), g: r3(g), r: 4 });
      const n = 9 + ph * 2, faecher = (h) => { const q = ziel(e, T); for (let i = 0; i < n - h; i++) fireball(sim, e, { head: { x: q.x, y: q.y, z: q.z }, id: null }, (i - (n - h - 1) / 2) * 0.21, 12, e.def.dmg * 0.5, 2.4, 4.6); };
      K.spaeter(0.2, () => { K.fx('ausspeien', { x: r2(mx), z: r2(mz), g: r3(g) }); faecher(0); if (ph) K.spaeter(0.55, () => faecher(1)); }); sim.setActive(e, 0.8, () => {}, () => { e.lockFace = false; });
    }));
  },
  // Flammenkäfig: er dreht sich im Kreis und zieht mit seinem Feuer eine Wand um sich. Wer drin ist, kämpft auf engem Raum weiter
  kaefig(sim, e, T, ph) {
    const K = werk(sim, e), W = 0.9, S = 2.4, R = 11.5, L = 6 + ph * 0.8, dr = K.rnd() < 0.5 ? 1 : -1; e.atk = 22; e.tm.kaefig = 24 - ph * 2; e.gcd = 0.7; const x = e.x, z = e.z, g0 = zu(e, T) + dr * 1.0; starr(e, g0);
    K.fx('kaefig', { x: r2(x), z: r2(z), r: R, g: r3(g0), v: r3(dr * TAU / S), d: W, l: S, h: r2(L) }); K.sage('Flammenkäfig!', 'Niemand kommt durch die Flammen – entscheidet euch für eine Seite');
    const einmal = new Map(), strahl = new Map(), an = (px, pz, t) => { const f = ((dr * (atan2(px - x, pz - z) - g0)) % TAU + TAU) % TAU; return f < t * TAU / S; };
    K.laufe(S + L, (dt, t) => K.treffe((px, pz) => abs(hypot(px - x, pz - z) - R) < 0.6 && an(px, pz, t), 0.6, { einmal, ab: 0.8, slow: 0.5, src: 'Flammenkäfig' }), W);
    sim.setWind(e, W, () => { let t = 0; sim.setActive(e, S, (dt) => { t += dt; e.x = x; e.z = z; e.rot = winkel(g0 + dr * TAU / S * t); K.treffe((px, pz) => { const q = hypot(px - x, pz - z); return q > 6 && q < R && abs(winkel(atan2(px - x, pz - z) - e.rot)) < 0.16; }, 0.5, { einmal: strahl, ab: 1.5, src: 'Feueratem' }); }, () => { e.lockFace = false; e.kaefig = { x, z, r: R, bis: sim.time + L }; }); });
  },
  // Abtauchen: er springt in den Boden wie in Wasser. Eine Rückenflosse aus Obsidian jagt den Spieler, dann bricht er unter ihm hervor.
  // In höheren Stufen täuschen ihn weitere Flossen vor, jede jagt jemand anderen
  tauchen(sim, e, T, ph) {
    const K = werk(sim, e), L = 3.2 + ph * 0.4, n = 1 + ph, RB = 5.2, DB = 1.2; e.atk = 23; e.tm.tauchen = 18 - ph * 2; e.gcd = 0.8; starr(e, zu(e, T)); const lx = e.x + sin(e.rot) * 3.4, lz = e.z + cos(e.rot) * 3.4;
    K.fx('abtauchen', { x: r2(lx), z: r2(lz), d: 0.95, r: 3.6 }); K.hinweis('tauchen', n > 1 ? 'Er jagt euch unter der Kruste! Lauf Bögen – welche Flosse ist die echte?' : 'Er jagt dich unter der Kruste! Lauf Bögen, dann weg vom glühenden Ring.');
    sim.setWind(e, 1.4, () => {
      e.invul = true; e.jump = -10; e.fly = 0.01; const ps = K.spieler(), wer = [e.target?.alive ? e.target : T, ...ps.filter(p => p !== e.target)], einmal = new Map(), g = e.rot, O = Array.from({ length: n }, (_, i) => ({ x: lx, z: lz, r: i ? 0.8 : 1, p: wer[i % max(1, wer.length)], g: g + (i ? (i % 2 ? 1 : -1) * 0.9 : 0) }));
      geh(K, 'flosse', O, { dauer: L, schritt(o, dt, t) {
        const p = o.p?.alive ? o.p : K.spieler()[0]; if (!p) return true; const w = atan2(p.head.x - o.x, p.head.z - o.z), v = (o.r < 1 ? 6.0 : 6.6 + ph * 0.3) * min(1, 0.35 + t); o.g += klemm(winkel(w - o.g), -1.75 * dt, 1.75 * dt); o.x += sin(o.g) * v * dt; o.z += cos(o.g) * v * dt; [o.x, o.z] = arena(o.x, o.z, PLAT_R - 2);
        for (const c of sim.L.cover) { const dx = o.x - c.x, dz = o.z - c.z, q = hypot(dx, dz) || 1, m = c.r + 0.9; if (q < m) { o.x = c.x + dx / q * m; o.z = c.z + dz / q * m; } } } });
      sim.setActive(e, L, () => { const o = O[0]; e.x = o.x; e.z = o.z; e.rot = o.g; e.fly = 0.01; e.jump = -10; K.treffe((px, pz) => O.some(o => hypot(px - o.x, pz - o.z) < 1.15), 0.6, { einmal, ab: 1, src: 'Obsidianflosse' }); }, () => {
        const [x, z] = arena(O[0].x, O[0].z, PLAT_R - 3.5); K.fx('auftauchen', { x: r2(x), z: r2(z), r: RB, d: DB, A: O.slice(1).flatMap(o => [r2(o.x), r2(o.z)]), ra: 2.6 });
        for (const o of O.slice(1)) K.spaeter(DB - 0.35, () => K.treffe((px, pz) => hypot(px - o.x, pz - o.z) < 2.6, 0.7, { src: 'Lavaeruption' }));
        sim.setActive(e, DB - 0.55, () => { e.x = x; e.z = z; e.fly = 0.01; e.jump = -10; }, () => { e.x = x; e.z = z; e.jump = 0; e.fly = 0.01; e.y = sim.H(x, z); e.atk = 24; const q = ziel(e, T); starr(e, atan2(q.x - x, q.z - z));
          sim.setWind(e, 0.55, () => { e.invul = false; K.treffe((px, pz) => hypot(px - x, pz - z) < RB, 1.35, { src: 'Auftauchender Drache', melee: true }); sim.l3.hot.push({ x, z, r: 2.6, until: sim.time + 2 }); sim.setActive(e, 1.05, () => { e.x = x; e.z = z; }, () => { e.fly = 0; e.lockFace = false; thud(sim, e, 5); beside(sim, e); }); }); });
      });
    });
  },
  // Kataklysmus: drei Schläge zerbrechen den ganzen Boden in Schollen. Bei jedem Schlag bersten andere: wer auf einer glühenden steht, muss springen
  kataklysmus(sim, e, T, ph) {
    const K = werk(sim, e), R = PLAT_R - 0.4, N = 50, P = [], schlaege = [1.9, 2.95, 4.0]; e.atk = 25; e.tm.kataklysmus = 30 - ph * 3; e.gcd = 1.6; starr(e, zu(e, T));
    for (let i = 0; i < N; i++) { let b = null, bq = -1; for (let k = 0; k < 9; k++) { const a = K.rnd(TAU), d = sqrt(K.rnd()) * (R - 1.5), x = sin(a) * d, z = cos(a) * d; let q = (R - d) * 1.6; for (const p of P) q = min(q, hypot(p[0] - x, p[1] - z)); if (q > bq) { bq = q; b = [x, z]; } } P.push(b); }
    const c = []; for (let i = 0; i < N; i++) { const z = [0, 0, 0]; P.map((p, j) => [hypot(p[0] - P[i][0], p[1] - P[i][1]), j]).sort((a, b) => a[0] - b[0]).slice(1, 7).forEach(([q, j], k) => { if (j < i) z[c[j]] += 1 / (k + 1.5); }); const m = min(...z), W = [0, 1, 2].filter(k => z[k] === m); c.push(W[floor(K.rnd(W.length))]); }
    const welche = (px, pz) => { let q = 1e9, w = 0; for (let i = 0; i < N; i++) { const d = hypot(P[i][0] - px, P[i][1] - pz); if (d < q) { q = d; w = i; } } return c[w]; };
    K.fx('schollen', { x: r2(e.x), z: r2(e.z), r: r2(R), P: P.flat().map(r2), c: c.join(''), z0: schlaege }); K.sage('Kataklysmus!', 'Weg von den glühenden Schollen – dreimal hintereinander');
    const schlag = (i) => { K.treffe((px, pz) => hypot(px, pz) < R && welche(px, pz) === i, 1.2, { src: 'Berstende Scholle' }); thud(sim, e, 6); };
    sim.setWind(e, schlaege[0], () => { schlag(0); let t = 0, i = 1; sim.setActive(e, schlaege[2] - schlaege[0] + 0.15, (dt) => { t += dt; if (i < 3 && t >= schlaege[i] - schlaege[0]) schlag(i++); }, () => { e.lockFace = false; }); });
  },
};

// ================================================================ Phönixdrache
// Punkt auf einem Streckenzug nach s Metern: [x, z, dx, dz]
function laengs(P, s) { for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], l = hypot(bx - ax, bz - az) || 1e-6; if (s <= l || i === P.length - 1) { const u = min(1, s / l); return [ax + (bx - ax) * u, az + (bz - az) * u, (bx - ax) / l, (bz - az) / l]; } s -= l; } return [P[0][0], P[0][1], 0, 1]; }
const steigen = (sim, e, t = 0.7) => flyTo(sim, e, e.x, e.z, SKY, t, () => { e.lockFace = false; });
export const LUFT = {
  // Krallenzug: er zieht in weitem Bogen dicht über den Boden, seine Krallen reißen zwei glühende Furchen, die gleich danach aufbrechen
  kralle(sim, e, T, st, f) {
    const K = werk(sim, e), D = 0.95, B = 1.35, sp = K.rnd() < 0.5 ? 1 : -1; e.atk = 21; e.tm.kralle = (11 - st) * f; e.gcd = 0.8; const [cx, cz] = K.voraus(T, 0.8), g = atan2(cx - e.x, cz - e.z), dx = sin(g), dz = cos(g), nx = dz * sp, nz = -dx * sp;
    const A = arena(cx - dx * 14 + nx * 6, cz - dz * 14 + nz * 6, PLAT_R - 3), E = arena(cx + dx * 14 + nx * 6, cz + dz * 14 + nz * 6, PLAT_R - 3), Q = [2 * cx - (A[0] + E[0]) / 2, 2 * cz - (A[1] + E[1]) / 2], P = Array.from({ length: 19 }, (_, i) => { const u = i / 18; return [A[0] * (1 - u) ** 2 + 2 * Q[0] * u * (1 - u) + E[0] * u * u, A[1] * (1 - u) ** 2 + 2 * Q[1] * u * (1 - u) + E[1] * u * u]; });
    const l = amWeg(P, 0, 0)[2], dur = max(0.9, l / 27), v = l / dur, NACH = 0.7; K.fx('kralle', { P: P.flat().map(r2), b: B, d: D, v: r2(v), n: NACH }); K.hinweis('kralle', 'Krallenzug! Weich zur Seite – die Furchen brechen gleich noch einmal auf.');
    const furche = new Map(); K.laufe(l / v + 0.12, (dt, t) => K.treffe((px, pz) => { const [q, s] = amWeg(P, px, pz); return abs(q - B) < 1.0 && s < v * t && s > v * (t - 0.12 - dt); }, 0.8, { einmal: furche, src: 'Glühende Furche' }), D + NACH);
    e.lockFace = true; e.rot = atan2(P[1][0] - A[0], P[1][1] - A[1]);
    flyTo(sim, e, A[0], A[1], 2.2, 0.5, () => sim.setWind(e, D - 0.5, () => { let t = 0; const einmal = new Map(); sim.setActive(e, dur, (dt) => { t += dt; const [x, z, ax, az] = laengs(P, v * t), k = weich(t / 0.16) * weich((dur - t) / 0.12); e.x = x; e.z = z; e.rot = atan2(ax, az); e.fly = max(0.06, 2.2 * (1 - k)); e.jump = -2.05 * k; e.mv = 1; K.treffe((px, pz) => hypot(px - e.x, pz - e.z) < 2.5, 0.95, { einmal, ab: 2, melee: true, src: 'Phönixkrallen' }); }, () => { e.jump = 0; steigen(sim, e, 0.6); }); }));
  },
  // Schraubensturz: das Zeichen folgt dem Spieler, bis er fällt. Er bohrt sich in einer Feuerspirale herab, dann öffnet sich eine Feuerblüte
  helix(sim, e, T, st, f) {
    const K = werk(sim, e), F = 1.45, D = 2.15, R = 4.3; e.atk = 22; e.tm.helix = (17 - st) * f; e.gcd = 0.9; e.lockFace = true; const [sx, sz] = arena(T.head.x, T.head.z, PLAT_R - 4), O = [{ x: sx, z: sz, r: R }], x0 = e.x, z0 = e.z, h0 = e.fly, a0 = atan2(e.z - sz, e.x - sx), dr = K.rnd() < 0.5 ? 1 : -1;
    geh(K, 'schraubmal', O, { dauer: F, schritt(o, dt) { const q = ziel(e, T), dx = q.x - o.x, dz = q.z - o.z, l = hypot(dx, dz) || 1, s = min(l, 4.8 * dt); [o.x, o.z] = arena(o.x + dx / l * s, o.z + dz / l * s, PLAT_R - 4); }, ende: () => K.fx('schraube', { x: r2(O[0].x), z: r2(O[0].z), r: R, d: r2(D - F) }) }); K.hinweis('helix', 'Schraubensturz! Lauf, wenn das Zeichen stehen bleibt – danach blüht das Feuer in Blättern auf.');
    let t = 0; sim.setActive(e, D, (dt) => { t += dt; const o = O[0], k = klemm((t - 0.72) / (D - 0.72)); if (t < 0.72) { const u = weich(t / 0.72); e.x = x0 + (o.x + cos(a0) * 5.5 - x0) * u; e.z = z0 + (o.z + sin(a0) * 5.5 - z0) * u; e.fly = h0 + (14 - h0) * u; e.rot = atan2(o.x - e.x, o.z - e.z); } else { const a = a0 + dr * TAU * 2.4 * k * (0.6 + 0.4 * k), q = 5.5 * (1 - k); e.x = o.x + cos(a) * q; e.z = o.z + sin(a) * q; e.fly = max(0.05, 14 * (1 - k ** 1.7)); e.rot = -a + (dr > 0 ? 0 : PI); } e.mv = 1; }, () => {
      const { x, z } = O[0], n = 5 + (st > 1 ? 1 : 0), g = K.rnd(TAU), L = 13, B = 2.1, D1 = 0.8, D2 = 1.7; e.x = x; e.z = z; e.fly = 0; K.treffe((px, pz) => hypot(px - x, pz - z) < R, 1.35, { src: 'Schraubensturz', melee: true });
      K.fx('bluete', { x: r2(x), z: r2(z), g: r3(g), n, l: L, b: B, d: D1, d2: D2 }); const blatt = (off) => K.treffe((px, pz) => { const dx = px - x, dz = pz - z; for (let i = 0; i < n; i++) { const a = g + off + i * TAU / n, s = dx * sin(a) + dz * cos(a), q = dx * cos(a) - dz * sin(a), u = s / L; if (u > 0.06 && u < 1 && abs(q) < B * blattform(u) + 0.1) return true; } return false; }, 0.95, { src: 'Feuerblüte' });
      K.spaeter(D1, () => blatt(0)); K.spaeter(D2, () => blatt(PI / n)); e.mode = 'boden'; e.modeT = 11 + sim.rng() * 5; thud(sim, e, 6); sim.setActive(e, 0.6, () => {}, () => { e.lockFace = false; beside(sim, e); });
    });
  },
  // Sonnenei: er schließt sich zur Sonne und fesselt jeden mit einem Lichtfaden. Erst weit draußen reißt der Faden – dann platzt das Ei
  sonnenei(sim, e, T, st, f) {
    const K = werk(sim, e), L = 5.6, RISS = 16, RB = 14.5; e.atk = 23; e.tm.sonnenei = (28 - st * 3) * f; e.gcd = 1.4; e.lockFace = true; K.sage('Sonnenei!', 'Lauft nach draußen, bis der Lichtfaden reißt');
    flyTo(sim, e, 0, 0, 6.3, 0.9, () => sim.setWind(e, 0.35, () => {
      e.atk = 24; K.fx('sonnenei', { x: 0, z: 0, r: RB, l: L }); const O = K.spieler().map(p => ({ x: p.head.x, z: p.head.z, r: 1, p, n: 0, s: 0 }));
      geh(K, 'sonnenfaden', O, { dauer: L, werte: { q: RISS }, schritt(o, dt) { if (!o.p.alive) return false; o.x = o.p.head.x; o.z = o.p.head.z; if (hypot(o.x, o.z) > RISS) { K.fx('fadenriss', { x: r2(o.x), z: r2(o.z) }); return false; } if ((o.n += dt) > 1.1) { o.n = 0; sim.hurtPlayer(o.p, e.def.dmg * 0.16, 'Lichtfaden'); } if ((o.s -= dt) <= 0) { o.s = 0.5; sim.io.sendTo(o.p.id, { t: 'sog', x: 0, z: 0, r: 40, v: 1.25, d: 0.65, vor: 0, kern: 1 }); } } });
      let t = 0, acc = 0.5, i = 0; sim.setActive(e, L, (dt) => { t += dt; e.x = e.z = 0; e.fly = 6.3 + sin(t * 2) * 0.2; if ((acc -= dt) > 0 || t > L - 1.2) return; acc = 0.8 - st * 0.12; const ps = K.spieler(), p = ps[i++ % max(1, ps.length)]; if (!p) return; const [x, z] = arena(...(i % 2 ? K.voraus(p, 0.7) : K.nahe(p.head.x, p.head.z, 5, 2)), PLAT_R - 1.5); K.fx('sonnenbogen', { x: r2(x), z: r2(z), r: 2.4, d: 1.15 }); K.spaeter(1.15, () => K.treffe((px, pz) => hypot(px - x, pz - z) < 2.4, 0.75, { src: 'Sonnenbogen' })); },
        () => { e.atk = 25; sim.setWind(e, 0.3, () => { K.treffe((px, pz) => hypot(px, pz) < RB, 1.8, { src: 'Sonnenei' }); sim.setActive(e, 0.9, () => {}, () => { e.lockFace = false; }); }); });
    }));
  },
  // Spiegelflug: aus seinem Feuer lösen sich Ebenbilder, sie stehen im Kreis um den Spieler und stürzen alle zugleich durch die Mitte
  spiegel(sim, e, T, st, f) {
    const K = werk(sim, e), N = st > 1 ? 5 : 3, R0 = 15, W = 1.25, D = 1.1; e.atk = 26; e.tm.spiegel = (16 - st) * f; e.gcd = 1.0; let [cx, cz] = arena(...K.voraus(T, 0.4), PLAT_R - 10); const g0 = atan2(e.x - cx, e.z - cz); let ax = cx + sin(g0) * R0, az = cz + cos(g0) * R0; const x0 = e.x, z0 = e.z, h0 = e.fly;
    K.fx('spiegelflug', { x: r2(cx), z: r2(cz), n: N, d: W, l: r2(W + D + 1 + (st > 0 ? 0.8 + D + 1 : 0)) }); K.hinweis('spiegel', 'Spiegelflug! Alle stürzen zugleich – stell dich zwischen ihre Bahnen.');
    const flug = (rest) => { e.atk = 1; e.lockFace = true; const g = atan2(cx - ax, cz - az), ex = 2 * cx - ax, ez = 2 * cz - az, dur = 1.0; e.rot = g; K.fx('spiegelbahn', { x: r2(cx), z: r2(cz), g: r3(g), n: N, l: R0, b: 4.4, d: D, v: r2(2 * R0 / dur) });
      sim.setWind(e, D, () => { const einmal = new Map(); let t = 0; sim.setActive(e, dur, (dt) => { t = min(1, t + dt / dur); e.x = ax + (ex - ax) * t; e.z = az + (ez - az) * t; e.fly = t < 0.3 ? 9 - 8.4 * (t / 0.3) : t > 0.86 ? 0.6 + 4 * weich((t - 0.86) / 0.14) : 0.6; e.mv = 1; const rx = e.x - cx, rz = e.z - cz;
        K.treffe((px, pz) => { for (let i = 0; i < N; i++) { const a = i * TAU / N, c = cos(a), s = sin(a); if (hypot(px - cx - rx * c - rz * s, pz - cz + rx * s - rz * c) < 2.3) return true; } return false; }, 0.95, { einmal, ab: 1.2, melee: true, src: 'Spiegelflug' }); }, () => {
          if (!rest) return steigen(sim, e, 0.6); const p2 = e.target?.alive ? e.target : K.spieler()[0] || T, [nx, nz] = arena(...K.voraus(p2, 0.5), PLAT_R - 10), g2 = atan2(e.x - nx, e.z - nz) + PI / N, fx = e.x, fz = e.z; K.fx('spiegelmitte', { x: r2(nx), z: r2(nz), d: 0.8 }); cx = nx; cz = nz; ax = cx + sin(g2) * R0; az = cz + cos(g2) * R0; let k = 0; const f0 = e.fly; e.atk = 26;
          sim.setActive(e, 0.8, (dt) => { k = min(1, k + dt / 0.8); const u = weich(k); e.x = fx + (ax - fx) * u; e.z = fz + (az - fz) * u; e.fly = f0 + (9 - f0) * u; e.mv = 1; }, () => flug(rest - 1)); }); }); };
    let k = 0; sim.setActive(e, W, (dt) => { k = min(1, k + dt / W); const u = weich(k); e.x = x0 + (ax - x0) * u; e.z = z0 + (az - z0) * u; e.fly = h0 + (9 - h0) * u; e.rot = atan2(cx - e.x, cz - e.z); }, () => flug(st > 0 ? 1 : 0));
  },
  // Randsturm: er jagt einmal am Rand entlang und lässt riesige Glutfedern in der Luft hängen; eine nach der anderen schießt quer durch die Arena
  randsturm(sim, e, T, st, f) {
    const K = werk(sim, e), n = 14 + st * 2, U = 3.3, R = PLAT_R - 1.2, WART = 1.5, D = 0.8, TAKT = 0.4 - st * 0.04, p0 = atan2(e.x, e.z); e.atk = 27; e.tm.randsturm = (24 - st * 2) * f; e.gcd = 1.3; e.lockFace = true; e.rot = p0; K.hinweis('randsturm', 'Randsturm! Achte auf die Bahnen der Glutfedern.');
    flyTo(sim, e, sin(p0) * R, cos(p0) * R, 5.2, 0.7, () => {
      K.fx('federkranz', { x: 0, z: 0, r: r2(R), g: r3(p0), n, l: U, bis: r2(WART + n * TAKT + D + 1.4) }); for (let i = 0; i < n; i++) K.spaeter(WART + i * TAKT, () => { const ps = K.spieler(), p = ps[i % max(1, ps.length)]; if (!p) return; const a = p0 + i / n * TAU, x = sin(a) * R, z = cos(a) * R, [tx, tz] = i % 3 ? [p.head.x, p.head.z] : K.voraus(p, D), g = atan2(tx - x, tz - z), sx = sin(g), sz = cos(g), b = x * sx + z * sz, l = max(8, -b + sqrt(max(0, b * b - R * R + (R + 0.5) ** 2))), einmal = new Map();
        K.fx('federschuss', { i, x: r2(x), z: r2(z), g: r3(g), l: r2(l), d: D, v: 40 }); K.laufe(l / 40 + 0.05, (dt, t) => K.treffe((px, pz) => { const s = (px - x) * sx + (pz - z) * sz, q = (px - x) * sz - (pz - z) * sx; return abs(q) < 0.95 && abs(s - 40 * t) < 2.2; }, 0.6, { einmal, src: 'Glutfeder' }), D); });
      let t = 0; sim.setActive(e, U, (dt) => { t += dt; const a = p0 + t / U * TAU; e.x = sin(a) * R; e.z = cos(a) * R; e.fly = 5.2 + sin(t * 3) * 0.5; e.rot = winkel(a + PI / 2); e.mv = 1; }, () => { const q = ziel(e, T), [x, z] = arena(q.x * 0.3, q.z * 0.3, 10); e.atk = 3; e.rot = atan2(-e.x, -e.z); flyTo(sim, e, x, z, SKY, 1.0, () => { e.lockFace = false; }); });
    });
  },
  // Supernova: er sammelt das Licht der ganzen Halle. Nur wer eine Phönixträne trägt, übersteht den Ausbruch
  supernova(sim, e, T, st, f) {
    const K = werk(sim, e), C = 4.1, ps = K.spieler(), n = max(2, ps.length + 1), g = K.rnd(TAU), schutz = new Set(); e.atk = 28; e.tm.supernova = 48 * f; e.gcd = 1.6; e.lockFace = true; K.sage('Supernova!', 'Holt euch eine Phönixträne – nur sie schützt euch');
    const O = Array.from({ length: n }, (_, i) => { let x = 0, z = 0; for (let k = 0; k < 8; k++) { const a = g + i * TAU / n + K.rnd(-0.35, 0.35), r = K.rnd(9, 17); x = sin(a) * r; z = cos(a) * r; if (!sim.L.cover.some(c => hypot(c.x - x, c.z - z) < c.r + 1.4)) break; } return { x, z, r: 1 }; });
    geh(K, 'traene', O, { dauer: 0.9 + C, schritt(o) { const p = K.spieler().find(p => !schutz.has(p.id) && hypot(p.head.x - o.x, p.head.z - o.z) < 1.35); if (!p) return true; schutz.add(p.id); K.fx('traenenschutz', { x: r2(o.x), z: r2(o.z) }); S.push({ x: p.head.x, z: p.head.z, r: 1, p }); return false; } });
    const S = [], start = sim.time; K.laufe(0.9 + C, () => { const neu = S.filter(o => !o.los); if (!neu.length) return; neu.forEach(o => { o.los = true; }); geh(K, 'schutzhuelle', neu, { dauer: max(0.3, 0.9 + C + 0.5 - (sim.time - start)), schritt(o) { o.x = o.p.head.x; o.z = o.p.head.z; return !!o.p.alive; } }); });
    flyTo(sim, e, 0, 0, 5.2, 0.9, () => { K.fx('supernova', { x: 0, z: 0, d: C, r: PLAT_R }); sim.setWind(e, C, () => { K.treffe((px, pz, p) => !schutz.has(p.id) && hypot(px, pz) < PLAT_R + 1, 1.9, { src: 'Supernova' }); thud(sim, e, 8); sim.setActive(e, 1.6, (dt) => { e.fly = max(3.4, e.fly - dt * 1.4); }, () => { e.lockFace = false; }); }); });
  },
};
export const blattform = (u) => sin(PI * u ** 0.7) ** 0.8;   // Umriss eines Blütenblatts (0 am Grund, 1 an der Spitze)

export const LAND = {
  // Rückwoge: er stampft, und die Lava antwortet: Feuerwellen laufen vom Rand auf ihn zu – springen!
  stomp(sim, e, T, st, f) {
    const K = werk(sim, e), n = 1 + st, v = 9, D = 0.9; e.atk = 12; e.tm.stomp = (11 - st) * f; e.gcd = 0.9; const [x, z] = [e.x, e.z], R = PLAT_R + hypot(x, z) * 0.6;
    const woge = () => { const hit = new Map(); K.fx('rueckwoge', { x: r2(x), z: r2(z), r: r2(R), v, d: D }); K.laufe((R - 2) / v, (dt, t) => K.treffe((px, pz, p) => abs(hypot(px - x, pz - z) - (R - v * t)) < 0.5 && (p.jy || 0) < 0.22, 0.7, { einmal: hit, ab: 9, src: 'Rückwoge' }), D); K.spaeter(D + (R - 2) / v, () => K.treffe((px, pz) => hypot(px - x, pz - z) < 3.4, 0.6, { src: 'Rückwoge' })); };
    K.hinweis('rueckwoge', 'Die Welle kommt von außen! Spring darüber (A am rechten Controller, im Browser Leertaste).');
    const los = (i) => { emitRing(sim, x, z, 3, 0.75); sim.setWind(e, 0.75, () => { K.treffe((px, pz) => hypot(px - x, pz - z) < 3, 0.7, { melee: true }); thud(sim, e, 4); woge(); if (i + 1 < n) sim.setActive(e, 0.3, () => {}, () => los(i + 1)); }); }; los(0);
  },
};

// ================================================================ Überarbeitete Grundangriffe
// Lavaschlangen: zwei Reihen von Eruptionen winden sich umeinander auf den Spieler zu und kreuzen sich bei ihm
export function schlangen(sim, e, T, ph) {
  const x0 = e.x, z0 = e.z, dx = T.head.x - x0, dz = T.head.z - z0, l = hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, n = 7 + ph, A = 2.7;
  for (let i = 1; i <= n; i++) for (const s of [1, -1]) { const q = i * 2.8 + 0.6, o = s * A * sin((q - l) * PI / max(7, l * 0.8)); if (s < 0 && abs(o) < 0.7) continue; const x = x0 + ux * q + uz * o, z = z0 + uz * q - ux * o; if (hypot(x, z) > PLAT_R - 1) continue; eruption(sim, x, z, 0.8 + i * 0.16 + (s < 0 ? 0.08 : 0), e.def.dmg * 0.75, 1.9); }
}
