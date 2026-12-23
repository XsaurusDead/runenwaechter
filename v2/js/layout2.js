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

export const R3 = 131;                 // Rand des Tals (dahinter steigen die Berge an)
export const WALK3 = R3 - 9;           // begehbarer Radius
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp01 = (v) => Math.max(0, Math.min(1, v));
// Abstand zu einer Strecke und Lage darauf (t = 0..1)
function seg(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = clamp01(((x - ax) * dx + (z - az) * dz) / l2); return [Math.hypot(ax + dx * t - x, az + dz * t - z), t]; }

export function makeLayout2(seed = 4711) {
  const r = makeRng((seed ^ 0x1ce3a5) >>> 0), rnd = (a, b) => a + r() * (b - a), pick = (a) => a[Math.floor(r() * a.length)];
  const VAR = pickVariant(2, seed) || { id: 'frosttag', name: 'Frosttag' };
  const L = { name: 'Das Frostschloss', offen: true, level: 2, variant: VAR.id, variantName: VAR.name, seed, R: R3, reward: 160 };
  const col = L.col = new Colliders(8, R3 + 12);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  // ---------------------------------------------------------------- Schloss im Norden, Start im Süden
  const cx = rnd(-12, 12), cz = -84 + rnd(-4, 3);
  // Maße passend zu den Raureif-Bausteinen: Ringmauer aus 18 Stücken (8,1 m), Torbau mit 3,6 m Durchgang, Bergfried 14,8 × 10,2 m,
  // Prunktreppe 8,4 m breit (Läufe zu 2,5 m Höhe)
  const C = L.castle = { x: cx, z: cz, r: 22, P: 34, h: 7.5 };   // Hofradius, Plateauradius, Plateauhöhe
  C.wallR = C.r + 1.4;
  C.stairs = { x: cx, z0: cz + C.P - 0.6, z1: cz + C.P + 14, w: 8.4 };   // Oberkante, Unterkante, Breite
  C.gate = { x: cx, z: cz + C.wallR, w: 4.0 };
  C.keep = { x: cx, z: cz - C.wallR + 1.2 - 5.0, w: 14.8, d: 10.2 };   // Vorderseite ragt 1,2 m in den Hof
  C.heart = { x: cx, z: cz };   // Herz des Frostschlosses in der Hofmitte (nach dem Sieg das Portal)
  L.start = { x: rnd(-16, 16), z: 106 };
  L.start.yaw = Math.atan2(L.start.x - cx, L.start.z - cz);
  L.exit = { x: cx, z: cz };                     // Portal nach dem Boss (Hofmitte, wo das Herz des Schlosses schwebte)
  L.boss = { key: 'koloss', x: cx, z: cz - 6 };
  L.throne = { x: cx, z: C.keep.z + C.keep.d / 2 + 2.4 };

  // ---------------------------------------------------------------- Gelände
  const W = []; for (let i = 0; i < 7; i++) W.push([rnd(0.012, 0.045), rnd(0, 6.28), rnd(0.012, 0.045), rnd(0, 6.28), rnd(0.5, 1.4)]);
  const ridge = rnd(0, 6.28);
  const hills = (x, z) => { let h = 0; for (let i = 0; i < W.length; i++) { const w = W[i]; h += Math.sin(x * w[0] + w[1]) * Math.cos(z * w[2] + w[3]) * w[4]; } return h * 0.9; };
  // See (zugefroren, eben, etwas tiefer) – irgendwo in der Mitte des Tals
  const lake = L.lake = (() => { for (let i = 0; i < 80; i++) { const p = { x: rnd(-60, 60), z: rnd(-21, 55), r: rnd(11, 15) }; if (Math.hypot(p.x - L.start.x, p.z - L.start.z) > 40 && Math.abs(p.x - (L.start.x + cx) / 2) > 14) return p; } return { x: -45, z: 20, r: 12 }; })();
  lake.y = -0.75;
  // Gletscherspalte: ein langer Riss quer durchs Tal zwischen Start und Schloss, mit Eisbrücken
  const crev = L.crevasse = (() => { const zc = rnd(-24, -6), a = rnd(-0.35, 0.35), len = rnd(70, 95), x0 = rnd(-25, 25), hx = Math.cos(a) * len / 2, hz = Math.sin(a) * len / 2; return { ax: x0 - hx, az: zc - hz, bx: x0 + hx, bz: zc + hz, w: 3.0, len, bridges: [] }; })();
  const inCrev = (x, z, pad = 0) => { const [d, t] = seg(x, z, crev.ax, crev.az, crev.bx, crev.bz); if (d > crev.w / 2 + pad || t <= 0.001 || t >= 0.999) return false; return !crev.bridges.some(b => Math.abs(t - b) * crev.len < 1.9); };
  const baseH = (x, z) => {
    let h = hills(x, z);
    const d = Math.hypot(x, z), ang = Math.atan2(z, x);
    h += sm(R3 - 20, R3 + 6, d) * (24 + 10 * Math.sin(ang * 5 + ridge) + 6 * Math.sin(ang * 11 + ridge * 2)) + sm(R3, R3 + 40, d) * 30;
    const dl = Math.hypot(x - lake.x, z - lake.z); h += (lake.y - h) * sm(lake.r + 7, lake.r - 0.5, dl);
    return h;
  };
  const sBot = baseH(cx, C.stairs.z1 + 1);
  C.stairs.y1 = sBot;
  // Orte mit Aufbauten (Lager, Ruine, Siegel …) liegen auf einer ebenen Fläche: sonst hängen Zelte, Platten und Kreise am Hang in der Luft
  const pads = [], pad = (x, z, r2) => pads.push({ x, z, r: r2, h: baseH(x, z) });
  // Schneedünen: vom Wind geformte Wellen (Kamm alle ~12 m, zum Lee hin steiler) in Flecken auf den freien Schneefeldern; Wege, Orte, See, Spalte und Rand bleiben glatt
  let duenen = null;
  const heightAt = (x, z) => {
    let h = baseH(x, z); if (duenen) h += duenen(x, z);
    for (const p of pads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 6) h += (p.h - h) * sm(p.r + 6, p.r, d); }
    const dc = Math.hypot(x - cx, z - cz);
    h += (C.h - h) * sm(C.P + 7, C.P + 1.6, dc);   // bis über die Brüstung hinaus eben (das Geländenetz ist nur alle 1,5 m genau)
    const S = C.stairs, ax = Math.abs(x - S.x);
    if (ax < S.w / 2 + 2.5 && z > S.z0 - 0.5 && z < S.z1 + 3) { const t = clamp01((z - S.z0) / (S.z1 - S.z0)), hs = C.h + (S.y1 - C.h) * t, k = 1 - sm(S.w / 2, S.w / 2 + 2.5, ax); h += (hs - h) * k; }
    const [cd, ct] = seg(x, z, crev.ax, crev.az, crev.bx, crev.bz);
    if (ct > 0.001 && ct < 0.999 && cd < crev.w / 2 + 1.4 && !crev.bridges.some(b => Math.abs(ct - b) * crev.len < 1.9)) h -= (1 - sm(crev.w / 2 - 0.4, crev.w / 2 + 1.4, cd)) * 11 * sm(0, 0.04, Math.min(ct, 1 - ct));
    // Eisbrücken: gewölbter Steg (Scheitel 0,89 m über dem Boden, an den Enden 0,14 m), quer über die Spalte
    if (cd < 5.6) for (const b of crev.bridges) { const ux = (crev.bx - crev.ax) / crev.len, uz = (crev.bz - crev.az) / crev.len, bx = crev.ax + ux * b * crev.len, bz = crev.az + uz * b * crev.len, q = (x - bx) * ux + (z - bz) * uz, sq = (x - bx) * -uz + (z - bz) * ux;
      if (Math.abs(q) < 1.55 && Math.abs(sq) < 5.2) h = Math.max(h, baseH(bx, bz) - 0.05 + 0.89 - 0.03 * sq * sq); }
    return h;
  };
  L.heightAt = heightAt;
  L.walk = (x, z) => Math.hypot(x, z) < WALK3 && !inCrev(x, z);

  // ---------------------------------------------------------------- Wege
  const segs = [], paths = [];
  const addPath = (pts) => { paths.push(pts); for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]); };
  const pathDist = (x, z) => { let b = 1e9; for (const [ax, az, bx, bz] of segs) b = Math.min(b, seg(x, z, ax, az, bx, bz)[0]); return b; };
  L.pathDist = pathDist; L.paths = paths;
  const T = { x: cx, z: C.stairs.z1 + 3 };   // Fuß der Treppe
  const M1 = { x: L.start.x * 0.6 + rnd(-10, 10), z: rnd(58, 70) }, M2 = { x: (M1.x + cx) / 2 + rnd(-14, 14), z: rnd(8, 22) };
  // Der Weg weicht dem See aus
  for (const m of [M1, M2]) { const d = dist(m, lake); if (d < lake.r + 8) { const k = (lake.r + 8) / (d || 1); m.x = lake.x + (m.x - lake.x) * k; m.z = lake.z + (m.z - lake.z) * k; } }
  // Eisbrücke dort, wo der Hauptweg die Spalte kreuzt (und eine zweite weiter außen)
  const cross = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, ex = crev.bx - crev.ax, ez = crev.bz - crev.az, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) return null; const t = ((crev.ax - ax) * ez - (crev.az - az) * ex) / den, u = ((crev.ax - ax) * dz - (crev.az - az) * dx) / den; return t > 0 && t < 1 && u > 0.04 && u < 0.96 ? u : null; };
  const main = [[L.start.x, L.start.z], [M1.x, M1.z], [M2.x, M2.z], [T.x, T.z], [cx, C.stairs.z0]];
  for (let i = 0; i < main.length - 1; i++) { const u = cross(...main[i], ...main[i + 1]); if (u != null) crev.bridges.push(u); }
  if (!crev.bridges.length) crev.bridges.push(0.5);
  crev.bridges.push(crev.bridges[0] < 0.5 ? rnd(0.72, 0.88) : rnd(0.12, 0.28));
  addPath(main);

  // ---------------------------------------------------------------- Frostsiegel (drei, weit verteilt)
  const sites = [];   // belegte Orte { x, z, r }
  const free = (x, z, rad) => Math.hypot(x, z) < WALK3 - rad - 4 && Math.hypot(x - cx, z - cz) > C.P + 14 + rad && Math.hypot(x - lake.x, z - lake.z) > lake.r + 6 + rad && seg(x, z, crev.ax, crev.az, crev.bx, crev.bz)[0] > crev.w / 2 + rad + 3 && dist({ x, z }, L.start) > 26 + rad && sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + rad + 6);
  const spot = (rad, area) => { for (let i = 0; i < 400; i++) { const p = area(); if (free(p.x, p.z, rad)) return p; } return null; };
  L.seals = [];
  const sealAreas = [() => ({ x: rnd(-92, -55), z: rnd(-35, 35) }), () => ({ x: rnd(55, 92), z: rnd(-35, 35) }), r() < 0.5 ? () => ({ x: rnd(-75, -35), z: rnd(45, 80) }) : () => ({ x: rnd(35, 75), z: rnd(45, 80) })];
  for (const area of sealAreas) { const rr = L.seals.length === 2 ? 14 : 9, p = spot(rr, area) || spot(rr, () => ({ x: rnd(-90, 90), z: rnd(-50, 85) })); if (!p) continue; const s = { id: 'siegel' + L.seals.length, x: p.x, z: p.z, r: 9 }; s.rot = Math.atan2(cx - s.x, cz - s.z); L.seals.push(s); sites.push({ x: s.x, z: s.z, r: rr }); pad(s.x, s.z, rr - 2.5);   // am dritten Siegel kämpft der Frostriese: größerer Platz
    col.addCircle(s.x, s.z, 1.3, 'siegel'); }
  // Wege zu den Siegeln: vom nächsten Punkt des Hauptwegs
  const nearMain = (p) => { let best = main[0], bd = 1e9; for (const q of main.slice(0, 4)) { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < bd) { bd = d; best = q; } } return best; };
  L.sealPaths = [];
  for (const s of L.seals) { const a = nearMain(s), mx = (a[0] + s.x) / 2 + rnd(-8, 8), mz = (a[1] + s.z) / 2 + rnd(-8, 8), sp = [a, [mx, mz], [s.x + (a[0] - s.x) * 0.12, s.z + (a[1] - s.z) * 0.12]]; L.sealPaths.push(sp); addPath(sp); const u = cross(a[0], a[1], mx, mz) ?? cross(mx, mz, s.x, s.z); if (u != null && !crev.bridges.some(b => Math.abs(b - u) * crev.len < 8)) crev.bridges.push(u); }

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
  const frame = (o) => { const c = Math.cos(o.rot), s = Math.sin(o.rot); o.toW = (lx, lz) => [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; o.toL = (x, z) => { const dx = x - o.x, dz = z - o.z; return [dx * c - dz * s, dx * s + dz * c]; }; return o; };
  const POOL = ['hoehle', 'ruine', ...r.shuffle(['kristalle', 'lager', 'quelle', 'geysire', 'riese', 'steinkreis'])];   // Eishöhle und Ruine immer (Nordlicht-Tunnel und -Ruine)
  const RAD = { hoehle: 11, kristalle: 10, ruine: 10, lager: 9, quelle: 8, geysire: 9, riese: 10, steinkreis: 9 };
  for (const k of POOL) {
    if (L.pois.length >= 6) break;
    const area = () => ({ x: rnd(-WALK3 + 14, WALK3 - 14), z: rnd(-WALK3 + 30, WALK3 - 14) }), abseits = () => { for (let i = 0; i < 30; i++) { const q = area(); if (pathDist(q.x, q.z) > RAD[k] * 0.9) return q; } return area(); };   // neben den Wegen
    const p = spot(RAD[k], abseits); if (!p) continue;
    // Das Höhlenmaul schaut zum Weg
    const zuWeg = nearMain(p), o = frame({ k, x: p.x, z: p.z, r: RAD[k], rot: k === 'hoehle' ? Math.atan2(zuWeg[0] - p.x, zuWeg[1] - p.z) + rnd(-0.6, 0.6) : r() * 6.283 }); L.pois.push(o); sites.push(o); pad(o.x, o.z, RAD[k] - 1);
    if (k === 'hoehle') {
      // Eishöhle: Höhlenmaul aus Eis, dahinter ein Tunnel (lokal längs z) mit Tropfeis, Leuchtkristallen, Eiszapfen, die herabfallen,
      // einem eingefrorenen Abenteurer und einer Truhe am Ende
      o.len = 15; o.wIn = 4.2;
      for (const sd of [-1, 1]) { const [ax, az] = o.toW(sd * (o.wIn / 2 + 0.3), -o.len / 2), [bx, bz] = o.toW(sd * (o.wIn / 2 + 0.3), o.len / 2); col.addSeg(ax, az, bx, bz, 0.35, 'wall').statt = [...o.toW(sd * 3.62, -o.len / 2 - 0.2), ...o.toW(sd * 3.62, o.len / 2), 0.35]; }   // statt: Innenseite der Eiswand
      { const [ax, az] = o.toW(-o.wIn / 2, -o.len / 2 - 0.2), [bx, bz] = o.toW(o.wIn / 2, -o.len / 2 - 0.2); col.addSeg(ax, az, bx, bz, 0.35, 'wall').statt = null; }   // hinten nur beim Verteilen geschlossen: der Tunnel ist sichtbar offen und durchlaufbar
      S('RF_Hoehle', ...o.toW(0, o.len / 2 - 0.4), o.rot, 1, -0.1);
      for (const sd of [-1, 1]) { const [x, z] = o.toW(sd * 3.6, o.len / 2 - 0.4); col.addCircle(x, z, 1.3, 'wall'); }   // Seiten des Höhlenmauls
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
      chest('c_ruine', ...o.toW(2.0, -2.5), o.rot - 0.3);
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
      chest('c_lager', ...o.toW(0.4, -3.4), o.rot);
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
    const a = nearMain(o); if (Math.hypot(a[0] - o.x, a[1] - o.z) < 75) { const ex = o.mouth ? o.mouth[0] : o.x + (a[0] - o.x) / Math.hypot(a[0] - o.x, a[1] - o.z) * (o.r - 2), ez = o.mouth ? o.mouth[1] : o.z + (a[1] - o.z) / Math.hypot(a[0] - o.x, a[1] - o.z) * (o.r - 2); let m = null, best = 1e9; for (let i = 0; i < 24 && best; i++) { const w = 5 + i, q = [(a[0] + ex) / 2 + rnd(-w, w), (a[1] + ez) / 2 + rnd(-w, w)], n = sites.filter(s => (s !== o || o.mouth) && Math.min(seg(s.x, s.z, ...a, ...q)[0], seg(s.x, s.z, ...q, ex, ez)[0]) < s.r * 0.75).length; if (n < best) { best = n; m = q; } } addPath([a, m, [ex, ez]]); }   // an den anderen Orten vorbei
  }
  // Dünnes Eis auf dem See: bricht, wer darauf tritt
  for (let i = 0; i < 40 && L.thin.length < 5; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (lake.r - 2.6), x = lake.x + Math.cos(a) * d, z = lake.z + Math.sin(a) * d, rr = 1.2 + r() * 0.7; if (L.thin.some(t => Math.hypot(t.x - x, t.z - z) < t.r + rr + 1.2)) continue; L.thin.push({ id: 'eis' + L.thin.length, x, z, r: rr, rot: r() * 6 }); }
  // Eisschollen, gefrorenes Schilf am Ufer und ein Eisfischer-Loch
  L.floes = []; for (let i = 0; i < 40 && L.floes.length < 6; i++) { const a = r() * 6.283, d = lake.r - 1.2 - r() * 2; if (L.floes.some(f => Math.hypot(f.x - lake.x - Math.cos(a) * d, f.z - lake.z - Math.sin(a) * d) < 3.6)) continue; L.floes.push({ x: lake.x + Math.cos(a) * d, z: lake.z + Math.sin(a) * d, rot: r() * 6, s: 0.7 + r() * 0.5 }); }
  for (let i = 0; i < 14; i++) { const a = r() * 6.283, d = lake.r + 0.4 + r() * 1.6, o = { n: 'RF_Eisschilf', x: lake.x + Math.cos(a) * d, z: lake.z + Math.sin(a) * d, rot: r() * 6, s: 0.8 + r() * 0.5 }; if (heightAt(o.x, o.z) > lake.y - 0.8) L.small.push(o); }
  for (let i = 0; i < 30; i++) { const a = r() * 6.283, d = lake.r - 2.5 - r() * 3, x = lake.x + Math.cos(a) * d, z = lake.z + Math.sin(a) * d; if (L.thin.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 2.5) || L.floes.some(f => Math.hypot(f.x - x, f.z - z) < 3.2)) continue; S('RF_Eisangel', x, z, r() * 6, 1, 0, 0, 'ding', { y: lake.y + 0.02 }); break; }
  // ---------------------------------------------------------------- Schloss: Bausteine und Kollision
  // Ringmauer aus 18 Stücken (Ecke 0 = Tor im Süden, Ecke 9 = Bergfried im Norden). Mauertürme und Spitztürme abwechselnd auf den Ecken,
  // Erkertürmchen auf den Mauerkronen, innen Frostfackeln, Wappen und Runenräder.
  const N = 18, wallR = C.wallR, ang = (i) => i / N * 6.283 + Math.PI / 2, P = (i) => [cx + Math.cos(ang(i)) * wallR, cz + Math.sin(ang(i)) * wallR];
  const yawOut = (a) => Math.atan2(Math.cos(a), Math.sin(a));   // Vorderseite (+Z) zeigt nach außen
  const Y = (dy) => ({ y: C.h + dy });                             // Höhe auf dem Plateau
  C.N = N; C.towers = [];
  for (let i = 0; i < N; i++) {
    const [x0, z0] = P(i), [x1, z1] = P(i + 1), am = (ang(i) + ang(i + 1)) / 2, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, chord = Math.hypot(x1 - x0, z1 - z0), ox = Math.cos(am), oz = Math.sin(am);
    if (i === 0 || i === N - 1 || i === N / 2 - 1 || i === N / 2) continue;   // am Tor und am Bergfried keine Mauerstücke
    S('RF_Mauer', mx, mz, yawOut(am), 1, 0, 0, 'ding', { ...Y(0), sx: chord / 7.75 });
    col.addSeg(x0, z0, x1, z1, 0.8, 'wall');
    S('RF_Tuermchen', mx + ox * 0.55, mz + oz * 0.55, yawOut(am), 1, 0, 0, 'ding', Y(5.2));
    // Innenseite (Mauer 1,65 m tief): Fackeln, Wappen, Runenräder. In der Mitte steht ein Wandpfeiler vor, neben dem Wappen liegt die Wand 15 cm weiter hinten
    const ix = mx - ox * 0.86, iz = mz - oz * 0.86, yin = yawOut(am) + Math.PI;
    if (i === 5 || i === N - 6) S('RF_Frostrad', ix, iz, yin, 1, 0, 0, 'ding', Y(1.6));
    else if (i === 3 || i === N - 4) { S('RF_Wappen', ix, iz, yin, 1.1, 0, 0, 'ding', Y(2.6)); for (const sd of [-1, 1]) { const tx = ix + ox * 0.15 + Math.cos(yin) * sd * 1.9, tz = iz + oz * 0.15 - Math.sin(yin) * sd * 1.9; S('RF_Frostfackel', tx, tz, yin, 1.2, 0, 0, 'ding', Y(2.0)); light(tx - ox * 0.45, C.h + 2.7, tz - oz * 0.45, 'torch', 0.8, { abs: 1 }); } }
    else { S('RF_Frostfackel', ix, iz, yin, 1.2, 0, 0, 'ding', Y(2.0)); light(ix - ox * 0.45, C.h + 2.7, iz - oz * 0.45, 'torch', 0.8, { abs: 1 }); }
  }
  for (let i = 1; i < N; i++) { if (i === N / 2) continue; const [x, z] = P(i), big = i % 2 === 1; S(big ? 'RF_Mauerturm' : 'RF_Turm', x, z, yawOut(ang(i)), 1, 0, 0, 'ding', Y(-0.1)); col.addCircle(x, z, big ? 2.5 : 1.85, 'wall'); C.towers.push({ x, z, big }); }
  // Torbau (13 m breit) mit Eissperre im Durchgang; Kollision: Torflügel links und rechts, Übergang zur Mauer
  S('RF_Tor', cx, C.gate.z, 0, 1, 0, 0, 'ding', Y(0));
  const gx = C.gate.w / 2 + 0.4;
  for (const sd of [-1, 1]) { col.addSeg(cx + sd * gx, C.gate.z + 0.25, cx + sd * 6.1, C.gate.z + 0.25, 1.45, 'wall'); const [px, pz] = P(sd < 0 ? 1 : N - 1); col.addSeg(cx + sd * 6.3, C.gate.z - 0.4, px, pz, 0.8, 'wall'); }
  L.gateCol = col.addSeg(cx - C.gate.w / 2 - 0.3, C.gate.z, cx + C.gate.w / 2 + 0.3, C.gate.z, 0.45, 'frosttor');
  S('RF_Rosette', cx, C.gate.z - 1.0, Math.PI, 0.8, 0, 0, 'ding', Y(4.95)); light(cx, C.h + 6.1, C.gate.z - 1.6, 'rune', 0.9, { abs: 1 });
  for (const sd of [-1, 1]) S('RF_Banner', cx + sd * 3.5, C.gate.z - 1.06, Math.PI, 1, 0, 0, 'ding', Y(3.4));
  S('RF_Kronleuchter', cx, C.gate.z + 0.2, 0, 0.8, 0, 0, 'ding', { ...Y(4.85), hang: 1 }); light(cx, C.h + 3.0, C.gate.z + 0.2, 'rune', 0.8, { abs: 1 });
  for (const sd of [-1, 1]) S('RF_Kette', cx + sd * 2.7, C.gate.z + 0.92, 0, 1, 0, 0, 'ding', { ...Y(5.6), hang: 1 });
  // Bergfried (sieben Türme) im Norden, Vorderseite zum Hof
  const K = C.keep; S('RF_Bergfried', K.x, K.z, 0, 1, 0, 0, 'ding', Y(0));
  { const x0 = K.x - 7.2, x1 = K.x + 7.2, zf = K.z + 4.7, zb = K.z - 5.0; col.addSeg(x0, zf, x1, zf, 0.45, 'wall'); col.addSeg(x0, zf, x0, zb, 0.45, 'wall'); col.addSeg(x1, zf, x1, zb, 0.45, 'wall'); col.addSeg(x0, zb, x1, zb, 0.45, 'wall'); }
  for (const sd of [-1, 1]) S('RF_Banner', K.x + sd * 3.65, K.z + 4.45, 0, 0.8, 0, 0, 'ding', Y(5.2));
  // Thron mit Kerzen, Statuen an den Ecken des Bergfrieds, Schatz neben der Truhe des Bosses
  S('RF_Thron', L.throne.x, L.throne.z, 0, 1, 0, 0, 'ding', { ...Y(0), seg: [1.9, 1.25] }); light(L.throne.x, C.h + 5.0, L.throne.z - 0.3, 'rune', 0.9, { abs: 1 });
  for (const [lx, lz] of [[-1.9, 1.9], [1.9, 1.9], [-3.3, 0.7], [3.3, 0.7]]) { S('RF_Kerzen', L.throne.x + lx, L.throne.z + lz, (lx < 0 ? 0.4 : -0.4), 1, 0, 0, 'ding', Y(0)); light(L.throne.x + lx, C.h + 0.9, L.throne.z + lz, 'candle', 0.35, { abs: 1 }); }
  for (const sd of [-1, 1]) S('RF_Statue', K.x + sd * 5.6, K.z + 6.7, 0, 1, 0, 0.8, 'wall', Y(0));
  L.bossChest = { id: 'c_boss', x: cx - 4.4, z: L.throne.z + 2.6, rot: 0.6 }; col.addCircle(L.bossChest.x, L.bossChest.z, 0.5, 'chest');
  S('RF_Schatzhaufen', cx - 5.9, L.throne.z + 1.6, 0.4, 0.9, 0, 0.7, 'ding', Y(0)); light(cx - 5.9, C.h + 0.6, L.throne.z + 1.6, 'gold', 0.4, { abs: 1 });
  // Hof: Säulen (Deckung im Bosskampf), Mosaikboden, Herz des Schlosses in der Mitte, Lesepult und Eisspiegel am Rand
  C.pillars = []; for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + Math.PI / 4, x = cx + Math.cos(a) * 13, z = cz + Math.sin(a) * 13; C.pillars.push({ x, z }); S('RF_Saeule', x, z, -a, 1, 0, 0.75, 'saeule', Y(0)); }
  for (let gx2 = -1; gx2 <= 1; gx2++) for (let gz = -1; gz <= 1; gz++) S('RF_Bodenplatte', cx + gx2 * 4, cz + gz * 4, 0, 1, 0, 0, 'ding', Y(0.01));
  L.heartCol = col.addCircle(C.heart.x, C.heart.z, 1.6, 'herz'); light(C.heart.x, C.h + 2.6, C.heart.z, 'heart', 1.6, { abs: 1, heart: 1 });
  S('RF_Zauberbuch', cx - 18.4, cz + 1.5, Math.PI / 2, 1, 0, 0.5, 'ding', Y(0)); S('RF_Trank', cx - 18.0, cz + 2.4, 0, 1.3, 0, 0, 'ding', Y(0)); S('RF_Trank', cx - 18.6, cz + 2.6, 0, 1.1, 0, 0, 'ding', Y(0));
  S('RF_Eisspiegel', cx + 18.6, cz + 1.2, -Math.PI / 2, 1, 0, 0.6, 'ding', Y(0));
  // Plateau vor dem Tor: Brunnen links und rechts, Statuen am oberen Ende der Treppe
  for (const sd of [-1, 1]) { const a = Math.PI / 2 + sd * 0.95, x = cx + Math.cos(a) * (C.P - 5), z = cz + Math.sin(a) * (C.P - 5); S('RF_Brunnen', x, z, r() * 6, 1, 0, 2.0, 'wall', Y(0)); light(x, C.h + 3.2, z, 'rune', 0.6, { abs: 1 }); }
  for (const sd of [-1, 1]) S('RF_Statue', cx + sd * (C.stairs.w / 2 + 2.4), C.stairs.z0 - 2.2, Math.PI, 1, 0, 0.8, 'wall', Y(0));
  // Kleiner Mineneingang am Fuß des Schlossbergs (seitlich der Treppe): mit Brettern und Eis verschlossen, bis Hrimgar fällt –
  // dann geht es dort hinab in die Kohlemine (Ebene 3). Vorderseite (+Z) zeigt vom Schlossberg weg.
  { const side = r() < 0.5 ? -1 : 1, a = Math.PI / 2 + side * 0.82, Rm = C.P + 8.4, x = cx + Math.cos(a) * Rm, z = cz + Math.sin(a) * Rm;
    const M = L.mine = frame({ x, z, rot: Math.atan2(Math.cos(a), Math.sin(a)) }); sites.push({ x, z, r: 8 });
    const W = (lx, lz) => M.toW(lx, lz);
    for (const sd of [-1, 1]) { col.addCircle(...W(sd * 2.55, 0), 0.45, 'wall'); }
    const schutt = [-1, 1].map(sd => col.addCircle(...W(sd * 4.5, -0.9), 1.7, 'wall'));
    col.addSeg(...W(-2.6, -1.5), ...W(2.6, -1.5), 0.4, 'wall');   // dahinter der Berg
    L.mineCol = col.addSeg(...W(-2.1, 0.15), ...W(2.1, 0.15), 0.3, 'mine');
    // Frost-Minenteile aus „Nordlicht“ (die Grubenlampen schwingen, das Minentor davor setzt die Welt)
    S('NZ_Portalbogen', x, z, M.rot, 0.92, -0.05);
    for (const lz of [1.3, 3.7, 6.1]) S('NZ_Gleis', ...W(0, lz), M.rot, 1, -0.02);
    M.lamps = []; for (const sd of [-1, 1]) { const [lx, lz] = W(sd * 2.25, 0.95); M.lamps.push({ x: lx, z: lz }); light(lx, 3.0, lz, 'lamp', 0.8); }
    S('NZ_Lore', ...W(3.3, 2.8), M.rot + 0.35, 1, -0.02, 0.6); S('NZ_Holzstapel', ...W(-3.7, 2.3), M.rot + 0.2, 1, -0.02, 0.8);
    for (const sd of [-1, 1]) schutt[(sd + 1) / 2].of = S('NZ_Geroell', ...W(sd * 4.6, -1.0), M.rot + sd * 0.4, 0.8, -0.1);
  }
  // Brüstung am Plateaurand und Klippenfuß: ganz herum, nur an der Treppe offen
  const ring = (rad, rr, gapHalf, r2 = 0) => { const M = 40; for (let i = 0; i < M; i++) { const a0 = i / M * 6.283, a1 = (i + 1) / M * 6.283, m = (a0 + a1) / 2, gx3 = Math.abs(Math.cos(m) * rad); if (Math.sin(m) > 0 && gx3 < gapHalf) continue; const k = col.addSeg(cx + Math.cos(a0) * rad, cz + Math.sin(a0) * rad, cx + Math.cos(a1) * rad, cz + Math.sin(a1) * rad, rr, 'wall'); if (r2) k.statt = [cx + Math.cos(a0) * r2, cz + Math.sin(a0) * r2, cx + Math.cos(a1) * r2, cz + Math.sin(a1) * r2, 0.4]; } };   // r2: wo die Klippe wirklich kniehoch ansteigt
  ring(C.P - 0.4, 0.3, C.stairs.w / 2 + 0.2); ring(C.P + 7.2, 0.6, C.stairs.w / 2 + 2.6, C.P + 6.0);
  // Treppengeländer
  for (const sd of [-1, 1]) col.addSeg(cx + sd * (C.stairs.w / 2 + 0.25), C.stairs.z0 - 0.4, cx + sd * (C.stairs.w / 2 + 0.25), C.stairs.z1 + 0.4, 0.3, 'wall');
  // Goldene Kandelaber: neben der Treppe, oben und unten, vor dem Tor
  C.lamps = [];
  for (const sd of [-1, 1]) { for (let i = 0; i < 3; i++) C.lamps.push({ x: cx + sd * (C.stairs.w / 2 + 1.7), z: C.stairs.z0 + 2.0 + i * (C.stairs.z1 - C.stairs.z0 - 3) / 2 }); C.lamps.push({ x: cx + sd * 7.6, z: C.gate.z + 3.4, top: 1 }, { x: cx + sd * (C.stairs.w / 2 + 1.0), z: C.stairs.z0 - 1.0, top: 1 }); }
  for (const l of C.lamps) { if (l.top) S('RF_Kandelaber', l.x, l.z, 0, 1, 0, 0.35, 'lantern', Y(0)); else S('RF_Kandelaber', l.x, l.z, 0, 1, -0.05, 0.35, 'lantern'); light(l.x, l.top ? C.h + 2.9 : 2.9, l.z, 'lamp', 1.1, l.top ? { abs: 1 } : {}); }
  // Im Hof brennen an der Mauer nur blaue Frostfackeln: sechs Kandelaber am Rand geben ihm Wärme, die Mitte bleibt frei für den Kampf
  for (const sd of [-1, 1]) for (const [dx, dz] of [[18.4, 6.7], [18.4, -5.9], [11.5, -16.5]]) { const x = cx + sd * dx, z = cz + dz; S('RF_Kandelaber', x, z, sd * 0.6, 1, 0, 0.35, 'lantern', Y(0)); light(x, C.h + 2.9, z, 'lamp', 1.1, { abs: 1 }); }
  // ---------------------------------------------------------------- Gletscherspalte: Ränder sperren, Brücken mit Geländer
  { const dx = crev.bx - crev.ax, dz = crev.bz - crev.az, nx = -dz / crev.len, nz = dx / crev.len, ux = dx / crev.len, uz = dz / crev.len;
    const cuts = [...crev.bridges.map(b => [b * crev.len - 1.9, b * crev.len + 1.9])].sort((a, b) => a[0] - b[0]);
    for (const sd of [-1, 1]) { let t0 = 0; for (const [c0, c1] of [...cuts, [crev.len, crev.len]]) { if (c0 - t0 > 0.3) col.addSeg(crev.ax + ux * t0 + nx * sd * (crev.w / 2 + 0.1), crev.az + uz * t0 + nz * sd * (crev.w / 2 + 0.1), crev.ax + ux * c0 + nx * sd * (crev.w / 2 + 0.1), crev.az + uz * c0 + nz * sd * (crev.w / 2 + 0.1), 0.25, 'spalte'); t0 = c1; } }
    for (const b of crev.bridges) { const t = b * crev.len; for (const sd of [-1, 1]) col.addSeg(crev.ax + ux * (t + sd * 1.7) - nx * (crev.w / 2 + 0.6), crev.az + uz * (t + sd * 1.7) - nz * (crev.w / 2 + 0.6), crev.ax + ux * (t + sd * 1.7) + nx * (crev.w / 2 + 0.6), crev.az + uz * (t + sd * 1.7) + nz * (crev.w / 2 + 0.6), 0.2, 'gelaender'); }
    // Enden der Spalte: kurze Querriegel, damit niemand um die Ecke hineinläuft
    for (const [px, pz] of [[crev.ax, crev.az], [crev.bx, crev.bz]]) col.addSeg(px - nx * (crev.w / 2 + 0.1), pz - nz * (crev.w / 2 + 0.1), px + nx * (crev.w / 2 + 0.1), pz + nz * (crev.w / 2 + 0.1), 0.25, 'spalte');
    crev.nx = nx; crev.nz = nz; crev.ux = ux; crev.uz = uz; }

  // ---------------------------------------------------------------- Bewuchs und Felsen (Raureif-Frostwald)
  // Wälder als Flecken (eigene Dichtekarte), dazwischen offene Schneefelder
  const F = []; for (let i = 0; i < 5; i++) F.push([rnd(0.02, 0.05), rnd(0, 6.28), rnd(0.02, 0.05), rnd(0, 6.28)]);
  const forest = (x, z) => { let v = 0; for (const [fx, px, fz, pz] of F) v += Math.sin(x * fx + px) * Math.sin(z * fz + pz); return clamp01(v / 2.2 + 0.18 + sm(R3 - 40, R3 - 14, Math.hypot(x, z)) * 0.6); };
  L.forest = forest;
  const freeAt = (x, z, rad) => { const p = { x, z }; col.resolve(p, rad); return Math.hypot(p.x - x, p.z - z) < 0.02; };   // kein Stamm, Fels oder Bauteil im Umkreis
  const clear = (x, z, pad) => pathDist(x, z) > 2.6 + pad && Math.hypot(x - cx, z - cz) > C.P + 9 + pad && !(Math.abs(x - cx) < C.stairs.w + 2 && z > C.stairs.z0 && z < C.stairs.z1 + 8) && Math.hypot(x - lake.x, z - lake.z) > lake.r + 2 + pad && !inCrev(x, z, 2 + pad) && !crev.bridges.some(b => Math.hypot(crev.ax + (crev.bx - crev.ax) * b - x, crev.az + (crev.bz - crev.az) * b - z) < 7.5 + pad) && Math.hypot(x - L.start.x, z - L.start.z) > 7 + pad && sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + pad) && Math.hypot(x, z) < WALK3 + 6;
  // Märchenbäume säumen den letzten Teil des Wegs zur Treppe
  { const [ax, az] = main[main.length - 3], [bx, bz] = main[main.length - 2], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
    for (let t = len - 4, n = 0; t > 6 && n < 5; t -= 11, n++) for (const sd of [-1, 1]) { const x = ax + ux * t - uz * sd * 5.2, z = az + uz * t + ux * sd * 5.2; if (inCrev(x, z, 3) || Math.hypot(x - lake.x, z - lake.z) < lake.r + 4 || !freeAt(x, z, 1.5) || sites.some(s => Math.hypot(s.x - x, s.z - z) < s.r)) continue; L.trees.push({ n: 'RF_Rankenbaum', x, z, rot: r() * 6.283, s: 0.85 + r() * 0.25 }); col.addCircle(x, z, 0.45, 'tree'); } }
  const TREES = ['RF_TanneGross', 'RF_TanneGross', 'RF_TanneMittel', 'RF_TanneMittel', 'RF_TanneMittel', 'RF_TanneKlein', 'RF_TanneKlein', 'RF_Frostbirke', 'RF_TanneKahl', 'RF_TanneMittel'];
  const TRUNK = { RF_TanneGross: 0.42, RF_TanneMittel: 0.34, RF_TanneKlein: 0.3, RF_Frostbirke: 0.3, RF_TanneKahl: 0.3 };
  for (let i = 0, n = 0; i < 6000 && n < 300; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * (R3 + 4), x = Math.cos(a) * d, z = Math.sin(a) * d, f = forest(x, z);
    if (r() > f * f * 1.4 || !clear(x, z, 0.6)) continue;
    if (L.trees.some(t => Math.abs(t.x - x) < 2.8 && Math.abs(t.z - z) < 2.8)) continue;
    const name = d > WALK3 ? pick(['RF_TanneGross', 'RF_TanneMittel']) : TREES[Math.floor(r() * TREES.length)], s = 0.8 + r() * 0.45;
    const T0 = { n: name, x, z, rot: r() * 6.283, s }; L.trees.push(T0); if (d < WALK3 + 1) { col.addCircle(x, z, TRUNK[name] * s, 'tree'); T0.col = 1; } n++;
  }
  const ROCK = [['RF_FelsGross', 1.45], ['RF_FelsKlein', 0.55], ['RF_Eisfels', 1.0], ['RF_FelsKlein', 0.55], ['RF_Gletscherfels', 2.2], ['RF_Eisfels', 1.0]];
  for (let i = 0, n = 0; i < 2000 && n < 64; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK3 - 2), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 1.4) || L.trees.some(t => Math.hypot(t.x - x, t.z - z) < 2.4)) continue;
    const [n0, cr] = ROCK[Math.floor(r() * ROCK.length)], s = 0.6 + r() * 0.6; if (!freeAt(x, z, cr * s + 0.9)) continue; L.rocks.push({ n: n0, x, z, rot: r() * 6.283, s }); col.addCircle(x, z, cr * s, 'rock'); n++; }
  // Eis am Talrand: Gletscherwände, Eisnadeln und Eisnadel-Gruppen; im Tal vereinzelt, dazu ein, zwei Eisbögen über dem Weg
  for (let i = 0, n = 0; i < 1500 && n < 46; i++) { const a = r() * 6.283, rim = n < 30, d = rim ? rnd(WALK3 - 4, R3 + 10) : Math.sqrt(r()) * (WALK3 - 10), x = Math.cos(a) * d, z = Math.sin(a) * d; if (d < WALK3 - 4 && !clear(x, z, 2)) continue; if (L.spires.some(q => Math.hypot(q.x - x, q.z - z) < 8)) continue;
    const k = rim ? (r() < 0.35 ? 'RF_Eisklippe' : r() < 0.6 ? 'RF_Eisnadel' : 'RF_Eisnadeln') : (r() < 0.5 ? 'RF_Eisnadel' : r() < 0.7 ? 'RF_Gletscherfels' : 'RF_Eisnadeln');
    const s = rim ? rnd(1.0, 1.7) : rnd(0.6, 1.0), RQ = { RF_Eisnadel: 1.0, RF_Eisnadeln: 1.5, RF_Gletscherfels: 2.4, RF_Eisklippe: 3.5 }[k] * s; if (rim ? L.trees.some(t => t.col && Math.hypot(t.x - x, t.z - z) < RQ + 0.9) : !freeAt(x, z, RQ + 0.8)) continue;
    // Gletscherwände blicken hangabwärts; wo es zu steil ist oder ins Freie abfällt, versänken sie im Schnee
    const gx = heightAt(x - 3, z) - heightAt(x + 3, z), gz = heightAt(x, z - 3) - heightAt(x, z + 3), rot = k === 'RF_Eisklippe' ? Math.atan2(gx, gz) + rnd(-0.1, 0.1) : r() * 6.283;
    if (k === 'RF_Eisklippe' && (gx * x + gz * z > 0 || Math.hypot(gx, gz) > 7)) continue;
    L.spires.push({ n: k, x, z, s, rot }); L.trees = L.trees.filter(t => t.col || Math.hypot(t.x - x, t.z - z) > RQ + 0.8); if (d < WALK3 + 1) col.addCircle(x, z, RQ, 'eis'); n++; }   // außerhalb des Tals weichen die Bäume dem Eis
  for (let i = 0, n = 0; i < 200 && n < 2; i++) { const sg = pick(segs), t = rnd(0.3, 0.7), x = sg[0] + (sg[2] - sg[0]) * t, z = sg[1] + (sg[3] - sg[1]) * t; if (dist({ x, z }, L.start) < 30 || Math.hypot(x - cx, z - cz) < C.P + 25 || inCrev(x, z, 8) || sites.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 8) || L.spires.some(q => Math.hypot(q.x - x, q.z - z) < 12)) continue;
    const rot = Math.atan2(sg[2] - sg[0], sg[3] - sg[1]) + Math.PI / 2; if ([-1, 1].some(sd => { const fx = x + Math.cos(rot) * sd * 4.2, fz = z - Math.sin(rot) * sd * 4.2; return !freeAt(fx, fz, 1.9) || pathDist(fx, fz) < 2.6; })) continue; S('RF_Eisbogen', x, z, rot, 1, -0.15); for (const sd of [-1, 1]) col.addCircle(x + Math.cos(rot) * sd * 4.2, z - Math.sin(rot) * sd * 4.2, 1.3, 'eis'); L.spires.push({ n: 'arch', x, z, s: 1, rot, skip: 1 }); n++; }
  // Neigung des Geländes (1 = 45 Grad). Am Steilhang stünden Schneewehen hochkant und Halme waagerecht aus der Wand
  const steil = (x, z, e = 0.8) => Math.hypot(heightAt(x + e, z) - heightAt(x - e, z), heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e), HANG = { RF_Schneewehe: 0.26, RF_Schneehaufen: 0.36, RF_Busch: 0.9, RF_Eisbrocken: 0.7 };
  // Kleinzeug: bereiftes Gras, Büsche, Farne, Frostbeeren, Schneehaufen und -wehen, Leuchtpilze und Eisblumen (an Kristallen und im Wald)
  const UMK = { RF_Busch: 0.95, RF_Schneewehe: 0.9, RF_Schneehaufen: 0.8, RF_Eisbrocken: 0.8, RF_Frostbeeren: 0.6 };
  const SMALL = ['RF_Schneegras', 'RF_Schneegras', 'RF_Schneegras', 'RF_Schneegras', 'RF_Schneegras', 'RF_Busch', 'RF_Frostfarn', 'RF_Frostbeeren', 'RF_Schneehaufen', 'RF_Schneewehe', 'RF_Eisbrocken', 'RF_Schneehaufen', 'RF_Busch', 'RF_Schneegras', 'RF_Eisbrocken', 'RF_Frostfarn', 'RF_Schneegras', 'RF_Schneewehe', 'RF_Schneegras', 'RF_Busch'];
  for (let i = 0, n = 0; i < 3000 && n < 230; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK3 - 2), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, -0.4)) continue; const nm = SMALL[Math.floor(r() * SMALL.length)]; if (!freeAt(x, z, UMK[nm] || 0.45)) continue; L.small.push({ n: nm, x, z, rot: r() * 6.283, s: (nm === 'RF_Schneewehe' ? 0.8 : 0.7) + r() * 0.5 }); n++; }
  for (const c of L.crystals) for (let k = 0; k < 3; k++) { const a = r() * 6.283, d = c.rad + 0.6 + r() * 1.2, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (!freeAt(x, z, 0.5)) continue; L.small.push({ n: k ? 'RF_Leuchtpilze' : 'RF_Eisblume', x, z, rot: r() * 6, s: 0.8 + r() * 0.5, glow: 1 }); }
  for (let i = 0, n = 0; i < 600 && n < 26; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK3 - 4), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 0.3) || forest(x, z) < 0.45 || !freeAt(x, z, 0.5)) continue; L.small.push({ n: r() < 0.5 ? 'RF_Leuchtpilze' : 'RF_Eisblume', x, z, rot: r() * 6, s: 0.8 + r() * 0.5, glow: 1 }); n++; }
  for (let i = 0, n = 0; i < 900 && n < 16; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK3 - 4), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 1.2) || forest(x, z) < 0.3) continue; const log = r() >= 0.55, rot = r() * 6, s = log ? 0.9 + r() * 0.2 : 0.9 + r() * 0.4, ux = Math.cos(rot), uz = -Math.sin(rot);
    if (log ? [-2.2, -1.1, 0, 1.1, 2.2].some(q => !freeAt(x + ux * q * s, z + uz * q * s, 1.6)) : !freeAt(x, z, 1.9)) continue;   // auch die unteren Zweige der Tannen bleiben frei
    if (steil(x, z) > (log ? 0.55 : 0.8)) continue;
    if (log) S('RF_Baumstamm', x, z, rot, s, -0.1, 0, 'ding', { seg: [2.2, 0.45] }); else S('RF_Stumpf', x, z, rot, s, -0.05, 0.6); n++; }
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
  for (let i = 0; i < 80 && L.ambush.length < 3; i++) { const sg = pick(segs), t = r(), x = sg[0] + (sg[2] - sg[0]) * t, z = sg[1] + (sg[3] - sg[1]) * t; if (dist({ x, z }, L.start) < 40 || Math.hypot(x - cx, z - cz) < C.P + 20 || L.ambush.some(q => Math.hypot(q.x - x, q.z - z) < 40) || sites.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 10)) continue;
    L.ambush.push({ id: 'amb' + L.ambush.length, x, z, r: 7, mobs: r() < 0.6 ? ['frostwolf', 'frostwolf', 'frostwolf'] : ['schneegeist', 'schneegeist', 'frostwolf'] }); }
  for (let i = 0, n = 0; i < 200 && n < 7; i++) { const a = r() * 6.283, d = rnd(15, WALK3 - 10), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 3)) continue; L.critters.push({ k: n % 3 === 2 ? 'stag' : 'polarfuchs', x, z }); n++; }
  // Versteckte Truhe im Wald
  for (let i = 0; i < 300; i++) { const a = r() * 6.283, d = rnd(30, WALK3 - 12), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 1.5) || forest(x, z) < 0.5) continue; chest('c_wald', x, z, r() * 6); break; }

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

  L.fog = { x: cx, z: cz, r0: 220, r1: C.r - 1 };
  L.bossSpot = { x: cx, z: cz };   // Ziel auf der Holo-Karte
  L.walkAt = undefined;
  L.chestKit = 'RF_Truhe';   // Truhen aus dem Raureif-Paket (Deckel klappt auf)
  // Gipfel (Nordlicht) krönen die Bergkette rundum, zur Talmitte gewandt
  L.peaks = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + r() * 0.35, d = R3 + 27 + r() * 6, x = Math.cos(a) * d, z = Math.sin(a) * d; L.peaks.push({ x, z, rot: Math.atan2(-x, -z) + (r() - 0.5) * 0.3, s: 1.1 + r() * 0.45 }); }
  passeAn(L);   // Hindernisse auf die sichtbare Form bringen (ganz zum Schluss, das Verteilen rechnet mit den einfachen Kreisen)
  return L;
}
