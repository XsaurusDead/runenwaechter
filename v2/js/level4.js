// Ebene 4 – Die versunkene Wüste: Gegner, Boss-KI, Ablauf und Anbindung (Form siehe levels.js).
// In drei kleineren Pyramiden ruht je ein Sonnenstein. Wer ihn berührt, weckt die Wächter der Gruft; bleibt man beim Altar,
// lädt sich der Stein auf und schickt einen Lichtstrahl durch die Spitze der Pyramide. Sind alle drei erweckt, öffnet sich das
// Tor der großen Pyramide. In ihrer Halle wartet Kheret, der Skarabäuskönig. Ist er besiegt, bricht der Boden der Halle ein:
// unten glüht das rote Portal – wer hineinspringt, stürzt in den Höllenschlund (Ebene 5).
// Unterwegs: Treibsand, Pfeilfallen im Gang der großen Pyramide, Hinterhalte aus dem Sand, Schakalrudel; die Oase und das
// Lagerfeuer der Karawane heilen. Gegner und Boss sind vorerst umgefärbte Modelle anderer Ebenen (Platzhalter).
import * as THREE from 'three';
import { registerEnemies, registerProj } from './sim.js';
import { registerLooks, registerProjLooks, registerFx } from './view.js';
import { creatures, lib } from './assets.js';
import { sfx } from './audio.js';
import { makeLayout4 } from './layout4.js';
import { buildWorld4 } from './world4.js';

const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const BOSS = 'Kheret, der Skarabäuskönig';

// ================================================================ Gegner
// Geschoss im Bogen auf T (Giftspucke der Kobra und des Bosses)
function lob(sim, e, T, kind, off, T2, dmg, height, o = {}) {
  const ox = e.x + Math.sin(e.rot) * 0.6, oz = e.z + Math.cos(e.rot) * 0.6, oy = e.y + height, c = Math.cos(off), s = Math.sin(off);
  const dx = T.head.x - ox, dz = T.head.z - oz, tx = ox + dx * c - dz * s, tz = oz + dx * s + dz * c, ty = sim.H(tx, tz) + 0.6;
  sim.shoot(kind, ox, oy, oz, (tx - ox) / T2, (ty - oy) / T2 + 0.5 * 9.8 * T2, (tz - oz) / T2, { dmg, src: e.def.name, life: 3, ...o });
}
// Gerades Geschoss auf die Brust von T (Fluch des Grabgeists)
function bolt(sim, e, T, kind, speed, dmg, height, o = {}) {
  const ox = e.x + Math.sin(e.rot) * 0.5, oz = e.z + Math.cos(e.rot) * 0.5, oy = e.y + height; let dx = T.head.x - ox, dy = T.head.y - 0.3 - oy, dz = T.head.z - oz; const l = Math.hypot(dx, dy, dz) || 1;
  sim.shoot(kind, ox, oy, oz, dx / l * speed, dy / l * speed, dz / l * speed, { dmg, src: e.def.name, life: 3.5, ...o });
}
// Fernkämpfer: hält Abstand, schießt, weicht seitlich aus
function rangedAI(kind) {
  return (sim, e, T, d, ux, uz, dt, sp) => {
    const def = e.def; sim.face(e, T.head.x, T.head.z, dt);
    if (e.cool <= 0 && d < def.range + 2 && !sim.col.blocked(e.x, e.z, T.head.x, T.head.z, 0.2)) sim.setWind(e, def.windup, () => { if (kind === 'w4gift') lob(sim, e, T, kind, 0, Math.max(0.7, d / 12), def.dmg, 1.0, { slow: 0.8 }); else bolt(sim, e, T, kind, 11, def.dmg, 1.5, { slow: 0.6 }); e.cool = 2.2 + sim.rng() * 1.2; });
    else if (d > 10) sim.move(e, ux, uz, sp, dt, 1); else if (d < 5) sim.move(e, -ux, -uz, sp, dt, 0);
    else { e.strafe ??= sim.rng() < 0.5 ? 1 : -1; if (sim.rng() < dt * 0.3) e.strafe *= -1; sim.move(e, -uz * e.strafe, ux * e.strafe, sp * 0.5, dt, 0); }
  };
}
// Warnkreis, dann Schaden in der Fläche (Sand bricht hervor, Sand fällt von der Decke)
function blast(sim, x, z, r, delay, dmg, src, kind = 'f4sand') {
  sim.io.emit({ t: 'fx', k: 'f4ring', x: r2(x), z: r2(z), r, d: delay });
  sim.later(delay, () => { if (sim.done || sim.over) return; for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < r) sim.hurtPlayer(p, dmg, src, { slow: 1.2 }); sim.io.emit({ t: 'fx', k: kind, x: r2(x), z: r2(z), r }); });
}
// Sandgolem (Elite am dritten Sonnenstein): Faustschlag, stampft Sand aus dem Boden
function golemAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def; sim.face(e, T.head.x, T.head.z, dt, 5); e.stompT = (e.stompT ?? 4) - dt;
  if (d < 3.2 && e.cool <= 0) sim.setWind(e, 0.7, () => { sim.melee(e, 3.4); e.cool = 1.5; sim.io.emit({ t: 'fx', k: 'thud', x: r2(e.x + Math.sin(e.rot) * 2), z: r2(e.z + Math.cos(e.rot) * 2), r: 1.6 }); });
  else if (e.stompT <= 0 && d < 10) { e.stompT = 6.5 + sim.rng() * 2; sim.setWind(e, 0.9, () => { blast(sim, e.x, e.z, 5.2, 0.7, def.dmg * 0.8, def.name); sim.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: 3 }); }); }
  else if (d > 2.6) sim.move(e, ux, uz, sp, dt, d > 6 ? 1 : 0);
}
// Zufälliger Punkt in der Halle der großen Pyramide (nicht im Loch)
function inHall(sim, x, z, spread) {
  const G = sim.L.great;
  for (let i = 0; i < 10; i++) { const a = sim.rng() * 6.283, d = Math.sqrt(sim.rng()) * spread, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, [lx, lz] = G.toL(px, pz); if (Math.abs(lx) < G.hi - 1.5 && Math.abs(lz) < G.hi - 1.5) return [px, pz]; }
  return [G.x, G.z + 6];
}

// Endboss der Ebene. Angriffe (atk): 0 Scherenhieb, 1 Eingraben und Hervorbrechen, 2 Giftsalve, 3 Sandwirbel, 4 Skarabäenschwarm
function bossAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def, players = sim.alive(), G = sim.L.great;
  if (e.burrow) return;   // eingegraben: unsichtbar unter dem Sand
  sim.face(e, T.head.x, T.head.z, dt, 4);
  for (const k of ['digT', 'spitT', 'stormT', 'swarmT', 'rainT']) e[k] = (e[k] ?? { digT: 6, spitT: 3, stormT: 9, swarmT: 12, rainT: 7 }[k]) - dt; e.gcd = (e.gcd ?? 0) - dt;
  const frac = e.hp / e.maxHp, phase = frac < 0.33 ? 2 : frac < 0.66 ? 1 : 0;
  if (phase > (e.phase || 0)) {
    e.phase = phase; e.atk = 3; e.gcd = 1.5;
    sim.io.emit({ t: 'fx', k: 'roar', x: r2(e.x), y: r2(e.y + 3), z: r2(e.z) });
    sim.io.emit({ t: 'ann', l: [phase === 1 ? 'Die Decke der Halle bröckelt!' : 'Kheret ruft die Toten!', { t: phase === 1 ? 'Sand stürzt von oben – achtet auf die Kreise' : 'Mumien steigen aus den Sarkophagen', c: '#ffd890' }], d: 3.2 });
    sim.setWind(e, 1.2, () => { const mobs = sim.scaleMobs(phase === 1 ? ['skarabaeus_klein', 'skarabaeus_klein', 'skarabaeus_klein'] : ['mumie', 'mumie', 'grabgeist']);
      mobs.forEach((k, i) => { const [x, z] = inHall(sim, G.x, G.z, G.hi - 3), w = sim.spawn(k, x, z, { camp: 'boss', home: { x: G.x, z: G.z } }); w.st = 1; w.target = T; sim.io.emit({ t: 'fx', k: 'f4sand', x: r2(w.x), z: r2(w.z), r: 1.4 }); }); });
    return;
  }
  // Sand rieselt von der Decke (ab Phase 2)
  if (phase >= 1 && e.rainT <= 0) { e.rainT = 6 - phase; for (let i = 0; i < 2 + phase * 2; i++) { const tp = players[i % Math.max(1, players.length)] || T, [x, z] = i < players.length ? [tp.head.x, tp.head.z] : inHall(sim, tp.head.x, tp.head.z, 8); blast(sim, x, z, 2.3, 1.2 + i * 0.25, def.dmg * 0.8, 'Fallender Sand', 'f4fall'); } }
  if (e.gcd > 0) { if (d > 3.6) sim.move(e, ux, uz, sp * 0.8, dt, 0); return; }
  if (d < 4.4 && e.cool <= 0) {
    e.atk = 0; e.gcd = 0.6;
    sim.setWind(e, 0.65, () => { for (const p of players) { const px = p.head.x - e.x, pz = p.head.z - e.z; if (Math.hypot(px, pz) < 5 && (px * Math.sin(e.rot) + pz * Math.cos(e.rot)) > 0.2) sim.hurtPlayer(p, def.dmg, BOSS, { melee: true }); }
      sim.io.emit({ t: 'fx', k: 'swing', x: r2(e.x + Math.sin(e.rot) * 2.6), y: r2(e.y + 1.4), z: r2(e.z + Math.cos(e.rot) * 2.6) }); e.cool = 1.2; });
  } else if (e.digT <= 0 && d > 5) {
    // Eingraben, unter einem Spieler wieder hervorbrechen
    e.atk = 1; e.digT = 8 - phase * 1.5; e.gcd = 1.0;
    sim.setWind(e, 0.6, () => { e.burrow = true; e.jump = -4; sim.io.emit({ t: 'fx', k: 'f4sand', x: r2(e.x), z: r2(e.z), r: 3 });
      const tx = T.head.x, tz = T.head.z; blast(sim, tx, tz, 4.2, 1.5, def.dmg * 1.1, BOSS, 'f4ausbruch');
      sim.later(1.5, () => { if (e.st === 5) return; const [lx, lz] = G.toL(tx, tz), ok = !sim.L.holeOpen && Math.abs(lx) < G.hi - 2 && Math.abs(lz) < G.hi - 2; e.x = ok ? tx : G.x; e.z = ok ? tz : G.z + 8; e.burrow = false; e.jump = 0; e.cool = 0.8; }); });
  } else if (d > 4 && e.spitT <= 0) {
    e.atk = 2; e.spitT = 4.2 - phase * 0.5; e.gcd = 1.0;
    sim.setWind(e, 0.7, () => { const n = 5 + phase * 2; for (let i = 0; i < n; i++) lob(sim, e, T, 'w4gift', (i - (n - 1) / 2) * 0.16, 0.95 + sim.rng() * 0.3, def.dmg * 0.5, 2.2, { slow: 0.8 }); });
  } else if (e.stormT <= 0) {
    // Sandwirbel um die Spieler: bremsen und schleifen
    e.atk = 3; e.stormT = 10 - phase * 2; e.gcd = 1.2;
    sim.setWind(e, 0.9, () => { for (const p of players) { const x = p.head.x, z = p.head.z; sim.io.emit({ t: 'fx', k: 'f4wirbel', x: r2(x), z: r2(z), r: 3, d: 4 }); let n = 0; const tick = () => { if (sim.done || sim.over || ++n > 8) return; for (const q of sim.alive()) if (Math.hypot(q.head.x - x, q.head.z - z) < 3) sim.hurtPlayer(q, def.dmg * 0.14, 'Sandwirbel', { slow: 1.0 }); sim.later(0.5, tick); }; sim.later(0.4, tick); } });
  } else if (e.swarmT <= 0) {
    e.atk = 4; e.swarmT = 14; e.gcd = 1.2;
    sim.setWind(e, 0.8, () => sim.scaleMobs(['skarabaeus_klein', 'skarabaeus_klein', 'skarabaeus_klein']).forEach((k, i) => { const a = e.rot + (i - 1) * 0.9, w = sim.spawn(k, e.x + Math.sin(a) * 3, e.z + Math.cos(a) * 3, { camp: 'boss', home: { x: G.x, z: G.z } }); w.st = 1; w.target = T; sim.io.emit({ t: 'fx', k: 'f4sand', x: r2(w.x), z: r2(w.z), r: 1 }); }));
  } else if (d > 3.6) sim.move(e, ux, uz, sp * (d > 8 ? 1 : 0.7), dt, d > 8 ? 1 : 0);
}

// ================================================================ Ablauf der Ebene
const RELIC_TIME = 16;
export const script4 = {
  start(sim) {
    const L = sim.L;
    sim.w4 = { relics: L.relics.map(() => ({ st: 0, p: 0, wave: 0, sendT: 0 })), claimed: 0, quick: {}, plates: L.plates.map(() => ({ cd: 0 })), fall: {}, tick: 0, hintT: {} };
    const first = sim.rollScroll(1);
    if (first) sim.spawnPickup('rolle', L.start.x - Math.sin(L.start.yaw) * 3, L.heightAt(L.start.x, L.start.z) + 1.1, L.start.z - Math.cos(L.start.yaw) * 3, { ...first, still: true });
    sim.io.emit({ t: 'ann', l: [L.name + (L.variantName ? ' · ' + L.variantName : ''), { t: 'Erwecke die drei Sonnensteine in den Pyramiden', c: '#ffd890' }, { t: 'Sie öffnen das Tor der großen Pyramide im Norden', c: '#e8d0b0' }], d: 7 });
  },

  update(sim, dt, players) {
    const L = sim.L, S = sim.w4, G = L.great;
    this.roam(sim, dt, players);
    // Hinterhalte aus dem Sand
    for (const a of L.ambush || []) {
      if (sim.camps[a.id]) continue;
      const pl = players.find(p => Math.hypot(p.head.x - a.x, p.head.z - a.z) < a.r); if (!pl) continue;
      sim.camps[a.id] = 1;
      sim.scaleMobs(a.mobs).forEach((k, i) => { const ang = i * 2.4 + sim.rng() * 1.5, e = sim.spawn(k, a.x + Math.cos(ang) * 6, a.z + Math.sin(ang) * 6, { camp: a.id, home: { x: a.x, z: a.z } }); e.st = 1; e.target = pl; e.tgtT = 4; sim.io.emit({ t: 'fx', k: 'f4sand', x: r2(e.x), z: r2(e.z), r: 1.3 }); });
      sim.io.emit({ t: 'ann', l: ['Aus dem Sand!'], d: 2 });
    }
    // ---- Sonnensteine: Prüfung am Altar
    L.relics.forEach((q, i) => {
      const s = S.relics[i]; if (s.st === 2) return;
      const P = L.pyramids.find(p => p.id === q.pyr), inside = players.filter(p => Math.hypot(p.head.x - q.x, p.head.z - q.z) < q.r);
      const wave = (mobs) => sim.scaleMobs(mobs).forEach((k, j) => { const [lx, lz] = [[-1, -1], [1, -1], [-1, 1], [1, 1]][j % 4], [x, z] = P.toW(lx * (P.hi - 2), lz * (P.hi - 2)), e = sim.spawn(k, x, z, { camp: q.id, home: { x: q.x, z: q.z } }); e.st = 1; e.target = inside[0] || players[0]; e.tgtT = 4; sim.io.emit({ t: 'fx', k: 'f4sand', x: r2(e.x), z: r2(e.z), r: 1.3 }); });
      if (s.st === 0) {
        if (!players.some(p => Math.hypot(p.head.x - q.x, p.head.z - q.z) < 2.4)) return;
        s.st = 1; s.wave = 1; wave(['mumie', 'sandskorpion']);
        sim.io.emit({ t: 'obj', k: 'w4relikt', i, st: 1, p: 0 });
        sim.io.emit({ t: 'ann', l: ['Der Sonnenstein erwacht', { t: 'Bleibt beim Altar, bis er ganz leuchtet', c: '#ffd890' }], d: 3.5 });
        return;
      }
      s.p = Math.max(0, Math.min(1, s.p + (inside.length ? dt / RELIC_TIME : -dt / 40)));
      if (s.wave === 1 && s.p > 0.4) { s.wave = 2; wave(i === 1 ? ['sandskorpion', 'sandskorpion', 'grabgeist'] : ['mumie', 'mumie', 'grabgeist']); sim.io.emit({ t: 'ann', l: ['Die Toten erheben sich!'], d: 1.8 }); }
      if (s.wave === 2 && s.p > 0.75) { s.wave = 3; wave(['mumie', 'schakal', 'schakal']); }
      s.sendT -= dt; if (s.sendT <= 0) { s.sendT = 0.5; sim.io.emit({ t: 'obj', k: 'w4relikt', i, st: 1, p: r2(s.p) }); }
      if (s.p >= 1) {
        s.st = 2; S.claimed++;
        sim.io.emit({ t: 'obj', k: 'w4relikt', i, st: 2, n: S.claimed });
        sim.spawnPickup('trank', q.x, L.heightAt(q.x, q.z) + 1, q.z, {}); sim.spawnPickup('muenzen', q.x + 1, L.heightAt(q.x, q.z) + 1, q.z, { v: Math.round(30 * sim.diff.coins) });
        if (S.claimed >= L.relics.length) {
          L.gateCol.off = true; sim.gateOpen = true; sim.io.emit({ t: 'obj', k: 'w4tor' });
          sim.io.emit({ t: 'ann', l: ['Alle drei Sonnensteine leuchten!', { t: 'Das Tor der großen Pyramide im Norden öffnet sich', c: '#ffd890' }], d: 6 });
        } else sim.io.emit({ t: 'ann', l: [`Sonnenstein erweckt (${S.claimed}/${L.relics.length})`, { t: 'Ein Lichtstrahl schießt aus der Spitze der Pyramide', c: '#ffd890' }], d: 4 });
      }
    });
    // Tor der großen Pyramide: Hinweis, solange es verschlossen ist
    for (const pl of players) if (!sim.gateOpen && Math.hypot(pl.head.x - G.gate.x, pl.head.z - G.gate.z) < 7 && (S.hintT[pl.id] || 0) < sim.time) { S.hintT[pl.id] = sim.time + 9; sim.io.sendTo(pl.id, { t: 'hint', m: `Das Tor der großen Pyramide ist verschlossen. Erwecke die drei Sonnensteine (${S.claimed}/${L.relics.length}).` }); }
    // Boss erscheint, sobald jemand die Halle betritt
    if (sim.gateOpen && !sim.boss && players.some(p => { const [lx, lz] = G.toL(p.head.x, p.head.z); return Math.abs(lx) < G.hi && lz < G.hi - 3 && lz > -G.hi; })) {
      sim.boss = sim.spawn(L.boss.key, L.boss.x, L.boss.z, { camp: 'boss', home: { x: G.x, z: G.z } }); sim.boss.rot = 0;
      sim.scaleMobs(['grabwaechter', 'grabwaechter']).forEach((k, i) => sim.spawn(k, G.x + (i ? 8 : -8), G.z - 10, { camp: 'boss', home: { x: G.x, z: G.z } }));
    }
    // ---- Gefahren und Wohltaten (alle 0,5 s)
    S.tick -= dt; const tick = S.tick <= 0; if (tick) S.tick = 0.5;
    // Treibsand: bremst, in der Mitte zieht er hinab
    if (tick) for (const p of players) for (const q of L.quick) { const d = Math.hypot(p.head.x - q.x, p.head.z - q.z); if (d > q.r) continue; sim.hurtPlayer(p, d < q.r * 0.5 ? 4 : 1, 'Treibsand', { slow: 1.4 }); if ((S.hintT['q' + p.id] || 0) < sim.time) { S.hintT['q' + p.id] = sim.time + 12; sim.io.sendTo(p.id, { t: 'hint', m: 'Treibsand! Er zieht dich hinab – raus hier!' }); } }
    // Pfeilfallen im Gang der großen Pyramide
    L.plates.forEach((q, i) => { const s = S.plates[i]; s.cd -= dt; if (s.cd > 0) return; const on = players.filter(p => Math.hypot(p.head.x - q.x, p.head.z - q.z) < q.r); if (!on.length) return; s.cd = 2.2; sim.io.emit({ t: 'fx', k: 'f4pfeil', x: r2(q.x), z: r2(q.z), s: q.side, a: r3(G.rot) }); for (const p of on) sim.hurtPlayer(p, 12, 'Pfeilfalle'); });
    // Oase und Lagerfeuer heilen
    if (tick) for (const p of players) {
      if (L.springs.some(q => Math.hypot(p.head.x - q.x, p.head.z - q.z) < q.r)) sim.io.sendTo(p.id, { t: 'heal', a: 5, quiet: 1 });
      else if (L.fires.some(f => Math.hypot(p.head.x - f.x, p.head.z - f.z) < f.r)) sim.io.sendTo(p.id, { t: 'heal', a: 3, quiet: 1 });
    }
    // Eingestürzter Boden: wer ins Loch fällt, stürzt durch das rote Portal in die Hölle
    if (L.holeOpen) for (const p of players) { const d = Math.hypot(p.head.x - G.hole.x, p.head.z - G.hole.z); S.fall[p.id] = d < G.hole.r - 0.4 ? (S.fall[p.id] || 0) + dt : 0; if (S.fall[p.id] > 1.4) sim.finish(true); }
  },

  // Gelegentlich streift ein Schakalrudel heran
  roam(sim, dt, players) {
    sim.roamT -= dt;
    if (sim.roamT > 0 || !players.length) return;
    sim.roamT = (60 + sim.rng() * 30) / sim.diff.spawn;
    if (sim.bossState === 'fight' || sim.enemies.filter(e => e.st >= 1 && e.st <= 4).length > 2) return;
    const pl = players[Math.floor(sim.rng() * players.length)];
    if (sim.L.pyramids.some(p => { const [lx, lz] = p.toL(pl.head.x, pl.head.z); return Math.abs(lx) < p.S / 2 && Math.abs(lz) < p.S / 2; })) return;
    for (let tries = 0; tries < 12; tries++) {
      const a = sim.rng() * 6.28, x = pl.head.x + Math.cos(a) * 30, z = pl.head.z + Math.sin(a) * 30;
      if (Math.hypot(x, z) > sim.L.R - 16 || !sim.col.blocked(pl.head.x, pl.head.z, x, z, 0.3)) continue;
      for (const k of sim.scaleMobs(['schakal', 'schakal', 'schakal'])) { const e = sim.spawn(k, x + sim.rng() * 3, z + sim.rng() * 3, {}); e.st = 1; e.target = pl; e.tgtT = 4; }
      sim.io.emit({ t: 'fx', k: 'howl', x: r2(x), z: r2(z) });
      return;
    }
  },

  onBossDead(sim, e, y) {
    const L = sim.L;
    sim.spawnPickup('trank', e.x, y, e.z, {}); sim.spawnPickup('trank', e.x, y, e.z, {});
    sim.spawnPickup('muenzen', e.x, y, e.z, { v: Math.round(90 * sim.diff.coins) });
    sim.io.emit({ t: 'obj', k: 'unlock', id: L.bossChest.id });
    // Der Boden der Halle bricht ein – unten glüht das rote Portal
    sim.later(2.2, () => { L.holeOpen = true; sim.io.emit({ t: 'obj', k: 'w4einsturz' }); sim.io.emit({ t: 'ann', l: ['Der Boden bricht ein!', { t: 'Unten glüht ein rotes Portal – springt hinein, es führt in den Höllenschlund', c: '#ff9a70' }], d: 7 }); });
    sim.io.emit({ t: 'ann', l: [`${e.def.name.split(',')[0]} ist besiegt!`, { t: 'Die Truhe am Thron ist entsiegelt', c: '#ffd890' }], d: 3 });
  },

  chestLocked(sim, c) { return c.id === sim.L.bossChest.id && sim.bossState !== 'dead' ? 'Die Truhe ist versiegelt. Besiege zuerst Kheret.' : null; },
};

// ================================================================ Anbindung
export const meta = { id: 4, ambient: 'wueste' };

// Platzhalter: Modelle anderer Ebenen, beim Laden sandfarben umgefärbt (eigene Kopien je Schlüssel)
const FILES = { mumie: 'SkeletonCoalMiner', sandskorpion: 'AmethystScorpion', wuestenkobra: 'EmberCobra', schakal: 'HellHound', grabgeist: 'LanternWraith', grabwaechter: 'CryptKnight', sandgolem: 'MagmaBrute', skarabaeus: 'AmethystScorpion', skarabaeus_klein: 'BrambleSpider', fennek: 'fox' };
const TINT = { mumie: 0xe8d6b0, sandskorpion: 0xe0b878, wuestenkobra: 0xc8d878, schakal: 0xc8a070, grabgeist: 0x8ae8d8, grabwaechter: 0xf0c860, sandgolem: 0xe0c090, skarabaeus: 0xffc848, skarabaeus_klein: 0x5a8a70, fennek: 0xf0d8a8 };

export function register() {
  registerEnemies({
    mumie: { name: 'Mumie', hp: 84, speed: 2.4, walk: 0.8, radius: 0.5, hc: 1.0, dmg: 13, ai: 'chaser', aggro: 13, range: 1.8, windup: 0.6 },
    sandskorpion: { name: 'Sandskorpion', hp: 58, speed: 3.4, walk: 1.0, radius: 0.6, hc: 0.5, dmg: 11, ai: 'pounce', aggro: 14, range: 1.6, windup: 0.45 },
    wuestenkobra: { name: 'Wüstenkobra', hp: 46, speed: 2.4, walk: 0.9, radius: 0.55, hc: 1.0, dmg: 11, ai: rangedAI('w4gift'), aggro: 16, range: 12, windup: 0.7 },
    schakal: { name: 'Schakal', hp: 58, speed: 4.8, walk: 1.3, radius: 0.55, hc: 0.75, dmg: 11, ai: 'lunge', aggro: 19, range: 1.6, windup: 0.42 },
    grabgeist: { name: 'Grabgeist', hp: 44, speed: 2.6, walk: 0.9, radius: 0.45, hc: 1.0, dmg: 11, ai: rangedAI('w4fluch'), aggro: 16, range: 11, windup: 0.75 },
    grabwaechter: { name: 'Grabwächter', hp: 120, speed: 2.8, walk: 1.0, radius: 0.55, hc: 1.0, dmg: 16, ai: 'chaser', aggro: 14, range: 1.9, windup: 0.6 },
    sandgolem: { name: 'Sandgolem', hp: 440, speed: 2.5, walk: 0.9, radius: 1.0, hc: 1.4, dmg: 22, ai: golemAI, aggro: 16 },
    skarabaeus_klein: { name: 'Skarabäus', hp: 18, speed: 4.2, walk: 1.2, radius: 0.4, hc: 0.35, dmg: 6, ai: 'chaser', aggro: 20, range: 1.2, windup: 0.3 },
    fennek: { name: 'Fennek', hp: 15, speed: 6.5, walk: 1.2, radius: 0.3, hc: 0.35, ai: 'critter' },
    skarabaeus: { name: BOSS, hp: 2100, speed: 3.2, walk: 1.1, radius: 1.8, hc: 1.6, dmg: 24, ai: bossAI, aggro: 26, boss: true },
  });
  registerProj({ w4gift: { r: 0.22, g: 9.8, enemy: true }, w4fluch: { r: 0.2, enemy: true } });
  registerProjLooks({ w4gift: [0x9ad840, 0.8, 2], w4fluch: [0x6af0d8, 0.8, 2] });
  registerLooks({
    mumie: { s: 0.95, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 2.1 },
    sandskorpion: { s: 1.05, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 1.5, runSpeed: 1.5 },
    wuestenkobra: { s: 0.9, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 1.9 },
    schakal: { s: 0.85, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 1.4, runSpeed: 1.7 },
    grabgeist: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 2.0 },
    grabwaechter: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 2.1 },
    sandgolem: { s: 1.35, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 3.2 },
    skarabaeus_klein: { s: 0.55, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, bar: 0.8, runSpeed: 1.6 },
    fennek: { s: 0.2, idle: 'Idle', walk: 'Walk', run: 'Gallop', attack: 'Attack', death: 'Death', bar: 0.7 },
    skarabaeus: { s: 2.8, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: null, attacks: ['Attack', 'Attack', 'Attack', 'Attack', 'Attack'], bar: 0, bossBar: 4.8 },
  });
  // Warnkreis eines Flächenangriffs: sandfarbener Ring am Boden
  registerFx('f4ring', (view, ev) => {
    const y = view.L.heightAt(ev.x, ev.z) + 0.08;
    const ring = new THREE.Mesh(new THREE.RingGeometry(ev.r - 0.2, ev.r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const disc = new THREE.Mesh(new THREE.CircleGeometry(ev.r, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff8a20, transparent: true, opacity: 0.18, depthWrite: false, fog: false })); ring.add(disc);
    ring.position.set(ev.x, y, ev.z); ring.renderOrder = 2;
    view.ctx.beams.mesh(ring, ev.d, (o, k) => { o.material.opacity = 0.5 + 0.4 * Math.sin(k * ev.d * 18) ** 2; disc.material.opacity = 0.1 + 0.25 * k; disc.scale.setScalar(Math.max(0.01, k)); });
  });
  // Sand bricht aus dem Boden (Ausbruch, Beschwörung)
  const sandBurst = (view, ev, n, up) => { const { fx } = view.ctx, y = view.L.heightAt(ev.x, ev.z); fx.emit(V(ev.x, y + 0.3, ev.z), n, 0xd8b070, { speed: up, life: 0.9, gravity: 6, spread: 1 }); fx.emit(V(ev.x, y + 0.2, ev.z), Math.round(n / 2), 0xa08050, { speed: up * 0.6, life: 1.4, gravity: 2, spread: 1 }); };
  registerFx('f4sand', (view, ev) => { sandBurst(view, ev, Math.round(20 + ev.r * 12), 3 + ev.r); sfx('slam'); });
  registerFx('f4ausbruch', (view, ev) => { sandBurst(view, ev, 90, 7); sfx('explode'); if (view.near(V(ev.x, 0, ev.z), ev.r + 5)) view.ctx.shake(0.5); });
  // Sand stürzt von der Decke
  registerFx('f4fall', (view, ev) => { const y = view.L.heightAt(ev.x, ev.z); sandBurst(view, ev, 40, 3); for (let i = 0; i < 24; i++) view.ctx.fx.emit(V(ev.x + (Math.random() - 0.5) * ev.r, y + 6 + Math.random() * 8, ev.z + (Math.random() - 0.5) * ev.r), 1, 0xe0c080, { speed: 0.3, life: 1.0, gravity: 14 }); sfx('slam'); });
  // Sandwirbel: kreisender Staub an einer Stelle
  registerFx('f4wirbel', (view, ev) => { const g = new THREE.Group(), y = view.L.heightAt(ev.x, ev.z); g.position.set(ev.x, y, ev.z);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(ev.r, ev.r * 0.5, 3.2, 20, 4, true).translate(0, 1.6, 0), new THREE.MeshBasicMaterial({ color: 0xe0c08a, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide })); g.add(m);
    view.ctx.beams.mesh(g, ev.d, (o, k) => { m.rotation.y += 0.25; m.material.opacity = 0.35 * Math.min(1, (1 - k) * 4, k * 6); if (Math.random() < 0.6) { const a = Math.random() * 6.283; view.ctx.fx.emit(V(ev.x + Math.cos(a) * ev.r, y + Math.random() * 3, ev.z + Math.sin(a) * ev.r), 1, 0xd8b880, { speed: 1.5, life: 0.6 }); } });
    sfx('frost'); });
  // Pfeile schießen aus der Wand quer durch den Gang
  registerFx('f4pfeil', (view, ev) => {
    const y = view.L.heightAt(ev.x, ev.z), c = Math.cos(ev.a), s = Math.sin(ev.a);   // lokale x-Achse der Pyramide: (c, -s)
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 4).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a2a1a })); const h = 0.9 + i * 0.45;
      view.ctx.beams.mesh(m, 0.35, (o, k) => { const u = (k * 2 - 1) * -ev.s * 2.4; o.position.set(ev.x + c * u, y + h, ev.z - s * u); o.rotation.y = ev.a; }); }
    sfx('fizzle');
  });
}

export async function load({ loadCreature, loadKit }) {
  await Promise.all([lib.GK_Becken ? null : loadKit('assets/glutkrone.glb'), lib.EL_Kristall ? null : loadKit('assets/erzlicht.glb'),
    ...Object.entries(FILES).map(([k, f]) => loadCreature(k, `assets/creatures/${f}.glb`))]);
  // Platzhalter sandfarben tönen (Farbe × Ton, Texturen bleiben erhalten)
  for (const [k, c] of Object.entries(TINT)) { const cr = creatures[k]; if (!cr) continue; const col = new THREE.Color(c); cr.scene.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiply(col); } }); }
}

export function build(scene, Q, seed) {
  const layout = makeLayout4(seed);
  layout.script = script4;
  layout.keyHint = 'Das Tor der großen Pyramide öffnen die drei Sonnensteine';
  layout.relicsDone = 0;
  layout.goal = (s) => s.boss === 'dead' ? (layout.holeOpen ? 'Ziel: Spring in das Loch in der Halle – unten wartet das rote Portal zur Hölle' : 'Ziel: Plündere die Truhe am Thron') : s.boss === 'fight' ? 'Ziel: Besiege Kheret, den Skarabäuskönig' : layout.relicsDone >= layout.relics.length ? 'Ziel: Das Tor ist offen – betritt die große Pyramide im Norden' : `Ziel: Erwecke die Sonnensteine in den Pyramiden (${layout.relicsDone}/${layout.relics.length}) – folge den Lichtzeichen`;
  const world = buildWorld4(layout, scene, Q);
  const onObj0 = world.onObj; world.onObj = (ev) => { if (ev.k === 'w4relikt' && ev.st === 2) layout.relicsDone = Math.max(layout.relicsDone, ev.n || 0); if (ev.k === 'w4tor') layout.relicsDone = layout.relics.length; if (ev.k === 'w4einsturz') layout.holeOpen = true; onObj0(ev); };
  const reset0 = world.reset; world.reset = () => { layout.relicsDone = 0; layout.gateCol.off = false; layout.holeOpen = false; reset0(); };
  return { layout, world };
}
