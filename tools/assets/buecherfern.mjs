// Fernste Stufe voller Bücherregale: Der Vereinfacher lässt ganze Bücher fallen (jedes ist ein eigener Körper), die Reihen werden schwarz. Hier behält jedes Buch seinen Rücken als
// flaches Rechteck auf vorhandenen Ecken, der Rest des Regals (Bretter, Wangen, Schmuck) kommt aus der bisherigen Liste.
//   MESHOPT=… node buecherfern.mjs <kit.glb> <kit_fern.bin> <Regex der Regale>        ersetzt die zweite Stufe in der Liste
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs'; import { lies, netzteil } from './glb_lesen.mjs';
const [kit, liste, regex] = process.argv.slice(2), G = lies(kit), { J } = G, R = new RegExp(regex), neu = new Map(), alt = new Map();
const B = lesePackung(liste), kl = B.readUInt32LE(0), kopf = JSON.parse(B.subarray(4, 4 + kl)), A = new Uint16Array(new Uint8Array(B.subarray(4 + kl)).buffer); for (const e of kopf) alt.set(e[0] + '|' + e[1], A.subarray(e[6], e[6] + e[7]));
for (const top of J.scenes[0].nodes) {
  const q = J.nodes[top]; if (!R.test(q.name) || /_(mittel|fern|rand)$/.test(q.name)) continue;
  J.meshes[q.mesh].primitives.forEach((p, nr) => {
    const T = netzteil(G, p), { I, P, n } = T, n3 = I.length / 3, id = new Map(), W = new Int32Array(n), N = (t) => { const [a, b, c] = [I[t], I[t + 1], I[t + 2]].map(v => v * 3), u = [0, 1, 2].map(e => P[b + e] - P[a + e]), w = [0, 1, 2].map(e => P[c + e] - P[a + e]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
    for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(e => Math.round(P[i * 3 + e] * 4e3)).join(); if (!id.has(k)) id.set(k, id.size); W[i] = id.get(k); }
    const bund = (m, f) => { const u = Int32Array.from({ length: m }, (_, i) => i), g = (a) => { while (u[a] !== a) a = u[a] = u[u[a]]; return a; }; for (let t = 0; t < I.length; t += 3) { u[g(f(I[t]))] = g(f(I[t + 1])); u[g(f(I[t]))] = g(f(I[t + 2])); } return g; }, K = bund(id.size, v => W[v]), INS = bund(n, v => v), teile = new Map();
    for (let t = 0; t < I.length; t += 3) { const c = K(W[I[t]]); let k = teile.get(c); if (!k) teile.set(c, k = { t: [], a: [9e9, 9e9, 9e9], b: [-9e9, -9e9, -9e9] }); k.t.push(t); for (let j = 0; j < 3; j++) for (let e = 0; e < 3; e++) { const v = P[I[t + j] * 3 + e]; if (v < k.a[e]) k.a[e] = v; if (v > k.b[e]) k.b[e] = v; } }
    const aus = [], rest = []; let buecher = 0;
    for (const k of teile.values()) {
      const g = k.b.map((v, e) => v - k.a[e]), buch = g[0] < 0.16 && g[1] > 0.10 && g[1] < 0.5 && g[2] > 0.08; if (!buch) { rest.push(...k.t); continue; }
      const inseln = new Map(); for (const t of k.t) { const m = N(t), l = Math.hypot(...m); if (l < 1e-9 || m[2] / l < 0.25) continue; const c = INS(I[t]); if (!inseln.has(c)) inseln.set(c, [0, []]); const x = inseln.get(c); x[0] += m[2]; x[1].push(I[t], I[t + 1], I[t + 2]); }
      const vorn = [...inseln.values()].sort((a, b) => b[0] - a[0])[0]; if (!vorn) continue; buecher++;
      const ecke = (sx, sy) => vorn[1].reduce((b, v) => { const w = sx * P[v * 3] / g[0] + sy * P[v * 3 + 1] / g[1] + 0.3 * P[v * 3 + 2] / g[2]; return w > b[1] ? [v, w] : b; }, [-1, -1e9])[0], [a, b, c, d] = [ecke(-1, -1), ecke(1, -1), ecke(1, 1), ecke(-1, 1)];
      for (const [x, y, z] of [[a, b, c], [a, c, d]]) if (x !== y && y !== z && x !== z) aus.push(x, y, z);
    }
    const R2 = new Set(rest.map(t => K(W[I[t]]))), F = []; const L2 = alt.get(q.name + '|' + nr); for (let t = 0; t < L2.length; t += 3) if (R2.has(K(W[L2[t]]))) F.push(L2[t], L2[t + 1], L2[t + 2]);   // Bretter, Wangen, Schmuck: aus der bisherigen Liste
    neu.set(q.name + '|' + nr, Uint16Array.from([...aus, ...F])); console.log(q.name, nr, 'voll', n3, '·', buecher, 'Bücher,', aus.length / 3, 'Dreiecke, Rest', rest.length, '→', F.length / 3);
  });
}
const daten = [], aus = []; let ab = 0;
for (const e of kopf) { const z = neu.get(e[0] + '|' + e[1]), L = [], dort = new Map(), k = e.slice(0, 4); for (let j = 4; j + 1 < e.length; j += 2) L.push(e[j] >= 0 ? A.subarray(e[j], e[j] + e[j + 1]) : null); if (z) { console.log(e[0], 'zweite Stufe', L[1].length / 3, '→', z.length / 3); for (let j = 1; j < L.length; j++) L[j] = z; }
  L.forEach((N, j) => { if (!N) return k.push(e[4 + 2 * j], e[5 + 2 * j]); const s = z && j ? 'neu' : e[4 + 2 * j] + ',' + N.length; let o = dort.get(s); if (o === undefined) { o = ab; dort.set(s, o); daten.push(Buffer.from(Uint16Array.from(N).buffer)); ab += N.length; } k.push(o, N.length); }); aus.push(k); }
const K = Buffer.from(JSON.stringify(aus)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(liste, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten])); console.log(fs.statSync(liste).size, 'Byte');
