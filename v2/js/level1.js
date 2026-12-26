// Ebene 1 – Offenes Grasland: Ablauf (Schlüssel-Boss im Lager, Tor bei der Turmruine, Schrein-Prüfung, Hinterhalte) und Anbindung an das Spiel.
import { ladeHausrat } from './mondschloss.js';
import { ladeArena } from './arenen.js';
import { ladeMorgenhain } from './morgenhain.js';
import { ladeHoehle } from './hoehle.js';
import { HOEHLENBOSSE, HOEHLENLOOKS, hoehlenfigur } from './hoehlenbosse.js';
import { ladeDorf } from './dorf.js';
import { kitHD } from './hd.js';
import { makeLayout1 } from './layout1.js';
import { buildWorld1 } from './world1.js';
import { disposeGroup, figurStufen, lib } from './assets.js';
import { ladeHimmel, bilderFuer } from './himmel.js';
import { ladeWasser, ladeWasserleben } from './wasser.js';
import { registerFx, registerLooks } from './view.js';
import { wuchtAnmelden } from './wucht.js';
import { registerEnemies } from './sim.js';
import { MINI, MINI_LOOKS, ladeMini, lagerDeko } from './minibosse.js';
import { FAUNA, loadFauna, addFauna } from './fauna.js';
import { ladeLebenswelt, planeWelt, belebe } from './lebenswelt.js';
import { gangart } from './gang.js';

const r2 = (v) => Math.round(v * 100) / 100;

// Ablauf der Ebene. sim ist die Host-Simulation (siehe sim.js), alle Texte gehen als Ereignisse an die Spieler.
export const script1 = {
  start(sim) {
    const L = sim.L;
    const first = sim.rollScroll(), ay = 1.5;   // Höhe über dem Boden: knapp über dem Buch auf dem Ständer
    if (first) sim.spawnPickup('rolle', L.altar.x, ay, L.altar.z, { ...first, still: true });
    else sim.spawnPickup('muenzen', L.altar.x, ay, L.altar.z, { v: Math.round(25 * sim.diff.coins), still: true });
    sim.io.emit({ t: 'ann', l: [L.name + (L.variantName ? ' · ' + L.variantName : ''), { t: 'Finde den Schlüssel zum Portaltor', c: '#ffe2a0' }, { t: 'Der Waldriese bewacht ihn in seinem Lager – folge der Rauchsäule', c: '#d8cce8' }], d: 7 });
  },

  update(sim, dt, players) {
    const L = sim.L;
    // Der Boss erscheint allein, sobald jemand in die Nähe des Lagers kommt
    if (!sim.boss && players.some(p => Math.hypot(p.head.x - L.camp.x, p.head.z - L.camp.z) < 60)) {
      sim.boss = sim.spawn(L.boss.key, L.boss.x, L.boss.z, { camp: 'boss', home: { x: L.camp.x, z: L.camp.z } });
    }
    this.roam(sim, dt, players);
    // Hinterhalte: Gegner brechen aus den Büschen am Weg hervor, sobald jemand vorbeikommt
    for (const a of L.ambush || []) {
      if (sim.camps[a.id] || sim.bosskampf(a.x, a.z)) continue;
      const pl = players.find(p => Math.hypot(p.head.x - a.x, p.head.z - a.z) < a.r); if (!pl) continue;
      sim.camps[a.id] = 1;
      sim.scaleMobs(a.mobs).forEach((k, i) => { const ang = i * 2.4 + sim.rng() * 1.5, e = sim.spawn(k, a.x + Math.cos(ang) * 5.5, a.z + Math.sin(ang) * 5.5, { camp: a.id, home: { x: a.x, z: a.z } }); e.st = 1; e.target = pl; e.tgtT = 4; });
      sim.io.emit({ t: 'fx', k: 'howl', x: r2(a.x), z: r2(a.z) }); sim.io.emit({ t: 'ann', l: ['Hinterhalt!'], d: 2 });
    }
    // Schrein der Waldgeister: zwei Wellen bestehen, dann öffnet sich die Schreintruhe
    const Z = L.shrine;
    if (Z) {
      const wave = (mobs) => sim.scaleMobs(mobs).forEach((k, i) => { const ang = i / mobs.length * 6.28 + sim.rng(), e = sim.spawn(k, Z.x + Math.cos(ang) * 6.5, Z.z + Math.sin(ang) * 6.5, { camp: 'schrein', home: { x: Z.x, z: Z.z } }); e.st = 1; e.target = sim.nearest(Z.x, Z.z); e.tgtT = 4; });
      if (!sim.trial && !sim.bosskampf(Z.x, Z.z) && players.some(p => Math.hypot(p.head.x - Z.x, p.head.z - Z.z) < 4.2)) {
        sim.trial = 1; wave(['wasp', 'wasp', 'wasp']);
        sim.io.emit({ t: 'obj', k: 'schrein', st: 1 }); sim.io.emit({ t: 'ann', l: ['Prüfung der Waldgeister', { t: 'Besteht zwei Wellen – dann öffnet sich die Truhe', c: '#ffe2a0' }], d: 4 });
      } else if ((sim.trial === 1 || sim.trial === 2) && !sim.enemies.some(e => e.camp === 'schrein' && e.st !== 5)) {
        if (sim.trial === 1) { sim.trial = 2; sim.later(1.2, () => { wave(['snake', 'snake', 'wolf', 'wolf']); sim.io.emit({ t: 'ann', l: ['Zweite Welle!'], d: 2 }); sim.trial = 2.5; }); }
        else if (sim.trial === 2.5) { sim.trial = 3; sim.io.emit({ t: 'obj', k: 'schrein', st: 2 }); sim.io.emit({ t: 'obj', k: 'unlock', id: L.shrineChest.id }); sim.io.emit({ t: 'ann', l: ['Die Waldgeister sind zufrieden', { t: 'Die Schreintruhe ist entsiegelt', c: '#9aff9a' }], d: 4 }); }
      } else if (sim.trial === 2.5 && !sim.enemies.some(e => e.camp === 'schrein' && e.st !== 5)) { sim.trial = 3; sim.io.emit({ t: 'obj', k: 'schrein', st: 2 }); sim.io.emit({ t: 'obj', k: 'unlock', id: L.shrineChest.id }); sim.io.emit({ t: 'ann', l: ['Die Waldgeister sind zufrieden', { t: 'Die Schreintruhe ist entsiegelt', c: '#9aff9a' }], d: 4 }); }
    }
    // Fangeisen: schnappt einmal zu, verletzt und bremst
    if (L.traps) for (const [ti, t] of L.traps.entries()) { if (t.off) continue; for (const p of sim.alive()) if (Math.hypot(p.head.x - t.x, p.head.z - t.z) < 0.75) { t.off = true; sim.hurtPlayer(p, 14, 'Fangeisen', { slow: 3 }); sim.io.emit({ t: 'obj', k: 'fangeisen', i: ti }); sim.io.emit({ t: 'fx', k: 'thud', x: r2(t.x), z: r2(t.z), r: 0.5 }); sim.io.sendTo(p.id, { t: 'hint', m: 'Ein Fangeisen! Im Wald liegt Eisen im Gras – schau auf den Boden.' }); break; } }
    // Pfeilfalle: Trittplatte im Weg, die Säule daneben schießt kurz danach drei Pfeile quer über den Weg (nach 7 s wieder scharf)
    for (const [ai, a] of (L.arrows || []).entries()) { if ((a.cd || 0) > sim.time) continue; const ac = Math.cos(a.rot), as = Math.sin(a.rot), p = sim.alive().find(q => { const dx = q.head.x - a.x, dz = q.head.z - a.z; return Math.max(Math.abs(dx * ac - dz * as), Math.abs(dx * as + dz * ac)) < 0.8; }); if (!p) continue;   // so groß wie der Rahmen der Platte
      a.cd = sim.time + 7; sim.io.emit({ t: 'fx', k: 'pfeilplatte', i: ai });
      const sy = L.heightAt(a.sx, a.sz) + 1.15;   // gezielt wird auf den, der ausgelöst hat (wer schnell weitergeht, weicht aus)
      for (let k = 0; k < 3; k++) sim.later(0.3 + k * 0.16, () => { const tx = p.head.x + (Math.random() - 0.5) * 0.5, tz = p.head.z + (Math.random() - 0.5) * 0.5, ty = p.head.y - 0.3 + (Math.random() - 0.5) * 0.3, dx = tx - a.sx, dy = ty - sy, dz = tz - a.sz, l = Math.hypot(dx, dy, dz) || 1;
        sim.shoot('pfeil', a.sx + dx / l * 0.75, sy + dy / l * 0.75, a.sz + dz / l * 0.75, dx / l * 22, dy / l * 22, dz / l * 22, { dmg: 9, life: 1.2, src: 'Pfeilfalle' }); }); }   // vor der Säule starten, sonst stößt der Pfeil an ihr ab
    // Wespennest: wer zu nahe kommt, scheucht den Schwarm auf
    for (const [ni, n] of (L.nests || []).entries()) { if (n.off || sim.bosskampf(n.x, n.z)) continue; const p = sim.alive().find(q => Math.hypot(q.head.x - n.x, q.head.z - n.z) < 7); if (!p) continue;
      n.off = true; sim.io.emit({ t: 'obj', k: 'nest', i: ni }); sim.io.emit({ t: 'ann', l: ['Wespen!'], d: 1.5 });
      for (const k of sim.scaleMobs(['wasp', 'wasp', 'wasp'])) { const e = sim.spawn(k, n.x + (Math.random() - 0.5) * 1.5, n.z + (Math.random() - 0.5) * 1.5, {}); e.st = 1; e.target = p; e.tgtT = 6; } }
    // Sumpfloch: zäher Schlamm bremst und zieht etwas Leben
    if (L.bogs) { L.bogT = (L.bogT || 0) - dt; if (L.bogT <= 0) { L.bogT = 0.7; for (const b of L.bogs) for (const p of sim.alive()) if (Math.hypot(p.head.x - b.x, p.head.z - b.z) < b.r) sim.hurtPlayer(p, 2, 'Sumpf', { slow: 1.2 }); } }
    // Hexenring: wer hineintritt, wirbelt Giftsporen auf (Wolke für 4 Sekunden, danach erholt sich der Ring)
    if (L.spores) for (const s of L.spores) { if ((s.cd || 0) > sim.time) continue; const p = sim.alive().find(q => Math.hypot(q.head.x - s.x, q.head.z - s.z) < s.r); if (!p) continue;
      s.cd = sim.time + 16; s.n = (s.n || 0) + 1; sim.io.emit({ t: 'zn', id: -1000 - Math.round(s.x * 7 + s.z * 13) - s.n * 100000, k: 'wolke', x: r2(s.x), z: r2(s.z), r: 3.2, d: 4 }); sim.io.sendTo(p.id, { t: 'hint', m: 'Giftsporen! Raus aus dem Hexenring.' });
      for (let k = 0; k < 4; k++) sim.later(0.5 + k, () => { for (const q of sim.alive()) if (Math.hypot(q.head.x - s.x, q.head.z - s.z) < 3.3) sim.hurtPlayer(q, 4, 'Giftsporen'); }); }
    // Tor: öffnet sich mit dem Schlüssel, wer hindurchgeht, schließt die Ebene ab (lokal: Vorderseite des Tors ist +z)
    for (const pl of players) {
      const [lx, lz] = L.gate.toL(pl.head.x, pl.head.z);
      if (!sim.gateOpen && Math.hypot(lx, lz) < 5.5 && lz > -1) {
        if (sim.hasKey) { sim.gateOpen = true; L.gateDoorCol.off = true; sim.io.emit({ t: 'obj', k: 'gate' }); sim.io.emit({ t: 'ann', l: ['Das Tor öffnet sich …', { t: 'Dahinter schimmert das Portal zum Frostschloss – tretet hindurch', c: '#bfe8ff' }], d: 4 }); }
        else if ((sim.offer[pl.id + 'gate'] || 0) < sim.time) { sim.offer[pl.id + 'gate'] = sim.time + 8; sim.io.sendTo(pl.id, { t: 'hint', m: 'Das Tor ist verschlossen. Den Schlüssel trägt der Waldriese in seinem Lager.' }); }
      }
      if (sim.gateOpen && Math.abs(lx) < 1.9 && lz < -0.9 && lz > -6) sim.finish(true);
    }
  },

  // Gelegentlich streift ein Rudel heran (aus einem Versteck außerhalb der Sicht)
  roam(sim, dt, players) {
    sim.roamT -= dt;
    if (sim.roamT > 0 || !players.length) return;
    sim.roamT = (55 + sim.rng() * 30) / sim.diff.spawn;
    if (sim.bossState === 'fight' || sim.enemies.filter(e => e.st >= 1 && e.st <= 4).length > 2) return;
    const pl = players[Math.floor(sim.rng() * players.length)]; if (sim.bosskampf(pl.head.x, pl.head.z)) return;
    for (let tries = 0; tries < 12; tries++) {
      const a = sim.rng() * 6.28, x = pl.head.x + Math.cos(a) * 30, z = pl.head.z + Math.sin(a) * 30;
      if (Math.hypot(x, z) > sim.L.R - 6 || !sim.col.blocked(pl.head.x, pl.head.z, x, z, 0.3)) continue;
      const kind = sim.scaleMobs(sim.rng() < 0.5 ? ['wolf', 'wolf'] : sim.rng() < 0.5 ? ['spider', 'spider', 'spider'] : ['wasp', 'wasp', 'wasp']);
      for (const k of kind) { const e = sim.spawn(k, x + sim.rng() * 3, z + sim.rng() * 3, {}); e.st = 1; e.target = pl; e.tgtT = 4; }
      sim.io.emit({ t: 'fx', k: 'howl', x: r2(x), z: r2(z) });
      return;
    }
  },

  onBossDead(sim, e, y) {
    sim.spawnPickup('schluessel', e.x, y, e.z, {});
    sim.spawnPickup('trank', e.x, y, e.z, {}); sim.spawnPickup('trank', e.x, y, e.z, {});
    sim.io.emit({ t: 'ann', l: [`${e.def.name} ist besiegt!`, { t: 'Nimm den Schlüssel und öffne das Portaltor bei der hohen Turmruine', c: '#ffe2a0' }], d: 6 });
    sim.io.emit({ t: 'obj', k: 'unlock', id: sim.L.bossChest.id });
  },

  chestLocked(sim, c) {
    if (c.id === sim.L.bossChest.id && sim.bossState !== 'dead') return 'Die Truhe ist versiegelt. Besiege zuerst den Waldriesen.';
    if (c.id === sim.L.shrineChest?.id && sim.trial !== 3) return 'Die Truhe ist versiegelt. Bestehe die Prüfung der Waldgeister (tritt in den Schrein).';
    return null;
  },
};

// ---------------------------------------------------------------- Anbindung (gleiche Form für alle Ebenen, siehe levels.js)
export const meta = { id: 1, ambient: 'wiese' };
export function register() { wuchtAnmelden(registerFx); registerFx('pfeilplatte', (view, ev) => view.world.trapFx?.(ev)); registerEnemies({ keiler: MINI.keiler, sporenkoenig: HOEHLENBOSSE.sporenkoenig }); registerLooks({ keiler: MINI_LOOKS.keiler, sporenkoenig: HOEHLENLOOKS.sporenkoenig }); }   // die übrigen Gegner der Ebene 1 stehen direkt in sim.js und view.js
let LEICHT = false;
const FILES = { spider: 'BrambleSpider', rat: 'SporeDuelist', wasp: 'GroveSpirit', snake: 'ThornScout', wolf: 'BriarWolf', orc: 'ForestGiant', frog: 'frog', stag: 'stag', deer: 'deer', fox: 'fox' };   // Schlüssel in der Simulation -> Modelldatei
export async function load({ loadKit, loadCreature, light }) {
  LEICHT = !!light; let keiler;
  const hd = (k, f) => loadCreature(k, `assets/morgenhain/${f}${light ? '_mobil' : ''}.glb`).catch(() => loadCreature(k, `assets/creatures/${f}.glb`));   // Morgenhain-Fassung, sonst die bisherige
  await Promise.all([ladeMorgenhain(loadKit, light).then(() => kitHD('MH').geladen || lib.RW_Dead ? null : loadKit('assets/windhain.glb')), ladeDorf(loadKit, light), ladeHausrat(loadKit, light), ladeArena(1, loadKit, light), ladeHoehle(1, loadKit, light), ladeWasser(light), ladeHimmel(light, bilderFuer(1)), ladeWasserleben(loadKit, light), loadFauna(1, light), ladeMini(loadCreature, 'keiler', 'morgenhain/ThornBoar', 'wolf', light).then(f => (keiler = f)), ...Object.entries(FILES).map(([k, f]) => hd(k, f))]); keiler(); await ladeLebenswelt(1, { loadKit, light });
  await figurStufen(`assets/morgenhain/figuren${light ? '_mobil' : ''}_fern.bin`, { ...FILES, keiler: 'ThornBoar', ...Object.fromEntries(FAUNA[1].map(id => [id, id])) }, light ? 16 : 30).catch(e => console.warn('Fernstufen der Figuren fehlen', e));
  hoehlenfigur('sporenkoenig'); gangart('wolf', { weit: 1.8 }); gangart('spider', { neu: { Lauf: { schritt: 0.3, dauer: 0.44, hub: 0.16 } } }); gangart('snake', { weit: 1.6, sprung: 0.4 }); gangart('rat', { weit: 2.3 }); gangart('orc', { fest: { Move: 1.336, Lauf: 2.827 } }); gangart('keiler', { weit: 1.7, sprung: 0.3 });
}
export function build(scene, Q, seed) {
  const layout = makeLayout1(seed);
  layout.level = 1; layout.script = script1; layout.reward = 120;
  layout.keyHint = 'Das Portaltor liegt bei der hohen Turmruine';
  layout.fog = { x: layout.camp.x, z: layout.camp.z, r0: 290, r1: 20 };
  // Zieltext für die Zauberliste. s = { key, boss } (Schlüssel vorhanden, Zustand des Bosses)
  layout.goal = (s) => s.key ? 'Ziel: Öffne das Portaltor bei der hohen Turmruine und tritt durch das Portal zum Frostschloss' : 'Ziel: Hol den Schlüssel vom Waldriesen in seinem Lager (Rauchsäule)';
  planeWelt(1, layout);   // Windmühle, Pilzhäuser, Obstgarten … (lebensplan.js)
  const world = buildWorld1(layout, scene, Q); world.fog = scene.fog; world.background = scene.background;
  // Zurücksetzen für einen neuen Run
  world.dispose = () => disposeGroup(world.group);
  const reset0 = world.reset;
  world.reset = () => { for (const c of layout.col.all) if (c.tag === 'gate') c.off = false; for (const t of layout.traps || []) t.off = false; for (const n of layout.nests || []) n.off = false; for (const a of layout.arrows || []) a.cd = 0; for (const sp of layout.spores || []) sp.cd = 0; reset0?.(); world.setGateOpen(false); };
  // Tor offen: jeder Spieler gibt die Torflügel selbst frei (beim Mitspieler läuft keine Simulation, er bekommt nur das Ereignis)
  const setGate0 = world.setGateOpen; world.setGateOpen = (on) => { if (on && layout.gateDoorCol) layout.gateDoorCol.off = true; setGate0(on); };
  lagerDeko(layout, world, LEICHT);
  addFauna(1, layout, world);   // Marienkäfer, Bläulinge, Schwalben, Glühwürmchen
  belebe(1, layout, world);     // Schafe, Hühner, Hasen, Igel, Waldkauz
  return { layout, world };
}
