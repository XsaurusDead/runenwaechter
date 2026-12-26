// Ebene 2 – Das Frostschloss: Zufallskarte als reine Daten (ohne Grafik). Gleicher Seed = gleiche Karte auf jedem Gerät.
// Ein Gletschertal, rundum Berge. Im Süden der Start, im Norden auf einem Plateau das Schloss aus Eis mit großer Freitreppe.
// Drei Frostsiegel im Tal halten das Schlosstor versiegelt. Dazwischen zufällig verteilte Orte: zugefrorener See mit dünnem
// Eis, Eishöhle, Kristallgarten, verschneite Ruine, Expeditionslager, heiße Quellen, Eisgeysire, Riesengerippe, Steinkreis,
// dazu eine Gletscherspalte mit Eisbrücken. Simulation und Darstellung bauen beide auf diesem Layout auf.
import { makeRng } from './rng.js';
import { pickVariant } from './variant.js';
import { Colliders } from './collide.js';
import { Wiese } from './wiese.js';
import { passeAn } from './umriss.js';
import { winterhof } from './arenaplan.js';
import { dorf, muehle, warte, burg, klippen, DORF_R, laterne } from './bauplan2.js';
import { planeGrotte, grottenWaende, richteGrotteEin } from './grotte2.js';
import { waehleOrte2, schliesseAn2, baueOrte2, ankunft2, wegrand2, FUNDE2 } from './weite2.js';

export const R3 = 185;                 // Rand des Tals (dahinter steigen die Berge an)
export const WALK3 = R3 - 9;           // begehbarer Radius
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp01 = (v) => Math.max(0, Math.min(1, v));
// Abstand zu einer Strecke und Lage darauf (t = 0..1)
function seg(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = clamp01(((x - ax) * dx + (z - az) * dz) / l2); return [Math.hypot(ax + dx * t - x, az + dz * t - z), t]; }

export function makeLayout2(seed = 4711) {
  const r = makeRng((seed ^ 0x1ce3a5) >>> 0), rnd = (a, b) => a + r() * (b - a), pick = (a) => a[Math.floor(r() * a.length)];
  const VAR = pickVariant(2, seed) || { id: 'frosttag', name: 'Frosttag' };
  const L = { name: 'Das Frostschloss', offen: true, level: 2, variant: VAR.id, variantName: VAR.name, seed, R: R3, reward: 160 };
  const col = L.col = new Colliders(8, R3 + 130);   // der Talrand ist eine Kette aus Strecken: die Eisgrotten liegen außerhalb
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  // ---------------------------------------------------------------- Schloss im Norden, Start im Süden
  const cx = rnd(-12, 12), cz = -126 + rnd(-4, 3);
  // Maße passend zu den Raureif-Bausteinen: Ringmauer aus 18 Stücken (8,1 m), Torbau mit 3,6 m Durchgang, Bergfried 14,8 × 10,2 m,
  // Prunktreppe 8,4 m breit (Läufe zu 2,5 m Höhe)
  const C = L.castle = { x: cx, z: cz, r: 22, P: 34, h: 7.5 };   // Hofradius, Plateauradius, Plateauhöhe
  C.wallR = C.r + 1.4;
  C.stairs = { x: cx, z0: cz + C.P - 0.6, z1: cz + C.P + 14, w: 8.4 };   // Oberkante, Unterkante, Breite
  C.gate = { x: cx, z: cz + C.wallR, w: 4.0 };
  C.keep = { x: cx, z: cz - C.wallR + 1.2 - 5.0, w: 14.8, d: 10.2 };   // Vorderseite ragt 1,2 m in den Hof
  C.heart = { x: cx, z: cz };   // Herz des Frostschlosses in der Hofmitte (nach dem Sieg das Portal)
  L.start = { x: rnd(-22, 22), z: 152 };
  L.start.yaw = Math.atan2(L.start.x - cx, L.start.z - cz);
  L.exit = { x: cx, z: cz };                     // Portal nach dem Boss (Hofmitte, wo das Herz des Schlosses schwebte)
  L.boss = { key: 'koloss', x: cx, z: cz - 6 };
  L.throne = { x: cx, z: C.keep.z + C.keep.d / 2 + 2.4 };

  // ---------------------------------------------------------------- Gelände
  const W = []; for (let i = 0; i < 7; i++) W.push([rnd(0.012, 0.045), rnd(0, 6.28), rnd(0.012, 0.045), rnd(0, 6.28), rnd(0.5, 1.4)]);
  const ridge = rnd(0, 6.28);
  const hills = (x, z) => { let h = 0; for (let i = 0; i < W.length; i++) { const w = W[i]; h += Math.sin(x * w[0] + w[1]) * Math.cos(z * w[2] + w[3]) * w[4]; } return h * 0.9; };
  // See (zugefroren, eben, etwas tiefer) – irgendwo in der Mitte des Tals
  const lake = L.lake = (() => { for (let i = 0; i < 80; i++) { const p = { x: rnd(-84, 84), z: rnd(-30, 78), r: rnd(14, 18) }; if (Math.hypot(p.x - L.start.x, p.z - L.start.z) > 40 && Math.abs(p.x - (L.start.x + cx) / 2) > 19) return p; } return { x: -64, z: 28, r: 15 }; })();
  lake.y = -0.75;
  // Gletscherspalte: ein langer Riss quer durchs Tal zwischen Start und Schloss, mit Eisbrücken
  const crev = L.crevasse = (() => { const zc = rnd(-38, -12), a = rnd(-0.35, 0.35), len = rnd(98, 132), x0 = rnd(-34, 34), hx = Math.cos(a) * len / 2, hz = Math.sin(a) * len / 2; return { ax: x0 - hx, az: zc - hz, bx: x0 + hx, bz: zc + hz, w: 3.0, len, bridges: [] }; })();
  const inCrev = (x, z, pad = 0) => { const [d, t] = seg(x, z, crev.ax, crev.az, crev.bx, crev.bz); if (d > crev.w / 2 + pad || t <= 0.001 || t >= 0.999) return false; return !crev.bridges.some(b => Math.abs(t - b) * crev.len < 1.9); };
  const baseH = (x, z) => {
    let h = hills(x, z);
    const d = Math.hypot(x, z), ang = Math.atan2(z, x);
    h += sm(R3 - 20, R3 + 6, d) * (24 + 10 * Math.sin(ang * 5 + ridge) + 6 * Math.sin(ang * 11 + ridge * 2)) + sm(R3, R3 + 40, d) * 30;
    const dl = Math.hypot(x - lake.x, z - lake.z); h += (lake.y - h) * sm(lake.r + 7, lake.r - 0.5, dl);
    return h;
  };
  // Eisgrotten (grotte2.js): tief unter dem Berg rechts oder links vom Tal, zwei Eingänge am Talrand auf gleicher Höhe
  const rg = makeRng((seed ^ 0x6e21) >>> 0), G = L.grotte = planeGrotte({ winkel: (rg() < 0.5 ? 0 : Math.PI) - 0.24 + rg() * 0.26, R: R3 - 13, r: rg });
  G.y0 = G.eingaenge.reduce((h, e) => h + baseH(...e.toW(0, 9)) / 2, 0);
  const sBot = baseH(cx, C.stairs.z1 + 1);
  C.stairs.y1 = sBot;
  // Orte mit Aufbauten (Lager, Ruine, Siegel …) liegen auf einer ebenen Fläche: sonst hängen Zelte, Platten und Kreise am Hang in der Luft
  const pads = [], quellPads = [], pad = (x, z, r2, b = 6) => pads.push({ x, z, r: r2, b, h: baseH(x, z) });
  // Schneedünen: vom Wind geformte Wellen (Kamm alle ~12 m, zum Lee hin steiler) in Flecken auf den freien Schneefeldern; Wege, Orte, See, Spalte und Rand bleiben glatt
  let duenen = null;
  for (const e of G.eingaenge) { const [x, z] = e.toW(0, 6); pads.push({ x, z, r: 9.5, b: 9, h: G.y0 }); }
  const oberAt = (x, z) => {
    let h = baseH(x, z); if (duenen) h += duenen(x, z);
    for (const p of pads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + p.b) h += (p.h - h) * sm(p.r + p.b, p.r, d); }
    const dc = Math.hypot(x - cx, z - cz);
    h += (C.h - h) * sm(C.P + 7, C.P + 1.6, dc);   // bis über die Brüstung hinaus eben (das Geländenetz ist nur alle 1,5 m genau)
    const S = C.stairs, ax = Math.abs(x - S.x);
    if (ax < S.w / 2 + 2.5 && z > S.z0 - 0.5 && z < S.z1 + 3) { const t = clamp01((z - S.z0) / (S.z1 - S.z0)), hs = C.h + (S.y1 - C.h) * t, k = 1 - sm(S.w / 2, S.w / 2 + 2.5, ax); h += (hs - h) * k; }
    const [cd, ct] = seg(x, z, crev.ax, crev.az, crev.bx, crev.bz);
    if (ct > 0.001 && ct < 0.999 && cd < crev.w / 2 + 1.4 && !crev.bridges.some(b => Math.abs(ct - b) * crev.len < 1.9)) h -= (1 - sm(crev.w / 2 - 0.4, crev.w / 2 + 1.4, cd)) * 11 * sm(0, 0.04, Math.min(ct, 1 - ct));
    // Eisbrücken: gewölbter Steg (Scheitel 0,89 m über dem Boden, an den Enden 0,14 m), quer über die Spalte
    if (cd < 5.6) for (const b of crev.bridges) { const ux = (crev.bx - crev.ax) / crev.len, uz = (crev.bz - crev.az) / crev.len, bx = crev.ax + ux * b * crev.len, bz = crev.az + uz * b * crev.len, q = (x - bx) * ux + (z - bz) * uz, sq = (x - bx) * -uz + (z - bz) * ux;
      if (Math.abs(q) < 1.55 && Math.abs(sq) < 5.2) h = Math.max(h, baseH(bx, bz) - 0.05 + 0.89 - 0.03 * sq * sq); }
    if (x * x + z * z > 14400) h = G.dach(x, z, h);
    for (const p of quellPads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + p.b) h += (p.h - h) * sm(p.r + p.b, p.r, d); }   // zuletzt, damit weder Nachbarplatz noch Gletscherhügel sie wieder schräg stellt
    return h;
  };
  // Boden unter den Füßen: draußen das Gelände, in den Grotten deren Boden. oberAt ist immer das sichtbare Gelände
  const steg = L.stege = [];   // begehbare Brücken über dem Gelände { x, z, c, s, y, hoch, l, b }
  const heightAt = (x, z) => { const u = x * x + z * z > 22500 ? G.boden(x, z) : null; if (u != null) return u; let h = oberAt(x, z); for (const q of steg) { const dx = x - q.x, dz = z - q.z, a = dx * q.c - dz * q.s, b = dx * q.s + dz * q.c; if (Math.abs(a) <= q.l && Math.abs(b) <= q.b) h = Math.max(h, q.y + q.hoch * (1 - (a / q.l) ** 2)); } return h; };
  L.ebne = (x, z, r2) => { quellPads.push({ x, z, r: r2, b: 4, h: oberAt(x, z) }); };   // Boden unter einer heißen Quelle eben machen, sonst läuft das Wasser auf einer Seite in den Schnee
  L.heightAt = heightAt; L.oberAt = oberAt; L.drin = G.drin; L.navR = R3 + 105; L.ceilAt = (x, z) => x * x + z * z > 22500 ? G.decke(x, z) : Infinity;
  L.walk = (x, z) => Math.hypot(x, z) < WALK3 && !inCrev(x, z) || G.drin(x, z, 0.1);
  // Talrand: Kette aus Strecken; an den Eingängen der Grotten schließt sie an den Gletscherhügel an
  { const n = 96, P = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, x = Math.cos(a) * (R3 - 6), z = Math.sin(a) * (R3 - 6); let w = null; for (const e of G.eingaenge) { const [p, q] = e.toL(x, z); if (Math.abs(p) < 11 && Math.abs(q) < 40) w = e; } P.push(w ? { e: w } : { x, z }); }
    const strecke = (a, b) => { col.addSeg(a.x, a.z, b.x, b.z, 0.6, 'rand').genau = true; }; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if (!a.e && !b.e) strecke(a, b); else if (a.e && b.e) continue; else { const p = a.e ? b : a, e = a.e || b.e, sd = Math.sign(e.toL(p.x, p.z)[0]), [x, z] = e.toW(sd * 6.4, -3.4); strecke(p, { x, z }); } } }
  grottenWaende(G, col);

  // ---------------------------------------------------------------- Wege
  const segs = [], paths = [];
  const addPath = (pts) => { paths.push(pts); for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]); };
  const pathDist = (x, z) => { let b = 1e9; for (const [ax, az, bx, bz] of segs) b = Math.min(b, seg(x, z, ax, az, bx, bz)[0]); return b; };
  L.pathDist = pathDist; L.paths = paths;
  const T = { x: cx, z: C.stairs.z1 + 3 };   // Fuß der Treppe
  const M1 = { x: L.start.x * 0.6 + rnd(-18, 18), z: rnd(82, 98) }, M2 = { x: (M1.x + cx) / 2 + rnd(-20, 20), z: rnd(12, 30) };
  // Der Weg weicht dem See aus
  for (const m of [M1, M2]) { const d = dist(m, lake); if (d < lake.r + 8) { const k = (lake.r + 8) / (d || 1); m.x = lake.x + (m.x - lake.x) * k; m.z = lake.z + (m.z - lake.z) * k; } }
  // Eisbrücke dort, wo der Hauptweg die Spalte kreuzt (und eine zweite weiter außen)
  const cross = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, ex = crev.bx - crev.ax, ez = crev.bz - crev.az, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) return null; const t = ((crev.ax - ax) * ez - (crev.az - az) * ex) / den, u = ((crev.ax - ax) * dz - (crev.az - az) * dx) / den; return t > 0 && t < 1 && u > 0.04 && u < 0.96 ? u : null; };
  const main = [[L.start.x, L.start.z], [M1.x, M1.z], [M2.x, M2.z], [T.x, T.z], [cx, C.stairs.z0]];
  for (let i = 0; i < main.length - 1; i++) { const u = cross(...main[i], ...main[i + 1]); if (u != null) crev.bridges.push(u); }
  if (!crev.bridges.length) crev.bridges.push(0.5);
  crev.bridges.push(crev.bridges[0] < 0.5 ? rnd(0.72, 0.88) : rnd(0.12, 0.28));
  addPath(main);
  const frame = (o) => { const c = Math.cos(o.rot), s = Math.sin(o.rot); o.toW = (lx, lz) => [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; o.toL = (x, z) => { const dx = x - o.x, dz = z - o.z; return [dx * c - dz * s, dx * s + dz * c]; }; return o; };
  // Ankunftsplatz (weite2.js): ebene Fläche vom Portal aus den Weg entlang
  { const [[ax, az], [bx, bz]] = main, o = L.ankunft = frame({ k: 'ankunft', x: ax, z: az, r: 20, rot: Math.atan2(ax - bx, az - bz) }), [x, z] = o.toW(0, -9); pad(x, z, 18, 8); }

  // ---------------------------------------------------------------- Frostsiegel (drei, weit verteilt)
  const sites = [];   // belegte Orte { x, z, r }
  const free = (x, z, rad) => Math.hypot(x, z) < WALK3 - rad - 4 && Math.hypot(x - cx, z - cz) > C.P + 14 + rad && Math.hypot(x - lake.x, z - lake.z) > lake.r + 6 + rad && seg(x, z, crev.ax, crev.az, crev.bx, crev.bz)[0] > crev.w / 2 + rad + 3 && dist({ x, z }, L.start) > 26 + rad && sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + rad + 6);
  const spot = (rad, area) => { for (let i = 0; i < 400; i++) { const p = area(); if (free(p.x, p.z, rad)) return p; } return null; };
  L.seals = [];
  const sealAreas = [() => ({ x: rnd(-132, -80), z: rnd(-50, 50) }), () => ({ x: rnd(80, 132), z: rnd(-50, 50) }), r() < 0.5 ? () => ({ x: rnd(-106, -50), z: rnd(62, 112) }) : () => ({ x: rnd(50, 106), z: rnd(62, 112) })];
  for (const area of sealAreas) { const rr = L.seals.length === 2 ? 14 : 9, p = L.seals.length === 2 ? G.halle('siegel') : spot(rr, area) || spot(rr, () => ({ x: rnd(-128, 128), z: rnd(-70, 120) })); if (!p) continue; const s = { id: 'siegel' + L.seals.length, x: p.x, z: p.z, r: 9 }; if (L.seals.length === 2) { s.tief = 1; s.rot = G.rot; L.seals.push(s); for (const e of G.eingaenge) { const [x, z] = e.toW(0, 3); sites.push({ x, z, r: 12, grotte: 1 }); } } else { s.rot = Math.atan2(cx - s.x, cz - s.z); L.seals.push(s); sites.push({ x: s.x, z: s.z, r: rr }); pad(s.x, s.z, rr - 2.5); }   // das dritte Siegel liegt unter dem Berg in den Eisgrotten, bewacht vom Frostriesen
    col.addCircle(s.x, s.z, 1.3, 'siegel'); }
  // Wege zu den Siegeln: vom nächsten Punkt des Hauptwegs
  const nearMain = (p) => { let best = main[0], bd = 1e9; for (const q of main.slice(0, 4)) { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < bd) { bd = d; best = q; } } return best; };
  L.sealPaths = [];
  const wegZu = (p) => {   // zum Eingang der Grotten: um See, Burg und Orte herum
    const a = nearMain(p); let best = null; for (let i = 0; i < 60; i++) { const t = 0.3 + r() * 0.4, b = (r() - 0.5) * (8 + i), dx = p.x - a[0], dz = p.z - a[1], l = Math.hypot(dx, dz), m = [a[0] + dx * t - dz / l * b, a[1] + dz * t + dx / l * b]; let w = Math.hypot(...m) > WALK3 - 8 ? 200 : Math.abs(b) * 0.2;
      for (const [u, v] of [[a, m], [m, [p.x, p.z]]]) { w += Math.max(0, lake.r + 4 - seg(lake.x, lake.z, ...u, ...v)[0]) * 3 + Math.max(0, C.P + 9 - seg(cx, cz, ...u, ...v)[0]) * 3; for (const q of sites) if (!q.grotte) w += Math.max(0, q.r + 2 - seg(q.x, q.z, ...u, ...v)[0]) * 2; } if (!best || w < best.w) best = { w, m }; }
    return [a, best.m, [p.x, p.z]]; };
  const bruecken = (P) => { for (let i = 0; i + 1 < P.length; i++) { const u = cross(...P[i], ...P[i + 1]); if (u != null && !crev.bridges.some(b => Math.abs(b - u) * crev.len < 8)) crev.bridges.push(u); } };
  for (const e of G.eingaenge) { const [x, z] = e.toW(0, 13), [x1, z1] = e.toW(0, 8.4), sp = [...wegZu({ x, z }), [x1, z1]]; e.weg = sp; addPath(sp); bruecken(sp); }
  for (const s of L.seals) { if (s.tief) { L.sealPaths.push(G.eingaenge.map(e => e.weg).sort((a, b) => Math.hypot(a[0][0] - a[2][0], a[0][1] - a[2][1]) - Math.hypot(b[0][0] - b[2][0], b[0][1] - b[2][1]))[0]); const [x, z] = L.sealPaths.at(-1).at(-1); s.karte = { x, z, drin: (a, b) => G.drin(a, b, -1) }; continue; } const a = nearMain(s), mx = (a[0] + s.x) / 2 + rnd(-8, 8), mz = (a[1] + s.z) / 2 + rnd(-8, 8), sp = [a, [mx, mz], [s.x + (a[0] - s.x) * 0.12, s.z + (a[1] - s.z) * 0.12]]; L.sealPaths.push(sp); addPath(sp); const u = cross(a[0], a[1], mx, mz) ?? cross(mx, mz, s.x, s.z); if (u != null && !crev.bridges.some(b => Math.abs(b - u) * crev.len < 8)) crev.bridges.push(u); }

  // ---------------------------------------------------------------- Orte (zufällige Auswahl)
  { const w = makeRng((seed ^ 0x51ed27) >>> 0), wind = L.wind = w() * 6.283, wx = Math.cos(wind), wz = Math.sin(wind), P = Array.from({ length: 6 }, () => w() * 6.283);
    L.duenen = duenen = (x, z) => { const d = Math.hypot(x, z); let m = 1 - sm(R3 - 18, R3 - 7, d); if (m <= 0) return 0; const u = x * wx + z * wz, v = z * wx - x * wz;
      m *= clamp01(0.5 + 0.85 * Math.sin(u * 0.043 + P[0]) * Math.sin(v * 0.051 + P[1]) + 0.35 * Math.sin(u * 0.09 - v * 0.07 + P[2])) * sm(lake.r + 6, lake.r + 11, Math.hypot(x - lake.x, z - lake.z)) * sm(5, 11, Math.hypot(x - L.start.x, z - L.start.z)); if (m <= 0) return 0;
      for (const q of sites) { const e = Math.hypot(x - q.x, z - q.z); if (e < q.r + 4) m *= sm(q.r - 1, q.r + 4, e); } if (m <= 0) return 0;
      m *= sm(crev.w / 2 + 1.5, crev.w / 2 + 6.5, seg(x, z, crev.ax, crev.az, crev.bx, crev.bz)[0]) * sm(2, 6.5, pathDist(x, z)); if (m <= 0) return 0;
      const f = (u + 1.8 * Math.sin(v * 0.11 + P[3]) + 1.1 * Math.sin(v * 0.21 + u * 0.05 + P[4])) * 0.52 + P[5]; return m * (0.5 + 0.5 * Math.sin(f + 0.6 * Math.sin(f))); }; }
  L.pois = []; L.chests = []; L.camps = []; L.ambush = []; L.critters = []; L.statics = []; L.trees = []; L.rocks = []; L.small = []; L.crystals = []; L.spires = [];
  L.thin = []; L.springs = []; L.fires = []; L.geysers = []; L.drops = []; L.tents = []; L.lights = [];
  // Feste Bausteine: n = Raureif-Baustein, dy = Höhe über dem Boden (oder y absolut), sx/sy/sz = eigener Maßstab je Achse, cr = Kollisionskreis
  const S = (n, x, z, rot = 0, s = 1, dy = 0, cr = 0, tag = 'ding', o = {}) => {
    const e = { n, x, z, rot, s, dy, ...o }; L.statics.push(e); if (cr) col.addCircle(x, z, cr, tag).of = e;
    if (o.seg) { const [hl, rr] = o.seg, c = Math.cos(rot) * hl * s, sn = Math.sin(rot) * hl * s; col.addSeg(x - c, z + sn, x + c, z - sn, rr, tag).of = e; }   // längliche Teile: Strecke entlang der lokalen x-Achse
    return e; };
  // Umgestürztes Stück der Säule neben dem Stumpf: aufhalten ja, Schüsse gehen darüber
  const liegt = (e) => { const c = Math.cos(e.rot) * e.s, s = Math.sin(e.rot) * e.s, W = (a, b) => [e.x + a * c + b * s, e.z - a * s + b * c]; col.addSeg(...W(1.0, 0.65), ...W(2.55, 1.25), 0.45 * e.s, 'ding').niedrig = 1; };
  // Lichtquelle (für den wandernden Vorrat an Punktlichtern und die Leuchtpunkte): y über dem Boden (abs: absolut), c = Farbe (Name aus der Stimmung oder Zahl)
  const light = (x, y, z, c, k = 1, o = {}) => L.lights.push({ x, y, z, c, k, ...o });
  const chest = (id, x, z, rot) => { L.chests.push({ id, x, z, rot }); col.addCircle(x, z, 0.5, 'chest'); };
  const camp = (id, x, z, mobs, o = {}) => L.camps.push({ id, x, z, mobs, ...o });
  const BP = { L, col, S, light, chest, camp, r, rnd };
  const POOL = ['dorf', 'muehle', 'warte', 'hoehle', 'ruine', ...r.shuffle(['kristalle', 'lager', 'quelle', 'geysire', 'riese', 'steinkreis'])];   // Eishöhle und Ruine immer (Nordlicht-Tunnel und -Ruine)
  const RAD = { dorf: DORF_R, muehle: 8, warte: 6, hoehle: 11, kristalle: 10, ruine: 10, lager: 9, quelle: 8, geysire: 9, riese: 10, steinkreis: 9 };
  const wegwinkel = (p) => { let b = 1e9, w = 0; for (const [ax, az, bx, bz] of segs) { const [d, t] = seg(p.x, p.z, ax, az, bx, bz); if (d < b) { b = d; w = Math.atan2(ax + (bx - ax) * t - p.x, az + (bz - az) * t - p.z); } } return w; };   // Blick zum nächsten Wegstück
  for (const k of POOL) {
    if (L.pois.length >= 11) break;
    const area = () => ({ x: rnd(-WALK3 + 14, WALK3 - 14), z: rnd(-WALK3 + 30, WALK3 - 14) }), abseits = () => { for (let i = 0; i < 30; i++) { const q = area(); if (pathDist(q.x, q.z) > RAD[k] * 0.9) return q; } return area(); };   // neben den Wegen
    // Dorf, Mühle und Warte liegen in Sichtweite des Hauptwegs: man sieht ihre Lichter vom Weg aus
    const amWeg = () => { for (let i = 0; i < 60; i++) { const j = Math.floor(r() * 2), a = main[j], b = main[j + 1], t = r(), l = Math.hypot(b[0] - a[0], b[1] - a[1]), sd = r() < 0.5 ? -1 : 1, d = RAD[k] + 3 + r() * (k === 'dorf' ? 14 : 18), x = a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / l * d * sd, z = a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / l * d * sd; if (pathDist(x, z) > RAD[k] + 1) return { x, z }; } return area(); };
    const p = spot(RAD[k], /^(dorf|muehle|warte)$/.test(k) ? amWeg : abseits) || spot(RAD[k], abseits); if (!p) continue;
    // Das Höhlenmaul schaut zum Weg
    const zuWeg = nearMain(p), o = frame({ k, x: p.x, z: p.z, r: RAD[k], rot: k === 'hoehle' ? Math.atan2(zuWeg[0] - p.x, zuWeg[1] - p.z) + rnd(-0.6, 0.6) : /^(dorf|muehle|warte)$/.test(k) ? wegwinkel(p) + rnd(-0.25, 0.25) : r() * 6.283 }); L.pois.push(o); sites.push(o); pad(o.x, o.z, RAD[k] - 1);
    if (k === 'dorf') dorf(BP, o); else if (k === 'muehle') muehle(BP, o); else if (k === 'warte') warte(BP, o, 0);
    else if (k === 'hoehle') {
      // Eishöhle: Höhlenmaul aus Eis, dahinter ein Tunnel (lokal längs z) mit Tropfeis, Leuchtkristallen, Eiszapfen, die herabfallen,
      // einem eingefrorenen Abenteurer und einer Truhe am Ende
      o.len = 15; o.wIn = 4.2;
      for (const sd of [-1, 1]) { const [ax, az] = o.toW(sd * (o.wIn / 2 + 0.3), -o.len / 2), [bx, bz] = o.toW(sd * (o.wIn / 2 + 0.3), o.len / 2); col.addSeg(ax, az, bx, bz, 0.35, 'wall').statt = [...o.toW(sd * 3.62, -o.len / 2 - 0.2), ...o.toW(sd * 3.62, o.len / 2), 0.35]; }   // statt: Innenseite der Eiswand
      { const [ax, az] = o.toW(-o.wIn / 2, -o.len / 2 - 0.2), [bx, bz] = o.toW(o.wIn / 2, -o.len / 2 - 0.2); col.addSeg(ax, az, bx, bz, 0.35, 'wall').statt = null; }   // hinten nur beim Verteilen geschlossen: der Tunnel ist sichtbar offen und durchlaufbar
      S('RF_Hoehle', ...o.toW(0, o.len / 2 - 0.4), o.rot, 1, -0.1);
      for (const sd of [-1, 1]) { const [x, z] = o.toW(sd * 3.6, o.len / 2 - 0.4); col.addCircle(x, z, 1.3, 'wall').statt = [...o.toW(sd * 4.2, o.len / 2 - 0.9), ...o.toW(sd * 4.2, o.len / 2 + 0.3), 0.9]; }   // Seiten des Höhlenmauls
      const [chx, chz] = o.toW(0, -o.len / 2 + 1.6); chest('c_hoehle', chx, chz, o.rot + Math.PI);
      S('RF_Eisgrab', ...o.toW(1.6, -3.5), o.rot - 0.7, 0.7, -0.1, 0.6);
      for (const [lx, lz] of [[-1.6, -1.4], [1.55, 0.5], [-1.5, 3.4], [1.5, -6.3]]) S('RF_Tropfeis', ...o.toW(lx, lz), r() * 6, 0.55 + r() * 0.2, -0.1, 0.45);
      for (const [lx, lz] of [[-1.6, -5.8], [1.6, -2.4], [-1.65, 1.2], [1.65, 4.6]]) { const [x, z] = o.toW(lx, lz); S('RF_KristallMittel', x, z, r() * 6, 0.6 + r() * 0.3, -0.05); col.addCircle(x, z, 0.38, 'kristall').niedrig = 2; light(x, 0.6, z, 'crystal', 0.55, { hoch: 1.1 }); }
      for (let lz = -5.5; lz <= 6; lz += 2.9) S('RF_Zapfenreihe', ...o.toW((r() - 0.5) * 1.2, lz), o.rot + Math.PI / 2, 1, 4.35, 0, 'ding', { hang: 1 });
      for (const t of [-3.5, 1.5]) { const [x, z] = o.toW((r() - 0.5) * 1.2, t); L.drops.push({ id: 'zapfen' + L.drops.length, x, z, y: 4.4, s: 0.7 + r() * 0.3 }); }
      camp('l3_hoehle', ...o.toW(0, o.len / 2 + 4), ['eisskorpion', 'eisskorpion']);
      o.mouth = o.toW(0, o.len / 2 + 1.5);
    } else if (k === 'kristalle') {
      // Kristallgarten: große, pulsierende Kristallstöcke, Eisadern im Fels, in der Mitte ein schwebender Kristall
      for (let i = 0; i < 11; i++) { const a = r() * 6.283, d = 3 + Math.sqrt(r()) * 6.5, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, sz = 0.8 + r() * 0.9, big = r() < 0.45, rad = (big ? 1.1 : 0.55) * sz; if (L.crystals.some(c => Math.hypot(c.x - x, c.z - z) < c.rad + rad + 0.6) || [o.toW(0, 2.6), o.toW(0, -0.6)].some(([qx, qz]) => Math.hypot(qx - x, qz - z) < rad + 1.6)) continue; L.crystals.push({ x, z, s: sz, rad, rot: r() * 6.283, n: big ? 'RF_KristallGross' : 'RF_KristallMittel', c: r() < 0.25 ? 1 : 0 }); col.addCircle(x, z, rad, 'kristall'); }
      for (let i = 0, k = 0; i < 24 && k < 3; i++) { const a = k * 2.1 + r() * 1.6, d = 7.5 + r() * 1.5, [x, z] = [o.x + Math.cos(a) * d, o.z + Math.sin(a) * d]; if (L.crystals.some(c => Math.hypot(c.x - x, c.z - z) < c.rad * 1.3 + 2.2)) continue; k++; S('RF_Eisader', x, z, r() * 6, 0.8 + r() * 0.4, -0.1, 1.2); light(x, 1.2, z, 'crystal', 0.6); }
      S('RF_Schwebekristall', ...o.toW(0, 2.6), o.rot, 1, -0.05, 0.9); { const [x, z] = o.toW(0, 2.6); light(x, 2.8, z, 'crystal', 1.2); }
      chest('c_kristall', ...o.toW(0, -0.6), r() * 6);
      camp('l3_kristall', o.x, o.z, ['eisskorpion', 'frostlaterne', 'eisskorpion']);
    } else if (k === 'ruine') {
      // Verschneite Wachtruine: Mauerreste, umgestürzte Säulen, ein Spitzbogen als Eingang, Gräber und ein Sarkophag
      const walls = [[-4, -4, 4, -4], [-4, -4, -4, 1.5], [4, -4, 4, 0]];
      for (const [ax, az, bx, bz] of walls) { const [x0, z0] = o.toW(ax, az), [x1, z1] = o.toW(bx, bz); col.addSeg(x0, z0, x1, z1, 0.45, 'wall'); }
      o.walls = walls;
      const bogen = S('RF_Bogen', ...o.toW(0, 4.6), o.rot, 0.85, -0.05); for (const sd of [-1, 1]) { const [x, z] = o.toW(sd * 2.25, 4.6); col.addCircle(x, z, 0.7, 'wall').of = bogen; }
      liegt(S('RF_SaeuleBruch', ...o.toW(-6.0, 3.2), o.rot - Math.PI / 2 + 0.25, 1, 0, 0.8)); liegt(S('RF_SaeuleBruch', ...o.toW(6.2, 0.6), o.rot + Math.PI / 2 + 0.2, 0.9, 0, 0.72));
      S('RF_Sarkophag', ...o.toW(-1.1, -1.0), o.rot + Math.PI / 2, 1, 0, 0, 'ding', { seg: [1.2, 0.6] });
      for (const [lx, lz] of [[-2.6, 1.6], [2.4, 1.9], [6.4, 3.2]]) S('RF_Grabstein', ...o.toW(lx, lz), o.rot + (r() - 0.5) * 0.5, 0.9 + r() * 0.2, -0.05, 0.4);
      S('RF_Eisgrab', ...o.toW(-6.2, -3.4), o.rot + 2.2, 0.9, -0.1, 1.0);
      chest('c_ruine', ...o.toW(2.0, -2.05), o.rot - 0.3);
      camp('l3_ruine', ...o.toW(0, 1), ['frostritter', 'frostwolf', 'frostwolf']);
    } else if (k === 'lager') {
      // Verlassenes Expeditionslager: Fellzelte, Lagerfeuer (wärmt und heilt) mit Kochtopf, Schlafplätze, Schlitten, Kisten, Fässer,
      // Holzstapel, Waffenständer, Zaun und eine Glocke aus Eis
      for (const [lx, lz, rot] of [[-4.2, -2.4, 0.6], [4.0, -2.8, -0.5], [0.3, -5.8, 0]]) { const [x, z] = o.toW(lx, lz); L.tents.push({ x, z, rot: o.rot + rot }); S('RF_Zelt', x, z, o.rot + rot + Math.PI, 1, -0.05, 1.6, 'zelt'); }
      L.fires.push({ x: o.x, z: o.z, r: 3.6 }); S('RF_Lagerfeuer', o.x, o.z, r() * 6, 1, -0.02, 0.75, 'feuer'); light(o.x, 1.0, o.z, 'fire', 1.6, { fire: 1 });
      S('RF_Kochtopf', ...o.toW(1.7, 0.6), o.rot, 1, -0.02, 0.5);
      S('RF_Schlafplatz', ...o.toW(-2.2, 1.0), o.rot + 1.2, 1, 0); S('RF_Schlafplatz', ...o.toW(1.2, -1.7), o.rot - 0.9, 1, 0);
      S('RF_Schlitten', ...o.toW(5.0, 2.0), o.rot + 1.2, 1, 0, 1.1); S('RF_Kiste', ...o.toW(-4.8, 1.6), o.rot + 0.3, 1, 0, 0.55); S('RF_Kiste', ...o.toW(-5.4, 2.6), o.rot - 0.4, 0.8, 0, 0.45);
      S('RF_Fass', ...o.toW(-5.6, 0.3), 0, 1, 0, 0.45); S('RF_Fass', ...o.toW(-6.2, 1.0), 1, 0.9, 0, 0.4); S('RF_Holzstapel', ...o.toW(3.0, 4.2), o.rot + 0.2, 1, 0, 0.8);
      S('RF_Waffenstaender', ...o.toW(-1.55, -3.3), o.rot, 1, 0, 0.6);
      for (const [lx, lz, rr] of [[-6.8, -3.5, 1.2], [-7.3, -0.6, 1.6], [6.9, -1.0, -1.5]]) S('RF_Zaun', ...o.toW(lx, lz), o.rot + rr, 1, 0, 0, 'ding', { seg: [1.5, 0.15] });
      S('RF_Glocke', ...o.toW(-1.0, 6.8), o.rot, 0.9, -0.05, 0.9);
      chest('c_lager', ...o.toW(0.4, -2.95), o.rot);
      camp('l3_lager', ...o.toW(0, 6), ['frostwolf', 'frostwolf', 'frostwolf']);
    } else if (k === 'quelle') {
      // Heiße Quellen: dampfende Becken mitten im Schnee – wer drinsteht, wird geheilt
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(), d = i ? 4.9 : 0, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, rr = i ? 1.7 : 2.3; L.springs.push({ x, z, r: rr }); S('RF_Quelle', x, z, r() * 6, rr / 1.9, -0.12); }
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + r() * 0.4, d = 8.0 + r() * 0.5, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, s = 0.7 + r() * 0.5; const n = pick(['RF_FelsKlein', 'RF_Eisfels', 'RF_FelsKlein']); L.rocks.push({ n, x, z, rot: r() * 6, s }); col.addCircle(x, z, (n === 'RF_Eisfels' ? 1.0 : 0.55) * s, 'rock'); }
      for (let i = 0; i < 5; i++) { const a = r() * 6.283, d = 2.8 + r() * 4, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d; if (L.springs.some(q => Math.hypot(q.x - x, q.z - z) < q.r * 1.2 + 0.4)) continue; L.small.push({ n: r() < 0.5 ? 'RF_Frostfarn' : 'RF_Leuchtpilze', x, z, rot: r() * 6, s: 0.8 + r() * 0.4 }); }
    } else if (k === 'geysire') {
      // Eisgeysire: brodeln, dann schießt eine Fontäne aus Eisnebel hoch (verletzt und bremst, wer daraufsteht)
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + r() * 0.6, d = 2.5 + r() * 4.5; L.geysers.push({ id: 'gey' + L.geysers.length, x: o.x + Math.cos(a) * d, z: o.z + Math.sin(a) * d, per: 6 + r() * 4, ph: r() * 10, rot: r() * 6 }); }
      for (let i = 0; i < 4; i++) { const a = r() * 6.283, d = 7.5 + r() * 1.5; L.rocks.push({ n: 'RF_Eisbrocken', x: o.x + Math.cos(a) * d, z: o.z + Math.sin(a) * d, rot: r() * 6, s: 1 + r() * 0.6, flat: 1 }); }
      chest('c_geysir', o.x, o.z, r() * 6);
      camp('l3_geysir', o.x, o.z, ['schneegeist', 'schneegeist', 'frostlaterne']);
    } else if (k === 'riese') {
      // Gerippe eines Frostriesen: begehbarer Brustkorb, gehörnter Schädel mit glimmenden Augen, daneben ein Mammutschädel
      S('RF_Riesenrippen', o.x, o.z, o.rot, 1, -0.15);
      for (const sd of [-1, 1]) { const [ax, az] = o.toW(-4.6, sd * 3.0), [bx, bz] = o.toW(4.6, sd * 3.0); col.addSeg(ax, az, bx, bz, 0.4, 'knochen'); }
      S('RF_Riesenschaedel', ...o.toW(-7.4, 0.4), o.rot - Math.PI / 2 + 0.3, 1.1, -1.2, 1.8, 'knochen'); { const [x, z] = o.toW(-7.4, 0.4); light(x, 0.9, z, 'crystal', 0.6); }
      S('RF_Mammutschaedel', ...o.toW(5.2, -5.0), o.rot + 2.4, 1, -0.2, 1.4, 'knochen');
      chest('c_riese', ...o.toW(-10.3, 0.9), o.rot - Math.PI / 2);
      camp('l3_riese', o.x, o.z, ['frostwolf', 'frostwolf', 'frostritter']);
    } else if (k === 'steinkreis') {
      // Steinkreis: Runensteine mit pulsierenden Runen, in der Mitte ein leuchtender Bodenkreis, dahinter ein Altar
      o.stones = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + o.rot, x = o.x + Math.cos(a) * 6.3, z = o.z + Math.sin(a) * 6.3; o.stones.push({ x, z }); S('RF_Runenstein', x, z, Math.atan2(o.x - x, o.z - z), 0.95 + r() * 0.2, -0.1, 0.8, 'menhir'); light(x, 1.6, z, 'rune', 0.5); }
      S('RF_Runenkreis', o.x, o.z, o.rot, 1.15, -0.03);
      S('RF_Frostaltar', ...o.toW(0, -3.2), o.rot, 1, -0.02, 1.0); { const [x, z] = o.toW(0, -3.2); light(x, 2.1, z, 'rune', 0.8, { hoch: 1.3 }); }
      S('RF_Eisspiegel', ...o.toW(3.6, -2.4), o.rot - 0.6, 1, 0, 0.6);
      chest('c_kreis', o.x, o.z, r() * 6);
      camp('l3_kreis', o.x, o.z, ['schneegeist', 'schneegeist', 'schneegeist']);
    }
    // kleiner Pfad vom Hauptweg zum Ort
    const a = nearMain(o); if (Math.hypot(a[0] - o.x, a[1] - o.z) < 110) { const ex = o.mouth ? o.mouth[0] : o.x + (a[0] - o.x) / Math.hypot(a[0] - o.x, a[1] - o.z) * (o.r - 2), ez = o.mouth ? o.mouth[1] : o.z + (a[1] - o.z) / Math.hypot(a[0] - o.x, a[1] - o.z) * (o.r - 2); let m = null, best = 1e9; for (let i = 0; i < 24 && best; i++) { const w = 5 + i, q = [(a[0] + ex) / 2 + rnd(-w, w), (a[1] + ez) / 2 + rnd(-w, w)], n = sites.filter(s => (s !== o || o.mouth) && Math.min(seg(s.x, s.z, ...a, ...q)[0], seg(s.x, s.z, ...q, ex, ez)[0]) < s.r * 0.75).length; if (n < best) { best = n; m = q; } } addPath([a, m, [ex, ez]]); }   // an den anderen Orten vorbei
  }
  // ---------------------------------------------------------------- Große Orte (weite2.js): eigener Würfel, dazu ein Wegenetz mit Querwegen
  { const qw = makeRng((seed ^ 0x4c21) >>> 0); L.gross = waehleOrte2({ q: qw, R: WALK3, frame, sites, luft: (x, z, rad) => { let l = Math.min(Math.hypot(x - L.start.x, z - L.start.z) - 24 - rad, WALK3 - 4 - rad - Math.hypot(x, z), Math.hypot(x - cx, z - cz) - C.P - 13 - rad, Math.hypot(x - lake.x, z - lake.z) - lake.r - 5 - rad, seg(x, z, crev.ax, crev.az, crev.bx, crev.bz)[0] - crev.w / 2 - 4 - rad, pathDist(x, z) - rad * 0.86); for (const q of sites) l = Math.min(l, Math.hypot(q.x - x, q.z - z) - q.r - rad - 1); return l; } });
    L.ort = Object.fromEntries(L.gross.map(o => [o.k, o])); for (const o of L.gross) if (o.eben) pad(o.x, o.z, o.eben, 9);
    // wie stark eine Strecke durch andere Orte, den See, die Burg oder die Spalte führt (Brücken ausgenommen)
    const blocked = (ax, az, bx, bz, ohne) => { let n = 0; const len = Math.hypot(bx - ax, bz - az) || 1; for (let t = 0; t <= len; t += 1.5) { const x = ax + (bx - ax) * t / len, z = az + (bz - az) * t / len; if (Math.hypot(x, z) > WALK3 - 5 || Math.hypot(x - lake.x, z - lake.z) < lake.r + 2.5 || Math.hypot(x - cx, z - cz) < C.P + 9 || inCrev(x, z, 1.2) || crev.bridges.some(b => { const ux = (crev.bx - crev.ax) / crev.len, uz = (crev.bz - crev.az) / crev.len, q = (x - crev.ax) * ux + (z - crev.az) * uz - b * crev.len, s = Math.abs((x - crev.ax) * -uz + (z - crev.az) * ux); return s < 5 && Math.abs(q) > 1.0 && Math.abs(q) < 4; })) n++; for (const o of sites) if (Math.hypot(x - o.x, z - o.z) < o.r * 0.9 && !ohne?.includes(o)) n++; } return n; };
    schliesseAn2({ q: qw, O: L.gross, blocked, addPath, frame, pathDist, knoten: [...main.slice(1, 4).map(([x, z]) => ({ x, z })), ...[[0, 0.55], [1, 0.5], [2, 0.3], [2, 0.75]].map(([i, t]) => ({ x: main[i][0] + (main[i + 1][0] - main[i][0]) * t, z: main[i][1] + (main[i + 1][1] - main[i][1]) * t })), ...L.sealPaths.map(p => ({ x: p[1][0], z: p[1][1] })), ...G.eingaenge.flatMap(e => [{ x: e.weg[1][0], z: e.weg[1][1] }, { x: e.weg[2][0], z: e.weg[2][1] }])] }); }
  // Dünnes Eis auf dem See: bricht, wer darauf tritt
  for (let i = 0; i < 40 && L.thin.length < 5; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (lake.r - 2.6), x = lake.x + Math.cos(a) * d, z = lake.z + Math.sin(a) * d, rr = 1.2 + r() * 0.7; if (L.thin.some(t => Math.hypot(t.x - x, t.z - z) < t.r + rr + 1.2)) continue; L.thin.push({ id: 'eis' + L.thin.length, x, z, r: rr, rot: r() * 6 }); }
  // Eisschollen, gefrorenes Schilf am Ufer und ein Eisfischer-Loch
  L.floes = []; for (let i = 0; i < 40 && L.floes.length < 6; i++) { const a = r() * 6.283, d = lake.r - 1.2 - r() * 2; if (L.floes.some(f => Math.hypot(f.x - lake.x - Math.cos(a) * d, f.z - lake.z - Math.sin(a) * d) < 3.6)) continue; L.floes.push({ x: lake.x + Math.cos(a) * d, z: lake.z + Math.sin(a) * d, rot: r() * 6, s: 0.7 + r() * 0.5 }); }
  for (let i = 0; i < 14; i++) { const a = r() * 6.283, d = lake.r + 0.4 + r() * 1.6, o = { n: 'RF_Eisschilf', x: lake.x + Math.cos(a) * d, z: lake.z + Math.sin(a) * d, rot: r() * 6, s: 0.8 + r() * 0.5 }; if (heightAt(o.x, o.z) > lake.y - 0.8) L.small.push(o); }
  for (let i = 0; i < 30; i++) { const a = r() * 6.283, d = lake.r - 2.5 - r() * 3, x = lake.x + Math.cos(a) * d, z = lake.z + Math.sin(a) * d; if (L.thin.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 2.5) || L.floes.some(f => Math.hypot(f.x - x, f.z - z) < 3.2)) continue; S('RF_Eisangel', x, z, r() * 6, 1, 0, 0, 'ding', { y: lake.y + 0.02 }); break; }
  // ---------------------------------------------------------------- Schloss: Bausteine und Kollision
  // Ringmauer aus 18 Stücken (Ecke 0 = Tor im Süden, Ecke 9 = Bergfried im Norden). Mauertürme und Spitztürme abwechselnd außen an den Ecken.
  const N = 18, wallR = C.wallR, ang = (i) => i / N * 6.283 + Math.PI / 2, P = (i) => [cx + Math.cos(ang(i)) * wallR, cz + Math.sin(ang(i)) * wallR];
  const yawOut = (a) => Math.atan2(Math.cos(a), Math.sin(a));   // Vorderseite (+Z) zeigt nach außen
  const Y = (dy) => ({ y: C.h + dy });                             // Höhe auf dem Plateau
  C.N = N; C.towers = [];
  // Der alte Mineneingang steckt in der Hofmauer, je nach Karte links (Westen, Stück 4) oder rechts (Osten, Stück 13); er bricht auf, wenn Hrimgar fällt
  const mineSeite = L.mineSeite = r() < 0.5 ? -1 : 1, mineStueck = mineSeite < 0 ? 4 : 13;
  burg(BP, { mineStueck, ang, eck: P, yawOut }); klippen(BP, heightAt);
  L.gateCol = col.addSeg(cx - C.gate.w / 2 - 0.3, C.gate.z, cx + C.gate.w / 2 + 0.3, C.gate.z, 0.45, 'frosttor'); L.gateCol.genau = true;
  S('RF_Kronleuchter', cx, C.gate.z - 0.7, 0, 0.8, 0, 0, 'ding', { ...Y(5.42), hang: 1 }); light(cx, C.h + 3.0, C.gate.z - 0.7, 'rune', 0.8, { abs: 1 });
  // Der Hof selbst: Fassade, Säulen (Deckung), Feuerbecken, Thron, Truhe des Bosses
  winterhof(L, light, makeRng((seed ^ 0xa2e2) >>> 0));
  L.heartCol = col.addCircle(C.heart.x, C.heart.z, 1.6, 'herz'); light(C.heart.x, C.h + 2.6, C.heart.z, 'heart', 1.6, { abs: 1, heart: 1 });
  { const b = mineSeite < 0 ? 10.6 : 1.5, e = mineSeite > 0 ? 10.6 : 1.2, q = (z) => (z > 5 ? 17.0 : 18.4), rb = Math.atan2(q(b), -b), re = Math.atan2(-q(e), -e);   // auf der Seite des Minentors rücken Lesepult oder Spiegel weiter nach Süden
    S('RF_Zauberbuch', cx - q(b), cz + b, b > 5 ? rb : Math.PI / 2, 1, 0, 0.5, 'ding', Y(0)); S('RF_Trank', cx - q(b) + 0.4, cz + b + 0.9, 0, 1.3, 0, 0, 'ding', Y(0)); S('RF_Trank', cx - q(b) - 0.2, cz + b + 1.1, 0, 1.1, 0, 0, 'ding', Y(0));
    S('RF_Eisspiegel', cx + q(e) + 0.2, cz + e, e > 5 ? re : -Math.PI / 2, 1, 0, 0.6, 'ding', Y(0)); }
  // Plateau vor dem Tor: Brunnen links und rechts, Statuen am oberen Ende der Treppe
  for (const sd of [-1, 1]) { const a = Math.PI / 2 + sd * 0.87, x = cx + Math.cos(a) * (C.P - 4.2), z = cz + Math.sin(a) * (C.P - 4.2); S('RF_Brunnen', x, z, r() * 6, 1, 0, 2.0, 'wall', Y(0)); light(x, C.h + 3.2, z, 'rune', 0.6, { abs: 1 }); }
  for (const sd of [-1, 1]) S('RF_Statue', cx + sd * (C.stairs.w / 2 + 2.4), C.stairs.z0 - 2.2, Math.PI, 1, 0, 0.8, 'wall', Y(0));
  // Alter Mineneingang in der aufgebrochenen Hofmauer (Wandstück AR2_Mine): mit Brettern und Eis verschlossen, bis Hrimgar fällt – dann geht es dort
  // hinab in die Kohlemine (Ebene 3). Vorderseite (+Z) zeigt zur Hofmitte. Außen lehnt ein Eisfels an der Mauer, in ihm steckt der Stollen.
  { const x = cx + mineSeite * 22.2, z = cz, M = L.mine = frame({ x, z, rot: Math.atan2(-mineSeite, 0) }), W = (lx, lz) => M.toW(lx, lz);
    for (const sd of [-1, 1]) { col.addSeg(...W(sd * 2.75, 0.5), ...W(sd * 4.4, 0.3), 0.62, 'wall'); col.addSeg(...W(sd * 2.62, 0.1), ...W(sd * 2.62, -1.5), 0.42, 'wall'); }
    col.addSeg(...W(-2.6, -1.5), ...W(2.6, -1.5), 0.4, 'wall');   // hinten im Stollen
    L.mineCol = col.addSeg(...W(-2.1, 0.15), ...W(2.1, 0.15), 0.3, 'mine'); L.mineCol.genau = true;   // genau: bleibt, obwohl der Portalbogen am selben Fleck steht (umriss.js ersetzt sonst die Sperre durch dessen Pfosten)
    S('NZ_Portalbogen', x, z, M.rot, 0.9, 0, 0, 'ding', Y(-0.05));
    for (const lz of [-1.05, 1.35, 3.75, 6.15]) S('NZ_Gleis', ...W(0, lz), M.rot, 1, 0, 0, 'ding', Y(0.045));
    M.lamps = []; for (const sd of [-1, 1]) { const [lx, lz] = W(sd * 2.2, 0.95); M.lamps.push({ x: lx, z: lz }); light(lx, C.h + 3.0, lz, 'lamp', 0.8, { abs: 1 }); }
    S('NZ_Lore', ...W(3.5, 2.5), M.rot + 0.35, 1, 0, 0.75, 'wall', Y(0.04)); S('NZ_Holzstapel', ...W(-3.6, 2.4), M.rot + 0.2, 0.9, 0, 0.75, 'wall', Y(0.04));
    { const [ex, ez] = W(0, -5.75); S('RF_Eisklippe', ex, ez, M.rot + Math.PI, 0.92, 0, 0, 'ding', { ...Y(-0.15), sx: 0.86, sy: 1.16, sz: 1.25 }); col.addSeg(...W(-3.4, -5.4), ...W(3.4, -5.4), 2.0, 'wall'); }
    for (const [lx, lz, s, q] of [[-3.5, -6.6, 1.25, 0.6], [3.4, -6.7, 1.4, 2.2], [0.3, -7.5, 1.0, 4.0]]) { const [ex, ez] = W(lx, lz); S('RK_FelsGross', ex, ez, M.rot + q, s, 0, 1.5 * s, 'rock', Y(-0.1)); }
  }
  // Brüstung am Plateaurand und Klippenfuß: ganz herum, nur an der Treppe offen
  const ring = (rad, rr, gapHalf, r2 = 0) => { const M = 40; for (let i = 0; i < M; i++) { const a0 = i / M * 6.283, a1 = (i + 1) / M * 6.283, m = (a0 + a1) / 2, gx3 = Math.abs(Math.cos(m) * rad); if (Math.sin(m) > 0 && gx3 < gapHalf) continue; const k = col.addSeg(cx + Math.cos(a0) * rad, cz + Math.sin(a0) * rad, cx + Math.cos(a1) * rad, cz + Math.sin(a1) * rad, rr, 'wall'); if (r2) k.statt = [cx + Math.cos(a0) * r2, cz + Math.sin(a0) * r2, cx + Math.cos(a1) * r2, cz + Math.sin(a1) * r2, 0.4]; } };   // r2: wo die Klippe wirklich kniehoch ansteigt
  ring(C.P - 0.4, 0.3, C.stairs.w / 2 + 0.2); ring(C.P + 7.6, 0.5, C.stairs.w / 2 + 2.6);
  // Treppengeländer
  for (const sd of [-1, 1]) col.addSeg(cx + sd * (C.stairs.w / 2 + 0.25), C.stairs.z0 - 0.4, cx + sd * (C.stairs.w / 2 + 0.25), C.stairs.z1 + 0.4, 0.3, 'wall');
  // Goldene Kandelaber: neben der Treppe, oben und unten, vor dem Tor
  C.lamps = [];
  for (const sd of [-1, 1]) { for (let i = 0; i < 3; i++) C.lamps.push({ x: cx + sd * (C.stairs.w / 2 + 1.7), z: C.stairs.z0 + 2.0 + i * (C.stairs.z1 - C.stairs.z0 - 3) / 2 }); C.lamps.push({ x: cx + sd * 7.6, z: C.gate.z + 3.4, top: 1 }, { x: cx + sd * (C.stairs.w / 2 + 1.0), z: C.stairs.z0 - 1.0, top: 1 }); }
  for (const l of C.lamps) { if (l.top) S('RF_Kandelaber', l.x, l.z, 0, 1, 0, 0.35, 'lantern', Y(0)); else S('RF_Kandelaber', l.x, l.z, 0, 1, -0.05, 0.35, 'lantern'); light(l.x, l.top ? C.h + 2.9 : 2.9, l.z, 'lamp', 1.1, l.top ? { abs: 1 } : {}); }
  // ---------------------------------------------------------------- Gletscherspalte: Ränder sperren, Brücken mit Geländer
  { const dx = crev.bx - crev.ax, dz = crev.bz - crev.az, nx = -dz / crev.len, nz = dx / crev.len, ux = dx / crev.len, uz = dz / crev.len;
    const cuts = [...crev.bridges.map(b => [b * crev.len - 1.9, b * crev.len + 1.9])].sort((a, b) => a[0] - b[0]);
    for (const sd of [-1, 1]) { let t0 = 0; for (const [c0, c1] of [...cuts, [crev.len, crev.len]]) { if (c0 - t0 > 0.3) col.addSeg(crev.ax + ux * t0 + nx * sd * (crev.w / 2 + 0.1), crev.az + uz * t0 + nz * sd * (crev.w / 2 + 0.1), crev.ax + ux * c0 + nx * sd * (crev.w / 2 + 0.1), crev.az + uz * c0 + nz * sd * (crev.w / 2 + 0.1), 0.25, 'spalte'); t0 = c1; } }
    for (const b of crev.bridges) { const t = b * crev.len; for (const sd of [-1, 1]) col.addSeg(crev.ax + ux * (t + sd * 1.7) - nx * (crev.w / 2 + 0.6), crev.az + uz * (t + sd * 1.7) - nz * (crev.w / 2 + 0.6), crev.ax + ux * (t + sd * 1.7) + nx * (crev.w / 2 + 0.6), crev.az + uz * (t + sd * 1.7) + nz * (crev.w / 2 + 0.6), 0.2, 'gelaender'); }
    // Enden der Spalte: kurze Querriegel, damit niemand um die Ecke hineinläuft
    for (const [px, pz] of [[crev.ax, crev.az], [crev.bx, crev.bz]]) col.addSeg(px - nx * (crev.w / 2 + 0.1), pz - nz * (crev.w / 2 + 0.1), px + nx * (crev.w / 2 + 0.1), pz + nz * (crev.w / 2 + 0.1), 0.25, 'spalte');
    crev.nx = nx; crev.nz = nz; crev.ux = ux; crev.uz = uz; }

  richteGrotteEin(G, { L, col, chest, camp });
  for (const e of G.eingaenge) { for (const sd of [-1, 1]) laterne(BP, ...e.toW(sd * 5.4, 9.2), G.rot + sd * -1.2); S('RF_Wegweiser', ...e.toW(3.0, 12.6), G.rot + 0.4, 1, -0.05, 0.3); S('RK_Eislaterne', ...e.toW(-2.7, 8.8), G.rot, 1.2, -0.05, 0.35); S('RK_Knochenhaufen', ...e.toW(-6.6, 11.4), 1, 1.1, -0.05, 0.8); }
  baueOrte2({ ...BP, r: makeRng((seed ^ 0x6d13) >>> 0) });
  { const [x, z] = L.ankunft.toW(0, -9); sites.push({ x, z, r: 17 }); ankunft2({ ...BP, r: makeRng((seed ^ 0x2b9d) >>> 0) }); }
  // ---------------------------------------------------------------- Bewuchs und Felsen (Raureif-Frostwald)
  // Wälder als Flecken (eigene Dichtekarte), dazwischen offene Schneefelder
  const F = []; for (let i = 0; i < 5; i++) F.push([rnd(0.02, 0.05), rnd(0, 6.28), rnd(0.02, 0.05), rnd(0, 6.28)]);
  const forest = (x, z) => { let v = 0; for (const [fx, px, fz, pz] of F) v += Math.sin(x * fx + px) * Math.sin(z * fz + pz); return clamp01(v / 2.2 + 0.18 + sm(R3 - 46, R3 - 14, Math.hypot(x, z)) * 0.6); };
  L.forest = forest;
  const freeAt = (x, z, rad) => { const p = { x, z }; col.resolve(p, rad); return Math.hypot(p.x - x, p.z - z) < 0.02; };   // kein Stamm, Fels oder Bauteil im Umkreis
  const clear = (x, z, pad) => pathDist(x, z) > 2.6 + pad && Math.hypot(x - cx, z - cz) > C.P + 9 + pad && !(Math.abs(x - cx) < C.stairs.w + 2 && z > C.stairs.z0 && z < C.stairs.z1 + 8) && Math.hypot(x - lake.x, z - lake.z) > lake.r + 2 + pad && !inCrev(x, z, 2 + pad) && !crev.bridges.some(b => Math.hypot(crev.ax + (crev.bx - crev.ax) * b - x, crev.az + (crev.bz - crev.az) * b - z) < 7.5 + pad) && Math.hypot(x - L.start.x, z - L.start.z) > 7 + pad && sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + pad) && Math.hypot(x, z) < WALK3 + 6;
  // Märchenbäume säumen den letzten Teil des Wegs zur Treppe
  { const [ax, az] = main[main.length - 3], [bx, bz] = main[main.length - 2], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
    for (let t = len - 4, n = 0; t > 6 && n < 7; t -= 12, n++) for (const sd of [-1, 1]) { const x = ax + ux * t - uz * sd * 5.2, z = az + uz * t + ux * sd * 5.2; if (inCrev(x, z, 3) || Math.hypot(x - lake.x, z - lake.z) < lake.r + 4 || !freeAt(x, z, 1.5) || sites.some(s => Math.hypot(s.x - x, s.z - z) < s.r)) continue; L.trees.push({ n: 'RF_Rankenbaum', x, z, rot: r() * 6.283, s: 0.85 + r() * 0.25 }); col.addCircle(x, z, 0.45, 'tree'); } }
  const TREES = ['RF_TanneGross', 'RF_TanneGross', 'RF_TanneMittel', 'RF_TanneMittel', 'RF_TanneMittel', 'RF_TanneKlein', 'RF_TanneKlein', 'RF_Frostbirke', 'RF_TanneKahl', 'RF_TanneMittel'];
  const TRUNK = { RF_TanneGross: 0.42, RF_TanneMittel: 0.34, RF_TanneKlein: 0.3, RF_Frostbirke: 0.3, RF_TanneKahl: 0.3 };
  for (let i = 0, n = 0; i < 12000 && n < 560; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * (R3 + 4), x = Math.cos(a) * d, z = Math.sin(a) * d, f = forest(x, z);
    if (r() > f * f * 1.4 || !clear(x, z, 0.6)) continue;
    if (L.trees.some(t => Math.abs(t.x - x) < 2.8 && Math.abs(t.z - z) < 2.8)) continue;
    const name = d > WALK3 ? pick(['RF_TanneGross', 'RF_TanneMittel']) : TREES[Math.floor(r() * TREES.length)], s = 0.8 + r() * 0.45;
    const T0 = { n: name, x, z, rot: r() * 6.283, s }; L.trees.push(T0); if (d < WALK3 + 1) { col.addCircle(x, z, TRUNK[name] * s, 'tree'); T0.col = 1; } n++;
  }
  const ROCK = [['RF_FelsGross', 1.45], ['RF_FelsKlein', 0.55], ['RF_Eisfels', 1.0], ['RF_FelsKlein', 0.55], ['RF_Gletscherfels', 2.2], ['RF_Eisfels', 1.0]];
  for (let i = 0, n = 0; i < 4000 && n < 118; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK3 - 2), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 1.4) || L.trees.some(t => Math.hypot(t.x - x, t.z - z) < 2.4)) continue;
    const [n0, cr] = ROCK[Math.floor(r() * ROCK.length)], s = 0.6 + r() * 0.6; if (!freeAt(x, z, cr * s + 0.9)) continue; L.rocks.push({ n: n0, x, z, rot: r() * 6.283, s }); col.addCircle(x, z, cr * s, 'rock'); n++; }
  // Eis am Talrand: Gletscherwände, Eisnadeln und Eisnadel-Gruppen; im Tal vereinzelt, dazu ein, zwei Eisbögen über dem Weg
  for (let i = 0, n = 0; i < 3000 && n < 82; i++) { const a = r() * 6.283, rim = n < 50, d = rim ? rnd(WALK3 - 4, R3 + 10) : Math.sqrt(r()) * (WALK3 - 10), x = Math.cos(a) * d, z = Math.sin(a) * d; if (d < WALK3 - 4 && !clear(x, z, 2)) continue; if (L.spires.some(q => Math.hypot(q.x - x, q.z - z) < 8)) continue;
    const k = rim ? (r() < 0.35 ? 'RF_Eisklippe' : r() < 0.6 ? 'RF_Eisnadel' : 'RF_Eisnadeln') : (r() < 0.5 ? 'RF_Eisnadel' : r() < 0.7 ? 'RF_Gletscherfels' : 'RF_Eisnadeln');
    const s = rim ? rnd(1.0, 1.7) : rnd(0.6, 1.0), RQ = { RF_Eisnadel: 1.0, RF_Eisnadeln: 1.5, RF_Gletscherfels: 2.4, RF_Eisklippe: 3.5 }[k] * s; if (rim ? L.trees.some(t => t.col && Math.hypot(t.x - x, t.z - z) < RQ + 0.9) : !freeAt(x, z, RQ + 0.8)) continue;
    // Gletscherwände blicken hangabwärts; wo es zu steil ist oder ins Freie abfällt, versänken sie im Schnee
    const gx = heightAt(x - 3, z) - heightAt(x + 3, z), gz = heightAt(x, z - 3) - heightAt(x, z + 3), rot = k === 'RF_Eisklippe' ? Math.atan2(gx, gz) + rnd(-0.1, 0.1) : r() * 6.283;
    if (k === 'RF_Eisklippe' && (gx * x + gz * z > 0 || Math.hypot(gx, gz) > 7)) continue;
    L.spires.push({ n: k, x, z, s, rot }); L.trees = L.trees.filter(t => t.col || Math.hypot(t.x - x, t.z - z) > RQ + 0.8); if (d < WALK3 + 1) col.addCircle(x, z, RQ, 'eis'); n++; }   // außerhalb des Tals weichen die Bäume dem Eis
  for (let i = 0, n = 0; i < 400 && n < 4; i++) { const sg = pick(segs), t = rnd(0.3, 0.7), x = sg[0] + (sg[2] - sg[0]) * t, z = sg[1] + (sg[3] - sg[1]) * t; if (dist({ x, z }, L.start) < 30 || Math.hypot(x - cx, z - cz) < C.P + 25 || inCrev(x, z, 8) || sites.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 8) || L.spires.some(q => Math.hypot(q.x - x, q.z - z) < 12)) continue;
    const rot = Math.atan2(sg[2] - sg[0], sg[3] - sg[1]) + Math.PI / 2; if ([-1, 1].some(sd => { const fx = x + Math.cos(rot) * sd * 4.2, fz = z - Math.sin(rot) * sd * 4.2; return !freeAt(fx, fz, 1.9) || pathDist(fx, fz) < 2.6; })) continue; S('RF_Eisbogen', x, z, rot, 1, -0.15); for (const sd of [-1, 1]) col.addCircle(x + Math.cos(rot) * sd * 4.2, z - Math.sin(rot) * sd * 4.2, 1.3, 'eis'); L.spires.push({ n: 'arch', x, z, s: 1, rot, skip: 1 }); n++; }
  // Neigung des Geländes (1 = 45 Grad). Am Steilhang stünden Schneewehen hochkant und Halme waagerecht aus der Wand
  const steil = (x, z, e = 0.8) => Math.hypot(heightAt(x + e, z) - heightAt(x - e, z), heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e), HANG = { RF_Schneewehe: 0.26, RF_Schneehaufen: 0.36, RF_Busch: 0.9, RF_Eisbrocken: 0.7 };
  // Kleinzeug: bereiftes Gras, Büsche, Farne, Frostbeeren, Schneehaufen und -wehen, Leuchtpilze und Eisblumen (an Kristallen und im Wald)
  const UMK = { RF_Busch: 0.95, RF_Schneewehe: 0.9, RF_Schneehaufen: 0.8, RF_Eisbrocken: 0.8, RF_Frostbeeren: 0.6 };
  const SMALL = ['RF_Schneegras', 'RF_Schneegras', 'RF_Schneegras', 'RF_Schneegras', 'RF_Schneegras', 'RF_Busch', 'RF_Frostfarn', 'RF_Frostbeeren', 'RF_Schneehaufen', 'RF_Schneewehe', 'RF_Eisbrocken', 'RF_Schneehaufen', 'RF_Busch', 'RF_Schneegras', 'RF_Eisbrocken', 'RF_Frostfarn', 'RF_Schneegras', 'RF_Schneewehe', 'RF_Schneegras', 'RF_Busch'];
  for (let i = 0, n = 0; i < 6000 && n < 430; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK3 - 2), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, -0.4)) continue; const nm = SMALL[Math.floor(r() * SMALL.length)]; if (!freeAt(x, z, UMK[nm] || 0.45)) continue; L.small.push({ n: nm, x, z, rot: r() * 6.283, s: (nm === 'RF_Schneewehe' ? 0.8 : 0.7) + r() * 0.5 }); n++; }
  for (const c of L.crystals) for (let k = 0; k < 3; k++) { const a = r() * 6.283, d = c.rad + 0.6 + r() * 1.2, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (!freeAt(x, z, 0.5)) continue; L.small.push({ n: k ? 'RF_Leuchtpilze' : 'RF_Eisblume', x, z, rot: r() * 6, s: 0.8 + r() * 0.5, glow: 1 }); }
  for (let i = 0, n = 0; i < 1200 && n < 46; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK3 - 4), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 0.3) || forest(x, z) < 0.45 || !freeAt(x, z, 0.5)) continue; L.small.push({ n: r() < 0.5 ? 'RF_Leuchtpilze' : 'RF_Eisblume', x, z, rot: r() * 6, s: 0.8 + r() * 0.5, glow: 1 }); n++; }
  for (let i = 0, n = 0; i < 1800 && n < 28; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK3 - 4), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 1.2) || forest(x, z) < 0.3) continue; const log = r() >= 0.55, rot = r() * 6, s = log ? 0.9 + r() * 0.2 : 0.9 + r() * 0.4, ux = Math.cos(rot), uz = -Math.sin(rot);
    if (log ? [-2.2, -1.1, 0, 1.1, 2.2].some(q => !freeAt(x + ux * q * s, z + uz * q * s, 1.6)) : !freeAt(x, z, 1.9)) continue;   // auch die unteren Zweige der Tannen bleiben frei
    if (steil(x, z) > (log ? 0.55 : 0.8)) continue;
    if (log) S('RF_Baumstamm', x, z, rot, s, -0.1, 0, 'ding', { seg: [2.2, 0.45] }); else S('RF_Stumpf', x, z, rot, s, -0.05, 0.6); n++; }
  // Fundstücke am Wegrand (weite2.js)
  { const qf = makeRng((seed ^ 0x2f0d) >>> 0); L.funde = []; for (const [n, s, cr, l, tief] of qf.shuffle([...FUNDE2]).slice(0, 15)) for (let i = 0; i < 90; i++) { const a = qf() * 6.283, d = 26 + Math.sqrt(qf()) * (WALK3 - 32), x = Math.cos(a) * d, z = Math.sin(a) * d, w = pathDist(x, z); if (w < cr + 2.2 || w > cr + 13 || !clear(x, z, cr) || !freeAt(x, z, cr + 0.9) || L.funde.some(q => Math.hypot(q.x - x, q.z - z) < 26)) continue;
      let nah = segs[0], nd = 1e9; for (const g of segs) { const e = seg(x, z, ...g)[0]; if (e < nd) { nd = e; nah = g; } } const t = seg(x, z, ...nah)[1], rot = Math.atan2(nah[0] + (nah[2] - nah[0]) * t - x, nah[1] + (nah[3] - nah[1]) * t - z); pad(x, z, cr + 0.6, 3); S(n, x, z, rot, s, -0.06 - (tief || 0), cr, 'ding'); L.funde.push({ x, z }); sites.push({ x, z, r: cr + 1.4 }); if (l) light(x, l[0], z, l[1], l[2]); if (L.funde.length % 4 === 0) { const c = Math.cos(rot), q = Math.sin(rot); chest('c_fund' + L.funde.length, x + c * (cr + 1.2) + q * 0.6, z - q * (cr + 1.2) + c * 0.6, rot); } break; } }
  // Laternen am Hauptweg (alle ~22 m), warm leuchtend; Trittsteine am Start
  L.lanterns = [];
  for (let i = 0; i < main.length - 2; i++) { const [ax, az] = main[i], [bx, bz] = main[i + 1], len = Math.hypot(bx - ax, bz - az); for (let t = 10; t < len - 6; t += 20 + r() * 6) { const ux = (bx - ax) / len, uz = (bz - az) / len, sd0 = r() < 0.5 ? -1 : 1, ok = (sd) => { const x = ax + ux * t - uz * 2.7 * sd, z = az + uz * t + ux * 2.7 * sd; return !(inCrev(x, z, 1.5) || Math.hypot(x - lake.x, z - lake.z) < lake.r + 1 || !freeAt(x, z, 1.4)); }, sd = ok(sd0) ? sd0 : -sd0, x = ax + ux * t - uz * 2.7 * sd, z = az + uz * t + ux * 2.7 * sd; if (!ok(sd)) continue;
    const rot = Math.atan2(ux * sd, uz * sd); L.lanterns.push({ x, z, rot }); S('RF_Laterne', x, z, rot, 1, -0.05, 0.22, 'lantern'); light(x + Math.cos(rot) * 0.68, 2.2, z - Math.sin(rot) * 0.68, 'lamp', 0.9); } }   // Arm (lokal +x) zeigt zum Weg
  for (let i = 0; i < 3; i++) { const [ax, az] = main[0], [bx, bz] = main[1], len = Math.hypot(bx - ax, bz - az), t = 5 + i * 3.2, x = ax + (bx - ax) / len * t, z = az + (bz - az) / len * t; S('RF_Trittsteine', x, z, r() * 6, 1, -0.02); }
  // Wegweiser am Abzweig zu jedem Siegel, Steinmänner am Weg dorthin
  for (const sp of L.sealPaths) { const [ax, az] = sp[0], [bx, bz] = sp[1], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len; let x = ax + ux * 4 - uz * 2.4, z = az + uz * 4 + ux * 2.4;
    for (const [t, sd] of [[4, 1], [4, -1], [6, 1], [6, -1], [8, 1], [8, -1]]) { const qx = ax + ux * t - uz * 2.4 * sd, qz = az + uz * t + ux * 2.4 * sd; if (freeAt(qx, qz, 1.7)) { x = qx; z = qz; break; } }
    S('RF_Wegweiser', x, z, Math.atan2(ux, uz), 1, -0.05, 0.3); for (const f of [0.5, 0.95]) { const [qx, qz] = f < 0.9 ? [ax + (bx - ax) * f, az + (bz - az) * f] : sp[1]; const px = qx - uz * 2.2, pz = qz + ux * 2.2, rot = r() * 6, s = 0.9 + r() * 0.3; if (freeAt(px, pz, 0.7) && pathDist(px, pz) > 1.4) S('RF_Steinmann', px, pz, rot, s, -0.05, 0.4); } }
  // ---------------------------------------------------------------- Gegner, Tiere, Truhen am Weg
  for (const s of L.seals) camp('l3_' + s.id, s.x, s.z, s === L.seals[2] ? ['frostriese'] : ['frostwolf', 'frostlaterne'], { wake: 30 });
  { const p = [(M1.x + M2.x) / 2, (M1.z + M2.z) / 2]; camp('l3_weg1', p[0] + 5, p[1], ['frostwolf', 'frostwolf']); camp('l3_weg2', (M2.x + T.x) / 2 - 6, (M2.z + T.z) / 2, ['frostritter', 'schneegeist']); }
  camp('l3_tor', cx, C.stairs.z1 + 6, ['frostritter', 'frostlaterne', 'frostritter'], { wake: 34 });
  // Hinterhalte: Wölfe brechen aus dem Schnee hervor
  for (let i = 0; i < 200 && L.ambush.length < 6; i++) { const sg = pick(segs), t = r(), x = sg[0] + (sg[2] - sg[0]) * t, z = sg[1] + (sg[3] - sg[1]) * t; if (dist({ x, z }, L.start) < 40 || Math.hypot(x - cx, z - cz) < C.P + 20 || L.ambush.some(q => Math.hypot(q.x - x, q.z - z) < 40) || sites.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 10)) continue;
    L.ambush.push({ id: 'amb' + L.ambush.length, x, z, r: 7, mobs: r() < 0.6 ? ['frostwolf', 'frostwolf', 'frostwolf'] : ['schneegeist', 'schneegeist', 'frostwolf'] }); }
  for (let i = 0, n = 0; i < 400 && n < 14; i++) { const a = r() * 6.283, d = rnd(15, WALK3 - 10), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 3)) continue; L.critters.push({ k: n % 3 === 2 ? 'stag' : 'polarfuchs', x, z }); n++; }
  // Versteckte Truhen im Wald
  for (let i = 0, n = 0; i < 900 && n < 3; i++) { const a = r() * 6.283, d = rnd(30, WALK3 - 12), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 1.5) || forest(x, z) < 0.5 || !freeAt(x, z, 1.2)) continue; chest('c_wald' + (n || ''), x, z, r() * 6); n++; }

  // Wegränder beleben (weite2.js, eigener Würfel): nicht in Orten, Lagern, auf Brücken oder Eis
  { const lager = [...L.camps, ...L.ambush, ...L.chests].map(c => [c.x, c.z]), nass = (x, z, d) => Math.hypot(x - lake.x, z - lake.z) < lake.r + d || inCrev(x, z, d) || crev.bridges.some(b => Math.hypot(crev.ax + (crev.bx - crev.ax) * b - x, crev.az + (crev.bz - crev.az) * b - z) < 6 + d);
    wegrand2({ L, S, light, r: makeRng((seed ^ 0x77e1) >>> 0), ok: (x, z, rad) => clear(x, z, rad - 0.9) && freeAt(x, z, rad + 0.45) && steil(x, z) < 0.5 && lager.every(q => Math.hypot(q[0] - x, q[1] - z) > 2.6 + rad),
      weg: (x, z) => Math.hypot(x, z) < WALK3 - 4 && !nass(x, z, 1.5) && Math.hypot(x - cx, z - cz) > C.P + 9 && Math.hypot(x - L.start.x, z - L.start.z) > 21 && sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + 1) && steil(x, z) < 0.45 }); }

  // ---- Schneefelder beleben (wiese.js, eigener Würfel): Gräser und Farne in Nestern und am Fuß von Stämmen und Felsen, Grasinseln im Windschatten der Dünen, Halme entlang der Wege
  { const fest = col.all.filter(c => !c.off && /^(tree|rock|eis|ding|lantern)$/.test(c.tag)), frei = (x, z, was) => clear(x, z, was === 2 ? -1.15 : was ? -0.9 : -0.5) && freeAt(x, z, was ? 0.12 : 0.35) && !L.chests.some(q => Math.hypot(q.x - x, q.z - z) < 1.4) && !(L.springs || []).some(q => Math.hypot(q.x - x, q.z - z) < q.r + 0.5) && !L.spires.some(q => Math.hypot(q.x - x, q.z - z) < 2.4 * q.s);
    const W = new Wiese(seed, fest, frei), klein = (n, x, z, rot, s) => L.small.push({ n, x, z, rot, s }), wind = L.wind, wx = Math.cos(wind), wz = Math.sin(wind);
    W.ordne(L.small.filter(o => /Schneegras|Frostfarn|Eisblume/.test(o.n) && !o.glow), { fuss: 0.4, nest: 0.4, feld: 11, weit: 1.5, ab: 0.25, breit: 0.6, gross: 0.15 });
    for (let gx = -WALK3; gx < WALK3; gx += 11) for (let gz = -WALK3; gz < WALK3; gz += 11) { const m = W.mitte(gx + 1, gz + 1, 11), f = forest(m.x, m.z); if (m.w < f * 0.55 || Math.hypot(m.x, m.z) > WALK3 - 3 || !frei(m.x, m.z, 0) || !freeAt(m.x, m.z, 1.5)) continue;
      const g = 0.6 + 0.5 * W.w();
      for (let k = 0, n = 5 + Math.floor(W.w() * 5); k < n; k++) { const v = (0.5 + 1.5 * W.w()) * g, q = W.normal() * 1.25 * g, x = m.x + wx * v - wz * q, z = m.z + wz * v + wx * q; if (frei(x, z, 1)) klein(W.w() < 0.86 ? 'RF_Schneegras' : W.w() < 0.5 ? 'RF_Eisblume' : 'RF_Frostfarn', x, z, W.w() * 6.283, 0.6 + 0.6 * W.w()); }
      if (W.w() < 0.5) { const x = m.x - wx * 1.5 * g, z = m.z - wz * 1.5 * g; if (frei(x, z, 1) && freeAt(x, z, 0.4)) klein('RF_Eisbrocken', x, z, W.w() * 6.283, 0.35 + 0.3 * W.w()); } }
    const halm = (x, z, w) => klein('RF_Schneegras', x, z, w() * 6.283, 0.55 + 0.5 * w()), saum = segs.flatMap(([ax, az, bx, bz]) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 5)); return Array.from({ length: n }, (_, i) => ({ ax: ax + (bx - ax) * i / n, az: az + (bz - az) * i / n, bx: ax + (bx - ax) * (i + 1) / n, bz: az + (bz - az) * (i + 1) / n, r: 1.75 })); });
    W.saum(saum, 0.2, halm, { ab: 0, breit: 1.0, was: 2 }); W.saum(fest.filter(c => c.t === 0), 0.3, halm, { ab: 0.2, breit: 0.5 }); }

  L.small = L.small.filter(o => steil(o.x, o.z) <= (HANG[o.n] || 1.25));
  // Was ganz im Berghang steckt, sieht niemand: weglassen (Höhe des Modells gegen den Hang über seinem tiefsten Punkt)
  { const HI = { RF_Eisnadel: 9.1, RF_Eisnadeln: 5.7, RF_Gletscherfels: 3.8 }, UM = { RF_Eisnadel: 1.3, RF_Eisnadeln: 1.45, RF_Gletscherfels: 2.6 };
    L.spires = L.spires.filter(q => { if (q.skip || q.n === 'RF_Eisklippe' || Math.hypot(q.x, q.z) < WALK3) return true; const e = UM[q.n] * q.s, h = heightAt(q.x, q.z), lo = Math.min(h, heightAt(q.x + e, q.z), heightAt(q.x - e, q.z), heightAt(q.x, q.z + e), heightAt(q.x, q.z - e)); return h - lo < HI[q.n] * q.s * 0.7; }); }

  L.fog = { x: cx, z: cz, r0: 316, r1: C.r - 1 };
  L.bossSpot = { x: cx, z: cz };   // Ziel auf der Holo-Karte
  L.walkAt = undefined;
  L.chestKit = 'RF_Truhe';   // Truhen aus dem Raureif-Paket (Deckel klappt auf)
  // Gipfel (Nordlicht) krönen die Bergkette rundum, zur Talmitte gewandt
  L.peaks = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + r() * 0.3, d = R3 + 30 + r() * 8, x = Math.cos(a) * d, z = Math.sin(a) * d; L.peaks.push({ x, z, rot: Math.atan2(-x, -z) + (r() - 0.5) * 0.3, s: 1.2 + r() * 0.5 }); }
  passeAn(L);   // Hindernisse auf die sichtbare Form bringen (ganz zum Schluss, das Verteilen rechnet mit den einfachen Kreisen)
  return L;
}
