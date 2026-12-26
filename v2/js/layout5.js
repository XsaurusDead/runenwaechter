// Ebene 5 – Der Höllenschlund: begehbare Flächen, Kollision und feste Punkte.
// Aufbau von Süden nach Norden: Felsvorsprung mit Torhaus -> Damm -> Felsinsel -> Damm -> große Plattform über dem Lavasee. Vom Vorsprung und von der
// Felsinsel führen Kettenbrücken zu zwei Festungsinseln, der Kolossschmiede und dem Seelenkerker (bauplan5.js).
import { Colliders } from './collide.js';
import { RAUM5, GANGZUG, imGang, imRaum, imOffen, gangHoehe, deckenhoehe, naechste, umriss, richteGang, KAMMERN5 } from './gang5.js';
import { drachenkrone } from './arenaplan.js';
import { FESTUNG, festungsgrund, festung, stegort, steghoehe } from './bauplan5.js';

export const LAVA_Y = -2.6;      // Höhe des Lavasees
export const PLAT_R = 30;        // Radius der Boss-Plattform
export const WALL_R = 82;        // Radius der Halle am Lavaspiegel
// Plätze der Einrichtung stammen aus der ersten Fassung (Plattform 24 m, Insel bei z 39,5, Vorsprung 8 m bei z 61,5, Halle 72 m). neu(x, z) rechnet sie um:
// Was am Rand einer Fläche stand, steht wieder am Rand, was draußen im See stand, rückt genauso weit nach außen.
const VORSPRUNG = { x: 0, z: 68, r: 11.5 }, INSEL = { x: 0, z: 43.25, r: 6.5 };
export function neu(x, z) {
  if (z > 50) { const dz = z - 61.5, d = Math.hypot(x, dz), k = d ? 1 + (VORSPRUNG.r - 8) * Math.min(1, d / 8) / d : 1; return [x * k, VORSPRUNG.z + dz * k]; }
  if (z > 36 || z > 32.5 && Math.abs(x) < 9) return [x, z + INSEL.z - 39.5];
  if (z < -24 && Math.abs(x) < 9) return [x, z - PLAT_R + 24];
  const d = Math.hypot(x, z), k = d ? 1 + (PLAT_R - 24) * Math.min(1, d / 24) / d : 1; return [x * k, z * k];
}

export function makeLayout5(seed = 9031) {
  const island = { ...INSEL, y: 1.2 }, ledge = { ...VORSPRUNG, y: 2.6 };
  const HW = 2.3; // halbe Breite der Dämme
  const dams = [{ z0: PLAT_R - 0.8, z1: island.z - 5.7, y0: 0, y1: island.y }, { z0: island.z + 5.7, z1: ledge.z - ledge.r + 0.7, y0: island.y, y1: ledge.y }];
  const inCircle = (c, x, z, pad = 0) => Math.hypot(x - c.x, z - c.z) < c.r + pad;
  const inPlat = (x, z, pad = 0) => Math.hypot(x, z) < PLAT_R + pad;
  const inDam = (x, z, pad = 0) => Math.abs(x) < HW + pad && dams.some(d => z >= d.z0 - 0.4 && z <= d.z1 + 0.4);
  // Vor der Halle: Startraum im Süden, dann die Gänge durch den Fels bis auf den Vorsprung, alles auf Höhe des Vorsprungs (gang5.js)
  const room = RAUM5, gang = GANGZUG;
  // Steht man hier auf festem Boden?
  const FEST = festungsgrund(ledge, island), aufInsel = (x, z, pad = 0) => FEST.inseln.find(i => inCircle(i, x, z, pad)), aufSteg = (x, z, pad = 0) => FEST.stege.find(s => { const [t, q] = stegort(s, x, z); return t > -0.3 && t < s.L + 0.3 && Math.abs(q) < FESTUNG.halb + pad; });   // Festungsinseln und Kettenbrücken (bauplan5.js)
  const walk0 = (x, z, pad = 0) => inPlat(x, z, pad) || inCircle(island, x, z, pad) || inCircle(ledge, x, z, pad) || inDam(x, z, pad) || z > 72 && imGang(x, z, pad);
  const walk = (x, z, pad = 0) => walk0(x, z, pad) || !!aufInsel(x, z, pad) || !!aufSteg(x, z, pad);
  const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
  const pathY = (z) => z <= dams[0].z0 ? 0 : z < dams[0].z1 ? lerp(0, island.y, (z - dams[0].z0) / (dams[0].z1 - dams[0].z0)) : z <= dams[1].z0 ? island.y : z < dams[1].z1 ? lerp(island.y, ledge.y, (z - dams[1].z0) / (dams[1].z1 - dams[1].z0)) : ledge.y;
  const heightAt = (x, z) => { if (inPlat(x, z, 0.5)) return 0; if (z > 80) return gangHoehe(x, z, ledge.y) ?? LAVA_Y; if (walk0(x, z, 0.5)) return pathY(z); if (aufInsel(x, z, 0.35)) return FESTUNG.y; const s = aufSteg(x, z, 0.6); return s ? steghoehe(s, x, z) : LAVA_Y; };

  // Rand: Punkte auf der Außenlinie aller Flächen mit Normale nach außen (für Randsteine und die unsichtbare Kante)
  const rim = [];
  const addRim = (x, z, nx, nz) => { if (!walk(x + nx * 0.25, z + nz * 0.25)) rim.push({ x, z, nx, nz, y: inPlat(x, z, 0.3) ? 0 : aufInsel(x, z, 0.3) ? FESTUNG.y : pathY(z) }); };
  const ringPts = (c, rad, step = 0.55) => { const n = Math.ceil(Math.PI * 2 * rad / step); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; addRim(c.x + Math.cos(a) * rad, c.z + Math.sin(a) * rad, Math.cos(a), Math.sin(a)); } };
  ringPts({ x: 0, z: 0 }, PLAT_R); ringPts(island, island.r); ringPts(ledge, ledge.r); for (const i of FEST.inseln) ringPts(i, i.r);
  for (const d of dams) for (let z = d.z0; z <= d.z1; z += 0.55) for (const s of [-1, 1]) addRim(s * HW, z, s, 0);
  umriss(false, 0.55, 0, (x, z, nx, nz) => { if (imOffen(x + nx * 0.5, z + nz * 0.5) && !imGang(x + nx * 0.3, z + nz * 0.3, 0.3)) rim.push({ x, z, nx, nz, y: ledge.y }); });   // Damm, Kessel und Brückenköpfe über der Lava
  // Kante: Wer (oder was) über den Fels hinausgeraten würde, wird auf den nächsten festen Punkt zurückgesetzt.
  // So bleiben Spieler, Gegner und Beute auf dem Fels (auch nach einem Teleport), Geschosse und Blicke gehen frei über die Lava.
  const col = new Colliders(6, 212);
  const M = 0.3; // Abstand zur Kante
  const intoCircle = (c, x, z) => { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, (c.r - M) / d); return [c.x + dx * k, c.z + dz * k]; };
  const nearestWalk = (x, z) => {
    const cand = [intoCircle({ x: 0, z: 0, r: PLAT_R }, x, z), intoCircle(island, x, z), intoCircle(ledge, x, z), ...naechste(x, z, M), ...FEST.inseln.map(i => intoCircle(i, x, z)), ...FEST.stege.map(s => { const [t, q] = stegort(s, x, z), a = Math.max(0, Math.min(s.L, t)), b = Math.max(M - FESTUNG.halb, Math.min(FESTUNG.halb - M, q)); return [s.ax + s.ux * a + s.uz * b, s.az + s.uz * a - s.ux * b]; }), ...dams.map(d => [Math.max(-HW + M, Math.min(HW - M, x)), Math.max(d.z0 - 0.4, Math.min(d.z1 + 0.4, z))])];
    let best = cand[0], bd = 1e9; for (const c of cand) { const dd = Math.hypot(c[0] - x, c[1] - z); if (dd < bd) { bd = dd; best = c; } } return best;
  };
  // Felswände der Gänge: halten Blicke und Schüsse auf (Schritte hält schon die Kante)
  { let v = null; umriss(true, 1.6, 0.35, (x, z, nx, nz, t, neu) => { if (z < 84) { v = null; return; } if (!neu && v && Math.hypot(v[0] - x, v[1] - z) < 3) col.addSeg(v[0], v[1], x, z, 0.2, 'fels').fern = true; v = [x, z]; }); }
  const baseResolve = col.resolve.bind(col);
  col.resolve = (pos, radius, y) => {   // y: im Flug (fliegen.js) – was darunter endet, zählt nicht, und über die Lava darf man auch
    let hit = baseResolve(pos, radius, y);
    if (y === undefined && !walk(pos.x, pos.z, -M + 0.01)) { const q = nearestWalk(pos.x, pos.z); pos.x = q[0]; pos.z = q[1]; hit = true; }
    return hit;
  };

  // Duellplatz auf dem Vorsprung: Stelen und Glutschwerter im Rund, der Weg in der Mitte (x = 0) bleibt frei
  const stelen = [[-8.9, 60.9], [8.9, 60.9]].map(([x, z]) => ({ n: 'G_Stele', x, z, y: ledge.y, rot: Math.atan2(-x, ledge.z - z), s: 1.15 })), schwerter = [[-4.5, 77.4, 0.4], [4.6, 77.2, 2.1], [-4.4, 58.2, 1.2], [4.3, 58.1, 4.0]].map(([x, z, rot], i) => ({ n: 'G_Schwert', x, z, y: ledge.y, rot, s: 0.95 + (i % 3) * 0.12 }));
  for (const o of stelen) col.addCircle(o.x, o.z, 0.42, 'deko'); for (const o of schwerter) col.addCircle(o.x, o.z, 0.2, 'deko');
  for (const k of [-1, 1]) col.addCircle(...neu(k * 6.58, 61.54), 0.9, 'deko');   // Drusen am Vorsprung
  const L = {
    name: 'Der Höllenschlund', level: 5, R: 208, seed, col, heightAt, walk, pathY, rim, island, ledge, dams, HW, room, gang,
    ceil: 30, ceilAt: (x, z) => { if (z <= 80) return 30; let h = ledge.y + (deckenhoehe(x, z, 0.4) || 5.6) - 1.1; for (const b of L.gangplan?.boegen || []) { const dx = x - b.x, dz = z - b.z, v = dx * b.m + dz * b.c; if (Math.abs(v) > b.ht) continue; const u = Math.abs(dx * b.c - dz * b.m) / b.hb; if (u < 1) h = Math.min(h, b.rund ? b.y + (b.h - b.y) * Math.sqrt(1 - u * u * 0.96) : b.h); } return h; }, gangFrei: (x, z) => z > 78 && imRaum(x, z, -0.75),
    neu, start: { x: 0, z: room.z + 4.6, yaw: 0 },
    arrival: { x: 0, z: room.z + 10.7 },                // Ankunftsportal an der Südwand des Spawnraums
    wachen: [{ x: ledge.x, z: ledge.z, st: 0, p: 0 }],   // erst Vharok, dann kommt der Drache (Wegmal auf der Karte)
    bossSpot: { x: 0, z: -3 }, center: { x: 0, z: 0 },
    chests: [{ id: 'l3a', x: -4.7, z: island.z - 1.9, rot: Math.PI / 2 }, { id: 'l3b', x: 4.7, z: island.z - 1.9, rot: -Math.PI / 2 }],
    // Vharok, der Glutritter, bewacht den Vorsprung: Duellstelen und Glutschwerter säumen den Rand (minibosse.js)
    miniDeko: [...stelen, ...schwerter],
    camps: [
      { id: 'l3ritter', x: ledge.x, z: ledge.z, mobs: ['glutritter'], tight: 0, wake: 23 },
      { id: 'l3insel', x: 0, z: island.z, mobs: ['imp', 'hound', 'imp'], tight: 2.6, wake: 34 },
      { id: 'l3tor', x: 0, z: PLAT_R - 7, mobs: ['brute', 'spitter', 'watcher'], tight: 3, wake: 30 },
    ],
    festung: FEST, fog: { x: 0, z: 0, r0: 216, r1: 19 },
    reward: 320,
  };
  L.kammern = KAMMERN5; const G = L.gangplan = richteGang(L, col, ledge.y); L.gangLights = G.fackeln; L.gangGlut = G.glut; L.camps.push(...G.camps); L.chests.push(...G.truhen);   // Einrichtung, Lager und Truhen der Gänge
  festung(L, col); L.chests.push(...L.festteile.truhen); L.camps.push(...L.lager5);   // Torhaus, Schmiede, Kerker, Ringmauer, Zitadelle
  for (const c of L.chests) col.addCircle(c.x, c.z, 0.5, 'chest');
  drachenkrone(L, PLAT_R);   // Einrichtung der Arena: Deckung, Lavabecken, Portal nach Hause, Truhe (arenaplan.js)
  return L;
}
