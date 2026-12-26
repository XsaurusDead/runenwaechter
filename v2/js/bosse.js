// Kampfpläne der Bosse: welche Angriffe jeder kann, wie weit sie reichen und ab welcher Schwierigkeit er sie benutzt.
// Jeder Angriff gehört nur einem Boss. Die Regeln der besonderen Angriffe stehen in bossmuster.js, ihre Bilder in bossbild.js.
// p: 1 = von Anfang an, 2 = erst nach der Wende bei halbem Leben · s: ab dieser Schwierigkeit (nichts = immer, 1 Mittel, 2 Schwer, 3 Experte) ·
// atk = Bewegung (Stelle in look.attacks) · d = Abstand zum Ziel in Metern · cd = Abklingzeit in Sekunden · w = Gewicht bei der Auswahl.
// Zeiten: Trefferzeit im Clip = Ausholzeit × 1,2.
import { TAU } from './bosskampf.js';
import { eiche, frost, grube, sonne } from './bossmuster.js';
const kreisArena = (get, rand) => ({ mitte: (sim) => get(sim.L), frei: (sim, x, z) => { const c = get(sim.L); return Math.hypot(x - c.x, z - c.z) < c.r - rand; } });
const alle = (K, fn) => K.spieler().forEach(fn);

// ================================================================ Eichbart, der Waldriese (Ebene 1): Zweikampf mit Pranken, Fäusten und Geweih
// Bewegungen: 0 Hieb, 1 Rückhand, 2 Hammerfäuste, 3 Wurf, 4 Ranke, 5 Sprung, 6 Kopfstoß, 7 Sturmlauf, 8 Konter, 9 Dreierhieb, 10 Rundschlag, 11 Wurzeltrunk, 12 Stampfen, 13 Taumel, 14 Schrei, 15 Erwachen
// fl: Flächenangriff – alle zusammen höchstens alle 18 Sekunden einer (flaeche)
export const EICHBART = {
  thema: 'natur', farbe: '#c8f0a0', nah: 3.9, flaeche: 18, ...kreisArena(L => L.camp, 2.0),
  wende: { atk: 14, w: 1.2, r: 4.5, titel: 'Eichbart wird wütend!', text: 'Er schlägt schneller zu – nutzt die Augenblicke, in denen er feststeckt' },
  angriffe: [
    { id: 'hieb', p: 1, atk: 0, d: [0, 6.0], cd: 2.2, w: 3, fn: eiche.hieb },
    { id: 'hammer', p: 1, atk: 2, d: [0, 6.2], cd: 8, w: 2, dauer: 2, pause: 0.4, fn: eiche.hammer },
    { id: 'wurf', p: 1, atk: 3, d: [8, 36], cd: 7.5, w: 1.6, dauer: 1, fn: eiche.wurf },
    { id: 'ranke', p: 1, atk: 4, d: [4.5, 14.5], cd: 6.5, w: 1.7, dauer: 1, fn: eiche.ranke },
    { id: 'sprung', p: 1, atk: 5, d: [9.5, 34], cd: 14, w: 1.5, dauer: 1, fn: eiche.sprung },
    { id: 'kopfstoss', p: 1, s: 1, atk: 6, d: [3, 8.5], cd: 9, w: 1.6, dauer: 1, fn: eiche.kopfstoss },
    { id: 'rammbaum', p: 1, s: 2, atk: 7, d: [6, 24], cd: 17, w: 1.4, dauer: 2, fn: eiche.rammbaum },
    { id: 'konter', p: 1, s: 3, atk: 8, d: [0, 7], cd: 15, w: 1.5, dauer: 2, fn: eiche.konter },
    { id: 'dreier', p: 2, atk: 9, d: [0, 6.6], cd: 9, w: 2.2, dauer: 3, pause: 0.5, fn: eiche.dreier },
    { id: 'drehhieb', p: 2, atk: 10, d: [0, 5.6], cd: 11, w: 1.6, dauer: 1, fn: eiche.drehhieb },
    { id: 'trunk', p: 2, atk: 11, d: [0, 40], cd: 28, w: 1.5, dauer: 5, wenn: (K) => (K.trunkN || 0) < 3 && K.e.hp < K.e.maxHp * 0.42, fn: eiche.trunk },
    { id: 'stampf', p: 2, fl: 1, atk: 12, d: [0, 13], cd: 20, w: 1.2, dauer: 1, fn: eiche.stampf },
    { id: 'hagel', p: 2, s: 1, fl: 1, atk: 14, d: [4, 40], cd: 28, w: 1.1, dauer: 2, fn: eiche.hagel },
    { id: 'baumfall', p: 2, s: 3, fl: 1, atk: 12, d: [0, 40], cd: 40, w: 1.2, dauer: 4, fn: eiche.baumfall },
  ],
};

// ================================================================ Hrimgar, der Frostkoloss (Ebene 2): Frost, Kristalle, Kälte
// 0 Hieb, 1 Sprung, 2 Kristallsalve, 3 Ruf, 4 Frostatem, 5 Bodenstoß, 6 Phasenwechsel, 7 Dreierhieb, 8 Sturmlauf, 9 Faustbeben, 10 Gletscher, 11 Eisfaust
export const HRIMGAR = {
  thema: 'eis', farbe: '#bfe8ff', nah: 3.8, ...kreisArena(L => L.castle, 1.8),
  wende: { atk: 6, w: 1.3, r: 7.5, titel: 'Hrimgars Herz gefriert!', text: 'Der Eissturm bricht los – bleibt in Bewegung', fn: (K) => { frost.stern(K, 15, [4.6, 8, 11.4]); K.spaeter(1.3, () => frost.stern(K, 15, [4.6, 8, 11.4])); } },
  angriffe: [
    { id: 'hieb', p: 1, atk: 0, d: [0, 5.6], cd: 1.9, w: 3, fn: frost.hieb },
    { id: 'flocke', p: 1, atk: 1, d: [6, 18], cd: 9, w: 1.5, fn: frost.flocke },
    { id: 'salve', p: 1, atk: 2, d: [5, 34], cd: 7, w: 1.6, dauer: 2, fn: frost.salve },
    { id: 'netz', p: 1, atk: 3, d: [2, 34], cd: 10, w: 1.4, fn: frost.netz },
    { id: 'schneeball', p: 1, s: 1, atk: 10, d: [5, 34], cd: 15, w: 1.5, dauer: 3, fn: frost.schneeball },
    { id: 'splitter', p: 1, s: 2, atk: 5, d: [0, 16], cd: 13, w: 1.5, dauer: 2, fn: frost.splitter },
    { id: 'ring', p: 1, s: 3, atk: 11, d: [2, 34], cd: 17, w: 1.5, dauer: 3, fn: frost.ring },
    { id: 'schrift', p: 2, atk: 4, d: [3, 18], cd: 13, w: 1.5, dauer: 3, fn: frost.schrift },
    { id: 'schach', p: 2, atk: 3, d: [0, 34], cd: 16, w: 1.4, dauer: 4, fn: frost.schach },
    { id: 'faeuste', p: 2, atk: 7, d: [0, 8], cd: 9, w: 2, dauer: 1, fn: frost.faeuste },
    { id: 'beben', p: 2, atk: 9, d: [0, 15], cd: 13, w: 1.4, dauer: 2, fn: (K) => { const e = K.e; e.lockFace = true; const um = K.rnd() < 0.5; K.beben(3, 4.3, 0.95, { d: 0.8, takt: 0.55, umgekehrt: um }); K.hol(0.8, () => K.sim.setActive(e, 1.15, () => {}, () => { e.lockFace = false; })); } },
    { id: 'gletscher', p: 2, atk: 10, d: [0, 34], cd: 15, w: 1.3, dauer: 4, fn: (K) => { const T = K.e.target, m = K.mitte(), g = Math.atan2(T.head.x - K.e.x, T.head.z - K.e.z), l = () => K.rnd(-m.r * 0.55, m.r * 0.55); K.wand({ g, v: 6, luecken: [l()], lw: 1.7, k: 1, slow: 1.5, d: 1.1, src: 'Gletscherwand' }); K.spaeter(1.6, () => K.wand({ g, v: 6, luecken: [l()], lw: 1.7, k: 1, slow: 1.5, d: 1.1, src: 'Gletscherwand' })); K.hol(1.0, () => {}); } },
    { id: 'rutsche', p: 2, s: 1, atk: 8, d: [6, 26], cd: 13, w: 1.5, dauer: 2, fn: frost.rutsche },
    { id: 'schnee', p: 2, s: 1, atk: 3, d: [0, 34], cd: 17, w: 1.2, dauer: 3, fn: (K) => { const e = K.e, a = K.rnd(TAU), r = K.rnd() < 0.5 ? 1 : -1; K.hol(0.9, () => { for (let i = 0; i < 4; i++) K.wirbel({ x: e.x, z: e.z, r0: 2.5, vr: 2.2, a0: a + i * TAU / 4, va: 0.95 * r, r: 1.5, dauer: 5.5, d: 0.6, k: 0.4, slow: 1, src: 'Schneewirbel' }); }); } },
    { id: 'blick', p: 2, s: 2, atk: 6, d: [0, 34], cd: 22, w: 1.5, dauer: 5, fn: frost.blick },
    { id: 'weiss', p: 2, s: 3, atk: 6, d: [0, 34], cd: 34, w: 1.6, dauer: 4, pause: 1.6, fn: frost.weiss },
  ],
};

// ================================================================ Morl, der Grubenwächter (Ebene 3): Ketten, Pulver, Stollen
// 0 Hieb, 1 Sprung, 2 Wirbel, 3 Totenruf, 4 Steinschlag, 5 Raserei, 6 Doppelwirbel, 7 Hackenwurf, 8 Fasswurf, 9 Laterne, 10 Kristallader, 11 Lorenpfiff, 12 Dreierhieb
export const morlPlan = ({ sees, steer }) => ({
  thema: 'erz', farbe: '#9af0e0', nah: 2.4, sicht: (sim, e, T) => sees(sim, e.x, e.z, T.head.x, T.head.z), weg: steer,
  mitte: (sim) => sim.L.arena, frei: (sim, x, z) => { const A = sim.L.arena; return Math.hypot(x - A.x, z - A.z) < A.r - 0.6 && sim.L.walkAt(x, z); },
  wende: { atk: 5, w: 1.4, r: 6, titel: 'Morl gerät in Raserei!', text: 'Der Berg selbst reißt auf – Adern, Ketten und Pulver', fn: (K) => { const a = K.rnd(TAU); for (let i = 0; i < 5; i++) grube.ast(K, a + i * TAU / 5, 2); } },
  angriffe: [
    { id: 'hieb', p: 1, atk: 0, d: [0, 5.5], cd: 1.7, w: 3, fn: grube.hieb },
    { id: 'kette', p: 1, atk: 7, d: [5, 16], cd: 9, w: 1.7, dauer: 1, fn: grube.kette },
    { id: 'kugel', p: 1, atk: 2, d: [0, 9], cd: 14, w: 1.6, dauer: 4, fn: grube.kugel },
    { id: 'stein', p: 1, atk: 4, d: [0, 40], cd: 11, w: 1.3, blind: true, dauer: 2, fn: grube.stein },
    { id: 'hacke', p: 1, atk: 7, d: [4, 20], cd: 7, w: 1.4, dauer: 1, fn: (K, T) => { const e = K.e; K.hol(0.8, () => { const wirf = (off) => { const oy = e.y + 1.5, dx = T.head.x - e.x, dz = T.head.z - e.z, l = Math.hypot(dx, dz) || 1, c = Math.cos(off), s = Math.sin(off), ux = (dx * c - dz * s) / l, uz = (dx * s + dz * c) / l, v = 14, t1 = Math.min(1.05, (l + 4) / v); K.sim.shoot('bwhacke', e.x + ux * 1.2, oy, e.z + uz * 1.2, ux * v, (T.head.y - 0.4 - oy) / t1 * 0.6, uz * v, { dmg: K.dmg * 0.8, src: 'Hackenwurf', life: t1 });
      K.spaeter(t1, () => { const x = e.x + ux * (1.2 + v * t1), z = e.z + uz * (1.2 + v * t1), bx = e.x - x, bz = e.z - z, b = Math.hypot(bx, bz) || 1; K.sim.shoot('bwhacke', x, oy, z, bx / b * v, 0, bz / b * v, { dmg: K.dmg * 0.8, src: 'Hackenwurf', life: b / v }); }); }; if (K.zwei) { wirf(0.28); wirf(-0.28); } else wirf(0); K.sim.setActive(e, 1.0, () => {}); }); } },
    { id: 'lunte', p: 1, s: 1, atk: 8, d: [2, 40], cd: 13, w: 1.5, blind: true, dauer: 3, fn: grube.lunte },
    { id: 'haende', p: 1, s: 2, atk: 3, d: [2, 30], cd: 16, w: 1.4, blind: true, dauer: 3, fn: grube.haende },
    { id: 'gas', p: 1, s: 3, atk: 9, d: [0, 40], cd: 18, w: 1.5, blind: true, dauer: 3, fn: grube.gas },
    { id: 'stiche', p: 2, atk: 12, d: [0, 7], cd: 7, w: 2, fn: grube.stiche },
    // Schichtglocke: Schlag auf Schlag brechen Spitzhacken dort aus dem Boden, wo die Spieler gerade stehen
    { id: 'glocke', p: 2, atk: 3, d: [0, 40], cd: 16, w: 1.1, blind: true, dauer: 2, fn: (K) => { K.sage('Morl läutet die Schichtglocke!'); K.hol(1.0, () => { for (let i = 0; i < 4; i++) K.spaeter(i * 0.6, () => alle(K, p => { const [x, z] = K.voraus(p, i % 2 ? 0.5 : 0.1); K.kreis(x, z, 1.9, 0.9, 0.7, { src: 'Schichtglocke' }); })); }); } },
    { id: 'fass', p: 2, atk: 8, d: [3, 22], cd: 10, w: 1.5, fn: (K, T) => K.hol(0.85, () => { for (let i = 0; i < 3; i++) K.spaeter(i * 0.28, () => { const [x, z] = i ? K.nahe(T.head.x, T.head.z, 5, 2) : K.voraus(T, 0.5), t = 1.05; K.wurf('bwfass', x, z, t, 0.3, { hoch: 2.6 }); K.kreis(x, z, 2.7, t, 0.9, { art: 'explosion', s: 'glut', src: 'Sprengfass', dann: () => K.zone(x, z, 1.8, 4.5, 0.2, { s: 'glut', src: 'Brennendes Öl' }) }); }); }) },
    { id: 'laterne', p: 2, atk: 9, d: [0, 16], cd: 17, w: 1.3, dauer: 4, fn: (K) => { const e = K.e, v = (K.rnd() < 0.5 ? 1 : -1) * 0.72; e.lockFace = true; K.strahl({ n: 3, v, dauer: 3.6, l: 13, w: 0.62, k: 0.6, d: 1.0, g: e.rot + 0.7, src: 'Grubenlicht', deckung: true }); K.hinweis('laterne', 'Das Grubenlicht brennt – lauf mit den Strahlen mit oder stell dich hinter eine Säule.'); K.hol(1.0, () => K.sim.setActive(e, 3.6, () => {}, () => { e.lockFace = false; })); } },
    { id: 'ader', p: 2, atk: 10, d: [2, 18], cd: 10, w: 1.6, dauer: 1, fn: grube.ader },
    { id: 'loren', p: 2, s: 1, atk: 11, d: [0, 40], cd: 15, w: 1.5, blind: true, dauer: 3, fn: grube.loren },
    { id: 'klopfen', p: 2, s: 1, atk: 4, d: [0, 40], cd: 24, w: 1.4, blind: true, dauer: 6, fn: grube.klopfen },
    { id: 'streb', p: 2, s: 2, atk: 4, d: [0, 40], cd: 22, w: 1.4, blind: true, dauer: 5, fn: grube.streb },
    { id: 'mahlwerk', p: 2, s: 3, atk: 5, d: [0, 40], cd: 32, w: 1.6, blind: true, dauer: 7, pause: 1.6, fn: grube.mahlwerk },
  ],
});

// ================================================================ Kheret, der Skarabäuskönig (Ebene 4): Sand, Sonne, Skarabäen
// 0 Scherenhieb, 1 Eingraben, 2 Giftsalve, 3 Sandwirbel, 4 Schwarm, 5 Brüllen, 6 Sonnenstrahl, 7 Hornsturm, 8 Himmelssturz, 9 Sandstoß, 10 Sandwoge, 11 Scherentanz
export const kheretPlan = ({ blast, lob, rfx }) => ({
  thema: 'sand', farbe: '#ffd890', nah: 4.5,
  mitte: (sim) => ({ x: sim.L.great.x, z: sim.L.great.z, r: 23 }), frei: (sim, x, z) => { const [lx, lz] = sim.L.great.toL(x, z); return Math.hypot(lx, lz) < 22.5 && !(lz < -18.2 && Math.abs(lx) < 7.6); },   // Achteck des Sonnentempels ohne den Thron
  wende: { atk: 5, w: 1.2, r: 6.5, titel: 'Die Sonne des Königs erwacht!', text: 'Kheret ruft Sand und Licht zu Hilfe – achtet auf den Boden', fn: (K) => { sonne.rad(K); K.spaeter(1.4, () => sonne.rad(K)); } },
  angriffe: [
    { id: 'hieb', p: 1, atk: 0, d: [0, 5.4], cd: 1.9, w: 3, fn: sonne.hieb },
    { id: 'graben', p: 1, atk: 1, d: [5, 34], cd: 9, w: 1.5, dauer: 2.4, fn: (K, T) => sonne.graben(K, T, { blast, rfx }) },
    { id: 'gift', p: 1, atk: 2, d: [4, 34], cd: 5, w: 1.5, fn: (K, T) => { const { sim, e } = K; rfx(sim, 'giftsalve', 'cast', e.x + Math.sin(e.rot) * 2.2, e.z + Math.cos(e.rot) * 2.2, { y: Math.round((e.y + 2.4) * 100) / 100, s: 1.6 }); K.hol(0.7, () => { const n = K.zwei ? 9 : 6; for (let i = 0; i < n; i++) lob(sim, e, T, 'w4salve', (i - (n - 1) / 2) * 0.16, 0.95 + sim.rng() * 0.3, K.dmg * 0.5, 2.2, { slow: 0.8 }); }); } },
    { id: 'treibsand', p: 1, atk: 9, d: [2, 34], cd: 12, w: 1.4, dauer: 2, fn: sonne.treibsand },
    { id: 'peitsche', p: 1, atk: 3, d: [2, 34], cd: 13, w: 1.4, dauer: 3, fn: sonne.peitsche },
    { id: 'kugel', p: 1, s: 1, atk: 6, d: [3, 34], cd: 14, w: 1.5, dauer: 3, fn: sonne.kugel },
    { id: 'domino', p: 1, s: 2, atk: 9, d: [2, 34], cd: 16, w: 1.5, dauer: 3, fn: sonne.domino },
    { id: 'fluch', p: 1, s: 3, atk: 5, d: [0, 34], cd: 19, w: 1.5, dauer: 3, fn: sonne.fluch },
    { id: 'tanz', p: 2, atk: 11, d: [0, 8], cd: 8, w: 2, dauer: 1, fn: sonne.tanz },
    { id: 'flug', p: 2, atk: 8, d: [3, 34], cd: 15, w: 1.4, dauer: 3, fn: sonne.flug },
    { id: 'schwarm', p: 2, atk: 4, d: [3, 34], cd: 15, w: 1, fn: (K, T) => K.hol(0.8, () => { const { sim, e } = K, [tx, tz] = K.nahe(T.head.x, T.head.z, 1.5), q = (v) => Math.round(v * 100) / 100; sim.io.emit({ t: 'fx', k: 'f4schwarm', x: q(e.x + Math.sin(e.rot) * 2), y: q(e.y + 2.2), z: q(e.z + Math.cos(e.rot) * 2), tx: q(tx), tz: q(tz), d: 0.8 }); K.spaeter(0.8, () => { K.treffe((px, pz) => Math.hypot(px - tx, pz - tz) < 2.4, 0.35, { src: 'Skarabäenschwarm', slow: 0.6 }); K.zone(tx, tz, 2.4, 5, 0.16, { src: 'Skarabäenschwarm', slow: 0.6 }); }); }) },
    { id: 'obelisk', p: 2, atk: 9, d: [0, 34], cd: 16, w: 1.2, dauer: 2, fn: (K, T) => K.hol(0.9, () => { const a0 = K.rnd(TAU), S = []; alle(K, p => S.push([p.head.x, p.head.z])); for (let i = 0; i < 5; i++) S.push(K.nahe(T.head.x + Math.cos(a0 + i * TAU / 5) * 6.5, T.head.z + Math.sin(a0 + i * TAU / 5) * 6.5, 1.5)); S.forEach(([x, z], i) => { K.kreis(x, z, 1.9, 0.95 + i * 0.14, 0.95, { art: 'obelisk' }); K.kreis(x, z, 4.3, 2.6 + i * 0.14, 0.8, { art: 'sonnenring', innen: 1.2 }); }); }) },
    { id: 'spiegel', p: 2, atk: 6, d: [0, 34], cd: 19, w: 1.4, dauer: 5, fn: sonne.spiegel },
    { id: 'zickzack', p: 2, s: 1, atk: 7, d: [5, 28], cd: 14, w: 1.5, dauer: 3, fn: sonne.zickzack },
    { id: 'parade', p: 2, s: 1, atk: 4, d: [0, 34], cd: 22, w: 1.3, dauer: 5, fn: sonne.parade },
    { id: 'strom', p: 2, s: 2, atk: 4, d: [0, 34], cd: 24, w: 1.3, dauer: 6, fn: sonne.strom },
    { id: 'raetsel', p: 2, s: 2, atk: 5, d: [0, 34], cd: 27, w: 1.4, dauer: 4, pause: 1.4, fn: sonne.raetsel },
    { id: 'sonnenuhr', p: 2, s: 3, atk: 6, d: [0, 34], cd: 36, w: 1.6, dauer: 9, pause: 1.6, fn: sonne.sonnenuhr },
  ],
});
