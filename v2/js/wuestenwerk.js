// Fundstücke der versunkenen Wüste (Ebene 4): Kakteen, Drachenbaum, Blütenteppich, Steppenroller, gestrandetes Schiff, Riesenhand, Windspiel, Teeplatz und Töpferei
// (assets/wuestenwerk.glb und wuestenwerk_mobil.glb, Bausteine WK_<Name>, Quelle tools/wuestenwerk/).
// ladeWueste() läuft nach dem Zusatzkit assets/lebenswelt/w4: dort heißen die Objekte DG_<Name>. Ihre festen und bewegten Teile werden durch die neuen ersetzt;
// Funken, Teedampf und Schmetterlinge bleiben. Karte, Kollision und Lichter gelten weiter. Fehlt das Kit, bleibt alles beim Alten.
import * as THREE from 'three';
import { lib } from './assets.js';
import { ladeHD, tauscheHD, fuerEbene } from './hd.js';
import { moveMaterial } from './rfmove.js';
import { ersetze, starr } from './wiesenwerk.js';
import { SANDTON } from './duenenglanz.js';
import { nahkorn } from './nahbild.js';

const WIND = [0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0], RAH = [0.14834, 0, 0.98894], REIHE = [0.57346, 0, 0.81923];
const tuch = (weg, hoch, hz, takt, achse = [0.98894, 0, -0.14834]) => [0, ...achse, 0, hz, 0, 0, 1, 1, hoch, 0, weg, takt];   // hängender Stoff: Weg am Saum, Höhe des Tuchs
const oeffnen = (hz, takt) => [0, 0, 1, 0, 0, 0, 0, 0, 0.92, 1.08, 0.6, hz, 0, takt];   // Blütenkränze öffnen und schließen sich
//             Segelbahnen: x, y, z an der Rah, Länge
const BAHNEN = [[0, 3.871, -0.408, 2.3], [-0.005, 3.829, 0.155, 1.75], [-0.010, 3.788, 0.717, 2.55], [-0.015, 3.746, 1.279, 1.35], [-0.020, 3.704, 1.842, 2.05]];
//             Windspiel: Stück, x, y, Ausschlag, Schwingungen je Sekunde
const KLANG = [['Klangrohr', -0.72, 2.205, 0.13963, 0.25], ['Perlenfedern', -0.432, 2.235, 0.19199, 0.33333], ['Splitter', -0.144, 2.245, 0.24435, 0.41667], ['Klangrohr', 0.144, 2.245, 0.13963, 0.25], ['Perlenfedern', 0.432, 2.235, 0.19199, 0.33333], ['Splitter', 0.72, 2.205, 0.24435, 0.41667]];
const BAU = {
  Saguaro: { bleibt: () => false, teile: [['Saguaro'], ['Kolibri', 0.75, 3.55, 0.30, 2.76, 1, starr(-0.5236, [0, 1, 0], 0, 0, 0.16, 0.41667), [0, 3.4, 0]]] },
  Kugelkakteen: { bleibt: () => false, teile: [['Kugelkakteen'], ['Kugelkranz_A', 0, 0.589, 0, 0, 1, oeffnen(0.16667, 0)], ['Kugelkranz_B', 0.46, 0.361, -0.16, 0.8, 1, oeffnen(0.25, 0.3)], ['Kugelkranz_C', -0.42, 0.399, 0.10, 1.7, 1, oeffnen(0.33333, 0.6)], ['Kugelkranz_A', -0.20, 0.304, -0.42, 2.4, 0.56, oeffnen(0.25, 1.2)], ['Kugelkranz_C', -0.26, 0.1615, 0.46, 0.4, 0.5, oeffnen(0.33333, 1.5)]] },
  Feigenkaktus: { bleibt: () => false, teile: [['Feigenkaktus']] },
  Drachenbaum: { bleibt: () => false, teile: [['Drachenbaum'], ['Drachenbaum_Krone', 0, 0, 0, 0, 1, WIND, null, 'wind'], ['Laterne', 0.7643, 2.22, 0.2364, 0.4, 1, starr(0, [0, 0, 1], 0.10472, 0.25)]] },
  Bluetenteppich: { bleibt: (p) => p.mov, teile: [['Bluetenteppich', 0, 0, 0, 0, 1, WIND, null, 'wind']] },
  Steppenroller: { bleibt: () => false, teile: [['Steppenroller']] },
  Wuestenschiff: { bleibt: () => false, teile: [['Wuestenschiff'], ...BAHNEN.map(([x, y, z, l], i) => [`Segelbahn_${i + 1}`, x, y, z, 0, 1, tuch(0.16, l, 0.25 + 0.04 * (i % 3), i * 0.41), null, 'tuch']),
    ['Laterne', 3.803, 1.943, 0.657, 1.2, 0.8, starr(0, [1, 0, 0], 0.13963, 0.25)], ['Moewe', 0.012, 4.545, 1.069, 0, 1, starr(0, [0, 1, 0], 0.15708, 0.41667)]] },
  Riesenhand: { bleibt: (p) => p.mov?.bew === 'funken', teile: [['Riesenhand'], ['Sonnenstein', 0, 2.35, 0.62, 0, 1, starr(1.0472, [0, 1, 0], 0, 0, 0.10, 0.16667), null, 'starr', 'glanz'], ['Reif_A', 0, 2.35, 0.62, 0, 1, starr(-0.5236, [0.144, 0.96, -0.24], 0, 0, 0.10, 0.16667), null, 'starr', 'glanz'], ['Reif_B', 0, 2.35, 0.62, 0, 1, starr(0.7854, [-0.25, 0.94, 0.23], 0, 0, 0.10, 0.16667), null, 'starr', 'glanz']] },
  Windspiel: { bleibt: () => false, teile: [['Windspiel'], ...KLANG.map(([n, x, y, w, hz], i) => [n, x, y, 0.055, i * 0.9, 1, starr(0, REIHE, w, hz, 0, 0, i * 0.17)]), ['Windrad', -0.92, 2.52, 0.12, 0, 1, starr(2.61799, [0, 0, 1])], ['Wimpel', 0.92, 2.43, 0, 0, 1, starr(0, [0, 1, 0], 0.24435, 0.33333)]] },
  Teeplatz: { bleibt: (p) => p.mov?.bew === 'dampf', teile: [['Teeplatz'], ['Sonnensegel', 0, 0, 0, 0, 1, [0, 0, 1, 0, 0, 0, 0, 0, 0.990, 1.010, 5, 0.16667, 0, 0], [0, 2.2, 0]], ['Laterne', 0, 1.86, 0, 0.3, 0.92, starr(0, [0.37139, 0, 0.92848], 0.08727, 0.25)]] },
  Toepferei: { bleibt: () => false, teile: [['Toepferei'], ['Topfscheibe', 0, 0.76, 0, 0, 1, starr(4.71239, [0, 1, 0])]] },
};
let NEU = false; const glanz = new Map();
// Sonnenstein und Splitter der Riesenhand leuchten kräftiger als Laternen und Ofenglut
const glanzstoff = (m) => { if (!glanz.has(m)) { const c = m.clone(); c.name = m.name + '_Glanz'; c.userData = { ...m.userData, shared: true }; if (c.emissiveMap) { c.emissive.setRGB(1, 1, 1); c.emissiveIntensity = 1.5; } glanz.set(m, c); } return glanz.get(m); };
// Sandhügel am Fuß haben die Farbe des Bodens der jeweiligen Stimmung; ihre Ecken liegen in der Bildlage eine Bildhöhe weiter oben (tools/wuestenwerk/sandton.py)
function sandton(m) {
  const nah = m.userData.sippe === 'nahkorn'; if (m.userData.sippe && !nah) return; m.userData.sippe = 'wksand' + nah;
  m.onBeforeCompile = (sh) => { if (nah) nahkorn(sh); sh.uniforms.uSandTon = SANDTON; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSandTon;').replace('#include <color_fragment>', `#include <color_fragment>
#ifdef USE_MAP
  if (vMapUv.y > 1.0) diffuseColor.rgb = uSandTon * vec3(1.0, 0.98, 0.93) * min(0.76, 0.10 + 0.60 * dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)) / 0.40);
#endif`); };
  m.customProgramCacheKey = () => 'wksand' + nah; m.needsUpdate = true;
}
export async function ladeWueste(loadKit, leicht) {
  if (NEU || !lib.DG_Saguaro || !await ladeHD(loadKit, 'wuestenwerk', 'WK', leicht)) return; NEU = true;
  const M = new Set(); for (const n in lib) if (n.startsWith('WK_')) for (const p of lib[n].parts) M.add(p.mat);
  for (const m of M) if (m.emissiveMap) { m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 1.1; }
  ersetze(BAU, 'DG', 'WK', glanzstoff); for (const n in BAU) for (const p of lib['DG_' + n]?.parts || []) p.vorn = p.geo.userData.vorn = true;   // ihre Listen gelten schon ab 12, 28 und 68 m (Brille)
  for (const m of M) sandton(m);   // nach dem Umbau: die bewegten Teile tragen keinen Sand
}
fuerEbene(4, () => tauscheHD('WK', () => null));
