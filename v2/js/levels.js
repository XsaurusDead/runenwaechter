// Verzeichnis der Ebenen. Jede Ebene ist ein Modul mit derselben Form:
//   meta      { id, ambient }                Kennzahl und Klangteppich
//   register()                               meldet eigene Gegner, Geschosse und ihr Aussehen an (läuft beim Spielstart, feste Reihenfolge)
//   load(tools)                              lädt Kits und Kreaturen der Ebene nach; tools = { loadKit, loadCreature }
//   build(scene, Q) -> { layout, world }     baut Kollision/Ablauf (layout) und die sichtbare Welt (world), Gruppe zunächst im Szenengraph
// layout: { name, level, R, col, heightAt, start {x,z,yaw}, script, chests, bossChest?, camps?, critters?, fog?, ceil?, reward?, keyHint?, goal(s) }
// world:  { group, fog, background, update(dt, t, camPos, fx), reset?(), onObj?(ev), setGateOpen?(v) }
import * as L1 from './level1.js';
import * as L2 from './level2.js';
import * as L3 from './level3.js';

export const LEVEL_MODS = { 1: L1, 2: L2, 3: L3 };
for (const id of [1, 2, 3]) LEVEL_MODS[id].register?.();
