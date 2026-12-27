// Ebene 1 "Offenes Grasland": Zufallskarte als reine Daten (ohne Grafik). Gleicher Seed = gleiche Karte auf jedem Gerät.
// Simulation und Darstellung bauen beide auf diesem Layout auf.
import { makeRng } from './rng.js';
import { pickVariant } from './variant.js';
import { Colliders } from './collide.js';
import { Footprints, gridHeights } from './placing.js';
import { Wiese } from './wiese.js';
import { stube, bewohner } from './stuben.js';
import { passeAn } from './umriss.js';
import { ahnenhain } from './arenaplan.js';
import { waehleHoehle, baueHoehle, richteHoehleEin, hoehlenDach } from './hoehlenplan.js';
import { waehleOrte, schliesseAn, baueOrte, ankunft1, seeHoehe, SEE } from './weite1.js';

export const R1 = 158; // begehbarer Radius
export const FELD1 = { m: 400, n: 200 }; // Geländenetz: Kantenlänge in Metern, Felder je Seite (2-m-Raster)
const WEIT = R1 / 112; // die Abstände der Hauptorte sind für eine 112-m-Karte gedacht und wachsen mit
// Grundflächen der Bausteine (lokal x0, x1, z0, z1 in Metern, aus den Modellen gemessen): damit steht nichts ineinander
const FOOT1 = {
  AnvilLog: [-0.41, 0.52, -0.35, 0.47], AxeBronze: [-0.2, 0.1, -0.45, 0.45], Barrel: [-0.35, 0.35, -0.35, 0.35], BarrelApples: [-0.35, 0.35, -0.35, 0.35], BarrelHolder: [-0.68, 0.68, -0.35, 0.39],
  BearTrapClosed: [-0.56, 0.56, -0.59, 0.82], Bench: [-1.39, 1.39, -0.27, 0.27], BookStand: [-0.31, 0.31, -0.26, 0.26], Brick: [-0.25, 0.28, -0.16, 0.13], Bricks: [-1.06, 0.74, -0.79, 0.82], BucketMetal: [-0.24, 0.24, -0.21, 0.24], BucketWooden_1: [-0.22, 0.22, -0.2, 0.18],
  CageSmall: [-0.43, 0.42, -0.42, 0.46], Candles_1: [-0.38, 0.5, -0.47, 0.37], Candles_2: [-0.48, 0.5, -0.43, 0.56], Cart: [-1.35, 1.93, -1.79, 1.03], Cauldron: [-0.49, 0.49, -0.47, 0.47], ChainCoil: [-0.58, 0.49, -0.41, 0.5], ColumnRound: [-0.33, 0.33, -0.33, 0.33], ColumnRoundShort: [-0.25, 0.25, -0.25, 0.25],
  CrateWooden: [-0.43, 0.42, -0.45, 0.45], Dummy: [-0.4, 0.4, -0.29, 0.29], FarmCrateApple: [-0.36, 0.36, -0.21, 0.21], FarmCrateCarrot: [-0.36, 0.36, -0.36, 0.21], FarmCrateEmpty: [-0.36, 0.36, -0.21, 0.21], Pot1Broken: [-0.38, 0.37, -0.39, 0.39], Pot2: [-0.23, 0.23, -0.23, 0.23], Pot2Broken: [-0.23, 0.23, -0.23, 0.23], Pot3Broken: [-0.23, 0.23, -0.23, 0.23],
  PropWagon: [-0.98, 0.97, -3.15, 0.87], RW_Menhir: [-1.26, 1.25, -1.21, 1.18], RW_Sign: [-1.04, 1.05, -0.27, 0.3], RW_Stump: [-0.83, 0.92, -0.81, 0.81], RW_Well: [-1.73, 1.73, -1.16, 1.16], Rope_2: [-0.38, 0.42, -0.45, 0.4], Skull: [-0.22, 0.22, -0.31, 0.28], StallCartEmpty: [-2.11, 0.91, -0.53, 0.53], StallEmpty: [-0.92, 0.92, -0.46, 0.47],
  StatueFox: [-0.6, 0.75, -0.9, 0.77], StatueStag: [-1.71, 0.6, -0.6, 0.67], Stool: [-0.24, 0.24, -0.24, 0.24], TorchMetal: [-0.11, 0.11, 0, 0.39], WeaponStand: [-0.69, 0.69, -0.49, 0.49], Whetstone: [-0.56, 0.58, -0.37, 0.53],
};
const FLOORS1 = { FloorSquareLarge: [-0.99, 0.99, -0.99, 0.99], FloorSquares: [-1, 1, -1, 1], FloorDiamond: [-1, 1, -1, 1] };
// Bewegliche Dinge weichen aus, wenn der gewürfelte Platz schon belegt ist; Säulen, Mauern, Statuen und Platten bleiben, wo sie sind
const MOVABLE = /^(Barrel|Crate|FarmCrate|Stall|PropWagon|Bench|Cart|WeaponStand|Cauldron|CageSmall|AnvilLog|AxeBronze|Bucket|Whetstone|Dummy|Candles|Skull|Pot|Brick|Rope|ChainCoil|BearTrap|Stool|TorchMetal)/;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- Häuser aus Bausteinen
// Lokale Koordinaten: Tür in der Giebelwand bei +z. Maße w (x) und l (z) in Metern, Raster 2 m.
const HOUSE = {
  A: { w: 6, l: 8, roof: 'RoofRoundTiles6x8', gable: 'RoofFrontBrick6', chimney: [1.6, 5.2, -1.5] },
  B: { w: 6, l: 6, roof: 'RoofRoundTiles6x6', gable: 'RoofFrontBrick6', chimney: [-1.6, 5.2, 0.5] },
  C: { w: 4, l: 6, roof: 'RoofRoundTiles4x6', gable: 'RoofFrontBrick4', chimney: null },
};
// Stammhalbmesser der Bäume und Standfläche der Felsen auf Körperhöhe (0,45–1,9 m bzw. 0,3–1,6 m), gemessen an den Modellen aus Morgenhain.
// Felsen: [Halbmesser, Mitte x, Mitte z] – ihr Schwerpunkt liegt nicht immer im Ursprung. Alles je Größe 1.
const STAMM = {
  CommonTree_1: 0.42, CommonTree_3: 0.42, CommonTree_2: 0.4, CommonTree_4: 0.34, CommonTree_5: 0.38, Birch_1: 0.27, Birch_4: 0.27, Birch_2: 0.29, CherryBlossom_1: 0.58, CherryBlossom_2: 0.58,
  DeadTree_1: 0.48, DeadTree_2: 0.48, DeadTree_3: 0.42, Pine_1: 0.24, Pine_3: 0.24, Pine_2: 0.25, Pine_4: 0.28, Pine_5: 0.3, GiantPine_1: 0.7, GiantPine_3: 0.76, TallThick_1: 0.76, TallThick_3: 0.8, TwistedTree_1: 0.98, TwistedTree_2: 0.92
};
const FELS = { Rock_Medium_1: [1.16, -0.15, -0.03], Rock_Medium_2: [1.22, -0.25, 0.14], Rock_Medium_3: [1.16, -0.06, -0.09], Rock_Medium_4: [1.35, 0.3, 0.07], Rock_Big_1: [2.36, -0.04, 0.03], Rock_Big_2: [2.24, 0.08, 0.02] };
const felsKreis = (col, o, tag) => { const [rad, mx, mz] = FELS[o.n], c = Math.cos(o.rot), s = Math.sin(o.rot); return col.addCircle(o.x + (mx * c + mz * s) * o.s, o.z + (mz * c - mx * s) * o.s, rad * o.s, tag); };

export function housePieces(type, r, art) {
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
  // nur flache Ranken an die Wand: die Eck-Ranken des Pakets (PropVine5/6) sind über 1 m tief und ragten grün durch die Wand ins Haus
  if (r() < 0.8) add('PropVine2', -hw - 0.12, 2.4, 1 - r() * 2, -Math.PI / 2);
  if (r() < 0.8) add('PropVine1', hw + 0.12, 2.4, -1 + r() * 2, Math.PI / 2);
  if (r() < 0.6) add('PropVine1', hw - 1.1, 2.4, hl + 0.12, 0);
  // Einrichtung und Stellflächen (stuben.js): eigene Liste, wird nur aus der Nähe und durch die Tür gezeichnet; die Truhe steht hinten in der Mitte
  if (type === 'C') { r(); r(); }   // zwei Würfe der früheren Einrichtung: ohne sie würde jede Karte anders ausfallen
  const inner = [type === 'C' ? { x: 0.98, z: -1.2, rot: -Math.PI / 2 } : { x: -0.2, z: -hl + 1.0, rot: 0 }], { furniture, moebel, rauchfang } = stube(type, art);
  return { pieces: P, furniture, moebel, rauchfang, segs, inner, w: T.w, l: T.l };
}

// ---------------------------------------------------------------- Layout
// Jeder Run würfelt die Karte neu: Lage von Start, Tor, Riesenlager, Weiler, Hof, Teich, Steinkreis, Hütte, Wachtürmen,
// Ruinen und Schrein, dazu Wege, Hügel, Wälder, Gegnergruppen und Beute. Alles hängt nur am Seed.
export const FLOOR2 = 3.14; // Höhe des Obergeschosses der Wachtürme über dem Turmboden

// Turm aus Bruchstein: Wandteile (je 2 m breit), Tür an der Vorderseite (+z, rechts der Mitte)
function towerShell(levels, door = true) {
  const pieces = [], segs = [];
  for (let lvl = 0; lvl < levels; lvl++) for (let s = 0; s < 4; s++) for (const k of [-1, 1]) {
    const a = s * Math.PI / 2, wx = k * Math.cos(a) + 2 * Math.sin(a), wz = -k * Math.sin(a) + 2 * Math.cos(a);
    const isDoor = door && lvl === 0 && s === 0 && k === 1, c = Math.cos(a), sn = Math.sin(a);
    pieces.push({ n: isDoor ? 'WallUnevenBrickDoorRound' : (lvl * 3 + s * 2 + (k > 0 ? 1 : 0)) % 3 === 1 ? 'WallUnevenBrickWindowThinRound' : 'WallUnevenBrickStraight', x: wx, y: lvl * 3.12, z: wz, r: a });
    if (isDoor) pieces.push({ n: 'DoorFrameRoundBrick', x: wx, y: 0, z: wz, r: a });
    if (lvl === 0) { if (isDoor) segs.push([wx - c, wz + sn, wx - 0.66 * c, wz + 0.66 * sn], [wx + 0.66 * c, wz - 0.66 * sn, wx + c, wz - sn]); else segs.push([wx - c, wz + sn, wx + c, wz - sn]); }
  }
  return { pieces, segs };
}

// Liegt der Punkt in einem Haus oder Wachturm (rand = Abstand zur Wand außen)?
export const imHaus = (L, x, z, rand = 0) => L.houses.some(h => innen(h, x, z, h.w / 2 + rand, h.l / 2 + rand)) || L.towers.some(t => innen(t, x, z, 2.1 + rand, 2.1 + rand));
const innen = (o, x, z, a, b) => { const c = Math.cos(o.rot), s = Math.sin(o.rot), dx = x - o.x, dz = z - o.z; return Math.abs(dx * c - dz * s) < a && Math.abs(dx * s + dz * c) < b; };

export function makeLayout1(seed = 1337) {
  const r = makeRng(seed);
  const V0 = pickVariant(1, seed), L = { key: 'wiese', offen: true, name: 'Offenes Grasland', R: R1, seed, level: 1, variant: V0.id, variantName: V0.name };   // Stimmung aus dem Seed: Tag, Nacht, Herbst, Gewitter
  const pol = (a, d) => ({ x: Math.cos(a) * d, z: Math.sin(a) * d });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const rnd = (a, b) => a + r() * (b - a);
  const pick = (list) => list[Math.floor(r() * list.length)];
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);   // Drehung, bei der die lokale Vorderseite (+z) zum Ziel zeigt
  // Lokales Koordinatensystem eines Ortes: toW (lokal -> Welt) und toL (Welt -> lokal)
  const frame = (o) => { const c = Math.cos(o.rot), s = Math.sin(o.rot); o.toW = (lx, lz) => [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; o.toL = (x, z) => { const dx = x - o.x, dz = z - o.z; return [dx * c - dz * s, dx * s + dz * c]; }; return o; };
  L.sun = { x: -0.45, y: 0.62, z: -0.64 };

  // ---- Orte würfeln: Start am Rand, Tor ungefähr gegenüber, das Lager des Riesen seitlich davon
  const a0 = r() * Math.PI * 2, side = r() < 0.5 ? 1 : -1;
  L.start = pol(a0, R1 - 16); L.start.yaw = Math.atan2(L.start.x, L.start.z);
  const ag = a0 + Math.PI + rnd(-0.45, 0.45);
  L.gate = frame({ ...pol(ag, R1 - 27), rot: 0 }); L.gate.rot = face(L.gate.x, L.gate.z, 0, 0); frame(L.gate);
  const ac = ag + side * rnd(0.95, 1.3);
  L.camp = { ...pol(ac, rnd(68, 74) * WEIT + 6), r: 18.5 };
  L.cross = pol(r() * 6.283, rnd(0, 14));
  const sites = [L.start, L.gate, L.camp, L.cross];
  const place = (aMin, aMax, dMin, dMax, minD) => {
    let p = null;
    for (let i = 0; i < 80; i++) { p = pol(rnd(aMin, aMax), rnd(dMin, dMax)); const relax = i > 50 ? 0.7 : 1; if (sites.every(q => dist(q, p) > minD * relax)) break; }
    sites.push(p); return p;
  };
  { const t = rnd(0.34, 0.46), o = rnd(-9, 9), nx = -Math.sin(ag), nz = Math.cos(ag); L.grove = { x: L.cross.x + (L.gate.x - L.cross.x) * t + nx * o, z: L.cross.z + (L.gate.z - L.cross.z) * t + nz * o }; sites.push(L.grove); }
  L.hamlet = place(a0 + side * 0.8, a0 + side * 1.4, 54, 74, 34);
  L.farm = place(a0 - side * 1.35, a0 - side * 0.75, 54, 74, 34);
  L.hut = place(ac + Math.PI - 0.8, ac + Math.PI + 0.8, 108, 128, 34);

  // ---- Wege: geschwungene Linien zwischen den Orten. Erst die Hauptwege, dann die Nebenorte abseits davon.
  const way = (a, b, bend = 0.13) => {
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1, n = Math.max(2, Math.round(len / 17)), pts = [[a.x, a.z]]; let o = 0;
    for (let i = 1; i < n; i++) { const t = i / n; o = o * 0.35 + (r() - 0.5) * len * bend; pts.push([a.x + dx * t - dz / len * o, a.z + dz * t + dx / len * o]); }
    pts.push([b.x, b.z]); return pts;
  };
  const toward = (a, b, d) => { const l = dist(a, b) || 1; return { x: a.x + (b.x - a.x) / l * d, z: a.z + (b.z - a.z) / l * d }; };
  const gateFront = (() => { const [x, z] = L.gate.toW(0, 9); return { x, z }; })();
  const campDoor = toward(L.camp, L.grove, L.camp.r + 1.5);
  L.paths = []; const segs = [];
  const addPath = (p) => { L.paths.push(p); for (let i = 0; i < p.length - 1; i++) segs.push([p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]]); };
  L.pathDist = (x, z) => {
    let best = 1e9;
    for (const [ax, az, bx, bz] of segs) {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) best = d;
    }
    return best;
  };
  for (const p of [way(pol(a0, R1 - 7), L.start, 0), way(L.start, L.cross), way(L.cross, L.hamlet), way(L.cross, L.farm), way(L.cross, L.grove), way(L.grove, gateFront), way(L.grove, campDoor), way(L.hamlet, toward(L.hut, L.hamlet, 5))]) addPath(p);
  // Die großen Orte (weite1.js): erst die Plätze, dann die Wege dorthin
  { const bei = (o, rad) => ({ x: o.x, z: o.z, r: rad }), feldMitte = toward(L.farm, L.cross, -17), dahinter = L.gate.toW(0, -8);
    const feld = [bei(L.start, 11), bei(L.gate, 20), { x: dahinter[0], z: dahinter[1], r: 24 }, bei(L.camp, 27), bei(L.cross, 9), bei(L.grove, 14), bei(L.hamlet, 21), bei(L.farm, 17), bei(feldMitte, 15), bei(L.hut, 13)];
    L.gross = waehleOrte({ L, r, R: R1, feld, pol, frame });
    schliesseAn({ L, O: L.gross, knoten: [L.cross, L.grove, campDoor, L.hamlet, L.farm, toward(L.hut, L.hamlet, 5), toward(L.start, L.cross, 12), toward(L.cross, L.start, 40)], feld, addPath, way, face, frame });
    for (const o of L.gross) sites.push(o); L.ort = Object.fromEntries(L.gross.map(o => [o.k, o])); }
  // Nebenorte: mindestens 11 m neben jedem Hauptweg
  const placeOff = (aMin, aMax, dMin, dMax, minD) => { let p = null; for (let i = 0; i < 120; i++) { p = pol(rnd(aMin, aMax), rnd(dMin, dMax)); const relax = i > 80 ? 0.7 : 1; if (sites.every(q => dist(q, p) > Math.max(minD * relax, (q.tor ? q.r : 0) + 11)) && L.pathDist(p.x, p.z) > 11 * relax) break; } sites.push(p); return p; };
  L.pond = { ...placeOff(0, 6.283, 24, 96, 27), r: rnd(7.5, 9.5) };
  L.tower = (() => { const [x, z] = L.gate.toW(-13 * side, 5); return frame({ x, z, rot: L.gate.rot + 0.5 }); })(); sites.push(L.tower);   // Turmruine neben dem Tor (Landmarke)
  L.towers = [0, 1, 2, 3].map(i => { const p = i === 0 ? placeOff(ac - side * 0.9, ac - side * 0.35, 50, 90, 24) : placeOff(0, 6.283, i === 3 ? 110 : 48, i === 3 ? 140 : 124, 26); return frame({ id: 'wt' + i, ...p, rot: face(p.x, p.z, L.cross.x, L.cross.z) + rnd(-0.4, 0.4) }); });
  L.ruins = [0, 1, 2, 3].map(i => { const p = placeOff(0, 6.283, 34, 134, 24); return frame({ id: 'ru' + i, ...p, rot: r() * 6.283 }); });
  L.shrine = (() => { const p = placeOff(0, 6.283, 30, 100, 26); return frame({ ...p, rot: face(p.x, p.z, L.grove.x, L.grove.z) }); })();
  // Nebenwege zu Schrein und Wachtürmen
  addPath(way(L.grove, toward(L.shrine, L.grove, 4), 0.08));
  for (const T of L.towers) { const near = [L.cross, L.hamlet, L.farm, L.grove, campDoor, ...L.gross.map(o => { const [x, z] = o.toW(0, o.tor); return { x, z }; })].reduce((b, p) => dist(p, T) < dist(b, T) ? p : b); const [dx, dz] = T.toW(1, 4.5); addPath(way(near, { x: dx, z: dz }, 0.08)); }

  // ---- Moosgrotte (hoehlenplan.js): begehbare Höhle im Berg am Kartenrand, wo am meisten Platz ist; ein Weg führt bis vor das Tor
  const HG = L.grotte = waehleHoehle(1, { seed, R: R1 - 9, orte: [...sites.map(q => ({ x: q.x, z: q.z, r: (q.r || 8) + 3 })), ...segs.flatMap(([ax, az, bx, bz]) => [[ax, az], [bx, bz]]).map(([x, z]) => ({ x, z, r: 6 }))] });
  { const e = HG.eingaenge[0], [x, z] = e.toW(0, 10), [x1, z1] = e.toW(0, 1.5), V = { x, z }, near = L.paths.flat().map(([a, b]) => ({ x: a, z: b })).reduce((b, p) => dist(p, V) < dist(b, V) ? p : b); addPath([...way(near, V, 0.08), [x1, z1]]); sites.push({ x: e.x, z: e.z, r: 11 }); }

  // ---- Gelände: Wellen mit gewürfelter Lage und ein paar Hügel und Senken
  const ph = [r() * 6.283, r() * 6.283, r() * 6.283, r() * 6.283];
  const hills = Array.from({ length: 12 }, () => ({ ...pol(r() * 6.283, R1 * Math.sqrt(rnd(0.03, 0.8))), h: rnd(-1.4, 4.2), w: rnd(14, 28) }));
  const raw = (x, z) => { let h = Math.sin(x * 0.045 + ph[0]) * Math.cos(z * 0.038 + ph[1]) * 1.4 + Math.sin(x * 0.11 + z * 0.07 + ph[2]) * 0.3 + Math.cos(z * 0.09 - x * 0.03 + ph[3]) * 0.45; for (const k of hills) { const d2 = (x - k.x) ** 2 + (z - k.z) ** 2; if (d2 < k.w * k.w * 6) h += k.h * Math.exp(-d2 / (k.w * k.w)); } return h; };
  const pads = [];
  const pad = (x, z, rad) => { const p = { x, z, r: rad, h: raw(x, z) }; pads.push(p); return p; };
  const SE = L.ort.see || null; if (SE) { SE.h = raw(SE.x, SE.z); SE.wasser = SE.h - 0.45; }
  const AQ = L.ort.aqua || null; if (AQ) { const [a, b] = [AQ.toW(-15, 0), AQ.toW(15, 0)]; AQ.h = (raw(AQ.x, AQ.z) + raw(...a) + raw(...b)) / 3; }
  const teichH = raw(L.pond.x, L.pond.z), tw = [ph[0], ph[2]];   // rund um den Teich eben, damit das Wasser auf allen Seiten ein Ufer hat
  L.heightAt = (x, z) => {
    let h = raw(x, z); const px = x - L.pond.x, pz = z - L.pond.z; let dp = Math.hypot(px, pz);
    if (dp < L.pond.r + 13) h += (teichH - h) * smooth(L.pond.r + 13, L.pond.r + 3.5, dp);
    if (AQ) { const [a, b] = AQ.toL(x, z), k = smooth(33, 25, Math.abs(a)) * smooth(10, 4, Math.abs(b)); h += (AQ.h - h) * k; }   // unter dem Aquädukt eben, damit die Bögen fluchten
    if (SE) h = seeHoehe(SE, h, SE.h, x, z, smooth);
    for (const p of pads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 7) h += (p.h - h) * smooth(p.r + 7, p.r, d); }
    // Unter Häusern und Türmen gilt allein deren Höhe: die Ausläufer der Nachbarplätze hoben sonst den Boden bis zu 60 cm in die Stube
    for (const p of pads) if (p.fest) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 4.6) h += (p.h - h) * smooth(p.r + 4.6, p.r + 1, d); }
    if (dp < L.pond.r + 6 && dp > 2) { const a = Math.atan2(pz, px); dp += 0.75 * Math.sin(a * 2 + tw[0]) + 0.5 * Math.sin(a * 3 + tw[1]) + 0.28 * Math.sin(a * 7 + tw[0] * 2); }   // Buchten statt eines Kreises
    if (dp < L.pond.r + 4) h -= 1.5 * smooth(L.pond.r + 4, L.pond.r - 2, dp);
    const d = Math.hypot(x, z);
    if (d > R1 - 6) h += (d - R1 + 6) * 0.3 * (0.75 + 0.25 * Math.sin(x * 0.13 + z * 0.09));
    return h;
  };

  // ---- Häuser: drei im Weiler um den Platz, eines am Hof, die Jägerhütte im Wald
  const houseSpecs = [];
  { const used = [Math.atan2(L.cross.z - L.hamlet.z, L.cross.x - L.hamlet.x), Math.atan2(L.hut.z - L.hamlet.z, L.hut.x - L.hamlet.x)];
    const adiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    ['A', 'B', 'A'].forEach((type, i) => { let a = 0, best = -9; for (let t = 0; t < 60; t++) { const w = r() * 6.283, frei = Math.min(...used.map((u, j) => adiff(w, u) - (j < 2 ? 0.55 : 1.25))); if (frei > best) { best = frei; a = w; } if (frei > 0) break; } used.push(a); const d = rnd(11.5, 13.5); houseSpecs.push({ id: 'h' + (i + 1), type, x: L.hamlet.x + Math.cos(a) * d, z: L.hamlet.z + Math.sin(a) * d, to: [L.hamlet.x, L.hamlet.z] }); }); }
  { const out = toward(L.farm, L.cross, -1), nx = -(out.z - L.farm.z), nz = out.x - L.farm.x; houseSpecs.push({ id: 'h4', type: 'A', x: L.farm.x + nx * 8 * side, z: L.farm.z + nz * 8 * side, to: [L.farm.x, L.farm.z] }); }
  houseSpecs.push({ id: 'h5', type: 'C', x: L.hut.x, z: L.hut.z, to: [L.hamlet.x, L.hamlet.z] });
  // Lindenau: drei weitere Häuser um den Platz mit der Linde, eine Seite bleibt zum Weg hin offen (plan = Bauplan in dorf.js)
  if (L.ort.linde) { const o = L.ort.linde; [['h6', 'A', 'h4', -2.45, 14.0], ['h7', 'B', 'h2', 2.55, 13.4], ['h8', 'A', 'h3', -0.62, 14.4]].forEach(([id, type, plan, a, d]) => { const [x, z] = o.toW(Math.cos(a) * d, Math.sin(a) * d * 0.98); houseSpecs.push({ id, type, plan, x, z, to: [o.x, o.z] }); }); }
  L.col = new Colliders(8, R1); L.colUp = new Colliders(8, R1);
  L.houses = []; L.chests = []; L.tueren = [];   // tueren: schmale Durchgänge für die Wegsuche der Gegner { x, z, ux, uz } mit Achse
  const wer = bewohner(seed);
  for (const s of houseSpecs) {
    const rot = face(s.x, s.z, s.to[0], s.to[1]);
    const hp = housePieces(s.type, r, wer[s.id]);
    const p = pad(s.x, s.z, Math.max(hp.w, hp.l) / 2 + 1.2); p.fest = true;
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const toW = (lx, lz) => [s.x + lx * cos + lz * sin, s.z - lx * sin + lz * cos];
    for (const [ax, az, bx, bz] of hp.segs) { const [wx, wz] = toW(ax, az), [vx, vz] = toW(bx, bz); L.col.addSeg(wx, wz, vx, vz, 0.2, 'wall'); }
    for (const [ax, az, bx, bz, rad] of hp.moebel) L.col.addSeg(...toW(ax, az), ...toW(bx, bz), rad, 'moebel').niedrig = 2;
    const H = { ...s, rot, y: p.h + 0.04, pieces: hp.pieces, furniture: hp.furniture, rauchfang: hp.rauchfang, bewohner: wer[s.id], w: hp.w, l: hp.l, toW };
    L.houses.push(H);
    { const [tx, tz] = toW(-hp.w / 2 + 1 + Math.floor(hp.w / 4) * 2, hp.l / 2); L.tueren.push({ x: tx, z: tz, ux: sin, uz: cos }); }
    const c = hp.inner[0]; const [cx, cz] = toW(c.x, c.z);
    L.chests.push({ id: 'c_' + s.id, x: cx, z: cz, y: H.y + 0.03, rot: rot + c.rot, house: s.id });
    L.col.addCircle(cx, cz, 0.45, 'chest');
  }
  pad(L.hamlet.x, L.hamlet.z, 5); pad(L.grove.x, L.grove.z, 8); { const p = pad(L.camp.x, L.camp.z, L.camp.r + 1), dx = campDoor.x - L.camp.x, dz = campDoor.z - L.camp.z, l = Math.hypot(dx, dz), q = pad(L.camp.x - dx / l * (L.camp.r + 3), L.camp.z - dz / l * (L.camp.r + 3), 7); q.h = p.h; }   // hinten auch unter der Ahneneiche eben
  pad(gateFront.x, gateFront.z, 12); pad(L.tower.x, L.tower.z, 5); pad(L.start.x, L.start.z, 9);
  for (const T of L.towers) { const p = pad(T.x, T.z, 4); p.fest = true; T.y = p.h; } for (const R of L.ruins) pad(R.x, R.z, 6.5); pad(L.shrine.x, L.shrine.z, 6.5);
  for (const o of L.gross) if (o.eben) pad(o.x, o.z, o.eben);

  // ab hier stehen alle ebenen Plätze fest: Höhen ab jetzt genau auf dem sichtbaren Geländenetz (400 m, 2-m-Raster, siehe world1.js)
  { const e = HG.eingaenge[0], [x, z] = e.toW(0, 1), P = pad(x, z, 9.5); P.fest = false; HG.y0 = P.h = L.heightAt(...e.toW(0, 4)); }
  // Boden unter den Füßen: draußen das Gelände, in der Grotte deren Boden. oberAt ist immer das sichtbare Gelände, oberFein dasselbe ohne Raster (feines Netz am Tor)
  { const ohne = L.heightAt; L.oberFein = (x, z) => hoehlenDach(HG, x, z, ohne(x, z)); const ober = L.oberAt = gridHeights(L.oberFein, FELD1.m, FELD1.n), ab = (HG.abstandMitte - 14) ** 2; L.heightAt = (x, z) => { const u = x * x + z * z > ab ? HG.boden(x, z) : null; return u ?? ober(x, z); }; }
  L.drin = HG.drin; L.ceilAt = (x, z) => x * x + z * z > 16900 ? HG.decke(x, z) : Infinity; baueHoehle(HG, L, R1);

  // ---- Feste Objekte (Name, Position, Drehung, Größe, Höhenversatz); col = Kollisionsradius
  L.statics = []; L.inner = [];
  // Längliche Dinge bekommen eine Kapsel entlang ihrer Achse statt eines Kreises (sonst stößt man seitlich an Luft und läuft an den Enden hindurch):
  // [halbe Länge der Mittellinie, Radius, Achse, Mitte auf der Achse]  – Maße aus den Modellen
  const LONG = { PropWagon: [0.75, 0.8, 'z', -1.95], Bench: [1.1, 0.3, 'x', 0], StallEmpty: [0.55, 0.45, 'x', 0], StallCartEmpty: [1.0, 0.5, 'x', -0.6], StatueStag: [0.5, 0.55, 'x', 0], RW_Well: [0.6, 1.0, 'x', 0], BarrelHolder: [0.35, 0.38, 'x', 0], WeaponStand: [0.3, 0.5, 'x', 0], Whetstone: [0.15, 0.45, 'x', 0], Cart: [0.35, 1.0, 'x', 0.3] };
  const taken = new Footprints(FOOT1); L.taken = taken;
  for (const h of L.houses) taken.add(taken.rect(h.x, h.z, h.w / 2, h.l / 2, h.rot), 'haus');   // auch das Innere der Häuser ist belegt (dort stehen die Möbel)
  for (const T of L.towers) taken.add(taken.rect(T.x, T.z, 2.15, 2.15, T.rot), 'haus');
  const hold = (n, x, z, s = 1) => taken.add(taken.of(n, x, z, 0, s), 'frei');   // Platz vorab freihalten
  // on = Baustein, auf dem dieser steht (Höhe und Lage richten sich nach ihm). Gibt den Eintrag zurück, null = kein Platz gefunden.
  const S = (n, x, z, rot = 0, s = 1, dy = 0, col = 0, on = null) => {
    const e = { n, x, z, rot, s, dy }; if (on) e.on = on;
    else if (MOVABLE.test(n)) { taken.sync(L.col, /prop/); const pd = Math.min(L.pathDist(x, z), 1.9) - 0.05; if (!taken.fit(e, 3, 0.05, (px, pz) => L.pathDist(px, pz) > pd)) return null; }
    L.statics.push(e); if (on) return e;
    ({ x, z } = e); taken.add(taken.of(n, x, z, rot, s), 'ding'); if (!col) return e;
    const g = LONG[n], c = Math.cos(rot), sn = Math.sin(rot); let k;
    if (g) { const ax = g[2] === 'x' ? c : sn, az = g[2] === 'x' ? -sn : c, h = g[0] * s, m = g[3] * s; k = L.col.addSeg(x + ax * (m - h), z + az * (m - h), x + ax * (m + h), z + az * (m + h), g[1] * s, 'prop'); }
    else k = L.col.addCircle(x, z, col, 'prop');
    k.of = e; return e; };
  const SL = (o, n, lx, lz, rot = 0, s = 1, dy = 0, col = 0) => { const [x, z] = o.toW(lx, lz); return S(n, x, z, o.rot + rot, s, dy, col); };   // in lokalen Koordinaten eines Ortes
  // Weiler: Dorfplatz mit Marktstand, Wagen, Fässern
  { const h = L.hamlet; hold('RW_Well', h.x + 0.6, h.z - 1.3, 1.25);   // der Ziehbrunnen kommt später dazu
    // Große Stücke stehen nicht auf dem Weg: Sie rücken auf ihrem Kreis um den Brunnen weiter, bis Weg, Häuser und Nachbarn frei sind
    const steht = [[h.x + 0.6, h.z - 1.3, 1.7]], D = (n, x, z, rot, rr, col) => { const dx = x - h.x, dz = z - h.z; let bx = x, bz = z; for (let i = 0; i < 40; i++) { const a = (i % 2 ? 1 : -1) * ((i + 1) >> 1) * 0.16, c = Math.cos(a), sn = Math.sin(a), k = 1 + (i > 24 ? 0.15 : 0), X = h.x + (dx * c - dz * sn) * k, Z = h.z + (dx * sn + dz * c) * k, p = { x: X, z: Z }; if (L.pathDist(X, Z) < rr + 0.8 || steht.some(q => Math.hypot(q[0] - X, q[1] - Z) < q[2] + rr)) continue; L.col.resolve(p, rr); if (Math.hypot(p.x - X, p.z - Z) > 0.02) continue; bx = X; bz = Z; break; }
      steht.push([bx, bz, rr]); return S(n, bx, bz, rot, 1, 0, col); };
    D('PropWagon', h.x + 1.5, h.z + 2, r() * 6, 1.5, 1.2); S('Barrel', h.x - 3, h.z - 1, 0, 1, 0, 0.4); S('CrateWooden', h.x - 3.6, h.z + 0.2, 0.4, 1, 0, 0.5); S('BarrelApples', h.x - 2.4, h.z - 2.2, 1, 1, 0, 0.4);
    D('StallEmpty', h.x + 4.4, h.z - 3.6, r() * 6, 1.1, 1.0); D('StallCartEmpty', h.x - 1.5, h.z + 5.2, r() * 6, 1.5, 1.0); D('BarrelHolder', h.x + 2.6, h.z + 5.4, 1.2, 0.7, 0.6); S('BucketMetal', h.x - 4.2, h.z - 2.6, 0, 1.2); S('FarmCrateCarrot', h.x + 5.4, h.z + 1.2, 0.4, 1.3, 0, 0.4); D('Bench', h.x - 0.5, h.z - 4.6, r() * 0.6, 0.9, 0.6); }
  // Hof: Feld mit Zaun, Vogelscheuche, Kisten
  const fence = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 2.06), rot = Math.atan2(-(bz - az), bx - ax); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; if (r() < 0.12) continue; L.statics.push({ n: 'PropWoodenFenceSingle', x: ax + (bx - ax) * t, z: az + (bz - az) * t, rot, s: 1, dy: 0 }); const t0 = i / n, t1 = (i + 1) / n; L.col.addSeg(ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1, 0.12, 'fence'); } };   // Kollision nur, wo ein Zaunfeld steht (Lücken sind begehbar)
  { const c = toward(L.farm, L.cross, -17), k = Math.min(1, (R1 - 20) / Math.hypot(c.x, c.z)); c.x *= k; c.z *= k;
    L.field = { x0: c.x - 8, z0: c.z - 8, x1: c.x + 8, z1: c.z + 8 }; const f = L.field;
    fence(f.x0 - 1, f.z0 - 1, f.x1 + 1, f.z0 - 1); fence(f.x1 + 1, f.z0 - 1, f.x1 + 1, f.z1 + 1); fence(f.x1 + 1, f.z1 + 1, f.x0 + 4, f.z1 + 1); fence(f.x0 - 1, f.z0 - 1, f.x0 - 1, f.z1 - 3);
    S('Dummy', c.x, c.z, r() * 6, 1.1, 0, 0.3); const fh = L.houses[3], [dx, dz] = fh.toW(2.6, fh.l / 2 + 1.6), [ex, ez] = fh.toW(-2.8, fh.l / 2 + 1.2);
    S('FarmCrateApple', dx, dz, 0.3, 1.4); S('FarmCrateEmpty', dx + 1.1, dz - 0.8, 1.1, 1.4); S('BucketWooden_1', ex, ez, 0, 1.2); S('Barrel', ex - 0.9, ez + 0.6, 0, 1, 0, 0.4); S('PropWagon', L.farm.x + 2, L.farm.z + 1.5, r() * 6, 1, 0, 1.2); S('AnvilLog', dx - 4.5, dz + 0.5, 1, 1, 0, 0.5); }
  // Steinkreis mit Altar
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; const short = i % 3 === 1; S(short ? 'ColumnRoundShort' : 'ColumnRound', L.grove.x + Math.cos(a) * 6.2, L.grove.z + Math.sin(a) * 6.2, r() * 6, 1, short ? -0.1 : -0.3, 0.45); }
  S('FloorSquareLarge', L.grove.x, L.grove.z, 0.4, 1.5, 0.06); S('BookStand', L.grove.x, L.grove.z, Math.PI, 1, 0.08, 0.4); S('StatueStag', L.grove.x - 9.5, L.grove.z - 3, 1.2, 1, -0.1, 0.9); S('Bricks', L.grove.x + 4, L.grove.z + 2.5, 1, 1); S('Pot2Broken', L.grove.x - 3.2, L.grove.z + 3.4, 2, 1); S('Candles_1', L.grove.x + 1.4, L.grove.z - 1.2, 0, 1.4, 0.03); S('Candles_2', L.grove.x - 1.5, L.grove.z + 1.1, 1, 1.4, 0.03);
  L.altar = { id: 'altar', x: L.grove.x, z: L.grove.z + 0.15 };
  // Lager des Waldriesen: Ruinenring, offen zum Weg hin
  const open = L.campOffen = Math.atan2(campDoor.z - L.camp.z, campDoor.x - L.camp.x);
  const hain = ahnenhain(L, open, makeRng((seed ^ 0xa1e1) >>> 0));
  { const c = L.camp, mitte = (p) => face(p[0], p[1], c.x, c.z), am = (n, w, d, dr, ...o) => { const p = hain.ort(w, c.r - d); return S(n, p[0], p[1], mitte(p) + dr, ...o); };
    // Beute des Waldriesen: an der Mauer neben dem Baum, gegenüber dem Thron, und ein paar Dinge am Rand
    am('CageSmall', Math.PI + 0.74, 3.0, 0.4, 1.5, 0, 0.7); am('CrateWooden', Math.PI + 0.63, 2.6, 0.3, 1.2, 0, 0.6); am('Barrel', Math.PI + 0.85, 2.5, 0, 1.2, 0, 0.45); am('ChainCoil', Math.PI + 0.68, 4.2, 0, 1.5); am('WeaponStand', 1.98, 2.7, 0, 1.25, 0, 0.75); am('Cauldron', -1.98, 2.9, 0, 1.3, 0, 0.6);
    am('Skull', 0.74, 3.6, 0.3, 2); am('Skull', -0.78, 3.4, -0.3, 2.4); am('Skull', Math.PI + 0.52, 5.0, 0.2, 2.2); }
  // Dungeon-Tor: Felswand mit gotischem Bogen (lokal: Vorderseite +z zeigt zur Kartenmitte)
  const G = L.gate, GS = (n, lx, lz, rot, s, dy, col) => SL(G, n, lx, lz, rot, s, dy, col);
  // Der Bogen steht frei: die beiden Torfelsen schließen mit der schmalen Seite bündig an, alle anderen (bis 9 m Reichweite) bleiben daneben und dahinter
  for (let i = -4; i <= 4; i++) { if (i === 0) continue; const a = Math.abs(i), z = -2.5 - a * 0.7 + r() * 1.5, rot = r() * 6, s = 2.0 + r() * 0.6;
    if (a === 1) GS('Rock_Big_1', i * (2.45 + 2.38 * s), 1.2 - 2.2 * s, i > 0 ? 0 : Math.PI, s, -0.8, 2.3 * s); else GS(i % 2 ? 'Rock_Big_1' : 'Rock_Big_2', Math.sign(i) * [12.4, 16.6, 20.2][a - 2], z - 1.8, rot, s, -0.8, 2.3 * s); }
  for (let i = -3; i <= 3; i++) { const mitte = Math.abs(i) < 2, z = -8 - r() * 2 - (Math.abs(i) < 3 ? 3.5 : 0), rot = r() * 6; GS(i % 2 ? 'Rock_Big_2' : 'Rock_Big_1', i * 5 + 2, z, mitte ? 0 : rot, 2.8, -0.5, 6.4); }
  GS('ArchGothic', 0, 0, 0, 1.55, 0); GS('WallArchGothic', 0, -0.9, 0, 1.6, 0.0);
  const gseg = (ax, az, bx, bz, rad, tag) => { const [x0, z0] = G.toW(ax, az), [x1, z1] = G.toW(bx, bz); return L.col.addSeg(x0, z0, x1, z1, rad, tag); };
  gseg(-4.4, 0, -1.7, 0, 0.5, 'wall'); gseg(1.7, 0, 4.4, 0, 0.5, 'wall');
  L.gateDoorCol = gseg(-1.7, -0.2, 1.7, -0.2, 0.35, 'gate');
  gseg(-2.2, -4.5, 2.2, -4.5, 0.6, 'wall');
  for (let x = -2; x <= 2; x += 2) for (let z = 2; z <= 6; z += 2) GS('FloorSquareLarge', x, z, 0, 1.0, 0.05);
  GS('ColumnRound', -3.6, 4.6, 0, 1.1, -0.2, 0.45); GS('ColumnRound', 3.6, 4.6, 0, 1.1, -0.2, 0.45); GS('StatueFox', -6.5, 5.5, 0.4, 1.1, -0.1, 0.8); GS('StatueFox', 6.5, 5.5, -0.4, 1.1, -0.1, 0.8);
  GS('FlagWall2', -3.6, 4.825, 0, 0.9, 3.5); GS('FlagWall2', 3.6, 4.825, 0, 0.9, 3.5);   // hängen vorn an den beiden Säulen
  GS('Candles_1', -2.2, 1.2, 0, 1.5, 0.04); GS('Candles_2', 2.2, 1.3, 0, 1.5, 0.04);
  for (const lx of [-3.6, 3.6]) { const [x, z] = G.toW(lx, 4.6); L.statics.push({ n: 'Candles_2', x, z, rot: G.rot + lx, s: 0.8, dy: 4.19 }); }   // Flammen oben auf den beiden Säulen (Lichtschein: L.torches); an S() vorbei, sonst wichen sie der Säule aus
  L.torches = [[-3.6, 4.6], [3.6, 4.6]].map(([lx, lz]) => { const [x, z] = G.toW(lx, lz); return { x, z, y: 4.6 }; });
  // Turmruine neben dem Tor (drei Stockwerke Bruchstein mit Dach, weithin sichtbar)
  { const sh = towerShell(3, true); L.towerPieces = sh.pieces; L.towerPieces.push({ n: 'RoofTowerRoundTiles', x: 0, y: 9.36, z: 0, r: 0, s: 0.92 });
    for (const [ax, az, bx, bz] of sh.segs) { const [x0, z0] = L.tower.toW(ax, az), [x1, z1] = L.tower.toW(bx, bz); L.col.addSeg(x0, z0, x1, z1, 0.25, 'wall'); }
    SL(L.tower, 'Bricks', 2.8, 3, 1, 1.2); SL(L.tower, 'Pot1Broken', -0.6, 0.4, 2, 1); SL(L.tower, 'Skull', 0.5, -0.8, -0.35, 1.6); }
  // Wachtürme: begehbar, unten Lager, oben über die Leiter eine Truhe. Lokal: Tür vorn (+z) rechts, Leiter hinten links.
  for (const T of L.towers) {
    const sh = towerShell(2, true); T.pieces = sh.pieces; T.pieces.push({ n: 'RoofTowerRoundTiles', x: 0, y: 6.24, z: 0, r: 0, s: 0.92 }, { n: 'TorchMetal', x: -0.55, y: 1.75, z: 2.16, r: 0, s: 1.15 });   // dazu eine Fackel neben der Tür
    for (const [ax, az, bx, bz] of sh.segs) { const [x0, z0] = T.toW(ax, az), [x1, z1] = T.toW(bx, bz); L.col.addSeg(x0, z0, x1, z1, 0.22, 'wall'); }
    for (const [ax, az, bx, bz] of [[-2, -2, 2, -2], [2, -2, 2, 2], [2, 2, -2, 2], [-2, 2, -2, -2]]) { const [x0, z0] = T.toW(ax, az), [x1, z1] = T.toW(bx, bz); L.colUp.addSeg(x0, z0, x1, z1, 0.22, 'wall'); }
    // Einrichtung: [Name, lx, Höhe, lz, Drehung, Größe]
    T.furniture = [
      ['Barrel', 1.32, 0.03, -1.35, 0, 1], ['CrateWooden', 0.35, 0.03, -1.3, 0.1, 0.9], ['NightstandShelf', -1.59, 0.03, 0.95, Math.PI / 2, 1], ['Stool', -0.8, 0.03, 0.4, 1, 1], ['Mug', -1.57, 1.24, 0.9, 0, 1], ['TorchMetal', 1.8, 2.0, -0.2, -Math.PI / 2, 1], ['Rope_2', -0.6, 0.03, 1.25, 0, 1], ['Whetstone', 1.22, 0.03, -0.3, Math.PI / 2, 1],
      ['Bookcase_2', 1.58, FLOOR2, 0.3, -Math.PI / 2, 0.92], ['NightstandShelf', -1.59, FLOOR2, 1.0, Math.PI / 2, 1], ['CandleStick', -1.57, FLOOR2 + 1.21, 1.0, 0, 1], ['BookStack_1', -1.6, FLOOR2 + 0.705, 1.0, Math.PI / 2, 0.95], ['Stool', -0.2, FLOOR2, 1.2, 0.4, 1], ['FlagWall2', -0.7, FLOOR2 + 2.3, 1.6, Math.PI, 0.75], ['Bottle_1', 0.15, FLOOR2, -1.5, 0, 1.2], ['SmallBottle', 0.32, FLOOR2, -1.3, 0, 1.4],
      ['MO_Teppich_Rund', 0.15, FLOOR2 + 0.01, 0.25, 0.4, 0.62], ['MO_Fernrohr', 0.75, FLOOR2, 1.35, 0.5, 0.78], ['MO_BookGroupSmall_1', -1.6, FLOOR2 + 0.36, 1.0, Math.PI / 2, 0.95], ['MO_Schilderkette', -0.2, FLOOR2 - 0.44, 0.55, 0, 1], ['MO_Laterne', -0.2, FLOOR2 - 0.92, 0.55, 0.5, 0.42], ['FlagWall2', -1.62, 2.75, -0.3, Math.PI / 2, 0.75],
    ];
    { const [x, z] = T.toW(1.32, -1.35); L.col.addCircle(x, z, 0.4, 'prop'); } { const [x, z] = T.toW(1.25, -0.3); L.col.addCircle(x, z, 0.45, 'prop'); } { const [x, z] = T.toW(0.35, -1.3); L.col.addCircle(x, z, 0.45, 'prop'); } { const [x, z] = T.toW(-1.55, 0.95); L.col.addCircle(x, z, 0.35, 'prop'); }
    { const [x, z] = T.toW(0.75, 1.4); L.colUp.addCircle(x, z, 0.32, 'prop'); } { const [x0, z0] = T.toW(1.6, -0.4), [x1, z1] = T.toW(1.6, 1.0); L.colUp.addSeg(x0, z0, x1, z1, 0.25, 'prop'); }
    const [cx, cz] = T.toW(0.9, -0.95); L.chests.push({ id: 'c_' + T.id, x: cx, z: cz, y: T.y + FLOOR2 + 0.02, rot: T.rot, tower: T.id }); L.colUp.addCircle(cx, cz, 0.45, 'chest');
    // außen: Feuerstelle, Holz, Karren
    SL(T, 'Cart', -4.2, 2.5, 0.7, 1, 0, 1.1); SL(T, 'CrateWooden', 3.2, 1.2, 0.2, 1, 0, 0.5); SL(T, 'Barrel', 3.1, 2.2, 0, 1, 0, 0.4); SL(T, 'WeaponStand', -3.4, -1.2, 1.4, 1, 0, 0.7);
  }
  // Ruinen: Mauerreste um einen kleinen Hof, darin eine Truhe
  for (const R of L.ruins) {
    const W = (n, lx, lz, rot, s = 1.5, dy = -0.05) => { SL(R, n, lx, lz, rot, s, dy); const c = Math.cos(rot), sn = Math.sin(rot), [x0, z0] = R.toW(lx - c * s, lz + sn * s), [x1, z1] = R.toW(lx + c * s, lz - sn * s); L.col.addSeg(x0, z0, x1, z1, 0.3, 'wall'); };
    W(pick(['Wall', 'WallHole', 'WallBroken']), -1.5, -4.5, 0); W(pick(['WallBroken', 'WallDoubleBroken']), 1.5, -4.5, 0); W(pick(['Wall', 'WallDoubleHole']), -4.5, -1.5, Math.PI / 2); W('WallBroken', 4.5, -1.5, -Math.PI / 2); W(pick(['WallHalf', 'WallBroken']), -4.5, 1.5, Math.PI / 2);
    SL(R, 'WallArchRoundOvergrown', 0, 4.5, 0, 1.5, -0.05); SL(R, 'ColumnRound', -3, 4.5, 0, 1, -0.2, 0.45); SL(R, 'ColumnRoundShort', 3, 4.5, 0, 1, -0.1, 0.45); SL(R, 'Bricks', 2.5, 1.5, r() * 6, 1.3); SL(R, 'Brick', -1, 2.6, r() * 6, 1.5); SL(R, 'Pot3Broken', -3.2, -3.2, 1, 1.2); SL(R, 'Pot2', 3.2, -3.4, 0, 1.2, 0, 0.4);
    SL(R, 'FloorSquares', 0, 0, 0, 1.6, 0.04); SL(R, 'FloorDiamond', 0, -2.6, 0, 1.2, 0.04); SL(R, 'Skull', 1.4, 0.8, -0.35, 0.7); SL(R, 'BushRound', -5.6, 3.2, 0, 1.2); SL(R, 'Bush2x2', 5.4, 2.6, 1, 1.1); SL(R, 'Candles_2', -1.3, -3.4, 0, 1.2, 0.02);
    const [cx, cz] = R.toW(0, -3.2); L.chests.push({ id: 'c_' + R.id, x: cx, z: cz, rot: R.rot }); L.col.addCircle(cx, cz, 0.45, 'chest');
  }
  // Schrein der Waldgeister: Prüfung in zwei Wellen, danach öffnet sich die Schreintruhe
  { const Z = L.shrine;
    SL(Z, 'FloorSquareLarge', 0, 0, 0, 2.2, 0.05); SL(Z, 'StatueStag', 0, -4.2, Math.PI / 2 + 0.35, 0.9, -0.1, 1.0); SL(Z, 'StatueFox', -4.4, -1.2, 0.6, 1.0, -0.1, 0.8); SL(Z, 'StatueFox', 4.4, -1.2, -0.6, 1.0, -0.1, 0.8);
    for (const [lx, lz] of [[-3, 3], [3, 3], [-3, -3], [3, -3]]) SL(Z, 'ColumnRoundShort', lx, lz, 0, 1, -0.1, 0.4);
    SL(Z, 'Candles_1', -1.35, -1.8, 0, 1.6, 0.08); SL(Z, 'Candles_2', 1.4, -1.8, 0, 1.6, 0.08); SL(Z, 'FlagWall2', -3, -2.65, 0, 0.68, 1.62); SL(Z, 'FlagWall2', 3, -2.65, 0, 0.68, 1.62);
    const [cx, cz] = Z.toW(0, -1.7); L.shrineChest = { id: 'c_schrein', x: cx, z: cz, rot: Z.rot }; L.chests.push(L.shrineChest); L.col.addCircle(cx, cz, 0.45, 'chest');
    L.shrineLights = [[-3, 3], [3, 3], [-3, -3], [3, -3]].map(([lx, lz]) => { const [x, z] = Z.toW(lx, lz); return { x, z, y: 2.3 }; }); }
  // Jägerhütte: Holz und Werkzeug
  // (alles relativ zur Hütte und mit mindestens 1 m Abstand zu Wand und Ecken: keine Kerben, in denen man hängen bleibt)
  { const h = L.houses[4], [ax, az] = h.toW(3.2, 1.5), [bx, bz] = h.toW(-3.65, 2.2), [cx, cz] = h.toW(4.1, 2.4), [kx, kz] = h.toW(-3.5, 4.4);
    S('AxeBronze', ax, az, 1, 1.2); S('CrateWooden', cx, cz, 0.5, 1, 0, 0.5); S('Barrel', bx, bz, 0, 1, 0, 0.4); S('AnvilLog', kx, kz, 2, 1, 0, 0.5); { const [tx, tz] = h.toW(3.4, -0.6); S('BearTrapClosed', tx, tz, h.rot + 1, 1.2); } }
  // Start: zwei Säulen am Weg
  { const st = frame({ x: L.start.x, z: L.start.z, rot: face(L.start.x, L.start.z, L.cross.x, L.cross.z) }); SL(st, 'ColumnRoundShort', -2.6, 5, 0, 1, -0.1, 0.35); SL(st, 'ColumnRoundShort', 2.6, 5, 0, 1, -0.1, 0.35); SL(st, 'FlagWall2', -2.6, 4.65, Math.PI, 0.68, 1.62); SL(st, 'Candles_1', 2.2, 4.2, 0, 1.4); }

  // ---- Mehrere Stockwerke in den Wachtürmen
  // groundAt gilt für den eigenen Spieler (merkt sich, ob er gerade die Leiter hoch- oder hinuntersteigt), floorNear für Mitspieler-Figuren
  const inTower = (T, x, z) => { const [lx, lz] = T.toL(x, z); return Math.abs(lx) < 1.82 && Math.abs(lz) < 1.82 ? [lx, lz] : null; };
  // Böden, Treppen und Plattformen der Morgenbauten (morgenorte.js): der höchste Boden, auf den man noch steigen kann; Leitern wie in den Türmen
  const podest = (x, z, y) => { let best = null, hoch = false; const g = L.heightAt(x, z);
    for (const P of L.podeste || []) { const dx = x - P.x, dz = z - P.z; if (dx * dx + dz * dz > P.R * P.R) { P.in = false; continue; } const [a, b] = P.toL(x, z), rel = y - P.y;
      if (P.leiter) { const [x0, x1, z0, z1, h] = P.leiter; if (a > x0 && a < x1 && b > z0 && b < z1) { if (!P.in) { P.in = true; P.dir = rel < 1.5 ? 1 : -1; } L.upper = rel > h - 0.5; return P.dir > 0 ? P.y + h : g; } P.in = false; }
      const stufe = rel > 1.6 && L.oben === P ? 2.2 : 0.62; for (const h of P.f(a, b)) { const Y = P.y + h; if (Y > y + stufe || best != null && Y <= best) continue; best = Y; hoch = Y - g > 1.6; L.oben = P; } }
    if (best == null || best < g - 0.05) return null; L.upper = hoch; return best; };
  const podestNah = (x, z, headY) => { let best = null; for (const P of L.podeste || []) { const dx = x - P.x, dz = z - P.z; if (dx * dx + dz * dz > P.R * P.R) continue; for (const h of P.f(...P.toL(x, z))) { const Y = P.y + h; if (Y < headY - 0.75 && (best == null || Y > best)) best = Y; } } return best; };
  L.groundAt = (x, z, y) => {
    L.upper = false; const pod = podest(x, z, y); if (pod != null) return pod;
    for (const T of L.towers) {
      const p = inTower(T, x, z); if (!p) { T.in = false; continue; }
      const hatch = Math.abs(p[0] + 1.28) < 0.56 && Math.abs(p[1] + 1.28) < 0.56, rel = y - T.y;
      if (hatch) { if (!T.in) { T.in = true; T.dir = rel < 1.5 ? 1 : -1; } L.upper = rel > 1.3; return T.y + (T.dir > 0 ? FLOOR2 : 0.02); }
      T.in = false; L.upper = rel > 1.6; return T.y + (L.upper ? FLOOR2 : 0.02);
    }
    return L.heightAt(x, z);
  };
  L.colFor = () => L.upper ? L.colUp : L.col;
  L.floorNear = (x, z, headY) => { for (const T of L.towers) if (inTower(T, x, z)) return T.y + (headY - T.y > 3.7 ? FLOOR2 : 0.02); const g = L.heightAt(x, z), p = podestNah(x, z, headY); return p != null && p > g ? p : g; };

  L.lanterns = []; L.stones = []; L.flowers = []; L.small = []; L.rocks = []; L.trees = []; L.bushes = []; L.grass = [];
  baueOrte({ L, q: makeRng((seed ^ 0x3e17) >>> 0), S, fence, felsKreis });
  ankunft1({ L, q: makeRng((seed ^ 0x2b9d) >>> 0), S, fence, felsKreis }, frame({ k: 'ankunft', x: L.start.x, z: L.start.z, rot: face(L.start.x, L.start.z, L.cross.x, L.cross.z) }));
  // Was ein Ort auf einen Weg stellt (Baum, Fels, Laterne), rückt an den Wegrand; ist dort kein Platz, entfällt es
  const wegfrei = () => { for (const [N, tag] of [['trees', 'tree'], ['rocks', 'rock'], ['lanterns', 'lantern']]) L[N] = L[N].filter(o => {
    const c = L.col.all.find(c => !c.t && c.tag === tag && Math.hypot(c.x - o.x, c.z - o.z) < (tag === 'rock' ? 1.2 * o.s : 0.01)); if (!c || L.pathDist(c.x, c.z) - c.r >= 0.7) return true;
    L.col.entferne(new Set([c])); for (let d = 0.4; d < 3.4; d += 0.3) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, p = { x, z }; if (L.pathDist(x, z) - c.r < 0.95) continue; L.col.resolve(p, c.r + 0.1); if (Math.hypot(p.x - x, p.z - z) > 0.02) continue; o.x += x - c.x; o.z += z - c.z; L.col.addCircle(x, z, c.r, tag); return true; }
    return false; }); };
  wegfrei();
  // Freier Platz: kein Hindernis im Umkreis rad
  const clear = (x, z, rad) => { const p = { x, z }; L.col.resolve(p, rad); return Math.hypot(p.x - x, p.z - z) < 0.02; };
  // ---- Laternen entlang der Wege
  for (const p of L.paths) {
    let acc = 8, sd = 1;
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, az] = p[i], [bx, bz] = p[i + 1], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
      let t = acc;
      while (t < len) {
        const x = ax + ux * t - uz * 2.4 * sd, z = az + uz * t + ux * 2.4 * sd;
        if (Math.hypot(x, z) < R1 - 6 && L.gross.every(o => dist({ x, z }, o) > (o.eben || (o.k === 'see' ? SEE.r + 3 : 5))) && dist({ x, z }, L.hamlet) > 4 && dist({ x, z }, L.camp) > L.camp.r + 3 && dist({ x, z }, L.gate) > 12 && L.towers.every(T => dist({ x, z }, T) > 5) && L.pathDist(x, z) > 2 && clear(x, z, 0.25)) { L.lanterns.push({ x, z, rot: Math.atan2(-uz * sd, ux * sd) + Math.PI / 2 }); L.col.addCircle(x, z, 0.22, 'lantern'); }
        sd = -sd; t += 22;
      }
      acc = t - len;
    }
  }

  // ---- Bewuchs
  const free = (x, z, margin) => {
    if (HG.weg(x, z, Math.max(0, margin * 0.5))) return false;
    for (const p of pads) if (Math.hypot(x - p.x, z - p.z) < p.r + margin) return false;
    if (Math.hypot(x - L.pond.x, z - L.pond.z) < L.pond.r + margin) return false;
    if (SE && Math.hypot(x - SE.x, z - SE.z) < SEE.r + 1.5 + margin) return false;
    for (const o of L.gross) if (!o.eben && o.k !== 'see') { const [a, b] = o.toL(x, z); if (Math.abs(a) < (o.k === 'aqua' ? 25 : 12) + margin && Math.abs(b) < (o.k === 'aqua' ? 2.6 : 11) + margin) return false; }
    if (L.ort.burg) { const [a, b] = L.ort.burg.toL(x, z); if (Math.abs(a) < 6 + margin && b > 0 && b < 34 + margin) return false; }   // freier Blick aufs Burgtor
    const f = L.field; if (x > f.x0 - 1.5 && x < f.x1 + 1.5 && z > f.z0 - 1.5 && z < f.z1 + 1.5) return false;
    return true;
  };
  // Wälder: gewürfelte Flecken, der Wald um die Hütte und der dichte Rand
  const woods = [{ x: L.hut.x, z: L.hut.z, w: 30, k: 1 }];
  for (let i = 0; i < 40 && woods.length < 13; i++) { const p = pol(r() * 6.283, R1 * Math.sqrt(rnd(0.05, 0.8))); if ([L.hamlet, L.farm, L.camp, L.gate, L.start, L.cross].some(q => dist(q, p) < 26)) continue; woods.push({ ...p, w: rnd(15, 27), k: rnd(0.7, 1) }); }
  const forest = (x, z) => { let f = smooth(R1 - 12, R1, Math.hypot(x, z)); for (const w of woods) { const d = Math.hypot(x - w.x, z - w.z); if (d < w.w) f = Math.max(f, w.k * smooth(w.w, w.w * 0.4, d)); } return f; };
  L.forest = forest; L.woods = woods; const tgVor = new Map();
  for (const t of L.trees) { const k = Math.floor(t.x / 4) * 4096 + Math.floor(t.z / 4); if (!tgVor.has(k)) tgVor.set(k, []); tgVor.get(k).push(t); }   // Bäume der großen Orte
  const tg = tgVor, tkey = (x, z) => Math.floor(x / 4) * 4096 + Math.floor(z / 4);
  const tryTree = (n, x, z, s, minD = 3.4) => {
    if (L.ahne && Math.hypot(x - L.ahne.x, z - L.ahne.z) < L.ahne.r) { r(); return false; }   // unter der Ahneneiche wächst nichts
    if (HG.weg(x, z, 1.2)) { r(); return false; }
    const rad = (STAMM[n.replace(/_rand$/, '')] || 0.44) * s;
    for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) { const a = tg.get(tkey(x + ix * 4, z + iz * 4)); if (a) for (const t of a) if (Math.hypot(t.x - x, t.z - z) < minD) return false; }
    if (Math.max(Math.abs(x), Math.abs(z)) > FELD1.m / 2 - 3 || (Math.hypot(x, z) < R1 - 3 && !clear(x, z, Math.max(0.5 * s, rad) + 0.35))) { r(); return false; }   // nicht neben das Geländenetz und nicht in Mauern, Zäune oder Dinge
    const t = { n, x, z, rot: r() * 6.283, s };
    L.trees.push(t);
    const k = tkey(x, z); if (!tg.has(k)) tg.set(k, []); tg.get(k).push(t);
    if (Math.hypot(x, z) < R1 + 11) L.col.addCircle(x, z, rad, 'tree');
    return true;
  };
  // Besondere Bäume: Kirschblüten am Steinkreis und Schrein, knorrige Bäume am Tor, tote Bäume ums Lager, Riesen im Wald
  tryTree('CherryBlossom_1', L.grove.x + 9.5, L.grove.z + 4.5, 0.75); tryTree('CherryBlossom_2', L.grove.x - 4, L.grove.z - 10.5, 0.7); { const [x, z] = L.shrine.toW(-6.5, -5); tryTree('CherryBlossom_2', x, z, 0.8); } { const [x, z] = L.shrine.toW(6.8, -4); tryTree('CherryBlossom_1', x, z, 0.7); }
  { const [x, z] = G.toW(15 * side, 12); tryTree('TwistedTree_1', x, z, 0.6); } { const [x, z] = G.toW(-11 * side, 15); tryTree('TwistedTree_2', x, z, 0.55); } tryTree('TwistedTree_1', L.camp.x + Math.cos(open) * 24.5 - Math.sin(open) * 9, L.camp.z + Math.sin(open) * 24.5 + Math.cos(open) * 9, 0.55);
  for (let i = 0; i < 18; i++) { const a = r() * 6.28, d = L.camp.r + 2.5 + r() * 9; const x = L.camp.x + Math.cos(a) * d, z = L.camp.z + Math.sin(a) * d; if (L.pathDist(x, z) > 3.5) tryTree(pick(['CommonTree_4', 'Birch_2', 'DeadTree_2']), x, z, 0.62 + r() * 0.3, 4); }
  for (const w of woods) if (w.k > 0.8 && Math.hypot(w.x, w.z) < R1 - 16 && free(w.x + 3, w.z + 3, 3) && L.pathDist(w.x + 3, w.z + 3) > 5) tryTree(r() < 0.5 ? 'GiantPine_1' : 'GiantPine_3', w.x + 3, w.z + 3, 0.6 + r() * 0.15, 6);
  const MEADOW = ['CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_5', 'Birch_1', 'Birch_4', 'CommonTree_4', 'Birch_2', 'TallThick_1', 'CommonTree_3'];
  const WOOD = ['Pine_1', 'Pine_3', 'Pine_5', 'Pine_2', 'CommonTree_3', 'Pine_4', 'Pine_1', 'CommonTree_5', 'TallThick_3', 'Pine_5'];
  const RAND = { CommonTree_1: 1, CommonTree_3: 1, CommonTree_5: 1, Pine_1: 1, Pine_3: 1, Pine_5: 1, Birch_1: 1 };
  for (let i = 0; i < 10200; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * (R1 + 40), x = Math.cos(a) * d, z = Math.sin(a) * d;
    const f = forest(x, z);
    if (r() > 0.035 + f * 0.9) continue;
    if (d > R1 + 8 && r() < 0.62) continue;
    if (L.pathDist(x, z) < 3.6 || !free(x, z, 2.5) || Math.hypot(x - L.camp.x, z - L.camp.z) < L.camp.r + 12) continue;
    { const [lx, lz] = G.toL(x, z); if (Math.abs(lx) < 7 && lz > 0 && lz < 26) continue; }
    // Höchstens drei Arten je 56-m-Gebiet (spart Zeichenaufrufe)
    const hsh = ((Math.floor(x / 56) * 73856093) ^ (Math.floor(z / 56) * 19349663) ^ seed) >>> 0;
    const list = f > 0.35 ? WOOD : MEADOW;
    let n = list[(hsh + [0, 3, 7][Math.floor(r() * r() * 3)]) % list.length];
    // weit außerhalb der begehbaren Karte: vereinfachte Fassung (man kommt nie nah heran)
    if (d > R1 + 16) { if (!RAND[n]) n = f > 0.35 ? 'Pine_1' : 'CommonTree_3'; n += '_rand'; }
    tryTree(n, x, z, (d > R1 + 8 ? 1.1 : 0.75) + r() * 0.5, f > 0.35 ? 4.2 : 6);
  }
  // Gras, Blumen, Büsche, Felsen, Farne, Pilze, Kiesel
  const GR = ['Grass_Common_Short', 'Grass_Common_Short', 'Grass_Common_Short', 'Grass_Common_Short', 'Grass_Wide_Short', 'Grass_Common_Tall', 'Grass_Wispy_Short', 'Grass_Wide_Tall', 'Grass_Wispy_Tall'];
  for (let i = 0; i < 14400; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * (R1 + 6), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (L.pathDist(x, z) < 1.7 || !free(x, z, -0.6)) continue;
    if (forest(x, z) > 0.5 && r() < 0.55) continue;
    L.grass.push({ n: GR[Math.floor(r() * r() * GR.length)], x, z, rot: r() * 6.283, s: 0.5 + r() * 0.55 });
  }
  const FL = [['Flower_3_Single', 'Flower_3_Group'], ['Flower_1_Single', 'Flower_1_Group'], ['Flower_7_Single', 'Flower_7_Group'], ['Flower_2_Single', 'Flower_2_Group'], ['Flower_4_Single', 'Flower_4_Group'], ['Flower_6', 'Flower_6_2']];
  for (let i = 0; i < 250; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * R1, cx = Math.cos(a) * d, cz = Math.sin(a) * d;
    if (forest(cx, cz) > 0.4) continue;
    const kind = pick(FL), n = 5 + Math.floor(r() * 8);
    for (let k = 0; k < n; k++) { const x = cx + (r() - 0.5) * 7, z = cz + (r() - 0.5) * 7; if (L.pathDist(x, z) < 1.4 || !free(x, z, 0)) continue; L.flowers.push({ n: k === 0 ? kind[1] : kind[0], x, z, rot: r() * 6.283, s: 0.4 + r() * 0.3 }); }
  }
  for (let i = 0; i < 800; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * (R1 + 8), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (L.pathDist(x, z) < 2.6 || !free(x, z, 1.2)) continue;
    const f = forest(x, z), k = i % 7;
    if (k < 3) { const n = pick(['Bush_Common', 'Bush_Common_Flowers', 'Bush_Large', 'Bush_Long_1', 'Bush_Large_Flowers', 'Bush_Long_2', 'Bush_Common']), s = 0.7 + r() * 0.5; L.bushes.push({ n, x, z, rot: r() * 6.283, s }); if (n.startsWith('Bush_Large')) L.col.addCircle(x, z, 0.9 * s, 'bush'); }
    else if (k < 5) { const big = r() < 0.14; const n = big ? (r() < 0.5 ? 'Rock_Big_1' : 'Rock_Big_2') : pick(['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3', 'Rock_Medium_4']), s = big ? 0.6 + r() * 0.4 : 0.5 + r() * 0.6, rot = r() * 6.283; if (!clear(x, z, (big ? 2.5 : 1.35) * s)) continue; const fels = { n, x, z, rot, s }; L.rocks.push(fels); felsKreis(L.col, fels, 'rock'); }
    else if (f > 0.3) L.small.push({ n: pick(['Mushroom_Common', 'Mushroom_RedCap', 'Mushroom_Laetiporus', 'Mushroom_Oyster']), x, z, rot: r() * 6.283, s: 0.7 + r() * 0.8 });
    else L.small.push({ n: pick(['Pebble_Round_2', 'Pebble_Square_1']), x, z, rot: r() * 6.283, s: 1 + r() * 1.5 });
  }
  for (let i = 0; i < 1200; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * (R1 + 4), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (L.pathDist(x, z) < 1.8 || !free(x, z, 0)) continue;
    const f = forest(x, z);
    L.small.push({ n: f > 0.3 ? pick(['Fern_1', 'Fern_2', 'Fern_1', 'Plant_1_Big', 'Plant_5']) : pick(['Clover_1', 'Clover_2', 'Plant_1', 'Plant_7_Big', 'Plant_2', 'Plant_3', 'Plant_6', 'Plant_1']), x, z, rot: r() * 6.283, s: 0.6 + r() * 0.6 });
  }
  // Wegsteine
  for (const [ax, az, bx, bz] of segs) { const len = Math.hypot(bx - ax, bz - az); for (let t = 3; t < len; t += 3 + r() * 4) { const x = ax + (bx - ax) * t / len + (r() - 0.5) * 2, z = az + (bz - az) * t / len + (r() - 0.5) * 2; L.stones.push({ n: pick(['RockPath_Round_Small_1', 'RockPath_Round_Small_2', 'RockPath_Square_Small_1', 'RockPath_Square_Small_2', 'RockPath_Round_Wide', 'RockPath_Square_Wide']), x, z, rot: r() * 6.283, s: 0.9 + r() * 0.5 }); } }
  // Weizenfeld
  L.wheat = [];
  for (let x = L.field.x0 + 1; x < L.field.x1; x += 1.7) for (let z = L.field.z0 + 1; z < L.field.z1; z += 1.7) L.wheat.push({ n: 'Grass_Wheat', x: x + (r() - 0.5) * 0.5, z: z + (r() - 0.5) * 0.5, rot: r() * 6.283, s: 1.3 + r() * 0.3 });
  // Schilf am Teich
  for (let i = 0; i < 34; i++) { const a = r() * 6.283, d = L.pond.r + 0.5 + r() * 2.0; L.grass.push({ n: r() < 0.5 ? 'Grass_Common_Tall' : 'Grass_Wide_Tall', x: L.pond.x + Math.cos(a) * d, z: L.pond.z + Math.sin(a) * d, rot: r() * 6.283, s: 0.9 + r() * 0.5 }); }
  L.col.addCircle(L.pond.x, L.pond.z, L.pond.r - 2.2, 'water');
  // Steg mit Laterne und vertäutem Boot: am Ufer zum Wegkreuz hin (nicht beim Lager am Teich), die Spitze zeigt zur Mitte
  { const P = L.pond, y = L.heightAt(P.x, P.z) + 1.05, wo = (a) => { let d = P.r - 1; for (; d < P.r + 4; d += 0.05) if (L.heightAt(P.x + Math.cos(a) * d, P.z + Math.sin(a) * d) > y) break; return d; }; let a = Math.atan2(L.cross.z - P.z, L.cross.x - P.x); if (Math.abs(a) < 0.95) a = a < 0 ? -0.95 : 0.95; const d = wo(a) - 1.25, c = Math.cos(a), s = Math.sin(a), b = d - 1.3;
    L.steg = { x: P.x + c * d, z: P.z + s * d, y, a, rot: Math.atan2(-c, -s), boot: { x: P.x + c * b - s * 2.1, z: P.z + s * b + c * 2.1, rot: Math.atan2(-c, -s) + 0.35 }, ufer: wo };
    for (const k of [-1.1, 0, 1.1]) L.col.addCircle(L.steg.x + c * k, L.steg.z + s * k, 0.62); L.col.addCircle(L.steg.boot.x, L.steg.boot.z, 0.75); }

  // ---- Gegnergruppen (erwachen, wenn ein Spieler nahe kommt), Hinterhalte und friedliches Wild
  L.camps = [];
  const camp = (id, x, z, mobs, o = {}) => L.camps.push({ id, x, z, mobs, ...o });
  richteHoehleEin(HG, { L, camp, chest: (id, x, z, rot) => { L.chests.push({ id, x, z, rot }); L.col.addCircle(x, z, 0.45, 'chest'); } });
  camp('hof', L.farm.x + 9, L.farm.z - 6, ['wolf', 'wolf', 'wolf']);
  camp('hain', L.grove.x, L.grove.z, ['wasp', 'wasp', 'wasp', 'wasp'], { fly: true });
  camp('teich', L.pond.x + L.pond.r + 4, L.pond.z - 3, ['snake', 'snake', 'spider']);
  camp('weiler', L.houses[1].x, L.houses[1].z, ['rat', 'rat', 'rat', 'rat'], { tight: 2 });
  camp('huette', L.hut.x + 6, L.hut.z + 6, ['rat', 'rat', 'wolf'], { tight: 2 });
  camp('torwache', gateFront.x, gateFront.z + 0.1, ['spider', 'spider', 'snake', 'snake']);
  L.towers.forEach((T, i) => { const [x, z] = T.toW(-1, 7); camp('turm' + i, x, z, [['snake', 'rat', 'rat'], ['snake', 'snake', 'wolf'], ['spider', 'spider', 'snake'], ['wolf', 'wolf', 'rat']][i % 4]); });
  for (const o of L.gross) for (const [i, k] of [o.camp, o.camp2].entries()) if (k) { const [x, z] = o.toW(k[1], k[2]); camp(o.k + (i || ''), x, z, k[0], k[3]); }
  L.ruins.forEach((R, i) => camp('ruine' + i, R.x, R.z + 1, i % 2 ? ['spider', 'spider', 'spider'] : ['wolf', 'wolf', 'snake'], { tight: 2.5 }));
  { const wild = [['wolf', 'wolf', 'wolf', 'wolf'], ['spider', 'spider', 'wasp'], ['wolf', 'spider', 'spider'], ['wasp', 'wasp', 'wasp'], ['snake', 'rat', 'rat', 'rat'], ['wolf', 'wolf', 'snake']]; const spots = [];
    for (let i = 0, n = 0; i < 300 && n < 7; i++) { const p = pol(r() * 6.283, R1 * Math.sqrt(rnd(0.03, 0.76))); if (dist(p, L.start) < 40 || dist(p, L.camp) < 36 || sites.some(q => dist(q, p) < Math.max(20, (q.tor ? q.r + 6 : 0))) || spots.some(q => dist(q, p) < 28) || !free(p.x, p.z, 3)) continue; spots.push(p); camp('wild' + n, p.x, p.z, wild[(n + Math.floor(r() * 3)) % wild.length]); n++; } }
  // Hinterhalte: Späher und Wölfe brechen aus den Büschen am Weg hervor
  L.ambush = [];
  { const cand = []; L.paths.slice(2).forEach((p) => { for (let i = 1; i < p.length - 1; i++) cand.push({ x: p[i][0], z: p[i][1] }); });
    for (let i = 0; i < 120 && L.ambush.length < 5; i++) { const c = pick(cand); if (!c || dist(c, L.start) < 45 || sites.some(q => dist(q, c) < Math.max(16, q.tor ? q.r + 3 : 0)) || L.ambush.some(q => dist(q, c) < 40)) continue; const n = L.ambush.length; L.ambush.push({ id: 'amb' + n, x: c.x, z: c.z, r: 7.5, mobs: n % 2 ? ['wolf', 'wolf', 'snake'] : ['snake', 'snake', 'rat', 'rat'] });
      for (const s of [-1, 1]) { const bx = c.x + s * (3.6 + r()), bz = c.z + (r() - 0.5) * 3; if (L.pathDist(bx, bz) > 2.4) L.bushes.push({ n: 'Bush_Large', x: bx, z: bz, rot: r() * 6.283, s: 1.2 }); } } }
  L.boss = { key: 'orc', x: L.camp.x + 2, z: L.camp.z - 2 };
  L.critters = [];
  for (let i = 0, n = 0; i < 260 && n < 18; i++) { const p = pol(r() * 6.283, R1 * Math.sqrt(rnd(0.01, 0.8))); if (!free(p.x, p.z, 4) || forest(p.x, p.z) > 0.6 || dist(p, L.camp) < 36) continue; L.critters.push({ k: ['deer', 'stag', 'deer', 'fox', 'deer', 'stag', 'fox', 'deer', 'deer'][n % 9], x: p.x, z: p.z }); n++; }
  L.critters.push({ k: 'frog', x: L.pond.x - L.pond.r + 1.2, z: L.pond.z + 2 }, { k: 'frog', x: L.pond.x + 4, z: L.pond.z + L.pond.r - 1.5 });
  // ---- Windhain-Ergänzungen: Ziehbrunnen im Weiler, Sonnenmale als Landmarken, Wegweiser an den Gabelungen, Wurzelstöcke im Wald.
  // Eigener Würfel, damit die übrige Karte je Seed gleich bleibt. Alles bekommt eine Kollision und hält Abstand zu Wegen und Orten.
  { const q = makeRng((seed ^ 0x57a9e1) >>> 0), qr = (a, b) => a + q() * (b - a);
    L.landmarks = [];
    const nearPath = (x, z) => { let best = 1e9, bx = 0, bz = 0; for (const [ax, az, cx, cz] of segs) { const dx = cx - ax, dz = cz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (d < best) { best = d; bx = px; bz = pz; } } return [bx, bz]; };
    { const h = L.hamlet, x = h.x + 0.6, z = h.z - 1.3; S('RW_Well', x, z, qr(0, 6.283), 1, -0.03, 1.3); L.landmarks.push({ k: 'brunnen', x, z }); }
    // Sonnenmale: eines hinter dem Steinkreis, dazu zwei bis drei frei in der Landschaft, je mit einem Kranz aus Blumen und Kieseln
    const menhir = (x, z, s) => { S('RW_Menhir', x, z, qr(0, 6.283), s, -0.12, 1.05 * s); L.landmarks.push({ k: 'sonnenmal', x, z });
      for (let i = 0, n = 7 + Math.floor(q() * 4); i < n; i++) { const a = i / n * 6.283 + qr(-0.2, 0.2), d = qr(2.1, 3.3) * s; (q() < 0.3 ? L.small : L.flowers).push({ n: q() < 0.3 ? 'Pebble_Round_2' : ['Flower_1_Group', 'Flower_3_Group', 'Flower_7_Group', 'Flower_3_Single'][Math.floor(q() * 4)], x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, rot: qr(0, 6.283), s: qr(0.8, 1.2) }); } };
    { const a = Math.atan2(L.grove.z - L.cross.z, L.grove.x - L.cross.x) + qr(-0.5, 0.5); const x = L.grove.x + Math.cos(a) * 11.5, z = L.grove.z + Math.sin(a) * 11.5; if (free(x, z, 2) && L.pathDist(x, z) > 3 && clear(x, z, 1.6)) menhir(x, z, 1.15); }
    for (let i = 0, n = 0, want = 4 + Math.floor(q() * 2); i < 400 && n < want; i++) { const p = pol(qr(0, 6.283), R1 * Math.sqrt(qr(0.04, 0.72))); if (!free(p.x, p.z, 4) || L.pathDist(p.x, p.z) < 5 || forest(p.x, p.z) > 0.35 || sites.some(s => dist(s, p) < 18) || L.landmarks.some(s => dist(s, p) < 34) || !clear(p.x, p.z, 2)) continue; menhir(p.x, p.z, qr(0.95, 1.25)); n++; }
    // Wegweiser: an der Kreuzung, am Start und an jeder Gabelung der Hauptwege, neben dem Weg und quer zu ihm
    const sign = (c, to) => { for (let t = 0; t < 12; t++) { const a = qr(0, 6.283), d = qr(2.6, 3.6), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (L.pathDist(x, z) < 1.9 || !free(x, z, 1) || !clear(x, z, 0.6)) continue; S('RW_Sign', x, z, face(x, z, to.x, to.z) + Math.PI / 2, 1, -0.04, 0.24); return; } };
    sign(L.cross, L.grove); sign(toward(L.start, L.cross, 9), L.cross); sign(L.grove, gateFront); sign(toward(L.hamlet, L.cross, 8), L.hamlet); sign(toward(L.farm, L.cross, 9), L.farm);
    // Wurzelstöcke: im Wald verstreut, dazu ein kleiner Holzschlag bei der Jagdhütte
    for (let i = 0, n = 0; i < 900 && n < 44; i++) { const p = pol(qr(0, 6.283), R1 * Math.sqrt(qr(0.01, 0.8))); if (forest(p.x, p.z) < 0.45 || !free(p.x, p.z, 2) || L.pathDist(p.x, p.z) < 2.2 || !clear(p.x, p.z, 1.3)) continue; const s = qr(0.75, 1.25); S('RW_Stump', p.x, p.z, qr(0, 6.283), s, -0.04, 0.6 * s); n++; }
    for (let i = 0, n = 0; i < 80 && n < 4; i++) { const a = qr(0, 6.283), d = qr(7, 12), x = L.hut.x + Math.cos(a) * d, z = L.hut.z + Math.sin(a) * d; if (!free(x, z, 1.5) || L.pathDist(x, z) < 2 || !clear(x, z, 1.3)) continue; const s = qr(0.8, 1.1); S('RW_Stump', x, z, qr(0, 6.283), s, -0.04, 0.6 * s); n++; }

    // ---- Bauten und Gruppen: jede ist eine feste Zusammenstellung von Bausteinen, die der Seed über die Karte verteilt.
    // o = Ort mit eigenem Koordinatensystem; P stellt ein Teil lokal auf (mit Kollision nur, wenn der Platz frei ist).
    const P = (o, n, lx, lz, rot = 0, sc = 1, dy = 0, col = 0) => { const [x, z] = o.toW(lx, lz); if (col && !MOVABLE.test(n) && !clear(x, z, col * 0.8)) return null; return S(n, x, z, o.rot + rot, sc, dy, col); };
    // Baustein auf einem anderen (b = Eintrag oder null, wenn der nicht aufgestellt wurde)
    const onTop = (b, n, y, rot = 0, sc = 1) => { if (b) S(n, b.x, b.z, b.rot + rot, sc, y, 0, b); };
    const lantern = (o, lx, lz) => { const [x, z] = o.toW(lx, lz); if (!clear(x, z, 0.3)) return; L.lanterns.push({ x, z, rot: o.rot }); L.col.addCircle(x, z, 0.22, 'lantern'); };
    const bloom = (o, lx, lz, rad, n, kinds) => { for (let i = 0; i < n; i++) { const a = qr(0, 6.283), d = Math.sqrt(q()) * rad, [x, z] = o.toW(lx + Math.cos(a) * d, lz + Math.sin(a) * d); if (L.pathDist(x, z) > 1.3) L.flowers.push({ n: kinds[Math.floor(q() * kinds.length)], x, z, rot: qr(0, 6.283), s: qr(0.4, 0.7) }); } };
    const rock = (o, n, lx, lz, sc) => { const [x, z] = o.toW(lx, lz), big = n.startsWith('Rock_Big'); if (!clear(x, z, (big ? 2.5 : 1.35) * sc)) return; const k = { n, x, z, rot: qr(0, 6.283), s: sc }; L.rocks.push(k); felsKreis(L.col, k, 'rock'); };
    const small = (o, n, lx, lz, sc) => { const [x, z] = o.toW(lx, lz); L.small.push({ n, x, z, rot: qr(0, 6.283), s: sc }); };
    const ring = (n, rad, fn, a0 = 0) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; fn(Math.cos(a) * rad, Math.sin(a) * rad, a, i); } };
    const SETS = {
      // Rastplatz am Weg: zwei Bänke, Laterne, Fass und Kiste
      rast: { road: 1, r: 3.5, make: (o) => { P(o, 'Bench', -1.5, 0.2, 0.25, 1, 0, 0.6); P(o, 'Bench', 1.5, 0.4, -0.3 + Math.PI, 1, 0, 0.6); lantern(o, 0, -1.6); onTop(P(o, 'Barrel', 0.9, -1.5, 0, 1, 0, 0.4), 'Mug', 0.865, 0, 1.3); P(o, 'CrateWooden', -0.9, -1.7, 0.5, 1, 0, 0.5); bloom(o, 0, 0, 3.4, 8, ['Flower_1_Single', 'Flower_2_Single', 'Flower_2_Group']); } },
      // Wanderhändler: Marktstand, Handkarren, Obst- und Gemüsekisten
      markt: { road: 1, r: 4.5, make: (o) => { P(o, 'StallEmpty', 0, -0.6, 0, 1, 0, 1.0); P(o, 'StallCartEmpty', 3.0, 0.3, 0.5, 1, 0, 1.0); P(o, 'BarrelApples', -1.9, -0.2, 0, 1, 0, 0.4); P(o, 'FarmCrateCarrot', -1.6, 0.9, 0.3, 1.3, 0, 0.4); onTop(P(o, 'FarmCrateApple', 1.5, 1.0, -0.4, 1.3, 0, 0.4), 'FarmCrateEmpty', 0.315, 0.12, 1.3); P(o, 'Barrel', -2.8, -0.8, 0, 1, 0, 0.4); lantern(o, -3.2, 0.8); P(o, 'BucketWooden_1', 0.6, 1.3, 0, 1.2); } },
      // Brunnenrast: zweiter Ziehbrunnen mit Bank und Eimern
      quell: { road: 1, r: 4, make: (o) => { P(o, 'RW_Well', 0, 0, qr(0, 3), 0.9, -0.03, 1.2); P(o, 'Bench', 2.6, 0.6, -1.2, 1, 0, 0.6); P(o, 'BucketMetal', -1.6, 0.9, 0, 1.2); P(o, 'BucketWooden_1', -1.9, 0.3, 1, 1.2); lantern(o, 1.9, -1.9); bloom(o, 0, 0, 4, 12, ['Flower_7_Single', 'Flower_7_Group', 'Flower_1_Single']); } },
      // Wegschrein: Sockel mit Kerzen, Krügen und Blumenteppich
      schrein: { road: 1, r: 3, make: (o) => { P(o, 'FloorSquareLarge', 0, 0, 0.78, 0.7, 0.04); P(o, 'ColumnRoundShort', 0, 0, 0, 0.8, -0.35, 0.4); P(o, 'Candles_1', 0.6, 0.4, 0, 1.3, 0.03); P(o, 'Candles_2', -0.6, 0.3, 1, 1.3, 0.03); P(o, 'Pot2', 0.7, -0.6, 0, 1); P(o, 'Pot3Broken', -0.8, -0.5, 2, 1); ring(4, 1.9, (x, z) => small(o, 'Pebble_Round_2', x, z, 2)); bloom(o, 0, 0, 3, 16, ['Flower_3_Single', 'Flower_3_Group', 'Flower_4_Single']); } },
      // Holzfällerlager: Wurzelstöcke, Stammstück, Wagen, Kisten
      holz: { wood: 1, r: 5, make: (o) => { for (const [x, z, k] of [[-2.4, 1.2, 1.1], [2.1, 2.0, 0.9], [0.3, -2.6, 1.0], [3.2, -1.4, 0.8]]) P(o, 'RW_Stump', x, z, qr(0, 6), k, -0.04, 0.6 * k); P(o, 'PropWagon', -0.6, 0.4, qr(0, 6), 1, 0, 1.2); P(o, 'AnvilLog', 1.9, -0.3, 1, 1, 0, 0.5); onTop(P(o, 'CrateWooden', -2.6, -1.4, 0.3, 1, 0, 0.5), 'FarmCrateEmpty', 0.89, 0.2, 1.1); P(o, 'Whetstone', 2.9, 0.6, 0.4, 1, 0, 0.5); P(o, 'BucketWooden_1', 1.0, 1.6, 0, 1.2); } },
      // Hexenring: Fliegenpilze im Kreis, Farn und ein Schädel in der Mitte
      hexen: { wood: 1, r: 3.5, make: (o) => { ring(11, 2.5, (x, z, a, i) => small(o, i % 4 === 3 ? 'Mushroom_Common' : 'Mushroom_RedCap', x + qr(-0.2, 0.2), z + qr(-0.2, 0.2), qr(1.1, 1.9))); small(o, 'Fern_1', 0.3, 0.2, 1.2); small(o, 'Fern_2', -0.6, -0.4, 1.0); P(o, 'Skull', 0, 0, qr(0, 6), 1.2, 0.02); P(o, 'Candles_1', 0.5, -0.5, 0, 1.2, 0.02); } },
      // Lagerplatz der Jäger: Kessel, Hocker, Fackel, Käfig und Falle
      lager: { wood: 0.5, r: 4, make: (o) => { P(o, 'Cauldron', 0, 0, 0, 1.1, 0, 0.5); ring(3, 1.7, (x, z) => P(o, 'Stool', x, z, qr(0, 6), 1.1, 0, 0.3), 0.5); P(o, 'TorchMetal', -2.2, -1.2, 0, 1.2, 0, 0.2); P(o, 'CageSmall', 2.6, -1.0, 0.6, 1.2, 0, 0.5); P(o, 'BearTrapClosed', 2.9, 1.3, 1, 1); P(o, 'Barrel', -2.5, 1.0, 0, 1, 0, 0.4); onTop(P(o, 'CrateWooden', -1.7, 2.1, 0.7, 1, 0, 0.5), 'Rope_2', 0.86, 0.2, 0.9); } },
      // Säulenruine: umgestürzte Halle mit Bodenplatten, Scherben und Fuchsstatue
      saeulen: { open: 1, r: 6, make: (o) => { P(o, 'FloorSquares', 0, 0, 0, 1.6, 0.04); ring(6, 4.2, (x, z, a, i) => P(o, i % 3 === 2 ? 'ColumnRoundShort' : 'ColumnRound', x, z, qr(0, 6), 1, i % 3 === 2 ? -0.1 : -0.3, 0.45), 0.3); P(o, 'StatueFox', 0, -0.4, Math.PI, 1, 0.04, 0.6); P(o, 'Bricks', 2.2, 1.4, 1, 1); P(o, 'Bricks', -2.6, -1.0, 2.2, 1); P(o, 'Pot1Broken', -1.4, 1.9, 0, 1); P(o, 'Pot2Broken', 1.8, -2.0, 1, 1); P(o, 'Brick', 0.9, 2.6, 0.4, 1.4); small(o, 'Fern_1', -3.0, 2.2, 1.1); small(o, 'Plant_7_Big', 3.1, -2.4, 1.0); } },
      // Koppel: eingezäunte Weide mit wildem Weizen, Tränke und Übungspuppe
      koppel: { open: 1, r: 7, make: (o) => { const c = [[-5, -4], [5, -4], [5, 4], [-5, 4]].map(([x, z]) => o.toW(x, z)); for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; if (i === 2) { const m = o.toW(1.4, 4); fence(a[0], a[1], m[0], m[1]); } else fence(a[0], a[1], b[0], b[1]); } for (let x = -4; x <= 4; x += 1.6) for (let z = -3; z <= 3; z += 1.6) if (q() < 0.7) { const [wx, wz] = o.toW(x + qr(-0.4, 0.4), z + qr(-0.4, 0.4)); L.wheat.push({ n: 'Grass_Wheat', x: wx, z: wz, rot: qr(0, 6.283), s: qr(1.1, 1.5) }); } P(o, 'Dummy', 2.6, -1.6, qr(0, 6), 1.1, 0, 0.3); P(o, 'Barrel', -4.0, 3.0, 0, 1, 0, 0.4); P(o, 'BucketWooden_1', -3.2, 3.2, 0, 1.2); P(o, 'FarmCrateEmpty', -4.1, -3.0, 0.5, 1.4, 0, 0.4); } },
      // Kirschgarten: Blütenkirschen im Kreis um eine Bank, darunter ein Blütenteppich
      kirsch: { open: 1, r: 7, make: (o) => { ring(5, 5.2, (x, z) => { const [wx, wz] = o.toW(x + qr(-0.6, 0.6), z + qr(-0.6, 0.6)); if (clear(wx, wz, 1.2)) tryTree(q() < 0.5 ? 'CherryBlossom_1' : 'CherryBlossom_2', wx, wz, qr(0.8, 1.05), 3); }, qr(0, 1)); P(o, 'Bench', 0, 0.6, 0, 1, 0, 0.6); P(o, 'StatueStag', 0, -1.8, Math.PI, 0.8, -0.1, 0.8); bloom(o, 0, 0, 5.5, 26, ['Flower_4_Single', 'Flower_4_Group', 'Flower_1_Single']); } },
      // Steingarten: Felsgruppe mit Kieseln, Farn und Baumpilzen
      stein: { r: 5, make: (o) => { rock(o, q() < 0.5 ? 'Rock_Big_1' : 'Rock_Big_2', 0, 0, qr(0.5, 0.75)); for (const [x, z] of [[3.0, 0.8], [-2.6, 1.9], [-1.2, -3.0], [2.2, -2.4]]) rock(o, ['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3', 'Rock_Medium_4'][Math.floor(q() * 4)], x, z, qr(0.5, 0.9)); for (let i = 0; i < 9; i++) small(o, q() < 0.5 ? 'Pebble_Round_2' : 'Pebble_Square_1', qr(-4, 4), qr(-4, 4), qr(1.2, 2.6)); small(o, 'Fern_1', 1.6, 1.9, 1.1); small(o, 'Mushroom_Oyster', -1.9, -1.2, 1.3); small(o, 'Fern_2', -3.3, 0.2, 1.0); } },
    };
    L.sets = [];
    const order = ['rast', 'markt', 'quell', 'schrein', 'holz', 'hexen', 'lager', 'saeulen', 'koppel', 'kirsch', 'stein', 'rast', 'schrein', 'hexen', 'stein', 'holz', 'lager', 'kirsch', 'saeulen', 'markt', 'quell', 'koppel', 'hexen', 'rast', 'stein', 'kirsch', 'schrein', 'holz', 'lager', 'rast', 'stein', 'hexen'];
    for (const key of order) {
      const T = SETS[key];
      for (let i = 0; i < 200; i++) {
        const p = pol(qr(0, 6.283), R1 * Math.sqrt(qr(0.02, 0.82))), pd = L.pathDist(p.x, p.z), f = forest(p.x, p.z);
        if (!free(p.x, p.z, T.r) || pd < T.r * 0.75 + 1 || (T.road && pd > T.r + 5) || (T.wood === 1 && f < 0.45) || (T.open && f > 0.2) || (T.wood !== 1 && !clear(p.x, p.z, Math.min(3, T.r * 0.6)))) continue;
        if (sites.some(s => dist(s, p) < (s.tor ? s.r + 1 : 15) + T.r) || L.landmarks.some(s => dist(s, p) < 10 + T.r) || L.sets.some(s => dist(s, p) < 19 + T.r) || L.towers.some(s => dist(s, p) < 12) || L.ruins.some(s => dist(s, p) < 14) || dist(p, L.camp) < L.camp.r + 10) continue;
        const o = frame({ x: p.x, z: p.z, rot: T.road ? face(p.x, p.z, ...nearPath(p.x, p.z)) : qr(0, 6.283) });
        T.make(o); L.sets.push({ k: key, x: p.x, z: p.z, r: T.r }); break;
      }
    }
    // ---- Landstriche: jeder Abschnitt der Karte bekommt seinen eigenen Bewuchs (Mohnwiese, Flachsfeld, Sternwiese, Heide, Kleegrund, Farnwald, Pilzgrund, Hochgras)
    const BIOME = {
      mohn: (x, z) => L.flowers.push({ n: q() < 0.25 ? 'Flower_3_Group' : 'Flower_3_Single', x, z, rot: qr(0, 6.283), s: qr(0.4, 0.75) }),
      flachs: (x, z) => L.flowers.push({ n: q() < 0.25 ? 'Flower_7_Group' : 'Flower_7_Single', x, z, rot: qr(0, 6.283), s: qr(0.4, 0.75) }),
      stern: (x, z) => L.flowers.push({ n: q() < 0.25 ? 'Flower_1_Group' : 'Flower_1_Single', x, z, rot: qr(0, 6.283), s: qr(0.4, 0.75) }),
      heide: (x, z) => { const k = q(); if (k < 0.45) L.grass.push({ n: 'Grass_Wispy_Tall', x, z, rot: qr(0, 6.283), s: qr(0.6, 1.0) }); else if (k < 0.75) L.small.push({ n: q() < 0.5 ? 'Pebble_Round_2' : 'Pebble_Square_1', x, z, rot: qr(0, 6.283), s: qr(1.2, 2.8) }); else L.flowers.push({ n: q() < 0.3 ? 'Flower_4_Group' : 'Flower_4_Single', x, z, rot: qr(0, 6.283), s: qr(0.4, 0.7) }); },
      klee: (x, z) => { if (q() < 0.7) L.small.push({ n: q() < 0.5 ? 'Clover_1' : 'Clover_2', x, z, rot: qr(0, 6.283), s: qr(0.7, 1.3) }); else L.flowers.push({ n: q() < 0.3 ? 'Flower_2_Group' : 'Flower_2_Single', x, z, rot: qr(0, 6.283), s: qr(0.4, 0.7) }); },
      farn: (x, z) => L.small.push({ n: ['Fern_1', 'Fern_2', 'Fern_1', 'Plant_1_Big', 'Plant_5'][Math.floor(q() * 5)], x, z, rot: qr(0, 6.283), s: qr(0.8, 1.5) }),
      pilz: (x, z) => L.small.push({ n: ['Mushroom_RedCap', 'Mushroom_Common', 'Mushroom_Laetiporus', 'Mushroom_Oyster', 'Fern_2'][Math.floor(q() * 5)], x, z, rot: qr(0, 6.283), s: qr(0.8, 1.7) }),
      hochgras: (x, z) => L.grass.push({ n: q() < 0.5 ? 'Grass_Wide_Tall' : 'Grass_Common_Tall', x, z, rot: qr(0, 6.283), s: qr(0.7, 1.1) }),
    };
    L.biomes = [];
    const openB = ['mohn', 'flachs', 'stern', 'heide', 'klee', 'hochgras'], woodB = ['farn', 'pilz'];
    for (let i = 0; i < 700 && L.biomes.length < 30; i++) {
      const p = pol(qr(0, 6.283), Math.sqrt(q()) * (R1 - 16)), f = forest(p.x, p.z), rad = qr(9, 15);
      if (L.biomes.some(b => dist(b, p) < b.r + rad - 3) || dist(p, L.camp) < L.camp.r + 4) continue;
      const k = f > 0.4 ? woodB[L.biomes.length % 2] : openB[(L.biomes.length + Math.floor(q() * 2)) % openB.length];
      L.biomes.push({ k, x: p.x, z: p.z, r: rad });
      for (let j = 0, n = Math.round(rad * rad * 0.42); j < n; j++) { const a = qr(0, 6.283), d = Math.pow(q(), 0.7) * rad, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (Math.hypot(x, z) > R1 + 2 || L.pathDist(x, z) < 1.5 || !free(x, z, 0) || L.sets.some(s => Math.hypot(s.x - x, s.z - z) < s.r * 0.7)) continue; BIOME[k](x, z); }
    }

    // ---- Fallen: Fangeisen im Wald, an den Lagern der Jäger und Holzfäller und neben den Hinterhalten (verletzen und bremsen, einmalig),
    // dazu Giftsporen in den Hexenringen (wer hineintritt, wirbelt eine Wolke auf). Ausgelöst vom Spielleiter in level1.js.
    L.traps = []; L.spores = L.sets.filter(s => s.k === 'hexen').map(s => ({ x: s.x, z: s.z, r: 2.4 }));
    const trap = (x, z) => { if (L.pathDist(x, z) < 1.6 || !free(x, z, 1) || !clear(x, z, 0.5) || L.traps.some(t => Math.hypot(t.x - x, t.z - z) < 6) || dist({ x, z }, L.start) < 30) return false; L.traps.push({ x, z, rot: qr(0, 6.283) }); return true; };   // Modell (offen/zu) stellt world1 dynamisch auf
    for (const st of L.sets) if (st.k === 'lager' || st.k === 'holz') for (let i = 0; i < 12; i++) { const a = qr(0, 6.283), d = st.r + qr(1.5, 4); if (trap(st.x + Math.cos(a) * d, st.z + Math.sin(a) * d)) break; }
    for (const am of L.ambush) for (let i = 0; i < 12; i++) { const a = qr(0, 6.283), d = qr(2.4, 5); if (trap(am.x + Math.cos(a) * d, am.z + Math.sin(a) * d)) break; }
    for (let i = 0, n = 0; i < 700 && n < 13; i++) { const p = pol(qr(0, 6.283), R1 * Math.sqrt(qr(0.03, 0.78))); if (forest(p.x, p.z) > 0.45 && trap(p.x, p.z)) n++; }
    // Pfeilfallen: eine Trittplatte mitten im Weg, daneben eine Säule mit Schießscharte; wer auf die Platte tritt, bekommt drei Pfeile
    L.arrows = [];
    { const cand = []; L.paths.forEach(p => { for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], len = Math.hypot(bx - ax, bz - az); for (let t = 4; t < len - 4; t += 7) cand.push({ x: ax + (bx - ax) * t / len, z: az + (bz - az) * t / len, ux: (bx - ax) / len, uz: (bz - az) / len }); } });
      for (let i = 0; i < 500 && L.arrows.length < 8; i++) { const c = cand[Math.floor(q() * cand.length)]; if (!c || dist(c, L.start) < 35 || sites.some(s => dist(s, c) < Math.max(14, s.tor ? s.r + 2 : 0)) || L.arrows.some(a => dist(a, c) < 30) || (L.ambush || []).some(a => dist(a, c) < 12)) continue;
        const sd = q() < 0.5 ? -1 : 1, px = c.x - c.uz * 3.6 * sd, pz = c.z + c.ux * 3.6 * sd; if (!clear(px, pz, 0.6)) continue;
        S('ColumnRoundShort', px, pz, Math.atan2(px - c.x, pz - c.z) + (qr(0, 6) - 3) * 0.2, 1, -0.1, 0.42);   // Efeu nach hinten, sonst hängt er vor der Schießscharte
        L.arrows.push({ id: 'pf' + L.arrows.length, x: c.x, z: c.z, rot: Math.atan2(c.ux, c.uz), sx: px, sz: pz }); } }
    // Wespennester: hängen am Waldrand über dem Weg; wer nahe kommt, scheucht den Schwarm auf (einmalig)
    L.nests = [];
    for (let i = 0; i < 700 && L.nests.length < 7; i++) { const t = L.trees[Math.floor(q() * L.trees.length)]; if (!t || Math.hypot(t.x, t.z) > R1 - 8 || L.pathDist(t.x, t.z) > 9 || L.pathDist(t.x, t.z) < 2.5 || dist(t, L.start) < 40 || L.nests.some(n => dist(n, t) < 35) || t.fest || /Pine|Dead/.test(t.n)) continue;
      L.nests.push({ id: 'nest' + L.nests.length, x: t.x + 0.9, z: t.z + 0.4, y: 3.2 + q() * 0.8, tree: t }); }
    // Sumpflöcher am Teich: zäher Schlamm bremst und zieht ein wenig Leben
    L.bogs = []; if (L.pond) for (let i = 0; i < 40 && L.bogs.length < 3; i++) { const a = qr(0, 6.283), d = L.pond.r + qr(1.8, 3.4), x = L.pond.x + Math.cos(a) * d, z = L.pond.z + Math.sin(a) * d; if (L.pathDist(x, z) < 2 || L.bogs.some(b => dist(b, { x, z }) < 5)) continue; L.bogs.push({ x, z, r: 1.6 + q() * 0.6 }); }
  }
  // ---- Lager des Dornenkeilers: offene, flache Wiese in Sichtweite eines Wegs, mit Schlammsuhle, aufgewühlter Erde und Wurzelstöcken
  // (eigener Würfel; Bäume und Felsen am Rand bleiben stehen, an ihnen rennt er sich den Schädel an)
  { const q = makeRng((seed ^ 0x6b0a42) >>> 0), qr = (a, b) => a + q() * (b - a); L.miniDeko = []; let best = null;
    for (let i = 0; i < 500; i++) {
      const p = pol(qr(0, 6.283), R1 * Math.sqrt(qr(0.05, 0.7))), w = L.pathDist(p.x, p.z); if (w < 8 || w > 17 || dist(p, L.start) < 42 || dist(p, L.camp) < 45 || sites.some(s => dist(s, p) < Math.max(24, s.tor ? s.r + 12 : 0)) || !free(p.x, p.z, 8) || forest(p.x, p.z) > 0.45) continue;
      const h = L.heightAt(p.x, p.z); let steil = 0, voll = 0; for (let k = 0; k < 24; k++) { const a = k * 0.2618, d = [12, 5, 8.5][k % 3], x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; steil = Math.max(steil, Math.abs(L.heightAt(x, z) - h)); if (!clear(x, z, 0.8)) voll += d < 5 ? 2 : 1; }
      if (!clear(p.x, p.z, 2.6)) voll += 4; const nah = Math.min(40, ...L.camps.map(c => dist(c, p))), g = steil * 1.6 + voll * 0.8 + Math.max(0, 24 - nah) * 0.25 + Math.abs(w - 11) * 0.12; if (!best || g < best.g) best = { ...p, g };
    }
    if (best) { const { x, z } = best, deko = (n, dx, dz, rot, s, o = {}) => L.miniDeko.push({ n, x: x + dx, z: z + dz, rot, s, ...o });
      deko('N_Suhle', 0, 0, qr(0, 6.283), 1.05, { flach: true });
      for (let k = 0, a = qr(0, 6.283); k < 6; k++, a += 1.047 + qr(-0.3, 0.3)) { const d = qr(4.8, 9.5); deko('N_Furche', Math.cos(a) * d, Math.sin(a) * d, qr(0, 6.283), qr(0.9, 1.25), { flach: true }); }
      for (let k = 0, n = 0, a = qr(0, 6.283); k < 14 && n < 3; k++, a += 1.25) { const d = qr(12, 14.5), sx = x + Math.cos(a) * d, sz = z + Math.sin(a) * d; if (L.pathDist(sx, sz) < 2.6 || !clear(sx, sz, 1.5)) continue; const rot = qr(0, 6.283); deko('N_Stumpf', sx - x, sz - z, rot, qr(0.85, 1.15)); L.col.addSeg(sx + Math.cos(rot) * 0.7, sz - Math.sin(rot) * 0.7, sx - Math.cos(rot) * 0.7, sz + Math.sin(rot) * 0.7, 0.75, 'prop'); n++; }
      for (const k of ['grass', 'flowers', 'small', 'wheat', 'bushes']) if (L[k]) L[k] = L[k].filter(o => { const d = Math.hypot(o.x - x, o.z - z); return d > (k === 'bushes' ? 4.5 : 2.5) && !L.miniDeko.some(e => e.n !== 'N_Suhle' && Math.hypot(o.x - e.x, o.z - e.z) < (e.n === 'N_Stumpf' ? 1.1 : 0.7)); });
      camp('keiler', x, z, ['keiler'], { tight: 0, wake: 46 }); L.miniOrt = { x, z }; } }
  wegfrei();   // und noch einmal für alles, was danach dazukam
  // Fässer, Kisten, Karren und Bänke mitten auf einem Weg rücken an seinen Rand (samt dem, was darauf liegt); ist dort kein Platz, bleiben sie
  for (const o of L.statics) { if (o.on || o.hang || !/^(Barrel|BarrelApples|BarrelHolder|CrateWooden|FarmCrate\w+|Cart|Bench|WeaponStand|Whetstone)$/.test(o.n) || L.pathDist(o.x, o.z) > 1.8) continue;
    const C = L.col.all.filter(c => c.of === o && !c.off), punkte = C.length ? C.flatMap(c => c.t ? [[c.ax, c.az, c.r], [(c.ax + c.bx) / 2, (c.az + c.bz) / 2, c.r], [c.bx, c.bz, c.r]] : [[c.x, c.z, c.r]]) : [[o.x, o.z, 0.35]], rand = (dx, dz) => Math.min(...punkte.map(([x, z, r]) => L.pathDist(x + dx, z + dz) - r));
    if (rand(0, 0) >= 0.45) continue; const auf = L.statics.filter(q => q.on === o || q !== o && (q.dy || 0) > 0.25 && Math.hypot(q.x - o.x, q.z - o.z) < 0.5); L.col.entferne(new Set(C)); let zug = null;
    for (let d = 0.3; d < 3 && !zug; d += 0.3) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, dx = Math.cos(a) * d, dz = Math.sin(a) * d; if (rand(dx, dz) < 0.6 || !punkte.every(([x, z, r]) => { const p = { x: x + dx, z: z + dz }; L.col.resolve(p, r + 0.08); return Math.hypot(p.x - x - dx, p.z - z - dz) < 0.02; }) || L.statics.some(q => q !== o && !auf.includes(q) && !/^(Floor|RockPath)/.test(q.n) && Math.hypot(q.x - o.x - dx, q.z - o.z - dz) < 0.75)) continue; zug = [dx, dz]; break; }
    const [dx, dz] = zug || [0, 0], dy = L.heightAt(o.x + dx, o.z + dz) - L.heightAt(o.x, o.z); for (const q of [o, ...auf]) { q.x += dx; q.z += dz; if (q.y != null) q.y += dy; } for (const c of C) { const k = c.t ? L.col.addSeg(c.ax + dx, c.az + dz, c.bx + dx, c.bz + dz, c.r, c.tag) : L.col.addCircle(c.x + dx, c.z + dz, c.r, c.tag); k.of = o; } }
  // ---- Eingänge frei halten: vor jeder Haustür und jeder Turmtür bleibt eine Gasse (3,2 m breit, 5 m tief) ohne Dinge und ohne Kollision
  { const gates = [...L.houses.map(h => ({ o: h, dx: h.type === 'C' ? 1 : 0, z0: h.l / 2 - 0.3, z1: h.l / 2 + 5 })), ...L.towers.map(T => ({ o: T, dx: 1, z0: 1.7, z1: 6.5 }))];
    const inGate = (x, z, m = 0) => gates.some(g => { const c = Math.cos(g.o.rot), sn = Math.sin(g.o.rot), dx = x - g.o.x, dz = z - g.o.z, lx = dx * c - dz * sn, lz = dx * sn + dz * c; return Math.abs(lx - g.dx) < 1.6 + m && lz > g.z0 - m && lz < g.z1 + m; });
    const gone = [], out = new Set();
    for (const c of L.col.all) { if (c.off || !['prop', 'rock', 'bush', 'tree', 'lantern', 'fence'].includes(c.tag)) continue; const x = c.t === 0 ? c.x : (c.ax + c.bx) / 2, z = c.t === 0 ? c.z : (c.az + c.bz) / 2, m = Math.min(c.r, 2.5) + 0.3; if (inGate(x, z, m) || (c.t === 1 && (inGate(c.ax, c.az, m) || inGate(c.bx, c.bz, m)))) { c.off = true; c.gone = true; gone.push([x, z]); if (c.of) out.add(c.of); } }
    const drop = (o) => out.has(o) || (o.on && out.has(o.on)) || inGate(o.x, o.z, 0.3) || gone.some(([x, z]) => Math.abs(o.x - x) < 0.05 && Math.abs(o.z - z) < 0.05);
    const flat = /^(Floor|RockPath)/;
    L.statics = L.statics.filter(o => flat.test(o.n) || !drop(o)); L.rocks = L.rocks.filter(o => !drop(o)); L.bushes = L.bushes.filter(o => !drop(o)); L.lanterns = L.lanterns.filter(o => !drop(o));
    L.trees = L.trees.filter(o => !drop(o)); if (L.traps) L.traps = L.traps.filter(o => !inGate(o.x, o.z, 1)); L.small = L.small.filter(o => !/Mushroom|Fern|Plant/.test(o.n) || !inGate(o.x, o.z, 0));
  }
  // ---- Fangeisen unter Bäumen hervorholen: unter tiefen Ästen sähe man sie nicht. Ohne Zufall gerechnet, die übrige Karte bleibt gleich
  const baumNah = (x, z) => L.trees.some(b => Math.hypot(b.x - x, b.z - z) < 1.3 + (b.s || 1));
  for (const t of L.traps || []) if (baumNah(t.x, t.z)) { let gut = null;
    for (let d = 1; d < 7 && !gut; d += 0.5) for (let i = 0; i < 16 && !gut; i++) { const a = t.rot + i * 0.3927, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; if (!baumNah(x, z) && L.pathDist(x, z) >= 1.6 && free(x, z, 1) && clear(x, z, 0.5) && !L.traps.some(o => o !== t && Math.hypot(o.x - x, o.z - z) < 6)) gut = [x, z]; }
    if (gut) [t.x, t.z] = gut; }
  // ---- Wiese ordnen (wiese.js): Halme und Blumen in Nestern, an Stämmen, Felsen, Zäunen, Mauern und Hauswänden statt gleichmäßig verstreut
  { const fest = L.col.all.filter(c => !c.off && /^(tree|rock|fence|wall|prop|lantern)$/.test(c.tag) && !(c.t === 1 && c.tag === 'wall' && imHaus(L, (c.ax + c.bx) / 2, (c.az + c.bz) / 2, 0.6)));
    const wand = (o, w, l) => { const e = [[-w, -l], [w, -l], [w, l], [-w, l]].map(([x, z]) => o.toW(x, z)); return e.map(([ax, az], i) => { const [bx, bz] = e[(i + 1) % 4], nx = -(bz - az), nz = bx - ax; return { ax, az, bx, bz, r: 0.12, seite: nx * ((ax + bx) / 2 - o.x) + nz * ((az + bz) / 2 - o.z) > 0 ? 1 : -1 }; }); };
    const weg = [...L.chests.filter(c => !c.house && !c.tower), ...(L.traps || []), ...(L.arrows || [])], tor = [...L.houses.map(h => h.toW(h.type === 'C' ? 1 : 0, h.l / 2 + 1)), ...L.towers.map(T => T.toW(1, 3.1))];
    const frei = (x, z, was) => Math.hypot(x, z) < R1 + 6 && L.pathDist(x, z) > 1.55 && !imHaus(L, x, z, 0.1) && !(L.pond && Math.hypot(x - L.pond.x, z - L.pond.z) < L.pond.r + 0.4) && !(SE && Math.hypot(x - SE.x, z - SE.z) < SEE.r + 1) && !(x > L.field.x0 - 0.8 && x < L.field.x1 + 0.8 && z > L.field.z0 - 0.8 && z < L.field.z1 + 0.8)
      && (was > 0 || free(x, z, -0.6) || L.houses.some(h => Math.hypot(x - h.x, z - h.z) < h.l / 2 + 1.4)) && !weg.some(q => Math.hypot(q.x - x, q.z - z) < 1) && !tor.some(([a, b]) => Math.hypot(a - x, b - z) < 1.7) && !(L.miniOrt && Math.hypot(L.miniOrt.x - x, L.miniOrt.z - z) < 2.6);
    const saum = segs.flatMap(([ax, az, bx, bz]) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 4)); return Array.from({ length: n }, (_, i) => ({ ax: ax + (bx - ax) * i / n, az: az + (bz - az) * i / n, bx: ax + (bx - ax) * (i + 1) / n, bz: az + (bz - az) * (i + 1) / n, r: 1.62 })); });   // Wegränder
    const W = new Wiese(seed, [...fest, ...L.houses.flatMap(h => wand(h, h.w / 2, h.l / 2)), ...L.towers.flatMap(T => wand(T, 2, 2))], frei);
    const halm = (n, a, b) => (x, z, w) => L.grass.push({ n: n[Math.floor(w() * n.length)], x, z, rot: w() * 6.283, s: a + (b - a) * w() }), bluete = (x, z, w) => L.flowers.push({ n: ['Flower_1_Single', 'Flower_3_Single', 'Flower_7_Single', 'Flower_2_Single'][Math.floor(w() * 4)], x, z, rot: w() * 6.283, s: 0.34 + 0.2 * w() });
    W.ordne(L.grass.filter(o => o.n !== 'Grass_Wheat'), { fuss: 0.34, nest: 0.42, feld: 6, weit: 1.25 });
    W.ordne(L.flowers, { fuss: 0.12, nest: 0.74, feld: 6, weit: 1.55, gross: 0.15 });   // dieselben Nester wie die Halme: Blumen rings um die Grasinseln
    W.ordne(L.small.filter(o => /^(Mushroom|Fern|Plant|Clover)/.test(o.n)), { fuss: 0.4, nest: 0.3, feld: 6, weit: 1, salz: 77, gross: 0.15, ab: 0.15, breit: 0.6 });
    // Säume: an Hauswänden, Mauern und Wegrändern wächst mehr als auf der Wiese
    const waende = [...L.houses.flatMap(h => wand(h, h.w / 2, h.l / 2)), ...L.towers.flatMap(T => wand(T, 2, 2))];
    W.saum(waende, 0.75, halm(['Grass_Common_Short', 'Grass_Wide_Short', 'Grass_Common_Tall'], 0.45, 0.8), { ab: 0.3, breit: 0.45 }); W.saum(waende, 0.22, bluete, { ab: 0.38, breit: 0.4 });
    W.saum(saum, 0.26, halm(GR, 0.42, 0.8), { ab: 0, breit: 1.1, was: 0 }); W.saum(saum, 0.035, bluete, { ab: 0.1, breit: 1.2, was: 0 });
    W.saum(fest.filter(c => c.t === 1 && /wall|fence/.test(c.tag)), 0.3, halm(GR, 0.45, 0.8), { ab: 0.05, breit: 0.35 }); }
  // ---- Lagerplatz des Orks: Werkecke, Vorräte, Übungspuppe und ein Sonnendach am Mauerring, Baumstümpfe um das Feuer, Laternen am Eingang.
  // Die Mitte bleibt frei für den Kampf; ohne r() und q(), damit keine Karte anders ausfällt
  // ---- Aufräumen: kein Gras, keine Blumen und Büsche mitten in Kisten, Wagen, Bänken, Säulen oder durch Bodenplatten
  { const F = new Footprints({ ...FOOT1, ...FLOORS1 }, 4); for (const o of L.statics) if (!o.on) F.add(F.of(o.n, o.x, o.z, o.rot, o.s), o.n);
    const solid = (q) => q.tag !== 'RW_Stump';
    { const c = L.camp, weg = (o) => Math.hypot(o.x - c.x, o.z - c.z) > c.r + 0.7 && Math.hypot(o.x - L.ahne.x, o.z - L.ahne.z) > 4.6; for (const k of ['grass', 'flowers', 'wheat', 'small', 'bushes', 'rocks']) if (L[k]) L[k] = L[k].filter(weg); }   // auf dem Pflaster der Arena wächst nichts
    L.grass = L.grass.filter(o => !F.at(o.x, o.z, 0.08)); L.flowers = L.flowers.filter(o => !F.at(o.x, o.z, 0.1)); L.wheat = L.wheat.filter(o => !F.at(o.x, o.z, 0.15));
    L.small = L.small.filter(o => !F.at(o.x, o.z, 0.12, solid)); L.bushes = L.bushes.filter(o => !F.at(o.x, o.z, 0.55 * o.s)); }
  // ---- Ware auf den Marktständen: jeder Stand führt etwas anderes, der Karren Gemüse. Ganz am Ende und ohne r() und q(), damit keine Karte anders ausfällt
  { const TISCH = 0.84, WARE = [
      [['Chalice', -0.66, 0.1], ['Chalice', -0.5, -0.12, 1], ['Mug', -0.28, 0.14, 0.6], ['Mug', -0.1, -0.06, 2.4], ['Bottle_1', 0.1, -0.2], ['Bottle_1', 0.25, -0.15, 1], ['SmallBottles_1', 0.24, 0.16, 0.2, 1.2], ['CoinPile', 0.52, 0.16, 0.5], ['CandleStick', 0.68, -0.12, 0.4]],
      [['BookStack_2', -0.6, 0, 0.3], ['BookStack_2', -0.26, -0.12, 1.3, 0.9], ['Scroll_2', -0.24, 0.17, 0.2], ['Scroll_2', 0.06, 0.12, -0.3], ['Scroll_2', 0.08, -0.08, 0.15], ['SmallBottles_1', 0.36, -0.16, 0, 1.3], ['Mug', 0.4, 0.15, 1], ['CandleStick', 0.68, 0, 0.8]],
      [['Kuerbis_1', -0.55, 0, 0.4, 0.62], ['Kuerbis_3', -0.08, -0.04, 1.7, 0.55], ['Kuerbis_2', 0.32, 0.06, 2.9, 0.5], ['Mug', 0.6, 0.18, 0.4], ['Bottle_1', 0.68, -0.14]]];
    const auf = (b, n, x, y, z, dr = 0, sc = 1) => { const c = Math.cos(b.rot), w = Math.sin(b.rot), k = b.s; S(n, b.x + (x * c + z * w) * k, b.z + (z * c - x * w) * k, b.rot + dr, sc * k, y * k, 0, b); };
    let nr = seed >>> 0; for (const o of [...L.statics]) if (o.n === 'StallEmpty' && !L.statics.some(q => q.on === o)) for (const [n, x, z, dr, sc] of WARE[nr++ % 3]) auf(o, n, x, TISCH, z, dr, sc);
      else if (o.n === 'StallCartEmpty' && !L.statics.some(q => q.on === o)) for (const [n, x, y, z, dr, sc] of [['FarmCrateCarrot', -0.42, 0.83, 0.1, 0.05, 0.85], ['FarmCrateApple', 0.36, 0.83, 0.1, -0.04, 0.85], ['Bottle_1', -0.6, 1.14, -0.26], ['Bottle_1', -0.42, 1.14, -0.24, 1], ['Mug', 0.1, 1.14, -0.25, 2], ['Mug', 0.34, 1.14, -0.24, 0.5], ['SmallBottles_1', 0.62, 1.14, -0.24, 0, 1.2]]) auf(o, n, x, y, z, dr, sc); }
  // ---- Trampelpfade (nur gemalt): von jeder Haus- und Turmtür zum nächsten Weg, um Hindernisse herum; der Hauptweg läuft bis auf den Torvorplatz durch
  { const eng = (x, z) => L.col.resolve({ x, z }, 0.4) || L.pond && Math.hypot(x - L.pond.x, z - L.pond.z) < L.pond.r + 0.8 || imHaus(L, x, z, 0.3) || x > L.field.x0 - 0.5 && x < L.field.x1 + 0.5 && z > L.field.z0 - 0.5 && z < L.field.z1 + 0.5;
    const punkt = (A, M, B, t) => [0, 1].map(i => (1 - t) ** 2 * A[i] + 2 * t * (1 - t) * M[i] + t * t * B[i]), ziele = segs.flatMap(([ax, az, bx, bz]) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2)); return Array.from({ length: n + 1 }, (_, i) => [ax + (bx - ax) * i / n, az + (bz - az) * i / n]); });
    L.pfade = [{ w: 2.6, p: [[gateFront.x, gateFront.z], L.gate.toW(0, 6.5), L.gate.toW(0, 4)] }];
    const tueren = [...L.houses.map(h => [h.toW(h.type === 'C' ? 1 : 0, h.l / 2 + 0.7), h.toW(h.type === 'C' ? 1 : 0, h.l / 2 + 3)]), ...L.towers.map(T => [T.toW(1, 2.6), T.toW(1, 4.9)])];
    for (const [A, V0] of tueren) { let best = null;
      for (const B of ziele) { const d = Math.hypot(B[0] - V0[0], B[1] - V0[1]); if (d < 1 || d > 30) continue; const ux = (B[0] - V0[0]) / d, uz = (B[1] - V0[1]) / d, vor = Math.max(0, -(ux * (V0[0] - A[0]) + uz * (V0[1] - A[1])) / 2.3);
        for (const k of [0.12, -0.12, 0.3, -0.3, 0.5, -0.5]) { const kosten = d * (1 + Math.abs(k) * 0.4 + vor * 0.8); if (best && kosten >= best.kosten) continue; const M = [(V0[0] + B[0]) / 2 - uz * d * k, (V0[1] + B[1]) / 2 + ux * d * k]; let ok = true; for (let i = 1, n = Math.ceil(d / 0.5); ok && i <= n; i++) ok = !eng(...punkt(V0, M, B, i / n)); if (ok) best = { kosten, M, B, d }; } }
      if (best) { const n = Math.ceil(best.d / 1.2); L.pfade.push({ w: 1.15, p: [A, ...Array.from({ length: n + 1 }, (_, i) => punkt(V0, best.M, best.B, i / n))] }); } }
    const S = L.pfade.flatMap(q => q.p.slice(1).map((b, i) => [...q.p[i], ...b, q.w / 2])), auf = (x, z, d) => S.some(([ax, az, bx, bz, w]) => { const l = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) < w + d; });
    L.grass = L.grass.filter(o => !auf(o.x, o.z, 0.05)); L.flowers = L.flowers.filter(o => !auf(o.x, o.z, 0.05)); L.small = L.small.filter(o => !auf(o.x, o.z, 0)); }
  L.sites = sites; for (const k of ['grass', 'flowers', 'bushes', 'small', 'trees', 'rocks']) L[k] = L[k].filter(o => !HG.weg(o.x, o.z)); L.stones = L.stones.filter(o => HG.abstand(o.x, o.z) > 0.6);
  passeAn(L);   // Hindernisse auf die sichtbare Form bringen (ganz zum Schluss, das Verteilen rechnet mit den einfachen Kreisen)
  return L;
}
