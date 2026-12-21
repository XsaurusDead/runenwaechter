// Ebene 3 – Das Frostschloss: Zufallskarte als reine Daten (ohne Grafik). Gleicher Seed = gleiche Karte auf jedem Gerät.
// Ein Gletschertal, rundum Berge. Im Süden der Start, im Norden auf einem Plateau das Schloss aus Eis mit großer Freitreppe.
// Drei Frostsiegel im Tal halten das Schlosstor versiegelt. Dazwischen zufällig verteilte Orte: zugefrorener See mit dünnem
// Eis, Eishöhle, Kristallgarten, verschneite Ruine, Expeditionslager, heiße Quellen, Eisgeysire, Riesengerippe, Steinkreis,
// dazu eine Gletscherspalte mit Eisbrücken. Simulation und Darstellung bauen beide auf diesem Layout auf.
import { makeRng } from './rng.js';
import { pickVariant } from './variant.js';
import { Colliders } from './collide.js';

export const R3 = 124;                 // Rand des Tals (dahinter steigen die Berge an)
export const WALK3 = R3 - 9;           // begehbarer Radius
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp01 = (v) => Math.max(0, Math.min(1, v));
// Abstand zu einer Strecke und Lage darauf (t = 0..1)
function seg(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = clamp01(((x - ax) * dx + (z - az) * dz) / l2); return [Math.hypot(ax + dx * t - x, az + dz * t - z), t]; }

export function makeLayout3(seed = 4711) {
  const r = makeRng((seed ^ 0x1ce3a5) >>> 0), rnd = (a, b) => a + r() * (b - a), pick = (a) => a[Math.floor(r() * a.length)];
  const VAR = pickVariant(3, seed) || { id: 'frosttag', name: 'Frosttag' };
  const L = { name: 'Das Frostschloss', level: 3, variant: VAR.id, variantName: VAR.name, seed, R: R3, reward: 160 };
  const col = L.col = new Colliders(8, R3 + 12);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  // ---------------------------------------------------------------- Schloss im Norden, Start im Süden
  const cx = rnd(-12, 12), cz = -80 + rnd(-4, 3);
  const C = L.castle = { x: cx, z: cz, r: 17, P: 27, h: 7.5 };   // Hofradius, Plateauradius, Plateauhöhe
  C.stairs = { x: cx, z0: cz + C.P - 0.6, z1: cz + C.P + 14, w: 8.4 };   // Oberkante, Unterkante, Breite
  C.gate = { x: cx, z: cz + C.r + 1.4, w: 4.6 };
  C.keep = { x: cx, z: cz - C.r - 6.5, r: 6.5 };
  L.start = { x: rnd(-16, 16), z: 102 };
  L.start.yaw = Math.atan2(L.start.x - cx, L.start.z - cz);
  L.exit = { x: cx, z: cz + 2 };                 // Portal nach dem Boss (Hofmitte)
  L.boss = { key: 'koloss', x: cx, z: cz - 6 };
  L.throne = { x: cx, z: cz - C.r + 3.2 };

  // ---------------------------------------------------------------- Gelände
  const W = []; for (let i = 0; i < 7; i++) W.push([rnd(0.012, 0.045), rnd(0, 6.28), rnd(0.012, 0.045), rnd(0, 6.28), rnd(0.5, 1.4)]);
  const ridge = rnd(0, 6.28);
  const hills = (x, z) => { let h = 0; for (const [fx, px, fz, pz, a] of W) h += Math.sin(x * fx + px) * Math.cos(z * fz + pz) * a; return h * 0.9; };
  // See (zugefroren, eben, etwas tiefer) – irgendwo in der Mitte des Tals
  const lake = L.lake = (() => { for (let i = 0; i < 80; i++) { const p = { x: rnd(-60, 60), z: rnd(-25, 55), r: rnd(11, 15) }; if (Math.hypot(p.x - L.start.x, p.z - L.start.z) > 40 && Math.abs(p.x - (L.start.x + cx) / 2) > 14) return p; } return { x: -45, z: 20, r: 12 }; })();
  lake.y = -0.75;
  // Gletscherspalte: ein langer Riss quer durchs Tal zwischen Start und Schloss, mit Eisbrücken
  const crev = L.crevasse = (() => { const zc = rnd(-28, -8), a = rnd(-0.35, 0.35), len = rnd(70, 95), x0 = rnd(-25, 25), hx = Math.cos(a) * len / 2, hz = Math.sin(a) * len / 2; return { ax: x0 - hx, az: zc - hz, bx: x0 + hx, bz: zc + hz, w: 3.0, len, bridges: [] }; })();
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
  const heightAt = (x, z) => {
    let h = baseH(x, z);
    const dc = Math.hypot(x - cx, z - cz);
    h += (C.h - h) * sm(C.P + 7, C.P + 0.3, dc);
    const S = C.stairs, ax = Math.abs(x - S.x);
    if (ax < S.w / 2 + 2.5 && z > S.z0 - 0.5 && z < S.z1 + 3) { const t = clamp01((z - S.z0) / (S.z1 - S.z0)), hs = C.h + (S.y1 - C.h) * t, k = 1 - sm(S.w / 2, S.w / 2 + 2.5, ax); h += (hs - h) * k; }
    const [cd, ct] = seg(x, z, crev.ax, crev.az, crev.bx, crev.bz);
    if (ct > 0.001 && ct < 0.999 && cd < crev.w / 2 + 1.4 && !crev.bridges.some(b => Math.abs(ct - b) * crev.len < 1.9)) h -= (1 - sm(crev.w / 2 - 0.4, crev.w / 2 + 1.4, cd)) * 11 * sm(0, 0.04, Math.min(ct, 1 - ct));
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
  const free = (x, z, rad) => Math.hypot(x, z) < WALK3 - rad - 4 && Math.hypot(x - cx, z - cz) > C.P + 14 + rad && Math.hypot(x - lake.x, z - lake.z) > lake.r + 6 + rad && !inCrev(x, z, rad + 4) && dist({ x, z }, L.start) > 26 + rad && sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + rad + 6);
  const spot = (rad, area) => { for (let i = 0; i < 400; i++) { const p = area(); if (free(p.x, p.z, rad)) return p; } return null; };
  L.seals = [];
  const sealAreas = [() => ({ x: rnd(-92, -55), z: rnd(-35, 35) }), () => ({ x: rnd(55, 92), z: rnd(-35, 35) }), r() < 0.5 ? () => ({ x: rnd(-75, -35), z: rnd(45, 80) }) : () => ({ x: rnd(35, 75), z: rnd(45, 80) })];
  for (const area of sealAreas) { const p = spot(9, area) || spot(9, () => ({ x: rnd(-90, 90), z: rnd(-50, 85) })); if (!p) continue; const s = { id: 'siegel' + L.seals.length, x: p.x, z: p.z, r: 9 }; s.rot = Math.atan2(cx - s.x, cz - s.z); L.seals.push(s); sites.push(s); col.addCircle(s.x, s.z, 0.95, 'siegel'); }
  // Wege zu den Siegeln: vom nächsten Punkt des Hauptwegs
  const nearMain = (p) => { let best = main[0], bd = 1e9; for (const q of main.slice(0, 4)) { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < bd) { bd = d; best = q; } } return best; };
  for (const s of L.seals) { const a = nearMain(s), mx = (a[0] + s.x) / 2 + rnd(-8, 8), mz = (a[1] + s.z) / 2 + rnd(-8, 8); addPath([a, [mx, mz], [s.x + (a[0] - s.x) * 0.12, s.z + (a[1] - s.z) * 0.12]]); const u = cross(a[0], a[1], mx, mz) ?? cross(mx, mz, s.x, s.z); if (u != null && !crev.bridges.some(b => Math.abs(b - u) * crev.len < 8)) crev.bridges.push(u); }

  // ---------------------------------------------------------------- Orte (zufällige Auswahl)
  L.pois = []; L.chests = []; L.camps = []; L.ambush = []; L.critters = []; L.statics = []; L.trees = []; L.rocks = []; L.small = []; L.crystals = []; L.spires = [];
  L.thin = []; L.springs = []; L.fires = []; L.geysers = []; L.drops = []; L.tents = [];
  const S = (n, x, z, rot = 0, s = 1, dy = 0, cr = 0, tag = 'ding') => { L.statics.push({ n, x, z, rot, s, dy }); if (cr) col.addCircle(x, z, cr, tag); };
  const chest = (id, x, z, rot) => { L.chests.push({ id, x, z, rot }); col.addCircle(x, z, 0.45, 'chest'); };
  const camp = (id, x, z, mobs, o = {}) => L.camps.push({ id, x, z, mobs, ...o });
  const frame = (o) => { const c = Math.cos(o.rot), s = Math.sin(o.rot); o.toW = (lx, lz) => [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; return o; };
  const POOL = r.shuffle(['hoehle', 'kristalle', 'ruine', 'lager', 'quelle', 'geysire', 'riese', 'steinkreis']);
  const RAD = { hoehle: 11, kristalle: 10, ruine: 10, lager: 9, quelle: 8, geysire: 9, riese: 10, steinkreis: 9 };
  for (const k of POOL) {
    if (L.pois.length >= 6) break;
    const p = spot(RAD[k], () => ({ x: rnd(-WALK3 + 14, WALK3 - 14), z: rnd(-WALK3 + 30, WALK3 - 14) })); if (!p) continue;
    const o = frame({ k, x: p.x, z: p.z, r: RAD[k], rot: r() * 6.283 }); L.pois.push(o); sites.push(o);
    const n = L.pois.length;
    if (k === 'hoehle') {
      // Eishöhle: ein Tunnel aus Eis (lokal längs z), innen Kristalle, Eiszapfen, die herabfallen, und eine Truhe am Ende
      o.len = 15; o.wIn = 4.2;
      for (const sd of [-1, 1]) { const [ax, az] = o.toW(sd * (o.wIn / 2 + 0.3), -o.len / 2), [bx, bz] = o.toW(sd * (o.wIn / 2 + 0.3), o.len / 2); col.addSeg(ax, az, bx, bz, 0.35, 'wall'); }
      { const [ax, az] = o.toW(-o.wIn / 2, -o.len / 2 - 0.2), [bx, bz] = o.toW(o.wIn / 2, -o.len / 2 - 0.2); col.addSeg(ax, az, bx, bz, 0.35, 'wall'); }   // hinten geschlossen
      const [chx, chz] = o.toW(0, -o.len / 2 + 1.6); chest('c_hoehle', chx, chz, o.rot + Math.PI);
      for (const t of [-3.5, 1.5]) { const [x, z] = o.toW((r() - 0.5) * 1.2, t); L.drops.push({ id: 'zapfen' + L.drops.length, x, z, y: 4.3, s: 0.9 + r() * 0.4 }); }
      camp('l3_hoehle', ...o.toW(0, o.len / 2 + 4), ['eisskorpion', 'eisskorpion']);
      o.mouth = o.toW(0, o.len / 2 + 1.5);
    } else if (k === 'kristalle') {
      // Kristallgarten: große, leuchtende Eiskristalle
      for (let i = 0; i < 11; i++) { const a = r() * 6.283, d = 2.5 + Math.sqrt(r()) * 7, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, s = 1.0 + r() * 1.6; if (L.crystals.some(c => Math.hypot(c.x - x, c.z - z) < c.s * 0.9 + s * 0.9)) continue; L.crystals.push({ x, z, s, rot: r() * 6.283, c: r() < 0.25 ? 1 : 0 }); col.addCircle(x, z, 0.55 * s, 'kristall'); }
      chest('c_kristall', ...o.toW(0, 0), r() * 6);
      camp('l3_kristall', o.x, o.z, ['eisskorpion', 'frostlaterne', 'eisskorpion']);
    } else if (k === 'ruine') {
      // Verschneite Wachtruine: Mauerreste, Säulen, ein Torbogen
      const walls = [[-4, -4, 4, -4], [-4, -4, -4, 1.5], [4, -4, 4, 0]];
      for (const [ax, az, bx, bz] of walls) { const [x0, z0] = o.toW(ax, az), [x1, z1] = o.toW(bx, bz); col.addSeg(x0, z0, x1, z1, 0.45, 'wall'); }
      o.walls = walls;
      for (const [lx, lz] of [[-4, 4], [4, 4]]) { const [x, z] = o.toW(lx, lz); S('ColumnRound', x, z, o.rot, 1, -0.1, 0.55); }
      chest('c_ruine', ...o.toW(0, -2.6), o.rot);
      camp('l3_ruine', ...o.toW(0, 1), ['frostritter', 'frostwolf', 'frostwolf']);
    } else if (k === 'lager') {
      // Verlassenes Expeditionslager: Zelte, Lagerfeuer (wärmt und heilt), Kisten, ein Schlitten
      for (const [lx, lz, rot] of [[-3.6, -2.2, 0.6], [3.4, -2.6, -0.5], [0.4, -5.4, 0]]) { const [x, z] = o.toW(lx, lz); L.tents.push({ x, z, rot: o.rot + rot }); col.addCircle(x, z, 1.4, 'zelt'); }
      L.fires.push({ x: o.x, z: o.z, r: 3.6 }); col.addCircle(o.x, o.z, 0.55, 'feuer');
      S('CrateWooden', ...o.toW(-4.6, 1.6), o.rot + 0.3, 1, 0, 0.5); S('Barrel', ...o.toW(-5.2, 0.4), 0, 1, 0, 0.42); S('PropWagon', ...o.toW(4.8, 2.2), o.rot + 1.2, 0.8, 0, 1.2);
      chest('c_lager', ...o.toW(0.4, -3.2), o.rot);
      camp('l3_lager', ...o.toW(0, 6), ['frostwolf', 'frostwolf', 'frostwolf']);
    } else if (k === 'quelle') {
      // Heiße Quellen: dampfende Becken mitten im Schnee – wer drinsteht, wird geheilt
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(), d = i ? 3.6 : 0, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d; L.springs.push({ x, z, r: i ? 1.7 : 2.4 }); }
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + r() * 0.4, d = 6.2 + r() * 0.8; L.rocks.push({ n: pick(['RW_Crag', 'RW_Slate', 'RW_Flint']), x: o.x + Math.cos(a) * d, z: o.z + Math.sin(a) * d, rot: r() * 6, s: 0.6 + r() * 0.4 }); }
    } else if (k === 'geysire') {
      // Eisgeysire: brodeln, dann schießt eine Säule aus Frost hoch (verletzt und bremst, wer daraufsteht)
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + r() * 0.6, d = 2.5 + r() * 4.5; L.geysers.push({ id: 'gey' + L.geysers.length, x: o.x + Math.cos(a) * d, z: o.z + Math.sin(a) * d, per: 6 + r() * 4, ph: r() * 10 }); }
      chest('c_geysir', o.x, o.z, r() * 6);
      camp('l3_geysir', o.x, o.z, ['schneegeist', 'schneegeist', 'frostlaterne']);
    } else if (k === 'riese') {
      // Gerippe eines Frostriesen: riesige Rippen und ein Schädel, darunter eine Truhe
      o.bones = [['GK_Rippen', 0, 0, 0, 2.6], ['GK_Schaedel', 0, -6.4, 0.3, 2.4], ['GK_Rippen', 2.2, 3.4, 0.6, 1.9]];
      for (const [, lx, lz, , s] of o.bones) { const [x, z] = o.toW(lx, lz); col.addCircle(x, z, 0.9 * s, 'knochen'); }
      chest('c_riese', ...o.toW(-2.8, -1.4), o.rot + 1);
      camp('l3_riese', o.x, o.z, ['frostwolf', 'frostwolf', 'frostritter']);
    } else if (k === 'steinkreis') {
      // Steinkreis mit leuchtenden Runen, in der Mitte eine Truhe
      o.stones = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + o.rot, x = o.x + Math.cos(a) * 6.3, z = o.z + Math.sin(a) * 6.3; o.stones.push({ x, z, rot: -a, s: 0.9 + r() * 0.3 }); col.addCircle(x, z, 0.7, 'menhir'); }
      chest('c_kreis', o.x, o.z, r() * 6);
      camp('l3_kreis', o.x, o.z, ['schneegeist', 'schneegeist', 'schneegeist']);
    }
    // kleiner Pfad vom Hauptweg zum Ort
    const a = nearMain(o); if (Math.hypot(a[0] - o.x, a[1] - o.z) < 75) { const ex = o.mouth ? o.mouth[0] : o.x + (a[0] - o.x) / Math.hypot(a[0] - o.x, a[1] - o.z) * (o.r - 2), ez = o.mouth ? o.mouth[1] : o.z + (a[1] - o.z) / Math.hypot(a[0] - o.x, a[1] - o.z) * (o.r - 2); addPath([a, [(a[0] + ex) / 2 + rnd(-5, 5), (a[1] + ez) / 2 + rnd(-5, 5)], [ex, ez]]); }
  }
  // Dünnes Eis auf dem See: bricht, wer darauf tritt
  for (let i = 0; i < 40 && L.thin.length < 5; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (lake.r - 2.6), x = lake.x + Math.cos(a) * d, z = lake.z + Math.sin(a) * d, rr = 1.2 + r() * 0.7; if (L.thin.some(t => Math.hypot(t.x - x, t.z - z) < t.r + rr + 1.2)) continue; L.thin.push({ id: 'eis' + L.thin.length, x, z, r: rr }); }
  // Eisschollen und ein Eisfischer-Loch am Ufer
  L.floes = []; for (let i = 0; i < 6; i++) { const a = r() * 6.283, d = lake.r - 1.2 - r() * 2; L.floes.push({ x: lake.x + Math.cos(a) * d, z: lake.z + Math.sin(a) * d, rot: r() * 6, s: 0.8 + r() * 0.6 }); }

  // ---------------------------------------------------------------- Schloss: Kollision
  // Hofmauer (Ring mit Tor im Süden), Torsperre aus Eis, Bergfried, Brüstung am Plateaurand (offen an der Treppe), Klippenfuß
  const N = 14, wallR = C.r + 1.4;
  for (let i = 0; i < N; i++) {
    const a0 = i / N * 6.283 + Math.PI / 2, a1 = (i + 1) / N * 6.283 + Math.PI / 2;   // Winkel 0 = +x; Tor bei +z (a = π/2)
    const p0 = [cx + Math.cos(a0) * wallR, cz + Math.sin(a0) * wallR], p1 = [cx + Math.cos(a1) * wallR, cz + Math.sin(a1) * wallR];
    // Segment 0 beginnt am Tor und läuft nach -x, das letzte endet von +x her am Tor
    if (i === 0) { const gx = C.gate.w / 2 + 0.4; col.addSeg(cx - gx, cz + wallR * 0.99, p1[0], p1[1], 0.7, 'wall'); continue; }
    if (i === N - 1) { const gx = C.gate.w / 2 + 0.4; col.addSeg(p0[0], p0[1], cx + gx, cz + wallR * 0.99, 0.7, 'wall'); continue; }
    col.addSeg(p0[0], p0[1], p1[0], p1[1], 0.7, 'wall');
  }
  C.wallR = wallR; C.N = N;
  L.gateCol = col.addSeg(cx - C.gate.w / 2 - 0.3, C.gate.z, cx + C.gate.w / 2 + 0.3, C.gate.z, 0.45, 'frosttor');
  col.addCircle(C.keep.x, C.keep.z, C.keep.r, 'wall');
  col.addSeg(cx - 6.6, C.keep.z + 7.9, cx + 6.6, C.keep.z + 7.9, 0.35, 'wall');   // Vorderseite des Verbindungsbaus hinter dem Thron
  col.addCircle(L.throne.x, L.throne.z, 1.3, 'thron');
  // Säulen im Hof (Deckung im Bosskampf)
  C.pillars = []; for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + Math.PI / 4, x = cx + Math.cos(a) * 9.5, z = cz + Math.sin(a) * 9.5; C.pillars.push({ x, z }); col.addCircle(x, z, 0.95, 'saeule'); }
  // Brüstung am Plateaurand und Klippenfuß: ganz herum, nur an der Treppe offen
  const ring = (rad, rr, gapHalf) => { const M = 40; for (let i = 0; i < M; i++) { const a0 = i / M * 6.283, a1 = (i + 1) / M * 6.283, m = (a0 + a1) / 2, gx = Math.abs(Math.cos(m) * rad); if (Math.sin(m) > 0 && gx < gapHalf) continue; col.addSeg(cx + Math.cos(a0) * rad, cz + Math.sin(a0) * rad, cx + Math.cos(a1) * rad, cz + Math.sin(a1) * rad, rr, 'wall'); } };
  ring(C.P - 0.4, 0.3, C.stairs.w / 2 + 0.2); ring(C.P + 7.2, 0.6, C.stairs.w / 2 + 2.6);
  // Treppengeländer
  for (const sd of [-1, 1]) col.addSeg(cx + sd * (C.stairs.w / 2 + 0.25), C.stairs.z0 - 0.4, cx + sd * (C.stairs.w / 2 + 0.25), C.stairs.z1 + 0.4, 0.3, 'wall');
  C.lamps = []; for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const z = C.stairs.z0 + 1.5 + i * (C.stairs.z1 - C.stairs.z0 - 2.5) / 2; C.lamps.push({ x: cx + sd * (C.stairs.w / 2 + 0.25), z }); }
  for (const sd of [-1, 1]) C.lamps.push({ x: cx + sd * (C.gate.w / 2 + 3.2), z: cz + C.P - 2.6 }, { x: cx + sd * (C.stairs.w / 2 + 1.6), z: C.stairs.z1 + 1.8 });

  // ---------------------------------------------------------------- Gletscherspalte: Ränder sperren, Brücken mit Geländer
  { const dx = crev.bx - crev.ax, dz = crev.bz - crev.az, nx = -dz / crev.len, nz = dx / crev.len, ux = dx / crev.len, uz = dz / crev.len;
    const cuts = [...crev.bridges.map(b => [b * crev.len - 1.9, b * crev.len + 1.9])].sort((a, b) => a[0] - b[0]);
    for (const sd of [-1, 1]) { let t0 = 0; for (const [c0, c1] of [...cuts, [crev.len, crev.len]]) { if (c0 - t0 > 0.3) col.addSeg(crev.ax + ux * t0 + nx * sd * (crev.w / 2 + 0.1), crev.az + uz * t0 + nz * sd * (crev.w / 2 + 0.1), crev.ax + ux * c0 + nx * sd * (crev.w / 2 + 0.1), crev.az + uz * c0 + nz * sd * (crev.w / 2 + 0.1), 0.25, 'spalte'); t0 = c1; } }
    for (const b of crev.bridges) { const t = b * crev.len; for (const sd of [-1, 1]) col.addSeg(crev.ax + ux * (t + sd * 1.7) - nx * (crev.w / 2 + 0.6), crev.az + uz * (t + sd * 1.7) - nz * (crev.w / 2 + 0.6), crev.ax + ux * (t + sd * 1.7) + nx * (crev.w / 2 + 0.6), crev.az + uz * (t + sd * 1.7) + nz * (crev.w / 2 + 0.6), 0.2, 'gelaender'); }
    // Enden der Spalte: kurze Querriegel, damit niemand um die Ecke hineinläuft
    for (const [px, pz] of [[crev.ax, crev.az], [crev.bx, crev.bz]]) col.addSeg(px - nx * (crev.w / 2 + 0.1), pz - nz * (crev.w / 2 + 0.1), px + nx * (crev.w / 2 + 0.1), pz + nz * (crev.w / 2 + 0.1), 0.25, 'spalte');
    crev.nx = nx; crev.nz = nz; crev.ux = ux; crev.uz = uz; }

  // ---------------------------------------------------------------- Bewuchs und Felsen
  // Wälder als Flecken (eigene Dichtekarte), dazwischen offene Schneefelder
  const F = []; for (let i = 0; i < 5; i++) F.push([rnd(0.02, 0.05), rnd(0, 6.28), rnd(0.02, 0.05), rnd(0, 6.28)]);
  const forest = (x, z) => { let v = 0; for (const [fx, px, fz, pz] of F) v += Math.sin(x * fx + px) * Math.sin(z * fz + pz); return clamp01(v / 2.2 + 0.18 + sm(R3 - 40, R3 - 14, Math.hypot(x, z)) * 0.6); };
  L.forest = forest;
  const clear = (x, z, pad) => pathDist(x, z) > 2.6 + pad && Math.hypot(x - cx, z - cz) > C.P + 9 + pad && !(Math.abs(x - cx) < C.stairs.w && z > C.stairs.z0 && z < C.stairs.z1 + 8) && Math.hypot(x - lake.x, z - lake.z) > lake.r + 2 + pad && !inCrev(x, z, 2 + pad) && Math.hypot(x - L.start.x, z - L.start.z) > 7 + pad && sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + pad) && Math.hypot(x, z) < WALK3 + 6;
  const TREES = ['RW_Pine', 'RW_Pine', 'RW_Pine', 'RW_Pine', 'Pine_1', 'Pine_3', 'Pine_5', 'Pine_3', 'RW_Dead', 'DeadTree_1'];
  for (let i = 0, n = 0; i < 6000 && n < 300; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * (R3 + 4), x = Math.cos(a) * d, z = Math.sin(a) * d, f = forest(x, z);
    if (r() > f * f * 1.4 || !clear(x, z, 0.6)) continue;
    if (L.trees.some(t => Math.abs(t.x - x) < 2.6 && Math.abs(t.z - z) < 2.6)) continue;
    const name = d > WALK3 ? pick(['RW_Pine', 'Pine_1', 'Pine_3']) : TREES[Math.floor(r() * TREES.length)], s = name.startsWith('RW_') ? 0.85 + r() * 0.5 : 0.9 + r() * 0.5;
    L.trees.push({ n: name, x, z, rot: r() * 6.283, s }); if (d < WALK3 + 1) col.addCircle(x, z, 0.32 * s, 'tree'); n++;
  }
  for (let i = 0, n = 0; i < 2000 && n < 70; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK3 - 2), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 1.2) || L.trees.some(t => Math.hypot(t.x - x, t.z - z) < 2.2)) continue;
    const s = 0.5 + r() * 0.9; L.rocks.push({ n: pick(['RW_Crag', 'RW_Flint', 'RW_Slate', 'RW_Moss', 'Rock_Big_1', 'Rock_Medium_2']), x, z, rot: r() * 6.283, s }); col.addCircle(x, z, 0.75 * s, 'rock'); n++; }
  // Eisnadeln: hohe, schräge Eisspitzen als Landmarken (am Talrand dicht, im Tal vereinzelt)
  for (let i = 0, n = 0; i < 1500 && n < 46; i++) { const a = r() * 6.283, d = n < 30 ? rnd(WALK3 - 6, R3 + 10) : Math.sqrt(r()) * (WALK3 - 10), x = Math.cos(a) * d, z = Math.sin(a) * d; if (d < WALK3 - 6 && !clear(x, z, 2)) continue; if (L.spires.some(q => Math.hypot(q.x - x, q.z - z) < 7)) continue;
    const h = d > WALK3 ? rnd(7, 16) : rnd(3.5, 8); L.spires.push({ x, z, h, w: h * rnd(0.16, 0.24), tilt: rnd(-0.25, 0.25), rot: r() * 6.283, n: 2 + Math.floor(r() * 3) }); if (d < WALK3 + 1) col.addCircle(x, z, h * 0.12, 'eis'); n++; }
  // Kleinzeug: Schneebüschel, Leuchtblumen (an Kristallen und Quellen), Baumstümpfe
  for (let i = 0, n = 0; i < 3000 && n < 220; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK3 - 2), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, -0.4)) continue; L.small.push({ n: r() < 0.7 ? 'RW_Grass' : 'RW_Fescue', x, z, rot: r() * 6.283, s: 0.5 + r() * 0.5 }); n++; }
  for (const c of L.crystals) for (let k = 0; k < 3; k++) { const a = r() * 6.283, d = c.s * 0.9 + r() * 1.2; L.small.push({ n: 'EL_Leuchtpilz', x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d, rot: r() * 6, s: 0.6 + r() * 0.5, glow: 1 }); }
  for (let i = 0, n = 0; i < 400 && n < 14; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK3 - 4), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 0.5) || forest(x, z) < 0.3) continue; S('RW_Stump', x, z, r() * 6, 0.9 + r() * 0.4, 0, 0.45); n++; }
  // Laternen am Hauptweg (alle ~22 m), warm leuchtend
  L.lanterns = [];
  for (let i = 0; i < main.length - 2; i++) { const [ax, az] = main[i], [bx, bz] = main[i + 1], len = Math.hypot(bx - ax, bz - az); for (let t = 10; t < len - 6; t += 20 + r() * 6) { const ux = (bx - ax) / len, uz = (bz - az) / len, sd = r() < 0.5 ? -1 : 1, x = ax + ux * t - uz * 2.6 * sd, z = az + uz * t + ux * 2.6 * sd; if (inCrev(x, z, 1.5) || Math.hypot(x - lake.x, z - lake.z) < lake.r + 1) continue; L.lanterns.push({ x, z, rot: Math.atan2(-uz * sd, ux * sd) }); col.addCircle(x, z, 0.2, 'lantern'); } }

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
  L.bossChest = { id: 'c_boss', x: cx - 5, z: cz - C.r + 4.5, rot: 0.6 }; col.addCircle(L.bossChest.x, L.bossChest.z, 0.45, 'chest');

  L.fog = { x: cx, z: cz, r0: 210, r1: 16 };
  L.bossSpot = { x: cx, z: cz };   // Ziel auf der Holo-Karte
  L.walkAt = undefined;
  return L;
}
