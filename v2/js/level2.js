// Ebene 2 – Die verlassene Kohlemine: Gegner, Wächter-Boss, Ablauf und Anbindung an das Spiel (Form siehe levels.js).
import { registerEnemies, registerProj } from './sim.js';
import { registerLooks, registerProjLooks, registerFx } from './view.js';
import { makeLayout2 } from './layout2.js';
import { buildWorld2 } from './world2.js';

const r2 = (v) => Math.round(v * 100) / 100;
const sees = (sim, ax, az, bx, bz) => !sim.col.blocked(ax, az, bx, bz, 0.2);

// ---------------------------------------------------------------- Wegführung: Gegner laufen um Ecken, statt an der Wand zu kleben
// Gibt die Laufrichtung zum Ziel zurück: direkt bei freier Sicht, sonst zum nächsten Streckenkreuz auf dem Weg dorthin.
function steer(sim, e, tx, tz, ux, uz) {
  if (sees(sim, e.x, e.z, tx, tz)) return [ux, uz];
  const M = sim.L.maze, a = M.nearNode(e.x, e.z), b = M.nearNode(tx, tz);
  if (a < 0 || b < 0) return [ux, uz];
  let t = M.nodes[a === b ? a : M.hop[a][b]];
  if (a !== b && !sees(sim, e.x, e.z, t.x, t.z)) t = M.nodes[a];
  const dx = t.x - e.x, dz = t.z - e.z, l = Math.hypot(dx, dz);
  return l > 0.4 ? [dx / l, dz / l] : [ux, uz];
}

// Skelett-Kumpel: läuft heran und schlägt mit der Axt zu
function aiKumpel(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def, los = sees(sim, e.x, e.z, T.head.x, T.head.z);
  const [sx, sz] = los ? [ux, uz] : steer(sim, e, T.head.x, T.head.z, ux, uz);
  sim.face(e, e.x + sx, e.z + sz, dt, 9); e.atk = 0;
  if (los && d < def.range && e.cool <= 0) sim.setWind(e, def.windup, () => { sim.melee(e, def.range + 0.45); e.cool = 1.0 + sim.rng() * 0.6; });
  else if (!los || d > def.range * 0.8) sim.move(e, sx, sz, sp, dt, 1);
}
// Grubengeist: hält Abstand und schleudert Irrlichter
function aiGeist(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def, los = sees(sim, e.x, e.z, T.head.x, T.head.z); e.atk = 0;
  if (!los) { const [sx, sz] = steer(sim, e, T.head.x, T.head.z, ux, uz); sim.face(e, e.x + sx, e.z + sz, dt, 8); sim.move(e, sx, sz, sp, dt, 1); return; }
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
  sim.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: 0.8 });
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
    sim.io.emit({ t: 'fx', k: 'ring', x: r2(x), z: r2(z), r: R, d: D }); sim.io.emit({ t: 'fx', k: 'steinschlag', x: r2(x), z: r2(z), d: D });
    sim.later(D, () => { for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < R) sim.hurtPlayer(p, e.def.dmg * 0.85, 'Steinschlag'); sim.io.emit({ t: 'fx', k: 'thud', x: r2(x), z: r2(z), r: R }); });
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
    sim.io.emit({ t: 'fx', k: 'roar', x: r2(e.x), y: r2(e.y + 3), z: r2(e.z) });
    sim.io.emit({ t: 'ann', l: ['Morl gerät in Raserei!', { t: 'Die Firste bebt – achtet auf die roten Kreise', c: '#9af0e0' }], d: 3.5 });
    sim.setWind(e, 1.4, () => steinschlag(sim, e, 7));
    return;
  }
  // Totenruf bei 75 % und 30 %: Kumpel steigen aus dem Boden
  const calls = frac < 0.3 ? 2 : frac < 0.75 ? 1 : 0;
  if (calls > (e.called || 0)) {
    e.called = calls; e.atk = 3;
    sim.io.emit({ t: 'fx', k: 'roar', x: r2(e.x), y: r2(e.y + 3), z: r2(e.z) });
    sim.io.emit({ t: 'ann', l: ['Morl ruft seine Schicht!'], d: 2.4 });
    sim.setWind(e, 1.2, () => { for (const key of sim.scaleMobs(['kumpel', 'kumpel'])) { const [x, z] = freeSpot(sim, e.x, e.z, 3, 7); rise(sim, key, x, z, T, { camp: 'boss', home: { x: A.x, z: A.z } }); } });
    return;
  }
  if (e.rockT <= 0) { e.rockT = (rage ? 6.5 : 9.5) + rng() * 2; e.atk = 4; sim.setWind(e, 0.9, () => steinschlag(sim, e, rage ? 5 : 2)); return; }
  if (d < 4.8 && e.spinT <= 0) {
    // Wirbel: Kreis um den Wächter, in Raserei folgt eine zweite, weitere Welle
    e.spinT = (6.5 + rng() * 2) * k; e.atk = 2;
    const x = e.x, z = e.z;
    sim.io.emit({ t: 'fx', k: 'ring', x: r2(x), z: r2(z), r: 5.2, d: 1.1 });
    sim.setWind(e, 1.1, () => {
      for (const p of sim.alive()) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < 5.2) sim.hurtPlayer(p, def.dmg * 0.9, def.name, { melee: true });
      sim.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: 5.2 });
      if (rage) { sim.io.emit({ t: 'fx', k: 'ring', x: r2(e.x), z: r2(e.z), r: 8.4, d: 1.0 }); const ex = e.x, ez = e.z; sim.later(1.0, () => { for (const p of sim.alive()) { const pd = Math.hypot(p.head.x - ex, p.head.z - ez); if (pd < 8.4 && pd > 4.2) sim.hurtPlayer(p, def.dmg * 0.6, 'Druckwelle'); } sim.io.emit({ t: 'fx', k: 'thud', x: r2(ex), z: r2(ez), r: 8.4 }); }); }
      e.cool = 0.9;
    });
    e.lockFace = true; sim.later(1.2, () => { e.lockFace = false; });
    return;
  }
  if (d < 3.4 && e.cool <= 0) {
    e.atk = 0;
    sim.setWind(e, 0.65, () => {
      for (const p of sim.alive()) { const px = p.head.x - e.x, pz = p.head.z - e.z; if (Math.hypot(px, pz) < 3.8 && px * Math.sin(e.rot) + pz * Math.cos(e.rot) > 0.2) sim.hurtPlayer(p, def.dmg, def.name, { melee: true }); }
      sim.io.emit({ t: 'fx', k: 'swing', x: r2(e.x + Math.sin(e.rot) * 2.2), y: r2(e.y + 1.8), z: r2(e.z + Math.cos(e.rot) * 2.2) }); e.cool = 1.25 * k;
    });
    return;
  }
  const los = sees(sim, e.x, e.z, T.head.x, T.head.z);
  if (los && d > 5 && d < 17 && e.leapT <= 0) {
    e.atk = 1; e.leapT = (6.5 + rng() * 2) * k;
    const tx = T.head.x, tz = T.head.z;
    sim.io.emit({ t: 'fx', k: 'ring', x: r2(tx), z: r2(tz), r: 3.8, d: 1.45 });
    sim.setWind(e, 0.75, () => { const fx = e.x, fz = e.z; let t = 0; sim.setActive(e, 0.7, (dt2) => { t += dt2 / 0.7; e.x = fx + (tx - fx) * t; e.z = fz + (tz - fz) * t; e.jump = Math.sin(Math.min(1, t) * Math.PI) * 2.6; }, () => { e.jump = 0; for (const p of sim.alive()) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < 3.8) sim.hurtPlayer(p, def.dmg * 1.15, def.name, { melee: true }); sim.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: 3.8 }); }); });
    return;
  }
  if (d > 2.4) { const [sx, sz] = los ? [ux, uz] : steer(sim, e, T.head.x, T.head.z, ux, uz); sim.move(e, sx, sz, sp * (rage ? 1.22 : 1) * (d > 6 ? 1 : 0.7), dt, d > 6 ? 1 : 0); }
}

// ---------------------------------------------------------------- Ablauf der Ebene
export const script2 = {
  start(sim) {
    sim.m2 = { amb: {}, seen: new Set(), karto: false, t: 0 };
    sim.io.emit({ t: 'ann', l: [sim.L.name, { t: 'Finde den Wächter am Ende des Irrgartens', c: '#9af0e0' }, { t: 'Die Gleise weisen den Weg – nicht jede Strecke ist offen', c: '#d8cce8' }], d: 7 });
  },

  update(sim, dt, players) {
    const L = sim.L, st = sim.m2, A = L.arena;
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
      else if (dp < 3.2 && sim.bossState !== 'fight' && (sim.offer[pl.id + 'portal'] || 0) < sim.time) { sim.offer[pl.id + 'portal'] = sim.time + 8; sim.io.sendTo(pl.id, { t: 'hint', m: 'Das Portal ist versiegelt. Besiege zuerst den Grubenwächter.' }); }
    }
  },

  onBossDead(sim, e, y) {
    sim.gateOpen = true;
    sim.spawnPickup('trank', e.x, y, e.z, {}); sim.spawnPickup('trank', e.x, y, e.z, {});
    sim.io.emit({ t: 'obj', k: 'portal' }); sim.io.emit({ t: 'obj', k: 'unlock', id: sim.L.bossChest.id });
    sim.io.emit({ t: 'ann', l: [`${e.def.name} ist besiegt!`, { t: 'Das Portal zum Höllenschlund öffnet sich', c: '#9af0e0' }], d: 6 });
  },

  chestLocked(sim, c) { return c.id === sim.L.bossChest.id && sim.bossState !== 'dead' ? 'Die Truhe ist versiegelt. Besiege zuerst den Grubenwächter.' : null; },
};

// ---------------------------------------------------------------- Anbindung
export const meta = { id: 2, ambient: 'mine', fixed: true };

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
  registerLooks({
    kumpel: { s: 0.95, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 2.0 },
    geist: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 2.0 },
    skorpion: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 1.45, runSpeed: 1.5 },
    fledermaus: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 2.2, lift: 1.1 },
    mimic: { s: 0.85, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 1.2 },
    waechter: { s: 0.85, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, attacks: ['Attack', 'Attack', 'Attack', 'Attack', 'Attack', 'Attack'], bar: 0, bossBar: 3.6 },
  });
  registerProjLooks({ irrlicht: [0x5affc8, 0.8, 2] });
  // Steinschlag: Brocken fallen sichtbar von der Firste (die Welt der Mine zeichnet sie)
  registerFx('steinschlag', (view, ev) => view.world.rockfall?.(ev.x, ev.z, ev.d));
}

const FILES = { kumpel: 'CryptKnight', geist: 'LanternWraith', skorpion: 'AmethystScorpion', fledermaus: 'CaveBat', mimic: 'VaultMimic', waechter: 'SkeletonCoalMiner' };
export async function load({ loadKit, loadCreature }) {
  await Promise.all([loadKit('assets/stage2.glb'), ...Object.entries(FILES).map(([k, f]) => loadCreature(k, `assets/creatures/${f}.glb`))]);
}

export function build(scene, Q) {
  const layout = makeLayout2();
  layout.script = script2;
  layout.goal = (s) => s.boss === 'dead' ? 'Ziel: Tritt durch das Portal in der Wächterhalle' : 'Ziel: Folge den Gleisen durch den Irrgarten zum Grubenwächter (Norden)';
  const world = buildWorld2(layout, scene, Q);
  return { layout, world };
}
