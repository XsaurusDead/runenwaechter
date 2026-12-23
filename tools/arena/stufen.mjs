// Fernstufen der Arena-Kits: je Baustein zwei gröbere Dreieckslisten auf denselben Ecken (Bildlage bleibt genau, anders als bei Blenders Decimate).
// Efeublätter und Farnwedel (kleine lose Stücke) werden mit der Entfernung ausgedünnt, der Rest mit meshoptimizer vereinfacht.
//   MESHOPT=… node stufen.mjs a1.glb a1_fern.bin [Anteil1 Fehler1 Anteil2 Fehler2]
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { lies, netzteil } from '../assets/glb_lesen.mjs';
const { MeshoptSimplifier: M } = await import(pathToFileURL(path.resolve(process.env.MESHOPT || 'node_modules/meshoptimizer', 'meshopt_simplifier.module.js')).href); await M.ready;
const [kit, ziel, k1 = 0.42, e1 = 0.018, k2 = 0.14, e2 = 0.06] = process.argv.slice(2), G = lies(kit), { J } = G, kopf = [], daten = [], S = [0, 0, 0]; let ab = 0;
// zusammenhängende Stücke; Ecken an derselben Stelle gelten als eine (Kanten und Bildnähte trennen sonst jede Fase ab)
function stuecke(I, P, n) { const V = new Int32Array(n), je = new Map(), w = (i) => { while (V[i] !== i) i = V[i] = V[V[i]]; return i; }; for (let i = 0; i < n; i++) { const k = P[i * 3] + ',' + P[i * 3 + 1] + ',' + P[i * 3 + 2]; if (!je.has(k)) je.set(k, i); V[i] = je.get(k); } for (let t = 0; t < I.length; t += 3) { const a = w(I[t]); V[w(I[t + 1])] = a; V[w(I[t + 2])] = a; } const Z = new Map(); for (let t = 0; t < I.length; t += 3) { const r = w(I[t]); if (!Z.has(r)) Z.set(r, []); Z.get(r).push(I[t], I[t + 1], I[t + 2]); } return [...Z.values()]; }
for (const top of J.scenes[0].nodes) {
  const q = J.nodes[top], L = []; for (const p of J.meshes[q.mesh].primitives) L.push(netzteil(G, p));
  L.forEach((T, i) => {
    const klein = [], rest = [], d = (I) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const j of I) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], T.P[j * 3 + k]); b[k] = Math.max(b[k], T.P[j * 3 + k]); } return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); };
    for (const s of stuecke(T.I, T.Q, T.n)) (s.length <= 30 && d(s) < 1.3 ? klein : rest).push(s); const R = Uint32Array.from(rest.flat());
    const grob = (k, e, blatt) => { const Z = R.length ? M.simplifyWithAttributes(R, T.Q, 3, T.W, 5, [0.03, 0.03, 0.03, 1.2, 1.2], null, Math.max(3, Math.floor(R.length * k / 3) * 3), +e, ['ErrorAbsolute', 'Prune'])[0] : []; return [...Z, ...klein.filter((_, j) => (j * 0.618034) % 1 < blatt).flat()]; };
    const J1 = grob(k1, e1, 0.55), J2 = grob(k2, e2, 0.2); S[0] += T.I.length / 3; S[1] += J1.length / 3; S[2] += J2.length / 3; if (T.n > 65535) throw new Error('zu viele Ecken: ' + q.name);
    const e = [q.name, i, T.n, T.I.length]; for (const Z of [J1, J2]) { e.push(ab, Z.length); daten.push(Buffer.from(Uint16Array.from(Z).buffer)); ab += Z.length; } kopf.push(e); console.log(q.name.padEnd(22), T.I.length / 3, '→', J1.length / 3, '→', J2.length / 3, ' lose:', klein.length);
  });
}
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(ziel, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten])); console.log('Dreiecke', S.join(' → '), '·', fs.statSync(ziel).size, 'Byte');
