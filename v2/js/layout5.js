// Ebene 5 – Der Höllenschlund: begehbare Flächen, Kollision und feste Punkte.
// Aufbau von Süden nach Norden: Felsvorsprung mit Ankunftsportal -> Damm -> Felsinsel -> Damm -> große Plattform über dem Lavasee.
import { Colliders } from './collide.js';
import { makeRng } from './rng.js';

export const LAVA_Y = -2.6;      // Höhe des Lavasees
export const PLAT_R = 24;        // Radius der Boss-Plattform
export const WALL_R = 72;        // Radius der Halle am Lavaspiegel

export function makeLayout5(seed = 9031) {
  const r = makeRng(seed);
  const island = { x: 0, z: 39.5, r: 6.5, y: 1.2 }, ledge = { x: 0, z: 61.5, r: 8, y: 2.6 };
  const HW = 2.3; // halbe Breite der Dämme
  const dams = [{ z0: 23.2, z1: 33.8, y0: 0, y1: island.y }, { z0: 45.2, z1: 54.2, y0: island.y, y1: ledge.y }];
  const inCircle = (c, x, z, pad = 0) => Math.hypot(x - c.x, z - c.z) < c.r + pad;
  const inPlat = (x, z, pad = 0) => Math.hypot(x, z) < PLAT_R + pad;
  const inDam = (x, z, pad = 0) => Math.abs(x) < HW + pad && dams.some(d => z >= d.z0 - 0.4 && z <= d.z1 + 0.4);
  // Vor der Halle: Spawnraum im Süden, dann verwinkelte Gänge durch den Fels bis auf den Vorsprung (alles auf Höhe des Vorsprungs)
  const room = { x: 0, z: 128, r: 8.5 }, CHW = 1.9;
  const gang = [[0, 120], [0, 110], [12, 110], [12, 96], [-9, 96], [-9, 84], [0, 84], [0, 67]];
  const segs = []; for (let i = 0; i < gang.length - 1; i++) segs.push([...gang[i], ...gang[i + 1]]);
  const segDist = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return [Math.hypot(x - ax - dx * t, z - az - dz * t), ax + dx * t, az + dz * t]; };
  const inGang = (x, z, pad = 0) => segs.some(sg => segDist(x, z, sg)[0] < CHW + pad) || Math.hypot(x - room.x, z - room.z) < room.r + pad;
  // Steht man hier auf festem Boden?
  const walk = (x, z, pad = 0) => inPlat(x, z, pad) || inCircle(island, x, z, pad) || inCircle(ledge, x, z, pad) || inDam(x, z, pad) || inGang(x, z, pad);
  const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
  const pathY = (z) => z <= dams[0].z0 ? 0 : z < dams[0].z1 ? lerp(0, island.y, (z - dams[0].z0) / (dams[0].z1 - dams[0].z0)) : z <= dams[1].z0 ? island.y : z < dams[1].z1 ? lerp(island.y, ledge.y, (z - dams[1].z0) / (dams[1].z1 - dams[1].z0)) : ledge.y;
  const heightAt = (x, z) => inPlat(x, z, 0.5) ? 0 : walk(x, z, 0.5) ? pathY(z) : LAVA_Y;

  // Rand: Punkte auf der Außenlinie aller Flächen mit Normale nach außen (für Randsteine und die unsichtbare Kante)
  const rim = [];
  const addRim = (x, z, nx, nz) => { if (!walk(x + nx * 0.25, z + nz * 0.25)) rim.push({ x, z, nx, nz, y: inPlat(x, z, 0.3) ? 0 : pathY(z) }); };
  const ringPts = (c, rad, step = 0.55) => { const n = Math.ceil(Math.PI * 2 * rad / step); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; addRim(c.x + Math.cos(a) * rad, c.z + Math.sin(a) * rad, Math.cos(a), Math.sin(a)); } };
  ringPts({ x: 0, z: 0 }, PLAT_R); ringPts(island, island.r); ringPts(ledge, ledge.r);
  for (const d of dams) for (let z = d.z0; z <= d.z1; z += 0.55) for (const s of [-1, 1]) addRim(s * HW, z, s, 0);
  // Kante: Wer (oder was) über den Fels hinausgeraten würde, wird auf den nächsten festen Punkt zurückgesetzt.
  // So bleiben Spieler, Gegner und Beute auf dem Fels (auch nach einem Teleport), Geschosse und Blicke gehen frei über die Lava.
  const col = new Colliders(6, 150);
  const M = 0.3; // Abstand zur Kante
  const intoCircle = (c, x, z) => { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, (c.r - M) / d); return [c.x + dx * k, c.z + dz * k]; };
  const nearestWalk = (x, z) => {
    const cand = [intoCircle({ x: 0, z: 0, r: PLAT_R }, x, z), intoCircle(island, x, z), intoCircle(ledge, x, z), intoCircle(room, x, z), ...dams.map(d => [Math.max(-HW + M, Math.min(HW - M, x)), Math.max(d.z0 - 0.4, Math.min(d.z1 + 0.4, z))]),
      ...segs.map(sg => { const [d, px, pz] = segDist(x, z, sg); const k = d > CHW - M ? (CHW - M) / d : 1; return [px + (x - px) * k, pz + (z - pz) * k]; })];
    let best = cand[0], bd = 1e9; for (const c of cand) { const dd = Math.hypot(c[0] - x, c[1] - z); if (dd < bd) { bd = dd; best = c; } } return best;
  };
  const baseResolve = col.resolve.bind(col);
  col.resolve = (pos, radius) => {
    let hit = baseResolve(pos, radius);
    if (!walk(pos.x, pos.z, -M + 0.01)) { const q = nearestWalk(pos.x, pos.z); pos.x = q[0]; pos.z = q[1]; hit = true; }
    return hit;
  };

  // Duellplatz auf dem Vorsprung: Stelen und Glutschwerter im Rund, der Weg in der Mitte (x = 0) bleibt frei
  const stelen = [[-6.7, 64.6], [6.7, 64.6], [-6.9, 58.0], [6.9, 58.0]].map(([x, z]) => ({ n: 'G_Stele', x, z, y: ledge.y, rot: Math.atan2(-x, ledge.z - z), s: 1.15 })), schwerter = [[-5.0, 67.2, 0.4], [5.1, 67.0, 2.1], [-7.2, 63.1, 1.2], [7.2, 63.3, 4.0], [4.0, 55.3, 5.2]].map(([x, z, rot], i) => ({ n: 'G_Schwert', x, z, y: ledge.y, rot, s: 0.95 + (i % 3) * 0.12 }));
  for (const o of stelen) col.addCircle(o.x, o.z, 0.5, 'deko'); for (const o of schwerter) col.addCircle(o.x, o.z, 0.42, 'deko');
  // Funde in den Gängen: an der Wand, damit der Weg frei bleibt; jedes Stück hat eine kleine Kollision
  const gangDeco = [[13.35, 103, 'Rippen', Math.PI / 2, 0.55, 0.7], [-10.45, 91, 'Schaedel', 1.8, 1, 0.35], [13.4, 106, 'Truemmer', 0.2, 0.8, 0.5], [-10.4, 87.6, 'Urne', 0.9, 1, 0.4]];
  for (const [x, z, , , , rad] of gangDeco) col.addCircle(x, z, rad, 'deko');
  for (const k of [-1, 1]) { col.addCircle(room.x + k * 4.2, room.z - 2.5, 1.1, 'deko'); col.addCircle(ledge.x + k * 6.55, ledge.z, 0.9, 'deko'); }   // Feuerbecken im Spawnraum, Drusen am Vorsprung
  col.addCircle(room.x - 6.6, room.z - 1.4, 0.6, 'deko');   // Trümmer
  // Fackeln in den Gängen (abwechselnd links und rechts) und rund um den Spawnraum: [x, z, Drehung], ganz auf dem Boden, mit Kollision
  const gangLights = [];
  segs.forEach(([ax, az, bx, bz]) => { const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, o = CHW - 0.42;
    for (let t = 3, k = 0; t < len - 1; t += 7, k++) { const sd = k % 2 ? 1 : -1, x = ax + ux * t - uz * o * sd, z = az + uz * t + ux * o * sd; if (z >= 72) gangLights.push([x, z, Math.atan2(uz * sd, -ux * sd)]); } });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.5, x = room.x + Math.cos(a) * (room.r - 0.6), z = room.z + Math.sin(a) * (room.r - 0.6); if (Math.abs(x) > 3.4 || z < room.z) gangLights.push([x, z, Math.atan2(-Math.cos(a), -Math.sin(a))]); }   // nicht hinter dem Ankunftsportal
  for (const [x, z] of gangLights) col.addCircle(x, z, 0.26, 'deko');
  // Basaltsäulen-Gruppen als Deckung auf der Plattform
  const cover = [];
  for (const [a, d] of [[0.55, 13.5], [1.85, 15], [2.9, 12.5], [4.1, 14.5], [5.35, 13], [1.2, 6.8], [4.75, 7.2]]) {
    const x = Math.sin(a) * d, z = Math.cos(a) * d, rad = d < 8 ? 1.15 : 1.5 + r() * 0.35;
    cover.push({ x, z, r: rad, h: 2.6 + r() * 2.2, seed: Math.floor(r() * 1e6) }); col.addCircle(x, z, rad, 'saeule');
  }
  // Lavabecken im Plattformboden (Gefahr, begehbar)
  const pools = [[1.2, 18.2, 2.3], [2.45, 18.5, 2.0], [3.78, 17.8, 2.4], [4.65, 19, 2.1], [5.9, 18.2, 1.9], [0.15, 9.5, 1.5], [3.2, 6, 1.7]].map(([a, d, rad]) => ({ x: Math.sin(a) * d, z: Math.cos(a) * d, r: rad }));

  return {
    name: 'Der Höllenschlund', level: 5, R: 140, seed, col, heightAt, walk, pathY, rim, island, ledge, dams, HW, cover, pools, room, gang, CHW, gangLights, gangDeco: gangDeco.map(d => d.slice(0, 5)),
    ceil: 30,
    start: { x: 0, z: 129.5, yaw: 0 },
    arrival: { x: 0, z: 135.2 },                // Ankunftsportal an der Südwand des Spawnraums
    bossSpot: { x: 0, z: -3 }, center: { x: 0, z: 0 },
    exit: { x: 6.5, z: -18 },                   // Portal nach Hause (erscheint nach dem Sieg)
    chests: [{ id: 'l3a', x: -4.4, z: 40.2, rot: Math.PI / 2 }, { id: 'l3b', x: 4.4, z: 38.8, rot: -Math.PI / 2 }],
    bossChest: { id: 'l3boss', x: -6.5, z: -18, rot: 0 },
    // Vharok, der Glutritter, bewacht den Vorsprung: Duellstelen und Glutschwerter säumen den Rand (minibosse.js)
    miniDeko: [...stelen, ...schwerter],
    camps: [
      { id: 'l3ritter', x: ledge.x, z: ledge.z, mobs: ['glutritter'], tight: 0, wake: 21 },
      { id: 'l3insel', x: 0, z: 39.5, mobs: ['imp', 'hound', 'imp'], tight: 2.6, wake: 34 },
      { id: 'l3tor', x: 0, z: 17.5, mobs: ['brute', 'spitter', 'watcher'], tight: 3, wake: 30 },
      { id: 'l3gang', x: 2, z: 96, mobs: ['imp', 'hound'], tight: 2, wake: 16 },
      { id: 'l3gang2', x: -9, z: 88, mobs: ['imp', 'imp', 'spitter'], tight: 1.6, wake: 14 },
    ],
    fog: { x: 0, z: 0, r0: 150, r1: 15 },
    reward: 320,
  };
}
