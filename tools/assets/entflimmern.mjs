// Deckungsgleiche Flächen in den Bausteinen selbst (zwei Schichten in derselben Ebene, gleiche Blickrichtung) flimmern auf der Brille: mal gewinnt die eine, mal die andere.
// Dieses Werkzeug sucht sie je Baustein und schreibt auf, welche Ecken um einige Millimeter nach außen rücken (immer das kleinere der beiden Stücke, bei Gleichstand das spätere).
// v2/js/assets.js (loadKit) wendet die Liste beim Laden an, vor den Rückseiten und Fernstufen; passt die Eckenzahl nicht mehr, bleibt das Teil unverändert.
//   MESHOPT=… node entflimmern.mjs v2/assets ziel.bin kit.glb…     (Pfade der Kits ab v2/assets) · DAZU=alt.bin übernimmt die anderen Kits aus einer vorhandenen Liste
import fs from 'fs'; import { packe, lesen } from './packen.mjs'; import { lies, netzteil } from './glb_lesen.mjs';
const [wurzel, ziel, ...KITS] = process.argv.slice(2), TOL = 0.0025, HUB = 0.006, ZELLE = 0.25, LAUB = /Leaves|Grass|Laub|Flamme|Staub|Strahl|Licht|Glas/;
const mal = (A, B) => { const M = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) M[c * 4 + r] += A[k * 4 + r] * B[c * 4 + k]; return M; };
const lage = (q) => { if (q.matrix) return q.matrix; const [x, y, z, w] = q.rotation || [0, 0, 0, 1], [a, b, c] = q.scale || [1, 1, 1], t = q.translation || [0, 0, 0]; return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, ...t, 1]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], kopf = [], daten = []; let laenge = 0;
if (process.env.DAZU) { const b = lesen(process.env.DAZU), n = b.readUInt32LE(0), D = new Uint16Array(b.buffer.slice(b.byteOffset + 4 + n, b.byteOffset + b.length)); for (const [k, name, i, e, ab, z] of JSON.parse(b.subarray(4, 4 + n))) if (!KITS.includes(k + '.glb')) { kopf.push([k, name, i, e, laenge, z]); const s = D.slice(ab, ab + z * 4); daten.push(s); laenge += s.length; } }
for (const datei of KITS) {
  const G = lies(wurzel + '/' + datei), { J } = G, kit = datei.replace(/\.glb$/, ''); let ecken = 0, flaeche = 0;
  for (const top of J.scenes[0].nodes) {
    const name = J.nodes[top].name, D = [], T = [];
    (function geh(i, M) { const q = J.nodes[i]; if (i !== top) M = mal(M, lage(q)); if (q.mesh !== undefined) for (const p of J.meshes[q.mesh].primitives) {
      const t = netzteil(G, p), mat = J.materials?.[p.material]?.name || '', X = new Float32Array(t.P.length), nr = T.length; for (let v = 0; v < t.n; v++) for (let e = 0; e < 3; e++) X[v * 3 + e] = M[e] * t.P[v * 3] + M[4 + e] * t.P[v * 3 + 1] + M[8 + e] * t.P[v * 3 + 2] + M[12 + e];
      const U = Int32Array.from({ length: t.n }, (_, k) => k), wurz = (v) => { while (U[v] !== v) v = U[v] = U[U[v]]; return v; }; for (let k = 0; k < t.I.length; k += 3) { U[wurz(t.I[k + 1])] = wurz(t.I[k]); U[wurz(t.I[k + 2])] = wurz(t.I[k]); }
      T.push({ n: t.n, X, F: new Float32Array(t.n), wurz, W: t.W, V: new Map() }); if (LAUB.test(mat)) continue;
      for (let k = 0; k < t.I.length; k += 3) { const I = [t.I[k], t.I[k + 1], t.I[k + 2]], P = I.map(v => [X[v * 3], X[v * 3 + 1], X[v * 3 + 2]]), A = P[0], e1 = P[1].map((v, e) => v - A[e]), e2 = P[2].map((v, e) => v - A[e]), N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...N); if (l < 2e-5) continue; T[nr].F[wurz(I[0])] += l / 2; D.push({ I, A, e1, e2, N: N.map(v => v / l), F: l / 2, nr, mat, t, i: D.length }); } }
      for (const k of q.children || []) geh(k, M); })(top, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const H = new Map(), key = (x, y, z) => x * 73856093 ^ y * 19349663 ^ z * 83492791, gross = [];
    for (const d of D) { const lo = [0, 1, 2].map(e => Math.floor((d.A[e] + Math.min(0, d.e1[e], d.e2[e]) - 0.003) / ZELLE)), hi = [0, 1, 2].map(e => Math.floor((d.A[e] + Math.max(0, d.e1[e], d.e2[e]) + 0.003) / ZELLE)); if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 40000) { gross.push(d); continue; } for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z), l = H.get(k); if (l) l.push(d); else H.set(k, [d]); } }
    const teilF = (d) => T[d.nr].F[T[d.nr].wurz(d.I[0])], hoch = new Map();   // Dreieck, das nach oben rückt -> die darunter
    for (const d of D) for (const [u, v] of [[0.33, 0.33], [0.6, 0.2], [0.2, 0.6], [0.2, 0.2], [0.05, 0.05], [0.9, 0.05], [0.05, 0.9]]) {
      const p = [0, 1, 2].map(e => d.A[e] + d.e1[e] * u + d.e2[e] * v); for (const q of [...(H.get(key(...p.map(w => Math.floor(w / ZELLE)))) || []), ...gross]) {
        if (q === d || dot(q.N, d.N) < 0.995) continue; const w = p.map((x, e) => x - q.A[e]); if (Math.abs(dot(w, q.N)) > TOL) continue; if (q.nr === d.nr && q.I.some(v => d.I.includes(v))) continue;
        const a = dot(q.e1, q.e1), b = dot(q.e1, q.e2), c = dot(q.e2, q.e2), e = dot(w, q.e1), f = dot(w, q.e2), n = a * c - b * b, s = (c * e - b * f) / n, t = (a * f - b * e) / n; if (!(s > 0.005 && t > 0.005 && s + t < 0.995)) continue;
        const fd = teilF(d), fq = teilF(q), eins = d.nr === q.nr && T[d.nr].wurz(d.I[0]) === T[q.nr].wurz(q.I[0]), auf = eins ? (d.F < q.F * 0.999 || (d.F < q.F * 1.001 && d.i > q.i) ? d : q) : (fd < fq * 0.999 || (fd < fq * 1.001 && (d.nr > q.nr || (d.nr === q.nr && T[d.nr].wurz(d.I[0]) > T[q.nr].wurz(q.I[0])))) ? d : q), un = auf === d ? q : d; if (!hoch.has(auf)) hoch.set(auf, new Set()); hoch.get(auf).add(un); } }
    const stufe = new Map(), st = (d, tief = 0) => { if (stufe.has(d)) return stufe.get(d); const L = hoch.get(d); if (!L || tief > 3) return 0; stufe.set(d, 1); let m = 0; for (const q of L) m = Math.max(m, st(q, tief + 1)); const r = Math.min(3, m + 1); stufe.set(d, r); return r; };
    for (const d of hoch.keys()) { const h = st(d) * HUB, V = T[d.nr].V; flaeche += d.F; for (const v of d.I) { const o = V.get(v) || [0, 0, 0, 0]; for (let e = 0; e < 3; e++) o[e] += d.N[e] * d.F; o[3] = Math.max(o[3], h); V.set(v, o); } }
    T.forEach((t, i) => { if (!t.V.size) return; const an = new Map(), ort = (v) => t.wurz(v) + '|' + [0, 1, 2].map(e => Math.round(t.X[v * 3 + e] * 2000)).join();   // Ecken am selben Ort desselben Stücks gehen gemeinsam
      for (const [v, o] of t.V) { const k = ort(v), q = an.get(k); if (q) { for (let e = 0; e < 3; e++) q[e] += o[e]; q[3] = Math.max(q[3], o[3]); } else an.set(k, [...o]); }
      const z = []; for (let v = 0; v < t.n; v++) { const o = an.get(ort(v)); if (!o) continue; const l = Math.hypot(o[0], o[1], o[2]) || 1; z.push(v, ...[0, 1, 2].map(e => Math.round(o[e] / l * o[3] * 1e5))); }
      if (z.length && t.n <= 65535) { kopf.push([kit, name, i, t.n, laenge, z.length / 4]); const m = z.length / 4, s = new Uint16Array(z.length); for (let k = 0; k < m; k++) { s[k] = z[k * 4]; for (let e = 0; e < 3; e++) s[m + k * 3 + e] = z[k * 4 + 1 + e] & 65535; } daten.push(s); laenge += s.length; ecken += z.length / 4; } });
  }
  console.log(kit, ecken, 'Ecken', flaeche.toFixed(1), 'm²');
}
const K = Buffer.from(JSON.stringify(kopf)), n = K.length + (K.length % 2), aus = Buffer.alloc(4 + n + laenge * 2, 32); aus.writeUInt32LE(n, 0); K.copy(aus, 4); let o = 4 + n; for (const s of daten) { Buffer.from(s.buffer, s.byteOffset, s.byteLength).copy(aus, o); o += s.byteLength; } const fertig = packe(aus, true); fs.writeFileSync(ziel, fertig); console.log(ziel, kopf.length, 'Teile', (fertig.length / 1024).toFixed(0), 'KB');
