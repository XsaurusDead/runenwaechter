import * as THREE from 'three';
import { weltbilder } from './assets.js';

// Nahbild: Aus einem Meter Abstand sind selbst feine Bildtafeln verwaschen. Ein kleines Kachelbild mit Poren und Körnung (assets/nahkorn.webp, Quelle
// stages/82) legt sich bis 4,5 m Abstand über Mauern, Putz, Stein und Holz: Rot und Grün kippen die Lichtrichtung, Blau ist die Helligkeit. Kräftige Farben (Gold, Tuch) bekommen weniger.
// W: Name der Weltlage im Shader, falls der Stoff schon eine hat; stark: 0 bis 1. Weiter weg kostet es nur einen Vergleich
// PC: nur die Bauten (bauten.js), der Rest hat dort größere Bilder und eigenes Relief. brille: alles
export const NAH = { value: null, brille: false }; let laden = null;
export const ladeNahbild = (leicht) => (NAH.brille ||= !!leicht, laden ||= new Promise(ok => new THREE.TextureLoader().load('assets/nahkorn.webp', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 2; t.userData.shared = true; weltbilder.add(t); NAH.value = t; ok(); }, undefined, () => { console.warn('Nahbild fehlt, Wände bleiben aus der Nähe glatter'); ok(); })));
export function nahkorn(sh, W = '', stark = 1) {
  if (!NAH.value) return; sh.uniforms.uNah = NAH; const P = W || 'vNahW';
  if (!W) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNahW;').replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\nvNahW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\nvNahW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNah;' + (W ? '' : ' varying vec3 vNahW;')).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { float nw = length(vViewPosition); if (nw < 4.5) { vec3 nn = abs(cross(dFdx(${P}), dFdy(${P}))); bool oben = nn.y > max(nn.x, nn.z), seite = nn.x > nn.z; vec3 nk = texture2D(uNah, (oben ? ${P}.xz : seite ? ${P}.zy : ${P}.xy) * 1.35).rgb;
    float hoch = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), nz = ${stark.toFixed(2)} * (1.0 - smoothstep(1.4, 4.5, nw)) * (1.0 - 0.6 * (hoch - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / max(hoch, 1e-3)) * (1.0 - 0.5 * smoothstep(0.55, 0.9, hoch)); vec2 nd = (nk.rg * 2.0 - 1.0) * nz;
    diffuseColor.rgb *= 1.0 + (nk.b * 1.9 - 1.0) * nz; normal = normalize(normal + (viewMatrix * vec4(oben ? vec3(nd.x, 0.0, nd.y) : seite ? vec3(0.0, nd.y, nd.x) : vec3(nd, 0.0), 0.0)).xyz); } }`);
}
// Für Stoffe ohne eigenen Shader. Die Sippe erlaubt weiter das Zusammenlegen gleicher Stoffe (assets.js); bewegte Teile (rfmove) bleiben ohne, sonst wanderte die Körnung über sie
export function nahstoff(m) {
  if (!NAH.value || !m.isMeshLambertMaterial || !m.map || m.transparent || m.alphaTest > 0 || m.userData.sippe || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return;
  if (/Laub|Leaves|Grass|Gras|Bluete|Bark|Licht|Glut|Glueh|Flamme|Feuer|Eis|Aqua|Lila|Gruen|Glas|Wasser|Farbstoff/i.test(m.name)) return;
  m.userData.sippe = 'nahkorn'; m.onBeforeCompile = function (sh) { if (!this?.userData?.rfmove) nahkorn(sh); }; m.customProgramCacheKey = () => 'nahkorn'; m.needsUpdate = true;
}
// Bausätze mit Stein, Putz und Holz (hd.js): Dorf, Grasland, Wiese, Frost, Mine, Wüste, Höllenschlund
const KITS = new Set(['NH', 'MH', 'WS', 'RK', 'FN', 'EH', 'GW', 'DG', 'WK', 'GT', 'HG']);
export async function nahkit(pfx, lib) { if (!KITS.has(pfx)) return; await ladeNahbild(true); for (const n in lib) if (n.startsWith(pfx + '_')) for (const p of lib[n].parts) nahstoff(p.mat); }
