// Gemeinsames Lesen von GLB-Dateien (auch EXT_meshopt_compression) für kit_schonend.mjs und fernstufen.mjs.
// MESHOPT=<node_modules/meshoptimizer> zeigt auf das Paket meshoptimizer@0.22.0 (außerhalb des Projekts installieren).
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const dir = process.env.MESHOPT || 'node_modules/meshoptimizer', load = (n) => import(pathToFileURL(path.resolve(dir, [n + '.module.js', n + '.mjs', n + '.js'].find(d => fs.existsSync(path.resolve(dir, d))) || n + '.module.js')).href);   // die Endung wechselt mit der Version
export const { MeshoptSimplifier: S } = await load('meshopt_simplifier'); const { MeshoptDecoder: D } = await load('meshopt_decoder');
await S.ready; await D.ready; S.useExperimentalFeatures = true;
const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, VOLL = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

export function lies(datei) {
  const b = lesePackung(datei), n = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + n)), BIN = b.subarray(28 + n);
  const V = (J.bufferViews || []).map(v => {
    const e = v.extensions?.EXT_meshopt_compression, q = e || v, roh = new Uint8Array(BIN.subarray(q.byteOffset || 0, (q.byteOffset || 0) + q.byteLength)); if (!e) return { u: roh, s: v.byteStride };
    const u = new Uint8Array(e.count * e.byteStride); D.decodeGltfBuffer(u, e.count, e.byteStride, roh, e.mode, e.filter); return { u, s: e.byteStride };
  });
  const les = (i) => { const a = J.accessors[i], v = V[a.bufferView], T = CT[a.componentType], c = NC[a.type], w = c * T.BYTES_PER_ELEMENT, s = a.type === 'SCALAR' ? w : v.s || w, A = new T(a.count * c); for (let k = 0; k < a.count; k++) { const o = (a.byteOffset || 0) + k * s; A.set(new T(v.u.buffer.slice(o, o + w)), k * c); } return { A, c, a }; };
  const komma = ({ A, a }) => a.normalized ? Float32Array.from(A, x => x / VOLL[a.componentType]) : Float32Array.from(A);
  return { J, les, komma };
}

// Ein Netzteil für den Vereinfacher: Lage (auf 0,2 mm gerundet, damit Texturnähte nicht aufreißen), Normalen und Textur-Lage als Gewichte
export function netzteil({ les, komma }, p) {
  const I = Uint32Array.from(les(p.indices).A), P = komma(les(p.attributes.POSITION)), n = P.length / 3, N = p.attributes.NORMAL !== undefined ? komma(les(p.attributes.NORMAL)) : new Float32Array(n * 3), nc = N.length / n, U = p.attributes.TEXCOORD_0 !== undefined ? komma(les(p.attributes.TEXCOORD_0)) : new Float32Array(n * 2), W = new Float32Array(n * 5);
  for (let v = 0; v < n; v++) { for (let e = 0; e < 3; e++) W[v * 5 + e] = N[v * nc + e]; W[v * 5 + 3] = U[v * 2]; W[v * 5 + 4] = U[v * 2 + 1]; }
  let F = null; if (p.attributes.COLOR_0 !== undefined) { const q = les(p.attributes.COLOR_0), f = komma(q); F = new Float32Array(n * 3); for (let v = 0; v < n; v++) for (let e = 0; e < 3; e++) F[v * 3 + e] = f[v * q.c + e]; }
  return { I, P, Q: P.map(x => Math.round(x * 5000) / 5000), W, F, n };
}
// gf > 0: auch die Eckfarben zählen (gemalte Muster, die nur in den Ecken stecken: Streifen, Runen, Augenhöhlen)
export const vereinfache = ({ I, Q, W, F, n }, ziel, fehler, gn, gu, gf = 0, alles = false, fest = null) => {   // fest: Uint8Array, diese Ecken bleiben stehen
  const mit = gf > 0 && F, c = mit ? 8 : 5, G = mit ? new Float32Array(n * 8) : W; if (mit) for (let v = 0; v < n; v++) { for (let e = 0; e < 5; e++) G[v * 8 + e] = W[v * 5 + e]; for (let e = 0; e < 3; e++) G[v * 8 + 5 + e] = F[v * 3 + e]; }
  return S.simplifyWithAttributes(I, Q, 3, G, c, mit ? [gn, gn, gn, gu, gu, gf, gf, gf] : [gn, gn, gn, gu, gu], fest, Math.min(I.length, Math.max(3, Math.ceil(ziel) * 3)), fehler, alles ? ['ErrorAbsolute'] : ['ErrorAbsolute', 'Prune'])[0];
};
// Laub und Bretterwerk bestehen aus vielen einzelnen Formen, die der Vereinfacher nicht verbindet: Ecken in Würfeln der Kante w zusammenfassen, bis das Ziel erreicht ist
export function klumpen(T, I, ziel, grenze, bunt = false) {   // bunt: jeden Würfel vertritt die Ecke, deren Farbe dem Mittel am nächsten kommt (sonst die erste)
  let best = I; for (let w = grenze * 0.4; w <= grenze * 2.01; w *= 1.12) {
    const M = new Map(), W = new Uint32Array(T.n); for (const v of I) { const k = Math.round(T.P[v * 3] / w) + ',' + Math.round(T.P[v * 3 + 1] / w) + ',' + Math.round(T.P[v * 3 + 2] / w); if (!M.has(k)) M.set(k, v); W[v] = M.get(k); }
    if (bunt && T.F) { const S = new Map(), D = new Map(); for (const v of I) { const s = S.get(W[v]) || [0, 0, 0, 0]; for (let e = 0; e < 3; e++) s[e] += T.F[v * 3 + e]; s[3]++; S.set(W[v], s); }
      for (const v of I) { const s = S.get(W[v]), d = Math.abs(T.F[v * 3] - s[0] / s[3]) + Math.abs(T.F[v * 3 + 1] - s[1] / s[3]) + Math.abs(T.F[v * 3 + 2] - s[2] / s[3]), b = D.get(W[v]); if (!b || d < b[1]) D.set(W[v], [v, d]); } const alt = Uint32Array.from(W); for (const v of I) W[v] = D.get(alt[v])[0]; }
    const N = [], da = new Set(); for (let t = 0; t < I.length; t += 3) { const a = W[I[t]], b = W[I[t + 1]], c = W[I[t + 2]]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (da.has(k)) continue; da.add(k); N.push(a, b, c); }
    if (N.length && N.length < best.length) best = N; if (N.length <= ziel * 3) break;
  }
  return best;
}
// Kein Einzelteil verschwindet: Der Vereinfacher wirft kleine abgeschlossene Körper (Nieten, Kristalle, Funken, Blasen) als Ersten weg. Hier wird je zusammenhängendem Körper
// verglichen; ist er fast weg, kommt er einzeln und mit einem Fehler passend zu seiner eigenen Größe zurück. klein: Körper darunter (Diagonale in Metern) dürfen fehlen,
// außer bei wichtig (Leuchtstoffe und bewegte Teile). Dünne Stäbe fallen bei zu großem Fehler flach zusammen: dann wird feiner geteilt.
export function schuetze(T, K, fehler, gn, gu, gf, klein = 0.01, wichtig = false, flaeche = 0) {   // flaeche: Körper mit weniger Oberfläche (m²) dürfen auch fehlen (Fernstufen)
  const { I, Q, n } = T, V = Uint32Array.from({ length: n }, (_, i) => i), fund = (i) => { while (V[i] !== i) i = V[i] = V[V[i]]; return i; }, ort = new Map();
  for (let v = 0; v < n; v++) { const k = Q[v * 3] + ',' + Q[v * 3 + 1] + ',' + Q[v * 3 + 2]; if (ort.has(k)) V[fund(v)] = fund(ort.get(k)); else ort.set(k, v); }
  for (let t = 0; t < I.length; t += 3) { V[fund(I[t + 1])] = fund(I[t]); V[fund(I[t + 2])] = fund(I[t]); }
  const fl = (L, t) => { const a = L[t] * 3, b = L[t + 1] * 3, c = L[t + 2] * 3, x = Q[b] - Q[a], y = Q[b + 1] - Q[a + 1], z = Q[b + 2] - Q[a + 2], u = Q[c] - Q[a], v = Q[c + 1] - Q[a + 1], w = Q[c + 2] - Q[a + 2]; return Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) / 2; };
  const TE = new Map(); for (let t = 0; t < I.length; t += 3) { const k = fund(I[t]); let e = TE.get(k); if (!e) TE.set(k, e = { I: [], K: [], vor: 0, nach: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }); e.I.push(I[t], I[t + 1], I[t + 2]); e.vor += fl(I, t); for (let j = 0; j < 3; j++) for (let a = 0; a < 3; a++) { const x = Q[I[t + j] * 3 + a]; if (x < e.lo[a]) e.lo[a] = x; if (x > e.hi[a]) e.hi[a] = x; } }
  for (let t = 0; t < K.length; t += 3) { const e = TE.get(fund(K[t])); e.K.push(K[t], K[t + 1], K[t + 2]); e.nach += fl(K, t); }
  const aus = []; for (const e of TE.values()) { const d = Math.hypot(e.hi[0] - e.lo[0], e.hi[1] - e.lo[1], e.hi[2] - e.lo[2]);
    if (e.nach > e.vor * 0.45 || e.vor < 1e-8 || (!wichtig && (d < klein || e.vor < flaeche))) { for (const x of e.K) aus.push(x); continue; }
    let g = Math.min(Math.max(fehler, d * 0.03), d * (wichtig ? 0.07 : 0.10)), J = Uint32Array.from(e.I); let r = J; for (let runde = 0; runde < 7; runde++, g *= 0.6) { const N = vereinfache({ ...T, I: J }, 2, g, gn, gu, gf, true); let f = 0; for (let t = 0; t < N.length; t += 3) f += fl(N, t); if (f > e.vor * 0.4) { r = N; break; } } for (const x of r) aus.push(x); }
  return Uint32Array.from(aus);
}
