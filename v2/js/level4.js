// Ebene 4 – Die versunkene Wüste: Gegner, Boss-KI, Ablauf und Anbindung (Form siehe levels.js).
// In drei kleineren Pyramiden ruht je ein Sonnenstein. Wer ihn berührt, weckt die Wächter der Gruft; bleibt man beim Altar,
// lädt sich der Stein auf und schickt einen Lichtstrahl durch die Spitze der Pyramide. Sind alle drei erweckt, öffnet sich das
// Tor der großen Pyramide. In ihrer Halle wartet Kheret, der Skarabäuskönig. Ist er besiegt, bricht der Boden der Halle ein:
// unten glüht das rote Portal – wer hineinspringt, stürzt in den Höllenschlund (Ebene 5).
// Unterwegs: Treibsand, Pfeilfallen im Gang der großen Pyramide, Speerfallen in der Gruft, Hinterhalte aus dem Sand,
// Schakalrudel; die Oase und das Lagerfeuer der Karawane heilen. Gegner, Boss und Angriffseffekte stammen aus dem
// Wüsten-Paket „Sonnengrab“ (sonnengrab.js): zehn Kreaturen mit eigenen Clips und 20 Effekte im RuneFX-Format.
import { ladeWasser, ladeWasserleben } from './wasser.js';
import * as THREE from 'three';
import { registerEnemies, registerProj } from './sim.js';
import { registerLooks, registerProjLooks, registerFx } from './view.js';
import { lib, animated, loadAnimated, instantiate, figurStufen } from './assets.js';
import { gangart } from './gang.js';
import { sfx } from './audio.js';
import { preloadRunes } from './rune-player.js';
import { registerRuneProj } from './rune-bridge.js';
import { DESERT_FILES, DESERT_FX_IDS, DESERT_LOOKS, loadDesert } from './sonnengrab.js';
export const fx = DESERT_FX_IDS;   // Gegnereffekte nur dieser Ebene (Vorwärmen, Grafikspeicher)
import { makeLayout4 } from './layout4.js';
import { buildWorld4 } from './world4.js';
import { DG, SZ, hatDG, ladeDuenenglanz, kreaturDG } from './duenenglanz.js';   // hochaufgelöste Fassung: Kit, Kreaturen, Boden

const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const BOSS = 'Kheret, der Skarabäuskönig';
const yawOf = (rot) => r3(rot);
// Ein Sonnengrab-Effekt an fester Stelle (alle Spieler sehen ihn gleich): id/p = Effekt und Phase, o: y, s Maßstab, a Drehung, l Dauer, d Richtung
function rfx(sim, id, p, x, z, o = {}) { sim.io.emit({ t: 'fx', k: 'f4rf', id, p, x: r2(x), z: r2(z), ...o }); }
// Neu erscheinende Gegner: Mumien steigen erst aus dem Sarg, Skorpione brechen aus dem Sand (so lange stehen sie still)
const RISE = { mumie: 1.5, sandskorpion: 1.1 };
function arise(e, target) { e.st = 1; e.target = target; e.tgtT = 4; const t = RISE[e.key]; if (t) { e.st = 4; e.stT = t; } }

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
    if (e.cool <= 0 && d < 2.6) { e.atk = 1; sim.setWind(e, def.windup * 0.75, () => { sim.melee(e, 2.4); e.cool = 1.3; }); return; }
    if (e.cool <= 0 && d < def.range + 2 && !sim.col.blocked(e.x, e.z, T.head.x, T.head.z, 0.2)) e.atk = 0, sim.setWind(e, def.windup, () => { if (kind === 'w4gift') lob(sim, e, T, kind, 0, Math.max(0.7, d / 12), def.dmg, 1.0, { slow: 0.8 }); else bolt(sim, e, T, kind, 11, def.dmg, 1.5, { slow: 0.6 }); e.cool = 2.2 + sim.rng() * 1.2; });
    else if (d > 10) sim.move(e, ux, uz, sp, dt, 1); else if (d < 5) sim.move(e, -ux, -uz, sp, dt, 0);
    else { e.strafe ??= sim.rng() < 0.5 ? 1 : -1; if (sim.rng() < dt * 0.3) e.strafe *= -1; sim.move(e, -uz * e.strafe, ux * e.strafe, sp * 0.5, dt, 0); }
  };
}
// Warnkreis, dann Schaden in der Fläche (Sand bricht hervor, Sand fällt von der Decke)
function blast(sim, x, z, r, delay, dmg, src, kind = 'f4sand') {
  if (kind === 'f4fall') sim.io.emit({ t: 'fx', k: 'f4regen', x: r2(x), z: r2(z), r, d: delay });   // Sandregen: Warnkreis, fallender Brocken, Aufprall
  else sim.io.emit({ t: 'fx', k: 'f4ring', x: r2(x), z: r2(z), r, d: delay });
  sim.later(delay, () => { if (sim.done || sim.over) return; for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < r) sim.hurtPlayer(p, dmg, src, { slow: 1.2 }); if (kind !== 'f4fall') sim.io.emit({ t: 'fx', k: kind, x: r2(x), z: r2(z), r }); });
}
// Sandgolem (Elite am dritten Sonnenstein): Faustschlag, stampft Sand aus dem Boden
function golemAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def; sim.face(e, T.head.x, T.head.z, dt, 5); e.stompT = (e.stompT ?? 4) - dt;
  if (!e.roared && e.hp < e.maxHp * 0.5) {
    // Brüllen: Sandstaub fegt durch die Gruft, Skarabäen krabbeln aus den Ritzen
    e.roared = true; e.atk = 2; sim.setWind(e, 1.4, () => { rfx(sim, 'golemstampf', 'area', e.x, e.z, { s: 7 }); sim.io.emit({ t: 'fx', k: 'roar', x: r2(e.x), y: r2(e.y + 3), z: r2(e.z) });
      for (const p of sim.alive()) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < 7) sim.hurtPlayer(p, def.dmg * 0.4, def.name, { slow: 1.8 });
      sim.scaleMobs(['skarabaeus_klein', 'skarabaeus_klein']).forEach((k, i) => { const a = e.rot + (i ? 1.6 : -1.6), w = sim.spawn(k, e.x + Math.sin(a) * 2.5, e.z + Math.cos(a) * 2.5, { camp: e.camp, home: e.home }); arise(w, T); }); });
    return;
  }
  if (d < 3.4 && e.cool <= 0) { e.atk = 0; sim.setWind(e, 0.75, () => { sim.melee(e, 3.6); e.cool = 1.5; sim.io.emit({ t: 'fx', k: 'thud', x: r2(e.x + Math.sin(e.rot) * 2), z: r2(e.z + Math.cos(e.rot) * 2), r: 1.6 }); }); }
  else if (e.stompT <= 0 && d < 10) { e.atk = 1; e.stompT = 6.5 + sim.rng() * 2; sim.setWind(e, 0.9, () => { blast(sim, e.x, e.z, 5.2, 0.7, def.dmg * 0.8, def.name, 'f4stampf'); sim.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: 3 }); }); }
  else if (d > 2.8) sim.move(e, ux, uz, sp, dt, d > 6 ? 1 : 0);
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
    // Phasenwechsel (66 % und 33 %): Kheret brüllt (Clip Roar); erst bröckelt die Decke, dann ruft er die Toten
    e.phase = phase; e.atk = 5; e.gcd = 1.5;
    sim.io.emit({ t: 'fx', k: 'roar', x: r2(e.x), y: r2(e.y + 3), z: r2(e.z) });
    rfx(sim, phase === 1 ? 'sandbann' : 'totenruf', 'area', e.x, e.z, { s: 9, l: 1.6 });
    sim.io.emit({ t: 'ann', l: [phase === 1 ? 'Die Decke der Halle bröckelt!' : 'Kheret ruft die Toten!', { t: phase === 1 ? 'Sand stürzt von oben – achtet auf die Kreise' : 'Mumien steigen aus den Sarkophagen', c: '#ffd890' }], d: 3.2 });
    sim.setWind(e, 1.2, () => { const mobs = sim.scaleMobs(phase === 1 ? ['skarabaeus_klein', 'skarabaeus_klein', 'skarabaeus_klein'] : ['mumie', 'mumie', 'grabgeist']);
      mobs.forEach((k, i) => { const [x, z] = inHall(sim, G.x, G.z, G.hi - 3), w = sim.spawn(k, x, z, { camp: 'boss', home: { x: G.x, z: G.z } }); arise(w, T);
        if (phase === 2) rfx(sim, 'totenruf', 'area', w.x, w.z, { s: 1.6 }); else sim.io.emit({ t: 'fx', k: 'f4sand', x: r2(w.x), z: r2(w.z), r: 1.4 }); }); });
    return;
  }
  // Sand rieselt von der Decke (ab Phase 2)
  if (phase >= 1 && e.rainT <= 0) { e.rainT = 6 - phase; for (let i = 0; i < 2 + phase * 2; i++) { const tp = players[i % Math.max(1, players.length)] || T, [x, z] = i < players.length ? [tp.head.x, tp.head.z] : inHall(sim, tp.head.x, tp.head.z, 8); blast(sim, x, z, 2.3, 1.2 + i * 0.25, def.dmg * 0.8, 'Fallender Sand', 'f4fall'); } }
  if (e.gcd > 0) { if (d > 3.6) sim.move(e, ux, uz, sp * 0.8, dt, 0); return; }
  if (d < 4.4 && e.cool <= 0) {
    e.atk = 0; e.gcd = 0.6;
    sim.setWind(e, 0.65, () => { for (const p of players) { const px = p.head.x - e.x, pz = p.head.z - e.z; if (Math.hypot(px, pz) < 5 && (px * Math.sin(e.rot) + pz * Math.cos(e.rot)) > 0.2) { sim.hurtPlayer(p, def.dmg, BOSS, { melee: true }); rfx(sim, 'scherenhieb', 'impact', p.head.x, p.head.z, { y: r2(p.head.y - 0.6) }); } }
      rfx(sim, 'scherenhieb', 'area', e.x + Math.sin(e.rot) * 2.4, e.z + Math.cos(e.rot) * 2.4, { s: 3, a: yawOf(e.rot) });
      sim.io.emit({ t: 'fx', k: 'swing', x: r2(e.x + Math.sin(e.rot) * 2.6), y: r2(e.y + 1.4), z: r2(e.z + Math.cos(e.rot) * 2.6) }); e.cool = 1.2; });
  } else if (e.digT <= 0 && d > 5) {
    // Eingraben, unter einem Spieler wieder hervorbrechen
    e.atk = 1; e.digT = 8 - phase * 1.5; e.gcd = 1.0;
    rfx(sim, 'eingraben', 'area', e.x, e.z, { s: 3.4, l: 1.4 });
    sim.setWind(e, 0.9, () => { e.burrow = true; e.jump = -5.5; sim.io.emit({ t: 'fx', k: 'f4sand', x: r2(e.x), z: r2(e.z), r: 3 });
      const tx = T.head.x, tz = T.head.z; blast(sim, tx, tz, 4.2, 1.5, def.dmg * 1.1, BOSS, 'f4ausbruch');
      sim.later(1.5, () => { if (e.st === 5) return; const [lx, lz] = G.toL(tx, tz), ok = !sim.L.holeOpen && Math.abs(lx) < G.hi - 2 && Math.abs(lz) < G.hi - 2; e.x = ok ? tx : G.x; e.z = ok ? tz : G.z + 8; e.burrow = false; e.jump = 0; e.cool = 0.8; }); });
  } else if (d > 4 && e.spitT <= 0) {
    e.atk = 2; e.spitT = 4.2 - phase * 0.5; e.gcd = 1.0;
    rfx(sim, 'giftsalve', 'cast', e.x + Math.sin(e.rot) * 2.2, e.z + Math.cos(e.rot) * 2.2, { y: r2(e.y + 2.4), s: 1.6 });
    sim.setWind(e, 0.7, () => { const n = 5 + phase * 2; for (let i = 0; i < n; i++) lob(sim, e, T, 'w4salve', (i - (n - 1) / 2) * 0.16, 0.95 + sim.rng() * 0.3, def.dmg * 0.5, 2.2, { slow: 0.8 }); });
  } else if (e.stormT <= 0) {
    // Sandwirbel um die Spieler: bremsen und schleifen
    e.atk = 3; e.stormT = 10 - phase * 2; e.gcd = 1.2;
    sim.setWind(e, 0.9, () => { for (const p of players) { const x = p.head.x, z = p.head.z; sim.io.emit({ t: 'fx', k: 'f4wirbel', x: r2(x), z: r2(z), r: 3, d: 4 }); let n = 0; const tick = () => { if (sim.done || sim.over || ++n > 8) return; for (const q of sim.alive()) if (Math.hypot(q.head.x - x, q.head.z - z) < 3) sim.hurtPlayer(q, def.dmg * 0.14, 'Sandwirbel', { slow: 1.0 }); sim.later(0.5, tick); }; sim.later(0.4, tick); } });
  } else if (e.swarmT <= 0) {
    // Skarabäenschwarm: eine Käferwolke fliegt zum Ziel und fällt dort über es her
    e.atk = 4; e.swarmT = 14; e.gcd = 1.2;
    sim.setWind(e, 0.8, () => { const [tx, tz] = inHall(sim, T.head.x, T.head.z, 1.5), fly = 0.8;
      sim.io.emit({ t: 'fx', k: 'f4schwarm', x: r2(e.x + Math.sin(e.rot) * 2), y: r2(e.y + 2.2), z: r2(e.z + Math.cos(e.rot) * 2), tx: r2(tx), tz: r2(tz), d: fly });
      sim.later(fly, () => { if (e.st === 5 || sim.done) return; for (const p of sim.alive()) if (Math.hypot(p.head.x - tx, p.head.z - tz) < 2.4) sim.hurtPlayer(p, def.dmg * 0.35, 'Skarabäenschwarm', { slow: 0.6 });
        sim.scaleMobs(['skarabaeus_klein', 'skarabaeus_klein', 'skarabaeus_klein']).forEach((k, i) => { const a = i * 2.1, w = sim.spawn(k, tx + Math.cos(a) * 1.6, tz + Math.sin(a) * 1.6, { camp: 'boss', home: { x: G.x, z: G.z } }); arise(w, T); }); }); });
  } else if (d > 3.6) sim.move(e, ux, uz, sp * (d > 8 ? 1 : 0.7), dt, d > 8 ? 1 : 0);
}

// ================================================================ Ablauf der Ebene
const RELIC_TIME = 16;
export const script4 = {
  start(sim) {
    const L = sim.L;
    sim.w4 = { relics: L.relics.map(() => ({ st: 0, p: 0, wave: 0, sendT: 0 })), claimed: 0, quick: {}, plates: L.plates.map(() => ({ cd: 0 })), fall: {}, tick: 0, hintT: {} };
    const first = sim.rollScroll();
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
      sim.scaleMobs(a.mobs).forEach((k, i) => { const ang = i * 2.4 + sim.rng() * 1.5, e = sim.spawn(k, a.x + Math.cos(ang) * 6, a.z + Math.sin(ang) * 6, { camp: a.id, home: { x: a.x, z: a.z } }); arise(e, pl); sim.io.emit({ t: 'fx', k: 'f4sand', x: r2(e.x), z: r2(e.z), r: 1.3 }); });
      sim.io.emit({ t: 'ann', l: ['Aus dem Sand!'], d: 2 });
    }
    // ---- Sonnensteine: Prüfung am Altar
    L.relics.forEach((q, i) => {
      const s = S.relics[i]; if (s.st === 2) return;
      const P = L.pyramids.find(p => p.id === q.pyr), inside = players.filter(p => Math.hypot(p.head.x - q.x, p.head.z - q.z) < q.r);
      const wave = (mobs) => sim.scaleMobs(mobs).forEach((k, j) => { const [lx, lz] = [[-1, -1], [1, -1], [-1, 1], [1, 1]][j % 4], [x, z] = P.toW(lx * (P.hi - 2), lz * (P.hi - 2)), e = sim.spawn(k, x, z, { camp: q.id, home: { x: q.x, z: q.z } }); arise(e, inside[0] || players[0]); sim.io.emit({ t: 'fx', k: e.key === 'mumie' ? 'f4staub' : 'f4sand', x: r2(e.x), z: r2(e.z), r: 1.3 }); });
      if (s.st === 0) {
        if (!players.some(p => Math.hypot(p.head.x - q.x, p.head.z - q.z) < 2.4)) return;
        s.st = 1; s.wave = 1; wave(['mumie', 'sandskorpion']);
        sim.io.emit({ t: 'obj', k: 'w4relikt', i, st: 1, p: 0 }); sim.io.emit({ t: 'fx', k: 'f4relikt', i, st: 1, x: r2(q.x), z: r2(q.z) });
        sim.io.emit({ t: 'ann', l: ['Der Sonnenstein erwacht', { t: 'Bleibt beim Altar, bis er ganz leuchtet', c: '#ffd890' }], d: 3.5 });
        return;
      }
      s.p = Math.max(0, Math.min(1, s.p + (inside.length ? dt / RELIC_TIME : -dt / 40)));
      if (s.wave === 1 && s.p > 0.4) { s.wave = 2; wave(i === 1 ? ['sandskorpion', 'sandskorpion', 'grabgeist'] : ['mumie', 'mumie', 'grabgeist']); sim.io.emit({ t: 'ann', l: ['Die Toten erheben sich!'], d: 1.8 }); }
      if (s.wave === 2 && s.p > 0.75) { s.wave = 3; wave(['mumie', 'schakal', 'schakal']); }
      s.sendT -= dt; if (s.sendT <= 0) { s.sendT = 0.5; sim.io.emit({ t: 'obj', k: 'w4relikt', i, st: 1, p: r2(s.p) }); }
      if (s.p >= 1) {
        s.st = 2; S.claimed++;
        sim.io.emit({ t: 'obj', k: 'w4relikt', i, st: 2, n: S.claimed }); sim.io.emit({ t: 'fx', k: 'f4relikt', i, st: 2, x: r2(q.x), z: r2(q.z) });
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
    // Speerfallen in den Grabkammern: die Spitzen stoßen in Abständen hervor – wer darauf steht, wird verletzt
    if (tick) for (const p of players) for (const q of L.spears || []) { if (Math.hypot(p.head.x - q.x, p.head.z - q.z) > q.r) continue; sim.hurtPlayer(p, 5, 'Speerfalle', { slow: 0.6 }); if ((S.hintT['s' + p.id] || 0) < sim.time) { S.hintT['s' + p.id] = sim.time + 12; sim.io.sendTo(p.id, { t: 'hint', m: 'Speerfalle! Runter von den Bronzespitzen.' }); } }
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
      sim.io.emit({ t: 'fx', k: 'howl', x: r2(x), z: r2(z) }); sim.io.emit({ t: 'fx', k: 'f4howl', x: r2(x), z: r2(z) });
      return;
    }
  },

  onBossDead(sim, e, y) {
    const L = sim.L;
    sim.spawnPickup('trank', e.x, y, e.z, {}); sim.spawnPickup('trank', e.x, y, e.z, {});
    sim.spawnPickup('muenzen', e.x, y, e.z, { v: Math.round(90 * sim.diff.coins) });
    sim.io.emit({ t: 'obj', k: 'unlock', id: L.bossChest.id });
    // Der Boden der Halle bricht ein – unten glüht das rote Portal
    sim.later(2.2, () => { L.holeOpen = true; sim.io.emit({ t: 'obj', k: 'w4einsturz' }); rfx(sim, 'einsturz', 'impact', L.great.hole.x, L.great.hole.z, { y: r2(L.great.y + 0.1), s: L.great.hole.r }); sim.io.emit({ t: 'ann', l: ['Der Boden bricht ein!', { t: 'Unten glüht ein rotes Portal – springt hinein, es führt in den Höllenschlund', c: '#ff9a70' }], d: 7 }); });
    sim.io.emit({ t: 'ann', l: [`${e.def.name.split(',')[0]} ist besiegt!`, { t: 'Die Truhe am Thron ist entsiegelt', c: '#ffd890' }], d: 3 });
  },

  chestLocked(sim, c) { return c.id === sim.L.bossChest.id && sim.bossState !== 'dead' ? 'Die Truhe ist versiegelt. Besiege zuerst Kheret.' : null; },
};

// ================================================================ Darstellung der Angriffe (Sonnengrab, RuneFX)
// Teile, die in einer Schleife laufen, brauchen eine Dauer; alle anderen spielen einmal
const LOOPS = new Set(['sandbann/area', 'sandwirbel/area', 'reliktstrahl/area', 'reliktstrahl/beam', 'sandregen/area', 'sandregen/flight', 'kaeferschwarm/flight', 'pfeilfalle/flight']);
const CAM = new THREE.Vector3();
function rf(view, id, part, o = {}) {
  if (!view.runeFX?.has(id, part)) return null;
  if (LOOPS.has(id + '/' + part)) o.life ??= 1; else o.loop = false;
  // Nicht direkt vor den Augen aufblitzen (blendet in der Brille): nahe Effekte rücken ab und werden kleiner
  if (o.at && part !== 'area' && part !== 'beam') { view.ctx.camera.getWorldPosition(CAM); const d = o.at.distanceTo(CAM); if (d < 1.4) { const k = Math.max(0.3, d / 1.4); o.at = CAM.clone().add(o.at.clone().sub(CAM).setLength(1.4)); if (typeof o.scale === 'number') o.scale *= k; else if (o.scale == null) o.scale = k; } }
  return view.runeFX.play(id, part, o);
}
// Punkt vor einem Gegner (in Blickrichtung) und seine Blickrichtung
const front = (v, d, y = 0) => V(v.root.position.x + Math.sin(v.root.rotation.y) * d, v.root.position.y + y, v.root.position.z + Math.cos(v.root.rotation.y) * d);
const ahead = (v, dy = 0) => V(Math.sin(v.root.rotation.y), dy, Math.cos(v.root.rotation.y)).normalize();

// Zusätze zu den Looks des Pakets: Auftritt, abwechselnde Angriffe und Effekte an Ausholen (wind), Zuschlagen (active) und Ende
const LOOK_FX = {
  // Mumie steigt aus dem Sarg (Rise), schlägt mit den Binden
  mumie: { spawn: 'Rise', fx: { end: (view, v, prev) => { if (prev === 2) rf(view, 'mumienhieb', 'impact', { at: front(v, 1.1, 1.1), dir: ahead(v) }); } } },
  // Sandskorpion bricht aus dem Sand (Emerge), springt an und sticht oder kneift (Pinch)
  sandskorpion: { spawn: 'Emerge', alt: ['Attack', 'Pinch'], fx: { end: (view, v, prev) => { if (prev === 3) rf(view, 'skorpionstich', 'impact', { at: front(v, 1.2, 0.7) }); } } },
  // Wüstenkobra: Gift sammelt sich im Maul (Attack = Spucken), aus der Nähe beißt sie (Bite)
  wuestenkobra: { attacks: ['Attack', 'Bite'], fx: {
    wind: (view, v) => { if (!v.atk) rf(view, 'kobragift', 'cast', { at: front(v, 0.6, 1.55), dir: ahead(v) }); },
    end: (view, v, prev) => { if (prev === 2 && v.atk === 1) rf(view, 'schakalbiss', 'impact', { at: front(v, 1.0, 0.9), scale: 0.8 }); } } },
  // Schakal: springt und beißt, heult im Stand
  schakal: { graze: 'Howl', fx: { end: (view, v, prev) => { if (prev === 3) rf(view, 'schakalbiss', 'impact', { at: front(v, 1.2, 0.7), dir: ahead(v) }); } } },
  // Grabgeist: violette Glyphen sammeln sich, dann der Fluch; aus der Nähe kratzt er (Claw)
  grabgeist: { attacks: ['Attack', 'Claw'], fx: {
    wind: (view, v) => { if (!v.atk) rf(view, 'grabfluch', 'cast', { at: front(v, 0.6, 1.7), dir: ahead(v) }); },
    end: (view, v, prev) => { if (prev === 2 && v.atk === 1) rf(view, 'grabfluch', 'impact', { at: front(v, 1.0, 1.3), scale: 0.7 }); } } },
  // Grabwächter: senkrechter Hieb mit dem Chepesch oder Rundhieb (Sweep), blockt manchmal mit dem Horus-Schild
  grabwaechter: { alt: ['Attack', 'Attack', 'Sweep'], hitAlt: ['Block', 0.35], fx: {
    wind: (view, v) => { if (v.altClip === 'Sweep') rf(view, 'chepesch', 'area', { at: front(v, 0, 1.1), scale: [2.4, 1, 2.4], yaw: v.root.rotation.y + Math.PI }); },
    end: (view, v, prev) => { if (prev !== 2) return; if (v.altClip === 'Sweep') rf(view, 'chepesch', 'impact', { at: front(v, 1.6, 1.0) }); else { rf(view, 'chepesch', 'cast', { at: front(v, 1.2, 1.3), dir: ahead(v) }); rf(view, 'chepesch', 'impact', { at: front(v, 1.9, 0.9) }); } } } },
  // Sandgolem: Faust (Attack), Sandstampfen (Stomp, Effekt vom Host), Brüllen (Roar)
  sandgolem: { fx: { end: (view, v, prev) => { if (prev === 2 && !v.atk) rf(view, 'golemfaust', 'impact', { at: front(v, 2.3, 0.5), scale: 1.3 }); } } },
  // Schwarmkäfer: kleiner Biss
  skarabaeus_klein: { fx: { end: (view, v, prev) => { if (prev === 2) rf(view, 'kaeferbiss', 'impact', { at: front(v, 0.6, 0.3) }); } } },
  skarabaeus: {},
  fennek: {},
};

// ================================================================ Anbindung
export const meta = { id: 4, ambient: 'wueste' };

export function register() {
  registerEnemies({
    mumie: { name: 'Mumie', hp: 84, speed: 2.4, walk: 0.8, radius: 0.5, hc: 1.0, dmg: 13, ai: 'chaser', aggro: 13, range: 1.8, windup: 0.6 },
    sandskorpion: { name: 'Sandskorpion', hp: 58, speed: 3.4, walk: 1.0, radius: 0.7, hc: 0.6, dmg: 11, ai: 'pounce', aggro: 14, range: 1.6, windup: 0.45 },
    wuestenkobra: { name: 'Wüstenkobra', hp: 46, speed: 2.4, walk: 0.9, radius: 0.55, hc: 1.0, dmg: 11, ai: rangedAI('w4gift'), aggro: 16, range: 12, windup: 0.7 },
    schakal: { name: 'Schakal', hp: 58, speed: 4.8, walk: 1.3, radius: 0.55, hc: 0.7, dmg: 11, ai: 'lunge', aggro: 19, range: 1.6, windup: 0.42 },
    grabgeist: { name: 'Grabgeist', hp: 44, speed: 2.6, walk: 0.9, radius: 0.45, hc: 1.3, dmg: 11, ai: rangedAI('w4fluch'), aggro: 16, range: 11, windup: 0.75 },
    grabwaechter: { name: 'Grabwächter', hp: 120, speed: 2.8, walk: 1.0, radius: 0.6, hc: 1.3, dmg: 16, ai: 'chaser', aggro: 14, range: 1.9, windup: 0.6 },
    sandgolem: { name: 'Sandgolem', hp: 440, speed: 2.5, walk: 0.9, radius: 1.2, hc: 2.0, dmg: 22, ai: golemAI, aggro: 16 },
    skarabaeus_klein: { name: 'Skarabäus', hp: 18, speed: 4.2, walk: 1.2, radius: 0.35, hc: 0.25, dmg: 6, ai: 'chaser', aggro: 20, range: 1.2, windup: 0.3 },
    fennek: { name: 'Fennek', hp: 15, speed: 6.5, walk: 1.2, radius: 0.3, hc: 0.35, ai: 'critter' },
    skarabaeus: { name: BOSS, hp: 2100, speed: 3.2, walk: 1.1, radius: 1.8, hc: 2.2, dmg: 24, ai: bossAI, aggro: 26, boss: true },
  });
  // Geschosse: Giftspucke der Kobra, Giftsalve des Bosses (Bogen), Fluch des Grabgeists (gerade)
  registerProj({ w4gift: { r: 0.22, g: 9.8, enemy: true }, w4salve: { r: 0.24, g: 9.8, enemy: true }, w4fluch: { r: 0.2, enemy: true } });
  registerProjLooks({ w4gift: [0x9ad840, 0.8, 2], w4salve: [0x7ae040, 0.9, 2], w4fluch: [0xb070f0, 0.8, 2] });
  registerRuneProj('w4gift', 'kobragift', 1, 1, 0x9ad840); registerRuneProj('w4salve', 'giftsalve', 1.2, 1.1, 0x7ae040); registerRuneProj('w4fluch', 'grabfluch', 1, 1, 0xb070f0);
  // Aussehen: Sonnengrab-Looks plus Auftritt, Zusatz-Clips und Effekte; alle Figuren spielen ihren eigenen Sterbe-Clip
  // Lauftempo der Clips an die Geschwindigkeit angeglichen (Schrittmaß der Dünenglanz-Figuren siehe README), damit die Füße kaum noch gleiten
  // liegen: Sekunden bis zum Auflösen (Sterbeclip bis zum Ende, dann kurz still)
  const LAUF = { mumie: 2, sandskorpion: 2.4, schakal: 1.55, grabwaechter: 2, sandgolem: 1.7, skarabaeus_klein: 2.6, skarabaeus: 1.8 };
  const LIEGEN = { mumie: 1.95, sandskorpion: 1.65, wuestenkobra: 1.75, schakal: 1.75, grabgeist: 1.7, grabwaechter: 1.85, sandgolem: 2.8, skarabaeus_klein: 1.1, skarabaeus: 2.9, fennek: 1.7 };
  const looks = {}; for (const [k, l] of Object.entries(DESERT_LOOKS)) looks[k] = { ...l, death: 'Death', liegen: LIEGEN[k], ...(LAUF[k] ? { runSpeed: LAUF[k] } : {}), ...LOOK_FX[k] };
  registerLooks(looks);

  // Ereignis vom Host: ein Sonnengrab-Effekt an fester Stelle
  registerFx('f4rf', (view, ev) => {
    const o = { at: V(ev.x, ev.y ?? view.L.heightAt(ev.x, ev.z) + 0.05, ev.z) };
    if (ev.s != null) o.scale = ev.s; if (ev.a != null) o.yaw = ev.a; if (ev.l != null) o.life = ev.l; if (ev.d) o.dir = V(...ev.d);
    rf(view, ev.id, ev.p, o);
    if (ev.p !== 'cast' && view.near(o.at, 18)) sfx(ev.id === 'totenruf' ? 'ambush' : ev.id === 'golemstampf' || ev.id === 'eingraben' || ev.id === 'einsturz' ? 'explode' : 'slam');
  });
  // Warnkreis eines Flächenangriffs: Sandglyphen kreisen, der Innenring zieht sich zusammen (Sandbann); ohne Effekt ein Ring
  registerFx('f4ring', (view, ev) => {
    const y = view.L.heightAt(ev.x, ev.z) + 0.06;
    if (rf(view, 'sandbann', 'area', { at: V(ev.x, y, ev.z), scale: [ev.r, 1, ev.r], life: ev.d })) return;
    const zeichen = hatDG('Warnkreis') ? lib.DG_Warnkreis.parts[0].geo : null, ring = new THREE.Mesh(zeichen || new THREE.RingGeometry(ev.r - 0.2, ev.r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, fog: false })); if (zeichen) ring.scale.set(ev.r, 1, ev.r);
    ring.position.set(ev.x, y, ev.z); ring.renderOrder = 2;
    view.ctx.beams.mesh(ring, ev.d, (o, k) => { o.material.opacity = 0.5 + 0.4 * Math.sin(k * ev.d * 18) ** 2; });
  });
  // Sand bricht aus dem Boden (Auftauchen, Ausbruch, Golemstampfen): Effekt plus etwas Sand
  const sandBurst = (view, ev, n, up) => { const { fx } = view.ctx, y = view.L.heightAt(ev.x, ev.z); fx.emit(V(ev.x, y + 0.3, ev.z), n, 0xd8b070, { speed: up, life: 0.9, gravity: 6, spread: 1 }); };
  const ground = (view, ev, dy = 0.05) => V(ev.x, view.L.heightAt(ev.x, ev.z) + dy, ev.z);
  registerFx('f4sand', (view, ev) => { rf(view, 'eingraben', 'impact', { at: ground(view, ev), scale: Math.max(0.6, ev.r * 0.7) }); sandBurst(view, ev, Math.round(8 + ev.r * 6), 3 + ev.r); sfx('slam'); });
  registerFx('f4staub', (view, ev) => { rf(view, 'mumienhieb', 'impact', { at: ground(view, ev, 0.6), scale: 1.2 }); sandBurst(view, ev, 10, 2); sfx('ambush'); });   // Grabstaub, wenn Mumien aufstehen
  registerFx('f4ausbruch', (view, ev) => { rf(view, 'eingraben', 'impact', { at: ground(view, ev), scale: ev.r * 0.8 }); sandBurst(view, ev, 40, 7); sfx('explode'); if (view.near(V(ev.x, 0, ev.z), ev.r + 5)) view.ctx.shake(0.5); });
  registerFx('f4stampf', (view, ev) => { const at = ground(view, ev); rf(view, 'golemstampf', 'area', { at, scale: [ev.r, 1, ev.r] }); rf(view, 'golemstampf', 'impact', { at, scale: ev.r * 0.5 }); sfx('explode'); if (view.near(at, ev.r + 4)) view.ctx.shake(0.35); });
  // Sandregen (ab Phase 2): Warnkreis am Boden, ein Sandklumpen stürzt von der Decke, Aufprall
  registerFx('f4regen', (view, ev) => {
    const y = view.L.heightAt(ev.x, ev.z), at = V(ev.x, y + 0.06, ev.z), top = Math.min(22, (view.L.ceilAt?.(ev.x, ev.z) ?? y + 24) - y - 2);
    rf(view, 'sandregen', 'area', { at, scale: [ev.r, 1, ev.r], life: ev.d });
    const fall = rf(view, 'sandregen', 'flight', { at: V(ev.x, y + top, ev.z), dir: V(0, -1, 0), scale: 1.5, life: ev.d,
      end: () => { rf(view, 'sandregen', 'impact', { at, scale: ev.r * 0.8 }); sandBurst(view, ev, 14, 3); sfx('slam'); if (view.near(at, ev.r + 4)) view.ctx.shake(0.2); } });
    if (fall) fall.follow = (f) => { const t = Math.min(1, f.age / ev.d); f.root.position.y = y + 0.5 + (top - 0.5) * (1 - t * t); };
  });
  // Sandwirbel um die Spieler
  registerFx('f4wirbel', (view, ev) => { rf(view, 'sandwirbel', 'area', { at: ground(view, ev), scale: [ev.r, 1.2, ev.r], life: ev.d }); sfx('frost'); });
  // Skarabäenschwarm: Käferwolke fliegt vom Boss zum Ziel und fällt dort über es her
  registerFx('f4schwarm', (view, ev) => {
    const a = V(ev.x, ev.y, ev.z), b = V(ev.tx, view.L.heightAt(ev.tx, ev.tz) + 1.0, ev.tz), dir = b.clone().sub(a);
    const f = rf(view, 'kaeferschwarm', 'flight', { at: a.clone(), dir: dir.clone(), scale: 1.6, life: ev.d,
      end: () => { rf(view, 'kaeferschwarm', 'area', { at: V(ev.tx, view.L.heightAt(ev.tx, ev.tz) + 0.05, ev.tz), scale: 2.2, loop: false }); sfx('buzz'); } });
    if (f) f.follow = (s) => { const t = Math.min(1, s.age / ev.d); s.root.position.lerpVectors(a, b, t); s.root.position.y += Math.sin(t * Math.PI) * 2.5; };
    sfx('buzz');
  });
  // Pfeile schießen aus der Pfeilwand quer durch den Gang
  registerFx('f4pfeil', (view, ev) => {
    const y = view.L.heightAt(ev.x, ev.z), c = Math.cos(ev.a), s = Math.sin(ev.a), side = ev.s;   // lokale x-Achse der Pyramide: (c, -s)
    for (let i = 0; i < 3; i++) { const h = 0.9 + i * 0.5, u0 = side * 1.8, u1 = -side * 1.8, A = V(ev.x + c * u0, y + h, ev.z - s * u0), B = V(ev.x + c * u1, y + h, ev.z - s * u1);
      const f = rf(view, 'pfeilfalle', 'flight', { at: A.clone(), dir: B.clone().sub(A), life: 0.32 + i * 0.04, end: () => rf(view, 'pfeilfalle', 'impact', { at: B }) });
      if (f) f.follow = (q) => q.root.position.lerpVectors(A, B, Math.min(1, q.age / (0.32 + i * 0.04)));
      else if (hatDG('Pfeil')) { const m = instantiate('DG_Pfeil'); m.lookAt(B.clone().sub(A)); view.ctx.beams.mesh(m, 0.35, (o, k) => o.position.lerpVectors(A, B, k)); }
      else { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 4).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a2a1a })); view.ctx.beams.mesh(m, 0.35, (o, k) => { o.position.lerpVectors(A, B, k); o.rotation.y = ev.a; }); } }
    sfx('fizzle');
  });
  // Sonnensteine: Ladekreis am Altar, erweckt schießt die Lichtsäule durch die Spitze bis an die Höhlendecke
  registerFx('f4relikt', (view, ev) => {
    const S = view.w4relikt ??= {}, k = ev.i, y = view.L.heightAt(ev.x, ev.z);
    if (ev.st === 1 && !S[k]) S[k] = rf(view, 'reliktstrahl', 'area', { at: V(ev.x, y + 0.05, ev.z), scale: [3.2, 1, 3.2], life: 3600 });
    if (ev.st === 2) { S[k]?.stop?.(); S[k] = 1; const top = (view.L.ceilAt?.(ev.x, ev.z) ?? y + 40); rf(view, 'reliktstrahl', 'beam', { at: V(ev.x, y + 3.2, ev.z), to: V(ev.x, top, ev.z), scale: [1.6, 1, 1.6], life: 3600 }); sfx('explode'); }
  });
  // Heulen eines Schakalrudels: die Schakale in der Nähe heulen mit
  registerFx('f4howl', (view, ev) => {
    for (const v of view.enemies.values()) if (v.key === 'schakal' && !v.die && Math.hypot(v.root.position.x - ev.x, v.root.position.z - ev.z) < 14) { view.play(v, 'Howl', 0.1, true); v.holdT = 1.9; }
  });
}

export async function load({ loadCreature, loadKit, light }) {
  // Dünenglanz: alle Bausteine, dazu zehn Kreaturen und 20 Angriffseffekte. Die früheren Bausätze („Sonnengrab“, die Zusatzmodelle aus
  // „Sonnenfeuer“ samt Sonnentor mit Clip „Open“) werden nur geholt, wenn das neue Kit fehlt.
  const neu = ladeDuenenglanz(loadKit, light), alt = (da, fn) => neu.then(() => DG.da || da() ? null : fn());
  await Promise.all([ladeWasser(light), ladeWasserleben(loadKit, light), neu, loadDesert({ loadCreature: kreaturDG(loadCreature, light), loadKit: (u) => alt(() => lib.SG_Pyramide, () => loadKit(u)), light }, preloadRunes),
    ...SZ.map(n => alt(() => lib['SZ_' + n], () => loadKit(`assets/sonnenfeuer/SZ_${n}.glb`))), alt(() => animated.SZ_Sonnentor, () => loadAnimated('SZ_Sonnentor', 'assets/sonnenfeuer/SZ_Sonnentor.glb'))]);
  await figurStufen(`assets/duenenglanz/figuren${light ? '_mobil' : ''}_fern.bin`, DESERT_FILES, light ? 18 : 26).catch(e => console.warn('Fernstufen der Figuren fehlen', e));
  gangart('mumie', { weit: 1.6 }); gangart('schakal', { weit: 1.6 }); gangart('grabwaechter', { weit: 1.6 }); gangart('sandgolem', { weit: 1.5, sprung: 0.15 });
}

export function build(scene, Q, seed) {
  const layout = makeLayout4(seed);
  layout.script = script4; if (hatDG('Truhe')) layout.chestLid = 'DG_Truhe_Teil0';
  layout.keyHint = 'Das Tor der großen Pyramide öffnen die drei Sonnensteine';
  layout.relicsDone = 0;
  layout.goal = (s) => s.boss === 'dead' ? (layout.holeOpen ? 'Ziel: Spring in das Loch in der Halle – unten wartet das rote Portal zur Hölle' : 'Ziel: Plündere die Truhe am Thron') : s.boss === 'fight' ? 'Ziel: Besiege Kheret, den Skarabäuskönig' : layout.relicsDone >= layout.relics.length ? 'Ziel: Das Tor ist offen – betritt die große Pyramide im Norden' : `Ziel: Erwecke die Sonnensteine in den Pyramiden (${layout.relicsDone}/${layout.relics.length}) – folge den Lichtzeichen`;
  const world = buildWorld4(layout, scene, Q);
  const onObj0 = world.onObj; world.onObj = (ev) => { if (ev.k === 'w4relikt' && ev.st === 2) layout.relicsDone = Math.max(layout.relicsDone, ev.n || 0); if (ev.k === 'w4tor') { layout.relicsDone = layout.relics.length; layout.gateCol.off = true; } if (ev.k === 'w4einsturz') layout.holeOpen = true; onObj0(ev); };
  const reset0 = world.reset; world.reset = () => { layout.relicsDone = 0; layout.gateCol.off = false; layout.holeOpen = false; reset0(); };
  return { layout, world };
}
