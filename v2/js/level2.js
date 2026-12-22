// Ebene 2 – Das Frostschloss: Gegner, Boss-KI, Ablauf und Anbindung (Form siehe levels.js).
// Drei Frostsiegel im Tal halten das Schlosstor versiegelt: Wer in den Runenkreis tritt, startet eine Prüfung (Wellen von
// Gegnern, der Kreis füllt sich, solange jemand darin steht). Sind alle drei gebrochen, zerspringt die Eissperre im Tor.
// Im Schlosshof wartet Hrimgar, der Frostkoloss. Unterwegs: dünnes Eis, Eisgeysire, fallende Eiszapfen, heiße Quellen
// und Lagerfeuer (heilen), Hinterhalte und streifende Wolfsrudel.
// Gegner, Boss und alle Angriffseffekte stammen aus dem Frost-Paket „Raureif“ (raureif.js): jede Figur mit ihren eigenen
// Bewegungen (Heulen, Rundhieb, Blocken, Zwicken, Stampfen, Wurf, Brüllen, Sprung, Salve, Atem, Bodenstoß …) und jeder Angriff
// mit seinem RuneFX-Effekt (Aufladen, Flug, Fläche, Einschlag).
import { ladeWasser } from './wasser.js';
import * as THREE from 'three';
import { registerEnemies, registerProj } from './sim.js';
import { registerLooks, registerProjLooks, registerFx } from './view.js';
import { creatures, lib, animated, loadAnimated, figurStufen } from './assets.js';
// Zusatzmodelle des Frost-Pakets „Nordlicht“ (v2/assets/nordlicht/NZ_*.glb)
const NZ_FIX = ['Tunnel', 'Ruine', 'See', 'Spalte', 'Gipfel', 'Hof', 'Portalbogen', 'Gleis', 'Lore', 'Holzstapel', 'Geroell'], NZ_ANIM = ['Eissperre', 'Minentor', 'Grubenlampe'];
import { sfx } from './audio.js';
import { preloadRunes } from './rune-player.js';
import { registerRuneProj } from './rune-bridge.js';
import { FROST_FILES, FROST_FX_IDS, FROST_LOOKS, loadFrost } from './raureif.js';
export const fx = FROST_FX_IDS;   // Gegnereffekte nur dieser Ebene (Vorwärmen, Grafikspeicher)
import { makeLayout2 } from './layout2.js';
import { ladeReifkrone, ladeFrosteffekte, ladeBewegt, reifkroneDa } from './reifkrone.js';
import { gangart } from './gang.js';
import { buildWorld2 } from './world2.js';

const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const BOSS = 'Hrimgar, der Frostkoloss';

// ================================================================ Angriffseffekte (RuneFX aus Raureif)
// Auf dem Host als Ereignis { t: 'fx', k: 'f3rf' } verschickt, damit alle Spieler denselben Effekt an derselben Stelle sehen.
// id/p = Effekt und Phase, x/y/z = Ort (ohne y: Boden), a = Drehung (Kegel und Linien zeigen sonst nach -Z), s = Größe, l = Dauer, d = Richtung
function rfx(sim, id, p, x, z, o = {}) { sim.io.emit({ t: 'fx', k: 'f3rf', id, p, x: r2(x), z: r2(z), ...o }); }
const yawOf = (rot) => r3(rot + Math.PI);   // Gegner schauen nach +Z, die Effekte nach -Z

// ================================================================ Gegner
// Geschoss von e auf die Brust von T (Eisgeschosse bremsen beim Treffer)
function shoot(sim, e, T, kind, off, speed, dmg, height, fwd, slow = 1.2) {
  const ox = e.x + Math.sin(e.rot) * fwd, oz = e.z + Math.cos(e.rot) * fwd, oy = e.y + height;
  let dx = T.head.x - ox, dy = T.head.y - 0.3 - oy, dz = T.head.z - oz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
  const c = Math.cos(off), s = Math.sin(off);
  sim.shoot(kind, ox, oy, oz, (dx * c - dz * s) * speed, dy * speed, (dx * s + dz * c) * speed, { dmg, src: e.def.name, life: 3.5, slow });
}
// Frostlaterne: hält Abstand, lädt eine Irrlichtflamme auf und schießt sie in gerader Linie
function lanternAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def;
  sim.face(e, T.head.x, T.head.z, dt);
  if (e.cool <= 0 && d < def.range + 2 && !sim.col.blocked(e.x, e.z, T.head.x, T.head.z, 0.2)) sim.setWind(e, def.windup, () => { shoot(sim, e, T, 'f3funke', 0, 12, def.dmg, 1.75, 0.5); e.cool = 2.2 + sim.rng() * 1.2; });
  else if (d > 10) sim.move(e, ux, uz, sp, dt, 1); else if (d < 5) sim.move(e, -ux, -uz, sp, dt, 0);
  else { e.strafe ??= sim.rng() < 0.5 ? 1 : -1; if (sim.rng() < dt * 0.3) e.strafe *= -1; sim.move(e, -uz * e.strafe, ux * e.strafe, sp * 0.5, dt, 0); }
}
// Eisskorpion: spuckt aus der Distanz einen Eisdorn (Attack), springt aus der Nähe an und zwickt (Pinch)
function scorpAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def; sim.face(e, T.head.x, T.head.z, dt);
  e.spitT = (e.spitT ?? 1.5 + sim.rng() * 2) - dt;
  if (d > 6 && d < 15 && e.spitT <= 0 && !sim.col.blocked(e.x, e.z, T.head.x, T.head.z, 0.2)) { e.atk = 0; e.spitT = 3.5 + sim.rng() * 2; sim.setWind(e, 0.6, () => shoot(sim, e, T, 'f3stachel', 0, 16, def.dmg * 0.8, 1.5, 0.6, 0.8)); return; }
  if (d > 6) { sim.move(e, ux, uz, sp, dt, 1); return; }
  if (e.cool <= 0) {
    e.atk = 1;
    sim.setWind(e, def.windup, () => {
      const fx = e.x, fz = e.z, tx = T.head.x - ux * 0.6, tz = T.head.z - uz * 0.6; let t = 0;
      sim.setActive(e, 0.5, (dt2) => { t += dt2 / 0.5; e.x = fx + (tx - fx) * t; e.z = fz + (tz - fz) * t; e.jump = Math.sin(Math.min(1, t) * Math.PI) * 1.4; }, () => { e.jump = 0; if (sim.melee(e, 1.8)) rfx(sim, 'eisstachel', 'impact', e.x + Math.sin(e.rot) * 1.4, e.z + Math.cos(e.rot) * 1.4, { y: r2(e.y + 0.7) }); e.cool = 1.8 + sim.rng(); });
    });
  } else sim.move(e, -uz, ux, sp * 0.5, dt, 0);
}
// Eisspieße: Bannkreis am Boden kündigt sie an, dann brechen Dornen hervor (Schaden, bremst)
function spikes(sim, x, z, r, delay, dmg, src) {
  sim.io.emit({ t: 'fx', k: 'f3ring', x: r2(x), z: r2(z), r, d: delay });
  sim.later(delay, () => { if (sim.done || sim.over) return; for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < r) sim.hurtPlayer(p, dmg, src, { slow: 1.6 }); sim.io.emit({ t: 'fx', k: 'f3spikes', x: r2(x), z: r2(z), r }); });
}
// Frostriese (Elite am dritten Siegel). Angriffe (atk = Bewegung): 0 Keule, 1 Stampfen, 2 Eisbrocken-Wurf, 3 Brüllen
function rieseAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def; sim.face(e, T.head.x, T.head.z, dt, 5);
  e.stompT = (e.stompT ?? 5) - dt; e.throwT = (e.throwT ?? 3) - dt;
  // Brüllen: beim ersten Anblick und einmal bei halber Kraft (ruft dann zwei Frostwölfe)
  const roar = !e.roared || (!e.roared2 && e.hp < e.maxHp * 0.5);
  if (roar && e.cool <= 0) {
    const second = !!e.roared; e.roared = true; if (second) e.roared2 = true; e.atk = 3;
    sim.setWind(e, 0.9, () => {
      rfx(sim, 'frostgeheul', 'area', e.x, e.z, { y: r2(e.y + 0.1), s: 9 }); sim.io.emit({ t: 'fx', k: 'roar', x: r2(e.x), y: r2(e.y + 4), z: r2(e.z) });
      if (second) sim.scaleMobs(['frostwolf', 'frostwolf']).forEach((k, i) => { const a = e.rot + (i ? 1.6 : -1.6), w = sim.spawn(k, e.x + Math.sin(a) * 4, e.z + Math.cos(a) * 4, { camp: e.camp, home: e.home }); w.st = 1; w.target = T; w.tgtT = 4; sim.io.emit({ t: 'fx', k: 'boom', x: r2(w.x), y: r2(sim.L.heightAt(w.x, w.z) + 0.5), z: r2(w.z), r: 1.3, el: 'eis' }); });
      e.cool = 1.2;
    });
    return;
  }
  if (d < 3.6 && e.cool <= 0) {
    e.atk = 0;
    sim.setWind(e, 0.75, () => { const hx = e.x + Math.sin(e.rot) * 2.4, hz = e.z + Math.cos(e.rot) * 2.4; sim.melee(e, 3.8); e.cool = 1.6; rfx(sim, 'riesenstampf', 'impact', hx, hz, { s: 1.3 }); sim.io.emit({ t: 'fx', k: 'thud', x: r2(hx), z: r2(hz), r: 1.5 }); });
  } else if (e.stompT <= 0 && d < 9) {
    e.atk = 1; e.stompT = 7 + sim.rng() * 3; const R = 5.5;
    sim.io.emit({ t: 'fx', k: 'f3ring', x: r2(e.x), z: r2(e.z), r: R, d: 1.0 });
    sim.setWind(e, 1.0, () => { for (const p of sim.alive()) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < R) sim.hurtPlayer(p, def.dmg * 0.8, def.name, { slow: 1.6 }); rfx(sim, 'riesenstampf', 'area', e.x, e.z, { s: R }); sim.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: 3 }); e.cool = 1.2; });
  } else if (e.throwT <= 0 && d > 7 && d < 24 && !sim.col.blocked(e.x, e.z, T.head.x, T.head.z, 0.3)) {
    // Eisbrocken im Bogen: fliegt 1,1 s, zerschellt am Ziel
    e.atk = 2; e.throwT = 6 + sim.rng() * 3;
    sim.setWind(e, 0.95, () => {
      const T2 = 1.1, ox = e.x + Math.sin(e.rot) * 0.8, oz = e.z + Math.cos(e.rot) * 0.8, oy = e.y + 4.3, ty = sim.H(T.head.x, T.head.z) + 0.8;
      sim.shoot('f3brocken', ox, oy, oz, (T.head.x - ox) / T2, (ty - oy) / T2 + 0.5 * 9.8 * T2, (T.head.z - oz) / T2, { dmg: def.dmg, src: def.name, life: 3, slow: 1 }); e.cool = 1.0;
    });
  } else if (d > 2.8) sim.move(e, ux, uz, sp, dt, d > 6 ? 1 : 0);
}
// Zufälliger Punkt im Hof in der Nähe von (x, z)
function nearYard(sim, x, z, spread) {
  const C = sim.L.castle;
  for (let i = 0; i < 8; i++) { const a = sim.rng() * 6.283, d = Math.sqrt(sim.rng()) * spread, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (Math.hypot(px - C.x, pz - C.z) < C.r - 1.8) return [px, pz]; }
  return [C.x + (x - C.x) * 0.7, C.z + (z - C.z) * 0.7];
}

// Endboss. Angriffe (atk = Bewegung des Kolosses): 0 Hieb, 1 Sprung, 2 Kristallsalve, 3 Ruf (Eisdornen, Zapfenregen),
// 4 Frostatem, 5 Bodenstoß (Dornenlinie), 6 Phasenwechsel
function bossAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def, players = sim.alive(), C = sim.L.castle;
  sim.face(e, T.head.x, T.head.z, dt, 4);
  for (const k of ['leapT', 'shardT', 'spikeT', 'breathT', 'stormT', 'slamT']) e[k] = (e[k] ?? { leapT: 5, shardT: 2.5, spikeT: 3.5, breathT: 7, stormT: 6, slamT: 4.5 }[k]) - dt; e.gcd = (e.gcd ?? 0) - dt;
  // Phasenwechsel bei 66 % und 33 %: Brüllen mit Frostnova, Diener aus Eis, ein Ring aus Eisspießen; ab Phase 2 tobt ein Eissturm um ihn
  const frac = e.hp / e.maxHp, phase = frac < 0.33 ? 2 : frac < 0.66 ? 1 : 0;
  if (phase > (e.phase || 0)) {
    e.phase = phase; e.atk = 6; e.gcd = 1.6;
    sim.io.emit({ t: 'fx', k: 'roar', x: r2(e.x), y: r2(e.y + 5), z: r2(e.z) }); sim.io.emit({ t: 'obj', k: 'f3phase', p: phase });
    sim.io.emit({ t: 'ann', l: [phase === 1 ? 'Der Frost erwacht!' : 'Hrimgar ruft den Eissturm!', { t: phase === 1 ? 'Eisspieße brechen aus dem Boden – achtet auf die Kreise' : 'Eiszapfen stürzen vom Himmel – bleibt in Bewegung', c: '#bfe8ff' }], d: 3.2 });
    sim.setWind(e, 1.3, () => {
      rfx(sim, 'phasensturm', 'area', e.x, e.z, { y: r2(e.y + 0.1), s: [9, 3, 9] });   // Säule 12 m hoch
      if (phase === 2) sim.io.emit({ t: 'fx', k: 'f3sturm', r: 7.5 });
      const mobs = sim.scaleMobs(phase === 1 ? ['frostwolf', 'frostwolf', 'schneegeist'] : ['frostritter', 'frostlaterne', 'schneegeist']);
      mobs.forEach((k, i) => { const a = sim.rng() * 6.283 + i * 2.1, w = sim.spawn(k, C.x + Math.cos(a) * (C.r - 3), C.z + Math.sin(a) * (C.r - 3), { camp: 'boss', home: { x: C.x, z: C.z } }); w.st = 1; w.target = T; sim.io.emit({ t: 'fx', k: 'boom', x: r2(w.x), y: 0.6 + C.h, z: r2(w.z), r: 1.6, el: 'eis' }); });
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + sim.rng(); spikes(sim, e.x + Math.cos(a) * 6.5, e.z + Math.sin(a) * 6.5, 2.3, 1.2, def.dmg * 0.85, BOSS); }
    });
    return;
  }
  // Eissturm (ab Phase 2): wer dem Koloss zu nahe kommt, wird ausgekühlt und gebremst
  if (phase >= 2) { e.chillT = (e.chillT ?? 1) - dt; if (e.chillT <= 0) { e.chillT = 1; for (const p of players) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < 7.5) sim.hurtPlayer(p, def.dmg * 0.1, 'Eissturm', { slow: 0.7 }); } }
  if (e.gcd > 0) { if (d > 4) sim.move(e, ux, uz, sp * 0.8, dt, 0); return; }
  if (d < 5 && e.cool <= 0) {
    // Hieb: weiter Rundschlag mit der Eisfaust nach vorn
    e.atk = 0; e.gcd = 0.6;
    sim.setWind(e, 0.7, () => {
      for (const p of players) { const px = p.head.x - e.x, pz = p.head.z - e.z; if (Math.hypot(px, pz) < 5.6 && (px * Math.sin(e.rot) + pz * Math.cos(e.rot)) > 0.2) { sim.hurtPlayer(p, def.dmg, BOSS, { melee: true, slow: 0.8 }); rfx(sim, 'kolosshieb', 'impact', p.head.x - px / Math.hypot(px, pz) * 0.9, p.head.z - pz / Math.hypot(px, pz) * 0.9, { y: r2(p.head.y - 1.0) }); } }
      rfx(sim, 'kolosshieb', 'area', e.x, e.z, { y: r2(e.y + 1.2), s: 5.6, a: yawOf(e.rot) }); sim.io.emit({ t: 'fx', k: 'swing', x: r2(e.x + Math.sin(e.rot) * 3), y: r2(e.y + 2.2), z: r2(e.z + Math.cos(e.rot) * 3) }); e.cool = 1.3;
    });
  } else if (e.spikeT <= 0) {
    // Ruf: Eisspieße unter allen Spielern (und mehr, je wütender er ist)
    e.atk = 3; e.spikeT = 8.5 - phase * 1.5; e.gcd = 1.3;
    sim.setWind(e, 0.9, () => { for (const p of players) spikes(sim, p.head.x, p.head.z, 2.4, 1.4, def.dmg * 0.85, BOSS); for (let i = 0; i < phase * 2; i++) { const [x, z] = nearYard(sim, T.head.x, T.head.z, 7); spikes(sim, x, z, 2.4, 1.5 + i * 0.2, def.dmg * 0.85, BOSS); } });
  } else if (phase >= 2 && e.stormT <= 0) {
    // Zapfenregen: Eiszapfen stürzen herab
    e.atk = 3; e.stormT = 11; e.gcd = 1.4;
    sim.setWind(e, 1.0, () => {
      for (let i = 0; i < 7; i++) {
        const tp = players[i % Math.max(1, players.length)] || T, [x, z] = i < players.length ? [tp.head.x, tp.head.z] : nearYard(sim, tp.head.x, tp.head.z, 8), delay = 1.1 + i * 0.35;
        sim.io.emit({ t: 'fx', k: 'f3zapfen', x: r2(x), z: r2(z), r: 2.6, d: delay });
        sim.later(delay, () => { if (sim.done || sim.over) return; for (const p of sim.alive()) if (Math.hypot(p.head.x - x, p.head.z - z) < 2.6) sim.hurtPlayer(p, def.dmg * 1.0, 'Eiszapfen', { slow: 1 }); });
      }
    });
  } else if (d > 3.5 && d < 13 && e.breathT <= 0) {
    // Frostatem: Kegel aus Eisnebel (bremst stark); in der letzten Phase schwenkt er langsam mit
    e.atk = 4; e.breathT = 9 - phase; e.gcd = 1.2; e.lockFace = true;
    const range = 12.5, half = 0.42, mouth = 5.4;
    sim.io.emit({ t: 'fx', k: 'f3wedge', x: r2(e.x), z: r2(e.z), a: r3(e.rot), range, half, d: 1.05 });
    rfx(sim, 'frostatem', 'cast', e.x + Math.sin(e.rot) * 1.4, e.z + Math.cos(e.rot) * 1.4, { y: r2(e.y + mouth), s: 2.2 });
    sim.setWind(e, 1.05, () => {
      let acc = 0;
      sim.io.emit({ t: 'fx', k: 'f3atem', id: e.id, l: 1.7, range, mouth });
      sim.setActive(e, 1.7, (dt2) => {
        if (e.phase >= 2 && e.target) { const want = Math.atan2(e.target.head.x - e.x, e.target.head.z - e.z); const df = ((want - e.rot + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; e.rot += Math.max(-0.5 * dt2, Math.min(0.5 * dt2, df)); }
        acc += dt2; if (acc < 0.22) return; acc = 0;
        const fx = Math.sin(e.rot), fz = Math.cos(e.rot);
        for (const p of sim.alive()) { const px = p.head.x - e.x, pz = p.head.z - e.z, pd = Math.hypot(px, pz); if (pd < range && pd > 0.5 && (px * fx + pz * fz) / pd > Math.cos(half)) sim.hurtPlayer(p, def.dmg * 0.26, 'Frostatem', { slow: 1.5 }); }
      }, () => { e.lockFace = false; });
    });
  } else if (d > 5 && d < 16 && e.slamT <= 0 && phase >= 1) {
    // Bodenstoß: eine Reihe Eisdornen läuft auf den Spieler zu
    e.atk = 5; e.slamT = 8 - phase; e.gcd = 1.1;
    sim.setWind(e, 0.9, () => {
      const fx = Math.sin(e.rot), fz = Math.cos(e.rot), len = 16, x0 = e.x + fx * 2, z0 = e.z + fz * 2;
      rfx(sim, 'eisdornen', 'area', x0, z0, { s: [2.4, 1, len], a: yawOf(e.rot) }); sim.io.emit({ t: 'fx', k: 'thud', x: r2(x0), z: r2(z0), r: 2.5 });
      const hit = new Set();
      for (let i = 1; i <= 8; i++) sim.later(i / 8 * 1.1, () => { if (sim.done || sim.over) return; const px = x0 + fx * len * i / 8, pz = z0 + fz * len * i / 8; for (const p of sim.alive()) if (!hit.has(p.id) && Math.hypot(p.head.x - px, p.head.z - pz) < 1.7) { hit.add(p.id); sim.hurtPlayer(p, def.dmg * 0.9, BOSS, { slow: 1.2 }); } });
    });
  } else if (d > 6 && d < 18 && e.leapT <= 0) {
    // Sprung auf den Spieler, Einschlag mit Krater und Schockring
    e.atk = 1; e.leapT = 7.5 - phase; e.gcd = 1.0;
    const tx = T.head.x, tz = T.head.z, R = 4.6;
    sim.io.emit({ t: 'fx', k: 'f3ring', x: r2(tx), z: r2(tz), r: R, d: 1.6 });
    sim.setWind(e, 0.75, () => { const fx0 = e.x, fz0 = e.z; let t = 0; sim.setActive(e, 0.85, (dt2) => { t += dt2 / 0.85; e.x = fx0 + (tx - fx0) * t; e.z = fz0 + (tz - fz0) * t; e.jump = Math.sin(Math.min(1, t) * Math.PI) * 4.5; }, () => { e.jump = 0; for (const p of sim.alive()) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < R) sim.hurtPlayer(p, def.dmg * 1.1, BOSS, { slow: 1 }); rfx(sim, 'sprungschlag', 'impact', e.x, e.z, { s: R / 1.35 }); sim.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: 3.5 }); }); });
  } else if (d > 6 && e.shardT <= 0) {
    // Kristallsalve: Fächer aus kreisenden Eiskristallen (ab Phase 2 eine zweite Salve)
    e.atk = 2; e.shardT = 4.5 - phase * 0.5; e.gcd = 1.0;
    rfx(sim, 'kristallsalve', 'cast', e.x + Math.sin(e.rot) * 1.8, e.z + Math.cos(e.rot) * 1.8, { y: r2(e.y + 3.6), s: 1.6 });
    const volley = () => { if (e.st === 5 || !T.alive) return; const n = 4 + (e.phase || 0); for (let i = 0; i < n; i++) shoot(sim, e, T, 'f3kristall', (i - (n - 1) / 2) * 0.17, 13, def.dmg * 0.55, 3.6, 1.8); };
    sim.setWind(e, 0.8, () => { volley(); if (e.phase >= 1) sim.later(0.55, volley); });
  } else if (d > 3.5) sim.move(e, ux, uz, sp * (d > 7 ? 1 : 0.7), dt, d > 7 ? 1 : 0);
}

const SEAL_TIME = 20;
export const script2 = {
  start(sim) {
    const L = sim.L;
    sim.f3 = { seals: L.seals.map(() => ({ st: 0, p: 0, wave: 0, sendT: 0 })), broken: 0, thin: L.thin.map(() => ({ st: 0, t: 0 })), gey: L.geysers.map(g => ({ t: g.ph, st: 0 })), drops: (L.drops || []).map(() => ({ st: 0, t: 0 })), tick: 0, hintT: {} };
    const first = sim.rollScroll();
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
      sim.io.emit({ t: 'fx', k: 'howl', x: r2(a.x), z: r2(a.z) }); sim.io.emit({ t: 'fx', k: 'f3howl', x: r2(a.x), z: r2(a.z) }); sim.io.emit({ t: 'ann', l: ['Aus dem Schnee!'], d: 2 });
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
    // Mineneingang am Fuß des Schlossbergs: verschlossen, bis Hrimgar fällt; dann geht es dort hinab in die Kohlemine
    if (L.mine) for (const p of players) { const [lx, lz] = L.mine.toL(p.head.x, p.head.z);
      if (sim.bossState === 'dead') { if (Math.abs(lx) < 2.0 && lz < 0.9 && lz > -1.3) sim.finish(true); }
      else if (Math.hypot(lx, lz) < 5 && (S.hintT['m' + p.id] || 0) < sim.time) { S.hintT['m' + p.id] = sim.time + 9; sim.io.sendTo(p.id, { t: 'hint', m: 'Ein alter Mineneingang, mit Brettern und Eis verschlossen. Erst wenn Hrimgar fällt, bricht das Eis.' }); } }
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
      sim.io.emit({ t: 'fx', k: 'howl', x: r2(x), z: r2(z) }); sim.io.emit({ t: 'fx', k: 'f3howl', x: r2(x), z: r2(z) });
      return;
    }
  },

  onBossDead(sim, e, y) {
    const L = sim.L;
    sim.spawnPickup('trank', e.x, y, e.z, {}); sim.spawnPickup('trank', e.x, y, e.z, {});
    sim.spawnPickup('muenzen', e.x, y, e.z, { v: Math.round(80 * sim.diff.coins) });
    sim.io.emit({ t: 'ann', l: [`${e.def.name.split(',')[0]} ist besiegt!`, { t: 'Die Truhe am Thron ist entsiegelt. Unten am Schlossberg bricht das Eis vom alten Mineneingang – dort geht es weiter', c: '#bfe8ff' }], d: 7 });
    sim.io.emit({ t: 'obj', k: 'unlock', id: L.bossChest.id });
    sim.io.emit({ t: 'obj', k: 'f3portal' }); if (L.heartCol) L.heartCol.off = true;   // das Herz zerspringt
    if (L.mineCol) L.mineCol.off = true; sim.io.emit({ t: 'obj', k: 'f3mine' });   // der Mineneingang bricht auf
  },

  chestLocked(sim, c) { return c.id === sim.L.bossChest.id && sim.bossState !== 'dead' ? 'Die Truhe ist versiegelt. Besiege zuerst Hrimgar.' : null; },
};


// ================================================================ Darstellung der Angriffe (RuneFX)
// Teile, die in einer Schleife laufen, brauchen eine Dauer; alle anderen spielen einmal
const LOOPS = new Set(['geisterhauch/area', 'frostatem/area', 'eissturm/area', 'zapfenregen/area', 'zapfenregen/flight', 'bannkreis/area']);
const CAM = new THREE.Vector3();
function rf(view, id, part, o = {}) {
  if (!view.runeFX?.has(id, part)) return null;
  if (LOOPS.has(id + '/' + part)) o.life ??= 1; else o.loop = false;
  // Nicht direkt vor den Augen aufblitzen (blendet in der Brille): nahe Effekte rücken ab und werden kleiner
  if (o.at && part !== 'area') { view.ctx.camera.getWorldPosition(CAM); const d = o.at.distanceTo(CAM); if (d < 1.4) { const k = Math.max(0.3, d / 1.4); o.at = CAM.clone().add(o.at.clone().sub(CAM).setLength(1.4)); if (typeof o.scale === 'number') o.scale *= k; else if (o.scale == null) o.scale = k; } }
  return view.runeFX.play(id, part, o);
}
// Punkt vor einem Gegner (in Blickrichtung) und seine Blickrichtung
const front = (v, d, y = 0) => V(v.root.position.x + Math.sin(v.root.rotation.y) * d, v.root.position.y + y, v.root.position.z + Math.cos(v.root.rotation.y) * d);
const ahead = (v, dy = 0) => V(Math.sin(v.root.rotation.y), dy, Math.cos(v.root.rotation.y)).normalize();

// Feinabstimmung zu den Clips der Reifkrone. liegen: Sekunden bis zum Auflösen (Sterbeclip bis zum Ende, dann kurz still); runSpeed, walkSpeed:
// Tempo des Laufclips. Ohne Rutschen der Füße läuft der Clip bei Tempo 1 mit 1,25 (Wolf), 1,03 (Ritter), 1,29 (Riese), 1,49 (Koloss) und 0,40/1,94 m/s (Fuchs)
const FEIN = { frostwolf: { liegen: 1.7, runSpeed: 2.6 }, frostritter: { liegen: 1.9, runSpeed: 2.0 }, schneegeist: { liegen: 1.6, fall: [0.1, 0.7] }, frostlaterne: { liegen: 1.5 }, eisskorpion: { liegen: 1.6, runSpeed: 1.6 },
  frostriese: { liegen: 2.7, runSpeed: 1.8 }, koloss: { liegen: 3.5, runSpeed: 1.8 }, polarfuchs: { liegen: 1.4, runSpeed: 2.4, walkSpeed: 2.2 } };
// Für die Gegner mit eingebauter KI hängen die Effekte an Ausholen, Zuschlagen und Ende (siehe view.js, look.fx)
const LOOK_FX = {
  // Frostwolf: Biss am Ende des Sprungs, gelegentliches Heulen im Stand
  frostwolf: { graze: 'Howl', alt: ['Attack', 'Attack2'], fx: { end: (view, v, prev) => { if (prev === 3) rf(view, 'wolfsbiss', 'impact', { at: front(v, 1.3, 0.75), dir: ahead(v) }); } } },
  // Frostritter: senkrechter Hieb (Attack) oder Rundhieb (Sweep), blockt manchmal statt zu zucken
  frostritter: { alt: ['Attack', 'Attack', 'Sweep'], hitAlt: ['Block', 0.35], fx: {
    wind: (view, v) => { if (v.altClip === 'Sweep') rf(view, 'eisklinge', 'area', { at: front(v, 0, 1.1), scale: [2.3, 1, 2.3], yaw: v.root.rotation.y + Math.PI }); },
    end: (view, v, prev) => { if (prev !== 2) return; if (v.altClip === 'Sweep') rf(view, 'eisklinge', 'impact', { at: front(v, 1.6, 1.0) }); else { rf(view, 'eisklinge', 'cast', { at: front(v, 1.2, 1.3), dir: ahead(v) }); rf(view, 'eisklinge', 'impact', { at: front(v, 1.9, 0.9) }); } } } },
  // Schneegeist: lädt mit Cast einen Frosthauch auf, stößt herab und haucht im Flug
  schneegeist: { windClip: 'Cast', fx: {
    wind: (view, v) => rf(view, 'geisterhauch', 'cast', { at: front(v, 0.5, 1.6), dir: ahead(v) }),
    active: (view, v) => { const f = rf(view, 'geisterhauch', 'area', { at: front(v, 0.6, 1.5), dir: ahead(v, -0.25), scale: 3.2, life: 0.75 }); if (f) f.follow = (s) => { s.root.position.copy(front(v, 0.6, 1.5)); view.runeFX.aim(s, ahead(v, -0.25)); }; },
    end: (view, v, prev) => { if (prev === 3) rf(view, 'geisterhauch', 'impact', { at: front(v, 0.9, 1.3) }); } } },
  // Frostlaterne: die Flamme wächst beim Ausholen
  frostlaterne: { fx: { wind: (view, v) => rf(view, 'frostfunke', 'cast', { at: front(v, 0.5, 1.75 + (v.look.lift || 0)), dir: ahead(v) }) } },
  // Eisskorpion: Attack = Eisdorn spucken, Pinch = anspringen und zwicken
  eisskorpion: { attacks: ['Attack', 'Pinch'] },
  // Frostriese: Keule, Stampfen, Wurf (Eisbrocken wächst in der Hand), Brüllen
  frostriese: { fx: { wind: (view, v) => { if (v.atk === 2) rf(view, 'eisbrocken', 'cast', { at: front(v, 0.8, 4.3), scale: 1.2 }); } } },
  // Koloss: Glühen zum Aufladen der Kristallsalve kommt vom Host; hier nur der Hieb-Schweif
  koloss: {},
  polarfuchs: { graze: 'Eating', run: 'Gallop', hit: 'Hit' },
};

// ================================================================ Anbindung
export const meta = { id: 2, ambient: 'frost' };

export function register() {
  registerEnemies({
    frostwolf: { name: 'Frostwolf', hp: 66, speed: 4.5, walk: 1.3, radius: 0.6, hc: 0.75, dmg: 12, ai: 'lunge', aggro: 19, range: 1.7, windup: 0.45 },
    schneegeist: { name: 'Schneegeist', hp: 30, speed: 4.3, walk: 1.6, radius: 0.5, hc: 1.2, dmg: 8, ai: 'flyer', aggro: 17, fly: 0.5, windup: 0.5 },
    frostlaterne: { name: 'Frostlaterne', hp: 52, speed: 2.5, walk: 0.9, radius: 0.55, hc: 1.4, dmg: 11, ai: lanternAI, aggro: 17, range: 12, windup: 0.75 },
    frostritter: { name: 'Frostritter', hp: 112, speed: 2.9, walk: 1.0, radius: 0.6, hc: 1.25, dmg: 16, ai: 'chaser', aggro: 14, range: 2.0, windup: 0.6 },
    eisskorpion: { name: 'Eisskorpion', hp: 60, speed: 3.3, walk: 1.0, radius: 0.8, hc: 0.65, dmg: 11, ai: scorpAI, aggro: 15, range: 1.6, windup: 0.45 },
    frostriese: { name: 'Frostriese', hp: 460, speed: 2.7, walk: 1.0, radius: 1.3, hc: 2.4, dmg: 22, ai: rieseAI, aggro: 18 },
    polarfuchs: { name: 'Polarfuchs', hp: 15, speed: 6.5, walk: 1.2, radius: 0.3, hc: 0.35, ai: 'critter' },
    koloss: { name: BOSS, hp: 2000, speed: 3.0, walk: 1.1, radius: 2.2, hc: 3.2, dmg: 23, ai: bossAI, aggro: 26, boss: true },
  });
  // Geschosse: Irrlichtflamme der Laterne, Eisdorn des Skorpions, Eisbrocken des Riesen, Kristalle des Kolosses
  registerProj({ f3funke: { r: 0.2, enemy: true }, f3stachel: { r: 0.16, enemy: true }, f3brocken: { r: 0.55, g: 9.8, enemy: true }, f3kristall: { r: 0.2, enemy: true } });
  registerProjLooks({ f3funke: [0x8adcff, 0.8, 2], f3stachel: [0xbff4ff, 0.6, 1], f3brocken: [0xcfeaff, 1.2, 2], f3kristall: [0xa8e8ff, 0.8, 2] });
  registerRuneProj('f3funke', 'frostfunke', 1, 1, 0x8adcff); registerRuneProj('f3stachel', 'eisstachel', 1, 1, 0xbff4ff);
  registerRuneProj('f3brocken', 'eisbrocken', 1.6, 1.2, 0xcfeaff); registerRuneProj('f3kristall', 'kristallsalve', 1, 1, 0xa8e8ff);
  // Aussehen: Raureif-Looks plus eigene Bewegungen und Effekte je Gegner; alle Figuren spielen ihren eigenen Sterbe-Clip
  const looks = {}; for (const [k, l] of Object.entries(FROST_LOOKS)) looks[k] = { ...l, death: 'Death', ausklang: true, ...LOOK_FX[k], ...FEIN[k] };
  registerLooks(looks);

  // Ereignis vom Host: ein Raureif-Effekt an fester Stelle
  registerFx('f3rf', (view, ev) => {
    const o = { at: V(ev.x, ev.y ?? view.L.heightAt(ev.x, ev.z) + 0.05, ev.z) };
    if (ev.s != null) o.scale = ev.s; if (ev.a != null) o.yaw = ev.a; if (ev.l != null) o.life = ev.l; if (ev.d) o.dir = V(...ev.d);
    rf(view, ev.id, ev.p, o);
    if (ev.p !== 'cast' && view.near(o.at, 18)) sfx(ev.id === 'frostgeheul' ? 'ambush' : ev.id === 'phasensturm' || ev.id === 'sprungschlag' ? 'explode' : 'frost');
  });
  // Ansage eines Flächenangriffs: Bannkreis am Boden (pulsiert und zieht sich zusammen)
  registerFx('f3ring', (view, ev) => rf(view, 'bannkreis', 'area', { at: V(ev.x, view.L.heightAt(ev.x, ev.z) + 0.06, ev.z), scale: [ev.r, 1, ev.r], life: ev.d }));
  // Eisdornen brechen aus dem Boden: ein großer in der Mitte, kleinere ringsum, dazu Staub
  registerFx('f3spikes', (view, ev) => {
    const y = view.L.heightAt(ev.x, ev.z), n = Math.round(2 + ev.r);
    rf(view, 'eisdornen', 'impact', { at: V(ev.x, y, ev.z), scale: 0.9 + ev.r * 0.25 });
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random(), d = ev.r * (0.45 + Math.random() * 0.35), x = ev.x + Math.cos(a) * d, z = ev.z + Math.sin(a) * d; rf(view, 'eisdornen', 'impact', { at: V(x, view.L.heightAt(x, z), z), scale: 0.6 + Math.random() * 0.35 }); }
    rf(view, 'riesenstampf', 'impact', { at: V(ev.x, y + 0.05, ev.z), scale: ev.r * 0.6 });
    sfx('frost'); if (view.near(V(ev.x, y, ev.z), ev.r + 5)) view.ctx.shake(0.25);
  });
  // Zapfenregen: Warnkreis, fallender Eiszapfen, Zersplittern
  registerFx('f3zapfen', (view, ev) => {
    const y = view.L.heightAt(ev.x, ev.z), at = V(ev.x, y + 0.06, ev.z);
    rf(view, 'zapfenregen', 'area', { at, scale: [ev.r, 1, ev.r], life: ev.d });
    const fall = rf(view, 'zapfenregen', 'flight', { at: V(ev.x, y + 24, ev.z), dir: V(0, -1, 0), scale: 1.6, life: ev.d,
      end: () => { rf(view, 'zapfenregen', 'impact', { at, scale: ev.r * 0.8 }); sfx('frost'); if (view.near(at, ev.r + 4)) view.ctx.shake(0.2); } });
    if (fall) fall.follow = (f) => { const t = Math.min(1, f.age / ev.d); f.root.position.y = y - 0.2 + 24 * (1 - t * t); };   // die Spitze liegt im Ursprung des Modells
  });
  // Frostatem: Kegel aus Eisnebel vom Maul des Kolosses, folgt seinem Kopf
  registerFx('f3atem', (view, ev) => {
    const v = view.enemies.get(ev.id); if (!v) return;
    const dirOf = () => { const fx = Math.sin(v.root.rotation.y), fz = Math.cos(v.root.rotation.y); return V(fx * ev.range, -ev.mouth + 0.6, fz * ev.range).normalize(); };
    const f = rf(view, 'frostatem', 'area', { at: front(v, 1.6, ev.mouth), dir: dirOf(), scale: Math.hypot(ev.range, ev.mouth), life: ev.l });
    if (f) f.follow = (s) => { if (v.die) { s.stop(); return; } s.root.position.copy(front(v, 1.6, ev.mouth)); view.runeFX.aim(s, dirOf()); };
    sfx('frost');
  });
  // Eissturm um den Koloss (ab Phase 2), bis er fällt
  registerFx('f3sturm', (view, ev) => {
    const f = rf(view, 'eissturm', 'area', { at: V(0, -100, 0), scale: [ev.r, 1.6, ev.r], life: 900 });
    if (f) f.follow = (s) => { const b = view.enemies.get(view.bossId); if (!b || b.die || b.dead) { s.stop(); return; } s.root.position.copy(b.root.position); };
  });
  // Heulen der Wölfe (Hinterhalt, Rudel): Kälteringe am Ort, die Wölfe in der Nähe heulen mit
  registerFx('f3howl', (view, ev) => {
    rf(view, 'frostgeheul', 'area', { at: V(ev.x, view.L.heightAt(ev.x, ev.z) + 0.1, ev.z), scale: 7 });
    for (const v of view.enemies.values()) if (v.key === 'frostwolf' && !v.die && Math.hypot(v.root.position.x - ev.x, v.root.position.z - ev.z) < 14) { view.play(v, 'Howl', 0.1, true); v.holdT = 1.8; }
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

export async function load({ loadCreature, loadKit, light }) {
  const kit = ladeReifkrone(loadKit, light), bewegt = (n) => kit.then(() => ladeBewegt(n, light, loadAnimated)).then(ok => ok || loadAnimated('NZ_' + n, `assets/nordlicht/NZ_${n}.glb`));
  // Raureif: Bausteine, alle acht Kreaturen und die 17 Angriffseffekte
  // dazu die Zusatzmodelle aus „Nordlicht“: feste (Tunnel, Ruine, See, Spalte, Gipfel, Hof, Frost-Minenteile) als Bausteine,
  // bewegte (Eissperre „Open“, Minentor „Break“, Grubenlampe „Idle“) mit ihren Clips
  await Promise.all([kit, ladeWasser(light), loadFrost({ loadCreature, loadKit: (u) => kit.then(() => reifkroneDa() || lib.RF_Mauer ? null : loadKit(u)), light }, ids => ladeFrosteffekte(ids, light, preloadRunes)),
    ...NZ_FIX.map(n => kit.then(() => reifkroneDa() || lib['NZ_' + n] ? null : loadKit(`assets/nordlicht/NZ_${n}.glb`))),
    ...NZ_ANIM.map(n => animated['NZ_' + n] ? null : bewegt(n)),
    creatures.stag ? null : loadCreature('stag', `assets/morgenhain/stag${light ? '_mobil' : ''}.glb`).catch(() => loadCreature('stag', 'assets/creatures/stag.glb'))]);   // der Hirsch lebt auch hier
  await figurStufen(`assets/reifkrone/figuren${light ? '_mobil' : ''}_fern.bin`, FROST_FILES, light ? 18 : 26).catch(e => console.warn('Fernstufen der Figuren fehlen', e));
  gangart('frostwolf', { weit: 1.7 }); gangart('frostritter', { weit: 1.6 }); gangart('eisskorpion', { weit: 1.5, sprung: 0 }); gangart('frostriese', { weit: 1.5, sprung: 0 }); gangart('koloss', { weit: 1.45, sprung: 0 });
}

export function build(scene, Q, seed) {
  const layout = makeLayout2(seed);
  layout.script = script2;
  layout.keyHint = 'Das Schlosstor ist von drei Frostsiegeln versiegelt';
  layout.sealsBroken = 0;
  // Zieltext für die Zauberliste. s = { key, boss }
  layout.goal = (s) => s.boss === 'dead' ? 'Ziel: Plündere die Truhe am Thron und steig in den Mineneingang am Fuß des Schlossbergs' : s.boss === 'fight' ? 'Ziel: Besiege Hrimgar, den Frostkoloss' : layout.sealsBroken >= layout.seals.length ? 'Ziel: Das Tor ist offen – betritt den Hof des Frostschlosses im Norden' : `Ziel: Brich die Frostsiegel im Tal (${layout.sealsBroken}/${layout.seals.length}) – folge den Lichtkreisen`;
  const world = buildWorld2(layout, scene, Q);
  const onObj0 = world.onObj; world.onObj = (ev) => { if (ev.k === 'siegel' && ev.st === 2) layout.sealsBroken = Math.max(layout.sealsBroken, ev.n || 0); if (ev.k === 'frosttor') { layout.sealsBroken = layout.seals.length; layout.gateCol.off = true; } if (ev.k === 'f3mine' && layout.mineCol) layout.mineCol.off = true; if (ev.k === 'f3portal' && layout.heartCol) layout.heartCol.off = true; onObj0(ev); };   // Kollision auch beim Mitspieler freigeben
  const reset0 = world.reset; world.reset = () => { layout.sealsBroken = 0; layout.gateCol.off = false; if (layout.heartCol) layout.heartCol.off = false; if (layout.mineCol) layout.mineCol.off = false; reset0(); };
  return { layout, world };
}
