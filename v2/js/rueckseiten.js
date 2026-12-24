// Rückseiten: Die Stoffe der Kits sind einseitig. Wo man im Spiel von hinten auf eine Fläche sieht (Kesselwand von innen, Dachkante von unten, Mühlenflügel),
// legt das hier Gegenstücke an: dieselben Dreiecke andersherum, auf eigenen Ecken mit umgedrehter Lichtrichtung. Welche das sind, steht je Kit in
// <kit>_rueck.bin (tools/assets/rueckseiten.mjs), getrennt für die feine Fassung, beide Fernstufen und die Weitstufe. Nach fernstufen() aufrufen.
// Passt eine Liste nicht zum Netz (neu gebautes Kit), bleibt das Netz, wie es ist.
import * as THREE from 'three';
import { lib } from './assets.js';

// Merkmal um die Ecken aus L verlängern; dreh: Vorzeichen umkehren. Ecken liegen auf vollen vier Byte, wie die Grafikkarte sie mag
function laenger(a, L, dreh) {
  const g = a.isInterleavedBufferAttribute, A = g ? a.data.array : a.array, st = g ? a.data.stride : a.itemSize, of = g ? a.offset : 0, s = a.itemSize, n = a.count, b = A.BYTES_PER_ELEMENT, w = Math.ceil(s * b / 4) * 4 / b, F = new A.constructor((n + L.length) * w);
  for (let i = 0; i < n; i++) for (let e = 0; e < s; e++) F[i * w + e] = A[i * st + of + e];
  for (let i = 0; i < L.length; i++) for (let e = 0; e < s; e++) { const v = A[L[i] * st + of + e]; F[(n + i) * w + e] = dreh ? (v === -128 || v === -32768 ? -(v + 1) : -v) : v; }
  return w === s ? new THREE.BufferAttribute(F, s, a.normalized) : new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(F, w), s, 0, a.normalized);
}
function anlegen(geo, S) {
  const n = geo.attributes.position.count, neu = new Int32Array(n).fill(-1), L = []; for (const l of S) if (l) for (const v of l) if (neu[v] < 0) { neu[v] = n + L.length; L.push(v); }
  if (n + L.length > 65535) return; for (const [k, a] of Object.entries(geo.attributes)) geo.setAttribute(k, laenger(a, L, k === 'normal'));
  const dazu = (I, l) => { if (!l) return I; const J = new Uint16Array(I.length + l.length); J.set(I); for (let i = 0, o = I.length; i < l.length; i += 3, o += 3) { J[o] = neu[l[i]]; J[o + 1] = neu[l[i + 2]]; J[o + 2] = neu[l[i + 1]]; } return J; }, u = geo.userData;
  geo.setIndex(new THREE.BufferAttribute(dazu(geo.index.array, S[0]), 1)); if (u.fern) u.fern = [dazu(u.fern[0], S[1]), dazu(u.fern[1], S[2])]; if (u.weit) u.weit = dazu(u.weit, S[3]);
}
export async function rueckseiten(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), I = new Uint16Array(b, 4 + n);
  for (const [name, i, ecken, zahl, ...L] of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))) {
    const U = lib[name]?.luecken, g = U?.includes(i) ? null : lib[name]?.parts[U ? i - U.filter(q => q < i).length : i]?.geo; if (!g || g.attributes.position.count !== ecken || g.index?.count !== zahl) continue;
    anlegen(g, [0, 1, 2, 3].map(k => L[k * 2 + 1] ? I.subarray(L[k * 2], L[k * 2] + L[k * 2 + 1]) : null));
  }
}
