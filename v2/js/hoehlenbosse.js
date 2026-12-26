// Die Minibosse der Höhlen (hoehlenplan.js): Morchelbart, der Sporenkönig, in der Moosgrotte (Ebene 1) und Sereth, die Skorpionkönigin, in der Skorpiongruft
// (Ebene 4). Je sieben bis acht Angriffe, die nur ihnen gehören; Bausteine aus bosskampf.js, Aufbau der Pläne wie in minibosse.js. Sie kämpfen in der hintersten
// Halle und verlassen die Höhle nicht. Gestalt: der Sporenfechter und der Sandskorpion in groß, mit eigenem Leuchtsaum.
import { kampfAI, TAU } from './bosskampf.js';
import { creatures } from './assets.js';

const { sin, cos, hypot, atan2, max, min, PI } = Math, ab = (x, z, g, d) => [x + sin(g) * d, z + cos(g) * d], zu = (e, p) => atan2(p.head.x - e.x, p.head.z - e.z), r2 = (v) => Math.round(v * 100) / 100;
const alle = (K, fn, n = 4) => K.spieler().slice(0, n).forEach(fn);
const steh = (K, w, t, fn = null, ende = null) => { const e = K.e; e.lockFace = true; K.hol(w, () => { fn?.(); K.sim.setActive(e, t, () => {}, () => { e.lockFace = false; ende?.(); }); }); };
// Kampfplatz: die Halle rund um den Schlafplatz, nur wo Höhlenboden ist (1 m Abstand zur Wand)
const halle = (r) => ({ mitte: (sim, e) => ({ x: e.home.x, z: e.home.z, r: r - 2 }), frei: (sim, x, z, e) => hypot(x - e.home.x, z - e.home.z) < r && (!sim.L.grotte || sim.L.grotte.abstand(x, z) < -1) });
const sicht = (sim, e, T) => !sim.col.blocked(e.x, e.z, T.head.x, T.head.z, 0.25);
// weiter Satz nach (x, z): Schatten am Boden, dann Flug im Bogen
function satz(K, x, z, w, t, h, dann) { const { e, sim } = K; K.hol(w, () => { const fx = e.x, fz = e.z; let q = 0; sim.setActive(e, t, (dt) => { q = min(1, q + dt / t); e.x = fx + (x - fx) * q; e.z = fz + (z - fz) * q; e.jump = sin(q * PI) * h; }, () => { e.jump = 0; dann?.(); }); }); }

// ================================================================ Morchelbart, der Sporenkönig: ein Fechter, der seinen Wald mitbringt
const pilz = {
  // Drei Ausfälle hintereinander, jeder etwas weiter; dazwischen federt er zurück
  ausfall(K) { const { e, sim } = K; let t = 0, n = 0; const einmal = [new Map(), new Map(), new Map()];
    K.hol(0.5, () => sim.setActive(e, 1.5, (dt) => { t += dt; const i = min(2, Math.floor(t / 0.5)), q = t - i * 0.5, T = e.target; if (q < 0.17) sim.move(e, sin(e.rot), cos(e.rot), 9 + i * 2, dt, 1); else if (q < 0.3) sim.move(e, -sin(e.rot), -cos(e.rot), 4, dt, 1); else if (T) sim.face(e, T.head.x, T.head.z, dt, 7);
      if (i >= n) { n = i + 1; K.fx('hieb', { x: r2(e.x), y: r2(e.y + 1.2), z: r2(e.z), g: r2(e.rot), r: 3.2, o: i % 2 ? -1 : 1 }); } if (q < 0.2) K.treffe((px, pz) => { const dx = px - e.x, dz = pz - e.z, v = dx * sin(e.rot) + dz * cos(e.rot), s = dx * cos(e.rot) - dz * sin(e.rot); return v > -0.2 && v < 3.3 && Math.abs(s) < 0.8; }, 0.6, { melee: true, einmal: einmal[i], ab: 9 }); })); },
  // Hexenring: Pilze schießen der Reihe nach im Kreis um den Spieler hoch, zuletzt einer in der Mitte
  hexenring(K) { K.hinweis('hexenring', 'Ein Hexenring schließt sich! Schlüpf hinaus, bevor der letzte Pilz steht.'); steh(K, 0.8, 1.2, () => alle(K, p => { const x = p.head.x, z = p.head.z, a0 = K.rnd(TAU), u = K.rnd() < 0.5 ? 1 : -1, n = 9; for (let i = 0; i < n; i++) K.spaeter(i * 0.13, () => K.kreis(...ab(x, z, a0 + u * i * TAU / n, 3.7), 1.35, 0.8, 0.6, { src: 'Hexenring', slow: 0.6 })); K.spaeter(n * 0.13, () => K.kreis(x, z, 2.7, 0.85, 0.95, { src: 'Hexenring', slow: 0.8 })); }, 3)); },
  // Pilzorgel: fünf Hüte platzen im Takt, jeder schickt eine kleine Welle los
  orgel(K) { const e = K.e, a0 = K.rnd(TAU); K.hinweis('orgel', 'Die Pilzorgel spielt: Spring im Takt über die Wellen.'); steh(K, 0.8, 2.4, () => { for (let i = 0; i < 5; i++) K.spaeter(i * 0.5, () => { const [x, z] = K.nahe(...ab(e.x, e.z, a0 + i * 2 * TAU / 5, 5.2), 0.4); K.kreis(x, z, 1.5, 0.75, 0.7, { src: 'Pilzorgel', dann: () => K.welle(x, z, 6.5, 0.45, { v: 6.5 }) }); }); }); },
  // Springt über den Spieler hinweg und schlägt von hinten zu
  ueberwurf(K, T) { const { e, sim } = K, g = zu(e, T); let [x, z] = ab(T.head.x, T.head.z, g, 2.6); if (!K.frei(x, z)) [x, z] = K.nahe(T.head.x, T.head.z, 2.6, 1.6); K.fx('kreis', { x: r2(x), z: r2(z), r: 1.6, i: 0, d: 1.15, w: 'nichts' }); K.hinweis('ueberwurf', 'Er springt über dich hinweg: Dreh dich um!');
    satz(K, x, z, 0.55, 0.6, 3.4, () => { const t = e.target || T; e.rot = zu(e, t); e.lockFace = true; K.kegel(3.9, 0.95, 0.5, 1.1, { melee: true }); K.spaeter(0.5, () => K.hieb(3.9, 0.01, { hoch: 1.2, seite: -1 })); sim.setActive(e, 0.85, () => {}, () => { e.lockFace = false; }); }); },
  // Schleudert Sporenkugeln; wo sie landen, wabert giftiger Staub, der zum Spieler kriecht
  sporenkugeln(K, T) { K.hol(0.75, () => { for (let i = 0; i < 4; i++) { const [x, z] = i ? K.nahe(T.head.x, T.head.z, 4.6, 2) : K.voraus(T, 0.5), t = 0.9 + i * 0.12; K.wurf('mberde', x, z, t, 0.3, { hoch: 1.8, vor: 0.8 }); K.kreis(x, z, 1.5, t, 0.5, { src: 'Sporenkugel', dann: () => { const g = atan2(T.head.x - x, T.head.z - z); K.wirbel({ x, z, vx: sin(g) * 1.7, vz: cos(g) * 1.7, r: 1.3, dauer: 3.2, d: 0.2, k: 0.28, src: 'Sporenstaub' }); } }); } }); },
  // Myzel: ein Stern aus Wurzelsträngen, dann derselbe Stern um eine halbe Lücke gedreht
  myzel(K) { const e = K.e, a0 = e.rot, n = 7; K.hinweis('myzel', 'Das Myzel bricht auf: Bleib in der Lücke und wechsle sie beim zweiten Mal.'); for (let i = 0; i < n; i++) { const g = a0 + (i + 0.5) * TAU / n; K.linie(...ab(e.x, e.z, g, 1.2), g, 13, 1.7, 0.95, 0.75, { v: 17, src: 'Myzel' }); } steh(K, 0.95, 1.4, () => { for (let i = 0; i < n; i++) { const g = a0 + i * TAU / n; K.linie(...ab(e.x, e.z, g, 1.2), g, 13, 1.7, 0.85, 0.75, { v: 17, src: 'Myzel' }); } }); },
  // Fechtmeister (Experte): drei gerade Bahnen aus drei Richtungen kreuzen sich beim Spieler, dann stürmt er selbst die letzte entlang
  meister(K, T) { const x = T.head.x, z = T.head.z, g = zu(K.e, T); [1, -1].forEach((u, i) => K.spaeter(i * 0.3, () => { const h = g + u * PI / 3, [a, b] = ab(x, z, h, -7); K.linie(a, b, h, 14, 1.5, 0.8, 0.6, { v: 26, src: 'Sporenklinge' }); })); K.sturm({ w: 1.15, v: 17, l: 16, b: 1.0, k: 1.1, atk: 1, dann: () => { K.kreis(K.e.x, K.e.z, 2.6, 0.5, 0.8, { src: 'Sporenklinge' }); K.pause = 0.9; } }); },
};
export const SPORENKOENIG = {
  thema: 'natur', farbe: '#a8ffd0', nah: 2.4, pause: 0.75, ...halle(14.5), sicht, auftakt: { atk: 1, w: 0.9, fn: (K) => { K.fx('ruhm', {}); K.kranz('mbdorn', 10, 7, 0.3, { hoch: 1.0 }); } },
  angriffe: [
    { id: 'ausfall', p: 1, atk: 0, d: [0, 4.2], cd: 1.8, w: 3, fn: pilz.ausfall },
    { id: 'hexenring', p: 1, blind: true, atk: 1, d: [0, 20], cd: 8.5, w: 1.8, fn: pilz.hexenring },
    { id: 'ueberwurf', p: 1, atk: 0, d: [2.5, 13], cd: 7, w: 2.1, fn: pilz.ueberwurf },
    { id: 'sporenkugeln', p: 1, atk: 1, d: [3.5, 22], cd: 7, w: 1.8, fn: pilz.sporenkugeln },
    { id: 'orgel', p: 1, s: 1, blind: true, atk: 1, d: [0, 14], cd: 13, w: 1.5, fn: pilz.orgel },
    { id: 'myzel', p: 1, s: 2, blind: true, atk: 1, d: [0, 13], cd: 12, w: 1.5, fn: pilz.myzel },
    { id: 'meister', p: 1, s: 3, atk: 0, d: [4, 16], cd: 13, w: 1.6, fn: pilz.meister },
  ],
};

// ================================================================ Sereth, die Skorpionkönigin: Scheren, Stachel und der Sand unter ihr
const skorpion = {
  // Beide Scheren schnappen seitlich zu, vorn bleibt eine Gasse; genau dorthin fährt danach der Stachel
  scheren(K) { const e = K.e; K.hinweis('scheren', 'Erst die Scheren links und rechts, dann der Stachel in der Mitte.'); for (const u of [-1, 1]) K.kegel(4.6, 0.62, 0.55, 0.8, { dreh: u * 0.95, melee: true }); steh(K, 0.55, 0.75, () => { const [x, z] = ab(e.x, e.z, e.rot, 3.2); K.linie(...ab(e.x, e.z, e.rot, 1.0), e.rot, 5.2, 1.7, 0.5, 1.05, { v: 30, src: 'Schwanzstachel' }); K.fx('hieb', { x: r2(x), y: r2(e.y + 1.4), z: r2(z), g: r2(e.rot), r: 2.6, o: 1 }); }); },
  // Taucht in den Sand, wandert darunter und bricht unter dem Spieler hervor
  tauchen(K, T) { const { e, sim } = K; K.hinweis('tauchen', 'Sie gräbt sich ein! Lauf weiter, sonst bricht sie unter dir hervor.'); K.kreis(e.x, e.z, 2.2, 0.55, 0.4, { art: 'schlag' }); e.lockFace = true;
    K.hol(0.55, () => { let t = 0, s = 0; const D = 1.7; sim.setActive(e, D, (dt) => { t += dt; e.jump = -2.6 * min(1, t / 0.35); const p = e.target || T; if (t > 0.3) { const g = zu(e, p), d = hypot(p.head.x - e.x, p.head.z - e.z); if (d > 0.4) { const [x, z] = ab(e.x, e.z, g, 7.5 * dt); if (K.frei(x, z)) { e.x = x; e.z = z; } } if ((s += dt) > 0.16) { s = 0; K.fx('furche', { x: r2(e.x), z: r2(e.z), g: r2(g) }); } } }, () => {
      const x = e.x, z = e.z; K.kreis(x, z, 3.2, 0.75, 1.15, { art: 'schlag', src: 'Durchbruch' }); let q = 0; e.atk = 2; sim.setActive(e, 1.2, (dt) => { q += dt; e.jump = q < 0.6 ? -2.6 : min(0, -2.6 + (q - 0.6) * 15); }, () => { e.jump = 0; e.lockFace = false; K.welle(e.x, e.z, 7, 0.4, { v: 8 }); K.pause = 0.7; }); }); }); },
  // Giftsprenger: der Stachel schwenkt und verspritzt Gift im Bogen, erst nah, dann weit
  sprenger(K, T) { const e = K.e, u = K.rnd() < 0.5 ? 1 : -1, g0 = zu(e, T) - u * 0.9; K.hinweis('sprenger', 'Der Stachel schwenkt: Lauf gegen seine Richtung unter dem Gift hindurch.'); e.lockFace = true; K.hol(0.7, () => { for (let i = 0; i < 13; i++) K.spaeter(i * 0.12, () => { const g = g0 + u * i * 0.15, d = 4.5 + (i % 3) * 3.2, [x, z] = ab(e.x, e.z, g, d); K.wurf('w4gift', x, z, 0.65 + d * 0.02, 0.45, { hoch: 2.8, vor: 0.2 }); }); K.sim.setActive(e, 1.7, (dt) => { e.rot += u * 1.15 * dt; }, () => { e.lockFace = false; }); }); },
  // Läuft im Bogen um den Spieler und schnappt dreimal nach innen
  umkreisen(K, T) { const { e, sim } = K, u = K.rnd() < 0.5 ? 1 : -1; let t = 0, n = 0; K.hol(0.5, () => { K.fx('sturm', { l: 2.1, b: 0.8 }); sim.setActive(e, 2.1, (dt) => { t += dt; const p = e.target || T, a = atan2(e.x - p.head.x, e.z - p.head.z), d = hypot(e.x - p.head.x, e.z - p.head.z), g = a + u * PI / 2 + (d > 5.6 ? u * 0.5 : d < 4.2 ? -u * 0.5 : 0), [x, z] = ab(e.x, e.z, g, 0.9); if (K.frei(x, z)) sim.move(e, sin(g), cos(g), 8, dt, 1); sim.face(e, p.head.x, p.head.z, dt, 9); if (t > 0.35 + n * 0.6 && n < 3) { n++; K.linie(...ab(e.x, e.z, zu(e, p), 1.0), zu(e, p), 8, 1.4, 0.45, 0.65, { v: 24, src: 'Scherenstoß' }); } }); }); },
  // Schwanzkreis: außen fegt der Schwanz, dicht am Panzer ist es sicher, dann stampft sie innen
  schwanzkreis(K) { const e = K.e; K.hinweis('schwanzkreis', 'Erst ganz nah an sie heran, dann schnell weg.'); K.kreis(e.x, e.z, 7.2, 0.95, 0.95, { innen: 2.9, art: 'schlag', melee: true }); steh(K, 0.95, 1.0, () => { K.fx('dreh', { l: 0.5, r: 7 }); K.kreis(e.x, e.z, 3.6, 0.85, 0.95, { art: 'schlag', melee: true }); }); },
  // Drei Giftlachen im Dreieck; zwischen ihnen reißt der Boden auf
  dreieck(K, T) { const a0 = K.rnd(TAU), P = [0, 1, 2].map(i => ab(T.head.x, T.head.z, a0 + i * TAU / 3, 4.4)); K.hinweis('dreieck', 'Drei Giftlachen – zwischen ihnen reißt der Sand auf. Raus aus dem Dreieck!'); K.hol(0.7, () => { P.forEach(([x, z]) => { K.wurf('w4gift', x, z, 0.8, 0.3, { hoch: 2.8, vor: 0.4 }); K.spaeter(0.8, () => K.zone(x, z, 1.7, 5, 0.12, { src: 'Giftlache' })); }); K.spaeter(0.9, () => { P.forEach(([x, z], i) => { const [a, b] = P[(i + 1) % 3], g = atan2(a - x, b - z); K.linie(x, z, g, hypot(a - x, b - z), 1.5, 0.75, 0.7, { v: 14, src: 'Sandriss' }); }); K.kreis(T.head.x, T.head.z, 1.9, 1.5, 0.9, { src: 'Sandriss' }); }); }); },
  // Windrose (Experte): vier Keile, dann die vier dazwischen, dann noch einmal die ersten
  windrose(K) { const e = K.e; K.hinweis('windrose', 'Die Windrose dreht sich: Wechsle bei jedem Schlag in den Nachbarkeil.'); const keile = (o, d) => { for (let i = 0; i < 4; i++) K.kegel(11, PI / 8 + 0.02, d, 0.8, { dreh: o + i * PI / 2, src: 'Windrose' }); }; keile(0, 0.95); steh(K, 0.95, 1.9, () => { keile(PI / 4, 0.8); K.spaeter(0.85, () => keile(0, 0.8)); }); },
};
export const SKORPIONKOENIGIN = {
  thema: 'sand', farbe: '#ffd28a', nah: 2.9, pause: 0.75, ...halle(14.5), sicht, auftakt: { atk: 2, w: 0.9, fn: (K) => { K.fx('ruhm', {}); K.welle(K.e.x, K.e.z, 9, 0.35, { v: 8 }); } },
  angriffe: [
    { id: 'scheren', p: 1, atk: 1, d: [0, 4.6], cd: 1.8, w: 3, fn: skorpion.scheren },
    { id: 'tauchen', p: 1, blind: true, atk: 2, d: [3.5, 22], cd: 9.5, w: 2, fn: skorpion.tauchen },
    { id: 'sprenger', p: 1, atk: 0, d: [3, 18], cd: 8, w: 1.8, fn: skorpion.sprenger },
    { id: 'umkreisen', p: 1, atk: 1, d: [2.5, 12], cd: 9, w: 1.8, fn: skorpion.umkreisen },
    { id: 'schwanzkreis', p: 1, s: 1, atk: 0, d: [0, 7], cd: 10, w: 1.7, fn: skorpion.schwanzkreis },
    { id: 'dreieck', p: 1, s: 2, atk: 0, d: [3, 18], cd: 12, w: 1.5, fn: skorpion.dreieck },
    { id: 'windrose', p: 1, s: 3, blind: true, atk: 1, d: [0, 11], cd: 14, w: 1.5, fn: skorpion.windrose },
  ],
};

const wer = (name, spruch, plan, w) => ({ name, spruch, ai: kampfAI(plan), mini: true, thema: plan.thema, ...w });
export const HOEHLENBOSSE = {
  sporenkoenig: wer('Morchelbart, der Sporenkönig', 'zieht seine Klinge aus dem Moos!', SPORENKOENIG, { hp: 560, speed: 3.9, walk: 1.2, radius: 0.85, abst: 2.1, hc: 1.35, dmg: 17, aggro: 18, leine: 22 }),
  skorpionkoenigin: wer('Sereth, die Skorpionkönigin', 'bricht aus dem Sand der Gruft!', SKORPIONKOENIGIN, { hp: 700, speed: 3.6, walk: 1.1, radius: 1.25, abst: 2.7, hc: 1.15, dmg: 20, aggro: 18, leine: 22 }),
};
const B = { idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', hitPause: 3, death: 'Death', ausklang: true, bar: 0 };
export const HOEHLENLOOKS = {
  sporenkoenig: { ...B, s: 2.7, runSpeed: 1.0, bossBar: 3.6, saum: [0x7affb8, 0.7], dis0: 1.9, attacks: ['Attack', 'Attack2'] },
  skorpionkoenigin: { ...B, s: 2.0, runSpeed: 1.5, bossBar: 4.1, saum: [0xffb040, 0.7], dis0: 2.2, liegen: 2.2, spawn: 'Emerge', attacks: ['Attack', 'Pinch', 'Emerge'] },
};
const GESTALT = { sporenkoenig: 'rat', skorpionkoenigin: 'sandskorpion' };
export const hoehlenfigur = (key) => { if (creatures[GESTALT[key]]) creatures[key] = creatures[GESTALT[key]]; };
