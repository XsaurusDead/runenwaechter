// Host-Simulation der Ebene: Gegner, Geschosse, Zonen, Beute, Truhen, Boss, Tor.
// Kennt keine Grafik. Meldet alles über Ereignisse (io.emit / io.sendTo) und Schnappschüsse.
import { schritt as kampfSchritt, kampfAI } from './bosskampf.js';
import { EICHBART } from './bosse.js';
import { xpWert } from './faehigkeiten.js';
import { spellStats, rollRarity, boltVels, SPELLS, UPGRADES, MYTHEN, MYTHISCH, GOETTLICH } from './spells.js';
import { wirke, schritt as wesenSchritt, kraft, bohrt, stillstand, nachTreffer, nachKill, spiegel, schnapp } from './zauberwesen.js';
import { Nav } from './nav.js';

const POS = { x: 0, z: 0 }, NIE = 1e9 + 0.5;
const naechster = (players, x, z) => { let n = Infinity; for (const p of players) { const d = Math.hypot(p.head.x - x, p.head.z - z); if (d < n) n = d; } return n; };   // Abstand zum nächsten Spieler

export const ENEMIES = {
  wolf: { name: 'Dornenwolf', hp: 60, speed: 4.4, walk: 1.3, radius: 0.6, abst: 1.2, hc: 0.7, dmg: 12, ai: 'lunge', aggro: 19, range: 1.7, windup: 0.45 },
  spider: { name: 'Dornenspinne', hp: 46, speed: 3.1, walk: 1.0, radius: 0.65, hc: 0.45, dmg: 9, ai: 'pounce', aggro: 14, range: 1.4, windup: 0.45 },
  wasp: { name: 'Haingeist', hp: 28, speed: 4.2, walk: 1.6, radius: 0.45, hc: 0.85, dmg: 7, ai: 'flyer', aggro: 17, fly: 0.5, windup: 0.4 },
  snake: { name: 'Dornenspäher', hp: 36, speed: 2.2, walk: 0.8, radius: 0.4, hc: 0.8, dmg: 9, ai: 'ranged', aggro: 15, range: 10, windup: 0.75 },
  rat: { name: 'Sporenfechter', hp: 26, speed: 3.6, walk: 1.0, radius: 0.38, hc: 0.6, dmg: 6, ai: 'chaser', aggro: 12, range: 1.2, windup: 0.35 },
  orc: { name: 'Eichbart, der Waldriese', hp: 1200, speed: 3.2, walk: 1.2, radius: 1.9, abst: 3.1, hc: 3.0, dmg: 22, ai: kampfAI(EICHBART), aggro: 22, boss: true, phasen: 2, thema: 'natur', glimm: 0.015 },
  deer: { name: 'Reh', hp: 25, speed: 6, walk: 0.9, radius: 0.5, hc: 0.9, ai: 'critter' },
  stag: { name: 'Hirsch', hp: 40, speed: 6, walk: 0.9, radius: 0.6, hc: 1.1, ai: 'critter' },
  fox: { name: 'Fuchs', hp: 15, speed: 6.5, walk: 1.2, radius: 0.35, hc: 0.4, ai: 'critter' },
  frog: { name: 'Frosch', hp: 6, speed: 2.5, walk: 0.5, radius: 0.25, hc: 0.15, ai: 'critter' },
};
export const ENEMY_KEYS = Object.keys(ENEMIES);
export const PROJ = {
  glut: { r: 0.12 }, eis: { r: 0.1 }, feuerball: { r: 0.22 }, funke: { r: 0.14, g: 9.8 }, lanze: { r: 0.14 }, schatten: { r: 0.13 }, arkan: { r: 0.1 }, gift: { r: 0.2, g: 9.8, enemy: true }, fels: { r: 0.45, g: 9.8, enemy: true },
  dorn: { r: 0.1 }, phoenix: { r: 0.16 }, speer: { r: 0.2 }, kugel: { r: 0.3 }, klinge: { r: 0.9 }, kaefer: { r: 0.1 },
  // eigene Geschosse für Zauber, die sich vorher eines teilten (gleiche Flugbahn, anderes Aussehen)
  stern: { r: 0.1 }, kristall: { r: 0.18 }, hammer: { r: 0.22 }, wasser: { r: 0.14 }, mond: { r: 0.9 },
  pfeil: { r: 0.07, enemy: true },   // Pfeilfallen (Ebene 1)
  bwhacke: { r: 0.42, enemy: true }, bwfass: { r: 0.4, g: 9.8, enemy: true }, bweichel: { r: 0.3, g: 9.8, enemy: true },   // Morl: Wurfhacke, Sprengfass; Eichbart: Eichel (gezeichnet in bosswerk.js)
  // Minibosse: Erdbrocken, Dorn, Netzballen, Kristallsplitter, Steinfaust, Glutkugel (gezeichnet in bosswerk.js)
  mberde: { r: 0.3, g: 9.8, enemy: true }, mbdorn: { r: 0.16, enemy: true }, mbnetz: { r: 0.35, g: 6, enemy: true }, mbsplitter: { r: 0.16, enemy: true }, mbfaust: { r: 0.45, enemy: true }, mbkugel: { r: 0.3, enemy: true },
};
// Bosse und Minibosse lassen sich nicht betäuben, fesseln oder wegstoßen, nur verlangsamen
const FLUGABSTAND = 0.6;   // so weit bleibt ein fliegender Gegner (außer Bossen) mit seinem Rand vom Kopf eines Spielers weg
const zaeh = (e) => !!(e.def.boss || e.def.mini), steht = (sim, e) => sim.wesen.length ? stillstand(sim, e.x, e.z, e) : 1;
export const PROJ_KEYS = Object.keys(PROJ);
// Werte eines gewirkten Zaubers; u = Stufe der Verbesserung „Schaden“ des Zaubernden
const punkt = (a, n) => { if (!Array.isArray(a) || a.length < n) return false; for (let i = 0; i < n; i++) if (typeof a[i] !== 'number' || !(Math.abs(a[i]) < 1e4)) return false; return true; };
const castStats = (msg) => spellStats(msg.s, Math.max(0, Math.min(3, msg.r | 0)), [0, Math.max(0, Math.min(UPGRADES[1].max, msg.u | 0)), 0]);
export const PICK_KEYS = ['trank', 'rolle', 'schluessel', 'muenzen', 'seele', 'mana', 'rubin'];
// Ebenen bringen eigene Gegner und Geschosse mit. Die Reihenfolge der Anmeldung legt die Nummern im Schnappschuss fest,
// deshalb melden sich alle Ebenen schon beim Start in fester Reihenfolge an (levels.js).
export function registerEnemies(defs) { for (const [k, d] of Object.entries(defs)) { if (!ENEMIES[k]) ENEMY_KEYS.push(k); ENEMIES[k] = d; } gleiche(); }
// Alle Datenblätter bekommen dieselben Felder in derselben Reihenfolge. Haben Objekte einer Liste mehr als vier verschiedene Bauarten, liest der Browser
// sie langsam und legt für jede gelesene Kommazahl ein neues Objekt an: bei 60 Gegnern waren das 90 KB Müll in jedem Bild
// (Vorlage ausgeschrieben, weil ein in einer Schleife gefülltes Objekt wieder zum langsamen Wörterbuch wird)
const BLATT = { name: '', hp: 0, speed: 0.5, walk: 0.5, radius: 0.5, hc: 0.5, ai: '', abst: undefined, dmg: undefined, aggro: undefined, range: undefined, windup: undefined, fly: undefined, body: undefined, boss: undefined, mini: undefined, phasen: undefined, thema: undefined, spruch: undefined, spots: undefined, leine: undefined, proj: undefined, mund: undefined, lethal: undefined };
function gleiche() { for (const k in ENEMIES) ENEMIES[k] = Object.assign({ ...BLATT }, ENEMIES[k]); }
export function registerProj(defs) { for (const [k, d] of Object.entries(defs)) { if (!PROJ[k]) PROJ_KEYS.push(k); PROJ[k] = d; } }
const EL_C = { feuer: 1, eis: 3, sturm: 2, natur: 4, schatten: 5, arkan: 0 };
const r2 = (v) => Math.round(v * 100) / 100;
const WURF = { ...Object.fromEntries(Object.entries(SPELLS).filter(([, s]) => s.proj).map(([id, s]) => [s.proj, id])), kristall: 'kristallkranz' };   // Geschossart -> Zauber (wie bolts in rune-bridge.js)
const MAX_POTIONS = 3;

export class Sim {
  constructor(io, layout, opts = {}) {
    this.io = io; this.L = layout; this.H = layout.heightAt; this.col = layout.col;
    this.nid = 1; this.time = 0; this.frame = 0;
    this.enemies = []; this.projectiles = []; this.zones = []; this.pickups = []; this.timers = []; this.dmg = [];
    this.camps = {}; this.kaempfe = new Map(); this.chests = {}; this.buffs = {}; this.offer = {};
    this.kills = 0; this.coins = 0; this.xp = opts.xp || 0; this.stossT = {}; this.hasKey = false; this.gateOpen = false; this.done = false; this.over = false; this.overT = 0;
    this.boss = null; this.bossState = 'sleep'; this.roamT = 70;
    this.rng = opts.rng || Math.random;
    // Schwierigkeit: Faktoren für Gegner-Leben, Schaden, Gruppengröße, Münzen und die Chance auf bessere Seltenheiten
    this.diff = { hp: 1, dmg: 1, spawn: 1, coins: 1, loot: 1, ruhe: 1, tempo: 1, zugleich: 99, ...(opts.diff || {}) };
    // Im Laden freigeschaltete Zauber: { id: Stufe der Fundchance }. poolOf(pid) gibt den Vorrat eines Mitspielers. Ohne Vorrat fallen keine Zauberrollen.
    this.pool = opts.pool || {}; this.poolOf = opts.poolOf || (() => null);
    this.chan = {}; this.ice = []; this.wesen = []; this.kraefte = {}; this.spiegelK = 0; this.zaubernd = false;   // zauberwesen.js: laufende Zauberwesen, Verstärkungen je Spieler
    // Ablauf der Ebene (Ziele, Boss, Ausgang) steckt im Skript des Layouts: start, update, onBossDead, chestLocked
    this.S = layout.script || {};
    this.geh = layout.walkAt || layout.walk || null;   // begehbarer Boden (Mine, Gletschertal, Höllenschlund)
    this.nav = layout.offen ? new Nav(layout) : null;   // Wegsuche um Mauern; Mine und Lavahalle führen ihre Gegner selbst
    // Nebel: zieht nach fogStart Sekunden auf und schrumpft in fogDur Sekunden auf die Boss-Arena (layout.fog = { x, z, r0, r1 })
    this.fogStart = opts.fogStart ?? 900; this.fogDur = opts.fogDur ?? 240; this.fogR = 0; this.fogStage = 0; this.fogTick = 0;
    for (const c of this.col.all) if (c.tag === 'eiswall') c.off = true; // Reste eines abgebrochenen Runs
  }

  start() {
    for (const c of this.L.critters || []) this.spawn(c.k, c.x, c.z, { home: { x: c.x, z: c.z } });
    this.S.start?.(this);
  }
  // Ebene beenden (gewonnen oder verloren)
  finish(win) {
    if (this.done || this.over) return;
    if (win) this.done = true; else this.over = true;
    for (const p of this.pickups) if (p.kind === 'rubin' && !p.dead) this.rubinNehmen(p, null);
    this.io.emit({ t: 'done', win, time: Math.round(this.time), kills: this.kills, coins: this.coins, reward: win ? Math.round((this.L.reward ?? 120) * this.diff.coins) : 0, level: this.L.level ?? 1 });
  }

  later(t, fn) { this.timers.push({ t, fn, z: this.zaubernd }); }   // z: gehört zu einem Zauber der Spieler (läuft in der Weltenstille weiter)
  zauber(fn) { const v = this.zaubernd; this.zaubernd = true; try { fn(); } finally { this.zaubernd = v; } }
  players() { return this.io.players().filter(p => p.inGame); }
  alive() { const da = []; for (const p of this.io.players()) if (p.inGame && p.alive && !(this.nurBoden && this.luftig(p))) da.push(p); return da; }
  // Fliegt der Spieler hoch genug, dass ihn Fallen, Pfützen und Hiebe am Boden nicht erreichen? (nurBoden: gilt, während die Ebene ihre Fallen prüft)
  luftig(p) { return !!p.flug && p.head.y - this.H(p.head.x, p.head.z) > 2.9; }
  hidden(p) { return ((this.buffs[p.id] || {}).schleier || 0) > this.time; }
  // Nächster Spieler, den Gegner sehen können (unter dem Nachtschleier ist man unsichtbar)
  nearest(x, z, maxD = 1e9) { let b = null, bd = maxD; for (const p of this.io.players()) { if (!p.inGame || !p.alive || this.hidden(p)) continue; const d = Math.hypot(p.head.x - x, p.head.z - z); if (d < bd) { bd = d; b = p; } } return b; }
  // Zauberrolle würfeln: Vorrat und Fundchancen dessen, der die Truhe öffnet (hat er nichts freigeschaltet: die des Hosts, dann die eines
  // Mitspielers), oder null, wenn niemand etwas freigeschaltet hat. k = Faktor auf die Chancen (Boss-Truhe)
  vorrat(pid) { for (const p of [this.poolOf(pid), this.pool, ...this.players().map(q => this.poolOf(q.id))]) { const l = Object.entries(p || {}).filter(([id]) => SPELLS[id] && !SPELLS[id].base); if (l.length) return l; } return []; }
  rollScroll(pid = null, k = 1) {
    const l = this.vorrat(pid); if (!l.length) return null;
    const [s, lvl] = l[Math.floor(this.rng() * l.length)];
    return { s, q: rollRarity(this.rng, lvl, this.diff.loot * k) };
  }
  scaleMobs(list) { const n = Math.max(1, Math.round(list.length * this.diff.spawn)), out = []; for (let i = 0; i < n; i++) { const k = list[i % list.length]; if (!(ENEMIES[k]?.mini && out.includes(k))) out.push(k); } return out; }   // ein Miniboss kommt nie doppelt
  nearestEnemy(x, z, maxD, skip) { let b = null, bd = maxD; for (const e of this.enemies) { if (e.st === 5 || e.def.ai === 'critter' || e === skip || (skip && skip.has?.(e))) continue; const d = Math.hypot(e.x - x, e.z - z); if (d < bd) { bd = d; b = e; } } return b; }

  // ------------------------------------------------------------ Gegner
  // Freier Platz um die Mitte einer Gruppe: nicht in einer Spalte und nicht hinter der Felswand
  platz(c, a, d) {
    const L = this.L, geh = L.walkAt || L.walk; if (!geh) return [c.x + Math.cos(a) * d, c.z + Math.sin(a) * d];
    for (let i = 0; i < 12; i++) { const w = a + i * 2.4, e = i < 6 ? d : d * 0.5, x = c.x + Math.cos(w) * e, z = c.z + Math.sin(w) * e; if (geh(x, z)) return [x, z]; }
    return [c.x, c.z];
  }
  spawn(key, x, z, o = {}) {
    const def = ENEMIES[key];
    const p = { x, z }; if (!def.fly) this.col.resolve(p, def.radius);
    // Rudel, Hinterhalte und Wellen streuen um einen Punkt: Wer dabei über der Gletscherspalte, im Gestein, über der Lava oder in einem Hindernis landet,
    // kommt auf den nächsten freien Platz daneben (erst in Sichtweite des Punkts, damit niemand hinter einer Wand erscheint)
    if (!def.fly && !def.boss) { const schlecht = (a, b) => this.geh && !this.geh(a, b) || this.col.nah(a, b, def.radius * 0.8);
      if (schlecht(p.x, p.z)) suche: for (let n = 0; n < 2; n++) for (let d = 1; d <= 9; d++) for (let i = 0; i < 12; i++) { const w = i * 0.5236, a = x + Math.cos(w) * d, b = z + Math.sin(w) * d; if (schlecht(a, b) || Math.hypot(a, b) > this.L.R - 3 || !n && this.col.blocked(x, z, a, b)) continue; p.x = a; p.z = b; break suche; } }
    const e = {
      id: this.nid++, key, ki: ENEMY_KEYS.indexOf(key), def, x: p.x, z: p.z, y: 0, fly: def.fly || 0, rot: this.rng() * 6.28,
      hp: 0, maxHp: 0, st: 8, stT: 0, windT: 1, wind: 0, cool: 0.5 + this.rng(), slowT: 0, stunT: 0, kx: 0, kz: 0,
      rootT: 0, curseT: 0, curseK: 1, markT: 0, dots: [], dotT: 0.5,
      home: o.home || { x: p.x, z: p.z }, wanderT: this.rng() * 4, wx: p.x, wz: p.z, target: null, tgtT: 0, camp: o.camp || null, mv: 0, run: 0, ang: this.rng() * 6.28, hitOnce: new Set(),
      // Alles, was erst im Lauf dazukommt, steht von Anfang an da: Alle Gegner haben so dieselbe Bauart (siehe gleiche). NIE = noch nie berechnet
      qx: NIE, qz: NIE, hx: NIE, hz: NIE, hy: 0.5, weg: undefined, jump: 0, hub: 0, hubY: 0, eng: 0, furchtT: 0, halt: false, bumped: false, gx: undefined, gz: undefined, atk: undefined, strafe: undefined, spitT: undefined,
      umweg: undefined, heimT: undefined, lockFace: undefined, pause: undefined, gemeldet: undefined, curseBy: undefined, curseS: undefined, curseJump: undefined, onFire: undefined, onTick: undefined, onEnd: undefined, invul: undefined, burrow: undefined, tm: undefined, gcd: undefined,
    };
    e.hp = e.maxHp = Math.round(def.hp * (def.ai === 'critter' ? 1 : this.diff.hp));
    Object.assign(e, o.set || {});
    e.y = this.H(e.x, e.z) + e.fly;
    this.enemies.push(e);
    return e;
  }

  // Kämpft in der Nähe von (x, z) gerade ein Boss oder Miniboss (oder hat bis eben gekämpft, z. B. während der Drache wiedergeboren wird)?
  // Dann kommt niemand dazu: Lager, Hinterhalte, Streifen, Nester und Prüfungen warten so lange
  // Freie Sicht vom Kopf eines Spielers bis zu einem Punkt: Gelände, Häuser und Felsen nach der Höhenkarte (flugkarte.js), unter einem Dach und ohne Karte nach den Hindernissen am Boden
  freieSicht(p, x, z, hoch = 1.6) {
    const K = this.L.flugkarte, a = p.head, dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), y = this.H(x, z) + hoch;
    if (!K || this.unterDach(a.x, a.z, a.y) || this.unterDach(x, z, y)) return !this.col.blocked(a.x, a.z, x, z, 0.1);
    for (let s = 1.5; s < d - 1; s += 1.2) { const k = s / d, u = a.x + dx * k, v = a.z + dz * k; if (K.hoch(u, v) > a.y + (y - a.y) * k && !K.laub(u, v)) return false; }
    return true;
  }
  gesehen(x, z, weit = 90) { return this.alive().some(p => Math.hypot(p.head.x - x, p.head.z - z) < weit && this.freieSicht(p, x, z)); }
  unterDach(x, z, y) { const K = this.L.flugkarte; return !K || !!this.L.drin?.(x, z, 0) || K.hoch(x, z) > y + 0.9 && !K.laub(x, z); }
  // Ein Lager steht, bevor man es sehen kann: im Freien so weit, wie der Dunst reicht, in Räumen und Gängen, sobald der Blick frei ist. Sonst erschienen die Gegner vor aller Augen
  zuSehen(c, nah, players) {
    const weit = Math.min(135, this.sicht || 135); if (nah > weit) return false;
    c.innen ??= this.unterDach(c.x, c.z, this.H(c.x, c.z) + 1.6); if (!c.innen) return true;
    if (nah < 45) return true; if (nah > 75) return false; for (const p of players) if (Math.hypot(p.head.x - c.x, p.head.z - c.z) < 75) for (const [a, b] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) if (!this.col.blocked(p.head.x, p.head.z, c.x + a, c.z + b, 0.1)) return true;
    return false;
  }
  bosskampf(x, z, r = 60) { for (const k of this.kaempfe.values()) if (Math.hypot(k.x - x, k.z - z) < r) return true; return false; }
  merkeKaempfe() {
    for (const e of this.enemies) if ((e.def.boss || e.def.mini) && e.st >= 1 && e.st <= 4) this.kaempfe.set(e.id, { x: e.x, z: e.z, t: this.time });
    for (const [id, k] of this.kaempfe) if (this.time - k.t > 6) this.kaempfe.delete(id);
  }

  hurtPlayer(p, amount, src, o = {}) {
    if (!p || !p.alive) return false;
    if (o.melee && p.head.y - this.H(p.head.x, p.head.z) > 3.7 || !o.schuss && !o.fog && (this.luftig(p) || this.nurBoden && p.flug)) return false; // steht ein Stockwerk höher oder fliegt darüber hinweg: außer Reichweite
    const b = this.buffs[p.id] || {};
    amount *= this.diff.dmg;
    if (o.melee && b.schild > this.time) amount *= 0.5;
    if (b.stein > this.time) amount *= 1 - (b.schutz ?? 0.5);
    this.io.sendTo(p.id, { t: 'hurt', a: Math.round(amount), src, slow: o.slow || 0, ...(o.melee ? { m: 1 } : {}), ...(o.fog ? { fog: 1 } : {}) });
    const sk = p.sk; if (o.melee && sk && (sk.dorn || sk.frost)) { let f = null, fd = 6; for (const e of this.enemies) if (e.st !== 5 && e.def.name === src) { const d = Math.hypot(e.x - p.head.x, e.z - p.head.z); if (d < fd) { fd = d; f = e; } } if (f) { if (sk.frost) f.slowT = Math.max(f.slowT, sk.frost); if (sk.dorn) this.damage(f, sk.dorn, p.id, 4, {}); } }
    return true;
  }

  // o: { slow, stun, root, el, cid, dot: {dps,t,spread}, mark, vsSlow, reap, soul }
  damage(e, amount, by, color = 0, o = {}) {
    if (e.st === 5 || e.invul) return;   // invul: z. B. der Drache während seiner Wiedergeburt
    if (e.curseT > 0) amount *= e.curseK;
    if (e.markT > 0) amount *= 1.25;
    if (o.vsSlow && e.slowT > 0) amount *= o.vsSlow;
    if (e.wehrlosT > this.time) amount *= e.wehrlosK;
    const sk = by ? this.skill(by) : null; let krit = 0;
    if (sk && e.def.ai !== 'critter') {
      const P = this.spieler(by), d = P ? Math.hypot(P.head.x - e.x, P.head.z - e.z) : 9; amount *= 1 + sk.dmg + (o.el ? (sk[o.el] || 0) + sk.alle : 0) + (d > 15 ? sk.weit : d < 6 ? sk.nah : 0);
      if (e.def.boss || e.def.mini) amount *= 1 + sk.boss; if (sk.ende && e.hp < e.maxHp * 0.25) amount *= 1 + sk.ende;
      if (sk.krit && this.rng() < sk.krit) { krit = 1; amount *= 1.5 + sk.kritD; if (sk.kritM) this.io.sendTo(by, { t: 'mana', a: sk.kritM, still: 1 }); }
      if (sk.saug && P) { const v = P.saug = (P.saug || 0) + Math.min(amount, e.hp) * sk.saug; if (v >= 1 && this.time > (P.saugT || 0)) { P.saugT = this.time + 0.5; P.saug = 0; this.io.sendTo(by, { t: 'heal', a: Math.min(12, Math.round(v)), quiet: 1 }); } }
    }
    // Bruchteile zählen mit (sonst bliebe +5 % bei kleinen Treffern ohne Wirkung), angezeigt wird gerundet
    amount = Math.max(1, amount); e.hp -= amount; if (e.hp < 0.5 && e.hp > 0) e.hp = 0;
    if (o.slow) e.slowT = Math.max(e.slowT, o.slow);
    if (o.stun && !zaeh(e)) e.stunT = Math.max(e.stunT, o.stun);
    if (o.stun && zaeh(e)) e.slowT = Math.max(e.slowT, o.stun);
    if (o.root) { if (zaeh(e)) e.slowT = Math.max(e.slowT, o.root); else e.rootT = Math.max(e.rootT, o.root); }
    if (o.mark) e.markT = Math.max(e.markT, o.mark);
    if (o.dot && e.hp > 0) this.addDot(e, { ...o.dot, el: o.el, by, c: color, cid: o.cid });
    this.dmg.push(krit ? [e.id, Math.round(amount), color, 1] : [e.id, Math.round(amount), color]);
    if (e.def.ai === 'critter') { e.st = 9; e.stT = 6; }
    else if (e.st === 8 || e.st === 9) this.aggro(e, by ? this.io.players().find(p => p.id === by) : null);
    // def.lethal(sim, e): eine Ebene kann den tödlichen Treffer abfangen (gibt true zurück, z. B. Wiedergeburt als Phönix)
    if (e.hp <= 0 && !(e.def.lethal && e.def.lethal(this, e, by))) this.kill(e, by, { ...o, wucht: amount });
    if (this.wesen.length) nachTreffer(this, e, amount, by, color, o);
  }
  spieler(pid) { for (const p of this.io.players()) if (p.id === pid) return p; return null; }
  skill(pid) { return this.spieler(pid)?.sk || null; }   // Fähigkeiten des Spielers (faehigkeiten.js), beim Host auch die der Mitspieler
  // Erfahrung für alle: ein gemeinsamer Topf je Run. p = Ort, von dem die Funken zu den Spielern fliegen
  gibXP(v, x, y, z) { if (!(v > 0) || this.done || this.over) return; this.xp += v; this.io.emit({ t: 'xp', v, s: this.xp, p: [r2(x), r2(y), r2(z)] }); }
  // Druckwelle eines Spielers (Donnerschritt, Vergeltung, Sturmlandung): Ort und Stärke bestimmt der Host
  onStoss(pid, msg) {
    const P = this.spieler(pid), sk = P?.sk, dmg = msg?.a === 'dash' ? sk?.dashB : msg?.a === 'landung' ? sk?.flugL : sk?.welle; if (!dmg || !P.alive || (this.stossT[pid] || 0) > this.time) return; this.stossT[pid] = this.time + 0.4;
    const x = P.head.x, z = P.head.z, r = msg?.a === 'landung' ? 5 : 3.2; this.io.emit({ t: 'fx', k: 'boom', x: r2(x), y: r2(this.H(x, z) + 0.3), z: r2(z), r, el: 'sturm' });
    for (const e of this.enemies) { if (e.st === 5 || e.def.ai === 'critter') continue; const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 1; if (d > r + e.def.radius) continue; this.damage(e, dmg, pid, 2, { el: 'sturm' }); if (!zaeh(e)) { e.kx += dx / d * 7; e.kz += dz / d * 7; } }
  }
  // Schaden über Zeit (Brand, Gift): je Element höchstens einer
  addDot(e, d) { e.dots = e.dots.filter(x => x.el !== d.el); e.dots.push({ ...d }); }

  aggro(e, target, cascade = true) {
    if (e.def.ai === 'critter' || e.st === 5) return;
    e.st = 1; e.target = target && !this.hidden(target) ? target : this.nearest(e.x, e.z); e.tgtT = 2;
    if (e.def.boss && this.bossState !== 'fight') { this.bossState = 'fight'; this.io.emit({ t: 'boss', st: 'fight', id: e.id }); this.io.emit({ t: 'ann', l: [e.def.name, { t: 'stellt sich euch in den Weg!', c: '#ff9a7a' }], d: 3.5 }); }
    if (e.def.mini && !(e.gemeldet > this.time)) { e.gemeldet = this.time + 45; this.io.emit({ t: 'ann', l: [e.def.name, { t: e.def.spruch || 'stellt sich euch in den Weg!', c: '#ffc27a' }], d: 3.2 }); }
    // Rudel alarmieren (Bosse und Minibosse kämpfen allein: sie wecken niemanden und werden nicht mitgeweckt)
    if (cascade && !e.def.boss && !e.def.mini) for (const o of this.enemies) if (o !== e && (o.st === 8 || o.st === 9) && o.def.ai !== 'critter' && !o.def.boss && !o.def.mini && Math.hypot(o.x - e.x, o.z - e.z) < 15) this.aggro(o, e.target, false);
  }

  kill(e, by, o = {}) {
    e.st = 5; e.stT = 2.2;
    const el = o.el || '', von = by && !o.still ? this.io.players().find(p => p.id === by)?.head : null, w = von ? { w: r2(Math.atan2(e.x - von.x, e.z - von.z)), k: r2(Math.min(1.4, 0.55 + (o.wucht || 0) / e.maxHp)) } : {};   // Stoßrichtung und Wucht für die Sterbebewegung (view.js); Brand und Gift stoßen nicht
    if (e.def.ai !== 'critter') {
      this.kills++; this.io.emit({ t: 'kill', id: e.id, by, el, ...w }); this.gibXP(xpWert(e.def), e.x, e.y + e.def.hc, e.z);
      if (by) { const pl = this.io.players().find(p => p.id === by); this.io.sendTo(by, { t: 'kh', el, k: e.key, boss: !!e.def.boss, cid: o.cid || '', far: !!pl && Math.hypot(pl.head.x - e.x, pl.head.z - e.z) > 30 }); }
    } else this.io.emit({ t: 'kill', id: e.id, ...w });
    const y = e.y + e.def.hc; nachKill(this, e, by);
    // Seelenernte: Mana für den Kill, legendär zusätzlich eine Heilseele
    if (o.reap && by && e.def.ai !== 'critter') { this.io.sendTo(by, { t: 'mana', a: o.reap }); if (o.soul) this.spawnPickup('seele', e.x, y, e.z, { v: 10 }); }
    // Fluch springt weiter, Giftwolke hinterlässt eine neue Wolke
    if (e.curseT > 0 && e.curseJump) { const n = this.nearestEnemy(e.x, e.z, 9, e); if (n) this.curse(n, e.curseK, 8, true, e.curseBy); }
    for (const zn of this.zones) if (zn.kind === 'wolke' && zn.respawn && zn.t > 0 && this.inZone(zn, e.x, e.z, e.def.radius)) { this.addZone('wolke', e.x, e.z, 2.5, 4, { edps: zn.edps, by: zn.by, cid: zn.cid, el: zn.el }); break; }
    if (e.def.boss) {
      this.bossState = 'dead';
      this.io.emit({ t: 'boss', st: 'dead', id: e.id });
      if (this.fogR > 0) for (const p of this.players()) this.io.sendTo(p.id, { t: 'st', k: 'nebel' });
      if (Math.random() < (this.rubinChance ?? GOETTLICH.rubin)) this.later(1.6, () => { this.spawnPickup('rubin', e.x, e.y + Math.max(1.6, e.def.hc), e.z, {}); this.io.emit({ t: 'fx', k: 'rubin', x: r2(e.x), y: r2(e.y), z: r2(e.z) }); this.io.emit({ t: 'ann', l: [{ t: 'Ein Rubin!', c: '#ff4a66' }, { t: 'Er gehört jedem in der Gruppe. Hebt ihn auf!', c: '#ffd0d6' }], d: 4.5 }); });   // ganz selten: die Währung für göttliche Zauber
      this.S.onBossDead?.(this, e, y);
    } else if (e.def.mini) this.minibeute(e, by, y);
    else if (e.def.ai !== 'critter') { const q = this.rng(); if (q < 0.07) this.spawnPickup('trank', e.x, y, e.z, {}); else if (q < 0.14) this.spawnPickup('mana', e.x, y, e.z, {}); }   // Gegner lassen Heil- und Manatränke fallen
  }
  // Minibosse lassen reiche Beute da: Münzen in drei Haufen, Zauberrolle, Heil- und Manatrank.
  minibeute(e, by, y) {
    for (let i = 0; i < 3; i++) this.spawnPickup('muenzen', e.x, y, e.z, { v: Math.round((12 + this.rng() * 6) * this.diff.coins) });
    const who = by || this.nearest(e.x, e.z)?.id, rolle = this.rollScroll(who, 2); if (rolle) this.spawnPickup('rolle', e.x, y, e.z, { ...rolle }); else this.spawnPickup('muenzen', e.x, y, e.z, { v: Math.round(25 * this.diff.coins) });
    this.spawnPickup('trank', e.x, y, e.z, {}); this.spawnPickup('mana', e.x, y, e.z, {});
    this.io.emit({ t: 'ann', l: [{ t: e.def.name.split(',')[0] + ' ist besiegt!', c: '#ffe2a0' }], d: 2.6 }); this.S.onMiniDead?.(this, e);
  }
  curse(e, k, dur, jump, by, sid) { e.curseT = dur; e.curseK = k; e.curseJump = jump; e.curseBy = by; e.curseS = sid || e.curseS; this.io.emit({ t: 'fx', k: 'curse', x: r2(e.x), y: r2(e.y + e.def.hc), z: r2(e.z), s: e.curseS }); }

  // ------------------------------------------------------------ Geschosse
  shoot(kind, x, y, z, vx, vy, vz, o = {}) {
    const def = PROJ[kind];
    const p = { id: this.nid++, kind, ki: PROJ_KEYS.indexOf(kind), def, x, y, z, vx, vy, vz, g: def.g || 0, life: o.life ?? 4, dmg: o.dmg ?? 10, owner: o.owner ?? null, slot: o.slot ?? -1, cid: o.cid || 0, hit: new Set(), ...o };
    this.projectiles.push(p);
    return p;
  }

  findTarget(x, y, z, dx, dy, dz, maxAngle, maxDist) {
    let best = null, bs = Infinity;
    for (const e of this.enemies) {
      if (e.st === 5 || e.def.ai === 'critter') continue;
      const cx = e.x - x, cy = e.y + e.def.hc - y, cz = e.z - z, d = Math.hypot(cx, cy, cz);
      if (d > maxDist || d < 0.01) continue;
      const ang = Math.acos(Math.max(-1, Math.min(1, (cx * dx + cy * dy + cz * dz) / d)));
      if (ang > maxAngle) continue;
      const s = ang + d * 0.004;
      if (s < bs) { bs = s; best = e; }
    }
    return best;
  }

  explode(x, y, z, radius, dmg, by, c, o = {}, primary = null, primaryDmg = 0) {
    if (primary && primary.st !== 5) this.damage(primary, primaryDmg, by, c, o);
    for (const e of this.enemies) {
      if (e.st === 5 || e === primary) continue;
      const d = Math.hypot(e.x - x, e.y + e.def.hc - y, e.z - z);
      if (d < radius + e.def.radius) this.damage(e, dmg * (1 - 0.45 * d / (radius + e.def.radius)), by, c, o);
    }
    for (const p of this.projectiles) if (!p.owner && !p.dead && Math.hypot(p.x - x, p.y - y, p.z - z) < radius) p.dead = true;
    this.io.emit({ t: 'fx', k: 'boom', x: r2(x), y: r2(y), z: r2(z), r: r2(radius), el: o.el || 'feuer' });
    this.hitChests(x, z, radius, by);
  }

  hitChests(x, z, r, by) { for (const c of this.allChests()) if (Math.hypot(c.x - x, c.z - z) < r + 0.5) this.openChest(c, null, by); }
  allChests() { return this.L.bossChest ? [...(this.L.chests || []), this.L.bossChest] : (this.L.chests || []); }
  // Wände für Geschosse: eigene Geschosse fliegen durch den eigenen Eiswall
  wallHit(p) {
    if (!p.owner || !this.ice.length) return this.col.pointHit(p.x, p.z, p.def.r);
    const on = this.ice.filter(c => !c.off); for (const c of on) c.off = true;
    const hit = this.col.pointHit(p.x, p.z, p.def.r); for (const c of on) c.off = false;
    return hit;
  }

  updateProjectiles(dt) {
    const players = this.alive();
    for (const p of this.projectiles) {
      if (p.dead) continue;
      // Zeitblase bremst gegnerische Geschosse
      const zk = p.owner ? 1 : this.timeK(p.x, p.z) * stillstand(this, p.x, p.z), pdt = dt * zk; if (zk === 0) continue;
      p.life -= pdt;
      if (p.back) {
        // Windklinge kehrt zum Zaubernden zurück
        const pl = this.io.players().find(q => q.id === p.owner), sp = Math.hypot(p.vx, p.vy, p.vz) || 1;
        if (!pl) p.life = 0;
        else { const wx = pl.head.x - p.x, wy = pl.head.y - 0.4 - p.y, wz = pl.head.z - p.z, wl = Math.hypot(wx, wy, wz) || 1; if (wl < 1.3) { p.dead = true; continue; } p.vx = wx / wl * sp; p.vy = wy / wl * sp; p.vz = wz / wl * sp; }
      } else if (p.homing && p.owner) {
        const sp = Math.hypot(p.vx, p.vy, p.vz), t = this.findTarget(p.x, p.y, p.z, p.vx / sp, p.vy / sp, p.vz / sp, 0.6, 26);
        if (t) { const wx = t.x - p.x, wy = t.y + t.def.hc - p.y, wz = t.z - p.z, wl = Math.hypot(wx, wy, wz) || 1, k = Math.min(1, p.homing * dt); p.vx += (wx / wl * sp - p.vx) * k; p.vy += (wy / wl * sp - p.vy) * k; p.vz += (wz / wl * sp - p.vz) * k; }
      }
      p.vy -= p.g * pdt;
      p.x += p.vx * pdt; p.y += p.vy * pdt; p.z += p.vz * pdt;
      const gh = this.H(p.x, p.z);
      if (p.hover && p.y < gh + p.hover) { p.y = gh + p.hover; if (p.vy < 0) p.vy = 0; }
      if (p.zap) {
        // Kugelblitz: zappt regelmäßig die nächsten Gegner
        p.zapT = (p.zapT ?? 0.25) - dt;
        if (p.zapT <= 0) {
          p.zapT = p.zap.iv; const done = new Set();
          for (let i = 0; i < p.zap.n; i++) { const e = this.nearestEnemy(p.x, p.z, p.zap.r, done); if (!e) break; done.add(e); this.io.emit({ t: 'fx', k: 'zap', a: [r2(p.x), r2(p.y), r2(p.z)], b: [r2(e.x), r2(e.y + e.def.hc), r2(e.z)] }); this.damage(e, p.dmg, p.owner, p.c || 0, { el: p.el, cid: p.cast }); }
        }
      }
      if (p.owner && !p.ghost) {
        for (const e of this.enemies) {
          if (e.st === 5 || p.hit.has(e.id)) continue;
          const hr = e.def.radius + p.def.r + (zaeh(e) ? 0.3 : 0.15), dy = p.y - (e.y + e.def.hc);
          // def.spots [[vor, hoch, Radius]]: weitere Trefferzonen großer Gegner (z. B. der Kopf weit vor dem Rumpf)
          const spot = e.def.spots?.some(([f, h, r]) => Math.hypot(p.x - e.x - Math.sin(e.rot) * f, p.y - e.y - h, p.z - e.z - Math.cos(e.rot) * f) < r + p.def.r);
          if (spot || (Math.hypot(p.x - e.x, p.z - e.z) < hr && Math.abs(dy) < hr + (e.def.boss ? 1.4 : e.def.mini ? 0.9 : 0.35))) { this.projHit(p, e); if (p.dead) break; }
        }
        if (p.dead) continue;
        for (const c of this.allChests()) if (!this.chests[c.id] && Math.hypot(p.x - c.x, p.z - c.z) < 0.62 + p.def.r && Math.abs(p.y - ((c.y ?? this.H(c.x, c.z)) + 0.35)) < 0.8) { this.openChest(c, null, p.owner); this.projHit(p, null); break; }
        if (p.dead) continue;
        for (const q of this.projectiles) if (!q.owner && !q.dead && Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < 0.5 + (p.pierce > 9 ? p.def.r : 0)) { q.dead = true; if (!(p.pierce > 9)) this.projHit(p, null); break; }
      } else if (!p.owner) {
        for (const pl of players) {
          if (Math.hypot(pl.head.x - p.x, pl.head.y - 0.25 - p.y, pl.head.z - p.z) < p.def.r + 0.36) {
            const b = this.buffs[pl.id] || {};
            if (b.schild > this.time) this.io.emit({ t: 'fx', k: 'block', x: r2(p.x), y: r2(p.y), z: r2(p.z) });
            else this.hurtPlayer(pl, p.dmg, p.src, { slow: p.slow, schuss: 1 });
            p.dead = true; if (p.kind === 'fels') this.io.emit({ t: 'fx', k: 'thud', x: r2(p.x), z: r2(p.z), r: 1.5 });
            break;
          }
        }
      }
      if (p.dead) continue;
      const wall = (p.y - gh < 3.2 && !p.back && this.wallHit(p)) || (this.L.ceil != null && p.y - gh > this.L.ceil);
      if (p.life <= 0 && p.boom && !p.back && !wall) { p.back = true; p.life = 1.6; p.hit = new Set(); continue; }
      if (p.y < gh + 0.05 || p.life <= 0 || wall) {
        if (p.owner) this.projHit(p, null);
        else {
          p.dead = true;
          if (p.kind === 'gift' && !wall) this.addZone('gift', p.x, p.z, 1.7, 3.5, { dps: p.dmg * 0.9 });
          if (p.kind === 'fels') { for (const pl of players) if (Math.hypot(pl.head.x - p.x, pl.head.z - p.z) < 2.4) this.hurtPlayer(pl, p.dmg, p.src); this.io.emit({ t: 'fx', k: 'thud', x: r2(p.x), z: r2(p.z), r: 2.4 }); }
        }
      }
    }
    this.projectiles = this.projectiles.filter(p => !p.dead);
  }

  projHit(p, e) {
    const cid = p.cast || p.cid;
    const o = { slow: p.slow, stun: p.stun, el: p.el, cid, dot: p.dot, mark: p.mark, vsSlow: p.vsSlow };
    if (e && p.owner) { const pl = this.io.players().find(q => q.id === p.owner); if (pl && Math.hypot(pl.head.x - e.x, pl.head.z - e.z) > 30) this.io.sendTo(p.owner, { t: 'st', k: 'far' }); }
    if (p.radius) {
      const y = Math.max(this.H(p.x, p.z) + 0.3, p.y);
      this.explode(p.x, y, p.z, p.radius, p.dmg * 0.6, p.owner, p.c || 1, o, e, p.dmg);
      if (p.split) for (let i = 0; i < p.split; i++) { const a = i / p.split * Math.PI * 2; this.shoot('funke', p.x, Math.max(this.H(p.x, p.z) + 0.6, p.y) + 0.3, p.z, Math.cos(a) * 6.5, 4.5, Math.sin(a) * 6.5, { owner: p.owner, slot: p.slot, dmg: p.dmg * 0.4, radius: 1.5, life: 1.6, el: p.el, c: p.c, cast: cid }); }
      if (p.burn) this.addZone('brand', p.x, p.z, 1.7, 3.5, { edps: p.dmg * 0.6, by: p.owner, cid, el: p.el });
      p.dead = true; return;
    }
    if (e) {
      this.damage(e, p.dmg, p.owner, p.c || 0, o);
      if (p.leech) this.io.sendTo(p.owner, { t: 'heal', a: Math.round(p.dmg * p.leech) });
      if (p.stun) p.stun = 0;
      // Phönixfunke: springt nach einem Kill auf das nächste Ziel
      if (p.rebound > 0 && e.st === 5) {
        const n = this.nearestEnemy(e.x, e.z, 14, e);
        if (n) { const sx = e.x, sy = e.y + e.def.hc + 0.3, sz = e.z, wx = n.x - sx, wy = n.y + n.def.hc - sy, wz = n.z - sz, wl = Math.hypot(wx, wy, wz) || 1, sp = Math.hypot(p.vx, p.vy, p.vz); this.shoot(p.kind, sx, sy, sz, wx / wl * sp, wy / wl * sp, wz / wl * sp, { owner: p.owner, slot: p.slot, dmg: p.dmg, c: p.c, el: p.el, homing: p.homing, rebound: p.rebound - 1, life: 3, cast: cid, hit: new Set([e.id]) }); }
      }
      if (p.pierce > 0) {   // fliegt weiter: der Einschlag am Getroffenen braucht ein eigenes Bild (sonst zeigt ihn nur das Ende des Geschosses)
        p.pierce--; p.hit.add(e.id); if (p.owner && WURF[p.kind]) this.io.emit({ t: 'fx', k: 'neu', s: WURF[p.kind], p: 'impact', x: r2(p.x), y: r2(p.y), z: r2(p.z), v: [r2(p.vx), r2(p.vy), r2(p.vz)] }); return;
      }
    }
    if (!e) this.hitChests(p.x, p.z, 0.3, p.owner);
    p.dead = true;
  }

  // ------------------------------------------------------------ Zonen
  // Zonen: heil/gift wirken auf Spieler; Zonen mit edps wirken auf Gegner. Mit hl ist die Zone eine Strecke
  // (Mitte x/z, Richtung a, halbe Länge hl), sonst ein Kreis mit Radius r.
  addZone(kind, x, z, r, dur, o = {}) {
    const zn = { id: this.nid++, kind, x, z, r, t: dur, tick: 0, age: 0, ...o };
    this.zones.push(zn);
    this.io.emit({ t: 'zn', id: zn.id, k: kind, x: r2(x), z: r2(z), r, d: dur, a: zn.a != null ? r2(zn.a) : undefined, hl: zn.hl, vx: zn.vx || undefined, vz: zn.vz || undefined, e: zn.el || undefined });
    return zn;
  }
  inZone(zn, x, z, pad = 0) {
    if (zn.hl) { const ux = Math.cos(zn.a), uz = Math.sin(zn.a), t = Math.max(-zn.hl, Math.min(zn.hl, (x - zn.x) * ux + (z - zn.z) * uz)); return Math.hypot(x - zn.x - ux * t, z - zn.z - uz * t) < (zn.w || 1) + pad; }
    return Math.hypot(x - zn.x, z - zn.z) < zn.r + pad;
  }
  // Zeitfaktor an einem Ort (Zeitblase)
  timeK(x, z) { for (const zn of this.zones) if (zn.kind === 'zeit' && zn.t > 0 && Math.hypot(x - zn.x, z - zn.z) < zn.r) return zn.tslow; return 1; }
  endZone(zn) {
    if (zn.col) { zn.col.off = true; this.ice = this.ice.filter(c => c !== zn.col); }
    if (zn.burst) { const ux = Math.cos(zn.a), uz = Math.sin(zn.a); for (const k of [-0.7, 0, 0.7]) { const x = zn.x + ux * zn.hl * k, z = zn.z + uz * zn.hl * k; this.explode(x, this.H(x, z) + 0.8, z, 3.2, zn.burst, zn.by, 3, { el: 'eis', slow: 2.5, cid: zn.cid }); } }
  }
  updateZones(dt) {
    for (const zn of this.zones) {
      if (zn.t <= 0) continue;
      zn.t -= dt; zn.age += dt;
      if (zn.vx || zn.vz) { zn.x += (zn.vx || 0) * dt; zn.z += (zn.vz || 0) * dt; }
      if (zn.kind === 'falle') {
        if (zn.age > 0.6) for (const e of this.enemies) if (e.st !== 5 && e.def.ai !== 'critter' && !e.fly && Math.hypot(e.x - zn.x, e.z - zn.z) < 1.4 + e.def.radius) { zn.t = 0; this.io.emit({ t: 'zx', id: zn.id }); this.explode(zn.x, this.H(zn.x, zn.z) + 0.5, zn.z, zn.r, zn.dmg, zn.by, 0, { el: 'arkan', cid: zn.cid }); break; }
      } else if (zn.kind === 'turm') {
        zn.fire -= dt;
        if (zn.fire <= 0) {
          const e = this.nearestEnemy(zn.x, zn.z, zn.range);
          if (!e) zn.fire = 0.2;
          else { zn.fire = zn.iv; const y = this.H(zn.x, zn.z) + 1.7, wx = e.x - zn.x, wy = e.y + e.def.hc - y, wz = e.z - zn.z, wl = Math.hypot(wx, wy, wz) || 1; this.shoot('arkan', zn.x, y, zn.z, wx / wl * 26, wy / wl * 26, wz / wl * 26, { owner: zn.by, dmg: zn.dmg, c: 0, el: 'arkan', homing: 4, life: 1.5, cast: zn.cid }); }
        }
      } else if (zn.edps != null) {
        zn.tick -= dt; if (zn.tick > 0) continue; zn.tick = 0.5;
        for (const e of this.enemies) { if (e.st === 5 || (e.fly && (zn.kind === 'ranken' || zn.kind === 'brand')) || !this.inZone(zn, e.x, e.z, e.def.radius)) continue; this.damage(e, zn.edps * 0.5 * (zn.myth && zaeh(e) ? zn.myth : 1), zn.by, EL_C[zn.el] ?? 0, { el: zn.el, cid: zn.cid, slow: zn.slow, root: zn.root ? 0.7 : 0, dot: zn.dot }); }
      } else if (zn.kind === 'heil' || zn.kind === 'gift') {
        zn.tick -= dt; if (zn.tick > 0) continue; zn.tick = 0.5;
        for (const p of this.players()) {
          if (Math.hypot(p.head.x - zn.x, p.head.z - zn.z) > zn.r) continue;
          if (zn.kind === 'heil') { if (p.alive) this.io.sendTo(p.id, { t: 'heal', a: Math.round(zn.heal * 5) / 10, quiet: 1 }); else if (zn.revive) this.io.sendTo(p.id, { t: 'revive', hp: 0.4 }); }
          else if (p.alive) this.hurtPlayer(p, zn.dps * 0.5, 'Gift');
        }
      }
    }
    for (const zn of this.zones) if (zn.t <= 0 && !zn.ended) { zn.ended = true; this.endZone(zn); }
    this.zones = this.zones.filter(z => z.t > 0);
  }

  // ------------------------------------------------------------ Beute
  spawnPickup(kind, x, y, z, o = {}) {
    const a = o.dir != null ? o.dir + (this.rng() - 0.5) * 1.3 : this.rng() * Math.PI * 2, s = o.still ? 0 : 1.6 + this.rng() * 1.2;
    this.pickups.push({ id: this.nid++, kind, ki: PICK_KEYS.indexOf(kind), x, y: this.H(x, z) + (o.still ? y : Math.max(0.3, y - this.H(x, z))), z, vx: Math.cos(a) * s, vy: o.still ? 0 : 3.2, vz: Math.sin(a) * s, age: 0, rest: !!o.still, s: o.s || '', q: o.q || 0, v: o.v || 0 });
  }

  openChest(c, pl, by) {
    if (this.chests[c.id]) return;
    const locked = this.S.chestLocked?.(this, c); // Text, warum die Truhe noch zu ist
    if (locked) { const who = pl?.id || by; if (who && (this.offer[who + 'lock'] || 0) < this.time) { this.offer[who + 'lock'] = this.time + 4; this.io.sendTo(who, { t: 'hint', m: locked }); } return; }
    this.chests[c.id] = 1;
    this.io.emit({ t: 'obj', k: 'chest', id: c.id }); this.gibXP(c.id === this.L.bossChest?.id ? 60 : 14, c.x, (c.y ?? this.H(c.x, c.z)) + 0.8, c.z);
    const boss = c.id === this.L.bossChest?.id, y = 0.9;
    const near = pl || this.nearest(c.x, c.z, 12), dir = near ? Math.atan2(near.head.z - c.z, near.head.x - c.x) : null;
    const opener = pl?.id || by || near?.id; if (opener) this.io.sendTo(opener, { t: 'st', k: 'chest' });
    // Mythische Zauber: 0,5 % je Truhe, unabhängig von Schwierigkeit und Verbesserungen, auch ohne einen einzigen freigeschalteten Zauber
    const mythos = this.rng() < MYTHISCH.chance ? { s: MYTHEN[Math.floor(this.rng() * MYTHEN.length)], q: 4 } : null, scroll = mythos || (boss || this.rng() < 0.75 ? this.rollScroll(opener, boss ? 3 : 1) : null);
    if (mythos) { this.io.emit({ t: 'fx', k: 'mythos', x: r2(c.x), y: r2(c.y ?? this.H(c.x, c.z)), z: r2(c.z) }); this.io.emit({ t: 'ann', l: [{ t: 'Etwas Uraltes ist erwacht …', c: '#ff2a3c' }, { t: 'In der Truhe lag ein mythischer Zauber!', c: '#ffb0b0' }], d: 5 }); }
    // Ohne freigeschaltete Zauber gibt es statt der Rolle mehr Münzen
    const base = boss ? 60 : 8 + Math.floor(this.rng() * 14), bonus = this.vorrat(opener).length ? 0 : boss ? 40 : 10;
    this.spawnPickup('muenzen', c.x, y, c.z, { v: Math.round((base + bonus) * this.diff.coins), dir });
    if (scroll) this.spawnPickup('rolle', c.x, y, c.z, { ...scroll, dir });
    if (boss || this.rng() < 0.5) this.spawnPickup('trank', c.x, y, c.z, { dir });
    if (boss || this.rng() < 0.35) this.spawnPickup('mana', c.x, y, c.z, { dir });
  }

  // Beute, die in einer Spalte, Schlucht oder im Fels gelandet ist, liegt stattdessen auf dem nächsten begehbaren Fleck
  bergen(p) {
    const L = this.L, geh = L.walkAt || L.walk, ok = (x, z) => (!geh || geh(x, z)) && !L.pitAt?.(x, z); if (ok(p.x, p.z)) return;
    for (let d = 0.6; d < 7; d += 0.6) for (let i = 0; i < 16; i++) { const q = { x: p.x + Math.cos(i * 0.3927) * d, z: p.z + Math.sin(i * 0.3927) * d }; if (!ok(q.x, q.z)) continue; this.col.resolve(q, 0.15); if (!ok(q.x, q.z)) continue; p.x = q.x; p.z = q.z; p.y = this.H(p.x, p.z) + 0.35; return; }
  }
  updatePickups(dt) {
    const players = this.alive();
    for (const p of this.pickups) {
      p.age += dt;
      if (!p.rest) {
        p.vy -= 11 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const pos = { x: p.x, z: p.z }; if (this.col.resolve(pos, 0.15)) { p.x = pos.x; p.z = pos.z; p.vx *= -0.3; p.vz *= -0.3; }
        const fl = this.H(p.x, p.z) + 0.35;
        if (p.y < fl) { p.y = fl; p.vx *= 0.35; p.vz *= 0.35; p.vy = Math.abs(p.vy) * 0.25; if (p.vy < 0.5) { this.bergen(p); p.rest = true; p.vx = p.vy = p.vz = 0; } }
      }
      if (p.age < 0.7) continue;
      for (const pl of players) {
        if (p.no === pl.id && p.age < 4) continue;                      // wer einen Trank ablegt, hebt ihn nicht gleich wieder auf
        const d = Math.hypot(pl.head.x - p.x, pl.head.z - p.z);
        // Münzen, Schlüssel und Tränke (wenn Platz ist) fliegen von selbst heran
        if (d < (p.kind === 'seele' ? 5 : 3.2) && d > 0.01 && (p.kind === 'muenzen' || p.kind === 'schluessel' || p.kind === 'seele' || (p.kind === 'trank' && (pl.potions || 0) < MAX_POTIONS) || (p.kind === 'mana' && (pl.manaPotions || 0) < MAX_POTIONS))) { const k = Math.min(d, 6 * dt) / d; p.x += (pl.head.x - p.x) * k; p.z += (pl.head.z - p.z) * k; p.y += (pl.head.y - 0.7 - p.y) * Math.min(1, dt * 5); p.rest = true; }
        if (p.kind === 'rubin' && p.age > 3.5 && d > 0.01) { const k = Math.min(d, (4 + p.age) * dt) / d; p.x += (pl.head.x - p.x) * k; p.z += (pl.head.z - p.z) * k; p.y += (pl.head.y - 0.6 - p.y) * Math.min(1, dt * 3); p.rest = true; }   // ein Rubin geht nie verloren: nach kurzem Schweben fliegt er zum ersten Spieler
        if (p.kind === 'rubin' && d < 1.4) this.rubinNehmen(p, pl.id);
        else if (p.kind === 'seele' && d < 1.5) { p.dead = true; this.io.sendTo(pl.id, { t: 'heal', a: p.v }); this.io.emit({ t: 'pk', k: 'seele', by: pl.id }); }
        else if (p.kind === 'muenzen' && d < 1.5) { p.dead = true; this.coins += p.v; this.io.emit({ t: 'pk', k: 'muenzen', by: pl.id, v: p.v, total: this.coins }); }
        else if (p.kind === 'schluessel' && d < 1.5) { p.dead = true; this.hasKey = true; this.io.emit({ t: 'pk', k: 'schluessel', by: pl.id }); this.io.emit({ t: 'ann', l: ['Schlüssel erhalten!', { t: this.L.keyHint || '', c: '#ffe2a0' }], d: 5 }); }
        else if (p.kind === 'trank' && d < 1.2 && (pl.potions || 0) < MAX_POTIONS) { p.dead = true; pl.potions = (pl.potions || 0) + 1; pl.trankT = performance.now() + 1200; this.io.emit({ t: 'pk', k: 'trank', by: pl.id }); }
        else if (p.kind === 'mana' && d < 1.2 && (pl.manaPotions || 0) < MAX_POTIONS) { p.dead = true; pl.manaPotions = (pl.manaPotions || 0) + 1; pl.trankT = performance.now() + 1200; this.io.emit({ t: 'pk', k: 'mana', by: pl.id }); }
        else if (p.kind === 'rolle' && d < 1.25 && !this.offer[pl.id] && (this.offer[pl.id + p.id] || 0) < this.time) { this.offer[pl.id] = p.id; this.io.sendTo(pl.id, { t: 'offer', id: p.id, s: p.s, q: p.q }); }
        if (p.dead) break;
      }
    }
    this.pickups = this.pickups.filter(p => !p.dead && !(p.kind === 'seele' && p.age > 20));
  }

  rubinNehmen(p, pid) { p.dead = true; this.io.emit({ t: 'pk', k: 'rubin', by: pid }); }
  // Ein Spieler legt einen Trank ab, damit ein Mitspieler ihn nehmen kann
  onDrop(pid, msg) {
    if (msg.k !== 'trank' && msg.k !== 'mana') return;
    const x = +msg.x || 0, z = +msg.z || 0; if (!isFinite(x) || !isFinite(z)) return;
    this.spawnPickup(msg.k, x, (+msg.y || 1) , z, { dir: +msg.a || 0 }); const p = this.pickups[this.pickups.length - 1]; p.no = pid; p.vx *= 0.8; p.vz *= 0.8; p.vy = 2.2;
  }

  // Antwort eines Spielers auf ein Zauber-Angebot
  onOffer(pid, msg) {
    const id = this.offer[pid]; this.offer[pid] = null;
    const p = this.pickups.find(q => q.id === msg.id);
    if (!p || id !== msg.id) return;
    if (msg.take) { p.dead = true; this.pickups = this.pickups.filter(q => !q.dead); for (const k of Object.keys(this.offer)) if (this.offer[k] === p.id) this.offer[k] = null;   // das Angebot der anderen erlischt
      this.io.emit({ t: 'pk', k: 'rolle', by: pid, s: p.s, q: p.q, slot: msg.slot, id: p.id }); }
    else if (msg.alt) {
      // Diesen Zauber hat der Spieler schon mindestens so gut. Gilt das für alle, wird die Rolle zu Münzen, sonst bleibt sie für die anderen liegen
      this.offer[pid + p.id] = this.time + 20; (p.alt ||= new Set()).add(pid); if (!this.alive().every(q => p.alt.has(q.id))) return;
      p.dead = true; this.pickups = this.pickups.filter(q => !q.dead); this.spawnPickup('muenzen', p.x, p.y, p.z, { v: Math.round([10, 25, 60, 150, 500][p.q] * this.diff.coins) });
    } else { p.alt?.delete(pid); this.offer[pid + p.id] = this.time + 5; }
  }

  // ------------------------------------------------------------ Hauptupdate
  update(dt) {
    if (this.done || this.over) return;
    this.time += dt; this.frame++;
    const steht = this.wesen.some(w => w.halt && w.t > 0) ? 0.12 : 1;   // Weltenstille: Angriffe der Bosse und Fallen der Ebene kriechen nur noch
    for (const t of this.timers) { t.t -= t.z ? dt : dt * steht; if (t.t <= 0 && !t.done) { t.done = true; if (t.z) this.zauber(t.fn); else t.fn(); } }
    this.timers = this.timers.filter(t => !t.done);
    const L = this.L, players = this.alive(); this.merkeKaempfe();
    // Gruppen erwachen
    let i = 0, fern = false; for (const c of L.camps || []) {
      i++; if (this.camps[c.id]) continue;
      const wach = c.wake ?? 46, nah = naechster(players, c.x, c.z); if (!(nah < wach)) { if (fern || (this.frame + i) % 12 || !this.zuSehen(c, nah, players)) continue; fern = true; }   // höchstens ein fernes Lager je Bild
      // Im Bosskampf kommt niemand dazu. Wer dadurch neben einem noch leeren Lager steht, muss sich erst entfernen, sonst erschienen die Gegner vor seinen Augen
      if (this.bosskampf(c.x, c.z)) { c.wartet = true; continue; } if (c.wartet && (nah < Math.min(20, wach * 0.7) || this.gesehen(c.x, c.z))) continue;
      this.camps[c.id] = 1;
      const mobs = this.scaleMobs(c.mobs);
      mobs.forEach((k, i) => { const a = i / mobs.length * 6.28 + this.rng(), d = c.tight ?? (2 + this.rng() * 4), [x, z] = this.platz(c, a, d); this.spawn(k, x, z, { camp: c.id, home: { x: c.x, z: c.z } }); });
    }
    this.nurBoden = true; try { this.S.update?.(this, dt, players.some(p => p.flug) ? players.filter(p => !this.luftig(p)) : players); } finally { this.nurBoden = false; }
    this.updateFog(dt, players);
    if (this.nav && this.enemies.some(e => e.st !== 8 && e.st !== 5)) this.nav.update(dt, players);
    if (this.bw) kampfSchritt(this, dt * steht, players);   // laufende Flächen der Bossangriffe
    // Wer friedlich wartet und von allen Spielern weit weg ist, schläft: Er kostet weder Rechenzeit noch Übertragung (snapshot lässt ihn aus)
    if (this.frame % 24 === 0) for (const e of this.enemies) { const d = e.st === 8 && !e.def.boss && !e.def.mini ? naechster(players, e.x, e.z) : 0; e.fern = d < Infinity && d > (e.fern ? 150 : 180); e.ruhig = d > 45 && d < Infinity; }
    // Wer friedlich in der Ferne steht, wird nur in jedem vierten Bild gerechnet; wird er geweckt oder getroffen, sofort wieder in jedem
    for (const e of this.enemies) if (!e.fern) { if (!e.ruhig || e.st !== 8 || e.dots.length || e.rootT > 0) this.updateEnemy(e, dt); else if (!((this.frame + e.id) & 3)) this.updateEnemy(e, dt * 4); }
    this.enemies = this.enemies.filter(e => !(e.st === 5 && e.stT <= 0));
    this.zauber(() => wesenSchritt(this, dt)); this.updateProjectiles(dt); this.updateZones(dt); this.updatePickups(dt);
    // Truhen öffnen sich nur durch einen Zauber. Wer davorsteht, bekommt einen Hinweis.
    for (const pl of players) for (const c of this.allChests()) if (!this.chests[c.id] && Math.hypot(pl.head.x - c.x, pl.head.z - c.z) < 1.9 && (this.offer[pl.id + 'ch' + c.id] || 0) < this.time) {
      this.offer[pl.id + 'ch' + c.id] = this.time + 12;
      this.io.sendTo(pl.id, { t: 'hint', m: this.S.chestLocked?.(this, c) || 'Verschlossen. Triff die Truhe mit einem Zauber, um sie zu öffnen.' });
    }
    // Kraftspender: Mitspieler in der Nähe heilen langsam mit
    if ((this.auraT = (this.auraT || 1) - dt) <= 0) { this.auraT = 1; for (const a of players) if (a.sk?.aura) for (const b of players) if (b !== a && Math.hypot(a.head.x - b.head.x, a.head.z - b.head.z) < 9) this.io.sendTo(b.id, { t: 'heal', a: a.sk.aura, quiet: 1 }); }
    // Wiederbelebung und Ende
    const ins = this.players();
    if (ins.length && !players.length) { this.overT += dt; if (this.overT > 2) this.finish(false); } else this.overT = 0;
    if (this.dmg.length) { this.io.emit({ t: 'dmg', l: this.dmg }); this.dmg = []; }
  }

  // Nebel: warnt eine Minute vorher, zieht dann vom Rand her zusammen und schadet allen, die außerhalb des Rings stehen.
  // Fällt der Boss, löst sich der Nebel auf.
  updateFog(dt, players) {
    const F = this.L.fog; if (!F) return;
    if (this.bossState === 'dead') { this.fogR = 0; return; }
    const t = this.time - this.fogStart;
    if (this.fogStage < 1 && t > -60) { this.fogStage = 1; if (t < 0) this.io.emit({ t: 'ann', l: ['Der Nebel naht', { t: 'In einer Minute zieht er auf. Macht euch auf den Weg zum Boss!', c: '#d8e0e8' }], d: 5 }); }
    if (t < 0) return;
    if (this.fogStage < 2) { this.fogStage = 2; this.io.emit({ t: 'ann', l: ['Der Nebel zieht auf!', { t: 'Im Nebel nehmt ihr Schaden. Er treibt euch zum Boss.', c: '#d8e0e8' }], d: 6 }); }
    this.fogR = F.r0 + (F.r1 - F.r0) * Math.min(1, t / this.fogDur);
    this.fogTick -= dt;
    if (this.fogTick <= 0) { this.fogTick = 0.5; for (const p of players) if (Math.hypot(p.head.x - F.x, p.head.z - F.z) > this.fogR) this.io.sendTo(p.id, { t: 'hurt', a: 3, src: 'Nebel', fog: 1 }); }
  }

  // ------------------------------------------------------------ Gegner-KI
  setWind(e, dur, fire) { e.st = 2; e.stT = dur; e.windT = dur; e.onFire = fire; }
  setActive(e, dur, tick, end) { e.st = 3; e.stT = dur; e.onTick = tick; e.onEnd = end; }
  face(e, tx, tz, dt, k = 7) { if (e.umweg) { tx = e.x + e.umweg[0]; tz = e.z + e.umweg[1]; } const want = Math.atan2(tx - e.x, tz - e.z); const df = ((want - e.rot + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; e.rot += df * Math.min(1, dt * k); }
  // Läuft in eine Richtung. Wer dabei kaum vom Fleck kommt (Fass, Zaunecke, Artgenosse), weicht ein Stück zur Seite aus, beim nächsten Mal zur anderen.
  move(e, mx, mz, speed, dt, run = 0) {
    const l = Math.hypot(mx, mz); if (l < 1e-4) return; mx /= l; mz /= l;
    if (e.st !== 2 && e.st !== 3) {
      const k = e.weg ??= { x: e.x, z: e.z, t: this.time + 0.5, soll: 0, bis: 0, s: e.id & 1 ? 1 : -1 }; k.soll += speed * dt;
      if (this.time >= k.t) { if (this.time > k.bis && k.soll > 0.3 && Math.hypot(e.x - k.x, e.z - k.z) < k.soll * 0.2) { k.bis = this.time + 0.45 + this.rng() * 0.4; k.s = -k.s; }
        // Kommt er trotz Ausweichen über Sekunden nicht vom Fleck (Nische zwischen Gerümpel, schmaler als er breit ist), zwängt er sich kurz durch
        if (k.ax === undefined || this.time - k.t > 0.6 || Math.hypot(e.x - k.ax, e.z - k.az) > 1) { k.ax = e.x; k.az = e.z; k.at = this.time; } else if (this.time - k.at > 5) { e.eng = this.time + 2.5; k.at = this.time; } k.x = e.x; k.z = e.z; k.soll = 0; k.t = this.time + 0.5; }
      if (this.time < k.bis) { const x = mx * 0.25 - mz * k.s; mz = mz * 0.25 + mx * k.s; mx = x; }
    }
    e.x += mx * speed * dt; e.z += mz * speed * dt; e.mv = 1; e.run = run;
  }
  melee(e, range, dmg) { let n = 0; for (const p of this.alive()) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < range) { this.hurtPlayer(p, dmg ?? e.def.dmg, e.def.name, { melee: true }); const b = this.buffs[p.id] || {}; if (b.stein > this.time && b.thorns) this.damage(e, b.thorns, p.id, 4); n++; } return n; }

  physics(e, dt) {
    const rest = ((this.frame + e.id) & 15) === 0;   // wer steht, prüft Hindernisse und Bodenhöhe nur jedes 16. Bild (Tore, einstürzende Böden)
    if (Math.abs(e.kx) + Math.abs(e.kz) > 0.05) { e.x += e.kx * dt; e.z += e.kz * dt; const k = Math.max(0, 1 - dt * 4); e.kx *= k; e.kz *= k; }
    if (!e.fly) {
      if (e.st !== 8 || rest || e.x !== e.qx || e.z !== e.qz) for (const o of this.enemies) { const ox = e.x - o.x, oz = e.z - o.z, min = e.def.radius + o.def.radius + 0.1; if (ox > min || ox < -min || oz > min || oz < -min || o === e || o.st === 5 || o.fly) continue; const od = Math.sqrt(ox * ox + oz * oz); if (od < min && od > 1e-4) { e.x += ox / od * (min - od) * 0.5; e.z += oz / od * (min - od) * 0.5; } }
      for (const p of this.io.players()) { if (!p.inGame || !p.alive) continue; const px = e.x - p.head.x, pz = e.z - p.head.z, pd = Math.hypot(px, pz), min = (e.def.body || e.def.radius) + 0.32; if (pd < min) { if (pd < 1e-4) { e.x += min; continue; } e.x = p.head.x + px / pd * min; e.z = p.head.z + pz / pd * min; } else if (e.def.abst > pd && e.st !== 3 && pd > 0.05) { const q = Math.min(e.def.abst - pd, dt * 2.8); e.x += px / pd * q; e.z += pz / pd * q; } }   // abst: wer eine lange Schnauze hat, tritt außerhalb des Zuschlagens zurück, bis das Gesicht frei ist
      if (e.x !== e.qx || e.z !== e.qz || rest) { POS.x = e.x; POS.z = e.z; e.bumped = this.col.resolve(POS, e.eng > this.time ? Math.min(0.28, e.def.radius) : e.def.radius);
        // Stoß, Sturmangriff oder Gedränge schieben niemanden durch die dünne Felswand der Mine oder in die Gletscherspalte, sonst steht er dort für immer. Dann gilt der letzte freie Platz
        if (this.geh) { if (this.geh(POS.x, POS.z)) { e.gx = POS.x; e.gz = POS.z; } else if (e.gx !== undefined) { POS.x = e.gx; POS.z = e.gz; e.kx = e.kz = 0; e.bumped = true; } }
        e.qx = e.x = POS.x; e.qz = e.z = POS.z; } else e.bumped = false;
    } else {
      if (!zaeh(e)) for (const p of this.io.players()) { if (!p.inGame || !p.alive || Math.abs(p.head.y - 0.25 - e.y - e.def.hc) > 1.2) continue; const px = e.x - p.head.x, pz = e.z - p.head.z, pd = Math.hypot(px, pz) || 1e-4, min = e.def.radius + FLUGABSTAND; if (pd < min) { e.x = p.head.x + px / pd * min; e.z = p.head.z + pz / pd * min; } }
      const d = Math.hypot(e.x, e.z); if (d > this.L.R && !this.L.drin?.(e.x, e.z, 1.5)) { e.x *= this.L.R / d; e.z *= this.L.R / d; } }
    if (e.x !== e.hx || e.z !== e.hz || rest) { e.hx = e.x; e.hz = e.z; e.hy = this.H(e.x, e.z); }
    // Hochgeschleudert (Faust, Dornen, Wirbel): hub ist die Höhe, die ein Zauber will, hubY die erreichte. Oben kann niemand angreifen
    if (e.hub > 0 || e.hubY > 0) { e.hubY = (e.hubY || 0) + ((e.hub || 0) - (e.hubY || 0)) * Math.min(1, dt * 11); e.hub = Math.max(0, (e.hub || 0) - dt * 4.5); if (e.hubY > 0.35 && !zaeh(e)) e.stunT = Math.max(e.stunT, 0.12); if (e.hub === 0 && e.hubY < 0.02) e.hubY = 0; }
    const gy = e.hy + e.fly + (e.jump || 0) + (e.hubY || 0);
    e.y += (gy - e.y) * Math.min(1, dt * 12);
  }

  // Dauerwirkungen (Brand, Gift, Fluch, Fessel, Zeitblase), dann die eigentliche KI
  updateEnemy(e, dt) {
    if (e.st === 5) { e.stT -= dt; return; }
    if (e.curseT > 0) e.curseT -= dt;
    if (e.markT > 0) e.markT -= dt;
    if (e.dots.length) {
      e.dotT -= dt;
      if (e.dotT <= 0) {
        e.dotT = 0.5;
        for (const d of e.dots) {
          d.t -= 0.5;
          if (d.spread) for (const o of this.enemies) if (o !== e && o.st !== 5 && o.def.ai !== 'critter' && !o.dots.some(x => x.el === d.el) && Math.hypot(o.x - e.x, o.z - e.z) < 3.2) this.addDot(o, { ...d, t: 3, spread: 0 });
          this.damage(e, d.dps * 0.5, d.by, d.c, { el: d.el, cid: d.cid, still: true });
          if (e.st === 5) return;
        }
        e.dots = e.dots.filter(d => d.t > 0);
      }
    }
    const rooted = e.rootT > 0, rx = e.x, rz = e.z;
    if (rooted) e.rootT -= dt;
    const halt = steht(this, e); e.halt = halt < 1; if (halt > 0) this.ai(e, dt * this.timeK(e.x, e.z) * halt);
    if (rooted && e.st !== 5) { e.x = rx; e.z = rz; e.kx = e.kz = 0; e.mv = 0; e.jump = 0; }
  }

  ai(e, dt) {
    const def = e.def;
    e.mv = 0; e.run = 0; e.umweg = null;
    if (e.slowT > 0) e.slowT -= dt;
    if (e.stunT > 0) { e.stunT -= dt; this.physics(e, dt); return; }
    // Panik (Schreckgespenst): rennt weg und greift nicht an
    if (e.furchtT > 0) { e.furchtT -= dt; e.jump = 0; this.face(e, e.x * 2 - e.furchtX, e.z * 2 - e.furchtZ, dt, 9); this.move(e, Math.sin(e.rot), Math.cos(e.rot), def.speed * 0.95, dt, 1); this.physics(e, dt); return; }
    const slowK = e.slowT > 0 ? 0.5 : 1;
    // Friedliches Wild und wartende Gegner
    if (e.st === 8 || e.st === 9) {
      if (e.fly && !def.fly) e.fly = Math.max(0, e.fly - dt * 7);   // wer mitten in einem Flugangriff aufhört, landet
      const near = this.nearest(e.x, e.z, 40);
      const d = near ? Math.hypot(near.head.x - e.x, near.head.z - e.z) : 1e9;
      if (def.ai === 'critter') {
        if (e.st === 9) { e.stT -= dt; if (near && d < 26) { this.face(e, e.x * 2 - near.head.x, e.z * 2 - near.head.z, dt, 5); this.move(e, Math.sin(e.rot), Math.cos(e.rot), def.speed, dt, 1); } if (e.stT <= 0) e.st = 8; }
        else if (near && d < 8.5) { e.st = 9; e.stT = 3.5; }
        else this.wander(e, dt, 9);
      } else if (e.st === 9) {
        // Rückkehr zum Lager
        const hx = e.home.x - e.x, hz = e.home.z - e.z, hd = Math.hypot(hx, hz); e.heimT = (e.heimT || 0) + dt;
        if (e.heimT > 20 && d > 36 && hd >= 3) { e.x = e.home.x; e.z = e.home.z; }   // findet nicht heim und niemand sieht hin
        if (hd < 3) { e.st = 8; e.hp = e.maxHp; e.heimT = 0; } else { this.face(e, e.home.x, e.home.z, dt); this.move(e, hx, hz, def.speed * 0.8, dt, 1); }
        if (near && d < def.aggro * 0.6) this.aggro(e, near);
      } else {
        this.wander(e, dt, 5);
        if (near && d < def.aggro && !(this.kaempfe.size && !def.boss && !def.mini && this.bosskampf(e.x, e.z)) && (d < 6 || !this.col.blocked(e.x, e.z, near.head.x, near.head.z, 0.2))) this.aggro(e, near);
      }
      this.physics(e, dt); return;
    }
    e.tgtT -= dt;
    if (e.tgtT <= 0 || !e.target || !e.target.alive || this.hidden(e.target)) { e.target = this.nearest(e.x, e.z, 60); e.tgtT = 1; }
    const T = e.target || (e.fest ? { id: null, alive: true, head: { x: e.home.x, y: 1.6, z: e.home.z } } : null);   // e.fest: ein Auftritt läuft bis zum Ende, auch wenn gerade niemand in der Nähe ist
    // Ziel unter dem Nachtschleier verloren: ratlos stehen bleiben statt heimzulaufen
    if (!T && this.alive().some(p => this.hidden(p) && Math.hypot(p.head.x - e.x, p.head.z - e.z) < 60)) { if (e.st !== 1) { e.st = 1; e.onFire = e.onTick = e.onEnd = null; e.wind = 0; e.jump = 0; } e.rot += dt * 1.5; this.physics(e, dt); return; }
    if (!e.fest && (!T || Math.hypot(e.x - e.home.x, e.z - e.home.z) > (def.leine ?? (def.boss ? 34 : 62)) || def.mini && Math.hypot(T.head.x - e.home.x, T.head.z - e.home.z) > def.leine + 10)) { e.st = 9; e.target = null; e.onFire = e.onTick = e.onEnd = null; e.wind = 0; e.lockFace = false; if (def.boss) e.invul = false; this.physics(e, dt); return; }
    const dx = T.head.x - e.x, dz = T.head.z - e.z; let d = Math.hypot(dx, dz) || 0.01, ux = dx / d, uz = dz / d;
    // Gemächlichkeit je Schwierigkeit: längere Pausen und Ansagen (Bosse regeln ihre Pausen selbst), und nie zu viele Angreifer auf einmal
    const ruhe = zaeh(e) ? 1 : this.diff.ruhe; e.cool -= dt / ruhe;
    if (e.st === 1 && e.cool <= 0 && !zaeh(e)) { let n = 0; for (const o of this.enemies) if (o !== e && (o.st === 2 || o.st === 3) && o.target === e.target && !zaeh(o)) n++; if (n >= this.diff.zugleich) e.cool = 0.25 + this.rng() * 0.3; }
    if (e.st === 2) {
      e.stT -= dt * slowK / ruhe; e.wind = 1 - Math.max(0, e.stT) / e.windT;
      if (!e.lockFace) this.face(e, T.head.x, T.head.z, dt);
      if (e.stT <= 0) { e.wind = 0; const f = e.onFire; e.onFire = null; e.st = 4; e.stT = 0.55; f && f(); }
      this.physics(e, dt); return;
    }
    if (e.st === 3) { e.stT -= dt; e.onTick && e.onTick(dt); if (e.stT <= 0 && e.st === 3) { const f = e.onEnd; e.onTick = e.onEnd = null; e.st = 4; e.stT = 0.5; f && f(); } this.physics(e, dt); return; }
    if (e.st === 4) { e.stT -= dt; if (e.stT <= 0) e.st = 1; this.physics(e, dt); return; }
    const sp = def.speed * slowK * this.diff.tempo;
    // Wand dazwischen: außen herum laufen. Für die KI ist das Ziel dann so weit weg wie der Weg (kein Angriff durch Mauern).
    if (this.nav && !e.fly && !def.boss) { const w = this.nav.umweg(T.id, e.x, e.z, d, ux, uz); if (w) { e.umweg = w; ux = w[0]; uz = w[1]; if (w[2]) d = Math.max(w[2], (def.range || 2) + 3); } }
    switch (def.ai) {
      case 'chaser':
        this.face(e, T.head.x, T.head.z, dt, 10);
        if (d < def.range && e.cool <= 0) this.setWind(e, def.windup, () => { this.melee(e, def.range + 0.5); e.cool = 0.8 + this.rng() * 0.5; });
        else if (d > def.range * 0.8) this.move(e, ux + Math.sin(this.time * 3 + e.id) * 0.4 * uz, uz - Math.sin(this.time * 3 + e.id) * 0.4 * ux, sp, dt, 1);
        break;
      case 'lunge': { // Wolf: umkreisen, dann vorschnellen
        this.face(e, T.head.x, T.head.z, dt);
        if (d > 7) this.move(e, ux, uz, sp, dt, 1);
        else if (e.cool <= 0 && d > 1.2) {
          this.setWind(e, def.windup, () => {
            const cx = ux, cz = uz; e.hitOnce = new Set();
            this.setActive(e, 0.5, (dt2) => { e.x += cx * 11 * dt2; e.z += cz * 11 * dt2; e.mv = 1; e.run = 1; for (const p of this.alive()) if (!e.hitOnce.has(p.id) && Math.hypot(p.head.x - e.x, p.head.z - e.z) < def.radius + 0.75) { e.hitOnce.add(p.id); this.hurtPlayer(p, def.dmg, def.name, { melee: true }); e.stT = Math.min(e.stT, 0.09); } }, () => { e.cool = 1.6 + this.rng() * 1.2; });
          });
        } else { e.strafe ??= this.rng() < 0.5 ? 1 : -1; if (this.rng() < dt * 0.4) e.strafe *= -1; const rad = d < 4 ? -0.5 : d > 5.5 ? 0.4 : 0; this.move(e, ux * rad - uz * e.strafe, uz * rad + ux * e.strafe, sp * 0.55, dt, 0); }
        break;
      }
      case 'pounce': { // Spinne: heranlaufen, dann springen
        this.face(e, T.head.x, T.head.z, dt);
        if (d > 6) this.move(e, ux, uz, sp, dt, 1);
        else if (e.cool <= 0) {
          this.setWind(e, def.windup, () => {
            const fx = e.x, fz = e.z, tx = T.head.x - ux * 0.5, tz = T.head.z - uz * 0.5; let t = 0;
            this.setActive(e, 0.5, (dt2) => { t += dt2 / 0.5; e.x = fx + (tx - fx) * t; e.z = fz + (tz - fz) * t; e.jump = Math.sin(Math.min(1, t) * Math.PI) * 1.5; }, () => { e.jump = 0; this.melee(e, 1.5); e.cool = 1.8 + this.rng(); });
          });
        } else this.move(e, -uz, ux, sp * 0.5, dt, 0);
        break;
      }
      case 'ranged': { // Dornenspäher: schießt Giftdornen vom Bogen (Höhe und Abstand wie im Modell)
        this.face(e, T.head.x, T.head.z, dt);
        if (e.cool <= 0 && d < def.range + 2) this.setWind(e, def.windup, () => { const T2 = 1.0, sx = e.x + Math.sin(e.rot) * 0.4, sz = e.z + Math.cos(e.rot) * 0.4, fy = e.y + 0.95, ty = this.H(T.head.x, T.head.z); this.shoot('gift', sx, fy, sz, (T.head.x - sx) / T2, (ty - fy) / T2 + 0.5 * 9.8 * T2, (T.head.z - sz) / T2, { dmg: def.dmg, src: def.name, life: 3 }); e.cool = 2.6 + this.rng() * 1.2; });
        else if (d > 8) this.move(e, ux, uz, sp, dt, 0); else if (d < 4.5) this.move(e, -ux, -uz, sp, dt, 0);
        break;
      }
      case 'flyer': { // Haingeist: kreisen und zustoßen; Körpermitte (hc) zielt auf die Brust des Spielers
        e.ang += dt * 0.8 * slowK;
        const tx = T.head.x + Math.cos(e.ang) * 5, tz = T.head.z + Math.sin(e.ang) * 5, mx = tx - e.x, mz = tz - e.z, ml = Math.hypot(mx, mz);
        if (ml > 0.3) { e.x += mx / ml * Math.min(ml * 2, sp) * dt; e.z += mz / ml * Math.min(ml * 2, sp) * dt; }
        e.rot = Math.atan2(mx, mz); e.mv = 1;
        e.fly += (def.fly + Math.sin(this.time * 2 + e.id) * 0.3 - e.fly) * Math.min(1, dt * 2);
        if (e.cool <= 0 && d < 14) this.setWind(e, def.windup, () => {
          const hy = Math.max(0.1, T.head.y - 0.25 - def.hc - this.H(T.head.x, T.head.z)); let ddx = T.head.x - e.x, ddz = T.head.z - e.z; const dl = Math.hypot(ddx, ddz) || 1; ddx /= dl; ddz /= dl; e.hitOnce = new Set(); const f0 = e.fly;
          const dur = Math.min(1.1, dl / 10 + 0.3); let t = 0;
          // Er trifft, wessen Körper in seiner Bahn liegt (0,85 m quer zur Flugrichtung), prallt davor ab und steigt zurück: Durch den Kopf des Spielers fliegt er nicht (physics hält FLUGABSTAND)
          let prall = 0;
          this.setActive(e, dur, (dt2) => { t += dt2 / dur; if (prall) prall = Math.max(-1, prall - dt2 * 6); const v = prall ? 5 * prall : 10; e.x += ddx * v * dt2; e.z += ddz * v * dt2; e.fly = prall ? e.fly + dt2 * 1.2 : f0 + (hy - f0) * Math.min(1, t * 1.6); e.rot = Math.atan2(ddx, ddz); e.mv = 1;
            for (const p of this.alive()) { const px = p.head.x - e.x, pz = p.head.z - e.z; if (!prall && !e.hitOnce.has(p.id) && Math.hypot(px, pz) < def.radius + FLUGABSTAND + 0.15 && Math.hypot(px * ddz - pz * ddx, p.head.y - 0.25 - e.y - def.hc) < 0.85) { e.hitOnce.add(p.id); prall = -0.2; this.hurtPlayer(p, def.dmg, def.name, { melee: true }); } } }, () => { e.cool = 2.2 + this.rng() * 1.5; });
        });
        break;
      }
      default: if (typeof def.ai === 'function') def.ai(this, e, T, d, ux, uz, dt, sp); // eigene KI einer Ebene
    }
    this.physics(e, dt);
  }

  wander(e, dt, rad) {
    e.wanderT -= dt;
    if (e.wanderT <= 0) { e.wanderT = 3 + this.rng() * 5; const a = this.rng() * 6.28, d = this.rng() * rad; e.wx = e.home.x + Math.cos(a) * d; e.wz = e.home.z + Math.sin(a) * d; e.pause = this.rng() < 0.45 ? e.wanderT : 0; }
    const dx = e.wx - e.x, dz = e.wz - e.z;
    if (!e.pause && Math.hypot(dx, dz) > 0.6) { this.face(e, e.wx, e.wz, dt, 3); this.move(e, dx, dz, e.def.walk, dt, 0); }
    if (e.def.fly) e.fly += (e.def.fly + Math.sin(this.time * 2 + e.id) * 0.3 - e.fly) * Math.min(1, dt * 2);
  }

  // ------------------------------------------------------------ Zauber der Spieler
  // Punkt am Boden entlang der Zielrichtung (optional auf einen Gegner einrastend)
  aimPoint(ox, oy, oz, dx, dy, dz, max, snap = 0) {
    if (snap) { const e = this.findTarget(ox, oy, oz, dx, dy, dz, snap, max + 6); if (e) return [e.x, e.z]; }
    let t = 1; for (; t < max; t += 0.6) if (oy + dy * t < this.H(ox + dx * t, oz + dz * t) + 0.1) break;
    t = Math.min(t, max);
    return [ox + dx * t, oz + dz * t];
  }

  // Zauber ohne Geschoss (Kegel, Ring, Kette, Strahl, Fluch) öffnen Truhen, auf die sie zeigen oder die in ihrem Bereich liegen
  castChests(pid, msg) {
    const S = castStats(msg), [ox, oy, oz] = msg.o, [dx, dy, dz] = msg.d;
    if (!['cone', 'nova', 'pulse', 'chain', 'curse', 'channel'].includes(S.kind)) return;
    for (const c of this.allChests()) {
      if (this.chests[c.id]) continue;
      const cx = c.x - ox, cy = (c.y ?? this.H(c.x, c.z)) + 0.35 - oy, cz = c.z - oz, d = Math.hypot(cx, cy, cz) || 0.01, dot = (cx * dx + cy * dy + cz * dz) / d;
      const hit = S.kind === 'nova' || S.kind === 'pulse' ? Math.hypot(cx, cz) < (S.radius || 4) : S.kind === 'cone' || (S.kind === 'channel' && S.angle) ? d < (S.range || 6) + 0.5 && dot > Math.cos(S.angle || 0.6) : d < (S.range || 24) && Math.acos(Math.min(1, dot)) < Math.max(0.1, 0.7 / d);
      if (hit) this.openChest(c, null, pid);
    }
  }

  onCast(pid, slot, msg) {
    // Kommt über das Netz: Ein einziger kaputter Wert (Handtracking weg, Paket beschädigt) steckte sonst als „keine Zahl“ in Geschossen und Zonen aller Mitspieler
    if (!Object.hasOwn(SPELLS, msg.s) || !punkt(msg.o, 3) || !punkt(msg.d, 3) || msg.to && !punkt(msg.to, 2)) return;
    if (!this.zaubernd) return this.zauber(() => this.onCast(pid, slot, msg));
    this.castChests(pid, msg);
    const S = castStats(msg), K = kraft(this, pid) * (msg.spiegel ? this.spiegelK : 1), spitze = bohrt(this, pid);
    if (K !== 1) for (const k of ['dmg', 'finale']) if (S[k]) S[k] *= K;   // Blutpakt, Machtkreis, Spiegelbild
    if (spitze && S.kind === 'bolt' && !S.radius) S.pierce = (S.pierce || 0) + spitze;
    const sk = this.skill(pid), extra = Math.max(0, Math.min(1.2, +msg.k || 0));   // extra: Zuschläge, die nur der Zaubernde kennt (volles Leben, volles Mana, Rache …)
    if (sk) { if (S.radius && sk.flaeche) S.radius *= 1 + sk.flaeche; if (sk.durch && S.kind === 'bolt' && !S.radius) S.pierce = (S.pierce || 0) + sk.durch; if (S.heal && sk.heil) S.heal *= 1 + sk.heil; }
    const kx = extra + (S.base && sk ? sk.basis : 0); if (kx) for (const k of ['dmg', 'finale']) if (S[k]) S[k] *= 1 + kx;
    const [ox, oy, oz] = msg.o, [dx, dy, dz] = msg.d;
    const el = S.el, c = EL_C[el] ?? 0, cid = msg.cid;
    const o = { slow: S.slow, stun: S.stun, el, cid };
    const hl = Math.hypot(dx, dz) || 1, fx = dx / hl, fz = dz / hl; // Blickrichtung in der Ebene
    // Wer angreift, verliert den Nachtschleier
    const veil = this.buffs[pid];
    if (veil && veil.schleier > this.time && S.buff !== 'schleier' && S.kind !== 'teleport') { veil.schleier = 0; this.io.emit({ t: 'fx', k: 'unbuff', pid, b: 'schleier' }); }
    switch (S.kind) {
      case 'bolt': {
        boltVels(S, dx, dy, dz).forEach(([vx, vy, vz], i) => {
          this.shoot(S.proj, ox, oy, oz, vx, vy, vz, { owner: pid, slot, cid: cid + '_' + i, cast: cid, dmg: S.dmg, c, el, homing: S.homing || 0, pierce: S.pierce || 0, radius: S.radius || 0, split: S.split || 0, slow: S.slow || 0, stun: S.stun || 0, leech: S.leech || 0, life: S.life || 3,
            dot: S.dot, mark: S.mark || 0, vsSlow: S.vsSlow || 0, rebound: S.rebound || 0, burn: S.burn || 0, zap: S.zap, ghost: !!S.ghost, hover: S.hover || 0, boom: S.boom || 0 });
        });
        break;
      }
      case 'cone': this.cone(pid, S, msg, c, o); break;
      case 'eigen': this.io.emit({ t: 'fx', k: 'neu', s: S.id, p: 'cast', x: ox, y: oy, z: oz, d: [dx, dy, dz], pid }); wirke(this, pid, S, msg, c, o); break;
      case 'channel': {
        // Gehaltener Zauber: der Zaubernde schickt alle S.iv Sekunden einen Tick; die Anzahl ist begrenzt
        const key = pid + '|' + cid, ch = this.chan[key] ||= { n: 0, t0: this.time };
        if (ch.n >= Math.round(S.dur / S.iv) || this.time - ch.t0 > S.dur + 0.6) break;
        ch.n++;
        if (S.mode === 'cone') this.cone(pid, S, msg, c, { ...o, dot: S.dot ? { ...S.dot, spread: S.dotSpread || 0 } : null }, true);
        else {
          const first = this.findTarget(ox, oy, oz, dx, dy, dz, 0.14, S.range);
          let end = [r2(ox + dx * S.range), r2(oy + dy * S.range), r2(oz + dz * S.range)], end2;
          if (!first) { let t = 1; for (; t < S.range; t += 0.8) if (oy + dy * t < this.H(ox + dx * t, oz + dz * t)) break; end = [r2(ox + dx * t), r2(oy + dy * t), r2(oz + dz * t)]; }
          else {
            end = [r2(first.x), r2(first.y + first.def.hc), r2(first.z)];
            const second = S.fork ? this.nearestEnemy(first.x, first.z, 8, first) : null;
            if (second) { end2 = [r2(second.x), r2(second.y + second.def.hc), r2(second.z)]; this.damage(second, S.dmg, pid, c, o); }
            this.damage(first, S.dmg, pid, c, o);
          }
          this.io.emit({ t: 'fx', k: 'ray', a: msg.o, b: end, b2: end2, pid, n: ch.n, s: S.id, m: msg.spiegel });
        }
        break;
      }
      case 'chain': {
        const first = this.findTarget(ox, oy, oz, dx, dy, dz, 0.45, S.range);
        const pts = [[r2(ox), r2(oy), r2(oz)]];
        if (!first) pts.push([r2(ox + dx * 12), r2(oy + dy * 12), r2(oz + dz * 12)]);
        else {
          const hit = [first]; let cur = first;
          while (hit.length < S.jumps) { let best = null, bd = 8; for (const e of this.enemies) { if (e.st === 5 || e.def.ai === 'critter' || hit.includes(e)) continue; const d = Math.hypot(e.x - cur.x, e.z - cur.z); if (d < bd) { bd = d; best = e; } } if (!best) break; hit.push(best); cur = best; }
          let dmg = S.dmg; for (const e of hit) { pts.push([r2(e.x), r2(e.y + e.def.hc), r2(e.z)]); this.damage(e, dmg, pid, c, o); dmg *= 0.8; }
        }
        this.io.emit({ t: 'fx', k: 'bolt', pts, pid, s: S.id });
        break;
      }
      case 'nova': {
        for (const e of this.enemies) { if (e.st === 5) continue; const d = Math.hypot(e.x - ox, e.z - oz); if (d < S.radius + e.def.radius) this.damage(e, S.dmg * (S.shatter ? 1.5 : 1), pid, c, o); }
        for (const p of this.projectiles) if (!p.owner && Math.hypot(p.x - ox, p.z - oz) < S.radius) p.dead = true;
        this.io.emit({ t: 'fx', k: 'nova', x: r2(ox), z: r2(oz), r: S.radius, el, pid, s: S.id });
        break;
      }
      case 'pulse': {
        for (const p of this.alive()) if (Math.hypot(p.head.x - ox, p.head.z - oz) < S.radius) this.io.sendTo(p.id, { t: 'heal', a: Math.round(S.heal) });
        this.io.emit({ t: 'fx', k: 'bloom', x: r2(ox), z: r2(oz), r: S.radius, pid, s: S.id });
        break;
      }
      case 'strike': {
        const [tx, tz] = this.aimPoint(ox, oy, oz, dx, dy, dz, 34, 0.3);
        const hits = [[tx, tz, S.radius, S.dmg, S.delay]];
        for (let i = 0; i < (S.extra || 0); i++) { const a = this.rng() * 6.28, rr = 2.5 + this.rng() * 3; hits.push([tx + Math.cos(a) * rr, tz + Math.sin(a) * rr, S.radius * 0.55, S.dmg * 0.4, S.delay + 0.3 + i * 0.25]); }
        for (const [x, z, r, dmg, delay] of hits) { this.io.emit({ t: 'fx', k: S.fx, x: r2(x), z: r2(z), r, d: delay, s: S.id }); this.later(delay, () => this.explode(x, this.H(x, z) + 0.5, z, r, dmg, pid, c, { ...o, reap: S.reap, soul: S.soul }, null, 0)); }
        break;
      }
      case 'zone': this.addZone(S.zone, ox, oz, S.radius, S.dur, { heal: S.heal, revive: S.revive, by: pid }); break;
      case 'field': {
        // Fläche am Zielort (oder um den Zaubernden), wirkt auf Gegner
        const [tx, tz] = S.self ? [ox, oz] : this.aimPoint(ox, oy, oz, dx, dy, dz, S.range, 0.25);
        const zo = { by: pid, cid, el, edps: S.dmg || undefined, slow: S.slow, root: S.root, respawn: S.respawn, tslow: S.tslow };
        this.addZone(S.zone, tx, tz, S.radius, S.dur, zo);
        // Legendäre Ranken greifen auf Nachbarn außerhalb der Fläche über
        if (S.creep) this.later(0.6, () => { let n = 0; for (const e of this.enemies) { if (n >= S.creep) break; if (e.st === 5 || e.def.ai === 'critter') continue; const d = Math.hypot(e.x - tx, e.z - tz); if (d > S.radius + e.def.radius && d < S.radius + 7) { n++; this.addZone(S.zone, e.x, e.z, 1.6, 2.5, { ...zo, respawn: 0 }); } } });
        break;
      }
      case 'wall': {
        const [tx, tz] = this.aimPoint(ox, oy, oz, dx, dy, dz, S.range, 0.2);
        this.addZone('fwall', tx, tz, S.hl, S.dur, { a: Math.atan2(fx, -fz), hl: S.hl, w: 1.1, by: pid, cid, el, edps: S.dmg, vx: fx * (S.drift || 0), vz: fz * (S.drift || 0) });
        break;
      }
      case 'barrier': {
        let [tx, tz] = this.aimPoint(ox, oy, oz, dx, dy, dz, S.range);
        if (Math.hypot(tx - ox, tz - oz) < 2.2) { tx = ox + fx * 2.2; tz = oz + fz * 2.2; }
        const a = Math.atan2(fx, -fz), ux = Math.cos(a), uz = Math.sin(a);
        const col = this.col.addSeg(tx - ux * S.hl, tz - uz * S.hl, tx + ux * S.hl, tz + uz * S.hl, 0.4, 'eiswall'); this.ice.push(col);
        const zn = this.addZone('eiswall', tx, tz, S.hl, S.dur, { a, hl: S.hl, w: 0.4, by: pid, cid, el, col, burst: S.burst ? S.dmg * 2 : 0 });
        for (const e of this.enemies) if (e.st !== 5 && this.inZone(zn, e.x, e.z, e.def.radius + 1.4)) this.damage(e, S.dmg, pid, c, o);
        break;
      }
      case 'trap': {
        const [tx, tz] = this.aimPoint(ox, oy, oz, dx, dy, dz, S.range), n = S.count || 1;
        for (let i = 0; i < n; i++) { const k = (i - (n - 1) / 2) * 2.8, x = tx - fz * k, z = tz + fx * k; this.addZone('falle', x, z, S.radius, 45, { by: pid, cid, dmg: S.dmg }); }
        break;
      }
      case 'turret': {
        const n = S.count || 1;
        for (let i = 0; i < n; i++) { const k = (i - (n - 1) / 2) * 3.2, pos = { x: ox + fx * 3.6 - fz * k, z: oz + fz * 3.6 + fx * k }; this.col.resolve(pos, 0.3); this.addZone('turm', pos.x, pos.z, 0.5, S.dur, { by: pid, cid, dmg: S.dmg, iv: S.iv, fire: 0.4 + i * 0.25, range: S.range, el: S.el }); }
        break;
      }
      case 'teleport': {
        // Der Zaubernde hat sich selbst versetzt; legendär explodiert am alten Standort ein Abbild
        const to = msg.to || [ox, oz];
        this.io.emit({ t: 'fx', k: 'step', a: [r2(ox), r2(oz)], b: [r2(to[0]), r2(to[1])], pid, decoy: S.decoy ? 0.9 : 0 });
        if (S.decoy) this.later(0.9, () => this.explode(ox, this.H(ox, oz) + 1, oz, S.radius, S.dmg, pid, c, o));
        break;
      }
      case 'curse': {
        const e = this.findTarget(ox, oy, oz, dx, dy, dz, 0.35, S.range);
        if (!e) { this.io.emit({ t: 'fx', k: 'curse', x: r2(ox + dx * 4), y: r2(oy + dy * 4), z: r2(oz + dz * 4), s: S.id }); break; }
        this.curse(e, S.amp, S.dur, !!S.jump, pid, S.id);
        this.damage(e, S.dmg, pid, c, o);
        break;
      }
      case 'buff': {
        const b = this.buffs[pid] ||= {}; b[S.buff] = this.time + S.dur;
        if (S.thorns) b.thorns = S.thorns; else if (S.buff === 'stein') b.thorns = 0; if (S.schutz) b.schutz = S.schutz;
        // Nachtschleier: wer diesen Spieler jagt, verliert ihn
        if (S.buff === 'schleier') for (const e of this.enemies) if (e.target && e.target.id === pid) { e.target = null; e.tgtT = 0; }
        this.io.emit({ t: 'fx', k: 'buff', pid, b: S.buff, d: S.dur, s: S.id });
        break;
      }
    }
    if (this.wesen.length) spiegel(this, pid, slot, msg);
  }

  // Kegel vor dem Zaubernden (Flammenwoge, Windstoß, Sturmfront, Schattenklinge, Drachenatem-Tick)
  cone(pid, S, msg, c, o, tick = false) {
    const [ox, oy, oz] = msg.o, [dx, dy, dz] = msg.d, cosMax = Math.cos(S.angle), hit = [];
    let total = 0;
    for (const e of this.enemies) {
      if (e.st === 5) continue;
      const cx = e.x - ox, cy = e.y + e.def.hc - oy, cz = e.z - oz, d = Math.hypot(cx, cy, cz);
      if (d < S.range + e.def.radius && (d < e.def.radius + 0.6 || (cx * dx + cy * dy + cz * dz) / d > cosMax)) {
        this.damage(e, S.dmg, pid, c, o); total += S.dmg; hit.push(e);
        if (S.knock && !zaeh(e)) { const l = Math.hypot(cx, cz) || 1; e.kx = cx / l * S.knock * 2.2; e.kz = cz / l * S.knock * 2.2; e.stunT = Math.max(e.stunT, 0.5); }
      }
    }
    for (const p of this.projectiles) { if (p.owner) continue; const cx = p.x - ox, cy = p.y - oy, cz = p.z - oz, d = Math.hypot(cx, cy, cz); if (d < S.range && (cx * dx + cy * dy + cz * dz) / d > cosMax) p.dead = true; }
    if (S.leech && total > 0) this.io.sendTo(pid, { t: 'heal', a: Math.round(Math.min(S.leechMax || 99, total * S.leech)) });
    // Legendäre Sturmfront: zieht die Getroffenen danach zusammen
    if (S.pull && hit.length > 1) this.later(0.7, () => {
      const live = hit.filter(e => e.st !== 5 && !zaeh(e)); if (live.length < 2) return;
      let mx = 0, mz = 0; for (const e of live) { mx += e.x; mz += e.z; } mx /= live.length; mz /= live.length;
      for (const e of live) { e.kx = (mx - e.x) * 3.4; e.kz = (mz - e.z) * 3.4; e.stunT = Math.max(e.stunT, 0.6); }
      this.io.emit({ t: 'fx', k: 'pull', x: r2(mx), y: r2(this.H(mx, mz) + 1), z: r2(mz) });
    });
    this.io.emit({ t: 'fx', k: 'cone', o: msg.o, d: msg.d, el: S.el, range: S.range, pid, tick: tick ? 1 : 0, s: S.id, m: msg.spiegel });
  }

  snapshot() {
    return {
      e: this.enemies.filter(e => !e.fern).map(e => [e.id, e.ki, r2(e.x), r2(e.y), r2(e.z), r2(e.rot), Math.max(0, Math.round(e.hp / e.maxHp * 100)), e.st, Math.round(e.wind * 100), (e.mv ? 1 : 0) | (e.slowT > 0 ? 2 : 0) | (e.run ? 4 : 0) | (e.stunT > 0 ? 8 : 0) | (e.curseT > 0 ? 16 : 0) | (e.markT > 0 ? 32 : 0) | (e.rootT > 0 ? 64 : 0) | (e.dots.length ? (e.dots.some(d => d.el === 'feuer') ? 128 : 0) | (e.dots.some(d => d.el === 'natur') ? 256 : 0) : 0) | (e.halt ? 512 : 0) | (e.furchtT > 0 ? 1024 : 0), e.atk || 0]),
      p: this.projectiles.map(p => [p.id, p.ki, r2(p.x), r2(p.y), r2(p.z), r2(p.vx), r2(p.vy), r2(p.vz), p.slot, p.cid || 0]),
      k: this.pickups.map(p => [p.id, p.ki, r2(p.x), r2(p.y), r2(p.z), p.q, p.s]),
      // Laufende Zonen (für später Beitretende und zur Kontrolle): [id, Restzeit, x, z]
      z: this.zones.map(zn => [zn.id, r2(zn.t), r2(zn.x), r2(zn.z)]), ...(this.wesen.length ? { w: this.wesen.map(schnapp) } : {}),
      key: this.hasKey ? 1 : 0, coins: this.coins, kills: this.kills, time: Math.round(this.time), fog: r2(this.fogR), bs: this.bossState === 'dead' ? 2 : this.bossState === 'fight' ? 1 : 0, xp: this.xp,
    };
  }
}
