// Ebene 1 – Offenes Grasland: Ablauf (Schlüssel-Boss im Lager, Tor bei der Turmruine) und Anbindung an das Spiel.
import { makeLayout1 } from './layout1.js';
import { buildWorld1 } from './world1.js';
import { disposeGroup } from './assets.js';

const r2 = (v) => Math.round(v * 100) / 100;

// Ablauf der Ebene. sim ist die Host-Simulation (siehe sim.js), alle Texte gehen als Ereignisse an die Spieler.
export const script1 = {
  start(sim) {
    const L = sim.L;
    const first = sim.rollScroll(1);
    if (first) sim.spawnPickup('rolle', L.altar.x, 1.25, L.altar.z, { ...first, still: true });
    else sim.spawnPickup('muenzen', L.altar.x, 1.25, L.altar.z, { v: Math.round(25 * sim.diff.coins), still: true });
    sim.io.emit({ t: 'ann', l: [L.name, { t: 'Finde den Schlüssel zum Dungeon-Tor', c: '#ffe2a0' }, { t: 'Der Waldriese bewacht ihn im Lager im Nordosten (Rauchsäule)', c: '#d8cce8' }], d: 7 });
  },

  update(sim, dt, players) {
    const L = sim.L;
    // Der Boss erscheint mit seinen Wachen, sobald jemand in die Nähe des Lagers kommt
    if (!sim.boss && players.some(p => Math.hypot(p.head.x - L.camp.x, p.head.z - L.camp.z) < 60)) {
      sim.boss = sim.spawn(L.boss.key, L.boss.x, L.boss.z, { camp: 'boss', home: { x: L.camp.x, z: L.camp.z } });
      sim.scaleMobs(L.boss.guards).forEach((k, i) => sim.spawn(k, L.camp.x - 5 + i * 9, L.camp.z + 5, { camp: 'boss', home: { x: L.camp.x, z: L.camp.z } }));
    }
    this.roam(sim, dt, players);
    // Tor: öffnet sich mit dem Schlüssel, wer hindurchgeht, schließt die Ebene ab
    for (const pl of players) {
      const dg = Math.hypot(pl.head.x - L.gate.x, pl.head.z - L.gate.z);
      if (!sim.gateOpen && dg < 5.5) {
        if (sim.hasKey) { sim.gateOpen = true; L.gateDoorCol.off = true; sim.io.emit({ t: 'obj', k: 'gate' }); sim.io.emit({ t: 'ann', l: ['Das Tor öffnet sich …', { t: 'Tretet ein', c: '#d8c0ff' }], d: 4 }); }
        else if ((sim.offer[pl.id + 'gate'] || 0) < sim.time) { sim.offer[pl.id + 'gate'] = sim.time + 8; sim.io.sendTo(pl.id, { t: 'hint', m: 'Das Tor ist verschlossen. Den Schlüssel trägt der Waldriese im Lager.' }); }
      }
      if (sim.gateOpen && Math.abs(pl.head.x - L.gate.x) < 1.9 && pl.head.z < L.gate.z - 0.9) sim.finish(true);
    }
  },

  // Gelegentlich streift ein Rudel heran (aus einem Versteck außerhalb der Sicht)
  roam(sim, dt, players) {
    sim.roamT -= dt;
    if (sim.roamT > 0 || !players.length) return;
    sim.roamT = (55 + sim.rng() * 30) / sim.diff.spawn;
    if (sim.bossState === 'fight' || sim.enemies.filter(e => e.st >= 1 && e.st <= 4).length > 2) return;
    const pl = players[Math.floor(sim.rng() * players.length)];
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
    sim.io.emit({ t: 'ann', l: [`${e.def.name} ist besiegt!`, { t: 'Nimm den Schlüssel und öffne das Dungeon-Tor im Norden', c: '#ffe2a0' }], d: 6 });
    sim.io.emit({ t: 'obj', k: 'unlock', id: sim.L.bossChest.id });
  },

  chestLocked(sim, c) { return c.id === sim.L.bossChest.id && sim.bossState !== 'dead' ? 'Die Truhe ist versiegelt. Besiege zuerst den Waldriesen.' : null; },
};

// ---------------------------------------------------------------- Anbindung (gleiche Form für alle Ebenen, siehe levels.js)
export const meta = { id: 1, ambient: 'wiese' };
export function register() { /* Gegner und Aussehen der Ebene 1 stehen noch direkt in sim.js und view.js */ }
export async function load() { /* Kit und Kreaturen der Ebene 1 lädt main.js schon beim Start (das Schloss nutzt dieselben Möbel) */ }
export function build(scene, Q, seed) {
  const layout = makeLayout1(seed);
  layout.level = 1; layout.script = script1; layout.reward = 120;
  layout.keyHint = 'Das Dungeon-Tor liegt im Norden bei der Turmruine';
  layout.fog = { x: layout.camp.x, z: layout.camp.z, r0: 205, r1: 20 };
  // Zieltext für die Zauberliste. s = { key, boss } (Schlüssel vorhanden, Zustand des Bosses)
  layout.goal = (s) => s.key ? 'Ziel: Bring den Schlüssel zum Dungeon-Tor im Norden (Turmruine)' : 'Ziel: Hol den Schlüssel vom Waldriesen im Lager im Nordosten (Rauchsäule)';
  const world = buildWorld1(layout, scene, Q); world.fog = scene.fog; world.background = scene.background;
  // Zurücksetzen für einen neuen Run
  world.dispose = () => disposeGroup(world.group);
  world.reset = () => { for (const c of layout.col.all) if (c.tag === 'gate') c.off = false; world.setGateOpen(false); };
  return { layout, world };
}
