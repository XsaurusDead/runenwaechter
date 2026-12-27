// Blumen, Klee, Farne und Blattpflanzen im Offenen Grasland (assets/blumenwerk.glb und blumenwerk_mobil.glb, Bausteine BL_<Name>, Quelle tools/blumenwerk/).
// tauscheBlumen() tritt mit <Name>, _mittel und _fern an die Stelle von MH_<Name>; was sich dort bewegt (Falter, fliegende Schirmchen), bleibt.
// Fehlt das Kit, bleibt alles beim Alten.
import * as THREE from 'three';
import { lib } from './assets.js';
import { ladeHD } from './hd.js';

export function tauscheBlumen() {   // auch nach dem Zusatzkit der Lebendigen Welten (Pusteblumen, Lavendel) noch einmal
  for (const n of Object.keys(lib)) {
    if (!n.startsWith('BL_')) continue; const ziel = 'MH_' + n.slice(3), alt = lib[ziel]; if (alt?.blumneu || !lib[ziel.replace(/_(mittel|fern)$/, '')]) continue;
    const parts = [...lib[n].parts, ...(alt?.parts || []).filter(p => p.mov)], box = new THREE.Box3(); for (const p of parts) { if (!p.geo.boundingBox) p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
    lib[ziel] = { ...lib[n], parts, box, blumneu: true };
  }
}
export async function ladeBlumen(loadKit, leicht) { if (await ladeHD(loadKit, 'blumenwerk', 'BL', leicht)) tauscheBlumen(); }

// Ab welcher Entfernung (m) die mittlere und die ferne Fassung einer Kleinpflanze in der Brille aussieht wie die volle: [mittel, fern]. Im Bildvergleich bei 25 Bildpunkten je Grad
// festgelegt (26.12.2026). Rittersporn (Flower_4) und Klee verlieren früh Blüten, die ferne Form der meisten Blumen ist nur eine Kugel: sie kommt dort nie
const NIE = 1e9, WEITEN = [[/Flower_2/, 12, NIE], [/Flower_4|Lupin/, 40, NIE], [/Clover/, 28, NIE], [/Flower_6/, 14, NIE], [/Lavendel/, 18, NIE], [/Pusteblumen/, 15, NIE], [/Amanita/, 14, NIE], [/Fern/, 24, 44], [/Poppy/, 12, 28],
  [/Flax|Star/, 14, NIE], [/Pebble/, 13, 36], [/Mushroom_Common/, 9, 16], [/Mushroom/, 9, NIE], [/Plant_[156]/, 32, NIE], [/Plant_[23]/, 25, 45], [/Plant_7/, 14, 36], [/Kiesel/, 10, 24], [/Wuestenbusch|Bluetenteppich/, 10, NIE], [/Wheat|Halme|Reed/, NIE, NIE]];
export const kleinstufen = (leicht) => (n) => { const w = WEITEN.find(q => q[0].test(n)) || [0, 18, NIE], k = leicht ? 1 : 1.6; return [w[1] * k, w[2] * k]; };
