// Ebene 3 – Das Frostschloss: Gegner, Boss-KI, Ablauf und Anbindung (Form siehe levels.js).
// Drei Frostsiegel im Tal halten das Schlosstor versiegelt: Wer in den Runenkreis tritt, startet eine Prüfung (Wellen von
// Gegnern, der Kreis füllt sich, solange jemand darin steht). Sind alle drei gebrochen, zerspringt die Eissperre im Tor.
// Im Schlosshof wartet Hrimgar, der Frostkoloss. Unterwegs: dünnes Eis, Eisgeysire, fallende Eiszapfen, heiße Quellen
// und Lagerfeuer (heilen), Hinterhalte und streifende Wolfsrudel.
import * as THREE from 'three';
import { registerEnemies, registerProj } from './sim.js';
import { registerLooks, registerProjLooks, registerFx } from './view.js';
import { creatures, lib } from './assets.js';
import { GLOW } from './fx.js';
import { sfx } from './audio.js';
import { makeLayout3 } from './layout3.js';
import { buildWorld3 } from './world3.js';

const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const BOSS = 'Hrimgar, der Frostkoloss';

// ================================================================ Gegner
// Eisgeschoss von e auf die Brust von T (bremst beim Treffer)
function shard(sim, e, T, off, speed, dmg, height, fwd) {
  const ox = e.x + Math.sin(e.rot) * fwd, oz = e.z + Math.cos(e.rot) * fwd, oy = e.y + height;
  let dx = T.head.x - ox, dy = T.head.y - 0.3 - oy, dz = T.head.z - oz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
  const c = Math.cos(off), s = Math.sin(off);
  sim.shoot('eissplitter', ox, oy, oz, (dx * c - dz * s) * speed, dy * speed, (dx * s + dz * c) * speed, { dmg, src: e.def.name, life: 3.5, slow: 1.2 });
}
// Frostlaterne: hält Abstand, schießt Eissplitter in gerader Linie
function lanternAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def;
  sim.face(e, T.head.x, T.head.z, dt);
  if (e.cool <= 0 && d < def.range + 2 && !sim.col.blocked(e.x, e.z, T.head.x, T.head.z, 0.2)) sim.setWind(e, def.windup, () => { shard(sim, e, T, 0, 13, def.dmg, 1.2, 0.4); e.cool = 2.2 + sim.rng() * 1.2; });
  else if (d > 10) sim.move(e, ux, uz, sp, dt, 1); else if (d < 5) sim.move(e, -ux, -uz, sp, dt, 0);
  else { e.strafe ??= sim.rng() < 0.5 ? 1 : -1; if (sim.rng() < dt * 0.3) e.strafe *= -1; sim.move(e, -uz * e.strafe, ux * e.strafe, sp * 0.5, dt, 0); }
}
// Eisspieße: Ring am Boden kündigt sie an, dann brechen Spieße hervor (Schaden, bremst)
function spikes(sim, x, z, r, delay, dmg, src) {
  sim.io.emit({ t: 'fx', k: 'f3ring', x: r2(x), z: r2(z), r, d: delay });
  sim.later(delay, () => { if (sim.done || sim.over) return; for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < r) sim.hurtPlayer(p, dmg, src, { slow: 1.6 }); sim.io.emit({ t: 'fx', k: 'f3spikes', x: r2(x), z: r2(z), r }); });
}
// Frostriese (Elite am dritten Siegel): stapft heran, schlägt zu, stampft Eisspieße um sich herum
function rieseAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def; sim.face(e, T.head.x, T.head.z, dt, 5);
  e.stompT = (e.stompT ?? 5) - dt;
  if (d < 3.4 && e.cool <= 0) sim.setWind(e, 0.7, () => { sim.melee(e, 3.6); e.cool = 1.6; sim.io.emit({ t: 'fx', k: 'swing', x: r2(e.x + Math.sin(e.rot) * 2), y: r2(e.y + 1.6), z: r2(e.z + Math.cos(e.rot) * 2) }); });
  else if (e.stompT <= 0 && d < 12) { e.stompT = 7 + sim.rng() * 3; sim.setWind(e, 0.9, () => { spikes(sim, e.x, e.z, 5.5, 0.8, def.dmg * 0.8, def.name); sim.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: 3 }); }); }
  else if (d > 2.6) sim.move(e, ux, uz, sp, dt, d > 6 ? 1 : 0);
}
// Zufälliger Punkt im Hof in der Nähe von (x, z)
function nearYard(sim, x, z, spread) {
  const C = sim.L.castle;
  for (let i = 0; i < 8; i++) { const a = sim.rng() * 6.283, d = Math.sqrt(sim.rng()) * spread, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (Math.hypot(px - C.x, pz - C.z) < C.r - 1.8) return [px, pz]; }
  return [C.x + (x - C.x) * 0.7, C.z + (z - C.z) * 0.7];
}

// Endboss. Angriffe (atk = Nummer der Animation): 0 Hieb, 1 Sprung, 2 Eisspieße/Ruf, 3 Splitterfächer, 4 Frostatem
function bossAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def, players = sim.alive(), C = sim.L.castle;
  sim.face(e, T.head.x, T.head.z, dt, 4);
  for (const k of ['leapT', 'shardT', 'spikeT', 'breathT', 'stormT']) e[k] = (e[k] ?? { leapT: 5, shardT: 2.5, spikeT: 3.5, breathT: 7, stormT: 6 }[k]) - dt; e.gcd = (e.gcd ?? 0) - dt;
  // Phasenwechsel bei 66 % und 33 %: Brüllen, Diener aus Eis, ein Ring aus Eisspießen um ihn herum
  const frac = e.hp / e.maxHp, phase = frac < 0.33 ? 2 : frac < 0.66 ? 1 : 0;
  if (phase > (e.phase || 0)) {
    e.phase = phase; e.atk = 2; e.gcd = 1.3;
    sim.io.emit({ t: 'fx', k: 'roar', x: r2(e.x), y: r2(e.y + 4), z: r2(e.z) }); sim.io.emit({ t: 'obj', k: 'f3phase', p: phase });
    sim.io.emit({ t: 'ann', l: [phase === 1 ? 'Der Frost erwacht!' : 'Hrimgar ruft den Eissturm!', { t: phase === 1 ? 'Eisspieße brechen aus dem Boden – achtet auf die Kreise' : 'Eiszapfen stürzen vom Himmel – bleibt in Bewegung', c: '#bfe8ff' }], d: 3.2 });
    sim.setWind(e, 1.3, () => {
      const mobs = sim.scaleMobs(phase === 1 ? ['frostwolf', 'frostwolf', 'schneegeist'] : ['frostritter', 'frostlaterne', 'schneegeist']);
      mobs.forEach((k, i) => { const a = sim.rng() * 6.283 + i * 2.1, w = sim.spawn(k, C.x + Math.cos(a) * (C.r - 3), C.z + Math.sin(a) * (C.r - 3), { camp: 'boss', home: { x: C.x, z: C.z } }); w.st = 1; w.target = T; sim.io.emit({ t: 'fx', k: 'boom', x: r2(w.x), y: 0.6 + C.h, z: r2(w.z), r: 1.6, el: 'eis' }); });
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + sim.rng(); spikes(sim, e.x + Math.cos(a) * 5.5, e.z + Math.sin(a) * 5.5, 2.3, 1.2, def.dmg * 0.85, BOSS); }
    });
    return;
  }
  if (e.gcd > 0) { if (d > 3.4) sim.move(e, ux, uz, sp * 0.8, dt, 0); return; }
  if (d < 4.2 && e.cool <= 0) {
    // Hieb mit den Eisfäusten nach vorn
    e.atk = 0; e.gcd = 0.6;
    sim.setWind(e, 0.7, () => {
      for (const p of players) { const px = p.head.x - e.x, pz = p.head.z - e.z; if (Math.hypot(px, pz) < 4.8 && (px * Math.sin(e.rot) + pz * Math.cos(e.rot)) > 0.2) sim.hurtPlayer(p, def.dmg, BOSS, { melee: true, slow: 0.8 }); }
      sim.io.emit({ t: 'fx', k: 'swing', x: r2(e.x + Math.sin(e.rot) * 2.6), y: r2(e.y + 2), z: r2(e.z + Math.cos(e.rot) * 2.6) }); e.cool = 1.3;
    });
  } else if (e.spikeT <= 0) {
    // Eisspieße unter allen Spielern (und mehr, je wütender er ist)
    e.atk = 2; e.spikeT = 8.5 - phase * 1.5; e.gcd = 1.2;
    sim.setWind(e, 0.9, () => { for (const p of players) spikes(sim, p.head.x, p.head.z, 2.4, 1.4, def.dmg * 0.85, BOSS); for (let i = 0; i < phase * 2; i++) { const [x, z] = nearYard(sim, T.head.x, T.head.z, 7); spikes(sim, x, z, 2.4, 1.5 + i * 0.2, def.dmg * 0.85, BOSS); } });
  } else if (phase >= 2 && e.stormT <= 0) {
    // Eissturm: Eiszapfen stürzen herab
    e.atk = 2; e.stormT = 11; e.gcd = 1.4;
    sim.setWind(e, 1.0, () => {
      for (let i = 0; i < 7; i++) {
        const tp = players[i % Math.max(1, players.length)] || T, [x, z] = i < players.length ? [tp.head.x, tp.head.z] : nearYard(sim, tp.head.x, tp.head.z, 8), delay = 1.1 + i * 0.35;
        sim.io.emit({ t: 'fx', k: 'f3ring', x: r2(x), z: r2(z), r: 2.6, d: delay }); sim.io.emit({ t: 'fx', k: 'f3fall', x: r2(x), z: r2(z), d: delay });
        sim.later(delay, () => { if (sim.done || sim.over) return; for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < 2.6) sim.hurtPlayer(p, def.dmg * 1.0, 'Eiszapfen', { slow: 1 }); sim.io.emit({ t: 'fx', k: 'boom', x: r2(x), y: r2(sim.L.heightAt(x, z) + 0.4), z: r2(z), r: 2.6, el: 'eis' }); });
      }
    });
  } else if (d > 3.2 && d < 12 && e.breathT <= 0) {
    // Frostatem: Kegel aus Eiswind (bremst stark); in der letzten Phase schwenkt er langsam mit
    e.atk = 4; e.breathT = 9 - phase; e.gcd = 1.2; e.lockFace = true;
    const range = 12, half = 0.45;
    sim.io.emit({ t: 'fx', k: 'f3wedge', x: r2(e.x), z: r2(e.z), a: r3(e.rot), range, half, d: 1.05 });
    sim.setWind(e, 1.05, () => {
      let acc = 0;
      sim.setActive(e, 1.7, (dt2) => {
        if (e.phase >= 2 && e.target) { const want = Math.atan2(e.target.head.x - e.x, e.target.head.z - e.z); const df = ((want - e.rot + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; e.rot += Math.max(-0.5 * dt2, Math.min(0.5 * dt2, df)); }
        acc += dt2; if (acc < 0.22) return; acc = 0;
        const fx = Math.sin(e.rot), fz = Math.cos(e.rot), ox = e.x + fx * 1.6, oy = e.y + 3.2, oz = e.z + fz * 1.6;
        for (const p of sim.alive()) { const px = p.head.x - e.x, pz = p.head.z - e.z, pd = Math.hypot(px, pz); if (pd < range && pd > 0.5 && (px * fx + pz * fz) / pd > Math.cos(half)) sim.hurtPlayer(p, def.dmg * 0.26, 'Frostatem', { slow: 1.5 }); }
        sim.io.emit({ t: 'fx', k: 'cone', o: [r2(ox), r2(oy), r2(oz)], d: [r3(fx * 0.97), -0.2, r3(fz * 0.97)], el: 'eis', range, tick: 1 });
      }, () => { e.lockFace = false; });
    });
  } else if (d > 6 && d < 18 && e.leapT <= 0) {
    // Sprung auf den Spieler, Einschlag mit Eisspießen
    e.atk = 1; e.leapT = 7.5 - phase; e.gcd = 0.9;
    const tx = T.head.x, tz = T.head.z, R = 4.4;
    sim.io.emit({ t: 'fx', k: 'f3ring', x: r2(tx), z: r2(tz), r: R, d: 1.5 });
    sim.setWind(e, 0.75, () => { const fx0 = e.x, fz0 = e.z; let t = 0; sim.setActive(e, 0.75, (dt2) => { t += dt2 / 0.75; e.x = fx0 + (tx - fx0) * t; e.z = fz0 + (tz - fz0) * t; e.jump = Math.sin(Math.min(1, t) * Math.PI) * 4; }, () => { e.jump = 0; for (const p of sim.alive()) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < R) sim.hurtPlayer(p, def.dmg * 1.1, BOSS, { slow: 1 }); sim.io.emit({ t: 'fx', k: 'f3spikes', x: r2(e.x), z: r2(e.z), r: R }); sim.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: 3.5 }); }); });
  } else if (d > 6 && e.shardT <= 0) {
    // Fächer aus Eissplittern (ab Phase 2 eine zweite Salve)
    e.atk = 3; e.shardT = 4.5 - phase * 0.5; e.gcd = 1.0;
    const volley = () => { if (e.st === 5 || !T.alive) return; const n = 4 + (e.phase || 0); for (let i = 0; i < n; i++) shard(sim, e, T, (i - (n - 1) / 2) * 0.17, 13, def.dmg * 0.55, 3.0, 1.6); };
    sim.setWind(e, 0.8, () => { volley(); if (e.phase >= 1) sim.later(0.55, volley); });
  } else if (d > 3) sim.move(e, ux, uz, sp * (d > 7 ? 1 : 0.7), dt, d > 7 ? 1 : 0);
}

// ================================================================ Ablauf der Ebene
const SEAL_TIME = 20;
export const script3 = {
  start(sim) {
    const L = sim.L;
    sim.f3 = { seals: L.seals.map(() => ({ st: 0, p: 0, wave: 0, sendT: 0 })), broken: 0, thin: L.thin.map(() => ({ st: 0, t: 0 })), gey: L.geysers.map(g => ({ t: g.ph, st: 0 })), drops: (L.drops || []).map(() => ({ st: 0, t: 0 })), tick: 0, hintT: {} };
    const first = sim.rollScroll(1);
    if (first) sim.spawnPickup('rolle', L.start.x - Math.sin(L.start.yaw) * 3, L.heightAt(L.start.x, L.start.z) + 1.1, L.start.z - Math.cos(L.start.yaw) * 3, { ...first, still: true });
    sim.io.emit({ t: 'ann', l: [L.name + (L.variantName ? ' · ' + L.variantName : ''), { t: 'Brich die drei Frostsiegel im Tal', c: '#bfe8ff' }, { t: 'Sie halten das Tor des Frostschlosses im Norden versiegelt', c: '#d8cce8' }], d: 7 });
  },

  update(sim, dt, players) {
    const L = sim.L, S = sim.f3, C = L.castle;
    this.roam(sim, dt, players);
    // Hinterhalte
    for (const a of L.ambush || []) {
      if (sim.camps[a.id]) continue;
      const pl = players.find(p => Math.hypot(p.head.x - a.x, p.head.z - a.z) < a.r); if (!pl) continue;
      sim.camps[a.id] = 1;
      sim.scaleMobs(a.mobs).forEach((k, i) => { const ang = i * 2.4 + sim.rng() * 1.5, e = sim.spawn(k, a.x + Math.cos(ang) * 6, a.z + Math.sin(ang) * 6, { camp: a.id, home: { x: a.x, z: a.z } }); e.st = 1; e.target = pl; e.tgtT = 4; sim.io.emit({ t: 'fx', k: 'boom', x: r2(e.x), y: r2(L.heightAt(e.x, e.z) + 0.4), z: r2(e.z), r: 1.3, el: 'eis' }); });
      sim.io.emit({ t: 'fx', k: 'howl', x: r2(a.x), z: r2(a.z) }); sim.io.emit({ t: 'ann', l: ['Aus dem Schnee!'], d: 2 });
    }
    // ---- Frostsiegel: Prüfung im Runenkreis
    L.seals.forEach((s, i) => {
      const q = S.seals[i]; if (q.st === 2) return;
      const inside = players.filter(p => Math.hypot(p.head.x - s.x, p.head.z - s.z) < 5.4);
      const wave = (mobs) => sim.scaleMobs(mobs).forEach((k, j) => { const a = j / mobs.length * 6.283 + sim.rng(), e = sim.spawn(k, s.x + Math.cos(a) * 9, s.z + Math.sin(a) * 9, { camp: s.id, home: { x: s.x, z: s.z } }); e.st = 1; e.target = inside[0] || players[0]; e.tgtT = 4; sim.io.emit({ t: 'fx', k: 'boom', x: r2(e.x), y: r2(L.heightAt(e.x, e.z) + 0.5), z: r2(e.z), r: 1.4, el: 'eis' }); });
      if (q.st === 0) {
        if (!players.some(p => Math.hypot(p.head.x - s.x, p.head.z - s.z) < 4)) return;
        q.st = 1; q.wave = 1; wave(['frostwolf', 'schneegeist']);
        sim.io.emit({ t: 'obj', k: 'siegel', i, st: 1, p: 0 });
        sim.io.emit({ t: 'ann', l: ['Siegelprüfung', { t: 'Bleibt im Runenkreis, bis er sich gefüllt hat', c: '#bfe8ff' }], d: 3.5 });
        return;
      }
      q.p = Math.max(0, Math.min(1, q.p + (inside.length ? dt / SEAL_TIME : -dt / 45)));
      if (q.wave === 1 && q.p > 0.4) { q.wave = 2; wave(i === 1 ? ['eisskorpion', 'eisskorpion', 'frostlaterne'] : ['frostritter', 'frostlaterne']); sim.io.emit({ t: 'ann', l: ['Zweite Welle!'], d: 1.8 }); }
      if (q.wave === 2 && q.p > 0.75) { q.wave = 3; wave(['frostwolf', 'frostwolf', 'schneegeist']); }
      q.sendT -= dt; if (q.sendT <= 0) { q.sendT = 0.5; sim.io.emit({ t: 'obj', k: 'siegel', i, st: 1, p: r2(q.p) }); }
      if (q.p >= 1) {
        q.st = 2; S.broken++;
        sim.io.emit({ t: 'obj', k: 'siegel', i, st: 2, n: S.broken });
        sim.spawnPickup('trank', s.x, L.heightAt(s.x, s.z) + 1, s.z, {}); sim.spawnPickup('muenzen', s.x + 1, L.heightAt(s.x, s.z) + 1, s.z, { v: Math.round(30 * sim.diff.coins) });
        if (S.broken >= L.seals.length) {
          L.gateCol.off = true; sim.gateOpen = true;
          sim.io.emit({ t: 'obj', k: 'frosttor' });
          sim.io.emit({ t: 'ann', l: ['Das letzte Siegel ist gebrochen!', { t: 'Die Eissperre im Schlosstor zerspringt – auf zum Frostschloss im Norden', c: '#bfe8ff' }], d: 6 });
        } else sim.io.emit({ t: 'ann', l: [`Frostsiegel gebrochen (${S.broken}/${L.seals.length})`, { t: 'Eine Rune am Schlosstor leuchtet auf', c: '#bfe8ff' }], d: 4 });
      }
    });
    // Tor: Hinweis, solange es versiegelt ist
    for (const pl of players) if (!sim.gateOpen && Math.hypot(pl.head.x - C.gate.x, pl.head.z - C.gate.z) < 6 && (S.hintT[pl.id] || 0) < sim.time) { S.hintT[pl.id] = sim.time + 9; sim.io.sendTo(pl.id, { t: 'hint', m: `Das Tor ist von Eis versiegelt. Brich die drei Frostsiegel im Tal (${S.broken}/${L.seals.length} gebrochen).` }); }
    // Boss erscheint, sobald jemand den Hof betritt
    if (sim.gateOpen && !sim.boss && players.some(p => Math.hypot(p.head.x - C.x, p.head.z - C.z) < C.r - 1.5)) {
      sim.boss = sim.spawn(L.boss.key, L.boss.x, L.boss.z, { camp: 'boss', home: { x: C.x, z: C.z } }); sim.boss.rot = 0;
      sim.scaleMobs(['frostlaterne', 'frostlaterne']).forEach((k, i) => sim.spawn(k, C.x + (i ? 7 : -7), C.z - 8, { camp: 'boss', home: { x: C.x, z: C.z } }));
    }
    // ---- Gefahren und Wohltaten (alle 0,5 s)
    S.tick -= dt;
    const tick = S.tick <= 0; if (tick) S.tick = 0.5;
    // Dünnes Eis: bricht nach kurzem Stehen; offenes Wasser kühlt aus und bremst
    L.thin.forEach((t, i) => {
      const q = S.thin[i], on = players.filter(p => Math.hypot(p.head.x - t.x, p.head.z - t.z) < t.r);
      if (q.st === 0) { if (on.length) { q.t += dt; if (q.t > 0.7) { q.st = 1; sim.io.emit({ t: 'obj', k: 'eisbruch', i }); for (const p of on) { sim.hurtPlayer(p, 10, 'Eiswasser', { slow: 2.5 }); sim.io.sendTo(p.id, { t: 'hint', m: 'Das Eis bricht! Raus aus dem eiskalten Wasser!' }); } } } else q.t = Math.max(0, q.t - dt); }
      else if (tick) for (const p of on) sim.hurtPlayer(p, 5, 'Eiswasser', { slow: 1.2 });
    });
    // Eisgeysire: brodeln (Warnung), dann Frostsäule
    const nearAny = (x, z, d) => players.some(p => Math.hypot(p.head.x - x, p.head.z - z) < d);
    L.geysers.forEach((g, i) => {
      const q = S.gey[i]; if (!nearAny(g.x, g.z, 45)) return; q.t -= dt;
      if (q.st === 0 && q.t <= 1.2) { q.st = 1; sim.io.emit({ t: 'obj', k: 'geysir', i, st: 1 }); }
      if (q.st === 1 && q.t <= 0) { q.st = 0; q.t = g.per; sim.io.emit({ t: 'obj', k: 'geysir', i, st: 2 }); for (const p of sim.alive()) if (Math.hypot(p.head.x - g.x, p.head.z - g.z) < 1.5) sim.hurtPlayer(p, 14, 'Eisgeysir', { slow: 2 }); }
    });
    // Eiszapfen in der Höhle: zittern, wenn jemand darunter ist, und fallen kurz darauf
    (L.drops || []).forEach((d, i) => {
      const q = S.drops[i]; if (q.st >= 3) return;
      if (q.st === 0) { if (players.some(p => Math.hypot(p.head.x - d.x, p.head.z - d.z) < 2.4)) { q.st = 1; q.t = 0; sim.io.emit({ t: 'obj', k: 'zapfen', i, st: 1 }); } return; }
      q.t += dt;
      if (q.st === 1 && q.t > 0.9) { q.st = 2; q.t = 0; sim.io.emit({ t: 'obj', k: 'zapfen', i, st: 2 }); }
      else if (q.st === 2 && q.t > 0.42) { q.st = 3; for (const p of sim.alive()) if (Math.hypot(p.head.x - d.x, p.head.z - d.z) < 1.4) sim.hurtPlayer(p, 18, 'Eiszapfen'); }
    });
    // Heiße Quellen und Lagerfeuer wärmen und heilen
    if (tick) for (const p of players) {
      if (L.springs.some(q => Math.hypot(p.head.x - q.x, p.head.z - q.z) < q.r)) sim.io.sendTo(p.id, { t: 'heal', a: 5, quiet: 1 });
      else if (L.fires.some(f => Math.hypot(p.head.x - f.x, p.head.z - f.z) < f.r)) sim.io.sendTo(p.id, { t: 'heal', a: 3, quiet: 1 });
    }
    // Portal nach Hause
    if (sim.bossState === 'dead') for (const p of players) if (Math.hypot(p.head.x - L.exit.x, p.head.z - L.exit.z) < 1.6) sim.finish(true);
  },

  // Gelegentlich streift ein Rudel heran
  roam(sim, dt, players) {
    sim.roamT -= dt;
    if (sim.roamT > 0 || !players.length) return;
    sim.roamT = (60 + sim.rng() * 30) / sim.diff.spawn;
    if (sim.bossState === 'fight' || sim.enemies.filter(e => e.st >= 1 && e.st <= 4).length > 2) return;
    const pl = players[Math.floor(sim.rng() * players.length)], C = sim.L.castle;
    if (Math.hypot(pl.head.x - C.x, pl.head.z - C.z) < C.P + 4) return;
    for (let tries = 0; tries < 12; tries++) {
      const a = sim.rng() * 6.28, x = pl.head.x + Math.cos(a) * 30, z = pl.head.z + Math.sin(a) * 30;
      if (Math.hypot(x, z) > sim.L.R - 14 || !sim.L.walk(x, z) || !sim.col.blocked(pl.head.x, pl.head.z, x, z, 0.3)) continue;
      for (const k of sim.scaleMobs(sim.rng() < 0.6 ? ['frostwolf', 'frostwolf'] : ['schneegeist', 'schneegeist', 'schneegeist'])) { const e = sim.spawn(k, x + sim.rng() * 3, z + sim.rng() * 3, {}); e.st = 1; e.target = pl; e.tgtT = 4; }
      sim.io.emit({ t: 'fx', k: 'howl', x: r2(x), z: r2(z) });
      return;
    }
  },

  onBossDead(sim, e, y) {
    const L = sim.L;
    sim.spawnPickup('trank', e.x, y, e.z, {}); sim.spawnPickup('trank', e.x, y, e.z, {});
    sim.spawnPickup('muenzen', e.x, y, e.z, { v: Math.round(80 * sim.diff.coins) });
    sim.io.emit({ t: 'ann', l: [`${e.def.name.split(',')[0]} ist besiegt!`, { t: 'Die Truhe am Thron ist entsiegelt. Das Portal in der Hofmitte führt weiter', c: '#bfe8ff' }], d: 7 });
    sim.io.emit({ t: 'obj', k: 'unlock', id: L.bossChest.id });
    sim.io.emit({ t: 'obj', k: 'f3portal' });
  },

  chestLocked(sim, c) { return c.id === sim.L.bossChest.id && sim.bossState !== 'dead' ? 'Die Truhe ist versiegelt. Besiege zuerst Hrimgar.' : null; },
};

// ================================================================ Kreaturen
// Eisig umfärben: Körper nach Helligkeit auf Weiß-Blau, leuchtende Runen und Augen auf Eisblau
function iceRecolor(key, lo = [0.28, 0.4, 0.62], hi = [0.95, 0.98, 1.0], keep = 0.12) {
  const c = creatures[key]; if (!c) return;
  const done = new Map();
  const remap = (tex, glow) => {
    if (!tex?.image) return tex; if (done.has(tex)) return done.get(tex);
    try {
      const im = tex.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data;
      for (let i = 0; i < a.length; i += 4) { const r = a[i] / 255, gg = a[i + 1] / 255, b = a[i + 2] / 255, l = r * 0.3 + gg * 0.55 + b * 0.15;
        if (glow) { const m = Math.max(r, gg, b); a[i] = 255 * m * 0.42; a[i + 1] = 255 * m * 0.9; a[i + 2] = 255 * m; continue; }
        const k = Math.pow(l, 0.8); for (let j = 0; j < 3; j++) a[i + j] = 255 * ((lo[j] + (hi[j] - lo[j]) * k) * (1 - keep) + [r, gg, b][j] * keep); }
      g.putImageData(d, 0, 0);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = tex.colorSpace; t.flipY = tex.flipY; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.anisotropy = 4; done.set(tex, t); return t;
    } catch (e) { return tex; }
  };
  c.scene.traverse(o => { if (!o.isMesh) return; const m = o.material.clone(); m.map = remap(m.map, false); if (m.emissiveMap) m.emissiveMap = remap(m.emissiveMap, true); o.material = m; });
}
// Polarfuchs: das Fuchsmodell in Weiß
// (die Farbteile des Fuchses sind beim Laden zu Farben je Ecke verschmolzen: helle Teile werden weiß, Augen und Nase bleiben dunkel)
function arcticFox() { const c = creatures.polarfuchs; if (!c) return; c.scene.traverse(o => { if (!o.isMesh) return; const A = o.geometry.attributes.color;
  if (!A) { const m = o.material.clone(); m.color.lerp(new THREE.Color(0xeef4ff), 0.85); o.material = m; return; }
  o.geometry = o.geometry.clone(); const C = o.geometry.attributes.color; for (let i = 0; i < C.count; i++) { const l = C.getX(i) * 0.3 + C.getY(i) * 0.55 + C.getZ(i) * 0.15; if (l < 0.1) continue; C.setXYZ(i, 0.84 + 0.12 * l, 0.89 + 0.09 * l, 0.97); } C.needsUpdate = true; }); }

// Hrimgar, der Frostkoloss: im Code gebaut – schwebender Riese aus Eisblöcken mit leuchtendem Kern, Krone aus Eisspitzen
// und Fäusten aus Eis; darunter kreisen Eissplitter. Animationen (Idle, Move, Attack, Cast) als Schlüsselbilder.
function makeKoloss() {
  const root = new THREE.Group(); root.name = 'Koloss';
  const ice = new THREE.MeshLambertMaterial({ color: 0xa8daf4, emissive: 0x16405e, flatShading: true }), dark = new THREE.MeshLambertMaterial({ color: 0x4e80b4, emissive: 0x0c2440, flatShading: true }), core = new THREE.MeshLambertMaterial({ color: 0xe8fcff, emissive: 0x7aeeff });
  const prism = (w, h, m) => { const g = new THREE.CylinderGeometry(w * 0.85, w, h, 6); return new THREE.Mesh(g, m); };
  const grp = (name, parent, x, y, z) => { const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); parent.add(g); return g; };
  const body = grp('Body', root, 0, 2.5, 0);
  // Rumpf: Kern, Brustplatten, Rücken, Hüftblock
  const c0 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), core); c0.name = 'Core'; c0.position.set(0, 0.45, 0.25); body.add(c0);
  for (const [x, y, z, sx, sy, sz, rz] of [[-0.6, 0.6, 0.4, 0.8, 1.2, 0.5, 0.25], [0.6, 0.6, 0.4, 0.8, 1.2, 0.5, -0.25], [0, 1.15, 0.2, 1.8, 0.6, 0.9, 0], [0, 0.4, -0.35, 1.6, 1.6, 0.8, 0], [0, -0.4, 0.05, 1.1, 0.7, 0.9, 0]]) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), x === 0 && y > 1 ? dark : ice); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.z = rz; body.add(m); }
  for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45, sp = prism(0.14, 0.9 + (k % 2) * 0.4, ice); sp.position.set(Math.sin(a) * 0.8, 1.5, -0.4 + Math.cos(a) * 0.1); sp.rotation.set(-0.5, 0, a * 0.7); body.add(sp); }   // Eisdornen auf dem Rücken
  // Kopf mit Krone und Augen
  const head = grp('Head', body, 0, 1.75, 0.15);
  const hb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), ice); hb.scale.set(1, 0.9, 1); head.add(hb);
  for (let k = 0; k < 5; k++) { const a = -1 + k * 0.5, sp = prism(0.08, 0.55 + (k === 2 ? 0.35 : 0), dark); sp.position.set(Math.sin(a) * 0.38, 0.5 + (k === 2 ? 0.15 : 0), Math.cos(a) * 0.12 - 0.05); sp.rotation.z = -a * 0.5; head.add(sp); }
  for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), core); e.position.set(sd * 0.18, 0.04, 0.42); head.add(e); }
  // Arme: Schulter, Oberarm, Unterarm mit Faust
  for (const sd of [-1, 1]) {
    const arm = grp(sd < 0 ? 'ArmL' : 'ArmR', body, sd * 1.35, 1.1, 0);
    const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), dark); arm.add(sh);
    for (let k = 0; k < 3; k++) { const sp = prism(0.07, 0.5, ice); sp.position.set(sd * (0.25 + k * 0.08), 0.45, -0.1 + k * 0.12); sp.rotation.z = -sd * 0.4; arm.add(sp); }
    const up = prism(0.3, 1.2, ice); up.position.set(sd * 0.1, -0.75, 0); arm.add(up);
    const fore = grp(sd < 0 ? 'ForeL' : 'ForeR', arm, sd * 0.1, -1.35, 0);
    const fa = prism(0.42, 1.2, ice); fa.position.y = -0.55; fore.add(fa);
    const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), dark); fist.position.y = -1.3; fore.add(fist);
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283, sp = prism(0.06, 0.45, ice); sp.position.set(Math.cos(a) * 0.45, -1.3, Math.sin(a) * 0.45); sp.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); fore.add(sp); }
  }
  // Schwebender Unterleib: Kegel aus Eis und kreisende Splitter
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.6, 6).rotateX(Math.PI), ice); tail.position.y = -1.3; body.add(tail);
  const ring = grp('Ring', root, 0, 0.9, 0);
  for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, m = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 + (k % 3) * 0.06, 0), k % 2 ? ice : core); m.position.set(Math.cos(a) * 1.5, Math.sin(k * 1.7) * 0.25, Math.sin(a) * 1.5); m.scale.y = 1.8; ring.add(m); }
  // Schlüsselbilder
  const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)).toArray();
  const qt = (name, times, eul) => new THREE.QuaternionKeyframeTrack(name + '.quaternion', times, eul.flatMap(e => Q(...e)));
  const vt = (name, times, vals) => new THREE.VectorKeyframeTrack(name + '.position', times, vals.flat());
  const ringSpin = (dur) => qt('Ring', [0, dur / 4, dur / 2, dur * 3 / 4, dur], [[0, 0, 0], [0, Math.PI / 2, 0], [0, Math.PI, 0], [0, Math.PI * 1.5, 0], [0, Math.PI * 2, 0]]);
  const clips = {
    Idle: new THREE.AnimationClip('Idle', 2.4, [vt('Body', [0, 1.2, 2.4], [[0, 2.5, 0], [0, 2.7, 0], [0, 2.5, 0]]), qt('ArmL', [0, 1.2, 2.4], [[0, 0, -0.08], [0.1, 0, -0.16], [0, 0, -0.08]]), qt('ArmR', [0, 1.2, 2.4], [[0, 0, 0.08], [0.1, 0, 0.16], [0, 0, 0.08]]), qt('Head', [0, 1.2, 2.4], [[0.05, -0.15, 0], [0, 0.15, 0], [0.05, -0.15, 0]]), ringSpin(2.4)]),
    Move: new THREE.AnimationClip('Move', 1.2, [vt('Body', [0, 0.3, 0.6, 0.9, 1.2], [[0, 2.45, 0], [0, 2.65, 0], [0, 2.45, 0], [0, 2.65, 0], [0, 2.45, 0]]), qt('Body', [0, 1.2], [[0.22, 0, 0], [0.22, 0, 0]]), qt('ArmL', [0, 0.6, 1.2], [[0.6, 0, -0.1], [-0.5, 0, -0.1], [0.6, 0, -0.1]]), qt('ArmR', [0, 0.6, 1.2], [[-0.5, 0, 0.1], [0.6, 0, 0.1], [-0.5, 0, 0.1]]), ringSpin(1.2)]),
    Attack: new THREE.AnimationClip('Attack', 1.2, [qt('ArmL', [0, 0.5, 0.75, 1.2], [[0, 0, -0.1], [-2.6, 0, -0.3], [0.7, 0, -0.05], [0, 0, -0.1]]), qt('ArmR', [0, 0.5, 0.75, 1.2], [[0, 0, 0.1], [-2.6, 0, 0.3], [0.7, 0, 0.05], [0, 0, 0.1]]), qt('ForeL', [0, 0.5, 0.75, 1.2], [[0, 0, 0], [-0.6, 0, 0], [0, 0, 0], [0, 0, 0]]), qt('ForeR', [0, 0.5, 0.75, 1.2], [[0, 0, 0], [-0.6, 0, 0], [0, 0, 0], [0, 0, 0]]), vt('Body', [0, 0.5, 0.75, 1.2], [[0, 2.5, 0], [0, 2.85, 0], [0, 2.05, 0], [0, 2.5, 0]]), qt('Body', [0, 0.5, 0.75, 1.2], [[0, 0, 0], [-0.2, 0, 0], [0.35, 0, 0], [0, 0, 0]]), ringSpin(1.2)]),
    Cast: new THREE.AnimationClip('Cast', 1.4, [qt('ArmL', [0, 0.6, 1.0, 1.4], [[0, 0, -0.1], [-0.4, 0, -1.5], [-0.4, 0, -1.5], [0, 0, -0.1]]), qt('ArmR', [0, 0.6, 1.0, 1.4], [[0, 0, 0.1], [-0.4, 0, 1.5], [-0.4, 0, 1.5], [0, 0, 0.1]]), qt('Head', [0, 0.6, 1.0, 1.4], [[0, 0, 0], [-0.45, 0, 0], [-0.45, 0, 0], [0, 0, 0]]), vt('Body', [0, 0.6, 1.0, 1.4], [[0, 2.5, 0], [0, 3.0, 0], [0, 3.0, 0], [0, 2.5, 0]]), new THREE.VectorKeyframeTrack('Core.scale', [0, 0.6, 0.8, 1.0, 1.4], [1, 1, 1, 1.6, 1.6, 1.6, 1.2, 1.2, 1.2, 1.6, 1.6, 1.6, 1, 1, 1]), ringSpin(0.7)]),
  };
  root.traverse(o => { if (o.isMesh) o.castShadow = false; });
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  return { scene: root, clips, box };
}

// ================================================================ Anbindung
export const meta = { id: 3, ambient: 'frost' };

export function register() {
  registerEnemies({
    frostwolf: { name: 'Frostwolf', hp: 66, speed: 4.5, walk: 1.3, radius: 0.6, hc: 0.7, dmg: 12, ai: 'lunge', aggro: 19, range: 1.7, windup: 0.45 },
    schneegeist: { name: 'Schneegeist', hp: 30, speed: 4.3, walk: 1.6, radius: 0.45, hc: 0.85, dmg: 8, ai: 'flyer', aggro: 17, fly: 1.4, windup: 0.4 },
    frostlaterne: { name: 'Frostlaterne', hp: 52, speed: 2.5, walk: 0.9, radius: 0.45, hc: 1.0, dmg: 11, ai: lanternAI, aggro: 17, range: 12, windup: 0.75 },
    frostritter: { name: 'Frostritter', hp: 112, speed: 2.9, walk: 1.0, radius: 0.55, hc: 1.0, dmg: 16, ai: 'chaser', aggro: 14, range: 1.9, windup: 0.6 },
    eisskorpion: { name: 'Eisskorpion', hp: 56, speed: 3.3, walk: 1.0, radius: 0.6, hc: 0.5, dmg: 11, ai: 'pounce', aggro: 13, range: 1.6, windup: 0.45 },
    frostriese: { name: 'Frostriese', hp: 430, speed: 2.7, walk: 1.0, radius: 1.1, hc: 2.0, dmg: 22, ai: rieseAI, aggro: 18 },
    polarfuchs: { name: 'Polarfuchs', hp: 15, speed: 6.5, walk: 1.2, radius: 0.35, hc: 0.4, ai: 'critter' },
    koloss: { name: BOSS, hp: 1900, speed: 3.0, walk: 1.1, radius: 1.6, hc: 2.6, dmg: 23, ai: bossAI, aggro: 24, boss: true },
  });
  registerProj({ eissplitter: { r: 0.16, enemy: true } });
  registerLooks({
    frostwolf: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 1.3, runSpeed: 1.7 },
    schneegeist: { s: 0.9, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 1.6 },
    frostlaterne: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 2.0 },
    frostritter: { s: 0.95, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 2.0 },
    eisskorpion: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 1.45, runSpeed: 1.5 },
    frostriese: { s: 0.62, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 3.1 },
    polarfuchs: { s: 0.2, idle: 'Idle', walk: 'Walk', run: 'Gallop', attack: 'Attack', death: 'Death', bar: 0.7 },
    koloss: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, attacks: ['Attack', 'Attack', 'Cast', 'Cast', 'Cast'], bar: 0, bossBar: 6.2 },
  });
  registerProjLooks({ eissplitter: [0xbff4ff, 0.7, 2] });
  // Ansage eines Eisangriffs: blauer Ring am Boden
  registerFx('f3ring', (view, ev) => {
    const y = view.L.heightAt(ev.x, ev.z) + 0.08;
    const ring = new THREE.Mesh(new THREE.RingGeometry(ev.r - 0.2, ev.r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const disc = new THREE.Mesh(new THREE.CircleGeometry(ev.r, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4ab8ff, transparent: true, opacity: 0.18, depthWrite: false, fog: false })); ring.add(disc);
    ring.position.set(ev.x, y, ev.z); ring.renderOrder = 2;
    view.ctx.beams.mesh(ring, ev.d, (o, k) => { o.material.opacity = 0.5 + 0.4 * Math.sin(k * ev.d * 18) ** 2; disc.material.opacity = 0.1 + 0.25 * k; disc.scale.setScalar(Math.max(0.01, k)); });
  });
  // Eisspieße brechen aus dem Boden und vergehen wieder
  const spikeGeo = new THREE.ConeGeometry(0.22, 1.6, 5).translate(0, 0.8, 0);
  registerFx('f3spikes', (view, ev) => {
    const { fx, beams } = view.ctx, y = view.L.heightAt(ev.x, ev.z), g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: 0xbfeaff, emissive: 0x3a8ab8, flatShading: true, transparent: true, opacity: 1 });
    const n = Math.round(6 + ev.r * 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * ev.r * 0.9, m = new THREE.Mesh(spikeGeo, mat); m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); m.rotation.set((Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.6); m.scale.set(1, 0.6 + Math.random() * 0.9, 1); g.add(m); }
    g.position.set(ev.x, y - 0.1, ev.z); fx.emit(V(ev.x, y + 0.5, ev.z), 40, 0xd8f4ff, { speed: 4, life: 0.7, gravity: 6, spread: 1 });
    beams.mesh(g, 1.6, (o, k) => { const rise = Math.min(1, k * 8); o.scale.set(1, rise, 1); mat.opacity = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1; });
    sfx('frost'); if (view.near(V(ev.x, y, ev.z), ev.r + 5)) view.ctx.shake(0.25);
  });
  // Eiszapfen stürzt herab (Eissturm des Bosses)
  registerFx('f3fall', (view, ev) => {
    const y = view.L.heightAt(ev.x, ev.z), m = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.2, 6).rotateX(Math.PI), new THREE.MeshLambertMaterial({ color: 0xcff2ff, emissive: 0x2a6a90, flatShading: true }));
    view.ctx.beams.mesh(m, ev.d, (o, k) => { o.position.set(ev.x, y + 1.1 + (1 - k * k) * 26, ev.z); });
  });
  // Ansage des Frostatems: blauer Keil am Boden
  registerFx('f3wedge', (view, ev) => {
    const y = view.L.heightAt(ev.x, ev.z) + 0.06;
    const wedge = new THREE.Mesh(new THREE.CircleGeometry(ev.range, 20, Math.PI / 2 - ev.half, ev.half * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5ac8ff, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    wedge.position.set(ev.x, y, ev.z); wedge.rotation.y = ev.a + Math.PI; wedge.renderOrder = 2;
    view.ctx.beams.mesh(wedge, ev.d + 1.7, (o, k) => { const t = k * (ev.d + 1.7); o.material.opacity = t < ev.d ? 0.16 + 0.22 * Math.sin(t * 22) ** 2 : 0.2 * (1 - (t - ev.d) / 1.7); });
    sfx('slamWarn');
  });
}

const FILES = { frostwolf: 'BriarWolf', schneegeist: 'GroveSpirit', frostlaterne: 'LanternWraith', frostritter: 'CryptKnight', eisskorpion: 'AmethystScorpion', frostriese: 'ForestGiant', polarfuchs: 'fox' };
export async function load({ loadCreature, loadKit }) {
  await Promise.all([lib.EL_Kristall ? null : loadKit('assets/erzlicht.glb'), lib.GK_Siegel ? null : loadKit('assets/glutkrone.glb'), ...Object.entries(FILES).map(([k, f]) => loadCreature(k, `assets/creatures/${f}.glb`))]);
  for (const k of ['frostwolf', 'schneegeist', 'frostlaterne', 'frostritter', 'eisskorpion']) iceRecolor(k);
  iceRecolor('frostriese', [0.36, 0.48, 0.66], [0.97, 0.99, 1.0], 0.1); arcticFox();
  creatures.koloss = makeKoloss();
}

export function build(scene, Q, seed) {
  const layout = makeLayout3(seed);
  layout.script = script3;
  layout.keyHint = 'Das Schlosstor ist von drei Frostsiegeln versiegelt';
  layout.sealsBroken = 0;
  // Zieltext für die Zauberliste. s = { key, boss }
  layout.goal = (s) => s.boss === 'dead' ? 'Ziel: Plündere die Truhe am Thron und tritt durch das Portal in der Hofmitte' : s.boss === 'fight' ? 'Ziel: Besiege Hrimgar, den Frostkoloss' : layout.sealsBroken >= layout.seals.length ? 'Ziel: Das Tor ist offen – betritt den Hof des Frostschlosses im Norden' : `Ziel: Brich die Frostsiegel im Tal (${layout.sealsBroken}/${layout.seals.length}) – folge den Lichtkreisen`;
  const world = buildWorld3(layout, scene, Q);
  const onObj0 = world.onObj; world.onObj = (ev) => { if (ev.k === 'siegel' && ev.st === 2) layout.sealsBroken = Math.max(layout.sealsBroken, ev.n || 0); if (ev.k === 'frosttor') layout.sealsBroken = layout.seals.length; onObj0(ev); };
  const reset0 = world.reset; world.reset = () => { layout.sealsBroken = 0; layout.gateCol.off = false; reset0(); };
  return { layout, world };
}
