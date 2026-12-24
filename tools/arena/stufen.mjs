// Fernstufen der Arena-Kits: je Baustein drei gröbere Dreieckslisten auf denselben Ecken (Bildlage bleibt genau, anders als bei Blenders Decimate).
// Efeublätter und Farnwedel (kleine lose Stücke) werden mit der Entfernung ausgedünnt, der Rest mit meshoptimizer vereinfacht. Die Blöcke haben überall
// Fasen und Bildnähte: erst „Permissive“ (meshoptimizer ab 1.0) darf über Nähte hinweg zusammenlegen und spart dort wirklich etwas.
//   MESHOPT=… (0.22, zum Lesen) MESHNEU=… (ab 1.0) node stufen.mjs a1.glb a1_fern.bin
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { lies, netzteil } from '../assets/glb_lesen.mjs';
const { MeshoptSimplifier: M } = await import(pathToFileURL(path.resolve(process.env.MESHNEU || 'node_modules/meshoptimizer', 'meshopt_simplifier.js')).href); await M.ready;
const STUFEN = [[0.42, 0.018, 0.55], [0.14, 0.06, 0.2], [0.05, 0.14, 0.08]];   // Anteil, erlaubter Fehler in Metern, Anteil der Blätter
const [kit, ziel] = process.argv.slice(2), G = lies(kit), { J } = G, kopf = [], daten = [], S = [0, 0, 0, 0]; let ab = 0;
// zusammenhängende Stücke; Ecken an derselben Stelle gelten als eine (Kanten und Bildnähte trennen sonst jede Fase ab)
function stuecke(I, P, n) { const V = new Int32Array(n), je = new Map(), w = (i) => { while (V[i] !== i) i = V[i] = V[V[i]]; return i; }; for (let i = 0; i < n; i++) { const k = P[i * 3] + ',' + P[i * 3 + 1] + ',' + P[i * 3 + 2]; if (!je.has(k)) je.set(k, i); V[i] = je.get(k); } for (let t = 0; t < I.length; t += 3) { const a = w(I[t]); V[w(I[t + 1])] = a; V[w(I[t + 2])] = a; } const Z = new Map(); for (let t = 0; t < I.length; t += 3) { const r = w(I[t]); if (!Z.has(r)) Z.set(r, []); Z.get(r).push(I[t], I[t + 1], I[t + 2]); } return [...Z.values()]; }
// Bildinseln: Ecken mit gleicher Lage und gleichem Bildpunkt gehören zusammen, dazu alles, was ein Dreieck verbindet
function inseln({ I, Q, W, n }) { const V = new Int32Array(n), je = new Map(), w = (i) => { while (V[i] !== i) i = V[i] = V[V[i]]; return i; }; for (let i = 0; i < n; i++) { const k = [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2], Math.round(W[i * 5 + 3] * 4000), Math.round(W[i * 5 + 4] * 4000)].join(); if (!je.has(k)) je.set(k, i); V[i] = je.get(k); } for (let t = 0; t < I.length; t += 3) { const a = w(I[t]); V[w(I[t + 1])] = a; V[w(I[t + 2])] = a; } const L = new Map(); for (let i = 0; i < n; i++) { const r = V[i] = w(i); if (!L.has(r)) L.set(r, []); L.get(r).push(i); } return { V, L }; }
// Dreiecke, deren Ecken nach dem Zusammenlegen in verschiedenen Bildinseln liegen, würden quer durchs Bild schmieren: alle drei Ecken in die Insel legen,
// die an diesen Stellen (oder am nächsten daran) Ecken hat und deren Fläche am ehesten in dieselbe Richtung zeigt. grenze: höchste Verschiebung in Metern
function entschmiert(Z, T, { V, L }, je, grenze) {
  const { Q, W } = T, aus = [], dd = (a, b) => Math.hypot(Q[a * 3] - Q[b * 3], Q[a * 3 + 1] - Q[b * 3 + 1], Q[a * 3 + 2] - Q[b * 3 + 2]); let quer = 0, weg = 0;
  for (let t = 0; t < Z.length; t += 3) {
    const E = [Z[t], Z[t + 1], Z[t + 2]]; if (V[E[0]] === V[E[1]] && V[E[1]] === V[E[2]]) { aus.push(...E); continue; } quer++;
    const p = (e, k) => Q[E[e] * 3 + k], u = [0, 1, 2].map(k => p(1, k) - p(0, k)), v = [0, 1, 2].map(k => p(2, k) - p(0, k)), N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], nl = Math.hypot(...N) || 1;
    const wahl = new Set(E.flatMap(e => je.get(Q[e * 3] + ',' + Q[e * 3 + 1] + ',' + Q[e * 3 + 2]).map(i => V[i]))); let best = null;
    for (const X of wahl) { const F = []; let weit = 0, dreh = 0; for (const e of E) { let b = -1, bd = 1e9, bn = -2; for (const i of L.get(X)) { const d = dd(i, e), g = (W[i * 5] * N[0] + W[i * 5 + 1] * N[1] + W[i * 5 + 2] * N[2]) / nl; if (d < bd - 1e-5 || (d < bd + 1e-5 && g > bn)) { b = i; bd = d; bn = g; } } F.push(b); weit = Math.max(weit, bd); dreh += bn; } if (F[0] === F[1] || F[1] === F[2] || F[0] === F[2]) continue; const wert = weit / grenze - dreh * 0.15; if (!best || wert < best.wert) best = { F, weit, wert }; }
    if (best && best.weit <= grenze) aus.push(...best.F); else { weg++; aus.push(...(best?.F || E)); }
  }
  return [aus, quer, weg];
}
for (const top of J.scenes[0].nodes) {
  const q = J.nodes[top], L = []; for (const p of J.meshes[q.mesh].primitives) L.push(netzteil(G, p));
  L.forEach((T, i) => {
    const klein = [], rest = [], d = (I) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const j of I) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], T.P[j * 3 + k]); b[k] = Math.max(b[k], T.P[j * 3 + k]); } return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); };
    for (const s of stuecke(T.I, T.Q, T.n)) (s.length <= 30 && d(s) < 1.3 ? klein : rest).push(s); const R = Uint32Array.from(rest.flat()), INS = inseln(T), je = new Map(); for (let v = 0; v < T.n; v++) { const k = T.Q[v * 3] + ',' + T.Q[v * 3 + 1] + ',' + T.Q[v * 3 + 2]; if (!je.has(k)) je.set(k, []); je.get(k).push(v); } let quer = '';
    const grob = (k, e, blatt) => { const Z = R.length ? M.simplifyWithAttributes(R, T.Q, 3, T.W, 5, [0.03, 0.03, 0.03, 0.5, 0.5], null, Math.max(3, Math.floor(R.length * k / 3) * 3), +e, ['ErrorAbsolute', 'Prune', 'Permissive'])[0] : [], [Z1, a, b] = entschmiert(Z, T, INS, je, e * 2.5); quer += ` ${a}/${b}`; return [...Z1, ...klein.filter((_, j) => (j * 0.618034) % 1 < blatt).flat()]; };
    const JJ = STUFEN.map(q => grob(...q)); S[0] += T.I.length / 3; JJ.forEach((Z, k) => { S[k + 1] += Z.length / 3; }); if (T.n > 65535) throw new Error('zu viele Ecken: ' + q.name);
    const e = [q.name, i, T.n, T.I.length]; for (const Z of JJ) { e.push(ab, Z.length); daten.push(Buffer.from(Uint16Array.from(Z).buffer)); ab += Z.length; } kopf.push(e); console.log(q.name.padEnd(22), T.I.length / 3, '→', JJ.map(Z => Z.length / 3).join(' → '), ' lose:', klein.length, ' quer/weit:' + quer);
  });
}
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(ziel, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten])); console.log('Dreiecke', S.join(' → '), '·', fs.statSync(ziel).size, 'Byte');
