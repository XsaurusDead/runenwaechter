// Bauten der Ebenen: Schloss, Häuser, Türme und Klippen aus tools/bauten (assets/bauten/<Gruppe>.glb). Jede Gruppe hat ein gemeinsames Bild für Farbe,
// Relief und Leuchten und dazu weiche Schatten in den Ecken. Der Stoff trennt das Leuchten in warm (Fenster, Laternen) und kalt (Eis, Runen); die
// Stimmung der Karte bestimmt, wie stark beides scheint (lichtstimmung), nachts flackert es hinter den Scheiben.
import * as THREE from 'three';
import { lib } from './assets.js';
import { RFT } from './rfmove.js';
import { fernstufen, horizont } from './mondschloss.js';
import { ladeNahbild, nahkorn } from './nahbild.js';

const DA = {};   // Gruppe -> Stoffe
const WARM = { value: new THREE.Vector3(0.5, 0.5, 0.5) }, KALT = { value: new THREE.Vector3(0.6, 0.6, 0.6) }, FLACKER = { value: 0 }, MOND = { value: new THREE.Vector3(0, 0, 0) }, GRUND = { value: new THREE.Vector3(0, 0, 0) };
export const bautenDa = (g) => !!DA[g];
// warm, kalt: Stärke; ton: Farbe, in die warme Fenster kippen (Finsternis), flackern 0..1; mond: Streulicht von Mond und Schnee auf dem Mauerwerk (nur dunkle Karten); grund: Ton, den fast schwarze Stellen mindestens haben (Eisen der Festung in Ebene 5), mit gehämmerter Struktur
export function lichtstimmung({ warm = 0.5, kalt = 0.6, ton = null, flackern = 0, mond = null, grund = null }) {
  if (ton) WARM.value.set(...ton).multiplyScalar(warm); else WARM.value.setScalar(warm); KALT.value.setScalar(kalt); FLACKER.value = flackern; mond ? MOND.value.set(...mond) : MOND.value.setScalar(0); grund ? GRUND.value.set(...grund) : GRUND.value.setScalar(0);
}
function stoff(m, g) {
  m.emissive.set(0xffffff); m.emissiveIntensity = 1; m.userData.shared = true; m.userData.bau = g;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uWarm: WARM, uKalt: KALT, uFlack: FLACKER, uMond: MOND, uGrund: GRUND, uZeit: RFT });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBauW;').replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\nvBauW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\nvBauW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBauW; uniform vec3 uWarm, uKalt, uMond, uGrund; uniform float uFlack, uZeit; float bauH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); } float bauN(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(bauH(i), bauH(i + vec3(1, 0, 0)), f.x), mix(bauH(i + vec3(0, 1, 0)), bauH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(bauH(i + vec3(0, 0, 1)), bauH(i + vec3(1, 0, 1)), f.x), mix(bauH(i + vec3(0, 1, 1)), bauH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float bauDk = uGrund.r > 0.0 ? 1.0 - smoothstep(0.004, 0.06, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))) : 0.0;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (bauDk > 0.0) { vec3 q = vBauW * 8.0, h = vec3(0.8 * q.x + 0.6 * q.z, q.y, 0.8 * q.z - 0.6 * q.x); h = 2.3 * vec3(h.x, 0.8 * h.y + 0.6 * h.z, 0.8 * h.z - 0.6 * h.y); float n = 0.55 * bauN(q) + 0.45 * bauN(h), schatten = 1.0;
          #if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
            schatten = mix(0.55, 1.0, vColor.g);
          #endif
          diffuseColor.rgb += uGrund * bauDk * schatten * (0.55 + 0.9 * n); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float hell = max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b)), w = smoothstep(-0.05, 0.30, (totalEmissiveRadiance.r - totalEmissiveRadiance.b) / max(hell, 1e-3));
          float fl = 1.0 - uFlack * (0.10 + 0.10 * sin(uZeit * 2.3 + vBauW.x * 0.61 + vBauW.y * 0.37 + vBauW.z * 0.53) * sin(uZeit * 5.1 + vBauW.x * 0.23 - vBauW.z * 0.31));
          vec3 warm = mix(totalEmissiveRadiance, vec3(hell), step(uWarm.r, uWarm.b - 0.001)) * uWarm * fl; totalEmissiveRadiance = mix(totalEmissiveRadiance * uKalt, warm, w) + diffuseColor.rgb * uMond; }`);
    nahkorn(s, 'vBauW');
  };
  m.customProgramCacheKey = () => 'bauten'; m.needsUpdate = true;
}
// gruppen: Namen der Kits, z. B. ['b2', 'b2d']; praefix: Anfang der Bausteinnamen darin
export async function ladeBauten(gruppen, praefix, loadKit, leicht) {
  await ladeNahbild(leicht); await Promise.all(gruppen.map(async g => {
    if (DA[g]) return; const vor = new Set(Object.values(lib)), u = `assets/bauten/${g}`;
    try { await loadKit(`${u}${leicht ? '_mobil' : ''}.glb`); } catch (e) { console.warn('Bauten fehlen:', g, e); return; }
    const S = new Set(); for (const [n, e] of Object.entries(lib)) if (n.startsWith(praefix) && !vor.has(e)) for (const p of e.parts) if (p.mat.name.replace('_vc', '') === g) S.add(p.mat); for (const m of S) stoff(m, g);
    await fernstufen(`${u}_fern.bin`).catch(e => console.warn('Fernstufen der Bauten fehlen, alles bleibt fein:', g, e));
    if (leicht) await horizont(`${u}_horizont.bin`).catch(e => console.warn('Horizontstufe der Bauten fehlt:', g, e)); DA[g] = [...S];
  }));
}
