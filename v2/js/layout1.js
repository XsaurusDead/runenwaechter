// Ebene 1 "Offenes Grasland": feste Karte als reine Daten (ohne Grafik).
// Simulation und Darstellung bauen beide auf diesem Layout auf. Norden ist -z.
import { makeRng } from './rng.js';
import { Colliders } from './collide.js';

export const R1 = 112; // begehbarer Radius
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- Häuser aus Bausteinen
// Lokale Koordinaten: Tür in der Giebelwand bei +z. Maße w (x) und l (z) in Metern, Raster 2 m.
const HOUSE = {
  A: { w: 6, l: 8, roof: 'RoofRoundTiles6x8', gable: 'RoofFrontBrick6', chimney: [1.6, 5.2, -1.5] },
  B: { w: 6, l: 6, roof: 'RoofRoundTiles6x6', gable: 'RoofFrontBrick6', chimney: [-1.6, 5.2, 0.5] },
  C: { w: 4, l: 6, roof: 'RoofRoundTiles4x6', gable: 'RoofFrontBrick4', chimney: null },
};
export function housePieces(type, r) {
  const T = HOUSE[type], hw = T.w / 2, hl = T.l / 2;
  const P = [], segs = [];
  const add = (n, x, y, z, rot = 0) => P.push({ n, x, y, z, r: rot });
  const wall = (kind, x, z, rot) => {
    // kind: 0 Wand, 1 Tür, 2 breites Fenster, 3 schmales Fenster, 4 Fachwerk
    const dx = Math.cos(rot), dz = -Math.sin(rot);
    if (kind === 1) {
      add('WallPlasterDoorFlat', x, 0, z, rot); add('DoorFrameFlatWoodDark', x, 0, z, rot);
      // Türblatt steht offen (verlassenes Haus)
      P.push({ n: 'Door4Flat', x: x - 0.53 * dx, y: 0, z: z - 0.53 * dz, r: rot - 1.95 });
      segs.push([x - dx, z - dz, x - 0.62 * dx, z - 0.62 * dz], [x + 0.62 * dx, z + 0.62 * dz, x + dx, z + dz]);
      return;
    }
    if (kind === 2) { add('WallPlasterWindowWideRound', x, 0, z, rot); add('WindowWideRound1', x, 0, z, rot); add(r() < 0.5 ? 'WindowShuttersWideRoundOpen' : 'WindowShuttersWideRoundClosed', x, 0, z, rot); }
    else if (kind === 3) { add('WallPlasterWindowThinRound', x, 0, z, rot); add('WindowThinRound1', x, 0, z, rot); add(r() < 0.6 ? 'WindowShuttersThinRoundOpen' : 'WindowShuttersThinRoundClosed', x, 0, z, rot); }
    else add(kind === 4 ? 'WallPlasterWoodGrid' : r() < 0.5 ? 'WallPlasterStraight' : 'WallPlasterStraightBase', x, 0, z, rot);
    segs.push([x - dx, z - dz, x + dx, z + dz]);
  };
  const nx = T.w / 2, nz = T.l / 2;
  // vorn (Giebel mit Tür) und hinten
  for (let i = 0; i < nx; i++) {
    const x = -hw + 1 + i * 2;
    wall(i === Math.floor(nx / 2) ? 1 : (nx === 3 ? 2 : 3), x, hl, 0);
    wall(i === Math.floor(nx / 2) ? 4 : 0, -x, -hl, Math.PI);
  }
  // Seiten
  for (let i = 0; i < nz; i++) {
    const z = hl - 1 - i * 2;
    wall(i % 2 ? 3 : (i === 0 ? 0 : 4), hw, z, Math.PI / 2);
    wall(i % 2 ? 3 : 0, -hw, -z, -Math.PI / 2);
  }
  for (const [x, z, rot] of [[hw, hl, 0], [-hw, hl, -Math.PI / 2], [hw, -hl, Math.PI / 2], [-hw, -hl, Math.PI]]) add('CornerExteriorWood', x, 0, z, rot);
  for (let x = -hw + 1; x < hw; x += 2) for (let z = -hl + 1; z < hl; z += 2) add('FloorWoodDark', x, 0.02, z);
  add(T.roof, 0, 3.12, 0); add(T.gable, 0, 3.12, hl); add(T.gable, 0, 3.12, -hl, Math.PI);
  if (T.chimney) add(r() < 0.5 ? 'PropChimney' : 'PropChimney2', ...T.chimney);
  // Ranken (verlassen)
  if (r() < 0.8) add('PropVine5', -hw - 0.12, 2.1, 1 - r() * 2, -Math.PI / 2);
  if (r() < 0.8) add('PropVine6', hw + 0.12, 1.3, -1 + r() * 2, Math.PI / 2);
  if (r() < 0.6) add('PropVine1', hw - 1.1, 2.4, hl + 0.12, 0);
  // Einrichtung (eigene Liste: wird nur aus der Nähe gezeichnet)
  const nOuter = P.length;
  const inner = [];
  if (type === 'C') {
    add('BedTwin1', -0.95, 0.03, -1.7, 0); add('Barrel', 1.4, 0.03, -2.4, r() * 3); add('Stool', 1.2, 0.03, 0.8, r() * 3); add('ShelfSimple', -1.86, 1.6, 0.6, Math.PI / 2);
    inner.push({ x: 1.1, z: -1.2, rot: -Math.PI / 2 });
  } else {
    add('BedTwin1', -1.95, 0.03, -hl + 1.35, 0); add('Bookcase_2', 1.6, 0.03, -hl + 0.42, 0); add('TableLarge', 1.5, 0.03, 0.6, Math.PI / 2); add('Chair_1', 0.6, 0.03, 0.2, -Math.PI / 2); add('Chair_1', 0.6, 0.03, 1.2, -Math.PI / 2 + 0.5);
    add('Cabinet', -2.72, 0.03, 1.2, Math.PI / 2); add('Barrel', 2.4, 0.03, hl - 0.7, 0.7); add('CandleStickTriple', 1.5, 0.85, 0.5, 0); add('Mug', 1.3, 0.85, 1.0, 1); add('Pot1Broken', -1.2, 0.03, hl - 1.0, 2); add('BookStack_1', 1.7, 0.85, -0.1, 0.4);
    inner.push({ x: -0.2, z: -hl + 1.0, rot: 0 });
  }
  return { pieces: P.slice(0, nOuter), furniture: P.slice(nOuter), segs, inner, w: T.w, l: T.l };
}

// ---------------------------------------------------------------- Layout
export function makeLayout1(seed = 1337) {
  const r = makeRng(seed);
  const L = { key: 'wiese', name: 'Offenes Grasland', R: R1, seed };
  L.start = { x: 0, z: 96, yaw: 0 };
  L.cross = { x: 0, z: 32 };
  L.hamlet = { x: -40, z: 27 };
  L.farm = { x: 47, z: 50 };
  L.pond = { x: 34, z: 2, r: 8.5 };
  L.grove = { x: -8, z: -22 };
  L.camp = { x: 58, z: -56, r: 13 };
  L.gate = { x: -24, z: -86, rot: 0 };
  L.tower = { x: -37, z: -80 };
  L.hut = { x: -74, z: -22 };
  L.sun = { x: -0.45, y: 0.62, z: -0.64 };

  L.paths = [
    [[0, 100], [0, 72], [-3, 52], [0, 32]],
    [[0, 32], [-18, 31], [-34, 28], [-46, 24]],
    [[0, 32], [18, 36], [36, 43], [47, 44]],
    [[0, 32], [2, 14], [-4, -4], [-8, -18]],
    [[-8, -26], [-14, -42], [-21, -60], [-24, -80]],
    [[-6, -24], [10, -29], [30, -41], [47, -51]],
    [[-46, 24], [-60, 8], [-69, -10], [-73, -17]],
  ];
  const segs = [];
  for (const p of L.paths) for (let i = 0; i < p.length - 1; i++) segs.push([p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]]);
  L.pathDist = (x, z) => {
    let best = 1e9;
    for (const [ax, az, bx, bz] of segs) {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) best = d;
    }
    return best;
  };

  // --- Gelände
  const raw = (x, z) => Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.038) * 1.3 + Math.sin(x * 0.11 + z * 0.07) * 0.3 + Math.cos(z * 0.09 - x * 0.03) * 0.45;
  const pads = [];
  const pad = (x, z, rad) => { const p = { x, z, r: rad, h: raw(x, z) }; pads.push(p); return p; };
  L.heightAt = (x, z) => {
    let h = raw(x, z);
    for (const p of pads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 7) h += (p.h - h) * smooth(p.r + 7, p.r, d); }
    const dp = Math.hypot(x - L.pond.x, z - L.pond.z);
    if (dp < L.pond.r + 4) h -= 1.5 * smooth(L.pond.r + 4, L.pond.r - 2, dp);
    const d = Math.hypot(x, z);
    if (d > 106) h += (d - 106) * 0.3 * (0.75 + 0.25 * Math.sin(x * 0.13 + z * 0.09));
    return h;
  };

  // --- Häuser
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const houseSpecs = [
    { id: 'h1', type: 'A', x: -31, z: 38, to: [L.hamlet.x, L.hamlet.z] },
    { id: 'h2', type: 'B', x: -50, z: 33, to: [L.hamlet.x, L.hamlet.z] },
    { id: 'h3', type: 'A', x: -42, z: 14, to: [L.hamlet.x, L.hamlet.z] },
    { id: 'h4', type: 'A', x: 50, z: 53, to: [44, 44] },
    { id: 'h5', type: 'C', x: -77, z: -23, to: [-72, -16] },
  ];
  L.col = new Colliders(8, R1);
  L.houses = []; L.chests = [];
  for (const s of houseSpecs) {
    const rot = face(s.x, s.z, s.to[0], s.to[1]);
    const hp = housePieces(s.type, r);
    const p = pad(s.x, s.z, Math.max(hp.w, hp.l) / 2 + 1.2);
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const toW = (lx, lz) => [s.x + lx * cos + lz * sin, s.z - lx * sin + lz * cos];
    for (const [ax, az, bx, bz] of hp.segs) { const [wx, wz] = toW(ax, az), [vx, vz] = toW(bx, bz); L.col.addSeg(wx, wz, vx, vz, 0.2, 'wall'); }
    const H = { ...s, rot, y: p.h + 0.04, pieces: hp.pieces, furniture: hp.furniture, w: hp.w, l: hp.l, toW };
    L.houses.push(H);
    const c = hp.inner[0]; const [cx, cz] = toW(c.x, c.z);
    L.chests.push({ id: 'c_' + s.id, x: cx, z: cz, y: H.y + 0.03, rot: rot + c.rot, house: s.id });
    L.col.addCircle(cx, cz, 0.45, 'chest');
  }
  pad(L.hamlet.x, L.hamlet.z, 5); pad(L.grove.x, L.grove.z, 8); pad(L.camp.x, L.camp.z, L.camp.r + 1); pad(L.gate.x, L.gate.z + 6, 12); pad(L.tower.x, L.tower.z, 5); pad(L.start.x, L.start.z, 5);

  // --- Zusätzliche feste Objekte (Name, Position, Drehung, Größe); y wird beim Bauen aus dem Gelände genommen
  L.statics = []; L.dyn = {};
  const S = (n, x, z, rot = 0, s = 1, dy = 0, col = 0) => { L.statics.push({ n, x, z, rot, s, dy }); if (col) L.col.addCircle(x, z, col, 'prop'); };
  // Weiler: Brunnenplatz mit Wagen, Fässern, Zaunresten
  S('PropWagon', L.hamlet.x + 1.5, L.hamlet.z + 2, 0.9, 1, 0, 1.2); S('Barrel', L.hamlet.x - 3, L.hamlet.z - 1, 0, 1, 0, 0.4); S('CrateWooden', L.hamlet.x - 3.6, L.hamlet.z + 0.2, 0.4, 1, 0, 0.5);
  S('BarrelApples', L.hamlet.x - 2.4, L.hamlet.z - 2.2, 1, 1, 0, 0.4); S('StallEmpty', L.hamlet.x + 5, L.hamlet.z - 5, -0.6, 1, 0, 1.0); S('Dummy', L.hamlet.x + 8, L.hamlet.z + 6, 2.4, 1, 0, 0.4);
  // Hof: Feldzaun, Vogelscheuche, Kisten
  const fence = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 2.06), rot = Math.atan2(-(bz - az), bx - ax); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; if (r() < 0.12) continue; L.statics.push({ n: 'PropWoodenFenceSingle', x: ax + (bx - ax) * t, z: az + (bz - az) * t, rot, s: 1, dy: 0 }); } L.col.addSeg(ax, az, bx, bz, 0.12, 'fence'); };
  L.field = { x0: 58, z0: 30, x1: 74, z1: 46 };
  fence(57, 29, 75, 29); fence(75, 29, 75, 47); fence(75, 47, 62, 47); fence(57, 29, 57, 43);
  S('Dummy', 66, 38, -1.2, 1.1, 0, 0.3); S('FarmCrateApple', 53.5, 47, 0.3, 1.4); S('FarmCrateEmpty', 54.6, 46.2, 1.1, 1.4); S('BucketWooden_1', 52.4, 47.6, 0, 1.2); S('PropWagon', 44, 46, -1.9, 1, 0, 1.2); S('Barrel', 53.2, 49.5, 0, 1, 0, 0.4);
  // Steinkreis mit Altar
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; const short = i % 3 === 1; S(short ? 'ColumnRoundShort' : 'ColumnRound', L.grove.x + Math.cos(a) * 6.2, L.grove.z + Math.sin(a) * 6.2, r() * 6, 1, short ? -0.1 : -0.3, 0.45); }
  S('FloorSquareLarge', L.grove.x, L.grove.z, 0.4, 1.5, 0.06); S('BookStand', L.grove.x, L.grove.z, Math.PI, 1, 0.08, 0.4); S('StatueStag', L.grove.x - 9.5, L.grove.z - 3, 1.2, 1, -0.1, 0.9); S('Bricks', L.grove.x + 4, L.grove.z + 2.5, 1, 1); S('Pot2Broken', L.grove.x - 3.2, L.grove.z + 3.4, 2, 1);
  L.altar = { id: 'altar', x: L.grove.x, z: L.grove.z + 0.15 };
  // Ork-Lager: Ruinenring mit Öffnung nach Südwesten
  const open = Math.atan2(-51 - L.camp.z, 47 - L.camp.x);
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * Math.PI * 2;
    let da = Math.abs(((a - open + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
    if (da < 0.5) continue;
    const x = L.camp.x + Math.cos(a) * L.camp.r, z = L.camp.z + Math.sin(a) * L.camp.r, rot = Math.PI / 2 - a;
    const n = r() < 0.25 ? 'WallDoubleBroken' : r() < 0.5 ? 'WallBroken' : 'Wall';
    L.statics.push({ n, x, z, rot, s: 1.85, dy: -0.05 });
    L.col.addSeg(x - Math.cos(rot) * 1.85, z + Math.sin(rot) * 1.85, x + Math.cos(rot) * 1.85, z - Math.sin(rot) * 1.85, 0.3, 'wall');
  }
  S('Banner_1', L.camp.x - 2, L.camp.z - 9, 0.5, 1.6, 4.2); S('Banner_2', L.camp.x + 7, L.camp.z - 5, -1.2, 1.6, 4.2); S('WeaponStand', L.camp.x + 6, L.camp.z + 4, -2, 1.2, 0, 0.7); S('Cauldron', L.camp.x - 5, L.camp.z + 3, 0, 1.3, 0, 0.6);
  S('CrateWooden', L.camp.x + 8.5, L.camp.z - 1, 0.3, 1.2, 0, 0.6); S('Barrel', L.camp.x + 8.2, L.camp.z + 0.6, 0, 1.2, 0, 0.45); S('Skull', L.camp.x - 1.5, L.camp.z + 6, 1, 2); S('Skull', L.camp.x + 3, L.camp.z - 7, 2, 2.4); S('Cart', L.camp.x - 8, L.camp.z - 4, 1, 1, 0, 1.2);
  for (const [dx, dz] of [[-2, -9], [7, -5]]) { L.statics.push({ n: '_pole', x: L.camp.x + dx, z: L.camp.z + dz, rot: 0, s: 1, dy: 0 }); L.col.addCircle(L.camp.x + dx, L.camp.z + dz, 0.2, 'prop'); }
  L.fire = { x: L.camp.x - 1, z: L.camp.z + 1 };
  L.col.addCircle(L.fire.x, L.fire.z, 0.9, 'fire');
  L.bossChest = { id: 'c_boss', x: L.camp.x + 3, z: L.camp.z - 3, rot: -2.3 };
  // Dungeon-Tor: Felswand mit gotischem Bogen, daneben die Turmruine als Landmarke
  const G = L.gate;
  for (let i = -4; i <= 4; i++) { if (i === 0) continue; const x = G.x + i * 4.6, z = G.z - 2.5 - Math.abs(i) * 0.7 + r() * 1.5; S(i % 2 ? 'Rock_Big_1' : 'Rock_Big_2', x, z, r() * 6, 2.0 + r() * 0.6, -0.8, 4.2); }
  for (let i = -3; i <= 3; i++) S(i % 2 ? 'Rock_Big_2' : 'Rock_Big_1', G.x + i * 5 + 2, G.z - 8 - r() * 2, r() * 6, 2.8, -0.5, 5);
  S('ArchGothic', G.x, G.z, 0, 1.55, 0); S('WallArchGothic', G.x, G.z - 0.9, 0, 1.6, 0.0);
  L.col.addSeg(G.x - 2.6, G.z, G.x - 1.7, G.z, 0.5, 'wall'); L.col.addSeg(G.x + 1.7, G.z, G.x + 2.6, G.z, 0.5, 'wall');
  L.gateDoorCol = L.col.addSeg(G.x - 1.7, G.z - 0.2, G.x + 1.7, G.z - 0.2, 0.35, 'gate');
  L.col.addSeg(G.x - 2.2, G.z - 4.5, G.x + 2.2, G.z - 4.5, 0.6, 'wall');
  for (let x = -2; x <= 2; x += 2) for (let z = 2; z <= 6; z += 2) S('FloorSquareLarge', G.x + x, G.z + z, 0, 1.0, 0.05);
  S('Stairs', G.x, G.z + 8, Math.PI, 1.0, -0.75); S('ColumnRound', G.x - 3.6, G.z + 3, 0, 1.1, -0.2, 0.45); S('ColumnRound', G.x + 3.6, G.z + 3, 0, 1.1, -0.2, 0.45); S('StatueFox', G.x - 6.5, G.z + 5.5, 0.4, 1.1, -0.1, 0.8); S('StatueFox', G.x + 6.5, G.z + 5.5, -0.4, 1.1, -0.1, 0.8);
  L.torches = [{ x: G.x - 3.6, z: G.z + 3, y: 4.6 }, { x: G.x + 3.6, z: G.z + 3, y: 4.6 }];
  // Turmruine (3 Stockwerke Bruchstein + Dach)
  L.towerPieces = [];
  for (let lvl = 0; lvl < 3; lvl++) for (let s = 0; s < 4; s++) for (const k of [-1, 1]) {
    const a = s * Math.PI / 2, lx = k, lz = 2;
    const wx = lx * Math.cos(a) + lz * Math.sin(a), wz = -lx * Math.sin(a) + lz * Math.cos(a);
    const door = lvl === 0 && s === 0 && k === 1;
    L.towerPieces.push({ n: door ? 'WallUnevenBrickDoorRound' : (lvl + s + (k > 0 ? 1 : 0)) % 3 === 1 ? 'WallUnevenBrickWindowThinRound' : 'WallUnevenBrickStraight', x: wx, y: lvl * 3.12, z: wz, r: a });
    if (lvl === 0 && !door) L.col.addSeg(L.tower.x + wx - Math.cos(a), L.tower.z + wz + Math.sin(a), L.tower.x + wx + Math.cos(a), L.tower.z + wz - Math.sin(a), 0.25, 'wall');
  }
  L.towerPieces.push({ n: 'RoofTowerRoundTiles', x: 0, y: 9.36, z: 0, r: 0, s: 0.92 });
  // Jägerhütte: Holzstapel
  S('AxeBronze', L.hut.x + 4.5, L.hut.z + 3, 1, 1.2); S('CrateWooden', L.hut.x + 3.6, L.hut.z + 4.2, 0.5, 1, 0, 0.5); S('Barrel', L.hut.x - 3.4, L.hut.z + 3.6, 0, 1, 0, 0.4);
  // Start: Wegweiser-Steine
  S('ColumnRoundShort', L.start.x - 2.6, L.start.z - 5, 0, 1, -0.1, 0.35); S('ColumnRoundShort', L.start.x + 2.6, L.start.z - 5, 0, 1, -0.1, 0.35);

  // --- Laternen entlang der Wege
  L.lanterns = [];
  for (const p of L.paths) {
    let acc = 8, side = 1;
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, az] = p[i], [bx, bz] = p[i + 1], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
      let t = acc;
      while (t < len) {
        const x = ax + ux * t - uz * 2.4 * side, z = az + uz * t + ux * 2.4 * side;
        if (Math.hypot(x - L.hamlet.x, z - L.hamlet.z) > 4 && Math.hypot(x - L.camp.x, z - L.camp.z) > L.camp.r + 3 && Math.hypot(x - L.gate.x, z - L.gate.z) > 12) { L.lanterns.push({ x, z, rot: Math.atan2(-uz * side, ux * side) + Math.PI / 2 }); L.col.addCircle(x, z, 0.22, 'lantern'); }
        side = -side; t += 24;
      }
      acc = t - len;
    }
  }

  // --- Bewuchs
  const free = (x, z, margin) => {
    for (const p of pads) if (Math.hypot(x - p.x, z - p.z) < p.r + margin) return false;
    if (Math.hypot(x - L.pond.x, z - L.pond.z) < L.pond.r + margin) return false;
    const f = L.field; if (x > f.x0 - 1 && x < f.x1 + 1 && z > f.z0 - 1 && z < f.z1 + 1) return false;
    return true;
  };
  const forest = (x, z) => {
    const d = Math.hypot(x, z);
    let f = smooth(-44, -62, x) * smooth(60, 30, Math.abs(z + 5));           // Westwald
    f = Math.max(f, smooth(22, 8, Math.hypot(x - 78, z + 8)) * 0.9);          // Wäldchen im Osten
    f = Math.max(f, smooth(20, 6, Math.hypot(x - 20, z - 74)) * 0.7);         // Wäldchen im Süden
    f = Math.max(f, smooth(18, 6, Math.hypot(x + 55, z + 62)) * 0.8);         // Nordwesten
    f = Math.max(f, smooth(100, 112, d));                                      // Rand
    return f;
  };
  L.forest = forest;
  L.trees = [];
  const tg = new Map(), tkey = (x, z) => Math.floor(x / 4) * 4096 + Math.floor(z / 4);
  const tryTree = (n, x, z, s, minD = 3.4) => {
    for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) { const a = tg.get(tkey(x + ix * 4, z + iz * 4)); if (a) for (const t of a) if (Math.hypot(t.x - x, t.z - z) < minD) return false; }
    const t = { n, x, z, rot: r() * 6.283, s };
    L.trees.push(t);
    const k = tkey(x, z); if (!tg.has(k)) tg.set(k, []); tg.get(k).push(t);
    if (Math.hypot(x, z) < R1 + 4) L.col.addCircle(x, z, (n.startsWith('Pine') ? 0.34 : 0.42) * s, 'tree');
    return true;
  };
  // Besondere Bäume
  tryTree('CherryBlossom_1', L.grove.x + 9.5, L.grove.z + 4.5, 0.75); tryTree('CherryBlossom_1', L.grove.x - 4, L.grove.z - 10.5, 0.65);
  tryTree('TwistedTree_1', L.gate.x + 15, L.gate.z + 12, 0.6); tryTree('TwistedTree_1', L.camp.x - 17, L.camp.z + 9, 0.55);
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = L.camp.r + 2.5 + r() * 9; const x = L.camp.x + Math.cos(a) * d, z = L.camp.z + Math.sin(a) * d; if (L.pathDist(x, z) > 3.5) tryTree(r() < 0.5 ? 'DeadTree_1' : 'DeadTree_3', x, z, 0.6 + r() * 0.3, 4); }
  const MEADOW = ['CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_5', 'Birch_1', 'Birch_4', 'CommonTree_3', 'CommonTree_5'];
  const WOOD = ['Pine_1', 'Pine_3', 'Pine_5', 'Pine_5', 'CommonTree_3', 'CommonTree_1', 'Pine_1', 'CommonTree_5'];
  for (let i = 0; i < 5200; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 150, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const f = forest(x, z);
    if (r() > 0.03 + f * 0.9) continue;
    if (d > R1 + 8 && r() < 0.55) continue;
    if (L.pathDist(x, z) < 3.6 || !free(x, z, 2.5) || Math.hypot(x - L.camp.x, z - L.camp.z) < L.camp.r + 12) continue;
    if (Math.abs(x - L.gate.x) < 7 && z > L.gate.z && z < L.gate.z + 26) continue;
    // Höchstens zwei Arten je 40-m-Gebiet (spart Zeichenaufrufe)
    const hsh = ((Math.floor(x / 40) * 73856093) ^ (Math.floor(z / 40) * 19349663)) >>> 0;
    const list = f > 0.35 ? WOOD : MEADOW;
    const n = list[(hsh + (r() < 0.6 ? 0 : 3)) % list.length];
    tryTree(n, x, z, (d > R1 + 8 ? 1.1 : 0.75) + r() * 0.5, f > 0.35 ? 4.4 : 6);
  }
  // Gras, Blumen, Büsche, Felsen, Pilze
  L.grass = []; L.flowers = []; L.bushes = []; L.rocks = []; L.small = [];
  const GR = ['Grass_Common_Short', 'Grass_Common_Short', 'Grass_Common_Short', 'Grass_Common_Short', 'Grass_Common_Short', 'Grass_Common_Tall'];
  for (let i = 0; i < 2700; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * (R1 + 6), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (L.pathDist(x, z) < 1.7 || !free(x, z, -0.6)) continue;
    if (forest(x, z) > 0.5 && r() < 0.6) continue;
    L.grass.push({ n: GR[Math.floor(r() * GR.length)], x, z, rot: r() * 6.283, s: 0.5 + r() * 0.5 });
  }
  const FL = [['Flower_3_Single', 'Flower_3_Group'], ['Flower_1_Single', 'Flower_1_Group'], ['Flower_3_Single', 'Flower_7_Group'], ['Flower_1_Single', 'Flower_2_Group'], ['Flower_3_Single', 'Flower_4_Group']];
  for (let i = 0; i < 70; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * R1, cx = Math.cos(a) * d, cz = Math.sin(a) * d;
    if (forest(cx, cz) > 0.4) continue;
    const kind = FL[Math.floor(r() * FL.length)], n = 4 + Math.floor(r() * 6);
    for (let k = 0; k < n; k++) { const x = cx + (r() - 0.5) * 6, z = cz + (r() - 0.5) * 6; if (L.pathDist(x, z) < 1.4 || !free(x, z, 0)) continue; L.flowers.push({ n: k === 0 ? kind[1] : kind[0], x, z, rot: r() * 6.283, s: 0.4 + r() * 0.3 }); }
  }
  for (let i = 0; i < 200; i++) {
    if (i < 110 && i % 3 === 0) continue;
    const a = r() * 6.283, d = Math.sqrt(r()) * (R1 + 8), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (L.pathDist(x, z) < 2.6 || !free(x, z, 1.2)) continue;
    const f = forest(x, z);
    if (i < 110) { const n = ['Bush_Common', 'Bush_Common_Flowers', 'Bush_Large', 'Bush_Long_1'][Math.floor(r() * 4)], s = 0.7 + r() * 0.5; L.bushes.push({ n, x, z, rot: r() * 6.283, s }); if (n === 'Bush_Large') L.col.addCircle(x, z, 0.9 * s, 'bush'); }
    else if (i < 165) { const big = r() < 0.16; const n = big ? (r() < 0.5 ? 'Rock_Big_1' : 'Rock_Big_2') : ['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'][Math.floor(r() * 3)], s = big ? 0.6 + r() * 0.4 : 0.5 + r() * 0.6; L.rocks.push({ n, x, z, rot: r() * 6.283, s }); L.col.addCircle(x, z, (big ? 2.3 : 1.1) * s, 'rock'); }
    else if (f > 0.3) L.small.push({ n: r() < 0.5 ? 'Mushroom_Common' : 'Mushroom_RedCap', x, z, rot: r() * 6.283, s: 0.7 + r() * 0.8 });
  }
  for (let i = 0; i < 260; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * (R1 + 4), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (L.pathDist(x, z) < 1.8 || !free(x, z, 0)) continue;
    const f = forest(x, z);
    L.small.push({ n: f > 0.3 ? (r() < 0.7 ? 'Fern_1' : 'Plant_1_Big') : ['Clover_1', 'Plant_1', 'Plant_7_Big', 'Plant_1'][Math.floor(r() * 4)], x, z, rot: r() * 6.283, s: 0.6 + r() * 0.6 });
  }
  // Wegsteine
  L.stones = [];
  for (const [ax, az, bx, bz] of segs) { const len = Math.hypot(bx - ax, bz - az); for (let t = 3; t < len; t += 4 + r() * 5) { const x = ax + (bx - ax) * t / len + (r() - 0.5) * 2, z = az + (bz - az) * t / len + (r() - 0.5) * 2; L.stones.push({ n: ['RockPath_Round_Small_1', 'RockPath_Round_Small_2', 'RockPath_Square_Small_1', 'RockPath_Square_Small_2'][Math.floor(r() * 4)], x, z, rot: r() * 6.283, s: 0.9 + r() * 0.5 }); } }
  // Weizenfeld
  L.wheat = [];
  for (let x = L.field.x0 + 1.5; x < L.field.x1 - 1; x += 2.0) for (let z = L.field.z0 + 1.5; z < L.field.z1 - 1; z += 2.0) L.wheat.push({ n: 'Grass_Wheat', x: x + (r() - 0.5) * 0.5, z: z + (r() - 0.5) * 0.5, rot: r() * 6.283, s: 1.3 + r() * 0.3 });
  // Schilf am Teich
  for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = L.pond.r - 0.6 + r() * 2.2; L.grass.push({ n: 'Grass_Common_Tall', x: L.pond.x + Math.cos(a) * d, z: L.pond.z + Math.sin(a) * d, rot: r() * 6.283, s: 0.9 + r() * 0.5 }); }
  L.col.addCircle(L.pond.x, L.pond.z, L.pond.r - 2.2, 'water');

  // --- Gegnergruppen (erwachen, wenn ein Spieler nahe kommt) und friedliches Wild
  L.camps = [
    { id: 'wolfHof', x: 66, z: 22, mobs: ['wolf', 'wolf', 'wolf'] },
    { id: 'spinnenWald', x: -64, z: -2, mobs: ['spider', 'spider', 'spider'] },
    { id: 'wespenHain', x: L.grove.x, z: L.grove.z, mobs: ['wasp', 'wasp', 'wasp', 'wasp'], fly: true },
    { id: 'teich', x: 28, z: -9, mobs: ['snake', 'snake', 'spider'] },
    { id: 'rattenWeiler', x: L.houses[1].x, z: L.houses[1].z, mobs: ['rat', 'rat', 'rat', 'rat'], r: 9, tight: 2 },
    { id: 'rattenHuette', x: L.hut.x + 1.5, z: L.hut.z + 2, mobs: ['rat', 'rat', 'rat'], r: 9, tight: 1.5 },
    { id: 'torweg', x: -17, z: -50, mobs: ['wolf', 'wolf', 'spider', 'spider'] },
    { id: 'rudel', x: 28, z: -36, mobs: ['wolf', 'wolf', 'wolf', 'wolf'] },
    { id: 'torwache', x: L.gate.x + 2, z: L.gate.z + 13, mobs: ['spider', 'spider', 'snake', 'snake'] },
    { id: 'suedwald', x: 20, z: 72, mobs: ['spider', 'wasp', 'wasp'] },
    { id: 'huette', x: L.hut.x + 8, z: L.hut.z + 10, mobs: ['wolf', 'spider', 'spider'] },
  ];
  L.boss = { key: 'orc', x: L.camp.x + 2, z: L.camp.z - 2, guards: ['wolf', 'wolf'] };
  L.critters = [
    { k: 'stag', x: -14, z: 60 }, { k: 'deer', x: -18, z: 63 }, { k: 'deer', x: 22, z: 16 }, { k: 'fox', x: 12, z: 84 }, { k: 'deer', x: -30, z: -4 }, { k: 'stag', x: 40, z: -18 }, { k: 'fox', x: -58, z: 44 }, { k: 'deer', x: 70, z: 62 }, { k: 'frog', x: L.pond.x - 7.4, z: L.pond.z + 2 }, { k: 'frog', x: L.pond.x + 4, z: L.pond.z + 7 },
  ];
  return L;
}
