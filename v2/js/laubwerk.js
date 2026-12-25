// Kronen der Laubbäume und Büsche im Offenen Grasland (assets/laubwerk.glb und laubwerk_mobil.glb, Bausteine LW_<Name>, Quelle tools/laubwerk/):
// weiches Blätterdach mit gemaltem Laub, davor Zweige als echte Form. Stämme, Äste und Blüten bleiben die aus dem Morgenhain-Kit.
// ladeLaub() läuft gleich nach dem Morgenhain und tauscht in MH_<Name>, _mittel und _fern nur das Laub. Fehlt das Kit, bleibt alles beim Alten.
import * as THREE from 'three';
import { lib } from './assets.js';
import { ladeHD } from './hd.js';

export function tauscheLaub() {   // auch nach dem Zusatzkit der Lebendigen Welten (Apfelbaum) noch einmal
  for (const n of Object.keys(lib)) {
    if (!n.startsWith('LW_')) continue; const e = lib['MH_' + n.slice(3)]; if (!e || e.laubneu) continue; e.laubneu = true;
    e.parts = [...e.parts.filter(p => p.mov || !/Leaves/.test(p.mat.name)), ...lib[n].parts]; delete e.luecken; e.box = new THREE.Box3(); for (const p of e.parts) { p.geo.computeBoundingBox(); e.box.union(p.geo.boundingBox); }
  }
}
export async function ladeLaub(loadKit, leicht) { if (await ladeHD(loadKit, 'laubwerk', 'LW', leicht)) tauscheLaub(); }
