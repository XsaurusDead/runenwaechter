// Minimuster: die besonderen Angriffe der fünf Minibosse. Jeder gehört genau einem; Bausteine aus bosskampf.js und bossmuster.js, Pläne in minibosse.js.
// Wie dort gilt: jede Gefahr kündigt sich am Boden an, gerechnet wird nur beim Spielleiter.
import { TAU } from './bosskampf.js';
import { pfad, sogEreignis as sog } from './bossmuster.js';
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000, { sin, cos, hypot, atan2, min, max, PI } = Math, klemm = (x, a, b) => max(a, min(b, x));
const winkel = (a) => ((a + PI) % TAU + TAU) % TAU - PI, zu = (e, p) => atan2(p.head.x - e.x, p.head.z - e.z), ab = (x, z, g, d) => [x + sin(g) * d, z + cos(g) * d];
const alle = (K, fn, n = 4) => K.spieler().slice(0, n).forEach(fn), frei = (e) => { e.lockFace = false; };
// Ausholen und danach t Sekunden stehen bleiben, die Blickrichtung bleibt dabei fest
const steh = (K, w, t, fn = null, ende = null) => { const e = K.e; e.lockFace = true; K.hol(w, () => { fn?.(); K.sim.setActive(e, t, () => {}, () => { frei(e); ende?.(); }); }); };
// So weit kommt man von (x, z) in Richtung g, ohne den Kampfplatz zu verlassen
const reicht = (K, x, z, g, l) => { let L = 1; for (; L < l; L += 0.5) if (!K.frei(...ab(x, z, g, L))) break; return L; };

// ================================================================ Grimmhauer, der Dornenkeiler
export const keiler = {
  // Hauer: ein Stoß nach oben, dann setzt er zwei Meter nach und stößt noch einmal zu
  hauer(K) { const { e, sim } = K; K.hol(0.55, () => { K.hieb(3.4, 0.8, { hoch: 0.9, seite: 1 }); let n = 0, t = 0; sim.setActive(e, 0.62, (dt) => { t += dt; const T = e.target; if (T) sim.face(e, T.head.x, T.head.z, dt, 4); if (t > 0.18 && t < 0.42) { sim.move(e, sin(e.rot), cos(e.rot), 8, dt, 1); } if (t > 0.42 && !n++) { K.hieb(3.4, 0.6, { hoch: 0.9, seite: -1 }); K.fx('furche', { x: r2(e.x), z: r2(e.z), g: r3(e.rot) }); } }); }); },
  // Schlägt im Rennen drei Haken und reißt an jeder Ecke den Boden auf
  haken(K, T) {
    const { e, sim } = K, [tx, tz] = K.voraus(T, 0.3), l = klemm(hypot(tx - e.x, tz - e.z), 5, 16), g = atan2(tx - e.x, tz - e.z), u = K.rnd() < 0.5 ? 1 : -1, P = [[e.x, e.z]], n = 4;
    for (let i = 1; i <= n; i++) { const s = i === n ? 0 : u * (i % 2 ? 1 : -1) * min(3.1, l * 0.3), [x, z] = ab(...ab(e.x, e.z, g, l * i / n), g + PI / 2, s); if (!K.frei(x, z)) break; P.push([x, z]); }
    if (P.length < 2) return K.hol(0.5, () => K.hieb(3.6, 1, { hoch: 0.9 })); const lang = pfad(K, P, 2.1, 0.7, 0, { art: 'nichts', v: 18 }); e.rot = atan2(P[1][0] - e.x, P[1][1] - e.z); e.lockFace = true; K.hinweis('haken', 'Grimmhauer schlägt Haken: Bleib in den Bögen neben seiner Bahn.');
    K.hol(0.72, () => { let i = 1, tr = false; const einmal = new Map(), zeit = lang / 12 + 0.5; K.fx('sturm', { l: r2(lang / 12), b: 1 }); sim.setActive(e, zeit, (dt) => { const [x, z] = P[i], dx = x - e.x, dz = z - e.z, q = hypot(dx, dz) || 1e-3; e.rot = atan2(dx, dz); sim.move(e, dx / q, dz / q, 12, dt, 1); K.treffe((px, pz) => hypot(px - e.x, pz - e.z) < 1.75, 0.8, { melee: true, einmal, ab: 0.9 }); if (einmal.size && !tr) { tr = true; e.stT = Math.min(e.stT, 0.28); }
      if (q < 0.7) { K.fx('furche', { x: r2(e.x), z: r2(e.z), g: r3(e.rot) }); K.fx('kreis', { x: r2(e.x), z: r2(e.z), r: 1.6, i: 0, d: 0, w: 'schlag' }); if (++i >= P.length) { i = P.length - 1; e.stT = 0; } } }, () => { frei(e); K.pause = 0.8; }); });
  },
  // Stampft: Hufabdrücke laufen links, rechts, links auf jeden Spieler zu
  hufe(K) {
    const e = K.e; K.hinweis('hufe', 'Unsichtbare Hufe stampfen auf dich zu – lauf im Bogen, sie drehen nur langsam.'); K.kreis(e.x, e.z, 2.9, 0.85, 1, { art: 'schlag', melee: true });
    steh(K, 0.85, 1.1, () => alle(K, p => { let x = e.x, z = e.z, g = zu(e, p); for (let i = 0; i < 12; i++) K.spaeter(i * 0.17, () => { g += klemm(winkel(atan2(p.head.x - x, p.head.z - z) - g), -0.42, 0.42); [x, z] = ab(x, z, g, 1.55); const [a, b] = ab(x, z, g + PI / 2, i % 2 ? 0.75 : -0.75); K.kreis(a, b, 1.2, 0.62, 0.7, { src: 'Hufschlag' }); }); }, 3));
  },
  // Die Wurzeln nehmen Witterung auf: sie brechen überall dort auf, wo man gerade gelaufen ist
  faehrte(K) {
    K.hinweis('faehrte', 'Die Wurzeln folgen deiner Spur! Bleib in Bewegung und kreuz den eigenen Weg nicht.');
    steh(K, 0.8, 0.6, () => alle(K, p => { let lx = 1e9, lz = 0, lt = 0; for (let i = 0; i < 14; i++) K.spaeter(i * 0.24, () => { if (hypot(p.head.x - lx, p.head.z - lz) < 0.7 && i - lt < 4) return; lx = p.head.x; lz = p.head.z; lt = i; K.kreis(lx, lz, 1.3, 0.85, 0.65, { slow: 0.6, src: 'Wurzelfährte' }); }); }, 3));
  },
  // Schleudert Schlamm rund um das Ziel und stürmt los, solange man darin feststeckt
  schlamm(K, T) {
    const a0 = K.rnd(TAU), n = 7; K.hinweis('schlamm', 'Der Schlamm bremst! Such die Lücke, bevor er losstürmt.');
    K.e.lockFace = true; K.hol(0.8, () => { for (let i = 0; i < n; i++) { const [x, z] = K.nahe(...ab(T.head.x, T.head.z, a0 + i * TAU / n, i % 2 ? 2.7 : 4.6), 0.7), t = 0.85 + (i % 3) * 0.08; K.wurf('mberde', x, z, t, 0.25, { hoch: 0.8, vor: 0.4 }); K.spaeter(t, () => K.zone(x, z, 1.75, 5.5, 0.04, { slow: 1.5, src: 'Schlamm' })); } K.sim.setActive(K.e, 1.15, () => {}, () => { frei(K.e); K.sturm({ w: 0.7, v: 14, l: 18, b: 1.15, k: 1.15, atk: 2, spur: (x, z) => K.fx('furche', { x: r2(x), z: r2(z), g: r3(K.e.rot) }), dann: () => { K.pause = 1; } }); }); });
  },
};

// ================================================================ Hrodgrim, der Frostriese
export const riese = {
  // Keulenhieb: wo die Keule einschlägt, bleibt eine Weile Glatteis
  hieb(K) { K.hol(0.75, () => { K.hieb(4.3, 1, { hoch: 1.8, slow: 0.6 }); const [x, z] = ab(K.e.x, K.e.z, K.e.rot, 2.6); K.fx('kreis', { x: r2(x), z: r2(z), r: 1.7, i: 0, d: 0, w: 'schlag' }); K.zone(x, z, 1.8, 3, 0.03, { slow: 1.2, src: 'Glatteis' }); }); },
  // Unter den Füßen blühen drei Eisblumen auf, jede größer als die davor
  eisblumen(K) { const e = K.e; K.hinweis('eisblumen', 'Eisblumen! Jede ist größer als die letzte – lauf immer weiter hinaus.'); K.kreis(e.x, e.z, 3.4, 0.95, 1, { art: 'schlag', melee: true, slow: 1 }); steh(K, 0.95, 0.6, () => alle(K, p => [1.5, 2.3, 3.3].forEach((r, i) => K.spaeter(i * 0.72, () => K.kreis(p.head.x, p.head.z, r, 0.95, 0.65 + 0.12 * i, { slow: 1, src: 'Eisblume' }))))); },
  // Bläst einen Kegel aus Kälte vor sich her
  hauch(K) { K.hinweis('hauch', 'Frosthauch! Raus aus dem Kegel, er bremst dich aus.'); K.kegel(11, 0.44, 0.85, 0.26, { dauer: 1.9, takt: 0.32, slow: 1.3, src: 'Frosthauch' }); steh(K, 0.85, 1.9); },
  // Pendelt die Keule: linke Hälfte, rechte Hälfte, dann nach vorn
  pendel(K) {
    const e = K.e, u = K.rnd() < 0.5 ? 1 : -1; K.hinweis('pendel', 'Die Keule pendelt: Wechsle mit ihr die Seite.'); K.kegel(5.2, 1.42, 0.7, 0.85, { dreh: u * PI / 2, melee: true, slow: 0.5 }); e.lockFace = true;
    K.hol(0.7, () => { K.fx('hieb', { x: r2(e.x), y: r2(e.y + 1.8), z: r2(e.z), g: r3(e.rot), r: 4.6, o: u }); K.kegel(5.2, 1.42, 0.55, 0.85, { dreh: -u * PI / 2, melee: true, slow: 0.5 }); K.spaeter(0.55, () => { K.fx('hieb', { x: r2(e.x), y: r2(e.y + 1.8), z: r2(e.z), g: r3(e.rot), r: 4.6, o: -u }); const [x, z] = ab(e.x, e.z, e.rot, 3.4); K.kreis(x, z, 3.1, 0.55, 1.15, { art: 'schlag', slow: 1 }); }); K.sim.setActive(e, 1.15, () => {}, () => frei(e)); });
  },
  // Dreht sich im Kreis und schleudert Schneebälle in alle Richtungen; wo sie landen, bleibt Glatteis
  ballhagel(K, T) {
    const e = K.e, a0 = K.rnd(TAU); K.fx('kreis', { x: r2(e.x), z: r2(e.z), r: 3.2, i: 0, d: 0.75, w: 'nichts' });
    K.hol(0.75, () => { K.fx('dreh', { l: 1.6, r: 3.0 }); const einmal = new Map(); for (let i = 0; i < 11; i++) K.spaeter(i * 0.14, () => { const [x, z] = i % 3 === 0 ? K.voraus(T, 0.45) : K.nahe(...ab(e.x, e.z, a0 + i * 2.4, 3.8 + K.rnd(6.5)), 1), t = 0.95; K.wurf('f3brocken', x, z, t, 0.3, { hoch: 3.2, vor: 0.5, slow: 0.6 }); K.kreis(x, z, 1.75, t, 0.6, { art: 'schlag', slow: 0.6, src: 'Schneeball', dann: () => K.zone(x, z, 1.6, 4, 0.05, { slow: 1.1, src: 'Glatteis' }) }); });
      K.sim.setActive(e, 1.6, () => K.treffe((px, pz) => hypot(px - e.x, pz - e.z) < 3.1, 0.7, { melee: true, einmal, ab: 0.8 })); });
  },
  // Querspalten: Riss um Riss bricht das Eis quer vor ihm auf, immer weiter weg
  querspalten(K, T) {
    const e = K.e, g = zu(e, T), x0 = e.x, z0 = e.z; e.rot = g; K.hinweis('querspalten', 'Die Spalten kommen der Reihe nach: Tritt über die Stelle, die gerade aufgebrochen ist.');
    for (let i = 0; i < 6; i++) { const [x, z] = ab(x0, z0, g, 2.8 + i * 2.6); if (!K.frei(x, z)) break; const b = 4.6 + i * 0.5; pfad(K, [ab(x, z, g + PI / 2, -b), [x, z], ab(x, z, g + PI / 2, b)], 1.7, 0.9 + i * 0.3, 0.9, { v: 70, slow: 1.3, src: 'Gletscherspalte' }); } steh(K, 0.92, 0.7);
  },
  // Lawine: Schneebrocken rollen nebeneinander quer durch das Lager, zwei der neun Bahnen bleiben immer frei
  lawine(K, T) {
    const m = K.mitte(), g = zu(K.e, T), v = 11, r = 1.3, B = [-4, -3, -2, -1, 0, 1, 2, 3, 4], l = m.r * 2 - 2; K.sage('Lawine!', 'Zwei Bahnen bleiben frei'); for (let i = B.length - 1; i > 0; i--) { const j = Math.floor(K.rnd(i + 1)); [B[i], B[j]] = [B[j], B[i]]; } B.length = 7;
    steh(K, 0.8, 1.1, () => B.forEach((o, i) => K.spaeter(i * 0.3, () => { const [x, z] = ab(...ab(m.x, m.z, g, 1 - m.r), g + PI / 2, o * 2.9), d = 0.95, einmal = new Map(), sx = sin(g), sz = cos(g); K.fx('rolle', { x: r2(x), z: r2(z), g: r3(g), l: r2(l), v, r, d }); K.laufe(l / v, (dt, t) => K.treffe((px, pz) => hypot(px - x - sx * v * t, pz - z - sz * v * t) < r + 0.25, 0.9, { einmal, ab: 2, slow: 0.8, src: 'Lawine' }), d); })));
  },
  // Bauchlandung: rundum bricht das Eis, nur direkt bei ihm ist man sicher
  bauch(K, T) {
    const { e, sim } = K, w = 0.85, t = 0.8; let [x, z] = ab(T.head.x, T.head.z, zu(e, T) + PI, 3.6); if (!K.frei(x, z)) [x, z] = [e.x, e.z]; K.hinweis('bauch', 'Bauchlandung! Lauf in den Ring hinein – direkt bei ihm ist es sicher.'); K.kreis(x, z, 7.6, w + t, 1.15, { innen: 2.7, art: 'schlag', slow: 1, src: 'Bauchlandung' });
    K.hol(w, () => { const ax = e.x, az = e.z; let q = 0; sim.setActive(e, t, (dt) => { q = min(1, q + dt / t); e.x = ax + (x - ax) * q; e.z = az + (z - az) * q; e.jump = sin(q * PI) * 4; }, () => { e.jump = 0; K.pause = 1; }); });
  },
};

// ================================================================ Veshra, die Kristallwitwe
export const witwe = {
  // Beißt zu und springt sofort aus der Reichweite zurück
  biss(K) { const { e, sim } = K; K.hol(0.5, () => { K.hieb(3.2, 1, { hoch: 0.8, slow: 0.4 }); const g = e.rot + PI, l = max(0, reicht(K, e.x, e.z, g, 4.5) - 1), x0 = e.x, z0 = e.z, t = 0.34; let q = 0; e.lockFace = true; if (l > 1) sim.setActive(e, t, (dt) => { q = min(1, q + dt / t); [e.x, e.z] = ab(x0, z0, g, l * q); e.jump = sin(q * PI) * 0.8; }, () => { e.jump = 0; frei(e); }); else frei(e); }); },
  // Lässt sich auf ihr Ziel fallen und spannt unter sich ein Netz
  netzfall(K) { K.sprung({ w: 0.7, t: 0.7, h: 1.5, r: 3.0, k: 1.1, dann: () => K.zone(K.e.x, K.e.z, 3.3, 5.5, 0.08, { w: 'netz', slow: 1.1, src: 'Klebriges Netz' }) }); },
  // Ein ganzes Spinnennetz aus Kristall: erst die Speichen, dann der innere, dann der äußere Faden
  radnetz(K) {
    const e = K.e, g0 = e.rot, n = 7, x0 = e.x, z0 = e.z; K.hinweis('radnetz', 'Ein Netz aus Kristall! Stell dich in eine Masche.');
    for (let i = 0; i < n; i++) { const g = g0 + (i + 0.5) * TAU / n, l = reicht(K, x0, z0, g, 11); if (l > 2.4) K.linie(...ab(x0, z0, g, 1.3), g, l - 1, 1.25, 0.9, 0.8, { slow: 0.8, v: 22 }); }
    for (const [r, d] of [[4.0, 1.45], [7.6, 2.0]]) { let P = []; const los = () => { if (P.length > 2) pfad(K, P, 1.2, d, 0.75, { v: 40, slow: 0.8, src: 'Kristallfaden' }); P = []; }; for (let i = 0; i <= 28; i++) { const p = ab(x0, z0, g0 + i * TAU / 28, r); if (K.frei(...p)) P.push(p); else los(); } los(); } steh(K, 0.9, 1.0);
  },
  // Beintrommel: bei jedem Schlag stürzt eine Reihe Steine aus der Firste, immer mit einer Lücke
  reihen(K, T) {
    const e = K.e, g = zu(e, T), x0 = e.x, z0 = e.z; e.rot = g; K.hinweis('reihen', 'Reihe um Reihe stürzt die Decke ein – jede hat eine Lücke.');
    const reihe = (i) => { K.fx('kreis', { x: r2(x0), z: r2(z0), r: 2.2, i: 0, d: 0, w: 'schlag' }); const lu = Math.floor(K.rnd(4)) - 1.5; for (let j = -1.5; j <= 1.5; j++) { if (j === lu) continue; const [x, z] = ab(...ab(x0, z0, g, 3.4 + i * 2.9), g + PI / 2, j * 2.7); if (!K.frei(x, z)) continue; K.fx('regen', { x: r2(x), z: r2(z), r: 1.55, d: 0.95 }); K.spaeter(0.95, () => K.treffe((px, pz) => hypot(px - x, pz - z) < 1.55, 0.75, { src: 'Steinschlag' })); } };
    e.lockFace = true; K.hol(0.6, () => { reihe(0); for (let i = 1; i < 5; i++) K.spaeter(i * 0.34, () => reihe(i)); K.sim.setActive(e, 1.5, () => {}, () => frei(e)); });
  },
  // Klettert an die Firste und lässt über den Köpfen Kristalle herabregnen, zuletzt fällt sie selbst
  decke(K) {
    const { e, sim } = K, L = sim.L, hoch = klemm((L.ceilAt?.(e.x, e.z) ?? 6.5) - 2.2, 1.8, 4.6); K.hinweis('decke', 'Sie krabbelt über dir an der Decke! Bleib in Bewegung.');
    K.hol(0.6, () => { let t = 0, s = 0.2, fall = false; e.lockFace = false; sim.setActive(e, 4.0, (dt) => { t += dt; e.jump = hoch * min(1, t / 0.45) * (t > 3.55 ? max(0, 1 - ((t - 3.55) / 0.4) ** 2) : 1); const T = e.target; if (T && t < 3.0) { const dx = T.head.x - e.x, dz = T.head.z - e.z, q = hypot(dx, dz) || 1; if (q > 0.5) sim.move(e, dx / q, dz / q, 3.9, dt, 1); if ((s -= dt) <= 0) { s = 0.4; K.kreis(...K.voraus({ id: T.id, head: { x: e.x, z: e.z } }, 0), 1.45, 0.72, 0.65, { src: 'Kristallregen' }); } } if (t > 3.0 && !fall) { fall = true; K.kreis(e.x, e.z, 3.0, 0.9, 1.15, { art: 'schlag', src: 'Fallende Witwe' }); } }, () => { e.jump = 0; K.pause = 1; }); });
  },
};

// ================================================================ Khaz-Ur, der Sandgolem
export const golem = {
  // Faustschlag mit Nachbeben: an derselben Stelle bricht der Boden gleich noch einmal auf
  hieb(K) { K.hol(0.75, () => { K.hieb(4.0, 0.9, { hoch: 1.6 }); const [x, z] = ab(K.e.x, K.e.z, K.e.rot, 2.4); K.fx('kreis', { x: r2(x), z: r2(z), r: 1.6, i: 0, d: 0, w: 'schlag' }); K.kreis(x, z, 2.7, 0.75, 0.6, { src: 'Nachbeben' }); }); },
  // Sanduhr: vorn und hinten bricht der Sand auf, dann links und rechts
  sanduhr(K) { const e = K.e; K.hinweis('sanduhr', 'Die Sanduhr kippt: Wechsle nach dem ersten Schlag ins aufgebrochene Feld.'); const paar = (a, d) => { for (const u of [0, PI]) K.kegel(11, 0.72, d, 0.9, { dreh: a + u, slow: 0.8, src: 'Sanduhr' }); }; e.lockFace = true; paar(0, 0.9); K.hol(0.9, () => { paar(PI / 2, 0.85); K.sim.setActive(e, 0.95, () => {}, () => frei(e)); }); },
  // Linke Faust, rechte Faust, dann klatscht er beide zusammen: die Druckwelle jagt geradeaus
  klatsch(K) { const e = K.e; e.lockFace = true; const f = (a, d) => { const [x, z] = ab(e.x, e.z, e.rot + a, 3.2); K.kreis(x, z, 2.3, d, 0.8, { art: 'schlag', melee: true }); }; f(0.75, 0.65); K.hol(0.65, () => { f(-0.75, 0.45); K.kegel(13, 0.2, 1.15, 1.1, { src: 'Donnerklatscher', slow: 0.8 }); K.sim.setActive(e, 1.2, () => {}, () => { frei(e); K.pause = 0.8; }); }); },
  // Schleudert beide Fäuste; sie kehren auf demselben Weg zu ihm zurück
  faust(K, T) {
    const { e, sim } = K; K.hinweis('faust', 'Vorsicht: Seine Fäuste kommen zurück!'); const los = (lead) => { const [tx, tz] = K.voraus(T, lead), g = atan2(tx - e.x, tz - e.z), l = reicht(K, e.x, e.z, g, 13), v = 14, y = e.y + 1.5, k = { dmg: K.dmg * 0.9, src: 'Steinfaust', life: l / v }, [ax, az] = ab(e.x, e.z, g, 1.6), [bx, bz] = ab(e.x, e.z, g, l + 0.8); e.rot = g; sim.shoot('mbfaust', ax, y, az, sin(g) * v, 0, cos(g) * v, k);
      K.spaeter(l / v + 0.1, () => { K.fx('bahn', { x: r2(bx), z: r2(bz), g: r3(g + PI), l: r2(l), b: 1.5, d: 0.55 }); K.spaeter(0.55, () => sim.shoot('mbfaust', bx, y, bz, -sin(g) * v, 0, -cos(g) * v, k)); }); };
    K.hol(0.7, () => { los(0.1); let t = 0, n = 0; sim.setActive(e, 1.5, (dt) => { t += dt; if (t > 0.5 && !n++) los(0.45); }); });
  },
  // Stampft hinter seinem Ziel her, jeder Schritt lässt den Boden aufplatzen
  stampflauf(K) { const { e, sim } = K; K.hinweis('stampflauf', 'Er stampft dir nach! Halt Abstand, bis ihm die Luft ausgeht.'); K.hol(0.7, () => { let s = 0; sim.setActive(e, 3.0, (dt) => { const T = e.target; if (T) { const dx = T.head.x - e.x, dz = T.head.z - e.z, q = hypot(dx, dz) || 1; sim.face(e, T.head.x, T.head.z, dt, 3.2); if (q > 2.2) sim.move(e, sin(e.rot), cos(e.rot), 4.7, dt, 1); } if ((s -= dt) <= 0) { s = 0.46; const [x, z] = ab(e.x, e.z, e.rot, 2.4); K.kreis(x, z, 2.35, 0.42, 0.85, { art: 'schlag', melee: true }); } }, () => { K.pause = 1.1; }); }); },
  // Der Boden kippt: alle rutschen in eine Richtung, in Bahnen bricht der Sand hinterher
  rutsch(K) {
    const e = K.e, m = K.mitte(), g = K.rnd(TAU), R = m.r; K.sage('Sandrutsch!', 'Lauf gegen den Hang und halt dich zwischen den Bahnen'); const [zx, zz] = ab(m.x, m.z, g, 90); steh(K, 0.85, 2.4, () => sog(K, { x: zx, z: zz, r: 200, v: 2.0, d: 2.6, vor: 0.2 }));
    for (let i = -3; i <= 3; i++) { const q = ab(...ab(m.x, m.z, g, 1 - R), g + PI / 2, i * 3.4 + 0.8); K.linie(q[0], q[1], g, R * 2 - 2, 1.7, 1.1 + ((i + 3) * 3 % 7) * 0.32, 0.8, { v: 17, slow: 0.6, src: 'Sandrutsch' }); }
  },
};

// ================================================================ Vharok, der Glutritter
export const ritter = {
  // Schwerthieb, dessen Bogen einen Atemzug später in Flammen aufgeht
  hieb(K) { K.hol(0.55, () => { K.hieb(3.8, 1, { hoch: 1.5 }); K.kegel(4.4, 0.8, 0.6, 0.5, { src: 'Brennender Schnitt' }); }); },
  // Brennt ein Kreuz in den Boden, gleich darauf ein zweites dazwischen
  kreuz(K, T) { const e = K.e; K.hinweis('kreuz', 'Er zeichnet ein Kreuz, dann ein zweites dazwischen – bleib in Bewegung.'); const los = (d, a, lead) => { const [x, z] = K.voraus(T, lead), g = zu(e, T) + a; for (const u of [0, PI / 2]) pfad(K, [ab(x, z, g + u, -5.4), [x, z], ab(x, z, g + u, 5.4)], 1.35, d, 0.85, { v: 55, src: 'Flammenkreuz' }); }; e.lockFace = false; los(0.85, PI / 4, 0.25); K.hol(0.75, () => { los(0.85, 0, 0.3); K.sim.setActive(e, 0.7, (dt) => { K.sim.face(e, T.head.x, T.head.z, dt, 5); }); }); },
  // Springt zurück, unter ihm explodiert der Boden
  absprung(K, T) {
    const { e, sim } = K, x0 = e.x, z0 = e.z, w = 0.4, t = 0.55; let g = zu(e, T) + PI, l = 0; for (const a of [0, 0.7, -0.7, 1.3, -1.3]) { const q = reicht(K, x0, z0, g + a, 6.5); if (q > l + 0.6) { l = q; K.g = g + a; } } g = K.g; l = max(0, l - 0.6); K.hinweis('absprung', 'Er springt zurück – unter ihm geht der Boden hoch!'); K.kreis(x0, z0, 4.0, w + t + 0.1, 1.15, { art: 'explosion', src: 'Glutmine' });
    K.hol(w, () => { let q = 0; e.lockFace = true; sim.setActive(e, t, (dt) => { q = min(1, q + dt / t); [e.x, e.z] = ab(x0, z0, g, l * q); e.jump = sin(q * PI) * 2.2; }, () => { e.jump = 0; frei(e); K.pause = 0.25; K.spaeter(0.15, () => K.faecher('mbkugel', 1, 0, 13, 0.6, { hoch: 1.8, vor: 1.1, lead: 0.2 })); }); });
  },
  // Dreht sich mit brennender Klinge: Viertel um Viertel geht in Flammen auf
  klingenrad(K) {
    const e = K.e, u = K.rnd() < 0.5 ? 1 : -1, n = (K.sim.diff.stufe ?? 3) > 2 ? 9 : 6, takt = 0.3; e.lockFace = true; K.hinweis('klingenrad', 'Lauf mit der Klinge im Kreis – hinter ihr ist es sicher.'); for (let i = 0; i < n; i++) K.spaeter(max(0, i * takt - 0.05), () => K.kegel(8, 0.74, 0.75, 0.8, { dreh: u * i * PI / 2, src: 'Klingenrad' }));
    K.hol(0.75, () => { K.fx('dreh', { l: r2(n * takt), r: 3.2 }); K.sim.setActive(e, n * takt, () => {}, () => { frei(e); K.pause = 0.8; }); });
  },
  // Zieht blitzschnell durch: Bahn, Schnitt, dann brennt die Schneise
  blitzhieb(K, T, d, n = null) {
    const { e, sim } = K, [tx, tz] = K.voraus(T, 0.25), g = atan2(tx - e.x, tz - e.z), l = reicht(K, e.x, e.z, g, min(14, hypot(tx - e.x, tz - e.z) + 4)), x0 = e.x, z0 = e.z, w = n == null ? 0.75 : 0.5; n ??= (sim.diff.stufe ?? 3) > 1 ? 3 : 2; e.atk = 5; e.rot = g; e.lockFace = true; K.hinweis('blitzhieb', 'Blitzhieb! Weich zur Seite, die Schneise brennt nach.'); K.fx('bahn', { x: r2(x0), z: r2(z0), g: r3(g), l: r2(l), b: 1.9, d: w });
    K.hol(w, () => { const dauer = max(0.12, l / 42), einmal = new Map(); let q = 0; K.fx('sturm', { l: 0.3, b: 0.9 }); sim.setActive(e, dauer, (dt) => { q = min(1, q + dt / dauer); [e.x, e.z] = ab(x0, z0, g, l * q); }, () => { K.treffe((px, pz) => { const a = (px - x0) * sin(g) + (pz - z0) * cos(g), s = (px - x0) * cos(g) - (pz - z0) * sin(g); return a > -0.6 && a < l + 1 && Math.abs(s) < 1.1; }, 1, { melee: true, einmal, ab: 1 }); pfad(K, [[x0, z0], [e.x, e.z]], 1.6, 0.35, 0.5, { v: 60, src: 'Brennende Schneise' }); frei(e); const Z = e.target; if (n > 1 && Z) K.spaeter(0.28, () => { if (e.st === 1 || e.st === 4) ritter.blitzhieb(K, Z, d, n - 1); }); else K.pause = 1.0; }); });
  },
  // Klingenwacht: Wer ihn jetzt trifft, bekommt die Antwort sofort zurück
  wacht(K) {
    const { e, sim } = K, dauer = 2.6; K.hinweis('wacht', 'Klingenwacht! Nicht angreifen – jeder Treffer kommt als Glutfächer zurück.'); K.fx('wacht', { l: dauer, d: 0.6 });
    K.hol(0.6, () => { let hp = e.hp, s = 0; sim.setActive(e, dauer, (dt) => { s -= dt; const T = e.target; if (T) sim.face(e, T.head.x, T.head.z, dt, 6); if (e.hp < hp - 0.5 && s <= 0 && T) { s = 0.42; K.fx('hieb', { x: r2(e.x), y: r2(e.y + 1.5), z: r2(e.z), g: r3(e.rot), r: 3.4, o: K.rnd() < 0.5 ? 1 : -1 }); K.faecher('mbkugel', 3, 0.3, 17, 0.55, { hoch: 1.6, vor: 1.2, lead: 0.15 }); } hp = e.hp; }, () => { K.pause = 0.9; }); });
  },
  // Faust in den Boden: eine Kette von Explosionen, jede größer als die davor
  glutkette(K, T) { const e = K.e, g = zu(e, T); e.rot = g; let q = 2.2, x = e.x, z = e.z; for (let i = 0; i < 7; i++) { const r = 1.15 + i * 0.32, [a, b] = ab(x, z, g, q); if (!K.frei(a, b)) break; K.kreis(a, b, r, 0.7 + i * 0.2, 0.7 + i * 0.06, { art: 'explosion', src: 'Glutkette' }); q += r * 1.55 + 0.35; } steh(K, 0.7, 0.8); },
  // Rauscht im Bogen um sein Ziel herum und schlägt von der anderen Seite zu
  umgehung(K, T) {
    const { e, sim } = K, x = T.head.x, z = T.head.z, a0 = atan2(e.x - x, e.z - z), r0 = hypot(e.x - x, e.z - z), u = K.rnd() < 0.5 ? 1 : -1; if (!K.frei(...ab(x, z, a0 + PI, 2.7))) return ritter.blitzhieb(K, T, r0); K.hinweis('umgehung', 'Er ist plötzlich hinter dir – dreh dich um und weich aus!');
    e.lockFace = true; K.hol(0.4, () => { let q = 0; K.fx('sturm', { l: 0.4, b: 0.9 }); sim.setActive(e, 0.36, (dt) => { q = min(1, q + dt / 0.36); const a = a0 + u * PI * q, r = r0 + (2.7 - r0) * q, vx = e.x, vz = e.z; [e.x, e.z] = ab(x, z, a, r); e.rot = atan2(e.x - vx, e.z - vz); }, () => { e.atk = 0; e.rot = zu(e, T); K.kegel(4.6, 0.95, 0.55, 1.15, { melee: true }); K.hol(0.55, () => { K.hieb(4.0, 0.01, { hoch: 1.5 }); frei(e); }); }); });
  },
};
