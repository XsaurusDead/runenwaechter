// Verzeichnis der Ebenen. Jede Ebene ist ein Modul mit derselben Form:
//   meta      { id, ambient, fixed? }        Kennzahl und Klangteppich; fixed = Karte ist immer gleich (kein Seed, wird nur einmal gebaut)
//   register()                               meldet eigene Gegner, Geschosse und ihr Aussehen an (läuft beim Spielstart, feste Reihenfolge)
//   load(tools)                              lädt Kits und Kreaturen der Ebene nach; tools = { loadKit, loadCreature }
//   build(scene, Q, seed) -> { layout, world }  baut Kollision/Ablauf (layout) und die sichtbare Welt (world). Gleicher Seed = gleiche Karte auf jedem Gerät
//                                             (für die Karte nur makeRng(seed) benutzen, nie Math.random). Wird je Run neu gebaut, außer bei meta.fixed.
// layout: { name, level, R, col, heightAt, start {x,z,yaw}, script, chests, bossChest?, camps?, critters?, fog?, ceil?, reward?, keyHint?, goal(s) }
// Optional im layout: groundAt(x, z, y) und colFor(y) für mehrere Stockwerke (y = aktuelle Fußhöhe des Spielers).
// Ereignis { t: 'tp', x, z, y?, yaw? } an einen Spieler setzt ihn um (z. B. zurück an die Kante nach einem Sturz).
// world:  { group, fog, background, update(dt, t, camPos, fx), reset?(), dispose(), onObj?(ev), setGateOpen?(v) }
//         dispose() gibt alles frei, was die Welt selbst erzeugt hat (disposeGroup aus assets.js)
import * as L1 from './level1.js';   // Offenes Grasland
import * as L2 from './level2.js';   // Das Frostschloss
import * as L3 from './level3.js';   // Die verlassene Kohlemine
import * as L4 from './level4.js';   // Die versunkene Wüste (unterirdisch)
import * as L5 from './level5.js';   // Der Höllenschlund

export const LEVEL_MODS = { 1: L1, 2: L2, 3: L3, 4: L4, 5: L5 };
for (const id of [1, 2, 3, 4, 5]) LEVEL_MODS[id].register?.();
