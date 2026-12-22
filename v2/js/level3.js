// Ebene 3 – Die verlassene Kohlemine: Gegner, Wächter-Boss, Ablauf und Anbindung an das Spiel (Form siehe levels.js).
import { ladeWasser } from './wasser.js';
import { registerEnemies, registerProj } from './sim.js';
import { registerLooks, registerProjLooks, registerFx } from './view.js';
import { makeLayout3, PIT_EDGE } from './layout3.js';
import { buildWorld3, loadErzLive } from './world3.js';
import { FAUNA, loadFauna, addFauna } from './fauna.js';
import { lib, creatures, figurStufen } from './assets.js';
import { gangart } from './gang.js';
import { ladeErzherz, figurenlicht } from './erzherz.js';
import { ladeErzkampf, KAMPF, EREIGNISSE, erzsicht } from './erzkampf.js';

const r2 = (v) => Math.round(v * 100) / 100;
const sees = (sim, ax, az, bx, bz) => !sim.col.blocked(ax, az, bx, bz, 0.2);

// ---------------------------------------------------------------- Wegführung: Gegner laufen um Ecken, statt an der Wand zu kleben
// Gibt die Laufrichtung zum verdeckten Ziel zurück: zum nächsten Streckenkreuz auf dem Weg dorthin.
// Das nächste Kreuz wird je Figur gemerkt und erst nach 35 cm (oder 20 Bildern) neu gesucht.
const NODE = new WeakMap();
function nodeOf(sim, who, x, z) {
  let c = NODE.get(who); if (c && c.L === sim.L && sim.frame < c.f && Math.abs(c.x - x) < 0.35 && Math.abs(c.z - z) < 0.35) return c.n;
  c = { L: sim.L, x, z, f: sim.frame + 20, n: sim.L.maze.nearNode(x, z) }; NODE.set(who, c); return c.n;
}
function steer(sim, e, T, ux, uz) {
  const M = sim.L.maze, a = nodeOf(sim, e, e.x, e.z), b = nodeOf(sim, T, T.head.x, T.head.z);
  if (a < 0 || b < 0) return [ux, uz];
  const A = M.nodes[a]; let t = a === b ? A : M.nodes[M.hop[a][b]];
  // Nächstes Kreuz verdeckt: Wer noch neben der Strecke steht, geht erst zum eigenen Kreuz. In der Strecke verdecken nur Fässer
  // und Loren die Sicht, die umläuft er.
  if (a !== b && !sees(sim, e.x, e.z, t.x, t.z)) { const sx = t.x - A.x, sz = t.z - A.z, l = Math.hypot(sx, sz) || 1; if (Math.abs((e.x - A.x) * sz - (e.z - A.z) * sx) / l > 1.1) t = A; }
  const dx = t.x - e.x, dz = t.z - e.z, l = Math.hypot(dx, dz);
  return l > 0.4 ? [dx / l, dz / l] : [ux, uz];
}

// Skelett-Kumpel: läuft heran und schlägt mit der Axt zu
function aiKumpel(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def, los = sees(sim, e.x, e.z, T.head.x, T.head.z);
  const [sx, sz] = los ? [ux, uz] : steer(sim, e, T, ux, uz);
  sim.face(e, e.x + sx, e.z + sz, dt, 9); e.atk = 0;
  if (los && d < def.range && e.cool <= 0) sim.setWind(e, def.windup, () => { sim.melee(e, def.range + 0.45); e.cool = 1.0 + sim.rng() * 0.6; });
  else if (!los || d > def.range * 0.8) sim.move(e, sx, sz, sp, dt, 1);
}
// Grubengeist: hält Abstand und schleudert Irrlichter
function aiGeist(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def, los = sees(sim, e.x, e.z, T.head.x, T.head.z); e.atk = 0;
  if (!los) { const [sx, sz] = steer(sim, e, T, ux, uz); sim.face(e, e.x + sx, e.z + sz, dt, 8); sim.move(e, sx, sz, sp, dt, 1); return; }
  sim.face(e, T.head.x, T.head.z, dt, 8);
  if (d < def.range + 1.5 && e.cool <= 0) {
    sim.setWind(e, def.windup, () => {
      const t = e.target || T, fy = e.y + 1.2, tx = t.head.x - e.x, ty = t.head.y - 0.3 - fy, tz = t.head.z - e.z, l = Math.hypot(tx, ty, tz) || 1, v = 10.5;
      sim.shoot('irrlicht', e.x + tx / l * 0.6, fy, e.z + tz / l * 0.6, tx / l * v, ty / l * v, tz / l * v, { dmg: def.dmg, src: def.name, life: 2.4 });
      e.cool = 2.3 + sim.rng() * 1.3;
    });
  } else if (d > 10) sim.move(e, ux, uz, sp, dt, 1);
  else if (d < 5 && !e.bumped) sim.move(e, -ux, -uz, sp * 0.9, dt, 0);
  else { e.strafe ??= sim.rng() < 0.5 ? 1 : -1; if (e.bumped || sim.rng() < dt * 0.5) e.strafe *= -1; sim.move(e, -uz * e.strafe, ux * e.strafe, sp * 0.45, dt, 0); }
}

// Skelett steigt aus dem Boden (Hinterhalt, Totenruf des Wächters)
function rise(sim, key, x, z, target, extra = {}) {
  const e = sim.spawn(key, x, z, extra);
  e.target = target; e.tgtT = 3; e.atk = 1; e.rot = Math.atan2(target.head.x - x, target.head.z - z);
  sim.setWind(e, 1.6, () => { e.cool = 0.4; });
  sim.io.emit({ t: 'fx', k: 'ehthud', x: r2(e.x), z: r2(e.z), r: 0.8, a: 'grab' });
  return e;
}
function freeSpot(sim, cx, cz, r0, r1) { for (let i = 0; i < 14; i++) { const a = sim.rng() * 6.283, d = r0 + sim.rng() * (r1 - r0), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (sim.L.walkAt(x, z) && sim.L.walkAt(x + 0.5, z) && sim.L.walkAt(x - 0.5, z) && sim.L.walkAt(x, z + 0.5) && sim.L.walkAt(x, z - 0.5)) return [x, z]; } return [cx, cz]; }

// ---------------------------------------------------------------- Morl, der Grubenwächter
// Angriffe (Animation = Stelle in LOOK.attacks): 0 Hieb, 1 Sprung, 2 Wirbel, 3 Totenruf, 4 Steinschlag, 5 Raserei
function steinschlag(sim, e, n) {
  const A = sim.L.arena, pl = sim.alive(), spots = pl.map(p => [p.head.x, p.head.z]);
  for (let i = 0; i < n; i++) { const p = pl[i % Math.max(1, pl.length)]; spots.push(p ? freeSpot(sim, p.head.x, p.head.z, 2.4, 6.5) : freeSpot(sim, A.x, A.z, 0, 8)); }
  const D = 1.5, R = 2.1;
  for (const [x, z] of spots) {
    sim.io.emit({ t: 'fx', k: 'ehring', x: r2(x), z: r2(z), r: R, d: D, a: 'stein' }); sim.io.emit({ t: 'fx', k: 'ehstein', x: r2(x), z: r2(z), d: D });
    sim.later(D, () => { for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < R) sim.hurtPlayer(p, e.def.dmg * 0.85, 'Steinschlag'); sim.io.emit({ t: 'fx', k: 'ehthud', x: r2(x), z: r2(z), r: R }); });
  }
}
function aiWaechter(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def, A = sim.L.arena, rng = sim.rng;
  const frac = e.hp / e.maxHp, rage = frac < 0.5, k = rage ? 0.72 : 1;
  sim.face(e, T.head.x, T.head.z, dt, 5);
  e.leapT = (e.leapT ?? 4) - dt; e.rockT = (e.rockT ?? 6) - dt; e.spinT = (e.spinT ?? 3) - dt;
  // Phasenwechsel bei halbem Leben: Raserei, die Firste bebt
  if (rage && !e.raged) {
    e.raged = 1; e.atk = 5;
    sim.io.emit({ t: 'fx', k: 'ehroar', x: r2(e.x), y: r2(e.y + 3), z: r2(e.z) });
    sim.io.emit({ t: 'ann', l: ['Morl gerät in Raserei!', { t: 'Die Firste bebt – achtet auf die roten Kreise', c: '#9af0e0' }], d: 3.5 });
    sim.setWind(e, 1.4, () => steinschlag(sim, e, 7));
    return;
  }
  // Totenruf bei 75 % und 30 %: Kumpel steigen aus dem Boden
  const calls = frac < 0.3 ? 2 : frac < 0.75 ? 1 : 0;
  if (calls > (e.called || 0)) {
    e.called = calls; e.atk = 3;
    sim.io.emit({ t: 'fx', k: 'ehroar', x: r2(e.x), y: r2(e.y + 3), z: r2(e.z) });
    sim.io.emit({ t: 'ann', l: ['Morl ruft seine Schicht!'], d: 2.4 });
    sim.setWind(e, 1.2, () => { for (const key of sim.scaleMobs(['kumpel', 'kumpel'])) { const [x, z] = freeSpot(sim, e.x, e.z, 3, 7); rise(sim, key, x, z, T, { camp: 'boss', home: { x: A.x, z: A.z } }); } });
    return;
  }
  if (e.rockT <= 0) { e.rockT = (rage ? 6.5 : 9.5) + rng() * 2; e.atk = 4; sim.setWind(e, 0.9, () => steinschlag(sim, e, rage ? 5 : 2)); return; }
  if (d < 4.8 && e.spinT <= 0) {
    // Wirbel: Kreis um den Wächter, in Raserei folgt eine zweite, weitere Welle
    e.spinT = (6.5 + rng() * 2) * k; e.atk = rage ? 6 : 2;   // 6: Wirbel mit zweiter Welle
    const x = e.x, z = e.z;
    sim.io.emit({ t: 'fx', k: 'ehring', x: r2(x), z: r2(z), r: 5.2, d: 1.1 });
    sim.setWind(e, 1.1, () => {
      for (const p of sim.alive()) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < 5.2) sim.hurtPlayer(p, def.dmg * 0.9, def.name, { melee: true });
      sim.io.emit({ t: 'fx', k: 'ehthud', x: r2(e.x), z: r2(e.z), r: 5.2, a: 'wirbel' });
      if (rage) { sim.io.emit({ t: 'fx', k: 'ehring', x: r2(e.x), z: r2(e.z), r: 8.4, d: 1.0 }); const ex = e.x, ez = e.z; sim.later(1.0, () => { for (const p of sim.alive()) { const pd = Math.hypot(p.head.x - ex, p.head.z - ez); if (pd < 8.4 && pd > 4.2) sim.hurtPlayer(p, def.dmg * 0.6, 'Druckwelle'); } sim.io.emit({ t: 'fx', k: 'ehthud', x: r2(ex), z: r2(ez), r: 8.4, a: 'wirbel' }); }); }
      e.cool = 0.9;
    });
    e.lockFace = true; sim.later(1.2, () => { e.lockFace = false; });
    return;
  }
  if (d < 3.4 && e.cool <= 0) {
    e.atk = 0;
    sim.setWind(e, 0.65, () => {
      for (const p of sim.alive()) { const px = p.head.x - e.x, pz = p.head.z - e.z; if (Math.hypot(px, pz) < 3.8 && px * Math.sin(e.rot) + pz * Math.cos(e.rot) > 0.2) sim.hurtPlayer(p, def.dmg, def.name, { melee: true }); }
      sim.io.emit({ t: 'fx', k: 'ehswing', x: r2(e.x + Math.sin(e.rot) * 2.2), y: r2(e.y + 1.8), z: r2(e.z + Math.cos(e.rot) * 2.2) }); e.cool = 1.25 * k;
    });
    return;
  }
  const los = sees(sim, e.x, e.z, T.head.x, T.head.z);
  if (los && d > 5 && d < 17 && e.leapT <= 0) {
    e.atk = 1; e.leapT = (6.5 + rng() * 2) * k;
    const tx = T.head.x, tz = T.head.z;
    sim.io.emit({ t: 'fx', k: 'ehring', x: r2(tx), z: r2(tz), r: 3.8, d: 1.45 });
    sim.setWind(e, 0.75, () => { const fx = e.x, fz = e.z; let t = 0; sim.setActive(e, 0.7, (dt2) => { t += dt2 / 0.7; e.x = fx + (tx - fx) * t; e.z = fz + (tz - fz) * t; e.jump = Math.sin(Math.min(1, t) * Math.PI) * 2.6; }, () => { e.jump = 0; for (const p of sim.alive()) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < 3.8) sim.hurtPlayer(p, def.dmg * 1.15, def.name, { melee: true }); sim.io.emit({ t: 'fx', k: 'ehthud', x: r2(e.x), z: r2(e.z), r: 3.8, a: 'sprung' }); }); });
    return;
  }
  if (d > 2.4) { const [sx, sz] = los ? [ux, uz] : steer(sim, e, T, ux, uz); sim.move(e, sx, sz, sp * (rage ? 1.22 : 1) * (d > 6 ? 1 : 0.7), dt, d > 6 ? 1 : 0); }
}

// ---------------------------------------------------------------- Gefahren der Mine
// Alles rechnet der Spielleiter: Schluchten (Sturz), morscher Boden, Dampf im Takt, Steinschlag-Platten, rollende Lore.
// Die Welt (world2.js) zeigt nur an – über die Ereignisse { t: 'fx', k: 'm2…' } (flüchtig) und { t: 'obj', … } (bleibender Zustand,
// wird Nachzüglern nachgereicht). Gegner trifft es genauso wie Spieler: wer sie in eine Falle lockt, spart Mana.
const FALL_T = 1.05;                                   // Dauer des Sturzes, danach steht der Spieler wieder an der Kante
const inBox = (x, z, b, m = 0) => x > b.x0 + m && x < b.x1 - m && z > b.z0 + m && z < b.z1 - m;
function hazards(sim, dt, players) {
  const L = sim.L, hz = sim.m2.hz, alive = players.filter(p => p.alive), foes = () => sim.enemies.filter(e => e.st !== 5 && e.def.ai !== 'critter' && !e.def.boss);
  // Schluchten: wer über die Kante tritt, stürzt, nimmt Schaden und wird an seinen letzten sicheren Standort gesetzt
  for (const p of players) {
    const s = hz.pl[p.id] || (hz.pl[p.id] = { x: L.start.x, z: L.start.z, fall: 0 });
    if (s.fall < 0) { s.fall += dt; continue; }        // Schonfrist, bis der Spieler wirklich oben angekommen ist
    if (L.pitAt(p.head.x, p.head.z, PIT_EDGE)) {
      s.fall += dt;
      if (s.fall > FALL_T) {
        s.fall = -1.5; sim.io.sendTo(p.id, { t: 'tp', x: r2(s.x), z: r2(s.z), y: 0 });
        if (p.alive) { sim.hurtPlayer(p, 22, 'Sturz in die Schlucht'); sim.io.sendTo(p.id, { t: 'hint', m: 'Abgestürzt! Die Warnlampen zeigen, wo der Boden endet.' }); }
      }
    } else { s.fall = 0; if (!L.pits.some(q => inBox(p.head.x, p.head.z, q, -1.1))) { s.x = p.head.x; s.z = p.head.z; } }
  }
  // Morscher Boden: knarrt, wenn jemand darauf tritt, und bricht kurz danach ein
  for (const q of L.pits) {
    if (q.kind !== 'boden') continue;
    const c = hz.cover[q.id] || (hz.cover[q.id] = { st: 0, t: 0 });
    if (c.st === 0 && alive.some(p => inBox(p.head.x, p.head.z, q, 0.15))) { c.st = 1; c.t = 0.9; sim.io.emit({ t: 'fx', k: 'm2knarren', id: q.id }); }
    else if (c.st === 1 && (c.t -= dt) <= 0) {
      c.st = 2; L.setPit(q.id, true); sim.io.emit({ t: 'obj', k: 'einbruch', id: q.id });
      for (const e of foes()) if (inBox(e.x, e.z, q, 0.1) && !(e.def.hc > 1.2)) sim.damage(e, 9999, null);   // wer nicht fliegt, stürzt mit
    }
  }
  // Dampf: bläst im Takt quer durch die Strecke; kurz vorher zischt und tropft das Ventil
  hz.vents.forEach((s, i) => {
    const v = L.vents[i]; s.t += dt;
    if (s.t >= v.per) { s.t = 0; s.tick = 0; s.on = players.some(p => Math.hypot(p.head.x - v.x, p.head.z - v.z) < 45); if (s.on) sim.io.emit({ t: 'fx', k: 'm2dampf', i, w: v.warn, d: v.on }); }
    if (!s.on || s.t < v.warn || s.t > v.warn + v.on) return;
    if ((s.tick -= dt) > 0) return; s.tick = 0.35;
    for (const p of alive) if (inBox(p.head.x, p.head.z, v)) sim.hurtPlayer(p, 7, 'Heißer Dampf');
    for (const e of foes()) if (inBox(e.x, e.z, v)) sim.damage(e, 14, null, 0xb4ccd4);
  });
  // Druckplatten: ein Klick, dann fällt die Firste herunter
  for (const q of L.plates) {
    const s = hz.plates[q.id] || (hz.plates[q.id] = { st: 0 });
    if (s.st || !alive.some(p => Math.hypot(p.head.x - q.x, p.head.z - q.z) < 0.8)) continue;
    s.st = 1; const d = 1.25;
    sim.io.emit({ t: 'obj', k: 'falle', id: q.id, d }); sim.io.emit({ t: 'fx', k: 'ehring', x: r2(q.x), z: r2(q.z), r: q.r, d: d + 0.3, a: 'stein' });
    sim.later(d + 0.3, () => {
      for (const p of sim.alive()) if (Math.hypot(p.head.x - q.x, p.head.z - q.z) < q.r) sim.hurtPlayer(p, 26, 'Steinschlag');
      for (const e of foes()) if (Math.hypot(e.x - q.x, e.z - q.z) < q.r) sim.damage(e, 70, null, 0x9a8f80);
      sim.io.emit({ t: 'fx', k: 'ehthud', x: r2(q.x), z: r2(q.z), r: q.r });
    });
  }
  // Lavarinnen (Glutschacht): wer hineintritt, verbrennt sich
  if (L.lavaStrips?.length) { hz.lavaT = (hz.lavaT || 0) - dt; if (hz.lavaT <= 0) { hz.lavaT = 0.5; for (const b of L.lavaStrips) { for (const p of alive) if (inBox(p.head.x, p.head.z, b, -0.15)) sim.hurtPlayer(p, 6, 'Lava'); for (const e of foes()) if (inBox(e.x, e.z, b, -0.15)) sim.damage(e, 10, null, 0xff6a20); } } }
  // Pendelbeil: schwingt quer durch die Strecke (Takt nach der Uhr, so sehen alle Geräte dasselbe); wer im falschen Moment durchgeht, wird getroffen
  const now = Date.now() / 1000;
  for (const q of L.pendels || []) {
    const th = Math.sin(now * 6.2832 / q.per + q.ph) * q.amp, bl = q.lat + Math.sin(th) * q.len, low = Math.cos(th) * q.len > 1.25;
    if (!low) continue;
    const hitAt = (x, z) => Math.abs((q.horiz ? x : z) - q.along) < 0.5 && Math.abs((q.horiz ? z : x) - bl) < 0.6;
    for (const p of alive) { const k = 'pd' + q.id + p.id; if ((hz[k] || 0) > sim.time || !hitAt(p.head.x, p.head.z)) continue; hz[k] = sim.time + 1.2; sim.hurtPlayer(p, 16, 'Pendelbeil'); sim.io.emit({ t: 'fx', k: 'ehthud', x: r2(p.head.x), z: r2(p.head.z), r: 0.4, a: 'klein' }); }
    for (const e of foes()) { const k = 'pd' + q.id + e.id; if ((hz[k] || 0) > sim.time || !hitAt(e.x, e.z)) continue; hz[k] = sim.time + 1.2; sim.damage(e, 30, null, 0xc8ccd4); }
  }
  // Loser Tropfstein: knackt, wenn jemand darunter tritt, und stürzt kurz danach herab
  for (const [di, d] of (L.drops || []).entries()) {
    const k = 'dr' + d.id; if (hz[k]) continue;
    if (!alive.some(p => Math.hypot(p.head.x - d.x, p.head.z - d.z) < 1.5)) continue;
    hz[k] = 1; sim.io.emit({ t: 'obj', k: 'tropf', i: di, st: 1 });
    sim.later(0.75, () => { for (const p of sim.alive()) if (Math.hypot(p.head.x - d.x, p.head.z - d.z) < 1.3) sim.hurtPlayer(p, 18, 'Tropfstein'); for (const e of foes()) if (Math.hypot(e.x - d.x, e.z - d.z) < 1.3) sim.damage(e, 45, null, 0x9a8f80);
      sim.io.emit({ t: 'obj', k: 'tropf', i: di, st: 2 }); sim.io.emit({ t: 'fx', k: 'ehthud', x: r2(d.x), z: r2(d.z), r: 1.0 }); });
  }
  // Lore: rollt los, sobald jemand die Strecke betritt, und zerschellt an deren Ende (das Wrack bleibt liegen)
  L.carts.forEach((c, i) => {
    const s = hz.carts[i];
    if (s.st === 0) { if (alive.some(p => Math.hypot(p.head.x - c.tx, p.head.z - c.tz) < 2.4)) { s.st = 1; s.t = 0; s.hit = new Set(); sim.io.emit({ t: 'fx', k: 'm2lore', i, w: c.warn, v: c.speed }); } return; }
    if (s.st !== 1) return;
    s.t += dt; const d = (s.t - c.warn) * c.speed; if (d < 0) return;
    const x = c.x0 + c.ux * Math.min(d, c.len), z = c.z0 + c.uz * Math.min(d, c.len);
    const hit = (o, ox, oz) => !s.hit.has(o) && Math.abs(c.horiz ? oz - c.lat : ox - c.lat) < 0.95 && Math.abs(c.horiz ? ox - x : oz - z) < 1.25 && s.hit.add(o);
    for (const p of alive) if (hit(p.id, p.head.x, p.head.z)) sim.hurtPlayer(p, 30, 'Rollende Lore');
    for (const e of foes()) if (hit(e, e.x, e.z)) sim.damage(e, 90, null, 0xffc070);
    if (d >= c.len) { s.st = 2; for (const k of c.stop) k.off = false; sim.io.emit({ t: 'obj', k: 'lore_ende', id: c.id }); }
  });
}

// ---------------------------------------------------------------- Ablauf der Ebene
export const script3 = {
  start(sim) {
    const L = sim.L; L.resetHazards();
    sim.m2 = { amb: {}, seen: new Set(), karto: false, t: 0,
      hz: { pl: {}, cover: {}, plates: {}, vents: L.vents.map(v => ({ t: v.ph % v.per, on: false, tick: 0 })), carts: L.carts.map(() => ({ st: 0 })) } };
    sim.io.emit({ t: 'ann', l: [L.name + (L.variantName ? ' · ' + L.variantName : ''), { t: 'Finde den Wächter am Ende des Irrgartens', c: '#9af0e0' }, { t: 'Die Gleise weisen den Weg', c: '#d8cce8' }, { t: 'Vorsicht: Schluchten, Dampf und morsche Bohlen', c: '#ffb48a' }], d: 7 });
  },

  update(sim, dt, players) {
    const L = sim.L, st = sim.m2, A = L.arena;
    hazards(sim, dt, players);
    // Wächter erscheint, sobald sich jemand der Halle nähert
    if (!sim.boss && players.some(p => Math.hypot(p.head.x - A.x, p.head.z - A.z) < 34)) sim.boss = sim.spawn(L.boss.key, L.boss.x, L.boss.z, { camp: 'boss', home: { x: A.x, z: A.z } });
    // Hinterhalte: Kumpel steigen aus dem Boden, wenn jemand das Kreuz betritt
    for (const a of L.ambush) {
      if (st.amb[a.id]) continue;
      const pl = players.find(p => Math.hypot(p.head.x - a.x, p.head.z - a.z) < a.r && sees(sim, p.head.x, p.head.z, a.x, a.z)); if (!pl) continue;
      st.amb[a.id] = 1;
      for (const key of sim.scaleMobs(a.mobs)) { const [x, z] = freeSpot(sim, a.x, a.z, 1.2, 3.4); rise(sim, key, x, z, pl, { home: { x: a.x, z: a.z } }); }
    }
    // Kartograf: alle Sackgassen gesehen
    st.t -= dt;
    if (st.t <= 0) {
      st.t = 0.5;
      for (const d of L.dead) { if (st.seen.has(d.n)) continue; const pl = players.find(p => Math.hypot(p.head.x - d.x, p.head.z - d.z) < 3.6); if (!pl) continue; st.seen.add(d.n); sim.io.sendTo(pl.id, { t: 'hint', m: `Sackgasse erkundet (${st.seen.size} von ${L.dead.length})` }); }
      if (!st.karto && st.seen.size >= L.dead.length) { st.karto = true; for (const p of sim.players()) sim.io.sendTo(p.id, { t: 'st', k: 'kartograf' }); }
    }
    // Portal: nach dem Sieg offen, Hindurchgehen beendet die Ebene
    for (const pl of players) {
      const dp = Math.hypot(pl.head.x - L.portal.x, pl.head.z - L.portal.z);
      if (sim.gateOpen) { if (dp < 1.7) sim.finish(true); }
      else if (dp < 3.2 && sim.bossState !== 'fight' && (sim.offer[pl.id + 'portal'] || 0) < sim.time) { sim.offer[pl.id + 'portal'] = sim.time + 8; sim.io.sendTo(pl.id, { t: 'hint', m: 'Der Durchgang glimmt nur schwach – er ist versiegelt. Besiege zuerst den Grubenwächter.' }); }
    }
  },

  onBossDead(sim, e, y) {
    sim.gateOpen = true;
    sim.spawnPickup('trank', e.x, y, e.z, {}); sim.spawnPickup('trank', e.x, y, e.z, {});
    sim.io.emit({ t: 'obj', k: 'portal' }); sim.io.emit({ t: 'obj', k: 'unlock', id: sim.L.bossChest.id });
    sim.io.emit({ t: 'ann', l: [`${e.def.name} ist besiegt!`, { t: 'In der Wächterhalle lodert ein rot glühender Durchgang auf – er führt hinab in die versunkene Wüste', c: '#ffb070' }], d: 6 });
  },

  chestLocked(sim, c) { return c.id === sim.L.bossChest.id && sim.bossState !== 'dead' ? 'Die Truhe ist versiegelt. Besiege zuerst den Grubenwächter.' : null; },
};

// ---------------------------------------------------------------- Anbindung
export const meta = { id: 3, ambient: 'mine' };   // Karte entsteht je Run neu aus dem Seed

export function register() {
  registerEnemies({
    kumpel: { name: 'Gruftritter', hp: 78, speed: 3.2, walk: 1.0, radius: 0.5, hc: 1.0, dmg: 13, ai: aiKumpel, aggro: 13, range: 1.8, windup: 0.5 },
    geist: { name: 'Laternengeist', hp: 48, speed: 2.6, walk: 0.9, radius: 0.45, hc: 1.0, dmg: 11, ai: aiGeist, aggro: 15, range: 11, windup: 0.75 },
    skorpion: { name: 'Amethystskorpion', hp: 50, speed: 3.3, walk: 1.0, radius: 0.6, hc: 0.5, dmg: 10, ai: aiKumpel, aggro: 13, range: 1.7, windup: 0.45 },
    fledermaus: { name: 'Höhlenfledermaus', hp: 20, speed: 4.4, walk: 1.4, radius: 0.4, hc: 1.5, dmg: 6, ai: aiKumpel, aggro: 13, range: 1.3, windup: 0.3 },
    // Truhenschnapper: sitzt still wie eine Truhe und schnappt erst zu, wenn jemand ganz nah ist
    mimic: { name: 'Truhenschnapper', hp: 110, speed: 3.4, walk: 0, radius: 0.6, hc: 0.6, dmg: 16, ai: aiKumpel, aggro: 3.4, range: 1.6, windup: 0.4 },
    waechter: { name: 'Morl, der Skelett-Kumpel', hp: 1500, speed: 3.1, walk: 1.2, radius: 1.15, hc: 1.9, dmg: 24, ai: aiWaechter, aggro: 17, boss: true },
  });
  registerProj({ irrlicht: { r: 0.22, enemy: true } });
  // Neue Kreaturen bringen Treffer, Tod und zweite Schläge mit; mit den bisherigen Modellen bleiben diese Clips einfach aus
  const G = { idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', hitPause: 1.6, death: 'Death' }, alt = ['Attack', 'Attack2'];
  registerLooks({
    kumpel: { s: 0.95, ...G, alt, runSpeed: 2, bar: 2.0, rise: 'Aufstehen', ...KAMPF.kumpel },
    geist: { s: 1, ...G, alt, bar: 2.0, rise: 'Aufstehen', ...KAMPF.geist },
    skorpion: { s: 1, ...G, alt, bar: 1.45, runSpeed: 2.2, ...KAMPF.skorpion },
    fledermaus: { s: 1, ...G, alt, bar: 2.2, lift: 1.1, ...KAMPF.fledermaus },
    mimic: { s: 0.85, ...G, alt, bar: 1.2, tarn: 'Lauern', ...KAMPF.mimic },
    waechter: { s: 0.85, ...G, runSpeed: 1.7, hitPause: 3, attacks: ['Attack_Hieb', 'Attack_Sprung', 'Attack_Wirbel', 'Attack_Totenruf', 'Attack_Steinschlag', 'Attack_Raserei', 'Attack_Wirbel_Raserei'], bar: 0, bossBar: 3.6, ...KAMPF.waechter },
  });
  registerProjLooks({ irrlicht: [0x5affc8, 0.8, 2] });
  // Steinschlag: Brocken fallen sichtbar von der Firste (die Welt der Mine zeichnet sie)
  for (const [k, f] of Object.entries(EREIGNISSE)) registerFx(k, f);
  registerFx('steinschlag', (view, ev) => view.world.rockfall?.(ev.x, ev.z, ev.d));
  // Fallen: die Welt der Mine spielt Vorwarnung und Bewegung ab
  for (const k of ['m2dampf', 'm2lore', 'm2knarren']) registerFx(k, (view, ev) => { erzsicht(view); view.world.hazard?.(ev); });
}

const FILES = { kumpel: 'CryptKnight', geist: 'LanternWraith', skorpion: 'AmethystScorpion', fledermaus: 'CaveBat', mimic: 'VaultMimic', waechter: 'SkeletonCoalMiner' };
export async function load({ loadKit, loadCreature, light }) {
  const hd = (k, f) => loadCreature(k, `assets/erzherz/${f}${light ? '_mobil' : ''}.glb`).catch(() => loadCreature(k, `assets/creatures/${f}.glb`));   // Erzherz-Fassung, sonst die bisherige
  const ganz = await ladeErzherz(loadKit, light);   // vollständig? Dann braucht die Mine die alten Bausätze nicht mehr
  await Promise.all([ladeWasser(light), lib.Portalbogen || ganz ? null : loadKit('assets/stage2.glb'), ganz ? null : loadKit('assets/erzlicht.glb'), ganz ? null : loadErzLive(), loadFauna(3, light), ladeErzkampf(light), ...Object.entries(FILES).map(([k, f]) => hd(k, f))]);
  await figurStufen(`assets/erzherz/figuren${light ? '_mobil' : ''}_fern.bin`, { ...FILES, ...Object.fromEntries(FAUNA[3].map(id => [id, id])) }, light ? 14 : 20).catch(e => console.warn('Fernstufen der Figuren fehlen', e));
  for (const k of [...Object.keys(FILES), ...FAUNA[3]]) if (creatures[k]) creatures[k].stoff = figurenlicht;
  gangart('kumpel', { weit: 1.6 }); gangart('skorpion', { weit: 1.5, sprung: 0 }); gangart('waechter', { weit: 1.5, sprung: 0 });
}

export function build(scene, Q, seed) {
  const layout = makeLayout3(seed);
  layout.script = script3;
  layout.goal = (s) => s.boss === 'dead' ? 'Ziel: Geh durch den rot glühenden Durchgang in der Wächterhalle' : 'Ziel: Folge den Gleisen durch den Irrgarten zum Grubenwächter';
  const world = buildWorld3(layout, scene, Q);
  const weg = world.dispose; world.dispose = () => { erzsicht(null); weg.call(world); };   // der letzte Blick hielte sonst die ganze Grube im Speicher
  addFauna(3, layout, world);   // Grubenmäuse, Kupferratten, Geodenschnecken, Laternenasseln
  return { layout, world };
}
