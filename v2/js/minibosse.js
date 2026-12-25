// Minibosse: fünf Einzelkämpfe ohne zweite Phase mit je neun Angriffen, von denen jeder nur einem gehört (auf Leicht fünf bis sechs, mit der Schwierigkeit
// werden es mehr: s = ab Mittel 1, Schwer 2, Experte 3). Bausteine in bosskampf.js, die besonderen Angriffe in minimuster.js, gezeichnet in bosswerk.js, bossbild.js und minibild.js.
// Aufbau eines Angriffs wie in bosse.js: atk = Bewegung (Stelle in look.attacks) · d = Abstand in Metern · cd = Abklingzeit · w = Gewicht ·
// blind = geht auch ohne freie Sicht. Zeiten: Trefferzeit im Clip = Ausholzeit × 1,2.
// auftakt = Schrei beim ersten Anblick; danach schlägt der Kampf ohne lange Pausen los (plan.pause).
import * as THREE from 'three';
import { kampfAI, TAU } from './bosskampf.js';
import { creatures, lib } from './assets.js';
import { eigenhell } from './bosswerk.js';
import { keiler, riese, witwe, golem, ritter } from './minimuster.js';
import './minibild.js';

const alle = (K, fn) => K.spieler().forEach(fn), vorn = (e, d, g = 0) => [e.x + Math.sin(e.rot + g) * d, e.z + Math.cos(e.rot + g) * d];
const offen = (sim, e, T) => !sim.col.blocked(e.x, e.z, T.head.x, T.head.z, 0.25);
// Kampfplatz rund um das Lager (r Meter); geh = begehbar?
const platz = (r, geh = null) => ({ mitte: (sim, e) => ({ x: e.home.x, z: e.home.z, r }), frei: (sim, x, z, e) => Math.hypot(x - e.home.x, z - e.home.z) < r && (!geh || geh(sim, x, z, e)) });
const auftakt = (atk, w, r = 0) => ({ atk, w, fn: (K) => { K.fx('ruhm', {}); if (r) K.welle(K.e.x, K.e.z, r, 0.35, { v: 8 }); } });
// Folge von Hieben: Z = [[Zeit nach dem ersten, fn], …]; der Kämpfer rückt dabei mit v m/s nach
function folge(K, w, erster, Z, { v = 3, dreh = 3.2, ende = null } = {}) {
  const e = K.e, S = K.sim, letzte = Z[Z.length - 1][0];
  K.hol(w, () => { erster(); let t = 0, n = 0; S.setActive(e, letzte + 0.12, (dt) => { t += dt; const T = e.target; if (T) { S.face(e, T.head.x, T.head.z, dt, dreh); if (t < letzte - 0.12 && Math.hypot(T.head.x - e.x, T.head.z - e.z) > e.def.radius + 1.05) S.move(e, Math.sin(e.rot), Math.cos(e.rot), v, dt, 0); } while (n < Z.length && t >= Z[n][0]) Z[n++][1](); }, () => { while (n < Z.length) Z[n++][1](); ende?.(); }); });
}
// Wirbel: der Kämpfer dreht sich und verfolgt sein Ziel
function dreher(K, { w, dauer, r, v, k, je = null, takt = 0.5, slow = 0 }) {
  const e = K.e, S = K.sim; K.fx('kreis', { x: e.x, z: e.z, r, i: 0, d: w, w: 'nichts' });
  K.hol(w, () => { const einmal = new Map(); let s = takt * 0.6; K.fx('dreh', { l: dauer, r }); S.setActive(e, dauer, (dt) => { const T = e.target; if (T) { const dx = T.head.x - e.x, dz = T.head.z - e.z, l = Math.hypot(dx, dz) || 1; if (l > e.def.radius + 0.95) S.move(e, dx / l, dz / l, v, dt, 1); } K.treffe((px, pz) => Math.hypot(px - e.x, pz - e.z) < r - 0.1, k, { melee: true, einmal, ab: 0.65, slow }); if (je && (s -= dt) <= 0) { s += takt; je(); } }); });
}

// ================================================================ Grimmhauer, der Dornenkeiler (Ebene 1)
// 0 Hauer, 1 Dreierhauer, 2 Sturm, 3 Wühlen, 4 Stampfen, 5 Dornenkranz, 6 Tritt, 7 Wurzeln, 8 Schrei
export const GRIMMHAUER = {
  thema: 'natur', farbe: '#d8f08a', nah: 2.65, pause: 0.75, ...platz(17), sicht: offen, auftakt: auftakt(8, 0.9),
  angriffe: [
    { id: 'hauer', p: 1, atk: 0, d: [0, 3.3], cd: 1.4, w: 3, fn: keiler.hauer },
    { id: 'haken', p: 1, atk: 1, d: [3, 16], cd: 7, w: 2, fn: keiler.haken },
    // Sturmlauf, zweimal hintereinander. Rennt er dabei gegen einen Baum oder Stein, ist er benommen.
    { id: 'sturm', p: 1, atk: 2, d: [5, 24], cd: 7.5, w: 2.2, fn: (K) => { const S = K.sim, e = K.e; K.hinweis('keiler', 'Lock Grimmhauer gegen einen Baum oder Felsen: Dann ist er kurz benommen und verwundbarer.');
      const lauf = (n) => { const x0 = e.x, z0 = e.z; K.sturm({ w: n === 2 ? 0.9 : 0.75, v: 13, l: 19, b: 1.15, k: 1.15, atk: 2, spur: (x, z) => K.fx('furche', { x, z, g: e.rot }), halt: () => S.col.blocked(e.x, e.z, e.x + Math.sin(e.rot) * 1.7, e.z + Math.cos(e.rot) * 1.7, 0.2), dann: (prall) => {
        if (prall) { K.starr = S.time + 2.4; e.markT = Math.max(e.markT, 2.4); K.fx('kreis', { x: e.x + Math.sin(e.rot), z: e.z + Math.cos(e.rot), r: 2.2, i: 0, d: 0, w: 'schlag' }); K.fx('benommen', { l: 2.4 }); K.pause = 0.6; return; }
        if (n > 1 && Math.hypot(e.x - x0, e.z - z0) > 2) lauf(n - 1); else K.pause = 1.1; } }); }; lauf(2); } },
    { id: 'wuehlen', p: 1, atk: 3, d: [3, 20], cd: 7, w: 1.6, fn: (K, T) => { const e = K.e; K.hol(0.8, () => { K.kegel(3.2, 0.7, 0.01, 0.7); K.fx('furche', { x: e.x + Math.sin(e.rot) * 1.6, z: e.z + Math.cos(e.rot) * 1.6, g: e.rot }); const [tx, tz] = K.voraus(T, 0.45), dx = tx - e.x, dz = tz - e.z; for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.33, c = Math.cos(a), s = Math.sin(a), q = i % 2 ? 0.8 : 1.04, x = e.x + (dx * c + dz * s) * q, z = e.z + (dz * c - dx * s) * q, t = 0.95 + 0.07 * i; K.wurf('mberde', x, z, t, 0.35, { hoch: 0.7, vor: 1.5 }); K.kreis(x, z, 1.7, t, 0.6, { art: 'schlag' }); } }); } },
    { id: 'hufe', p: 1, blind: true, atk: 4, d: [0, 15], cd: 9, w: 1.6, fn: keiler.hufe },
    { id: 'dornen', p: 1, s: 2, atk: 5, d: [1.5, 18], cd: 8, w: 1.6, fn: (K) => { const e = K.e; e.lockFace = true; K.hol(0.8, () => { K.kranz('mbdorn', 14, 9.5, 0.45, { a0: e.rot, hoch: 1.05 }); let t = 0, n = 0; K.sim.setActive(e, 0.62, (dt) => { if ((t += dt) > 0.5 && !n++) K.kranz('mbdorn', 14, 9.5, 0.45, { a0: e.rot + TAU / 28, hoch: 1.05 }); }, () => { e.lockFace = false; }); }); } },
    // wirft sich herum und tritt nach hinten aus
    { id: 'tritt', p: 1, s: 1, atk: 6, d: [0, 3.8], cd: 7, w: 1.5, fn: (K, T) => { const e = K.e; e.rot = Math.atan2(e.x - T.head.x, e.z - T.head.z); e.lockFace = true; K.kegel(4.6, 0.75, 0.45, 1.05, { dreh: Math.PI, melee: true }); K.hol(0.45, () => { e.lockFace = false; for (const a of [-0.4, 0, 0.4]) { const [x, z] = vorn(e, 7, Math.PI + a); K.wurf('mberde', x, z, 0.75, 0.35, { hoch: 0.8, vor: -1.4 }); } }); } },
    { id: 'faehrte', p: 1, s: 1, blind: true, atk: 7, d: [2, 20], cd: 12, w: 1.6, fn: keiler.faehrte },
    { id: 'schlamm', p: 1, s: 3, atk: 3, d: [4, 16], cd: 15, w: 1.5, fn: keiler.schlamm },
  ],
};

// ================================================================ Frostriese am dritten Siegel (Ebene 2)
// 0 Keule, 1 Stampfen, 2 Wurf, 3 Brüllen, 4 Dreierhieb, 5 Keulenwirbel, 6 Spalten, 7 Lawine, 8 Sprung
export const FROSTRIESE = {
  thema: 'eis', farbe: '#bfe8ff', nah: 2.9, pause: 0.8, ...platz(17), sicht: offen, auftakt: auftakt(3, 0.9),
  angriffe: [
    { id: 'hieb', p: 1, atk: 0, d: [0, 3.9], cd: 1.7, w: 3, fn: riese.hieb },
    { id: 'eisblumen', p: 1, blind: true, atk: 1, d: [0, 16], cd: 10, w: 1.6, fn: riese.eisblumen },
    { id: 'wurf', p: 1, atk: 2, d: [6, 28], cd: 7, w: 1.6, fn: (K, T) => K.hol(0.95, () => { const e = K.e, [tx, tz] = K.voraus(T, 0.5), dx = tx - e.x, dz = tz - e.z; for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.3, c = Math.cos(a), s = Math.sin(a), x = e.x + dx * c + dz * s, z = e.z + dz * c - dx * s, t = 1.1 + 0.14 * Math.abs(i - 1); K.wurf('f3brocken', x, z, t, 0.5, { hoch: 4.3, vor: 0.8, slow: 1 }); K.kreis(x, z, 2.3, t, 0.75, { art: 'schlag', slow: 1 }); } }) },
    { id: 'pendel', p: 1, atk: 4, d: [0, 5.4], cd: 7.5, w: 2.2, fn: riese.pendel },
    { id: 'ballhagel', p: 1, s: 1, atk: 5, d: [0, 14], cd: 13, w: 1.5, fn: riese.ballhagel },
    { id: 'querspalten', p: 1, blind: true, atk: 6, d: [3, 20], cd: 8.5, w: 1.6, fn: riese.querspalten },
    { id: 'hauch', p: 1, s: 1, atk: 3, d: [2, 11], cd: 10, w: 1.5, fn: riese.hauch },
    { id: 'lawine', p: 1, s: 2, blind: true, atk: 7, d: [0, 26], cd: 17, w: 1.4, fn: riese.lawine },
    { id: 'bauch', p: 1, s: 3, atk: 8, d: [4, 18], cd: 11, w: 1.6, fn: riese.bauch },
  ],
};

// ================================================================ Veshra, die Kristallwitwe (Ebene 3)
// 0 Biss, 1 Dreifachstich, 2 Sprung, 3 Netzwurf, 4 Kristallsalve, 5 Adern, 6 Kristalleier, 7 Beintrommel, 8 Schrei
export const veshraPlan = ({ sees, steer }) => ({
  thema: 'erz', farbe: '#9af0e0', nah: 2.2, pause: 0.7, ...platz(11, (sim, x, z) => sim.L.walkAt(x, z) && sim.L.walkAt(x + 0.7, z) && sim.L.walkAt(x - 0.7, z) && sim.L.walkAt(x, z + 0.7) && sim.L.walkAt(x, z - 0.7)),
  sicht: (sim, e, T) => sees(sim, e.x, e.z, T.head.x, T.head.z), weg: steer, auftakt: auftakt(8, 0.9),
  angriffe: [
    { id: 'biss', p: 1, atk: 0, d: [0, 3.0], cd: 1.3, w: 3, fn: witwe.biss },
    // die Vorderbeine stechen dorthin, wo der Spieler steht oder hinläuft
    { id: 'stich', p: 1, atk: 1, d: [0, 5], cd: 5.5, w: 2.2, fn: (K, T) => { const e = K.e, ziel = (v) => { let [x, z] = K.voraus(T, v); const dx = x - e.x, dz = z - e.z, l = Math.hypot(dx, dz) || 1, q = Math.min(l, 4.4) / l; return [e.x + dx * q, e.z + dz * q]; }, st = (d, v) => { const [x, z] = ziel(v); K.kreis(x, z, 1.35, d, 0.8, { slow: 0.6 }); };
      st(0.5, 0.1); K.spaeter(0.35, () => st(0.5, 0.3)); K.spaeter(0.75, () => st(0.55, 0.3)); K.hol(0.5, () => K.sim.setActive(e, 0.85, (dt) => { if (e.target) K.sim.face(e, e.target.head.x, e.target.head.z, dt, 4); })); } },
    { id: 'netzfall', p: 1, atk: 2, d: [3.5, 13], cd: 7, w: 1.8, fn: witwe.netzfall },
    { id: 'netz', p: 1, atk: 3, d: [2.5, 15], cd: 8, w: 1.7, fn: (K, T) => K.hol(0.8, () => { const w = (x, z, t) => { K.wurf('mbnetz', x, z, t, 0.3, { hoch: 1.5, vor: 1.0, slow: 1.8, g: 6 }); K.spaeter(t, () => K.zone(x, z, 2.1, 6.5, 0.08, { w: 'netz', slow: 1.1, src: 'Klebriges Netz' })); }; w(...K.voraus(T, 0.45), 0.75); K.spaeter(0.2, () => w(...K.nahe(T.head.x, T.head.z, 3.6, 2.2), 0.85)); K.hinweis('netz', 'Netze am Boden halten dich fest und schwächen dich: Lauf außen herum.'); }) },
    { id: 'salve', p: 1, s: 1, atk: 4, d: [3, 18], cd: 6.5, w: 1.8, fn: (K) => { const f = (off, lead) => K.faecher('mbsplitter', 5, 0.75, 12.5, 0.36, { hoch: 1.1, vor: 1.3, off, lead }); folge(K, 0.7, () => f(0, 0), [[0.25, () => f(0.09, 0.25)], [0.5, () => f(-0.09, 0.45)]], { v: 0, dreh: 2.5 }); } },
    { id: 'radnetz', p: 1, blind: true, atk: 5, d: [0, 13], cd: 11, w: 1.5, fn: witwe.radnetz },
    // Kristalleier: sie wachsen rings um den Spieler aus dem Boden und zerspringen
    { id: 'eier', p: 1, s: 1, atk: 6, d: [0, 18], cd: 15, w: 1.5, blind: true, dauer: 1, fn: (K, T) => K.hol(0.9, () => { const a0 = K.rnd(TAU), n = 5; for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n, [x, z] = K.nahe(T.head.x + Math.cos(a) * 3.1, T.head.z + Math.sin(a) * 3.1, 0.6); K.kreis(x, z, 1.7, 1.0 + i * 0.14, 0.75, { src: 'Kristallei', slow: 0.4 }); } const [vx, vz] = K.voraus(T, 0.4); K.kreis(vx, vz, 1.7, 1.9, 0.75, { src: 'Kristallei', slow: 0.4 }); }) },
    { id: 'reihen', p: 1, s: 2, blind: true, atk: 7, d: [2, 18], cd: 12, w: 1.5, fn: witwe.reihen },
    { id: 'decke', p: 1, s: 3, atk: 2, d: [0, 14], cd: 18, w: 1.4, fn: witwe.decke },
  ],
});

// ================================================================ Sandgolem in der Pyramide des dritten Sonnensteins (Ebene 4)
// 0 Faust, 1 Stampfen, 2 Brüllen, 3 Dreierschlag, 4 Faustwurf, 5 Wirbel, 6 Sonnenstrahl, 7 Sturm, 8 Graben
const inPyr = (sim, x, z, e) => { const p = e.pyr ??= sim.L.pyramids?.find(q => q.hi && q.toL(e.home.x, e.home.z).every(v => Math.abs(v) < q.hi)); if (!p) return true; const [a, b] = p.toL(x, z); return Math.abs(a) < p.hi - 1.1 && Math.abs(b) < p.hi - 1.1 && Math.hypot(a, b) > 1.9; };
export const SANDGOLEM = {
  thema: 'sand', farbe: '#ffe0a0', nah: 2.7, pause: 0.8, ...platz(16, inPyr), sicht: offen, auftakt: { atk: 2, w: 0.85, fn: (K) => { K.fx('ruhm', {}); K.welle(K.e.x, K.e.z, 9, 0.35, { v: 8 }); } },
  angriffe: [
    { id: 'hieb', p: 1, atk: 0, d: [0, 3.6], cd: 1.6, w: 3, fn: golem.hieb },
    { id: 'sanduhr', p: 1, blind: true, atk: 1, d: [0, 11], cd: 9, w: 1.6, fn: golem.sanduhr },
    { id: 'klatsch', p: 1, atk: 3, d: [0, 9], cd: 7.5, w: 2, fn: golem.klatsch },
    // schleudert beide Fäuste, der Sand formt ihm neue
    { id: 'faust', p: 1, atk: 4, d: [4, 24], cd: 7.5, w: 1.8, fn: golem.faust },
    { id: 'wirbel', p: 1, s: 1, atk: 5, d: [0, 7], cd: 12, w: 1.4, fn: (K) => dreher(K, { w: 0.8, dauer: 1.5, r: 3.8, v: 3.9, k: 0.65, takt: 0.7, je: () => { const a = K.rnd(TAU); K.wirbel({ x: K.e.x, z: K.e.z, vx: Math.sin(a) * 3.4, vz: Math.cos(a) * 3.4, r: 1.0, dauer: 2, d: 0.3, k: 0.35 }); } }) },
    { id: 'strahl', p: 1, s: 1, atk: 6, d: [2, 22], cd: 12, w: 1.5, fn: (K, T) => { const e = K.e, s = K.rnd() < 0.5 ? 1 : -1, g = Math.atan2(T.head.x - e.x, T.head.z - e.z) - 0.62 * s; e.rot = g; e.lockFace = true; K.strahl({ n: 1, v: 0.78 * s, dauer: 1.75, l: 15, w: 0.75, k: 0.6, d: 0.9, g, src: 'Sonnenkern', deckung: true }); K.hinweis('sonnenkern', 'Der Sonnenkern strahlt! Stell dich hinter eine Säule oder lauf vor dem Strahl davon.'); K.hol(0.9, () => K.sim.setActive(e, 1.75, () => {}, () => { e.lockFace = false; })); } },
    { id: 'stampflauf', p: 1, atk: 7, d: [3.5, 18], cd: 10, w: 1.7, fn: golem.stampflauf },
    { id: 'rutsch', p: 1, s: 3, blind: true, atk: 2, d: [0, 20], cd: 19, w: 1.4, fn: golem.rutsch },
    { id: 'graben', p: 1, s: 2, atk: 8, d: [2, 18], cd: 9, w: 1.4, blind: true, fn: (K, T) => { const e = K.e; e.lockFace = true; const g = e.rot, sx = Math.sin(g), sz = Math.cos(g); for (const o of [-3.1, 0, 3.1]) K.linie(e.x + sx * 1.8 + sz * o, e.z + sz * 1.8 - sx * o, g, 14, 1.9, 0.9 + Math.abs(o) * 0.08, 0.9, { v: 15 }); alle(K, p => { const [x, z] = K.voraus(p, 0.8); K.spaeter(0.7, () => K.kreis(x, z, 2.0, 1.0, 0.85)); }); K.hol(0.9, () => { e.lockFace = false; }); } },
  ],
};

// ================================================================ Vharok, der Glutritter auf dem Vorsprung (Ebene 5)
// 0 Hieb, 1 Dreierhieb, 2 Flammenschnitt, 3 Sprung, 4 Schwertwirbel, 5 Glutpflug, 6 Feuerregen, 7 Glutfaust, 8 Schrei
const aufFels = (sim, x, z) => sim.L.walk(x, z, -0.7);
export const VHAROK = {
  thema: 'glut', farbe: '#ffb070', nah: 2.4, pause: 0.65, ...platz(15, aufFels), sicht: offen, auftakt: auftakt(8, 0.9),
  angriffe: [
    { id: 'hieb', p: 1, atk: 0, d: [0, 3.4], cd: 1.4, w: 3, fn: ritter.hieb },
    { id: 'dreier', p: 1, atk: 1, d: [0, 5], cd: 6, w: 2.2, fn: (K) => folge(K, 0.5, () => K.hieb(3.8, 0.75, { hoch: 1.5, seite: 1 }), [[0.4, () => K.hieb(3.8, 0.75, { hoch: 1.4, seite: -1 })], [0.9, () => { const [x, z] = vorn(K.e, 2.2); K.kreis(x, z, 2.8, 0.01, 1.1, { art: 'explosion' }); }]], { v: 4.2, dreh: 3.5 }) },
    // zwei Flammensicheln über den Boden: drüberspringen oder ausweichen
    { id: 'kreuz', p: 1, atk: 2, d: [2, 22], cd: 7, w: 1.9, fn: ritter.kreuz },
    { id: 'absprung', p: 1, atk: 3, d: [0, 5], cd: 8, w: 2, fn: ritter.absprung },
    { id: 'klingenrad', p: 1, s: 1, atk: 4, d: [0, 8.5], cd: 12, w: 1.5, fn: ritter.klingenrad },
    { id: 'blitzhieb', p: 1, atk: 5, d: [4, 18], cd: 8.5, w: 1.9, fn: ritter.blitzhieb },
    { id: 'wacht', p: 1, s: 2, atk: 6, d: [0, 24], cd: 17, w: 1.4, fn: ritter.wacht },
    { id: 'glutkette', p: 1, atk: 7, d: [3, 22], cd: 6.5, w: 1.7, fn: ritter.glutkette },
    { id: 'umgehung', p: 1, s: 3, atk: 5, d: [3, 14], cd: 14, w: 1.6, fn: ritter.umgehung },
  ],
};

// ================================================================ Anmeldung
// mini = großer Name über dem Kopf, eigener Lebensbalken ohne Strich, reiche Beute; leine = so weit folgt er einem vom Lager weg
const wer = (name, spruch, plan, w) => ({ name, spruch, ai: kampfAI(plan), mini: true, thema: plan.thema, ...w });
export const MINI = {
  keiler: wer('Grimmhauer, der Dornenkeiler', 'wittert euch und scharrt mit den Hufen!', GRIMMHAUER, { hp: 520, speed: 4.0, walk: 1.2, radius: 0.95, abst: 2.45, hc: 1.15, dmg: 17, aggro: 17, leine: 27 }),
  frostriese: wer('Hrodgrim, der Frostriese', 'erhebt sich aus dem Schnee!', FROSTRIESE, { hp: 640, speed: 2.9, walk: 1.0, radius: 1.3, abst: 2.4, hc: 2.4, dmg: 20, aggro: 18, leine: 27 }),
  witwe: (H) => wer('Veshra, die Kristallwitwe', 'lässt sich von der Firste herab!', veshraPlan(H), { hp: 620, speed: 3.4, walk: 1.1, radius: 1.05, abst: 2, hc: 1.05, dmg: 18, aggro: 14, leine: 16 }),
  sandgolem: wer('Khaz-Ur, der Sandgolem', 'ist aus dem Stein erwacht!', SANDGOLEM, { hp: 680, speed: 2.7, walk: 0.9, radius: 1.2, abst: 2.2, hc: 2.0, dmg: 20, aggro: 17, leine: 24 }),
  glutritter: wer('Vharok, der Glutritter', 'fordert euch zum Duell!', VHAROK, { hp: 760, speed: 3.1, walk: 1.1, radius: 0.85, abst: 1.9, hc: 1.7, dmg: 20, aggro: 17, leine: 23 }),
};
const B = { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', hitPause: 3, death: 'Death', ausklang: true, bar: 0 };
export const MINI_LOOKS = {
  keiler: { ...B, runSpeed: 1.8, bossBar: 2.95, saum: [0xa8ff6a, 0.5], dis0: 2.6, aufprall: 1.35, attacks: ['Attack', 'Attack_Dreier', 'Attack_Sturm', 'Attack_Wuehlen', 'Attack_Stampf', 'Attack_Dornen', 'Attack_Tritt', 'Attack_Wurzeln', 'Schrei'] },
  frostriese: { ...B, bossBar: 5.5, saum: [0x7ad8ff, 0.5], attacks: ['Attack', 'Stomp', 'Throw', 'Roar', 'Attack_Dreier', 'Attack_Wirbel', 'Attack_Spalten', 'Attack_Lawine', 'Attack_Sprung'] },
  witwe: { ...B, runSpeed: 1.7, bossBar: 2.75, saum: [0x6affe6, 0.6], dis0: 2.5, aufprall: 1.2, attacks: ['Attack', 'Attack_Stich', 'Attack_Sprung', 'Attack_Netz', 'Attack_Salve', 'Attack_Adern', 'Attack_Brut', 'Attack_Trommel', 'Schrei'] },
  sandgolem: { ...B, bossBar: 4.6, saum: [0xffd070, 0.5], attacks: ['Attack', 'Stomp', 'Roar', 'Attack_Dreier', 'Attack_Faustwurf', 'Attack_Wirbel', 'Attack_Strahl', 'Attack_Sturm', 'Attack_Graben'] },
  glutritter: { ...B, runSpeed: 1.7, bossBar: 3.75, saum: [0xff8a30, 1.0], dis0: 3.0, aufprall: 1.9, attacks: ['Attack', 'Attack_Dreier', 'Attack_Flamme', 'Attack_Sprung', 'Attack_Wirbel', 'Attack_Sturm', 'Attack_Feuerregen', 'Attack_Faust', 'Schrei'] },
};

// Figur laden; fehlt die Datei, springt eine andere Gestalt der Ebene ein, damit die Ebene trotzdem spielbar bleibt
export async function ladeMini(loadCreature, key, datei, ersatz, light) {
  await loadCreature(key, `assets/${datei}${light ? '_mobil' : ''}.glb`).catch(e => { console.warn('Miniboss fehlt', key, e); });
  return () => { creatures[key] ||= creatures[ersatz]; };
}

// ================================================================ Lagerschmuck
// Modelle aus bosswerk.glb rund um die Lager (Schlammsuhle, Eier, Kokons, Schwerter …), je Lager zu wenigen Netzen verschmolzen, mit Fernstufe.
// Liste aus dem Layout: L.miniDeko = [{ n, x, z, y?, rot, s, flach? }], flach = schmiegt sich dem Gelände an. licht = Eigenhelligkeit (dunkle Mine)
export function lagerDeko(L, world, leicht, licht = 0) {
  const D = (L.miniDeko || []).filter(o => lib['BW_' + o.n]); if (!D.length || !world.group) return;
  const mx = D.reduce((s, o) => s + o.x, 0) / D.length, mz = D.reduce((s, o) => s + o.z, 0) / D.length, H = L.heightAt, my = H(mx, mz), je = new Map();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  for (const o of D) for (const p of lib['BW_' + o.n].parts) { const mat = p.still || p.mat; if (!je.has(mat)) je.set(mat, []); je.get(mat).push([o, p.geo]); }
  const netz = (liste, mat, fern) => {
    const P = [], N = [], U = [], C = [], I = []; const farbe = liste.some(([, g]) => g.attributes.color);
    for (const [o, g] of liste) {
      const A = g.attributes, b = P.length / 3, y0 = o.y ?? H(o.x, o.z), s = o.s || 1; m.compose(v.set(o.x - mx, y0 - my, o.z - mz), q.setFromAxisAngle(UP, o.rot || 0), new THREE.Vector3(s, s, s)); nm.getNormalMatrix(m);
      for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(m); if (o.flach) v.y += H(v.x + mx, v.z + mz) - y0; P.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); U.push(A.uv ? A.uv.getX(i) : 0, A.uv ? A.uv.getY(i) : 0); if (farbe) C.push(A.color ? A.color.getX(i) : 1, A.color ? A.color.getY(i) : 1, A.color ? A.color.getZ(i) : 1); }
      const J = (fern && (g.userData.fern?.[1] || g.userData.fern?.[0] || g.userData.weit)) || g.index?.array; if (J?.length) for (const j of J) I.push(j + b); else for (let j = 0; j < A.position.count; j++) I.push(j + b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (farbe) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const stoff = /Leucht/.test(mat.name) ? eigenhell(mat, 1.15, true) : licht ? eigenhell(mat, licht) : mat;   // Eier, Klingen und Runen glimmen im Takt
    const n = new THREE.Mesh(g, stoff); n.receiveShadow = true; n.castShadow = !leicht && !fern && !/Leucht/.test(mat.name); return n;
  };
  const lod = new THREE.LOD(); lod.name = 'lagerDeko'; lod.position.set(mx, my, mz);
  for (const [fern, ab] of [[false, 0], [true, leicht ? 8 : 24]]) { const g = new THREE.Group(); for (const [mat, l] of je) g.add(netz(l, mat, fern)); lod.addLevel(g, ab, 0.08); }
  lod.addLevel(new THREE.Object3D(), leicht ? 55 : 90, 0.08); world.group.add(lod); lod.updateMatrixWorld(true);
}
