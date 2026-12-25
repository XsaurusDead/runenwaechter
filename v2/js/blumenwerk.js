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
