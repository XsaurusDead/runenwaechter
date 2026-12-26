// Ebene 5 – Der Höllenschlund: Endboss in der Lavahalle. Gegner, Boss-KI, Ablauf und Anbindung (Form siehe levels.js).
import { ladeHimmel, bilderFuer } from './himmel.js';
import { figurStufen, lib } from './assets.js';
import { gangart } from './gang.js';
import { registerEnemies, registerProj } from './sim.js';
import { MINI, MINI_LOOKS, ladeMini, lagerDeko } from './minibosse.js';
import { malEreignis, maleNeu } from './wegmale.js';
import * as THREE from 'three';
import { registerLooks, registerProjLooks, registerFx, registerMuster } from './view.js';
import { makeLayout5, PLAT_R } from './layout5.js';
import { buildWorld5 } from './world5.js';
import { FAUNA, loadFauna, addFauna } from './fauna.js';
import { ladeLebenswelt, planeWelt, belebe } from './lebenswelt.js';
import { steer, fireball, eruption, meteors, tornados, near, wave, circle, combo, charge, breathHit, hitCircle, hitCone, beside, emitRing, thud, roar, pick, trail, AIR, GROUND, updateFire, rebirth, himmelssturz, stagger, werk, arena, PHOENIX, registerBossFx } from './feuerkampf.js';
import { LAVA, LUFT, LAND, kennt, schlangen } from './drachenmuster.js';
import './drachenbild.js';
import { registerRuneProj } from './rune-bridge.js';
import { preloadRunes } from './rune-player.js';
import { AZGOR_FILES_LIGHT, AZGOR_FX_IDS, azgorRegister, loadAzgor } from './azgoroth.js';
import { GT, ladeGlutthron, baueGlutthron } from './glutthron.js';
import { ladeArena } from './arenen.js';
import { ladeBauten } from './bauten.js';
import { GT_FILES, GT_FX_IDS, ladeGegner, gegnerAnmelden } from './glutgegner.js';
export const fx = [...AZGOR_FX_IDS, ...GT_FX_IDS];   // Gegnereffekte nur dieser Ebene (Vorwärmen, Grafikspeicher)

const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const BOSS = 'Azgoroth, der Lavadrache';

// ================================================================ Gegner
// Glutkobold: läuft auf den Spieler zu und schlägt mit der Keule
function impAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def;
  sim.face(e, T.head.x, T.head.z, dt, 10);
  if (d < def.range && e.cool <= 0) sim.setWind(e, def.windup, () => { sim.melee(e, def.range + 0.5); e.cool = 0.9 + sim.rng() * 0.5; });
  else if (d > Math.max(def.range * 0.8, def.abst || 0)) { const [wx, wz] = steer(sim, e, T), mx = wx - e.x, mz = wz - e.z, ml = Math.hypot(mx, mz) || 1, w = Math.sin(sim.time * 3 + e.id) * 0.35; sim.face(e, wx, wz, dt, 10); sim.move(e, mx / ml + w * mz / ml, mz / ml - w * mx / ml, sp, dt, 1); }
}
// Schwefelkobold: hält Abstand und spuckt Glutbälle in gerader Linie
function spitterAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def;
  sim.face(e, T.head.x, T.head.z, dt);
  if (e.cool <= 0 && d < def.range + 2 && !sim.col.blocked(e.x, e.z, T.head.x, T.head.z, 0.2)) {
    sim.setWind(e, def.windup, () => { fireball(sim, e, T, 0, 11, def.dmg, def.mund || 0.95, 0.5, def.proj); e.cool = 2.3 + sim.rng() * 1.2; });
  } else if (d > 10) { const [wx, wz] = steer(sim, e, T); sim.move(e, wx - e.x, wz - e.z, sp, dt, 1); } else if (d < 5.5) sim.move(e, -ux, -uz, sp, dt, 0);
  else { e.strafe ??= sim.rng() < 0.5 ? 1 : -1; if (sim.rng() < dt * 0.3) e.strafe *= -1; sim.move(e, -uz * e.strafe, ux * e.strafe, sp * 0.5, dt, 0); }
}
// Endboss, erste Form. Angriffe (atk = Nummer der Bewegung, siehe azgoroth.js): 0 Prankenhieb, 1 Sprung, 2 Glutbälle, 3 Ruf (Eruptionen,
// Meteore, Feuertornados), 4 Feueratem, 5 Schwanzfeger, 6 Lavaspur, 7 Biss, 8 Krallenfolge, 9 Flügelböe, 10 Sturmlauf, 11 Feuerwalze,
// 12 Erdspalter, 13 Speerbann, 14 Obsidianpanzer (platzt: 16), 15 benommen.
// phase 0–2 = Stufe (66 % und 33 % Leben). Fällt er, steht er als Phönixdrache wieder auf (rebirth in feuerkampf.js).
export const DRAGON = {
  hieb(sim, e, T, ph) { e.atk = 0; e.tm.hieb = 1.8; e.gcd = 0.5; sim.setWind(e, 0.65, () => hitCone(sim, e, 5.2, 0.35, e.def.dmg)); },
  biss(sim, e, T, ph) { e.atk = 7; e.tm.biss = 3.5; e.gcd = 0.4; sim.setWind(e, 0.45, () => hitCone(sim, e, 5.5, 0.72, e.def.dmg * 0.75)); },
  // Krallenfolge: drei Hiebe, er setzt jedes Mal nach
  folge(sim, e, T, ph) { e.tm.folge = 7 - ph; e.gcd = 0.7; combo(sim, e, 8, 2 + (ph > 0 ? 1 : 0)); },
  // Schwanzfeger: Rundumschlag, der rote Ring um den Drachen zeigt die Reichweite
  schwanz(sim, e, T, ph) { e.atk = 5; e.tm.schwanz = 7 - ph; e.gcd = 0.8; const R = 6.4; emitRing(sim, e.x, e.z, R, 0.95); sim.setWind(e, 0.95, () => { hitCircle(sim, e.x, e.z, R, e.def.dmg * 0.85, BOSS); thud(sim, e, R); }); },
  // Flügelböe: zwei Druckwellen nach vorn, wer getroffen wird, ist kurz verlangsamt
  boee(sim, e, T, ph) {
    e.atk = 9; e.tm.boee = 9 - ph; e.gcd = 1.0; e.lockFace = true; e.rot = Math.atan2(T.head.x - e.x, T.head.z - e.z); const a = e.rot, D = 0.8;
    sim.io.emit({ t: 'fx', k: 'l3wedge', x: r2(e.x), z: r2(e.z), a: r3(a), range: 10, half: 0.8, d: D + 0.55, n: 0.1 });
    const gust = () => { if (e.st === 5) return; hitCone(sim, e, 10, Math.cos(0.8), e.def.dmg * 0.45, { slow: 1.2 }, a); };
    sim.setWind(e, D, () => { gust(); sim.later(0.55, gust); });
  },
  // Lavaschlangen: zwei Reihen von Eruptionen winden sich umeinander und kreuzen sich beim Spieler
  spur(sim, e, T, ph) {
    e.atk = 6; e.tm.spur = 9 - ph * 1.5; e.gcd = 1.0;
    sim.setWind(e, 0.7, () => schlangen(sim, e, T, ph));
  },
  // Lavaeruptionen unter und um die Spieler
  ausbruch(sim, e, T, ph) {
    e.atk = 3; e.tm.ausbruch = 10.5 - ph * 1.5; e.gcd = 1.3;
    sim.setWind(e, 0.9, () => { for (const p of sim.alive()) eruption(sim, p.head.x, p.head.z, 1.5, e.def.dmg * 0.9); for (let i = 0; i < 2 + ph; i++) { const [x, z] = near(sim, T.head.x, T.head.z, 7); eruption(sim, x, z, 1.5 + i * 0.25, e.def.dmg * 0.9); } });
  },
  meteore(sim, e, T, ph) { e.atk = 3; e.tm.meteore = 13; e.gcd = 1.5; sim.setWind(e, 1.0, () => meteors(sim, T, 7, e.def.dmg * 1.05)); },
  tornado(sim, e, T, ph) { e.atk = 3; e.tm.tornado = 16; e.gcd = 1.2; roar(sim, e); sim.setWind(e, 1.0, () => tornados(sim, T, 1 + ph, e.def.dmg * 0.45)); },
  // Feueratem: bleibt in der angesagten Richtung stehen (in der letzten Stufe schwenkt er langsam mit)
  atem(sim, e, T, ph) {
    e.atk = 4; e.tm.atem = 9.5 - ph; e.gcd = 1.2; e.lockFace = true; e.rot = Math.atan2(T.head.x - e.x, T.head.z - e.z); const range = 13, half = 0.42;
    sim.io.emit({ t: 'fx', k: 'l3wedge', x: r2(e.x), z: r2(e.z), a: r3(e.rot), range, half, d: 1.05 });
    sim.setWind(e, 1.05, () => { let acc = 0;
      sim.setActive(e, 1.7, (dt2) => {
        if (ph >= 2 && e.target) { const want = Math.atan2(e.target.head.x - e.x, e.target.head.z - e.z); let df = ((want - e.rot + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; e.rot += Math.max(-0.55 * dt2, Math.min(0.55 * dt2, df)); }
        acc += dt2; if (acc < 0.22) return; acc = 0; breathHit(sim, e, e.rot, range, half, e.def.dmg * 0.3);
      }, () => { e.lockFace = false; });
    });
  },
  // Feuerwalze: der Kopf schwenkt den Strahl von rechts nach links, der Keil zeigt die ganze Fläche
  walze(sim, e, T, ph) {
    e.atk = 11; e.tm.walze = 11 - ph; e.gcd = 1.0; e.lockFace = true; e.rot = Math.atan2(T.head.x - e.x, T.head.z - e.z); const range = 13, half = 0.34, sw = 0.85, dur = 1.35;
    sim.io.emit({ t: 'fx', k: 'l3wedge', x: r2(e.x), z: r2(e.z), a: r3(e.rot), range, half: sw + half, d: 0.9, n: dur });
    sim.setWind(e, 0.9, () => { let t = 0, acc = 0.15; sim.setActive(e, dur, (dt2) => { t = Math.min(1, t + dt2 / dur); acc += dt2; if (acc < 0.15) return; acc = 0; breathHit(sim, e, e.rot - sw + 2 * sw * t, range, half, e.def.dmg * 0.5); }, () => { e.lockFace = false; }); });
  },
  // Sprung auf den Spieler, aus dem Bauch tropft Feuer auf seinen Weg; Einschlag im roten Ring; ab der zweiten Stufe mit Feuerwelle (überspringen)
  sprung(sim, e, T, ph) {
    e.atk = 1; e.tm.sprung = 8.5 - ph; e.gcd = 0.9; const tx = T.head.x, tz = T.head.z, R = 4.6; emitRing(sim, tx, tz, R, 1.5);
    sim.setWind(e, 0.75, () => { const fx = e.x, fz = e.z; let t = 0, acc = 0.05;
      sim.setActive(e, 0.75, (dt2) => { t = Math.min(1, t + dt2 / 0.75); e.x = fx + (tx - fx) * t; e.z = fz + (tz - fz) * t; e.jump = Math.sin(t * Math.PI) * 4; if ((acc -= dt2) <= 0 && t < 0.85) { acc = 0.14; trail(sim, e.x, e.z, 1.2, 2.6); } },
        () => { e.jump = 0; hitCircle(sim, e.x, e.z, R, e.def.dmg * 1.2, BOSS); thud(sim, e, R); beside(sim, e); if (ph >= 1) wave(sim, e.x, e.z, e.def.dmg * 0.6); if (ph >= 2) for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.6; eruption(sim, e.x + Math.cos(a) * 6, e.z + Math.sin(a) * 6, 1.2, e.def.dmg * 0.9); } }); });
  },
  // Sturmlauf mit gesenkten Hörnern entlang der roten Bahn; an einer Basaltsäule bleibt er benommen stehen
  sturm(sim, e, T, ph) { e.tm.sturm = 9.5 - ph; e.gcd = 0.9; charge(sim, e, T, 10, (crash) => { if (crash) stagger(sim, e, 2.6); }); },
  // Fächer aus Glutbällen (ab der zweiten Stufe eine zweite Salve)
  salve(sim, e, T, ph) {
    e.atk = 2; e.tm.salve = 5.5 - ph * 0.5; e.gcd = 1.0;
    const volley = (lead) => { if (e.st === 5 || !T.alive) return; const n = 3 + ph; for (let i = 0; i < n; i++) fireball(sim, e, T, (i - (n - 1) / 2) * 0.2, 12.5, e.def.dmg * 0.6, 2.8, 4.2, 'hglut', lead); };
    sim.setWind(e, 0.8, () => { volley(0); if (ph >= 1) sim.later(0.55, () => volley(0.7)); });
  },
  // Erdspalter: zwei (später drei) Prankenschläge, die Halle bricht abwechselnd in vier von acht Keilen auf – immer in den dunklen Keil daneben
  spalter(sim, e, T, ph) {
    e.atk = 12; e.tm.spalter = 15 - ph * 1.5; e.gcd = 1.1; e.lockFace = true; e.rot = Math.atan2(T.head.x - e.x, T.head.z - e.z); const K = werk(sim, e), n = ph >= 1 ? 3 : 2, A = Math.PI / 4;
    const keile = (i, d) => { for (let j = 0; j < 4; j++) K.kegel(15, A * 0.48, d, 0.95, { dreh: (j * 2 + i % 2) * A, src: 'Erdspalter' }); };
    K.hinweis('spalter', 'Erdspalter! Wechsle nach jedem Schlag in den Keil daneben.'); keile(0, 1.15);
    sim.setWind(e, 1.15, () => { let i = 0; const schlag = () => { thud(sim, e, 4); if (++i < n) keile(i, 1.0); }; schlag(); let t = 0; sim.setActive(e, (n - 1) + 0.12, (dt2) => { t += dt2; if (t >= i && i < n) schlag(); }, () => { e.lockFace = false; }); });
  },
  // Speerbann: fünf Obsidianspeere stecken im Ring um den Spieler und ziehen einen Flammenstern; sicher ist die Mitte – oder weit draußen
  speere(sim, e, T, ph) {
    e.atk = 13; e.tm.speere = 14 - ph * 2; e.gcd = 1.0; const K = werk(sim, e), F = 0.6, D = 1.05 - ph * 0.1;
    K.hinweis('speere', 'Speerbann! Bleib genau in der Mitte des Sterns oder lauf ganz hinaus.');
    sim.setWind(e, 0.8, () => { for (const p of ph >= 2 ? sim.alive().slice(0, 2) : [T]) {
      const [vx, vz] = K.voraus(p, 0.35), R = 5.6, [x, z] = arena(vx, vz, PLAT_R - 6.5), g = K.rnd(Math.PI * 2), P = [0, 1, 2, 3, 4].map(i => { const a = g + i * Math.PI * 0.4; return [x + Math.sin(a) * R, z + Math.cos(a) * R]; });
      K.fx('speere', { x: r2(x), z: r2(z), g: r3(g), r: R, d: F, l: r2(D) });
      P.forEach(([px, pz], i) => { K.kreis(px, pz, 1.2, F, 0.45, { art: 'nichts', src: 'Obsidianspeer' }); const [qx, qz] = P[(i + 2) % 5], l = Math.hypot(qx - px, qz - pz); K.linie(px, pz, Math.atan2(qx - px, qz - pz), l, 1.25, F + D, 0.9, { v: 60, src: 'Flammenstern' }); });
      if (ph >= 1) K.spaeter(F + D + 0.1, () => P.forEach(([px, pz]) => K.kreis(px, pz, 2.1, 0.85, 0.6, { art: 'ausbruch', src: 'Obsidianspeer' })));
    } });
  },
  // Obsidianpanzer: er hüllt sich ein, Glutkugeln kreisen nach außen, am Ende platzt die Schale. Genug Treffer zerschlagen sie vorher: benommen
  panzer(sim, e, T, ph) {
    e.atk = 14; e.tm.panzer = 26; e.gcd = 1.3; e.lockFace = true; const K = werk(sim, e), L = 3.6, R = 7.2, hart = e.maxHp * 0.055, arme = 3 + (ph > 1 ? 1 : 0), dreh = sim.rng() < 0.5 ? 0.34 : -0.34;
    K.fx('panzer', { w: 'zu', x: r2(e.x), z: r2(e.z), g: r3(e.rot), d: 0.9, l: L }); sim.io.emit({ t: 'ann', l: [{ t: 'Obsidianpanzer – zerschlagt ihn, bevor er platzt!', c: '#ffd070' }], d: 2.4 });
    sim.setWind(e, 0.9, () => { const hp0 = e.hp; let t = 0, acc = 0.2, a = e.rot, riss = 0, ring = false;
      sim.setActive(e, L, (dt2) => { t += dt2; const weg = (hp0 - e.hp) / hart, s = Math.floor(weg * 4);
        if (weg >= 1) { K.fx('panzer', { w: 'bruch' }); thud(sim, e, 4); stagger(sim, e, 3.4); return; }
        if (s > riss) { riss = s; K.fx('panzer', { w: 'riss', n: s }); }
        if (!ring && t > L - 1.35) { ring = true; emitRing(sim, e.x, e.z, R, 1.35); }
        acc -= dt2; if (acc > 0 || t > L - 0.4) return; acc = 0.3; a += dreh; K.kranz('mbkugel', arme, 7.5, 0.45, { a0: a, hoch: 1.15, life: 2.3 });
      }, () => { K.fx('panzer', { w: 'platzt' }); hitCircle(sim, e.x, e.z, R, e.def.dmg * 1.25, 'Obsidianpanzer'); thud(sim, e, R); const g = sim.rng() * 6.283; K.welle(e.x, e.z, 20, 0.75, { v: 8.5, luecken: [g, g + 2.09, g + 4.19], lw: 0.36, src: 'Glutwelle' });
        e.atk = 16; sim.setActive(e, 1.1, () => {}, () => { e.lockFace = false; }); });
    });
  },
};
Object.assign(DRAGON, LAVA); Object.assign(AIR, LUFT); Object.assign(GROUND, LAND);   // die besonderen Angriffe (drachenmuster.js)
const KAEFIG = new Set(['hieb', 'biss', 'folge', 'schwanz', 'atem', 'walze', 'stich']);
function bossAI(sim, e, T, d, ux, uz, dt, sp) {
  const def = e.def;
  e.tm ||= { hieb: 0, biss: 1, folge: 4, schwanz: 5, boee: 6, spur: 7, ausbruch: 3, meteore: 5, tornado: 8, atem: 6, walze: 9, sprung: 4, sturm: 5, salve: 2.5, spalter: 6, speere: 5, panzer: 4, stich: 2, stroeme: 7, schlund: 5, kaefig: 10, tauchen: 6, kataklysmus: 9 };
  for (const k in e.tm) e.tm[k] -= dt;
  e.gcd = (e.gcd ?? 0) - dt * (0.75 + 0.1 * (e.phase || 0)) / sim.diff.ruhe; e.lockFace = false;
  sim.face(e, T.head.x, T.head.z, dt, 4.5);
  // Stufenwechsel bei 66 % und 33 %: Brüllen, zwei Kränze aus Lava brechen auf, die Halle heizt sich auf
  const frac = e.hp / e.maxHp, phase = frac < 0.33 ? 2 : frac < 0.66 ? 1 : 0;
  if (phase > (e.phase || 0)) {
    e.phase = phase; e.atk = 3; e.gcd = 1.2; roar(sim, e);
    sim.io.emit({ t: 'obj', k: 'l3phase', p: phase }); sim.io.emit({ t: 'fx', k: 'l5phase', x: r2(e.x), z: r2(e.z) });
    sim.io.emit({ t: 'ann', l: [phase === 1 ? 'Der Schlund erwacht!' : 'Azgoroth rast vor Zorn!', { t: phase === 1 ? 'Lava bricht aus dem Boden – achtet auf die Ringe' : 'Meteore fallen – bleibt in Bewegung', c: '#ffb080' }], d: 3.2 });
    sim.setWind(e, 1.3, () => {
      for (const p of sim.alive()) eruption(sim, p.head.x, p.head.z, 1.6, def.dmg * 0.8, 2.3);
      if (phase === 2) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; eruption(sim, e.x + Math.cos(a) * 10.5, e.z + Math.sin(a) * 10.5, 2.1, def.dmg * 0.8, 2.3); }
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + sim.rng(); eruption(sim, e.x + Math.cos(a) * 5.5, e.z + Math.sin(a) * 5.5, 1.3, def.dmg * 0.9); }
    });
    return;
  }
  if (e.nur) { if (e.gcd <= 0) { const n = e.nur; sim.bwLog?.(n); DRAGON[n](sim, e, T, phase); } return; }   // nur für Prüfungen: immer derselbe Angriff
  const [wx, wz] = steer(sim, e, T), mx = wx - e.x, mz = wz - e.z;
  if (e.gcd > 0) { if (d > 4.2) sim.move(e, mx, mz, sp * 0.8, dt, 0); return; }
  // Wer mit ihm im Flammenkäfig steckt, bekommt nur Nahkampf und Feuer; von draußen ist alles erlaubt
  const kf = e.kaefig?.bis > sim.time && Math.hypot(T.head.x - e.kaefig.x, T.head.z - e.kaefig.z) < e.kaefig.r ? KAEFIG : null, ok = (k) => e.tm[k] <= 0 && kennt(sim, 'azgor', k) && (!kf || kf.has(k)), onPlat = Math.hypot(T.head.x, T.head.z) < PLAT_R + 0.5 && Math.hypot(e.x, e.z) < PLAT_R + 0.5, crowd = sim.alive().filter(p => Math.hypot(p.head.x - e.x, p.head.z - e.z) < 6.4).length, p = [];
  if (d < 5) { if (ok('hieb')) p.push('hieb'); if (ok('biss')) p.push('biss'); }
  if (d < 6 && ok('folge')) p.push('folge');
  if (crowd && ok('schwanz')) p.push(...Array(Math.min(3, crowd)).fill('schwanz'));
  if (d < 9 && ok('boee')) p.push('boee');
  if (d > 4.5 && d < 22 && ok('spur')) p.push('spur');
  if (d > 3.2 && d < 12 && ok('atem')) p.push('atem');
  if (d < 10 && phase >= 1 && ok('walze')) p.push('walze');
  if (d > 5.5 && d < 18 && ok('sprung')) p.push('sprung');
  if (d > 7 && onPlat && ok('sturm')) p.push('sturm', 'sturm');
  if (d > 6 && ok('salve')) p.push('salve');
  if (phase >= 1 && ok('ausbruch')) p.push('ausbruch');
  if (phase >= 1 && onPlat && ok('tornado')) p.push('tornado');
  if (phase >= 2 && ok('meteore')) p.push('meteore');
  if (d < 13 && onPlat && ok('spalter')) p.push('spalter');
  if (d > 4.5 && onPlat && ok('speere')) p.push('speere', 'speere');
  if (phase >= 1 && onPlat && ok('panzer')) p.push('panzer', 'panzer');
  // die besonderen Angriffe stehen doppelt in der Liste: sie kommen öfter
  if (d > 3.5 && d < 12.5 && onPlat && ok('stich')) p.push('stich', 'stich');
  if (d > 4 && onPlat && ok('tauchen')) p.push('tauchen', 'tauchen');
  if (d > 4 && d < 16 && onPlat && ok('schlund')) p.push('schlund', 'schlund');
  if (d > 5 && onPlat && ok('stroeme')) p.push('stroeme', 'stroeme');
  if (phase >= 1 && onPlat && ok('kaefig')) p.push('kaefig', 'kaefig');
  if (phase >= 1 && onPlat && ok('kataklysmus')) p.push('kataklysmus', 'kataklysmus');
  if (p.length) { DRAGON[pick(sim, e, p)](sim, e, T, phase); return; }
  if (d > 4.2) sim.move(e, mx, mz, sp * (d > 7 ? 1 : 0.7), dt, d > 7 ? 1 : 0); else circle(sim, e, ux, uz, sp * 0.5, dt);
}

// ================================================================ Ablauf der Ebene
const script5 = {
  start(sim) {
    const L = sim.L;
    sim.l3 = { hot: [], tick: 0, ambT: 6, waves: [], tornados: [], vel: {} };
    sim.boss = null;   // Azgoroth stürzt erst herab, wenn Vharok besiegt ist und jemand die Arena betritt
    sim.io.emit({ t: 'ann', l: [L.name, { t: 'Besiege Vharok, den Glutritter, dann den Drachen', c: '#ffe2a0' }, { t: 'Über die Dämme zur großen Plattform – meide die Lava', c: '#d8cce8' }], d: 7 });
  },

  onMiniDead(sim) {
    sim.l3.frei = true; sim.io.emit({ t: 'obj', k: 'l5wache', i: 0, st: 2 });
    sim.later(2.8, () => sim.l3.auftritt || sim.io.emit({ t: 'ann', l: ['Der Weg zur Arena ist frei', { t: 'Azgoroth wartet hoch über der großen Plattform', c: '#ffb080' }], d: 4 }));
  },

  update(sim, dt, players) {
    const L = sim.L, S = sim.l3;
    updateFire(sim, dt, players);
    // Lava: Becken im Boden, frische Glutflecken und (zur Sicherheit) alles abseits des Felsens
    S.tick -= dt;
    if (S.tick <= 0) {
      S.tick = 0.5; S.hot = S.hot.filter(h => h.until > sim.time);
      for (const p of players) {
        const x = p.head.x, z = p.head.z, q = L.festteile?.brunnen;
        for (const k of L.kammern || []) { const w = p.id + ':' + k.n; if (Math.hypot(x - k.x, z - k.z) > k.r || (S.kammern ||= new Set()).has(w)) continue; S.kammern.add(w); sim.io.sendTo(p.id, { t: 'hint', m: k.n }); }   // beim ersten Betreten erscheint der Name
        // Der Seelenbrunnen auf der Kerkerinsel heilt, wer an seinem Rand steht
        if (q && Math.hypot(x - q.x, z - q.z) < 3.1) { sim.io.sendTo(p.id, { t: 'heal', a: 5, quiet: 1 }); if (!((S.brunnen ||= {})[p.id] > sim.time)) { S.brunnen[p.id] = sim.time + 60; sim.io.sendTo(p.id, { t: 'hint', m: 'Die befreiten Seelen heilen dich' }); } }
        if (!L.walk(x, z, 0.6)) sim.hurtPlayer(p, 16, 'Lava');
        else if (L.pools.some(q => Math.hypot(x - q.x, z - q.z) < q.r - 0.15)) sim.hurtPlayer(p, 10, 'Lava', { slow: 0.8 });
        else if (S.hot.some(h => Math.hypot(x - h.x, z - h.z) < h.r)) sim.hurtPlayer(p, 6, 'Glut');
      }
    }
    // Der Drache kommt, sobald jemand die Arena betritt. Lebt der Glutritter noch, bleibt der Himmel leer
    if (!sim.boss && players.some(p => Math.hypot(p.head.x, p.head.z) < PLAT_R - 3.5)) {
      if (S.frei) himmelssturz(sim); else if (!(S.mahnung > sim.time)) { S.mahnung = sim.time + 16; sim.io.emit({ t: 'ann', l: ['Die Arena ist leer …', { t: 'Azgoroth zeigt sich erst, wenn Vharok, der Glutritter, gefallen ist', c: '#ffe2a0' }], d: 4.5 }); }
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
    sim.l3.hot = []; sim.l3.waves = []; sim.l3.tornados = [];
    sim.spawnPickup('trank', e.x, y, e.z, {}); sim.spawnPickup('trank', e.x, y, e.z, {});
    sim.spawnPickup('muenzen', e.x, y, e.z, { v: Math.round(90 * sim.diff.coins) });
    sim.io.emit({ t: 'ann', l: [`${e.def.name.split(',')[0]} ist besiegt!`, { t: 'Die Truhe ist entsiegelt. Das Portal im Norden bringt euch heim', c: '#ffe2a0' }], d: 7 });
    sim.io.emit({ t: 'obj', k: 'unlock', id: L.bossChest.id });
    sim.io.emit({ t: 'obj', k: 'l3portal' }); sim.io.emit({ t: 'obj', k: 'l3phase', p: 0 });
  },

  chestLocked(sim, c) { return c.id === sim.L.bossChest.id && sim.bossState !== 'dead' ? 'Die Truhe ist versiegelt. Besiege zuerst Azgoroth.' : null; },
};

// ================================================================ Anbindung
export const meta = { id: 5, ambient: 'lava' };

export function register() {
  registerEnemies({
    imp: { name: 'Glutkobold', hp: 54, speed: 3.8, walk: 1.1, radius: 0.45, hc: 0.75, dmg: 10, ai: impAI, aggro: 13, range: 1.4, windup: 0.42 },
    spitter: { name: 'Glutkobra', hp: 46, speed: 2.5, walk: 0.9, radius: 0.55, hc: 1.1, dmg: 11, ai: spitterAI, aggro: 17, range: 12, windup: 0.7, proj: 'gtgift' },
    hound: { name: 'Höllenhund', hp: 70, speed: 4.7, walk: 1.3, radius: 0.6, abst: 1.5, hc: 0.8, dmg: 13, ai: impAI, aggro: 16, range: 1.6, windup: 0.38 },
    brute: { name: 'Magmaschläger', hp: 170, speed: 2.5, walk: 0.9, radius: 0.85, hc: 1.2, dmg: 20, ai: impAI, aggro: 14, range: 2.1, windup: 0.7 },
    watcher: { name: 'Sonnenauge', hp: 46, speed: 2.4, walk: 0.8, radius: 0.6, hc: 1.6, dmg: 12, ai: spitterAI, aggro: 18, range: 13, windup: 0.8, proj: 'gtsonne', mund: 1.6 },
    azgor: { name: BOSS, hp: 1600, speed: 3.3, walk: 1.2, radius: 1.7, body: 2.9, hc: 2.3, spots: [[3.6, 4.5, 1.2]], dmg: 18, ai: bossAI, aggro: 28, boss: true, leine: 80, lethal: rebirth },
    phoenix: PHOENIX,
    glutritter: MINI.glutritter,   // Miniboss auf dem Vorsprung (minibosse.js)
  });
  registerProj({ hglut: { r: 0.24, enemy: true }, splitter: { r: 0.24, enemy: true }, phglut: { r: 0.3, enemy: true }, phkranz: { r: 0.3, enemy: true }, phfeder: { r: 0.26, enemy: true } });
  gegnerAnmelden({ registerLooks, registerProj, registerProjLooks, registerRuneProj, registerFx });   // Modelle, Bewegungen, Effekte (Paket „Glutthron“)
  registerProjLooks({ hglut: [0xff6a20, 0.9, 3], splitter: [0xff8a30, 0.8, 3], phglut: [0xffb030, 1.3, 1], phkranz: [0xff9a30, 1.2, 0], phfeder: [0xffb040, 1, 0] });
  registerMuster(5, 'splitter', () => new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff })));   // Kern der Meteorsplitter: Shader schon beim Laden
  registerLooks({ glutritter: MINI_LOOKS.glutritter });
  registerBossFx();
  azgorRegister({ registerLooks, registerFx, registerRuneProj, registerMuster });   // Drache und Phönix: Modelle, Bewegungen, Effekte (Paket „Azgoroth“)
}

let LEICHT = false;
export async function load({ loadCreature, loadKit, light }) {
  const alt = () => GT.da || lib.GK_Becken ? null : loadKit('assets/glutkrone.glb');   // die bisherige Halle nur, wenn das Kit fehlt
  LEICHT = !!light; let ritter;
  await Promise.all([ladeGlutthron(loadKit, light).then(alt), ladeArena(5, loadKit, light), ladeBauten(['b5', 'b5f'], 'B5_', loadKit, light), ladeHimmel(light, bilderFuer(5)), ladeMini(loadCreature, 'glutritter', 'glutthron/EmberKnight', 'brute', light).then(f => (ritter = f)), loadFauna(5, light), loadAzgor({ loadCreature }, preloadRunes, { light }), ladeGegner({ loadCreature, light }, preloadRunes)]); ritter(); await ladeLebenswelt(5, { loadKit, light });
  if (light) await figurStufen('assets/creatures/azgoroth_mobil_fern.bin', AZGOR_FILES_LIGHT, 24).catch(e => console.warn('Fernstufe des Endbosses fehlt', e));
  await figurStufen(`assets/glutthron/figuren${light ? '_mobil' : ''}_fern.bin`, { ...GT_FILES, glutritter: 'EmberKnight', ...Object.fromEntries(FAUNA[5].map(id => [id, id])) }, light ? 18 : 26).catch(e => console.warn('Fernstufen der Figuren fehlen', e));
  gangart('imp', { neu: { Lauf: { schritt: 0.34, dauer: 0.42, hub: 0.16, tief: 0.05, arm: 1.4 } } }); gangart('hound', { weit: 1.8 }); gangart('brute', { neu: { Lauf: { schritt: 0.42, dauer: 0.8, hub: 0.2, tief: 0.03, arm: 1.15 } } }); gangart('glutritter', { weit: 1.5, sprung: 0.1 });
}

export function build(scene, Q) {
  const layout = makeLayout5();
  layout.script = script5;
  // Zieltext für die Zauberliste. s = { key, boss }
  layout.goal = (s) => s.boss === 'dead' ? 'Ziel: Plündere die Truhe und tritt durch das Portal im Norden der Plattform' : s.boss === 'fight' ? 'Ziel: Besiege Azgoroth' : layout.wachen[0].st === 2 ? 'Ziel: Betritt die große Plattform – Azgoroth wartet darüber' : 'Ziel: Besiege Vharok, den Glutritter, auf dem Felssims';
  if (GT.an) planeWelt(5, layout);   // Drachenbrunnen, Basaltinseln, Obsidianrosen … (lebensplan.js)
  const world = (GT.an ? baueGlutthron : buildWorld5)(layout, scene, Q);   // ohne Kit Glutthron die bisherige Welt
  lagerDeko(layout, world, LEICHT, 0.12);
  const onObj0 = world.onObj; world.onObj = (ev) => { if (ev.k === 'l5wache') malEreignis(layout.wachen, ev); onObj0?.(ev); };
  const reset0 = world.reset; world.reset = () => { maleNeu(layout.wachen); reset0?.(); };
  addFauna(5, layout, world);   // Feuerfalter, Glutmolche, Basaltkrabben, Aschensegler
  belebe(5, layout, world);     // Lavaschildkröten, Phönixküken
  return { layout, world };
}
