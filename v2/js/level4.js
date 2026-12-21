// Ebene 4 – Der Höllenschlund: Endboss in der Lavahalle. Gegner, Boss-KI, Ablauf und Anbindung (Form siehe levels.js).
import * as THREE from 'three';
import { registerEnemies, registerProj } from './sim.js';
import { registerLooks, registerProjLooks, registerFx } from './view.js';
import { creatures } from './assets.js';
import { GLOW } from './fx.js';
import { sfx } from './audio.js';
import { makeLayout4, PLAT_R } from './layout4.js';
import { buildWorld4 } from './world4.js';
import { loadFauna, addFauna } from './fauna.js';

const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const BOSS = 'Azgoroth, der Lavadrache';

// ================================================================ Gegner
// Wegpunkt für Bodengegner: Vorsprung, Insel und Plattform hängen nur über die schmalen Dämme zusammen.
// Liegt das Ziel auf einer anderen Fläche, läuft der Gegner erst zur Mündung des Damms und dann die Mitte entlang.
function steer(sim, e, T) {
  const L = sim.L, tx = T.head.x, tz = T.head.z;
  const zone = (x, z) => Math.hypot(x, z) < PLAT_R + 0.4 ? 0 : z < L.dams[0].z1 - 0.3 ? 1 : Math.hypot(x - L.island.x, z - L.island.z) < L.island.r + 0.4 ? 2 : z < L.dams[1].z1 - 0.3 ? 3 : 4;
  const ze = zone(e.x, e.z), zt = zone(tx, tz);
  if (ze === zt) return [tx, tz];
  const north = zt < ze; // Ziel liegt Richtung Plattform
  if (ze === 1 || ze === 3) return [Math.max(-1.2, Math.min(1.2, tx)), e.z + (north ? -3 : 3)];
  const mouth = ze === 0 ? L.dams[0].z0 + 0.6 : ze === 2 ? (north ? L.dams[0].z1 - 0.2 : L.dams[1].z0 + 0.2) : L.dams[1].z1 - 0.2;
  return Math.abs(e.x) < 1.3 && Math.abs(e.z - mouth) < 1.6 ? [0, e.z + (north ? -3 : 3)] : [0, mouth];
}
// Glutkobold: läuft auf den Spieler zu und schlägt mit der Keule
function impAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def;
  sim.face(e, T.head.x, T.head.z, dt, 10);
  if (d < def.range && e.cool <= 0) sim.setWind(e, def.windup, () => { sim.melee(e, def.range + 0.5); e.cool = 0.9 + sim.rng() * 0.5; });
  else if (d > def.range * 0.8) { const [wx, wz] = steer(sim, e, T), mx = wx - e.x, mz = wz - e.z, ml = Math.hypot(mx, mz) || 1, w = Math.sin(sim.time * 3 + e.id) * 0.35; sim.face(e, wx, wz, dt, 10); sim.move(e, mx / ml + w * mz / ml, mz / ml - w * mx / ml, sp, dt, 1); }
}
// Schwefelkobold: hält Abstand und spuckt Glutbälle in gerader Linie
function spitterAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def;
  sim.face(e, T.head.x, T.head.z, dt);
  if (e.cool <= 0 && d < def.range + 2 && !sim.col.blocked(e.x, e.z, T.head.x, T.head.z, 0.2)) {
    sim.setWind(e, def.windup, () => { fireball(sim, e, T, 0, 11, def.dmg, 0.95, 0.5); e.cool = 2.3 + sim.rng() * 1.2; });
  } else if (d > 10) { const [wx, wz] = steer(sim, e, T); sim.move(e, wx - e.x, wz - e.z, sp, dt, 1); } else if (d < 5.5) sim.move(e, -ux, -uz, sp, dt, 0);
  else { e.strafe ??= sim.rng() < 0.5 ? 1 : -1; if (sim.rng() < dt * 0.3) e.strafe *= -1; sim.move(e, -uz * e.strafe, ux * e.strafe, sp * 0.5, dt, 0); }
}
// Glutball von e auf die Brust des Spielers T, um den Winkel off zur Seite gedreht
function fireball(sim, e, T, off, speed, dmg, height, fwd) {
  const ox = e.x + Math.sin(e.rot) * fwd, oz = e.z + Math.cos(e.rot) * fwd, oy = e.y + height;
  let dx = T.head.x - ox, dy = T.head.y - 0.3 - oy, dz = T.head.z - oz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
  const c = Math.cos(off), s = Math.sin(off);
  sim.shoot('hglut', ox, oy, oz, (dx * c - dz * s) * speed, dy * speed, (dx * s + dz * c) * speed, { dmg, src: 'Höllenglut', life: 4 });
}

// Lavaeruption: Ring am Boden kündigt sie an, dann Schaden und ein Glutfleck, der einige Sekunden heiß bleibt
function eruption(sim, x, z, delay, dmg) {
  const r = 2.7;
  sim.io.emit({ t: 'fx', k: 'ring', x: r2(x), z: r2(z), r, d: delay });
  sim.later(delay, () => {
    if (sim.done || sim.over) return;
    for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < r) sim.hurtPlayer(p, dmg, 'Lavaeruption');
    sim.io.emit({ t: 'fx', k: 'l3erupt', x: r2(x), z: r2(z), r: 2.2, d: 4 });
    sim.l3.hot.push({ x, z, r: 2.1, until: sim.time + 4 });
  });
}
// Zufälliger Punkt auf der Plattform in der Nähe von (x, z)
function near(sim, x, z, spread) {
  for (let i = 0; i < 8; i++) { const a = sim.rng() * 6.283, d = Math.sqrt(sim.rng()) * spread, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (Math.hypot(px, pz) < PLAT_R - 1.5) return [px, pz]; }
  return [x * 0.8, z * 0.8];
}

// Endboss. Angriffe (atk = Nummer der Animation): 0 Hieb, 1 Sprung, 2 Glutbälle, 3 Ruf/Eruption/Meteore, 4 Feueratem
function bossAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def, players = sim.alive();
  sim.face(e, T.head.x, T.head.z, dt, 4.5);
  e.leapT = (e.leapT ?? 4) - dt; e.fireT = (e.fireT ?? 2.5) - dt; e.eruptT = (e.eruptT ?? 3) - dt; e.breathT = (e.breathT ?? 6) - dt; e.metT = (e.metT ?? 5) - dt; e.gcd = (e.gcd ?? 0) - dt;
  // Phasenwechsel bei 66 % und 33 %: Brüllen, Diener steigen aus der Lava, die Halle heizt sich auf
  const frac = e.hp / e.maxHp, phase = frac < 0.33 ? 2 : frac < 0.66 ? 1 : 0;
  if (phase > (e.phase || 0)) {
    e.phase = phase; e.atk = 3; e.gcd = 1.2;
    sim.io.emit({ t: 'fx', k: 'roar', x: r2(e.x), y: r2(e.y + 3.4), z: r2(e.z) });
    sim.io.emit({ t: 'obj', k: 'l3phase', p: phase });
    sim.io.emit({ t: 'ann', l: [phase === 1 ? 'Der Schlund erwacht!' : 'Azgoroth rast vor Zorn!', { t: phase === 1 ? 'Lava bricht aus dem Boden – achtet auf die Ringe' : 'Meteore fallen – bleibt in Bewegung', c: '#ffb080' }], d: 3.2 });
    sim.setWind(e, 1.3, () => {
      const mobs = sim.scaleMobs(phase === 1 ? ['imp', 'hound'] : ['brute', 'watcher', 'imp']);
      mobs.forEach((k, i) => { const a = sim.rng() * 6.283 + i * 2.1, w = sim.spawn(k, Math.cos(a) * (PLAT_R - 2.5), Math.sin(a) * (PLAT_R - 2.5), { camp: 'boss', home: { x: 0, z: 0 } }); w.st = 1; w.target = T; sim.io.emit({ t: 'fx', k: 'boom', x: r2(w.x), y: 0.6, z: r2(w.z), r: 1.4, el: 'feuer' }); });
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + sim.rng(); eruption(sim, e.x + Math.cos(a) * 5.5, e.z + Math.sin(a) * 5.5, 1.3, def.dmg * 0.9); }
    });
    return;
  }
  const [wx, wz] = steer(sim, e, T), mx = wx - e.x, mz = wz - e.z;
  if (e.gcd > 0) { if (d > 3.2) sim.move(e, mx, mz, sp * 0.8, dt, 0); return; }
  if (d < 4.0 && e.cool <= 0) {
    // Hieb mit dem Dreizack nach vorn
    e.atk = 0; e.gcd = 0.5;
    sim.setWind(e, 0.65, () => {
      for (const p of players) { const px = p.head.x - e.x, pz = p.head.z - e.z; if (Math.hypot(px, pz) < 4.5 && (px * Math.sin(e.rot) + pz * Math.cos(e.rot)) > 0.3) sim.hurtPlayer(p, def.dmg, BOSS, { melee: true }); }
      sim.io.emit({ t: 'fx', k: 'swing', x: r2(e.x + Math.sin(e.rot) * 2.6), y: r2(e.y + 1.8), z: r2(e.z + Math.cos(e.rot) * 2.6) }); e.cool = 1.2;
    });
  } else if (phase >= 1 && e.eruptT <= 0) {
    // Lavaeruptionen unter und um die Spieler
    e.atk = 3; e.eruptT = 9.5 - phase * 1.5; e.gcd = 1.3;
    sim.setWind(e, 0.9, () => { for (const p of players) eruption(sim, p.head.x, p.head.z, 1.5, def.dmg * 0.9); for (let i = 0; i < 2 + phase; i++) { const [x, z] = near(sim, T.head.x, T.head.z, 7); eruption(sim, x, z, 1.5 + i * 0.25, def.dmg * 0.9); } });
  } else if (phase >= 2 && e.metT <= 0) {
    // Meteorregen
    e.atk = 3; e.metT = 12; e.gcd = 1.5;
    sim.setWind(e, 1.0, () => {
      for (let i = 0; i < 7; i++) {
        const tp = players[i % Math.max(1, players.length)] || T, [x, z] = i < players.length ? [tp.head.x, tp.head.z] : near(sim, tp.head.x, tp.head.z, 8), delay = 1.2 + i * 0.38;
        sim.io.emit({ t: 'fx', k: 'meteor', x: r2(x), z: r2(z), r: 3, d: delay });
        sim.later(delay, () => { if (sim.done || sim.over) return; for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < 3) sim.hurtPlayer(p, def.dmg * 1.05, 'Meteor'); sim.io.emit({ t: 'fx', k: 'boom', x: r2(x), y: 0.5, z: r2(z), r: 3, el: 'feuer' }); });
      }
    });
  } else if (d > 3.2 && d < 12 && e.breathT <= 0) {
    // Feueratem: bleibt in der angesagten Richtung stehen (in der letzten Phase schwenkt er langsam mit)
    e.atk = 4; e.breathT = 9 - phase; e.gcd = 1.2; e.lockFace = true;
    const range = 12, half = 0.42;
    sim.io.emit({ t: 'fx', k: 'l3wedge', x: r2(e.x), z: r2(e.z), a: r3(e.rot), range, half, d: 1.05 });
    sim.setWind(e, 1.05, () => {
      let acc = 0;
      sim.setActive(e, 1.7, (dt2) => {
        if (e.phase >= 2 && e.target) { const want = Math.atan2(e.target.head.x - e.x, e.target.head.z - e.z); let df = ((want - e.rot + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; e.rot += Math.max(-0.55 * dt2, Math.min(0.55 * dt2, df)); }
        acc += dt2; if (acc < 0.22) return; acc = 0;
        const fx = Math.sin(e.rot), fz = Math.cos(e.rot), ox = e.x + fx * 1.4, oy = e.y + 2.9, oz = e.z + fz * 1.4;
        for (const p of sim.alive()) { const px = p.head.x - e.x, pz = p.head.z - e.z, pd = Math.hypot(px, pz); if (pd < range && pd > 0.5 && (px * fx + pz * fz) / pd > Math.cos(half)) sim.hurtPlayer(p, def.dmg * 0.3, 'Feueratem'); }
        sim.io.emit({ t: 'fx', k: 'cone', o: [r2(ox), r2(oy), r2(oz)], d: [r3(fx * 0.97), -0.2, r3(fz * 0.97)], el: 'feuer', range, tick: 1 });
      }, () => { e.lockFace = false; });
    });
  } else if (d > 5.5 && d < 18 && e.leapT <= 0) {
    // Sprung auf den Spieler, Einschlag im roten Ring
    e.atk = 1; e.leapT = 7.5 - phase; e.gcd = 0.9;
    const tx = T.head.x, tz = T.head.z, R = 4.4;
    sim.io.emit({ t: 'fx', k: 'ring', x: r2(tx), z: r2(tz), r: R, d: 1.5 });
    sim.setWind(e, 0.75, () => { const fx = e.x, fz = e.z; let t = 0; sim.setActive(e, 0.75, (dt2) => { t += dt2 / 0.75; e.x = fx + (tx - fx) * t; e.z = fz + (tz - fz) * t; e.jump = Math.sin(Math.min(1, t) * Math.PI) * 4; }, () => { e.jump = 0; for (const p of sim.alive()) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < R) sim.hurtPlayer(p, def.dmg * 1.2, BOSS, { melee: true }); sim.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: R }); if (e.phase >= 2) for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.6; eruption(sim, e.x + Math.cos(a) * 6, e.z + Math.sin(a) * 6, 1.2, def.dmg * 0.9); } }); });
  } else if (d > 6 && e.fireT <= 0) {
    // Fächer aus Glutbällen (ab Phase 2 eine zweite Salve)
    e.atk = 2; e.fireT = 5 - phase * 0.5; e.gcd = 1.0;
    const volley = () => { if (e.st === 5 || !T.alive) return; const n = 3 + (e.phase || 0); for (let i = 0; i < n; i++) fireball(sim, e, T, (i - (n - 1) / 2) * 0.2, 12.5, def.dmg * 0.6, 3.0, 1.5); };
    sim.setWind(e, 0.8, () => { volley(); if (e.phase >= 1) sim.later(0.55, volley); });
  } else if (d > 2.8) sim.move(e, mx, mz, sp * (d > 7 ? 1 : 0.7), dt, d > 7 ? 1 : 0);
}

// ================================================================ Ablauf der Ebene
const script3 = {
  start(sim) {
    const L = sim.L;
    sim.l3 = { hot: [], tick: 0, ambT: 6 };
    sim.boss = sim.spawn('azgor', L.bossSpot.x, L.bossSpot.z, { camp: 'boss', home: { x: 0, z: 0 } }); sim.boss.rot = 0;
    sim.io.emit({ t: 'ann', l: [L.name, { t: 'Besiege Azgoroth, den Lavadrachen', c: '#ffe2a0' }, { t: 'Über die Dämme zur großen Plattform – meide die Lava', c: '#d8cce8' }], d: 7 });
  },

  update(sim, dt, players) {
    const L = sim.L, S = sim.l3;
    // Lava: Becken im Boden, frische Glutflecken und (zur Sicherheit) alles abseits des Felsens
    S.tick -= dt;
    if (S.tick <= 0) {
      S.tick = 0.5; S.hot = S.hot.filter(h => h.until > sim.time);
      for (const p of players) {
        const x = p.head.x, z = p.head.z;
        if (!L.walk(x, z, 0.6)) sim.hurtPlayer(p, 16, 'Lava');
        else if (L.pools.some(q => Math.hypot(x - q.x, z - q.z) < q.r - 0.15)) sim.hurtPlayer(p, 10, 'Lava', { slow: 0.8 });
        else if (S.hot.some(h => Math.hypot(x - h.x, z - h.z) < h.r)) sim.hurtPlayer(p, 6, 'Glut');
      }
    }
    // In der letzten Phase bricht die Plattform von selbst auf
    const b = sim.boss;
    if (b && b.st !== 5 && sim.bossState === 'fight' && (b.phase || 0) >= 2 && players.length) {
      S.ambT -= dt;
      if (S.ambT <= 0) { S.ambT = 4.5; const p = players[Math.floor(sim.rng() * players.length)], [x, z] = near(sim, p.head.x, p.head.z, 6); eruption(sim, x, z, 1.6, b.def.dmg * 0.9); }
    }
    // Portal nach Hause
    if (sim.bossState === 'dead') for (const p of players) if (Math.hypot(p.head.x - L.exit.x, p.head.z - L.exit.z) < 1.5) sim.finish(true);
  },

  onBossDead(sim, e, y) {
    const L = sim.L;
    sim.l3.hot = [];
    sim.spawnPickup('trank', e.x, y, e.z, {}); sim.spawnPickup('trank', e.x, y, e.z, {});
    sim.spawnPickup('muenzen', e.x, y, e.z, { v: Math.round(90 * sim.diff.coins) });
    sim.io.emit({ t: 'ann', l: [`${e.def.name.split(',')[0]} ist besiegt!`, { t: 'Die Truhe ist entsiegelt. Das Portal im Norden bringt euch heim', c: '#ffe2a0' }], d: 7 });
    sim.io.emit({ t: 'obj', k: 'unlock', id: L.bossChest.id });
    sim.io.emit({ t: 'obj', k: 'l3portal' }); sim.io.emit({ t: 'obj', k: 'l3phase', p: 0 });
  },

  chestLocked(sim, c) { return c.id === sim.L.bossChest.id && sim.bossState !== 'dead' ? 'Die Truhe ist versiegelt. Besiege zuerst Azgoroth.' : null; },
};

// ================================================================ Anbindung
export const meta = { fixed: true, id: 4, ambient: 'lava' };

export function register() {
  registerEnemies({
    imp: { name: 'Glutkobold', hp: 54, speed: 3.8, walk: 1.1, radius: 0.45, hc: 0.75, dmg: 10, ai: impAI, aggro: 13, range: 1.4, windup: 0.42 },
    spitter: { name: 'Glutkobra', hp: 46, speed: 2.5, walk: 0.9, radius: 0.55, hc: 1.1, dmg: 11, ai: spitterAI, aggro: 17, range: 12, windup: 0.7 },
    hound: { name: 'Höllenhund', hp: 70, speed: 4.7, walk: 1.3, radius: 0.6, hc: 0.8, dmg: 13, ai: impAI, aggro: 16, range: 1.6, windup: 0.38 },
    brute: { name: 'Magmaschläger', hp: 170, speed: 2.5, walk: 0.9, radius: 0.85, hc: 1.2, dmg: 20, ai: impAI, aggro: 14, range: 2.1, windup: 0.7 },
    watcher: { name: 'Sonnenauge', hp: 46, speed: 2.4, walk: 0.8, radius: 0.6, hc: 1.6, dmg: 12, ai: spitterAI, aggro: 18, range: 13, windup: 0.8 },
    azgor: { name: BOSS, hp: 2200, speed: 3.3, walk: 1.2, radius: 1.5, hc: 2.0, dmg: 24, ai: bossAI, aggro: 23, boss: true },
  });
  registerProj({ hglut: { r: 0.24, enemy: true } });
  registerLooks({
    imp: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 1.45, runSpeed: 1.5 },
    spitter: { s: 0.9, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 1.9 },
    hound: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 1.6, runSpeed: 1.7 },
    brute: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 2.4 },
    watcher: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 2.5, lift: 0.9 },
    azgor: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, attacks: ['Attack', 'Attack', 'Attack', 'Attack', 'Attack', 'Attack'], bar: 0, bossBar: 4.9 },
  });
  registerProjLooks({ hglut: [0xff6a20, 0.9, 3] });
  // Glutfleck nach einer Eruption: Fontäne, dann eine glühende Scheibe, die verblasst
  registerFx('l3erupt', (view, ev) => {
    const { fx, beams } = view.ctx, y = view.L.heightAt(ev.x, ev.z), p = V(ev.x, y + 0.3, ev.z);
    fx.emit(p, 70, 0xff7a20, { speed: 7, life: 1.0, gravity: 9, spread: 0.45, dir: V(0, 7, 0) }); fx.emit(p, 30, 0xffd070, { speed: 4, life: 0.6, gravity: 6, spread: 0.6, dir: V(0, 5, 0) });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(ev.r, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a14, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
    disc.position.set(ev.x, y + 0.05, ev.z); disc.renderOrder = 2;
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xff7a20, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); gl.scale.setScalar(ev.r * 3.4); gl.position.y = 0.5; disc.add(gl);
    beams.mesh(disc, ev.d, (o, k) => { const f = 1 - k; o.material.opacity = 0.85 * Math.min(1, f * 1.6); gl.material.opacity = Math.min(1, f * 1.8) * 0.8; o.material.color.setRGB(1, 0.2 + 0.25 * f, 0.05); });
    sfx('fireball'); if (view.near(p, ev.r + 5)) view.ctx.shake(0.25);
  });
  // Ansage des Feueratems: roter Keil am Boden
  registerFx('l3wedge', (view, ev) => {
    const y = view.L.heightAt(ev.x, ev.z) + 0.06;
    const wedge = new THREE.Mesh(new THREE.CircleGeometry(ev.range, 20, Math.PI / 2 - ev.half, ev.half * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3a14, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    wedge.position.set(ev.x, y, ev.z); wedge.rotation.y = ev.a + Math.PI; wedge.renderOrder = 2;
    view.ctx.beams.mesh(wedge, ev.d + 1.7, (o, k) => { const t = k * (ev.d + 1.7); o.material.opacity = t < ev.d ? 0.16 + 0.22 * Math.sin(t * 22) ** 2 : 0.2 * (1 - (t - ev.d) / 1.7); });
    sfx('slamWarn');
  });
}

// Farbton einer geladenen Kreatur verschieben (alle Kobolde nutzen dasselbe Modell)
function recolor(key, filter) {
  const c = creatures[key]; if (!c) return;
  c.scene.traverse(o => {
    const map = o.isMesh && o.material.map; if (!map?.image) return;
    try {
      const cv = document.createElement('canvas'); cv.width = map.image.width; cv.height = map.image.height; const g = cv.getContext('2d');
      g.filter = filter; g.drawImage(map.image, 0, 0);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = map.flipY; t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.anisotropy = 4;
      o.material = o.material.clone(); o.material.map = t;
    } catch (e) { /* ohne Canvas-Filter bleibt die Originalfarbe */ }
  });
}

const FILES = { imp: 'CinderImp', spitter: 'EmberCobra', hound: 'HellHound', brute: 'MagmaBrute', watcher: 'SolarWatcher', azgor: 'LavaDragon' };
export async function load({ loadCreature, loadKit }) {
  await Promise.all([loadKit("assets/glutkrone.glb"), loadFauna(4), ...Object.entries(FILES).map(([k, f]) => loadCreature(k, `assets/creatures/${f}.glb`))]);
}

export function build(scene, Q) {
  const layout = makeLayout4();
  layout.script = script3;
  // Zieltext für die Zauberliste. s = { key, boss }
  layout.goal = (s) => s.boss === 'dead' ? 'Ziel: Plündere die Truhe und tritt durch das Portal im Norden der Plattform' : 'Ziel: Besiege Azgoroth auf der großen Plattform';
  const world = buildWorld4(layout, scene, Q);
  addFauna(4, layout, world);   // Feuerfalter, Glutmolche, Basaltkrabben, Aschensegler
  return { layout, world };
}
