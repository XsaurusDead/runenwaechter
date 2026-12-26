// Kronen der Laubbäume und Büsche im Offenen Grasland (assets/laubwerk.glb und laubwerk_mobil.glb, Bausteine LW_<Name>, Quelle tools/laubwerk/):
// weiches Blätterdach mit gemaltem Laub, davor Zweige als echte Form. Stämme, Äste und Blüten bleiben die aus dem Morgenhain-Kit.
// ladeLaub() läuft gleich nach dem Morgenhain und tauscht in MH_<Name>, _mittel und _fern nur das Laub. Fehlt das Kit, bleibt alles beim Alten.
import * as THREE from 'three';
import { lib, FOLIAGE } from './assets.js';
import { ladeHD, blattstoff } from './hd.js';

export function tauscheLaub() {   // auch nach dem Zusatzkit der Lebendigen Welten (Apfelbaum) noch einmal
  for (const n of Object.keys(lib)) {
    if (!n.startsWith('LW_')) continue; const e = lib['MH_' + n.slice(3)]; if (!e || e.laubneu) continue; e.laubneu = true;
    e.parts = [...e.parts.filter(p => p.mov || !/Leaves/.test(p.mat.name)), ...lib[n].parts]; delete e.luecken; e.box = new THREE.Box3(); for (const p of e.parts) { p.geo.computeBoundingBox(); e.box.union(p.geo.boundingBox); }
  }
}
export async function ladeLaub(loadKit, leicht) { if (await ladeHD(loadKit, 'laubwerk', 'LW', leicht)) tauscheLaub(); }
// Kronen der neuen Morgenbauten (stage1_neu): Riesenbaum, Baumhaus und Ausguckbaum bringen nur Stamm und Äste mit. Ihr Laub sind verschobene Kopien der
// Eichenkrone, in einem Netz je Baustein: nah die Mitte in voller Feinheit und die übrigen Büschel in der mittleren, fern alle in der Fernfassung.
const KRONEN = {   // je Büschel: x, y (Mitte), z, Maßstab
  Riesenbaum: [[0, 15.4, 0, 1.30], [4.2, 12.5, 2.2, .98], [-4.0, 12.7, 2.5, .98], [-3.5, 12.4, -3.2, .98], [3.4, 12.9, -3.4, .98], [.2, 13.2, 4.2, .74], [-.2, 13.4, -4.6, .74], [4.4, 8.5, 3.4, .30]],
  Baumhaus: [[1.9, 11.7, -1.0, .86], [4.6, 10.2, .9, .62], [-1.1, 10.4, -3.8, .60], [-1.1, 10.9, 1.3, .58]],
  Ausguckbaum: [[.1, 11.9, 0, .84], [2.9, 10.6, 1.2, .58], [-2.8, 10.4, -1.6, .60], [-1.0, 10.8, 2.6, .56]],
};
const MITTE = 5.7;   // Höhe der Kronenmitte der Eiche
function buschen(liste, wahl) {   // Kopien mit eigener Lage zu einem Netz, Listen für weit und Horizont wandern mit
  const P = [], N = [], I = [], L = { weit: [], horizont: [] }, rest = {}, v = new THREE.Vector3(), n = new THREE.Matrix3(), m = new THREE.Matrix4(); let ab = 0; const vorn = wahl(0), extra = Object.keys(vorn.attributes).filter(k => k !== 'position' && k !== 'normal'), alle = liste.map((_, i) => wahl(i));
  liste.forEach(([x, y, z, s], i) => {
    const g = alle[i], A = g.attributes, zahl = A.position.count; m.makeRotationY(i * 2.4).scale(v.set(s, s, s)).setPosition(x, y - MITTE * s, z); n.getNormalMatrix(m);
    for (let k = 0; k < zahl; k++) { v.fromBufferAttribute(A.position, k).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, k).applyMatrix3(n).normalize(); N.push(v.x, v.y, v.z); }
    for (const q of g.index.array) I.push(q + ab); for (const q of ['weit', 'horizont']) for (const e of g.userData[q] || g.userData.weit || g.index.array) L[q].push(e + ab); ab += zahl;
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  for (const k of extra) { const a = vorn.attributes[k], F = new Float32Array(ab * a.itemSize); let o = 0; for (const q of alle) { const b = q.attributes[k]; for (let j = 0; j < b.count; j++) for (let c = 0; c < a.itemSize; c++) F[o++] = b.getComponent(j, c); } g.setAttribute(k, new THREE.BufferAttribute(F, a.itemSize)); }
  g.setIndex(new THREE.BufferAttribute(ab < 65536 ? new Uint16Array(I) : new Uint32Array(I), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.shared = true;
  if (ab < 65536 && alle.every(q => q.userData.weit)) { g.userData.weit = Uint16Array.from(L.weit); g.userData.horizont = Uint16Array.from(L.horizont); } return g;
}
// Diese drei Bäume stehen fest und nicht im wiegenden Netz, das sonst das Herbstlaub färbt: ihre Kronen bekommen denselben Stoff mit eigener Färbung (Orange bis Gold)
const BUNT = new Map();
function kronenstoff(mat) {
  if (BUNT.has(mat)) return BUNT.get(mat); blattstoff(mat); const m = mat.clone(), vor = mat.onBeforeCompile; m.userData = { ...mat.userData, shared: true };   // schon als Blattstoff vermerkt, hd.js lässt ihn dann in Ruhe
  m.onBeforeCompile = (sh, r) => { vor.call(m, sh, r); sh.uniforms.uBunt = FOLIAGE; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBunt;').replace('#include <color_fragment>', `#include <color_fragment>
    if (uBunt > 0.001) { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.3, 0.55, 0.15)); diffuseColor.rgb = mix(c, vec3(0.95, 0.47, 0.11) * (0.55 + l * 1.4), clamp((c.g - max(c.r, c.b)) * 4.0, 0.0, 1.0) * uBunt); }`); };
  m.customProgramCacheKey = () => 'kronebunt'; BUNT.set(mat, m); return m;
}
export function kronen() {
  const nah = lib.LW_Oak?.parts[0], mitte = lib.LW_Oak_mittel?.parts[0] || nah, fern = lib.LW_Oak_fern?.parts[0] || mitte; if (!nah) return;
  const an = (e, geo) => { if (!e || e.krone) return; e.krone = true; e.parts = [...e.parts, { ...nah, mat: kronenstoff(nah.mat), geo }]; e.box = e.box.clone().union(geo.boundingBox); };
  for (const [name, L] of Object.entries(KRONEN)) { const e = lib['MH_' + name]; if (!e || e.krone) continue; an(e, buschen(L, (i) => (i ? mitte : nah).geo)); an(lib['MH_' + name + '_mittel'], buschen(L, () => mitte.geo)); an(lib['MH_' + name + '_fern'], buschen(L, () => fern.geo)); }
}
