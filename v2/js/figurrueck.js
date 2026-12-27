// Rückseiten für Figuren: Ihre Stoffe sind einseitig. Dünne Teile, die man in der Bewegung von hinten sieht (Säbelklinge, Umhang, Laternendach, offene
// Schulterstücke, Beinschienen, Hufe, Federn), wären dort durchsichtig. Hier bekommen genau diese Dreiecke ein Gegenstück: andersherum, auf eigenen Ecken
// mit umgedrehter Lichtrichtung und denselben Knochengewichten. Welche das sind, steht je Ordner in rueck.bin und rueck_mobil.bin
// (tools/assets/figurrueck.cjs), getrennt für die feine Fassung und die Fernlisten. Passt eine Liste nicht zum Netz, bleibt es, wie es ist.
import * as THREE from 'three';
import { hole } from './packung.js';

// Merkmal um die Ecken aus L verlängern; dreh: Vorzeichen umkehren. Ecken liegen auf vollen vier Byte, wie die Grafikkarte sie mag
export function laenger(a, L, dreh) {
  const g = a.isInterleavedBufferAttribute, A = g ? a.data.array : a.array, st = g ? a.data.stride : a.itemSize, of = g ? a.offset : 0, s = a.itemSize, n = a.count, b = A.BYTES_PER_ELEMENT, w = Math.ceil(s * b / 4) * 4 / b, F = new A.constructor((n + L.length) * w);
  for (let i = 0; i < n; i++) for (let e = 0; e < s; e++) F[i * w + e] = A[i * st + of + e];
  for (let i = 0; i < L.length; i++) for (let e = 0; e < s; e++) { const v = A[L[i] * st + of + e]; F[(n + i) * w + e] = dreh ? (v === -128 || v === -32768 ? -(v + 1) : -v) : v; }
  return w === s ? new THREE.BufferAttribute(F, s, a.normalized) : new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(F, w), s, 0, a.normalized);
}

// Listen eines Ordners: Kopf als JSON [[Datei, Netz, Ecken, Indizes, [Anfang, Zahl] je Liste], …], danach die Nummern der Dreiecke als Abstände (7 Bit je Byte)
const ordner = new Map();
const listen = (url) => {
  if (!ordner.has(url)) ordner.set(url, hole(url).then(b => {
    const n = new DataView(b).getUint32(0, true), D = new Uint8Array(b, 4 + n), M = new Map();
    for (const [datei, netz, ecken, zahl, ...L] of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))) M.set(datei + '|' + netz, { ecken, zahl, L: L.map(([ab, z]) => { const T = new Uint32Array(z); let t = 0; for (let i = 0; i < z; i++) { let v = 0, s = 0, c; do { c = D[ab++]; v |= (c & 127) << s; s += 7; } while (c & 128); T[i] = t += v; } return T; }) });
    return M;
  }).catch(e => { console.warn('Rückseiten der Figuren fehlen:', url, e); return new Map(); }));
  return ordner.get(url);
};
// Dreiecksliste I um die Gegenstücke der Dreiecke T verlängern. Fehlende Ecken kommen hinten ans Netz
function gegen(g, I, T) {
  if (!T?.length) return I; const u = g.userData.rueck, L = []; let n = g.attributes.position.count;
  for (const t of T) for (let e = 0; e < 3; e++) { const v = I[t * 3 + e]; if (!u.neu.has(v)) { u.neu.set(v, n++); L.push(v); } }
  if (L.length) for (const [k, a] of Object.entries(g.attributes)) g.setAttribute(k, laenger(a, L, k === 'normal'));
  const J = new (n > 65535 ? Uint32Array : I.constructor)(I.length + T.length * 3); J.set(I); let o = I.length; for (const t of T) { J[o++] = u.neu.get(I[t * 3]); J[o++] = u.neu.get(I[t * 3 + 2]); J[o++] = u.neu.get(I[t * 3 + 1]); } return J;
}
// Nach dem Laden einer Figur aufrufen, bevor das Netz gebraucht wird. Fernlisten in userData.listen (Magier) kommen gleich mit
export async function figurRueck(scene, url) {
  const [, pfad, datei, mobil] = url.match(/^(.*\/)([^/]+?)(_mobil)?\.glb$/) || []; if (!datei) return; const M = await listen(`${pfad}rueck${mobil || ''}.bin`), netze = []; scene.traverse(o => { if (o.isMesh) netze.push(o); });
  netze.forEach((o, i) => {
    const g = o.geometry, q = M.get(datei + '|' + i); if (!q || g.userData.rueck || !g.index || q.ecken !== g.attributes.position.count || q.zahl !== g.index.count || Object.keys(g.morphAttributes).length) return;
    g.userData.rueck = { neu: new Map(), ecken: q.ecken, zahl: q.zahl, L: q.L }; g.setIndex(new THREE.BufferAttribute(gegen(g, g.index.array, q.L[0]), 1)); if (g.userData.listen) g.userData.listen = g.userData.listen.map((l, k) => gegen(g, l, q.L[k + 1]));
  });
}
// Für die Fernstufe der Gegner und Tiere (assets.js): Maße des Netzes vor den Rückseiten, damit die Fernlisten weiter passen, und die Fernliste mit Gegenstücken
export const rohmass = (g) => g.userData.rueck ? [g.userData.rueck.ecken, g.userData.rueck.zahl] : [g.attributes.position.count, g.index.count];
export const fernRueck = (g, I) => g.userData.rueck ? gegen(g, I, g.userData.rueck.L[1]) : I;
// Weitstufe: Sie hat keine eigene Liste. Ein Dreieck, dessen drei Ecken schon ein Gegenstück haben, liegt auf einem dünnen Teil und bekommt selbst eins
export const weitRueck = (g, I) => { const u = g.userData.rueck; if (!u) return I; const T = []; for (let t = 0; t < I.length; t += 3) if (u.neu.has(I[t]) && u.neu.has(I[t + 1]) && u.neu.has(I[t + 2])) T.push(t / 3); return gegen(g, I, T); };
