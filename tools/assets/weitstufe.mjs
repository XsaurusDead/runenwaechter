// Dritte Fernstufe („weit“, für die leichten Kits ab rund 60 m): zu jedem Baustein, der in der Ferne gezeichnet wird, noch einmal weniger Dreiecke
// auf denselben Ecken. Ergänzt eine vorhandene <kit>_fern.bin (stufen.mjs / fernstufen.mjs) um zwei Werte je Eintrag [.., Anfang, Länge];
// Einträge nur mit Weitstufe (Bausteine mit eigener _fern-Fassung, Waldrand) haben als ersten Anfang -1. Geladen von fernstufen() in mondschloss.js.
//   MESHOPT=… node weitstufe.mjs kit_fern.bin kit.glb [Anteil Fehler Laubanteil]     (Fehler in Metern; nach stufen.mjs und nach jeder Änderung am Kit ausführen)
import fs from 'fs'; import { lies, netzteil, vereinfache } from './glb_lesen.mjs';
const [bin, kit, a = 0.3, f = 0.14, laub = 0.45] = process.argv.slice(2).map((x, i) => i > 1 ? +x : x), G = lies(kit), { J } = G, namen = new Set(J.scenes[0].nodes.map(i => J.nodes[i].name));
const roh = fs.readFileSync(bin), n = roh.readUInt32LE(0), alt = JSON.parse(roh.subarray(4, 4 + n)), I0 = new Uint16Array(new Uint8Array(roh.subarray(4 + n)).buffer), wo = new Map(), kopf = [], daten = []; let ab = 0, vor = 0, nach = 0, zahl = 0;
// Laub und Bretterwerk bestehen aus vielen einzelnen Formen, die der Vereinfacher nicht verbindet: Ecken in Würfeln der Kante w zusammenfassen, bis das Ziel erreicht ist
function klumpen(T, I, ziel, grenze) {
  let best = I; for (let w = grenze * 0.4; w <= grenze * 2.01; w *= 1.12) {
    const M = new Map(), W = new Uint32Array(T.n); for (const v of I) { const k = Math.round(T.P[v * 3] / w) + ',' + Math.round(T.P[v * 3 + 1] / w) + ',' + Math.round(T.P[v * 3 + 2] / w); if (!M.has(k)) M.set(k, v); W[v] = M.get(k); }
    const N = [], da = new Set(); for (let t = 0; t < I.length; t += 3) { const a = W[I[t]], b = W[I[t + 1]], c = W[I[t + 2]]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (da.has(k)) continue; da.add(k); N.push(a, b, c); }
    if (N.length && N.length < best.length) best = N; if (N.length <= ziel * 3) break;
  }
  return best;
}
const lege = (N) => { const o = ab; daten.push(Buffer.from(Uint16Array.from(N).buffer)); ab += N.length; return [o, N.length]; };
for (const e of alt) { const k = e.slice(0, 4); if (e[4] >= 0) k.push(...lege(I0.subarray(e[4], e[4] + e[5])), ...lege(I0.subarray(e[6], e[6] + e[7]))); else continue; wo.set(e[0] + '|' + e[1], k); kopf.push(k); }
for (const top of J.scenes[0].nodes) {
  const name = J.nodes[top].name, kurz = name.replace(/_(mittel|fern|rand)$/, ''); if (/_Wolke_|RoofTower/.test(name)) continue;   // Wolken stehen als große Umrisse am Himmel, Turmdächer sind Landmarken mit dünner Spitze
  if (name === kurz && (namen.has(kurz + '_fern') || namen.has(kurz + '_mittel'))) continue; if (/_mittel$/.test(name) && namen.has(kurz + '_fern')) continue;
  const L = []; (function geh(i) { const q = J.nodes[i]; if (q.mesh !== undefined) for (const p of J.meshes[q.mesh].primitives) L.push({ ...netzteil(G, p), laub: /Leaves|Grass/.test(J.materials[p.material]?.name || '') }); (q.children || []).forEach(geh); })(top);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { P } of L) P.forEach((x, i) => { lo[i % 3] = Math.min(lo[i % 3], x); hi[i % 3] = Math.max(hi[i % 3], x); }); const d = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  L.forEach((T, i) => {
    const e = wo.get(name + '|' + i), I = e ? Uint32Array.from(I0.subarray(...(([, , , , , , o, l]) => [o, o + l])(alt.find(q => q[0] === name && q[1] === i)))) : T.I, z = I.length / 3; if (z < 24 || T.n > 65535) return;
    const g = Math.min(f, 0.015 + 0.025 * d); let N = vereinfache({ ...T, I }, z * a, g, 0.01, 0.01); if (N.length > I.length * 0.6) { const M = klumpen(T, I, z * (T.laub ? laub : a), T.laub ? g * 1.6 * Math.max(1, 0.45 / laub) : g * 0.6); if (M.length < N.length && (T.laub || M.length < I.length * 0.45)) N = M; }
    if (N.length > I.length * 0.8) return; vor += z; nach += N.length / 3; zahl++; if (e) e.push(...lege(N)); else kopf.push([name, i, T.n, T.I.length, -1, 0, -1, 0, ...lege(N)]);
  });
}
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(bin, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten]));
console.log(zahl, 'Teile mit Weitstufe, Dreiecke', Math.round(vor), '→', Math.round(nach), '·', fs.statSync(bin).size, 'Byte');
