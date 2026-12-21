// Feuerkampf (Ebene 5): gemeinsame Feuerangriffe der Lavahalle und die zweite Form des Endbosses.
// Azgoroth stirbt nicht beim ersten Mal: rebirth() fängt den tödlichen Treffer ab, nach der Wiedergeburt kämpft er als
// Phönixdrache weiter. Er wechselt zwischen Luft und Boden: kreist, schwebt und kreuzt über der Arena, landet nach Sturzflügen
// oder mit einem Himmelssturz, kämpft dort mit Krallen, Sturmlauf, Atem und Feuerwellen und hebt wieder ab.
import * as THREE from 'three';
import { registerFx } from './view.js';
import { GLOW } from './fx.js';
import { sfx } from './audio.js';
import { PLAT_R } from './layout5.js';

const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const PHX = 'Azgoroth, der Phönixdrache';
const REBIRTH = 5.4, SKY = 5.5;   // Dauer der Wiedergeburt (s), Flughöhe des Phönix (m)

// Steht eine Basaltsäule im Weg, führt der Weg seitlich an ihr vorbei
function around(L, e, tx, tz) {
  const dx = tx - e.x, dz = tz - e.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  for (const c of L.cover) { const cx = c.x - e.x, cz = c.z - e.z, fwd = cx * ux + cz * uz, need = c.r + e.def.radius + 0.35; if (fwd < 0 || fwd > Math.min(l, need + 2.5)) continue;
    const off = cx * uz - cz * ux; if (Math.abs(off) >= need) continue; const sd = Math.abs(off) < 0.2 ? (e.id % 2 ? 1 : -1) : -Math.sign(off); return [c.x + uz * sd * (need + 0.5), c.z - ux * sd * (need + 0.5)]; }
  return [tx, tz];
}
// Wegpunkt für Bodengegner: Vorsprung, Insel und Plattform hängen nur über die schmalen Dämme zusammen.
// Liegt das Ziel auf einer anderen Fläche, läuft der Gegner erst zur Mündung des Damms und dann die Mitte entlang.
export function steer(sim, e, T) {
  const L = sim.L, tx = T.head.x, tz = T.head.z;
  const zone = (x, z) => Math.hypot(x, z) < PLAT_R + 0.4 ? 0 : z < L.dams[0].z1 - 0.3 ? 1 : Math.hypot(x - L.island.x, z - L.island.z) < L.island.r + 0.4 ? 2 : z < L.dams[1].z1 - 0.3 ? 3 : 4;
  const ze = zone(e.x, e.z), zt = zone(tx, tz);
  if (ze === zt) return around(L, e, tx, tz);
  const north = zt < ze; // Ziel liegt Richtung Plattform
  if (ze === 1 || ze === 3) return [Math.max(-1.2, Math.min(1.2, tx)), e.z + (north ? -3 : 3)];
  const mouth = ze === 0 ? L.dams[0].z0 + 0.6 : ze === 2 ? (north ? L.dams[0].z1 - 0.2 : L.dams[1].z0 + 0.2) : L.dams[1].z1 - 0.2;
  return Math.abs(e.x) < 1.3 && Math.abs(e.z - mouth) < 1.6 ? [0, e.z + (north ? -3 : 3)] : [0, mouth];
}
// Glutball von e auf die Brust des Spielers T, um den Winkel off zur Seite gedreht; lead (0..1) = Vorhalt auf die Laufrichtung
export function fireball(sim, e, T, off, speed, dmg, height, fwd, kind = 'hglut', lead = 0) {
  const ox = e.x + Math.sin(e.rot) * fwd, oz = e.z + Math.cos(e.rot) * fwd, oy = e.y + height;
  let dx = T.head.x - ox, dy = T.head.y - 0.3 - oy, dz = T.head.z - oz;
  const v = lead && sim.l3.vel?.[T.id]; if (v) { const t = Math.hypot(dx, dy, dz) / speed * lead; dx += v.x * t; dz += v.z * t; }
  const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
  const c = Math.cos(off), s = Math.sin(off);
  sim.shoot(kind, ox, oy, oz, (dx * c - dz * s) * speed, dy * speed, (dx * s + dz * c) * speed, { dmg, src: kind === 'phglut' ? 'Phönixfeuer' : 'Höllenglut', life: 4 });
}

// Lavaeruption: Ring am Boden kündigt sie an, dann Schaden und ein Glutfleck, der einige Sekunden heiß bleibt
export function eruption(sim, x, z, delay, dmg, r = 2.7) {
  sim.io.emit({ t: 'fx', k: 'ring', x: r2(x), z: r2(z), r, d: delay });
  sim.later(delay, () => {
    if (sim.done || sim.over) return;
    for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < r) sim.hurtPlayer(p, dmg, 'Lavaeruption');
    sim.io.emit({ t: 'fx', k: 'l3erupt', x: r2(x), z: r2(z), r: r * 0.82, d: 4 });
    sim.l3.hot.push({ x, z, r: r * 0.78, until: sim.time + 4 });
  });
}
// Meteorregen: n Einschläge, zuerst auf jeden Spieler, dann verstreut um sie herum
export function meteors(sim, T, n, dmg, t0 = 1.2, step = 0.38) {
  const players = sim.alive();
  for (let i = 0; i < n; i++) {
    const tp = players[i % Math.max(1, players.length)] || T, [x, z] = i < players.length ? [tp.head.x, tp.head.z] : near(sim, tp.head.x, tp.head.z, 8), delay = t0 + i * step;
    sim.io.emit({ t: 'fx', k: 'meteor', x: r2(x), z: r2(z), r: 3, d: delay });
    sim.later(delay, () => { if (sim.done || sim.over) return; for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < 3) sim.hurtPlayer(p, dmg, 'Meteor'); sim.io.emit({ t: 'fx', k: 'boom', x: r2(x), y: 0.5, z: r2(z), r: 3, el: 'feuer' }); });
  }
}
// Zufälliger Punkt auf der Plattform in der Nähe von (x, z)
export function near(sim, x, z, spread) {
  for (let i = 0; i < 8; i++) { const a = sim.rng() * 6.283, d = Math.sqrt(sim.rng()) * spread, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (Math.hypot(px, pz) < PLAT_R - 1.5) return [px, pz]; }
  return [x * 0.8, z * 0.8];
}


// Feuerwelle: läuft als Ring am Boden nach außen; wer in der Luft ist (Sprung), bleibt verschont
const WAVE_V = 8.5;
export function wave(sim, x, z, dmg, rMax = 19) {
  sim.io.emit({ t: 'fx', k: 'l5wave', x: r2(x), z: r2(z), r: rMax, d: r2(rMax / WAVE_V) });
  sim.l3.waves.push({ x, z, r: 0.5, max: rMax, dmg, hit: new Set() });
  if (!sim.l3.waveHint) { sim.l3.waveHint = true; for (const p of sim.alive()) sim.io.sendTo(p.id, { t: 'hint', m: 'Feuerwelle! Spring darüber (A am rechten Controller, im Browser Leertaste).' }); }
}
// Pro Schritt der Simulation (aus dem Ablauf der Ebene): Feuerwellen und Laufrichtung der Spieler (für den Vorhalt)
export function updateFire(sim, dt, players) {
  const S = sim.l3;
  for (const p of players) { const q = S.vel[p.id]; if (!q) { S.vel[p.id] = { x: 0, z: 0, px: p.head.x, pz: p.head.z }; continue; }
    const vx = (p.head.x - q.px) / Math.max(dt, 1e-3), vz = (p.head.z - q.pz) / Math.max(dt, 1e-3), k = Math.min(1, dt * 5), n = Math.hypot(vx, vz), c = n > 6 ? 6 / n : 1;
    q.x += (vx * c - q.x) * k; q.z += (vz * c - q.z) * k; q.px = p.head.x; q.pz = p.head.z; }
  for (const w of S.waves) { w.r += WAVE_V * dt;
    for (const p of players) { if (w.hit.has(p.id) || Math.abs(Math.hypot(p.head.x - w.x, p.head.z - w.z) - w.r) > 0.45) continue; if ((p.jy || 0) > 0.22 || sim.H(p.head.x, p.head.z) > 0.6) continue; w.hit.add(p.id); sim.hurtPlayer(p, w.dmg, 'Feuerwelle'); } }
  S.waves = S.waves.filter(w => w.r < w.max);
}

// ================================================================ Wiedergeburt: der tödliche Treffer auf den Lavadrachen wird abgefangen
// Der Drache bricht zusammen (sein Körper zerfällt), Asche und Glut sammeln sich, eine Feuersäule wächst und am Ende bricht der
// Phönixdrache daraus hervor (Ring am Boden: wer zu nah steht, wird verbrannt). Er ist ein eigener Boss mit eigenem Balken.
export function rebirth(sim, e) {
  if (e.reborn) return false;
  e.reborn = true; e.hp = 1; e.invul = true; e.onFire = e.onTick = e.onEnd = null; e.wind = 0; e.jump = 0; e.lockFace = false; e.dots = [];
  const [x, z] = arena(e.x, e.z, PLAT_R - 7), S = sim.l3;
  e.st = 5; e.stT = 4; sim.io.emit({ t: 'kill', id: e.id });
  S.hot = []; S.waves = []; S.rebirth = true;
  for (const q of sim.projectiles) if (!q.owner) q.dead = true;   // Verschnaufpause: seine Geschosse verlöschen
  for (const o of sim.enemies) if (o !== e && o.st !== 5 && o.camp === 'boss') sim.damage(o, 9999, null);
  for (const p of sim.alive()) { sim.spawnPickup('trank', e.x, 1.5, e.z, {}); sim.spawnPickup('mana', e.x, 1.5, e.z, {}); }
  sim.io.emit({ t: 'obj', k: 'l3phase', p: 0 });
  sim.io.emit({ t: 'ann', l: ['Azgoroth fällt …', { t: 'Doch die Glut in seinem Herzen erlischt nicht', c: '#ffb080' }], d: 3.4 });
  sim.io.emit({ t: 'fx', k: 'l5rebirth', x: r2(x), z: r2(z), d: REBIRTH });
  sim.later(REBIRTH - 1.6, () => sim.io.emit({ t: 'fx', k: 'ring', x: r2(x), z: r2(z), r: 7, d: 1.6 }));
  sim.later(REBIRTH, () => {
    if (sim.done || sim.over) return;
    for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < 7) sim.hurtPlayer(p, 24, 'Wiedergeburt');
    const ph = sim.spawn('phoenix', x, z, { camp: 'boss', home: { x: 0, z: 0 } });
    ph.x = x; ph.z = z; ph.rot = e.rot; ph.st = 1; ph.target = sim.nearest(x, z); ph.fly = 0.4; ph.y = sim.H(x, z) + 0.4; ph.gcd = 2.4;
    sim.boss = ph; S.rebirth = false;
    sim.io.emit({ t: 'boss', st: 'fight', id: ph.id });
    sim.io.emit({ t: 'fx', k: 'roar', x: r2(x), y: r2(ph.y + 4), z: r2(z) }); sim.io.emit({ t: 'fx', k: 'boom', x: r2(x), y: 2, z: r2(z), r: 5, el: 'feuer' });
    wave(sim, x, z, 14);
    sim.io.emit({ t: 'ann', l: [PHX, { t: 'Phase 2 – er steigt aus der Asche in die Lüfte!', c: '#ffd070' }, { t: 'Achtet auf Bahnen und Ringe am Boden, springt über Feuerwellen', c: '#d8cce8' }], d: 5 });
  });
  return true;
}

// ================================================================ Phönixdrache (zweite Form)
// atk = Nummer der Animation: 0 Krallen · 1 Sturzflug · 2 Feuerspucke/Salve · 3 Ruf · 4 Flammenbahn · 5 Feuerkranz · 6 Sonnennova ·
// 7 Glutsaat · 8 Sturmlauf · 9 Flügelsturm · 10 Schwanzfeger · 11 Feueratem (Boden) · 12 Stampfer · 13 Landung · 14 Abheben · 15 benommen
// Stufen bei 62 % und 30 % Leben: schneller, dichter, zuletzt mit Meteoren.
export const arena = (x, z, R = PLAT_R - 2) => { const d = Math.hypot(x, z); return d > R ? [x * R / d, z * R / d] : [x, z]; };
const lerpT = (cur, want, k) => cur + (want - cur) * Math.min(1, k);
function glide(e, x, z, speed, dt) { const dx = x - e.x, dz = z - e.z, l = Math.hypot(dx, dz); if (l < 0.05) return; const s = Math.min(l, speed * dt); e.x += dx / l * s; e.z += dz / l * s; e.mv = 1; }
// Fliegt in t Sekunden nach (x, z) auf Höhe fly, danach then()
function flyTo(sim, e, x, z, fly, t, then) { const fx = e.x, fz = e.z, f0 = e.fly; let k = 0; sim.setActive(e, t, (dt2) => { k = Math.min(1, k + dt2 / t); const s = k * k * (3 - 2 * k); e.x = fx + (x - fx) * s; e.z = fz + (z - fz) * s; e.fly = Math.max(0.05, f0 + (fly - f0) * s); e.mv = 1; }, then); }
const emitRing = (sim, x, z, r, d) => sim.io.emit({ t: 'fx', k: 'ring', x: r2(x), z: r2(z), r, d });
const thud = (sim, e, r) => sim.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r });
const roar = (sim, e) => sim.io.emit({ t: 'fx', k: 'roar', x: r2(e.x), y: r2(e.y + 3), z: r2(e.z) });
const hitCircle = (sim, x, z, r, dmg, src) => { for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < r) sim.hurtPlayer(p, dmg, src, { melee: true }); };
const hitCone = (sim, e, range, cos, dmg) => { const fx = Math.sin(e.rot), fz = Math.cos(e.rot); for (const p of sim.alive()) { const px = p.head.x - e.x, pz = p.head.z - e.z, d = Math.hypot(px, pz); if (d < range && (d < 1.2 || (px * fx + pz * fz) / d > cos)) sim.hurtPlayer(p, dmg, PHX, { melee: true }); } };
const trail = (sim, x, z, r, d) => { sim.l3.hot.push({ x, z, r, until: sim.time + d }); sim.io.emit({ t: 'fx', k: 'l5trail', x: r2(x), z: r2(z), d }); };
function line(sim, ax, az, bx, bz, w, d, c = 0) { sim.io.emit({ t: 'fx', k: 'l5line', a: [r2(ax), r2(az)], b: [r2(bx), r2(bz)], w, d, c }); }

// Landet hier: Aufprall, Feuerwelle, ab jetzt Bodenkampf
function touchDown(sim, e, R, dmg) {
  e.fly = 0; e.mode = 'boden'; e.modeT = 11 + sim.rng() * 5; e.lockFace = false; e.gcd = 0.7;
  hitCircle(sim, e.x, e.z, R, dmg, PHX); thud(sim, e, R); wave(sim, e.x, e.z, e.def.dmg * 0.6);
  // nicht auf einem Spieler stehen bleiben: rückt neben ihn
  for (const p of sim.alive()) { const dx = e.x - p.head.x, dz = e.z - p.head.z, d = Math.hypot(dx, dz), m = e.def.radius + 1.2; if (d < m) { const ux = d > 0.05 ? dx / d : -Math.sin(e.rot), uz = d > 0.05 ? dz / d : -Math.cos(e.rot); e.x = p.head.x + ux * m; e.z = p.head.z + uz * m; } }
}
function takeOff(sim, e) {
  e.atk = 14; e.gcd = 0.9; e.lockFace = true; emitRing(sim, e.x, e.z, 5, 0.85);
  sim.setWind(e, 0.85, () => { hitCircle(sim, e.x, e.z, 5, e.def.dmg * 0.6, 'Flügelschlag'); thud(sim, e, 5);
    flyTo(sim, e, e.x, e.z, SKY, 0.9, () => { e.lockFace = false; e.mode = 'luft'; e.modeT = 15 + sim.rng() * 7; e.style = null; }); });
}
// Benommen (gegen eine Säule gerannt): offen für Schaden
function stagger(sim, e, t) { e.atk = 15; e.markT = Math.max(e.markT, t); e.gcd = 0.6; sim.io.emit({ t: 'ann', l: [{ t: 'Der Phönix ist benommen – jetzt!', c: '#ffe04a' }], d: 1.8 }); sim.setActive(e, t, () => {}, () => { e.lockFace = false; }); }

const AIR = {
  // Feuerspucke: steht in der Luft und spuckt Fächer auf jeden Spieler
  spit(sim, e, T, st, f) {
    e.atk = 2; e.tm.spit = 3.2 * f; e.gcd = 0.9;
    sim.setWind(e, 0.55, () => { const volley = (lead) => { if (e.st === 5) return; for (const p of sim.alive().slice(0, 4)) { const n = 3 + st; for (let i = 0; i < n; i++) fireball(sim, e, p, (i - (n - 1) / 2) * 0.17, 14, e.def.dmg * 0.5, 1.6, 2.2, 'phglut', lead); } };
      volley(0); if (st >= 1) sim.later(0.45, () => volley(0.8)); if (st >= 2) sim.later(0.9, () => volley(0)); });
  },
  // Salve: fliegt einen Bogen um den Spieler und feuert dabei gezielte Kugeln, jede zweite mit Vorhalt
  salve(sim, e, T, st, f) {
    e.atk = 2; e.tm.salve = (7.5 - st) * f; e.gcd = 0.7;
    const spin = sim.rng() < 0.5 ? 1 : -1, dur = 2.6 + st * 0.5; let a = Math.atan2(e.z - T.head.z, e.x - T.head.x), acc = 0.2, n = 0;
    sim.setActive(e, dur, (dt2) => {
      const q = e.target?.alive ? e.target : T; a += dt2 * 1.05 * spin;
      const [gx, gz] = arena(q.head.x + Math.cos(a) * 11, q.head.z + Math.sin(a) * 11, PLAT_R + 2); glide(e, gx, gz, 13, dt2);
      e.fly = lerpT(e.fly, 5 + Math.sin(sim.time * 3) * 0.8, dt2 * 3); sim.face(e, q.head.x, q.head.z, dt2, 9);
      acc -= dt2; if (acc > 0) return; acc = 0.34 - st * 0.05; const ps = sim.alive(), p = ps.length ? ps[n % ps.length] : q; fireball(sim, e, p, 0, 16, e.def.dmg * 0.5, 1.6, 2.2, 'phglut', n++ % 2 ? 0.9 : 0);
    }, () => {});
  },
  // Sturzflug entlang der roten Bahn, brennender Boden dahinter; oft bleibt er danach am Boden
  dive(sim, e, T, st, f) {
    e.atk = 1; e.tm.dive = (8.5 - st * 1.5) * f; e.gcd = 0.8;
    const sx = e.x, sz = e.z; let dx = T.head.x - sx, dz = T.head.z - sz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const [ex, ez] = arena(T.head.x + dx * 9, T.head.z + dz * 9, PLAT_R - 3), W = 2.4, D = 1.15, stay = !e.chain && (e.modeT < 3 || (e.modeT < 7 && sim.rng() < 0.6));   // frühestens nach einigen Sekunden in der Luft
    line(sim, sx, sz, ex, ez, W, D); e.lockFace = true; e.rot = Math.atan2(ex - sx, ez - sz); e.fly = 9;
    sim.setWind(e, D, () => {
      const hit = new Set(), len = Math.hypot(ex - sx, ez - sz), dur = Math.max(0.6, len / 26); let t = 0, acc = 0;
      sim.setActive(e, dur, (dt2) => {
        t = Math.min(1, t + dt2 / dur); e.x = sx + (ex - sx) * t; e.z = sz + (ez - sz) * t; e.fly = t < 0.3 ? 9 - 8.4 * (t / 0.3) : 0.6; e.mv = 1;
        for (const p of sim.alive()) if (!hit.has(p.id) && Math.hypot(p.head.x - e.x, p.head.z - e.z) < W) { hit.add(p.id); sim.hurtPlayer(p, e.def.dmg * 1.15, PHX, { melee: true }); }
        acc += dt2; if (t > 0.3 && acc > 0.1) { acc = 0; trail(sim, e.x, e.z, 1.5, 3.5); }
      }, () => { e.lockFace = false;
        if (stay) { e.atk = 13; touchDown(sim, e, 4, e.def.dmg * 0.6); return; }
        thud(sim, e, 3); flyTo(sim, e, e.x, e.z, SKY, 0.6, () => {}); if (st >= 2 && !e.chain) { e.chain = true; e.tm.dive = 0; e.gcd = 0.1; } else e.chain = false; });
    });
  },
  // Himmelssturz: steigt hoch über den Spieler, der Ring zeigt den Einschlag, dann Bodenkampf
  sturz(sim, e, T, st, f) {
    e.atk = 13; e.tm.sturz = 20 * f; e.gcd = 0.8; const [x, z] = arena(T.head.x, T.head.z, PLAT_R - 3), R = 5;
    flyTo(sim, e, x, z, 12, 1.0, () => { emitRing(sim, x, z, R, 1.0); sim.setWind(e, 0.75, () => { const f0 = e.fly; let k = 0; sim.setActive(e, 0.25, (dt2) => { k = Math.min(1, k + dt2 / 0.25); e.x = x; e.z = z; e.fly = Math.max(0.05, f0 * (1 - k * k)); }, () => touchDown(sim, e, R, e.def.dmg * 1.2)); }); });
  },
  // Flammenbahn: überfliegt die Arena in einer Linie und bläst Feuer nach unten
  lane(sim, e, T, st, f) {
    e.atk = 4; e.tm.lane = (11 - st * 2) * f; e.gcd = 1.0;
    const a = sim.rng() * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), px = T.head.x, pz = T.head.z, W = 2.3, D = 1.25;
    const [sx, sz] = arena(px - dx * 18, pz - dz * 18), [ex, ez] = arena(px + dx * 18, pz + dz * 18);
    flyTo(sim, e, sx, sz, 6.5, 0.8, () => {
      e.rot = Math.atan2(ex - sx, ez - sz); e.lockFace = true; line(sim, sx, sz, ex, ez, W, D, 1);
      sim.setWind(e, D, () => { let t = 0, acc = 1; const dur = 1.7;
        sim.setActive(e, dur, (dt2) => {
          t = Math.min(1, t + dt2 / dur); e.x = sx + (ex - sx) * t; e.z = sz + (ez - sz) * t; e.mv = 1; acc += dt2; if (acc < 0.16) return; acc = 0;
          const x = e.x, z = e.z; sim.io.emit({ t: 'fx', k: 'cone', o: [r2(x), r2(e.y + 1.4), r2(z)], d: [0, -1, 0], el: 'feuer', range: 6, tick: 1 });
          hitCircle(sim, x, z, W, e.def.dmg * 0.45, 'Flammenbahn'); trail(sim, x, z, 1.6, 3);
        }, () => { e.lockFace = false; });
      });
    });
  },
  // Feuerkranz: sinkt tief zur Mitte, Ringe aus Feuerkugeln (Lücke suchen, springen oder hinter Säulen)
  ring(sim, e, T, st, f) {
    e.atk = 5; e.tm.ring = (12 - st * 2) * f; e.gcd = 1.0; const [cx, cz] = arena(e.x * 0.4, e.z * 0.4);
    flyTo(sim, e, cx, cz, 2.2, 0.9, () => { roar(sim, e); const waves = 3 + (st > 1 ? 1 : 0), n = 12 + st;
      sim.setWind(e, 0.7, () => { let w = 0, acc = 0;
        sim.setActive(e, waves * 0.6, (dt2) => { acc -= dt2; if (acc > 0 || w >= waves) return; acc = 0.6; const off = (w++ % 2) * Math.PI / n + sim.rng() * 0.15, y = sim.H(e.x, e.z) + 1.35;
          for (let i = 0; i < n; i++) { const a = off + i / n * Math.PI * 2; sim.shoot('phkranz', e.x + Math.cos(a) * 1.4, y, e.z + Math.sin(a) * 1.4, Math.cos(a) * 9, 0, Math.sin(a) * 9, { dmg: e.def.dmg * 0.5, src: 'Feuerkranz', life: 2.6 }); } }, () => {});
      });
    });
  },
  // Sonnennova: der Ring um ihn verbrennt, nur ganz nah ist man sicher
  nova(sim, e, T, st, f) {
    e.atk = 6; e.tm.nova = (17 - st * 3) * f; e.gcd = 1.2; const [cx, cz] = arena(T.head.x * 0.6, T.head.z * 0.6, 11);
    flyTo(sim, e, cx, cz, 2.4, 0.9, () => { const R0 = 4.6, R1 = 14, D = 2.5;
      sim.io.emit({ t: 'fx', k: 'l5nova', x: r2(e.x), z: r2(e.z), r0: R0, r1: R1, d: D }); sim.io.emit({ t: 'ann', l: [{ t: 'Sonnennova – lauft unter den Phönix!', c: '#ffd070' }], d: 2 });
      sim.setWind(e, D, () => { for (const p of sim.alive()) { const pd = Math.hypot(p.head.x - e.x, p.head.z - e.z); if (pd > R0 && pd < R1) sim.hurtPlayer(p, e.def.dmg * 1.4, 'Sonnennova'); } sim.io.emit({ t: 'fx', k: 'boom', x: r2(e.x), y: 1, z: r2(e.z), r: 3, el: 'feuer' }); }); });
  },
  // Glutsaat: schneller Kreisflug, unter ihm reißen Eruptionen auf
  sow(sim, e, T, st, f) {
    e.atk = 7; e.tm.sow = (13 - st * 2) * f; e.gcd = 0.8;
    let a = Math.atan2(e.z, e.x), acc = 0; const R = 13, dur = 3.2 + st * 0.6, spin = e.spin || 1;
    sim.setActive(e, dur, (dt2) => {
      a += dt2 * 1.5 * spin; glide(e, Math.cos(a) * R, Math.sin(a) * R, 24, dt2); e.rot = Math.atan2(-Math.sin(a) * spin, Math.cos(a) * spin); e.fly = lerpT(e.fly, 7, dt2 * 3);
      acc += dt2; if (acc < 0.32 - st * 0.05) return; acc = 0;
      const ps = sim.alive(), tp = ps.length && sim.rng() < 0.45 ? ps[Math.floor(sim.rng() * ps.length)] : null, [x, z] = tp ? [tp.head.x, tp.head.z] : near(sim, e.x, e.z, 3); eruption(sim, x, z, 1.1, e.def.dmg * 0.7, 2.2);
    }, () => {});
  },
  // Glutbrut: ruft Kobolde und Hunde aus der Lava
  call(sim, e, T, st) {
    e.atk = 3; e.tm.call = 26; e.gcd = 1.2; roar(sim, e); sim.io.emit({ t: 'ann', l: [{ t: 'Der Phönix ruft seine Glutbrut!', c: '#ffb080' }], d: 2.2 });
    sim.setWind(e, 1.0, () => { sim.scaleMobs(st >= 2 ? ['imp', 'hound', 'watcher'] : ['imp', 'hound']).forEach((k, i) => { const a = sim.rng() * 6.283 + i * 2.1, w = sim.spawn(k, Math.cos(a) * (PLAT_R - 2.5), Math.sin(a) * (PLAT_R - 2.5), { camp: 'boss', home: { x: 0, z: 0 } }); w.st = 1; w.target = sim.nearest(w.x, w.z); sim.io.emit({ t: 'fx', k: 'boom', x: r2(w.x), y: 0.6, z: r2(w.z), r: 1.4, el: 'feuer' }); }); });
  },
};

const GROUND = {
  // Krallenfolge: drei Hiebe, er setzt jedes Mal nach; der letzte ist ein Schlag auf den Boden
  claw(sim, e, T, st, f) {
    e.atk = 0; e.tm.claw = 4.6 * f; e.gcd = 0.8; const n = 2 + (st > 0 ? 1 : 0);
    const swipe = (i) => sim.setWind(e, i ? 0.45 : 0.7, () => {
      hitCone(sim, e, 4.8, 0.45, e.def.dmg * (i === n - 1 ? 0.8 : 0.55)); sim.io.emit({ t: 'fx', k: 'swing', x: r2(e.x + Math.sin(e.rot) * 3), y: r2(e.y + 1.8), z: r2(e.z + Math.cos(e.rot) * 3) });
      if (i === n - 1) { thud(sim, e, 3); return; }
      let k = 0; sim.setActive(e, 0.2, (dt2) => { k += dt2; const q = e.target; if (q && Math.hypot(q.head.x - e.x, q.head.z - e.z) > 2.6) { const s = 11 * dt2; e.x += Math.sin(e.rot) * s; e.z += Math.cos(e.rot) * s; e.mv = 1; } }, () => swipe(i + 1));
    });
    swipe(0);
  },
  // Sturmlauf: rennt die rote Bahn entlang; kracht er in eine Basaltsäule, ist er benommen
  charge(sim, e, T, st, f) {
    e.atk = 8; e.tm.charge = (8 - st) * f; e.gcd = 0.8;
    const sx = e.x, sz = e.z; let dx = T.head.x - sx, dz = T.head.z - sz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    let [ex, ez] = arena(sx + dx * Math.min(26, l + 9), sz + dz * Math.min(26, l + 9), PLAT_R - 2.5), len = Math.hypot(ex - sx, ez - sz), crash = false;
    for (const c of sim.L.cover) { const t = (c.x - sx) * dx + (c.z - sz) * dz, off = Math.abs((c.x - sx) * dz - (c.z - sz) * dx), need = c.r + 1.3; if (t > 2 && off < need) { const stop = t - Math.sqrt(need * need - off * off); if (stop < len) { len = Math.max(1, stop); crash = true; } } }
    ex = sx + dx * len; ez = sz + dz * len; const W = 2, D = 1.0;
    line(sim, sx, sz, ex, ez, W, D); e.lockFace = true; e.rot = Math.atan2(dx, dz);
    sim.setWind(e, D, () => { const hit = new Set(), dur = Math.max(0.25, len / 19); let t = 0, acc = 0;
      sim.setActive(e, dur, (dt2) => { t = Math.min(1, t + dt2 / dur); e.x = sx + dx * len * t; e.z = sz + dz * len * t; e.mv = 1; e.run = 1;
        for (const p of sim.alive()) if (!hit.has(p.id) && Math.hypot(p.head.x - e.x, p.head.z - e.z) < W + 0.3) { hit.add(p.id); sim.hurtPlayer(p, e.def.dmg * 1.1, PHX, { melee: true }); }
        acc += dt2; if (acc > 0.12) { acc = 0; trail(sim, e.x - dx * 1.5, e.z - dz * 1.5, 1.3, 2.6); } },
      () => { e.lockFace = false; thud(sim, e, crash ? 4 : 2.5); if (crash) stagger(sim, e, 3); });
    });
  },
  // Feueratem am Boden: der Keil zeigt den ganzen Schwenk, der Strahl zieht von einer Seite zur anderen
  breath(sim, e, T, st, f) {
    e.atk = 11; e.tm.breath = (9 - st) * f; e.gcd = 0.9; const side = sim.rng() < 0.5 ? 1 : -1, mid = Math.atan2(T.head.x - e.x, T.head.z - e.z), sw = 0.75, half = 0.34, range = 13, D = 1.1, dur = 1.9;
    e.rot = mid; e.lockFace = true; sim.io.emit({ t: 'fx', k: 'l3wedge', x: r2(e.x), z: r2(e.z), a: r3(mid), range, half: sw + half, d: D });
    sim.setWind(e, D, () => { let t = 0, acc = 0; e.rot = mid - side * sw;
      sim.setActive(e, dur, (dt2) => { t = Math.min(1, t + dt2 / dur); e.rot = mid + side * sw * (t * 2 - 1); acc += dt2; if (acc < 0.2) return; acc = 0;
        const fx = Math.sin(e.rot), fz = Math.cos(e.rot); for (const p of sim.alive()) { const px = p.head.x - e.x, pz = p.head.z - e.z, pd = Math.hypot(px, pz); if (pd < range && pd > 0.5 && (px * fx + pz * fz) / pd > Math.cos(half) && !sim.col.blocked(e.x, e.z, p.head.x, p.head.z, 1.1)) sim.hurtPlayer(p, e.def.dmg * 0.4, 'Feueratem'); }
        sim.io.emit({ t: 'fx', k: 'cone', o: [r2(e.x + fx * 1.8), r2(e.y + 3.2), r2(e.z + fz * 1.8)], d: [r3(fx * 0.97), -0.22, r3(fz * 0.97)], el: 'feuer', range, tick: 1 }); }, () => { e.lockFace = false; });
    });
  },
  // Flügelsturm: Fächer aus Feuerkugeln, jede Welle um eine halbe Lücke versetzt
  wing(sim, e, T, st, f) {
    e.atk = 9; e.tm.wing = (8 - st) * f; e.gcd = 0.9; const waves = 2 + st, n = 9;
    sim.setWind(e, 0.7, () => { const mid = Math.atan2(T.head.x - e.x, T.head.z - e.z); e.lockFace = true; let w = 0, acc = 0;
      sim.setActive(e, waves * 0.55, (dt2) => { e.rot = mid; acc -= dt2; if (acc > 0 || w >= waves) return; acc = 0.55; const y = sim.H(e.x, e.z) + 1.35, m = n - (w % 2); w++;
        for (let i = 0; i < m; i++) { const a = mid + (i - (m - 1) / 2) * 0.24; sim.shoot('phkranz', e.x + Math.sin(a) * 1.6, y, e.z + Math.cos(a) * 1.6, Math.sin(a) * 10.5, 0, Math.cos(a) * 10.5, { dmg: e.def.dmg * 0.5, src: 'Flügelsturm', life: 2.2 }); } }, () => { e.lockFace = false; });
    });
  },
  tail(sim, e, T, st, f) { e.atk = 10; e.tm.tail = 5.5 * f; e.gcd = 0.6; const R = 6.4; emitRing(sim, e.x, e.z, R, 0.85); sim.setWind(e, 0.85, () => { hitCircle(sim, e.x, e.z, R, e.def.dmg * 0.85, PHX); thud(sim, e, R); }); },
  // Stampfer: ein bis drei Feuerwellen nacheinander – springen!
  stomp(sim, e, T, st, f) {
    e.atk = 12; e.tm.stomp = (10 - st) * f; e.gcd = 0.9; const n = 1 + st;
    const go = (i) => { emitRing(sim, e.x, e.z, 3, 0.75); sim.setWind(e, i ? 0.8 : 0.75, () => { hitCircle(sim, e.x, e.z, 3, e.def.dmg * 0.7, PHX); thud(sim, e, 4); wave(sim, e.x, e.z, e.def.dmg * 0.7); if (i + 1 < n) sim.setActive(e, 0.15, () => {}, () => go(i + 1)); }); };
    go(0);
  },
};

// Dicht am Spieler: umkreist ihn lauernd statt stehen zu bleiben
export function circle(sim, e, ux, uz, speed, dt) { e.lauer ??= sim.rng() < 0.5 ? 1 : -1; if (sim.rng() < dt * 0.35 || e.bumped) e.lauer *= -1; sim.move(e, -uz * e.lauer - ux * 0.25, ux * e.lauer - uz * 0.25, speed, dt, 0); }

// Bewegung in der Luft: wechselt alle paar Sekunden den Flugstil
function airMove(sim, e, T, dt, stage) {
  e.styleT = (e.styleT ?? 0) - dt;
  if (!e.style || e.styleT <= 0) { e.style = ['kreis', 'schwebe', 'kreuz'][Math.floor(sim.rng() * 3)]; e.styleT = 3.5 + sim.rng() * 3; if (sim.rng() < 0.4) e.spin = -(e.spin || 1); e.way = null; }
  e.spin ||= 1; const speed = 7.5 + stage * 1.5; let h = SKY, gx, gz;
  if (e.style === 'kreis') { e.orbit = Math.atan2(e.z, e.x) + 0.45 * e.spin; const R = 13 + Math.sin(sim.time * 0.5) * 3; gx = Math.cos(e.orbit) * R; gz = Math.sin(e.orbit) * R; h = 6; }
  else if (e.style === 'schwebe') { const a = Math.atan2(e.z - T.head.z, e.x - T.head.x) + 0.35 * e.spin; [gx, gz] = arena(T.head.x + Math.cos(a) * 9, T.head.z + Math.sin(a) * 9, PLAT_R); h = 4.4; }
  else { if (!e.way || Math.hypot(e.way[0] - e.x, e.way[1] - e.z) < 2) { const a = sim.rng() * 6.283; e.way = arena(T.head.x + Math.cos(a) * 14, T.head.z + Math.sin(a) * 14, PLAT_R + 1); } [gx, gz] = e.way; h = 5.4; }
  e.fly = lerpT(e.fly, h + Math.sin(sim.time * 1.7) * 0.6, dt * 1.6);
  glide(e, gx, gz, e.style === 'kreuz' ? speed * 1.35 : speed, dt);
  sim.face(e, T.head.x, T.head.z, dt, 5);
}

export function phoenixAI(sim, e, T, d, ux, uz, dt, sp) {
  const frac = e.hp / e.maxHp, stage = frac < 0.3 ? 2 : frac < 0.62 ? 1 : 0;
  e.tm ||= { spit: 0.6, salve: 3, dive: 5, lane: 10, ring: 8, nova: 15, sow: 12, call: 16, sturz: 9, met: 4, claw: 0, charge: 2, breath: 4, wing: 3, tail: 3, stomp: 5 };
  if (!e.mode) { e.mode = 'luft'; e.modeT = 17; }
  for (const k in e.tm) e.tm[k] -= dt;
  e.modeT -= Math.min(6, sim.time - (e.seen ?? sim.time)); e.seen = sim.time;   // Luft/Boden wechselt nach echter Zeit, auch während der Angriffe
  e.gcd = (e.gcd ?? 1.5) - dt * (1 + stage * 0.25); e.lockFace = false;
  if (stage > (e.stage || 0)) {
    e.stage = stage; roar(sim, e); sim.io.emit({ t: 'obj', k: 'l3phase', p: stage });
    sim.io.emit({ t: 'ann', l: [stage === 1 ? 'Der Phönix lodert heller!' : 'Azgoroth verbrennt im eigenen Feuer!', { t: stage === 1 ? 'Seine Angriffe werden schneller' : 'Meteore fallen – haltet durch!', c: '#ffb080' }], d: 3.2 });
    e.tm.call = 0; e.tm.met = 3; if (e.mode === 'boden') { takeOff(sim, e); return; } e.gcd = 1.2; return;
  }
  // ab 30 %: Meteore neben allem anderen
  if (stage >= 2 && e.tm.met <= 0) { e.tm.met = 9; meteors(sim, T, 3 + sim.alive().length, e.def.dmg * 0.9, 1.2, 0.4); }
  const f = 1 - stage * 0.16, crowd = sim.alive().filter(p => Math.hypot(p.head.x - e.x, p.head.z - e.z) < 6.2).length;
  if (e.mode === 'boden') {
    // Bodenkampf: jagt den Spieler, bis es ihn wieder in die Luft zieht (oder der Spieler die Plattform verlässt)
    e.fly = 0; sim.face(e, T.head.x, T.head.z, dt, 5);
    if (e.gcd > 0) { if (d > 3.6) { const [wx, wz] = steer(sim, e, T); sim.move(e, wx - e.x, wz - e.z, sp * 0.62, dt, 0); } return; }
    if (e.modeT <= 0 || Math.hypot(T.head.x, T.head.z) > PLAT_R + 1) { takeOff(sim, e); return; }
    const p = [];
    if (d < 5 && e.tm.claw <= 0) p.push('claw', 'claw');
    if (crowd && e.tm.tail <= 0) p.push('tail');
    if (d > 6 && e.tm.charge <= 0) p.push('charge', 'charge');
    if (d > 3 && d < 13 && e.tm.breath <= 0) p.push('breath');
    if (d > 5 && e.tm.wing <= 0) p.push('wing');
    if (e.tm.stomp <= 0) p.push('stomp');
    if (p.length) { GROUND[pick(sim, e, p)](sim, e, T, stage, f); return; }
    if (d > 3.8) { const [wx, wz] = steer(sim, e, T); sim.move(e, wx - e.x, wz - e.z, sp * (d > 8 ? 1 : 0.75), dt, d > 8 ? 1 : 0); }
    else circle(sim, e, ux, uz, sp * 0.45, dt);
    return;
  }
  airMove(sim, e, T, dt, stage);
  if (e.gcd > 0) return;
  const p = [];
  if (e.tm.sturz <= 0 && e.modeT < 6) p.push('sturz', ...(e.modeT <= 0 ? ['sturz', 'sturz'] : []));
  if (e.tm.dive <= 0 && d > 3) p.push('dive', 'dive');
  for (const k of ['salve', 'lane', 'ring', 'nova', 'sow']) if (e.tm[k] <= 0) p.push(k);
  if (e.tm.call <= 0 && stage >= 1 && sim.enemies.filter(o => o.st !== 5 && o.camp === 'boss' && o !== e).length < 3) p.push('call');
  if (!p.length && e.tm.spit <= 0) p.push('spit');
  if (p.length) AIR[pick(sim, e, p)](sim, e, T, stage, f);
}
// Zufällige Wahl, aber nicht zweimal hintereinander dasselbe (außer es gibt nichts anderes); gezählt für Tests
function pick(sim, e, list) { const l = list.filter(k => k !== e.last), k = (l.length ? l : list)[Math.floor(sim.rng() * (l.length || list.length))]; e.last = k; (e.done ||= {})[k] = (e.done[k] || 0) + 1; return k; }

export const PHOENIX = { name: PHX, hp: 2900, speed: 6, walk: 1.2, radius: 1.8, hc: 2.3, dmg: 26, ai: phoenixAI, aggro: 60, boss: true, fly: SKY };

// ================================================================ Effekte des Endkampfs (Phönix)
const tmpV = V();
const addMat = (c, o = 0.3) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false });
const glowSprite = (c) => new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
// Farben des Platzhalters: die Textur des Lavadrachen wird nach Helligkeit neu eingefärbt (Purpur, Glutorange, Gold, Weiß)
export function phoenixColors(creature) {
  creature?.scene.traverse(o => {
    if (!o.isMesh || o.userData.phx || !o.material.map?.image) return; o.userData.phx = 1; const map = o.material.map, cv = document.createElement('canvas'), W = cv.width = map.image.width, H = cv.height = map.image.height, g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(map.image, 0, 0); const im = g.getImageData(0, 0, W, H), d = im.data, stops = [[0, 74, 14, 60], [0.12, 150, 24, 40], [0.3, 255, 120, 16], [0.55, 255, 196, 48], [1, 255, 250, 214]];
    for (let i = 0; i < d.length; i += 4) { const l = Math.max(d[i], d[i + 1], d[i + 2]) / 255 * 0.55 + (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255 * 0.45; let k = 1; while (k < stops.length - 1 && stops[k][0] < l) k++; const a = stops[k - 1], b = stops[k], t = Math.max(0, Math.min(1, (l - a[0]) / (b[0] - a[0]))); for (let c = 0; c < 3; c++) d[i + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * t; }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = map.flipY; t.wrapS = map.wrapS; t.wrapT = map.wrapT;
    o.material = o.material.clone(); o.material.map = t; o.material.emissiveMap = t; o.material.emissive = new THREE.Color(0.42, 0.42, 0.42);
  });
}
const Z = V(0, 0, 1), Y = V(0, 1, 0), qA = new THREE.Quaternion(), qB = new THREE.Quaternion();
// Flügel des Platzhalters im Flug: kräftiger Schlag, im Sturzflug angelegt; der Körper neigt sich mit der Flugrichtung
function flap(view, v, dt) {
  v.wings ??= (() => { const w = []; v.model.traverse(o => { if (o.isBone && /^Wing-?1$/.test(o.name)) w.push([o, o.name === 'Wing1' ? 1 : -1]); }); return w; })();
  const dive = v.st === 3 && v.atk === 1, vy = (v.ty - (v.ly ?? v.ty)) / Math.max(dt, 1e-3); v.ly = v.ty; v.vy = (v.vy || 0) + (vy - (v.vy || 0)) * Math.min(1, dt * 6);
  v.fold = (v.fold || 0) + ((dive ? 1 : 0) - (v.fold || 0)) * Math.min(1, dt * 9); v.beat = (v.beat || 0) + dt * (v.vy > 1 ? 11 : 6.5);
  const want = v.air ? (dive ? 0.5 : v.mv ? 0.22 : 0.05) - Math.max(-0.4, Math.min(0.5, v.vy * 0.05)) : 0; v.model.rotation.x += (want - v.model.rotation.x) * Math.min(1, dt * 5);
  if (!v.air) return;
  for (const [b, sd] of v.wings) b.quaternion.copy(qA.setFromAxisAngle(Z, sd * (Math.sin(v.beat) * 0.7 * (1 - v.fold) + 0.15 + v.fold * 0.35))).multiply(qB.setFromAxisAngle(Y, sd * v.fold * 1.0));
}
// Flammenaura: Glühen um den Körper, aufsteigende Funken
export function phoenixAura(view, v, dt) {
  if (!v.aura) { v.aura = glowSprite(0xff9a30); v.aura.scale.setScalar(11); v.aura.position.y = 2.6; v.root.add(v.aura); }
  v.aura.material.opacity = 0.5 + Math.sin(view.time * 7) * 0.12;
  flap(view, v, dt);
  v.auraAcc = (v.auraAcc || 0) + dt * 45; const p = v.root.position;
  while (v.auraAcc > 1) { v.auraAcc--; const a = Math.random() * 6.283, r = Math.random() * 3;
    view.ctx.fx.emit(tmpV.set(p.x + Math.cos(a) * r, p.y + 1 + Math.random() * 3.2, p.z + Math.sin(a) * r), 1, Math.random() < 0.5 ? 0xff7a20 : 0xffd060, { speed: 0.8, life: 0.75, gravity: -3, spread: 0.5 }); }
}
export function registerBossFx() {
  // Wiedergeburt: Asche und Glut sammeln sich, eine Feuersäule wächst, dann bricht der Phönix hervor
  registerFx('l5rebirth', (view, ev) => {
    const { fx, beams } = view.ctx, y = view.L.heightAt(ev.x, ev.z), P = V(ev.x, y, ev.z), D = ev.d, T = D + 0.8;
    const g = new THREE.Group(); g.position.copy(P);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.5, 1, 24, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xff8a20, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const core = glowSprite(0xffc060), ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.15, 48).rotateX(-Math.PI / 2), addMat(0xffa040, 0.8)); ring.position.y = 0.07; core.position.y = 1.2;
    g.add(col, core, ring);
    beams.mesh(g, T, (o, k) => {
      const t = k * T, a = Math.min(1, t / D), up = Math.max(0, (a - 0.35) / 0.65), out = t > D ? Math.max(0, 1 - (t - D) / 0.8) : 1;
      col.scale.set(0.5 + up * 2.4, Math.max(0.01, up * 20), 0.5 + up * 2.4); col.material.opacity = up * 0.85 * out;
      core.scale.setScalar(2 + a * 12 + (t > D ? (t - D) * 30 : 0)); core.material.opacity = (0.4 + 0.6 * a) * out; core.position.y = 1 + up * 4;
      ring.scale.setScalar(1 + a * 5.5); ring.material.opacity = (0.4 + 0.5 * Math.sin(t * 9) ** 2) * out;
      if (t < D) for (let i = 0; i < 3; i++) { const an = Math.random() * 6.283, r = 7.5 - a * 5.5, c = Math.cos(an), s2 = Math.sin(an);
        fx.emit(tmpV.set(P.x + c * r, P.y + 0.3 + Math.random() * 2.2, P.z + s2 * r), 1, a < 0.4 ? 0x6a3a28 : Math.random() < 0.5 ? 0xff8a30 : 0xffd070, { speed: 2 + a * 2, life: 0.8, gravity: -1.5 - up * 3, dir: V(-c, 0.5 + up, -s2) }); }
      if (t >= D && !o.userData.burst) { o.userData.burst = 1; fx.emit(V(P.x, P.y + 2.5, P.z), 240, 0xffb040, { speed: 13, life: 1.5, gravity: 2 }); fx.emit(V(P.x, P.y + 2.5, P.z), 120, 0xfff0a0, { speed: 8, life: 1, gravity: 1 }); view.ctx.shake(0.9); sfx('explode'); }
    });
    sfx('portal'); view.ctx.shake(0.4);
  });
  // Bahn am Boden: Sturzflug (rot) und Flammenbahn (orange)
  registerFx('l5line', (view, ev) => {
    const [ax, az] = ev.a, [bx, bz] = ev.b, len = Math.max(1, Math.hypot(bx - ax, bz - az)), y = view.L.heightAt((ax + bx) / 2, (az + bz) / 2) + 0.07;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ev.w * 2, len).rotateX(-Math.PI / 2), addMat(ev.c ? 0xff8a20 : 0xff3a14));
    m.position.set((ax + bx) / 2, y, (az + bz) / 2); m.rotation.y = Math.atan2(bx - ax, bz - az); m.renderOrder = 2;
    view.ctx.beams.mesh(m, ev.d + 0.5, (o, k) => { const t = k * (ev.d + 0.5); o.material.opacity = t < ev.d ? 0.15 + 0.25 * Math.sin(t * 20) ** 2 : 0.3 * (1 - (t - ev.d) / 0.5); });
    sfx('slamWarn');
  });
  // brennender Boden hinter dem Phönix
  registerFx('l5trail', (view, ev) => {
    const y = view.L.heightAt(ev.x, ev.z) + 0.05, disc = new THREE.Mesh(new THREE.CircleGeometry(1.5, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6a18, transparent: true, opacity: 0.8, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    disc.position.set(ev.x, y, ev.z); disc.renderOrder = 2;
    view.ctx.beams.mesh(disc, ev.d, (o, k) => { o.material.opacity = 0.8 * (1 - k); });
    view.ctx.fx.emit(V(ev.x, y + 0.2, ev.z), 6, 0xffa040, { speed: 2, life: 0.6, gravity: -3 });
  });
  // Sonnennova: roter Ring mit sicherem grünem Kern, dann ein Lichtblitz über den Ring
  registerFx('l5nova', (view, ev) => {
    const y = view.L.heightAt(ev.x, ev.z) + 0.07, T = ev.d + 0.7, g = new THREE.Group(); g.position.set(ev.x, y, ev.z);
    const band = new THREE.Mesh(new THREE.RingGeometry(ev.r0, ev.r1, 64).rotateX(-Math.PI / 2), addMat(0xff4a14)), safe = new THREE.Mesh(new THREE.CircleGeometry(ev.r0, 40).rotateX(-Math.PI / 2), addMat(0x60ff9a, 0.2));
    band.renderOrder = safe.renderOrder = 2; g.add(band, safe);
    view.ctx.beams.mesh(g, T, (o, k) => { const t = k * T;
      if (t < ev.d) { band.material.opacity = 0.14 + 0.24 * Math.sin(t * (8 + t * 6)) ** 2; safe.material.opacity = 0.18 + 0.1 * Math.sin(t * 6); }
      else { const q = (t - ev.d) / 0.7; band.material.color.set(0xfff0a0); band.material.opacity = 0.7 * (1 - q); safe.material.opacity = 0.2 * (1 - q);
        if (!o.userData.burst) { o.userData.burst = 1; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, r = ev.r0 + Math.random() * (ev.r1 - ev.r0); view.ctx.fx.emit(V(ev.x + Math.cos(a) * r, y + 0.4, ev.z + Math.sin(a) * r), 4, 0xffb040, { speed: 4, life: 0.9, gravity: -2 }); } view.ctx.shake(0.6); sfx('explode'); } } });
    sfx('slamWarn');
  });
  // Feuerwelle: flacher Flammenring, der nach außen läuft (überspringen)
  registerFx('l5wave', (view, ev) => {
    const y = view.L.heightAt(ev.x, ev.z) + 0.06, g = new THREE.Group(); g.position.set(ev.x, y, ev.z);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.55, 56, 1, true).translate(0, 0.27, 0), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const base = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    g.add(wall, base);
    view.ctx.beams.mesh(g, ev.d, (o, k) => { const r = 0.5 + (ev.r - 0.5) * k; wall.scale.set(r, 1 + 0.25 * Math.sin(k * 60), r); base.scale.set(r, 1, r); const a = Math.min(1, (1 - k) * 4); wall.material.opacity = 0.75 * a; base.material.opacity = 0.8 * a;
      for (let i = 0; i < 2; i++) { const q = Math.random() * 6.283; view.ctx.fx.emit(tmpV.set(ev.x + Math.cos(q) * r, y + 0.2, ev.z + Math.sin(q) * r), 1, 0xffa040, { speed: 0.8, life: 0.45, gravity: -3 }); } });
    sfx('fireball');
  });
}
