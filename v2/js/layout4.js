// Ebene 4 – Die versunkene Wüste: Zufallskarte als reine Daten (ohne Grafik). Gleicher Seed = gleiche Karte auf jedem Gerät.
// Eine riesige Höhle tief unter der Erde, darin ein Meer aus Sand: Dünen, eine Oase, Ruinen und begehbare Pyramiden. Im Süden
// kommt man durch den rot glühenden Durchgang aus der Mine an, im Norden steht die große Pyramide. Ihr Tor öffnet sich erst,
// wenn die drei Sonnensteine aus den kleineren Pyramiden erweckt sind. In ihrer Halle wartet der Boss; ist er besiegt, bricht
// der Boden der Halle ein – unten glüht das rote Portal in die Hölle (Ebene 5).
// Platz für große Bausteine: Höhlendecke 30–62 m hoch, Pyramiden bis 40 m, viel Abstand zwischen den Orten.
import { makeRng } from './rng.js';
import { pickVariant } from './variant.js';
import { Colliders } from './collide.js';

export const R4 = 132;                 // Rand der Höhle (dahinter steigt die Felswand bis zur Decke)
export const WALK4 = R4 - 10;          // begehbarer Radius
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp01 = (v) => Math.max(0, Math.min(1, v));
function seg(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = clamp01(((x - ax) * dx + (z - az) * dz) / l2); return [Math.hypot(ax + dx * t - x, az + dz * t - z), t]; }
// Höhe der Höhlendecke über (x, z): in der Mitte am höchsten
export const ceilAt = (x, z) => 62 - Math.pow(Math.min(1.2, Math.hypot(x, z) / R4), 2) * 30;

export function makeLayout4(seed = 9101) {
  const r = makeRng((seed ^ 0x5a3d17) >>> 0), rnd = (a, b) => a + r() * (b - a), pick = (a) => a[Math.floor(r() * a.length)];
  const VAR = pickVariant(4, seed) || { id: 'sonnengrotte', name: 'Sonnengrotte' };
  const L = { name: 'Die versunkene Wüste', level: 4, variant: VAR.id, variantName: VAR.name, seed, R: R4, reward: 180, ceilAt };
  const col = L.col = new Colliders(8, R4 + 12);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const frame = (o) => { const c = Math.cos(o.rot), s = Math.sin(o.rot); o.toW = (lx, lz) => [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; o.toL = (x, z) => { const dx = x - o.x, dz = z - o.z; return [dx * c - dz * s, dx * s + dz * c]; }; return o; };

  // ---------------------------------------------------------------- Große Pyramide im Norden, Ankunft im Süden
  const gx = rnd(-14, 14), gz = -74 + rnd(-4, 3);
  const G = L.great = frame({ id: 'gross', x: gx, z: gz, rot: 0, S: 60, H: 40, door: 4.2, kind: 'gross' });
  G.hi = G.S / 2 - 4;                                   // halbe Breite der Halle innen
  G.hole = { x: gx, z: gz - 4, r: 4.6 };                // hier bricht der Boden ein
  L.start = { x: rnd(-14, 14), z: 104 }; L.start.yaw = Math.atan2(L.start.x - gx, L.start.z - gz);
  L.arrival = { x: L.start.x + Math.sin(L.start.yaw) * 3.4, z: L.start.z + Math.cos(L.start.yaw) * 3.4, rot: L.start.yaw };   // rot glühender Durchgang aus der Mine
  L.boss = { key: 'skarabaeus', x: gx, z: gz - 14 };
  L.exit = { x: G.hole.x, z: G.hole.z };
  L.bossSpot = { x: gx, z: gz };

  // ---------------------------------------------------------------- Gelände: Dünen, Oase, Felswand
  const W = []; for (let i = 0; i < 6; i++) W.push([rnd(0.02, 0.06), rnd(0, 6.28), rnd(0.02, 0.06), rnd(0, 6.28), rnd(0.4, 1.1)]);
  const wind = rnd(0, 6.28), wx = Math.cos(wind), wz = Math.sin(wind);
  const oasis = L.oasis = (() => { for (let i = 0; i < 80; i++) { const p = { x: rnd(-60, 60), z: rnd(-20, 60), r: rnd(9, 12) }; if (Math.hypot(p.x - L.start.x, p.z - L.start.z) > 38 && Math.abs(p.x - (L.start.x + gx) / 2) > 16) return p; } return { x: 48, z: 20, r: 10 }; })();
  oasis.y = -0.9;
  const flats = [];   // ebene Plätze: { x, z, r, y? } (Pyramiden, Lager, Ruinen)
  const dunes = (x, z) => { let h = 0; for (const [fx, px, fz, pz, a] of W) h += Math.sin(x * fx + px) * Math.cos(z * fz + pz) * a; const u = x * wx + z * wz, v = -x * wz + z * wx; return h * 0.8 + (Math.sin(u * 0.11 + Math.sin(v * 0.035) * 2.2) * 0.5 + 0.5) ** 2 * 3.2; };
  const baseH = (x, z) => {
    let h = dunes(x, z);
    const d = Math.hypot(x, z), ang = Math.atan2(z, x);
    h += sm(R4 - 22, R4 + 4, d) * (14 + 6 * Math.sin(ang * 6 + wind) + 4 * Math.sin(ang * 13)) + sm(R4, R4 + 30, d) * 40;   // Felswand bis zur Decke
    const dl = Math.hypot(x - oasis.x, z - oasis.z); h += (oasis.y - h) * sm(oasis.r + 6, oasis.r - 0.5, dl);
    for (const f of flats) { const df = Math.hypot(x - f.x, z - f.z); h += ((f.y ?? 0.4) - h) * sm(f.r + 6, f.r, df); }
    return h;
  };
  // Pyramiden stehen auf einem ebenen Sockel (quadratisch, etwas größer als die Grundfläche)
  const pyrs = L.pyramids = [];
  const inSquare = (p, x, z, pad) => { const [lx, lz] = p.toL(x, z); return Math.abs(lx) < p.S / 2 + pad && Math.abs(lz) < p.S / 2 + pad; };
  const heightAt = (x, z) => {
    let h = baseH(x, z);
    for (const p of pyrs) { const [lx, lz] = p.toL(x, z), m = Math.max(Math.abs(lx), Math.abs(lz)) - p.S / 2; if (m < 7) h += (p.y - h) * (1 - sm(1, 7, m)); }
    // Eingestürzter Boden in der Halle der großen Pyramide (nach dem Sieg): tiefes Loch, unten das Portal
    if (L.holeOpen) { const dh = Math.hypot(x - G.hole.x, z - G.hole.z); if (dh < G.hole.r) h = G.y - 16; }
    return h;
  };
  L.heightAt = heightAt;
  L.walk = (x, z) => Math.hypot(x, z) < WALK4;

  // ---------------------------------------------------------------- Orte belegen
  const sites = [];
  const free = (x, z, rad) => Math.hypot(x, z) < WALK4 - rad - 4 && dist({ x, z }, G) > G.S * 0.72 + 10 + rad && Math.hypot(x - oasis.x, z - oasis.z) > oasis.r + 6 + rad && dist({ x, z }, L.start) > 24 + rad && sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + rad + 6);
  const spot = (rad, area) => { for (let i = 0; i < 500; i++) { const p = area(); if (free(p.x, p.z, rad)) return p; } return null; };
  G.y = 0.4; pyrs.push(G); sites.push({ x: gx, z: gz, r: G.S * 0.72 });
  // Kleine Pyramiden: drei mit Sonnenstein (öffnen gemeinsam die große), dazu Schatz- und Grabpyramiden
  const KINDS = ['relikt', 'relikt', 'relikt', ...r.shuffle(['schatz', 'gruft', 'schatz'])];
  const areas = [() => ({ x: rnd(-100, -55), z: rnd(-45, 30) }), () => ({ x: rnd(55, 100), z: rnd(-45, 30) }), () => ({ x: rnd(-40, 40), z: rnd(30, 70) }), () => ({ x: rnd(-95, -40), z: rnd(35, 80) }), () => ({ x: rnd(40, 95), z: rnd(35, 80) }), () => ({ x: rnd(-60, 60), z: rnd(-50, 10) })];
  KINDS.forEach((kind, i) => {
    const S = kind === 'relikt' ? rnd(24, 28) : rnd(18, 23), half = S * 0.72;
    const p = spot(half, areas[i]) || spot(half, () => ({ x: rnd(-100, 100), z: rnd(-50, 85) })); if (!p) return;
    const P = frame({ id: 'p' + pyrs.length, x: p.x, z: p.z, S, H: S * 0.62, door: 3.0, kind, rot: Math.atan2(L.start.x * 0.3 - p.x, (L.start.z * 0.3 + gz * 0.7) - p.z) });
    P.rot = Math.round(P.rot / (Math.PI / 8)) * (Math.PI / 8); frame(P); P.hi = S / 2 - 2.6; P.y = 0.4;
    pyrs.push(P); sites.push({ x: p.x, z: p.z, r: half });
  });
  for (const p of pyrs) p.y = Math.max(-0.2, Math.min(2.2, dunes(p.x, p.z) * 0.5));
  G.y = 0.6;

  // ---------------------------------------------------------------- Wege: Hauptweg zur großen Pyramide, Abzweige zu allen Pyramiden
  const segs = [], paths = [];
  const addPath = (pts) => { paths.push(pts); for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]); };
  const pathDist = (x, z) => { let b = 1e9; for (const [ax, az, bx, bz] of segs) b = Math.min(b, seg(x, z, ax, az, bx, bz)[0]); return b; };
  L.pathDist = pathDist; L.paths = paths;
  const front = (p, d) => p.toW(0, p.S / 2 + d);
  const [gfx, gfz] = front(G, 10);
  const M1 = { x: L.start.x * 0.6 + rnd(-10, 10), z: rnd(60, 74) }, M2 = { x: (M1.x + gx) / 2 + rnd(-16, 16), z: rnd(2, 22) };
  for (const m of [M1, M2]) { const d = dist(m, oasis); if (d < oasis.r + 9) { const k = (oasis.r + 9) / (d || 1); m.x = oasis.x + (m.x - oasis.x) * k; m.z = oasis.z + (m.z - oasis.z) * k; } }
  const main = [[L.start.x, L.start.z], [M1.x, M1.z], [M2.x, M2.z], [gfx, gfz], front(G, 1)];
  addPath(main);
  const nearMain = (p) => { let best = main[0], bd = 1e9; for (const q of main.slice(0, 4)) { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < bd) { bd = d; best = q; } } return best; };
  for (const p of pyrs) { if (p === G) continue; const a = nearMain(p), e = front(p, 1.5), mx = (a[0] + e[0]) / 2 + rnd(-8, 8), mz = (a[1] + e[1]) / 2 + rnd(-8, 8); addPath([a, [mx, mz], front(p, 9), e]); }

  // ---------------------------------------------------------------- Pyramiden: Kollision, Innenräume, Truhen, Gegner
  L.statics = []; L.chests = []; L.camps = []; L.ambush = []; L.critters = []; L.lights = []; L.relics = []; L.pillars = []; L.plates = []; L.quick = []; L.pois = []; L.fires = []; L.springs = [];
  const S = (n, x, z, rot = 0, s = 1, dy = 0, cr = 0, tag = 'ding', o = {}) => { const e = { n, x, z, rot, s, dy, ...o }; L.statics.push(e); if (cr) col.addCircle(x, z, cr, tag); if (o.seg) { const [hl, rr] = o.seg, c = Math.cos(rot) * hl * s, sn = Math.sin(rot) * hl * s; col.addSeg(x - c, z + sn, x + c, z - sn, rr, tag); } return e; };
  const light = (x, y, z, c, k = 1, o = {}) => L.lights.push({ x, y, z, c, k, ...o });
  const chest = (id, x, z, rot, y) => { L.chests.push({ id, x, z, rot, y }); col.addCircle(x, z, 0.5, 'chest'); };
  const camp = (id, x, z, mobs, o = {}) => L.camps.push({ id, x, z, mobs, ...o });
  // Wände einer Pyramide: außen die Grundkante (mit Türlücke), innen die Hallenwand (die Schräge lässt dazwischen keinen Platz)
  const walls = (p) => {
    const h = p.S / 2, hi = p.hi, dw = p.door / 2 + 0.3, W2 = (lx, lz) => p.toW(lx, lz);
    const ring = (q, gap) => { col.addSeg(...W2(-q, -q), ...W2(q, -q), 0.45, 'wand'); col.addSeg(...W2(-q, -q), ...W2(-q, q), 0.45, 'wand'); col.addSeg(...W2(q, -q), ...W2(q, q), 0.45, 'wand'); col.addSeg(...W2(-q, q), ...W2(-gap, q), 0.45, 'wand'); col.addSeg(...W2(gap, q), ...W2(q, q), 0.45, 'wand'); };
    ring(h, dw); ring(hi, dw);
    for (const sd of [-1, 1]) col.addSeg(...W2(sd * dw, hi), ...W2(sd * dw, h), 0.4, 'wand');   // Gang durch die Schräge
  };
  for (const p of pyrs) {
    walls(p);
    const W2 = (lx, lz) => p.toW(lx, lz), hi = p.hi;
    // Fackeln am Eingang (außen) und in der Halle
    for (const sd of [-1, 1]) { const [x, z] = W2(sd * (p.door / 2 + 1.4), p.S / 2 + 1.6); S('GK_Becken', x, z, 0, 0.9, 0, 0.55); light(x, 1.4, z, 'fire', 0.9); }
    const torchN = p === G ? 8 : 4; for (let i = 0; i < torchN; i++) { const a = (i + 0.5) / torchN * 6.283, q = hi - 0.9, [x, z] = W2(Math.cos(a) * q * 0.98, Math.sin(a) * q * 0.98); light(x, 2.6, z, 'torch', 0.9, { wall: 1, pyr: p.id }); }
    if (p.kind === 'relikt') {
      // Sonnenstein auf einem Altar, ringsum Säulen und Sarkophage; wer ihn berührt, weckt die Wächter der Gruft
      const [ax, az] = W2(0, -hi * 0.25); L.relics.push({ id: 'sonne' + L.relics.length, x: ax, z: az, pyr: p.id, r: 5.5 }); col.addCircle(ax, az, 0.9, 'altar');
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const [x, z] = W2(sx * hi * 0.6, sz * hi * 0.6); L.pillars.push({ x, z, r: 0.75, h: Math.min(9, p.H * 0.55), pyr: p.id }); col.addCircle(x, z, 0.75, 'saeule'); }
      for (const sd of [-1, 1]) S('_sarkophag', ...W2(sd * (hi - 1.6), -hi * 0.55), p.rot + Math.PI / 2, 1, 0, 0, 'ding', { seg: [1.1, 0.55] });
      camp('l4_' + p.id, ...W2(0, hi * 0.4), L.relics.length === 3 ? ['sandgolem'] : ['mumie', 'mumie'], { wake: 18, tight: 1.5 });
    } else if (p.kind === 'schatz') {
      chest('c_' + p.id, ...W2(0, -hi + 1.4), p.rot);
      for (const sd of [-1, 1]) { S('_sarkophag', ...W2(sd * hi * 0.5, -hi * 0.2), p.rot, 1, 0, 0, 'ding', { seg: [1.1, 0.55] }); const [x, z] = W2(sd * hi * 0.45, hi * 0.35); L.pillars.push({ x, z, r: 0.7, h: Math.min(8, p.H * 0.5), pyr: p.id }); col.addCircle(x, z, 0.7, 'saeule'); }
      camp('l4_' + p.id, ...W2(0, 0), ['mumie', 'sandskorpion'], { wake: 16, tight: 1.6 });
    } else if (p.kind === 'gruft') {
      // Grabkammer mit Zwischenwand: der Weg führt um die Wand herum zur Truhe
      const wall = [[-hi, -hi * 0.15], [hi * 0.45, -hi * 0.15]]; col.addSeg(...W2(...wall[0]), ...W2(...wall[1]), 0.45, 'wand'); p.inner = [wall];
      chest('c_' + p.id, ...W2(-hi * 0.4, -hi + 1.3), p.rot);
      for (let i = 0; i < 3; i++) S('_sarkophag', ...W2(-hi + 1.5 + i * 2.6, hi * 0.45), p.rot, 1, 0, 0, 'ding', { seg: [1.1, 0.55] });
      camp('l4_' + p.id, ...W2(hi * 0.3, hi * 0.3), ['mumie', 'mumie', 'grabgeist'], { wake: 16, tight: 1.6 });
    }
  }
  // Große Pyramide: Tor (öffnet sich nach drei Sonnensteinen), Gang mit Pfeilfallen, Halle mit Säulenring, Altar und Truhe
  { const W2 = (lx, lz) => G.toW(lx, lz), hi = G.hi;
    L.gateCol = col.addSeg(...W2(-G.door / 2 - 0.3, G.S / 2 - 0.2), ...W2(G.door / 2 + 0.3, G.S / 2 - 0.2), 0.5, 'tor');
    G.gate = { x: W2(0, G.S / 2)[0], z: W2(0, G.S / 2)[1] };
    for (let i = 0; i < 3; i++) { const [x, z] = W2(0, hi + 1.0 + i * 1.6); L.plates.push({ id: 'pfeil' + i, x, z, r: 0.9, side: i % 2 ? 1 : -1 }); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + Math.PI / 8, x = G.x + Math.cos(a) * 15, z = G.z + Math.sin(a) * 15; L.pillars.push({ x, z, r: 1.3, h: 16, pyr: 'gross' }); col.addCircle(x, z, 1.3, 'saeule'); }
    const [tx, tz] = W2(0, -hi + 3); L.throne = { x: tx, z: tz }; col.addCircle(tx, tz, 1.6, 'thron');
    L.bossChest = { id: 'c_boss', x: W2(-6, -hi + 3.5)[0], z: W2(-6, -hi + 3.5)[1], rot: 0.5 }; col.addCircle(L.bossChest.x, L.bossChest.z, 0.5, 'chest');
    for (const sd of [-1, 1]) { S('_statue', ...W2(sd * 6, -hi + 1.6), G.rot, 1.6, 0, 1.0, 'wand'); const [bx, bz] = W2(sd * 9.5, -hi + 4); S('GK_Becken', bx, bz, 0, 1.3, 0, 0.7); light(bx, 2.0, bz, 'fire', 1.3); }
  }

  // ---------------------------------------------------------------- Orte im Sand (zufällige Auswahl)
  const POOL = r.shuffle(['karawane', 'obelisken', 'saeulenhalle', 'gerippe', 'kristalle', 'treibsand', 'sphinx']);
  const RAD = { karawane: 10, obelisken: 9, saeulenhalle: 11, gerippe: 9, kristalle: 9, treibsand: 10, sphinx: 10 };
  for (const k of POOL) {
    if (L.pois.length >= 5) break;
    const p = spot(RAD[k], () => ({ x: rnd(-WALK4 + 16, WALK4 - 16), z: rnd(-WALK4 + 40, WALK4 - 16) })); if (!p) continue;
    const o = frame({ k, x: p.x, z: p.z, r: RAD[k], rot: r() * 6.283 }); L.pois.push(o); sites.push(o); flats.push({ x: o.x, z: o.z, r: o.r * 0.7, y: 0.4 });
    const W2 = (lx, lz) => o.toW(lx, lz);
    if (k === 'karawane') {
      // Rastplatz einer Karawane: Zelte, Lagerfeuer (wärmt und heilt), Kisten, Fässer, Teppiche
      for (const [lx, lz, rr] of [[-4, -2.4, 0.5], [3.8, -2.8, -0.4]]) { S('_zelt', ...W2(lx, lz), o.rot + rr, 1, 0, 1.6, 'zelt'); }
      L.fires.push({ x: o.x, z: o.z, r: 3.6 }); light(o.x, 1.0, o.z, 'fire', 1.6, { fire: 1 }); col.addCircle(o.x, o.z, 0.6, 'feuer');
      S('CrateWooden', ...W2(-4.6, 2.0), o.rot, 1, 0, 0.5); S('Barrel', ...W2(-5.4, 0.8), 0, 1, 0, 0.42); S('Barrel', ...W2(5.2, 1.4), 1, 1, 0, 0.42);
      chest('c_karawane', ...W2(0.4, -4.4), o.rot);
      camp('l4_karawane', ...W2(0, 7), ['schakal', 'schakal', 'schakal'], { wake: 22 });
    } else if (k === 'obelisken') {
      for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + o.rot, x = o.x + Math.cos(a) * 6, z = o.z + Math.sin(a) * 6; S('_obelisk', x, z, a, 1 + r() * 0.3, -0.1, 0.9, 'saeule'); light(x, 6, z, 'rune', 0.5); }
      chest('c_obelisk', o.x, o.z, r() * 6);
      camp('l4_obelisk', o.x, o.z, ['grabgeist', 'grabgeist', 'wuestenkobra'], { wake: 18 });
    } else if (k === 'saeulenhalle') {
      // Säulenhalle eines Tempels: zwei Reihen Säulen, teils umgestürzt
      for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) { const [x, z] = W2(sd * 4, -8 + i * 4); if (r() < 0.25) S('_saeule_bruch', x, z, r() * 6, 1, -0.1, 0.9, 'saeule'); else { L.pillars.push({ x, z, r: 0.8, h: 7 + r() * 2, ruin: 1 }); col.addCircle(x, z, 0.8, 'saeule'); } }
      chest('c_tempel', ...W2(0, -9), o.rot);
      camp('l4_tempel', o.x, o.z, ['grabwaechter', 'mumie', 'mumie'], { wake: 18 });
    } else if (k === 'gerippe') {
      S('GK_Rippen', o.x, o.z, o.rot, 2.4, -0.3, 0, 'ding'); for (const sd of [-1, 1]) col.addSeg(...W2(-4.6, sd * 2.6), ...W2(4.6, sd * 2.6), 0.4, 'knochen');
      S('GK_Schaedel', ...W2(-7, 0.3), o.rot - 1.2, 2.2, -0.3, 1.8, 'knochen');
      chest('c_gerippe', ...W2(-1, 0), o.rot + 1);
      camp('l4_gerippe', o.x, o.z, ['sandskorpion', 'sandskorpion', 'schakal'], { wake: 18 });
    } else if (k === 'kristalle') {
      for (let i = 0; i < 9; i++) { const a = r() * 6.283, d = 2.5 + Math.sqrt(r()) * 6, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, s = 1 + r() * 1.4; S('EL_Kristall', x, z, r() * 6, s * 1.4, -0.1, 0.5 * s, 'kristall'); if (i % 3 === 0) light(x, 1.4 * s, z, 'crystal', 0.6); }
      chest('c_kristall', o.x, o.z, r() * 6);
      camp('l4_kristall', o.x, o.z, ['sandskorpion', 'grabgeist'], { wake: 16 });
    } else if (k === 'treibsand') {
      // Treibsand: zieht hinab und bremst; mitten darin ein halb versunkener Schatz
      for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(), d = i ? 4.5 + r() * 2 : 0; L.quick.push({ id: 'sand' + L.quick.length, x: o.x + Math.cos(a) * d, z: o.z + Math.sin(a) * d, r: i ? 2.2 + r() : 3.2 }); }
      chest('c_treibsand', ...W2(6.5, 6.5), r() * 6);
      camp('l4_treibsand', ...W2(-6, 6), ['sandskorpion', 'sandskorpion'], { wake: 16 });
    } else if (k === 'sphinx') {
      S('_sphinx', o.x, o.z, o.rot, 1, -0.2, 0, 'ding'); col.addSeg(...W2(0, -6.5), ...W2(0, 4), 2.4, 'wand');
      for (const sd of [-1, 1]) { S('GK_Becken', ...W2(sd * 4.4, 7.5), 0, 1.1, 0, 0.6); const [x, z] = W2(sd * 4.4, 7.5); light(x, 1.6, z, 'fire', 1.1); }
      chest('c_sphinx', ...W2(0, 8.5), o.rot);
      camp('l4_sphinx', ...W2(0, 10), ['grabwaechter', 'schakal'], { wake: 18 });
    }
  }
  // Oase: Wasser heilt, Palmen und Schilf am Ufer
  L.springs.push({ x: oasis.x, z: oasis.z, r: oasis.r - 1.2 });
  L.palms = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + r() * 0.3, d = oasis.r + 1.2 + r() * 3, x = oasis.x + Math.cos(a) * d, z = oasis.z + Math.sin(a) * d; L.palms.push({ x, z, rot: r() * 6.283, s: 0.85 + r() * 0.4, lean: rnd(0.08, 0.28) }); col.addCircle(x, z, 0.35, 'tree'); }
  // Treibsand auch draußen in den Dünen (abseits der Wege)
  for (let i = 0; i < 300 && L.quick.length < 9; i++) { const x = rnd(-100, 100), z = rnd(-40, 95), rr = rnd(2, 3.4); if (!free(x, z, rr + 2) || pathDist(x, z) < rr + 4 || L.quick.some(q => Math.hypot(q.x - x, q.z - z) < q.r + rr + 6)) continue; L.quick.push({ id: 'sand' + L.quick.length, x, z, r: rr }); }

  // ---------------------------------------------------------------- Felsen, Höhlensäulen, Kleinzeug
  const clear = (x, z, pad) => pathDist(x, z) > 2.8 + pad && !pyrs.some(p => inSquare(p, x, z, 6 + pad)) && Math.hypot(x - oasis.x, z - oasis.z) > oasis.r + 4 + pad && Math.hypot(x - L.start.x, z - L.start.z) > 8 + pad && sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + pad) && !L.quick.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1 + pad);
  L.columns = [];   // gewaltige Felssäulen vom Boden bis zur Decke
  for (let i = 0, n = 0; i < 600 && n < 7; i++) { const a = r() * 6.283, d = rnd(55, WALK4 - 8), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 8) || L.columns.some(c => Math.hypot(c.x - x, c.z - z) < 40)) continue; const rr = rnd(4.5, 7); L.columns.push({ x, z, r: rr }); col.addCircle(x, z, rr * 0.9, 'fels'); n++; }
  L.rocks = [];
  for (let i = 0, n = 0; i < 2000 && n < 60; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK4 - 2), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 1.4)) continue; const s = 0.5 + r() * 1.0; L.rocks.push({ n: pick(['RW_Crag', 'RW_Flint', 'RW_Slate', 'Rock_Big_1', 'Rock_Medium_2']), x, z, rot: r() * 6.283, s }); col.addCircle(x, z, 0.8 * s, 'rock'); n++; }
  L.small = [];
  for (let i = 0, n = 0; i < 3000 && n < 140; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK4 - 2), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, -0.4)) continue; L.small.push({ n: r() < 0.6 ? '_busch' : r() < 0.6 ? 'Pebble_Round_2' : '_knochen', x, z, rot: r() * 6.283, s: 0.6 + r() * 0.6 }); n++; }
  for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = oasis.r + 0.3 + r() * 1.5; L.small.push({ n: 'Grass_Common_Tall', x: oasis.x + Math.cos(a) * d, z: oasis.z + Math.sin(a) * d, rot: r() * 6, s: 0.9 + r() * 0.5 }); }
  // Feuerschalen am Hauptweg (alle ~24 m)
  L.lanterns = [];
  for (let i = 0; i < main.length - 2; i++) { const [ax, az] = main[i], [bx, bz] = main[i + 1], len = Math.hypot(bx - ax, bz - az); for (let t = 12; t < len - 8; t += 22 + r() * 6) { const ux = (bx - ax) / len, uz = (bz - az) / len, sd = r() < 0.5 ? -1 : 1, x = ax + ux * t - uz * 2.8 * sd, z = az + uz * t + ux * 2.8 * sd; if (Math.hypot(x - oasis.x, z - oasis.z) < oasis.r + 2 || L.quick.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1.5)) continue; L.lanterns.push({ x, z }); S('GK_Becken', x, z, 0, 0.8, 0, 0.45, 'lantern'); light(x, 1.3, z, 'fire', 0.8); } }

  // ---------------------------------------------------------------- Gegner, Tiere, Truhen am Weg
  for (const q of L.relics) { const p = pyrs.find(y => y.id === q.pyr); q.rot = p.rot; }
  { const p = [(M1.x + M2.x) / 2, (M1.z + M2.z) / 2]; camp('l4_weg1', p[0] + 6, p[1], ['schakal', 'schakal']); camp('l4_weg2', (M2.x + gfx) / 2 - 6, (M2.z + gfz) / 2, ['grabwaechter', 'wuestenkobra']); }
  camp('l4_tor', gfx, gfz + 4, ['grabwaechter', 'grabgeist', 'grabwaechter'], { wake: 30 });
  // Hinterhalte: Skorpione brechen aus dem Sand
  for (let i = 0; i < 80 && L.ambush.length < 3; i++) { const sg = pick(segs), t = r(), x = sg[0] + (sg[2] - sg[0]) * t, z = sg[1] + (sg[3] - sg[1]) * t; if (dist({ x, z }, L.start) < 40 || dist({ x, z }, G) < G.S + 10 || L.ambush.some(q => Math.hypot(q.x - x, q.z - z) < 40) || sites.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 8)) continue;
    L.ambush.push({ id: 'amb' + L.ambush.length, x, z, r: 7, mobs: r() < 0.6 ? ['sandskorpion', 'sandskorpion', 'schakal'] : ['mumie', 'mumie', 'grabgeist'] }); }
  for (let i = 0, n = 0; i < 200 && n < 6; i++) { const a = r() * 6.283, d = rnd(15, WALK4 - 10), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 3)) continue; L.critters.push({ k: 'fennek', x, z }); n++; }

  // Kollision: Höhlensäulen und Pyramiden stehen; die Felswand begrenzt über WALK4
  L.fog = { x: gx, z: gz, r0: 210, r1: 18 };
  L.chestKit = null;
  return L;
}
