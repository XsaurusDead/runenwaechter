// Ebene 5 – Der Höllenschlund: begehbare Flächen, Kollision und feste Punkte.
// Aufbau von Süden nach Norden: Felsvorsprung mit Torhaus -> Damm -> Felsinsel -> Damm -> große Plattform über dem Lavasee. Vom Vorsprung und von der
// Felsinsel führen Kettenbrücken zu zwei Festungsinseln, der Kolossschmiede und dem Seelenkerker (bauplan5.js).
import { Colliders } from './collide.js';
import { makeRng } from './rng.js';
import { drachenkrone } from './arenaplan.js';
import { FESTUNG, festungsgrund, festung, stegort, steghoehe } from './bauplan5.js';

export const LAVA_Y = -2.6;      // Höhe des Lavasees
export const PLAT_R = 30;        // Radius der Boss-Plattform
export const WALL_R = 82;        // Radius der Halle am Lavaspiegel
export const GANGZ = 10;         // so weit sind Gänge und Spawnraum nach Süden gerückt, seit Plattform und Vorsprung größer sind
// Plätze der Einrichtung stammen aus der ersten Fassung (Plattform 24 m, Insel bei z 39,5, Vorsprung 8 m bei z 61,5, Halle 72 m). neu(x, z) rechnet sie um:
// Was am Rand einer Fläche stand, steht wieder am Rand, was draußen im See stand, rückt genauso weit nach außen.
const VORSPRUNG = { x: 0, z: 68, r: 11.5 }, INSEL = { x: 0, z: 43.25, r: 6.5 };
export function neu(x, z) {
  if (z > 69.5) return [x, z + GANGZ];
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
  // Vor der Halle: Spawnraum im Süden, dann verwinkelte Gänge durch den Fels bis auf den Vorsprung (alles auf Höhe des Vorsprungs)
  const room = { x: 0, z: 128 + GANGZ, r: 8.5 }, CHW = 1.9;
  const gang = [[0, 120], [0, 110], [12, 110], [12, 96], [-9, 96], [-9, 84], [0, 84], [0, 67]].map(([x, z]) => [x, z + GANGZ]);
  const segs = []; for (let i = 0; i < gang.length - 1; i++) segs.push([...gang[i], ...gang[i + 1]]);
  const segDist = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return [Math.hypot(x - ax - dx * t, z - az - dz * t), ax + dx * t, az + dz * t]; };
  const inGang = (x, z, pad = 0) => segs.some(sg => segDist(x, z, sg)[0] < CHW + pad) || Math.hypot(x - room.x, z - room.z) < room.r + pad;
  // Steht man hier auf festem Boden?
  const FEST = festungsgrund(ledge, island), aufInsel = (x, z, pad = 0) => FEST.inseln.find(i => inCircle(i, x, z, pad)), aufSteg = (x, z, pad = 0) => FEST.stege.find(s => { const [t, q] = stegort(s, x, z); return t > -0.3 && t < s.L + 0.3 && Math.abs(q) < FESTUNG.halb + pad; });   // Festungsinseln und Kettenbrücken (bauplan5.js)
  const walk0 = (x, z, pad = 0) => inPlat(x, z, pad) || inCircle(island, x, z, pad) || inCircle(ledge, x, z, pad) || inDam(x, z, pad) || inGang(x, z, pad);
  const walk = (x, z, pad = 0) => walk0(x, z, pad) || !!aufInsel(x, z, pad) || !!aufSteg(x, z, pad);
  const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
  const pathY = (z) => z <= dams[0].z0 ? 0 : z < dams[0].z1 ? lerp(0, island.y, (z - dams[0].z0) / (dams[0].z1 - dams[0].z0)) : z <= dams[1].z0 ? island.y : z < dams[1].z1 ? lerp(island.y, ledge.y, (z - dams[1].z0) / (dams[1].z1 - dams[1].z0)) : ledge.y;
  const heightAt = (x, z) => { if (inPlat(x, z, 0.5)) return 0; if (walk0(x, z, 0.5)) return pathY(z); if (aufInsel(x, z, 0.35)) return FESTUNG.y; const s = aufSteg(x, z, 0.6); return s ? steghoehe(s, x, z) : LAVA_Y; };

  // Rand: Punkte auf der Außenlinie aller Flächen mit Normale nach außen (für Randsteine und die unsichtbare Kante)
  const rim = [];
  const addRim = (x, z, nx, nz) => { if (!walk(x + nx * 0.25, z + nz * 0.25)) rim.push({ x, z, nx, nz, y: inPlat(x, z, 0.3) ? 0 : aufInsel(x, z, 0.3) ? FESTUNG.y : pathY(z) }); };
  const ringPts = (c, rad, step = 0.55) => { const n = Math.ceil(Math.PI * 2 * rad / step); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; addRim(c.x + Math.cos(a) * rad, c.z + Math.sin(a) * rad, Math.cos(a), Math.sin(a)); } };
  ringPts({ x: 0, z: 0 }, PLAT_R); ringPts(island, island.r); ringPts(ledge, ledge.r); for (const i of FEST.inseln) ringPts(i, i.r);
  for (const d of dams) for (let z = d.z0; z <= d.z1; z += 0.55) for (const s of [-1, 1]) addRim(s * HW, z, s, 0);
  // Kante: Wer (oder was) über den Fels hinausgeraten würde, wird auf den nächsten festen Punkt zurückgesetzt.
  // So bleiben Spieler, Gegner und Beute auf dem Fels (auch nach einem Teleport), Geschosse und Blicke gehen frei über die Lava.
  const col = new Colliders(6, 160);
  const M = 0.3; // Abstand zur Kante
  const intoCircle = (c, x, z) => { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, (c.r - M) / d); return [c.x + dx * k, c.z + dz * k]; };
  const nearestWalk = (x, z) => {
    const cand = [intoCircle({ x: 0, z: 0, r: PLAT_R }, x, z), intoCircle(island, x, z), intoCircle(ledge, x, z), intoCircle(room, x, z), ...FEST.inseln.map(i => intoCircle(i, x, z)), ...FEST.stege.map(s => { const [t, q] = stegort(s, x, z), a = Math.max(0, Math.min(s.L, t)), b = Math.max(M - FESTUNG.halb, Math.min(FESTUNG.halb - M, q)); return [s.ax + s.ux * a + s.uz * b, s.az + s.uz * a - s.ux * b]; }), ...dams.map(d => [Math.max(-HW + M, Math.min(HW - M, x)), Math.max(d.z0 - 0.4, Math.min(d.z1 + 0.4, z))]),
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
  const stelen = [[-8.9, 60.9], [8.9, 60.9]].map(([x, z]) => ({ n: 'G_Stele', x, z, y: ledge.y, rot: Math.atan2(-x, ledge.z - z), s: 1.15 })), schwerter = [[-4.5, 77.4, 0.4], [4.6, 77.2, 2.1], [-4.4, 58.2, 1.2], [4.3, 58.1, 4.0]].map(([x, z, rot], i) => ({ n: 'G_Schwert', x, z, y: ledge.y, rot, s: 0.95 + (i % 3) * 0.12 }));
  for (const o of stelen) col.addCircle(o.x, o.z, 0.42, 'deko'); for (const o of schwerter) col.addCircle(o.x, o.z, 0.2, 'deko');
  // Funde in den Gängen: an der Wand, damit der Weg frei bleibt; jedes Stück hat eine kleine Kollision
  const gangDeco = [[13.35, 103, 'Rippen', Math.PI / 2, 0.55, 0.7], [-10.45, 91, 'Schaedel', 1.8, 1, 0.35], [13.4, 106, 'Truemmer', 0.2, 0.8, 0], [-10.4, 87.6, 'Urne', 0.9, 1, 0.4]].map(([x, z, ...o]) => [x, z + GANGZ, ...o]);
  for (const [x, z, , , , rad] of gangDeco) if (rad) col.addCircle(x, z, rad, 'deko');
  for (const k of [-1, 1]) { col.addCircle(room.x + k * 4.2, room.z - 2.5, 1.1, 'deko'); col.addCircle(...neu(k * 6.58, 61.54), 0.9, 'deko'); }   // Feuerbecken im Spawnraum, Drusen am Vorsprung
  for (const k of [-1, 1]) col.addCircle(k * 2.42, 135.2 + GANGZ, 0.42, 'deko');   // Säulen des Ankunftsportals
  // Fackeln in den Gängen (abwechselnd links und rechts) und rund um den Spawnraum: [x, z, Drehung], ganz auf dem Boden, mit Kollision
  const gangLights = [];
  segs.forEach(([ax, az, bx, bz]) => { const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, o = CHW - 0.42;
    for (let t = 3, k = 0; t < len - 1; t += 7, k++) { const sd = k % 2 ? 1 : -1, x = ax + ux * t - uz * o * sd, z = az + uz * t + ux * o * sd; if (z >= 82) gangLights.push([x, z, Math.atan2(uz * sd, -ux * sd)]); } });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.5, x = room.x + Math.cos(a) * (room.r - 0.6), z = room.z + Math.sin(a) * (room.r - 0.6); if (Math.abs(x) > 3.4) gangLights.push([x, z, Math.atan2(-Math.cos(a), -Math.sin(a))]); }   // nicht hinter dem Ankunftsportal und nicht mitten im Gang
  for (const k of [-1, 1]) gangLights.push([room.x + k * 2.55, room.z - 7.25, Math.atan2(-k * 2.55, 7.25)]);   // beiderseits des Gangs
  for (const [x, z] of gangLights) col.addCircle(x, z, 0.26, 'deko');
  // Einrichtung der Gänge: an jeder Ecke ein Blickfang in der Außenecke, dazwischen Gruppen an den Wänden, Käfige, Ketten und Zapfen an der Decke.
  // Eigener Würfel, damit alles andere bleibt, wo es war. Stücke mit rad haben eine Kollision; in der Mitte bleiben mindestens 2,4 m frei
  const gangSchmuck = [], gangGlut = [], gangLicht = [], gangEcken = [], g_ = makeRng(seed ^ 0x5c4a);
  const stelle = (n, x, z, rot, s, rad = 0, mehr) => { gangSchmuck.push({ n, x, z, rot, s, ...mehr }); if (rad) col.addCircle(x, z, rad, 'deko'); };
  {
    const y = ledge.y, belegt = [...gangLights.map(([x, z]) => [x, z, 0.75]), ...gangDeco.map(([x, z]) => [x, z, 1.0])], frei = (x, z, w) => belegt.every(([a, b, c]) => Math.hypot(a - x, b - z) > c + w), nimm = (x, z, w) => belegt.push([x, z, w]);
    const ORANGE = [1.0, 0.40, 0.09], VIOLETT = [0.46, 0.24, 0.95];
    const ecken = ['Banner', 'Druse', 'Ei', 'Schlot', 'Siegel', 'Banner'];
    gang.slice(1, -1).forEach(([ex, ez], i) => {
      const [px, pz] = gang[i], [nx, nz] = gang[i + 2], a = Math.hypot(ex - px, ez - pz), b = Math.hypot(nx - ex, nz - ez), ox = (ex - px) / a - (nx - ex) / b, oz = (ez - pz) / a - (nz - ez) / b, l = Math.hypot(ox, oz), ux = ox / l, uz = oz / l, rot = Math.atan2(-ux, -uz), was = ecken[i];
      const an = (d, seite = 0) => [ex + ux * d - uz * seite, ez + uz * d + ux * seite];
      if (was === 'Banner') { const [x, z] = an(1.42); stelle('Banner', x, z, rot, 0.86, 0.24); for (const k of [-1, 1]) { const [fx, fz] = an(1.0, k * 1.15); stelle(k < 0 ? 'Glutpilz' : 'Aschefarn', fx, fz, g_() * 6, 0.55); } const [hx, hz] = an(0.95, 0.35); stelle('Schaedel', hx, hz, rot + 0.4, 0.8); }
      else if (was === 'Druse') { const [x, z] = an(1.05); stelle('Druse', x, z, rot, 0.95, 0.62); const [fx, fz] = an(0.72, 1.12); stelle('Splitter', fx, fz, g_() * 6, 0.8); const [gx, gz] = an(0.85, -1.15); stelle('Druse', gx, gz, g_() * 6, 0.42); gangGlut.push([x, z, 0.75]); gangLicht.push([x, y + 1.1, z, 6.5, ORANGE]); }
      else if (was === 'Ei') { const [x, z] = an(1.12); stelle('Ei', x, z, rot, 0.82, 0.5); const [fx, fz] = an(0.95, 0.98); stelle('Ei', fx, fz, rot + 0.6, 0.52, 0.32); const [gx, gz] = an(0.72, -0.92); stelle('Ei', gx, gz, rot - 0.8, 0.40); const [hx, hz] = an(1.02, -1.18); stelle('Aschefarn', hx, hz, g_() * 6, 0.7); gangGlut.push([x, z, 0.85]); gangLicht.push([x, y + 0.9, z, 6, ORANGE]); }
      else if (was === 'Schlot') { const [x, z] = an(1.08); stelle('Schlot', x, z, rot, 0.62, 0.5); const [fx, fz] = an(0.8, 1.2); stelle('Truemmer', fx, fz, g_() * 6, 0.45); const [gx, gz] = an(0.75, -1.18); stelle('Lilie', gx, gz, g_() * 6, 0.55); gangGlut.push([x, z, 0.95]); gangLicht.push([x, y + 1.9, z, 7, ORANGE]); }
      else { const [x, z] = an(0.98); stelle('Siegel', x, z, rot, 0.56, 0.66); for (const k of [-1, 1]) { const [fx, fz] = an(0.95, k * 1.2); stelle('Stalagmit', fx, fz, g_() * 6, 0.32 + g_() * 0.1); } gangLicht.push([x, y + 1.4, z, 6.5, VIOLETT]); }
      nimm(ex, ez, 1.5); gangEcken.push([ex, ez, ux, uz]);
    });
    // Startraum: Fahnen und Kristalle rahmen den Ausgang, in der Mitte hängt ein Rad mit Seelenkäfig, unter den Feuerbecken glüht der Boden
    for (const k of [-1, 1]) {
      stelle('Banner', room.x + k * 4.05, room.z - 6.55, Math.atan2(-k * 4.05, 6.55), 0.95, 0.26); stelle('Druse', room.x + k * 6.15, room.z - 5.0, k * 2, 0.86, 0.58); stelle('Splitter', room.x + k * 5.3, room.z - 5.35, k + 1, 0.7);
      gangGlut.push([room.x + k * 4.2, room.z - 2.5, 0.75], [room.x + k * 6.15, room.z - 5.0, 0.5]); gangLicht.push([room.x + k * 6.15, y + 1.0, room.z - 5.0, 5.5, ORANGE]);
      stelle('Schild', room.x + k * 7.95, room.z + 0.5, -k * Math.PI / 2, 0.95, 0.3, { kipp: -0.24, y: 0.05 }); stelle('Stalagmit', room.x + k * 6.0, room.z + 5.35, k, 0.52, 0.4); stelle('Stalagmit', room.x + k * 5.4, room.z + 6.1, k + 2, 0.3);
      stelle('Kaefig', room.x + k * 3.6, room.z + 3.2, k, 0.86, 0, { hoch: 6.6 }); stelle('Kaefig', room.x + k * 4.6, room.z - 1.6, k + 1, 0.86, 0, { hoch: 6.4 }); gangLicht.push([room.x + k * 3.6, y + 4.6, room.z + 3.2, 5, VIOLETT], [room.x + k * 4.6, y + 4.4, room.z - 1.6, 4.5, VIOLETT]);
    }
    stelle('Rad', room.x, room.z, 0, 0.72, 0, { hoch: 5.7, kipp: Math.PI / 2 }); stelle('Kette', room.x, room.z, 0.4, 0.8, 0, { hoch: 8.3 }); stelle('Kaefig', room.x, room.z, 0.8, 1.0, 0, { hoch: 5.75 }); gangLicht.push([room.x, y + 3.6, room.z, 8, VIOLETT]);
    const ARTEN = ['pilze', 'kristall', 'stein', 'waffen', 'urnen', 'lilien', 'banner']; let stapel = [];
    segs.forEach(([ax, az, bx, bz]) => {
      const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len; let zuletzt = 0;
      const pos = (t, o, sd) => [ax + ux * t - uz * o * sd, az + uz * t + ux * o * sd];
      for (let t = 2.3 + g_() * 0.5; t < len - 2.0; t += 1.15 + g_() * 0.7) {
        const sd = zuletzt = zuletzt ? -zuletzt : g_() < 0.5 ? -1 : 1, [wx, wz] = pos(t, 1.4, sd); if (wz < 81.6 || wz > 127.6 || !frei(wx, wz, 0.55)) continue;
        if (!stapel.length) { stapel = [...ARTEN]; for (let i = stapel.length - 1; i > 0; i--) { const j = Math.floor(g_() * (i + 1)); [stapel[i], stapel[j]] = [stapel[j], stapel[i]]; } }
        const art = stapel.pop(), rot = Math.atan2(uz * sd, -ux * sd), neben = (dt, o) => pos(t + dt, o, sd); nimm(wx, wz, 0.75);
        if (art === 'pilze') { const [x, z] = neben(0, 1.38); stelle('Glutpilz', x, z, g_() * 6, 0.62 + g_() * 0.2); const [x2, z2] = neben(0.62, 1.5); stelle('Glutpilz', x2, z2, g_() * 6, 0.36 + g_() * 0.1); const [x3, z3] = neben(-0.6, 1.45); stelle('Aschefarn', x3, z3, g_() * 6, 0.55 + g_() * 0.2); }
        else if (art === 'kristall') { const [x, z] = neben(0, 1.36); stelle('Druse', x, z, rot, 0.50 + g_() * 0.12, 0.36); const [x2, z2] = neben(0.7, 1.42); stelle('Splitter', x2, z2, g_() * 6, 0.55); gangGlut.push([x, z, 0.35]); gangLicht.push([x, y + 0.7, z, 4.2, ORANGE]); }
        else if (art === 'stein') { const [x, z] = neben(0, 1.36); stelle('Stalagmit', x, z, g_() * 6, 0.44 + g_() * 0.14, 0.36); const [x2, z2] = neben(0.62, 1.52); stelle('Stalagmit', x2, z2, g_() * 6, 0.24 + g_() * 0.08); const [x3, z3] = neben(-0.68, 1.38); stelle('Truemmer', x3, z3, g_() * 6, 0.32); }
        else if (art === 'waffen') { const [x, z] = neben(0, 1.60); stelle('Schild', x, z, rot, 0.82, 0.3, { kipp: -0.24, y: 0.05 }); const [x2, z2] = neben(0.72, 1.40); stelle('Helm', x2, z2, rot + 0.5, 0.62); const [x3, z3] = neben(-0.68, 1.42); stelle('Klinge', x3, z3, g_() * 6, 0.62, 0.22); }
        else if (art === 'urnen') { const [x, z] = neben(0, 1.38); stelle('Urne', x, z, g_() * 6, 0.92, 0.36); const [x2, z2] = neben(0.7, 1.46); stelle('Urne', x2, z2, g_() * 6, 0.62); const [x3, z3] = neben(-0.6, 1.40); stelle('Schaedel', x3, z3, rot + 0.7, 0.72); }
        else if (art === 'lilien') { const [x, z] = neben(0, 1.40); stelle('Lilie', x, z, g_() * 6, 0.66); const [x2, z2] = neben(0.62, 1.48); stelle('Aschefarn', x2, z2, g_() * 6, 0.62); const [x3, z3] = neben(-0.55, 1.50); stelle('Lilie', x3, z3, g_() * 6, 0.44); }
        else { const [x, z] = neben(0, 1.52); stelle('Banner', x, z, rot, 0.74, 0.2); }
      }
      // Decke: Käfige mit Seelenlicht, dazwischen Zapfen und Ketten. Alles hängt mindestens 2,5 m über dem Boden
      for (let t = 3.4, k = 0; t < len - 2.2; t += 3.1 + g_() * 0.8, k++) {
        const o = (g_() - 0.5) * 1.3, [x, z] = pos(t, o, 1); if (z < 82.5 || z > 127) continue;
        if (k % 3 === 1) { stelle('Kaefig', x, z, g_() * 6, 0.82, 0, { hoch: 5.35 }); gangLicht.push([x, y + 3.5, z, 5.5, VIOLETT]); }
        else if (k % 3 === 0) { stelle('Zapfen1', x, z, g_() * 6, 0.30 + g_() * 0.06, 0, { hoch: 5.05 }); const [x2, z2] = pos(t + 0.9, -o * 0.9 - 0.3, 1); stelle('Zapfen2', x2, z2, g_() * 6, 0.26 + g_() * 0.08, 0, { hoch: 5.0 }); }
        else stelle('Kette', x, z, g_() * 6, 0.72, 0, { hoch: 5.3 });
      }
    });
  }
  const L = {
    name: 'Der Höllenschlund', level: 5, R: 150, seed, col, heightAt, walk, pathY, rim, island, ledge, dams, HW, room, gang, CHW, gangLights, gangDeco: gangDeco.map(d => d.slice(0, 5)), gangSchmuck, gangGlut, gangLicht, gangEcken,
    ceil: 30,
    neu, start: { x: 0, z: 129.5 + GANGZ, yaw: 0 },
    arrival: { x: 0, z: 135.2 + GANGZ },                // Ankunftsportal an der Südwand des Spawnraums
    wachen: [{ x: ledge.x, z: ledge.z, st: 0, p: 0 }],   // erst Vharok, dann kommt der Drache (Wegmal auf der Karte)
    bossSpot: { x: 0, z: -3 }, center: { x: 0, z: 0 },
    chests: [{ id: 'l3a', x: -4.7, z: island.z - 1.9, rot: Math.PI / 2 }, { id: 'l3b', x: 4.7, z: island.z - 1.9, rot: -Math.PI / 2 }],
    // Vharok, der Glutritter, bewacht den Vorsprung: Duellstelen und Glutschwerter säumen den Rand (minibosse.js)
    miniDeko: [...stelen, ...schwerter],
    camps: [
      { id: 'l3ritter', x: ledge.x, z: ledge.z, mobs: ['glutritter'], tight: 0, wake: 23 },
      { id: 'l3insel', x: 0, z: island.z, mobs: ['imp', 'hound', 'imp'], tight: 2.6, wake: 34 },
      { id: 'l3tor', x: 0, z: PLAT_R - 7, mobs: ['brute', 'spitter', 'watcher'], tight: 3, wake: 30 },
      { id: 'l3gang', x: 2, z: 96 + GANGZ, mobs: ['imp', 'hound'], tight: 2, wake: 16 },
      { id: 'l3gang2', x: -9, z: 88 + GANGZ, mobs: ['imp', 'imp', 'spitter'], tight: 1.6, wake: 14 },
    ],
    festung: FEST, fog: { x: 0, z: 0, r0: 160, r1: 19 },
    reward: 320,
  };
  festung(L, col); L.chests.push(...L.festteile.truhen); L.camps.push(...L.lager5);   // Torhaus, Schmiede, Kerker, Ringmauer, Zitadelle
  for (const c of L.chests) col.addCircle(c.x, c.z, 0.5, 'chest');
  drachenkrone(L, PLAT_R);   // Einrichtung der Arena: Deckung, Lavabecken, Portal nach Hause, Truhe (arenaplan.js)
  return L;
}
