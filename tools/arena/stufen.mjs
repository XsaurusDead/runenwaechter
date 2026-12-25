// Fernstufen der Arena-Kits: je Baustein drei gröbere Dreieckslisten auf denselben Ecken (Bildlage bleibt genau, anders als bei Blenders Decimate).
// Efeublätter und Farnwedel (kleine lose Stücke) werden mit der Entfernung ausgedünnt, der Rest mit meshoptimizer vereinfacht. Die Blöcke haben überall
// Fasen und Bildnähte: erst „Permissive“ (meshoptimizer ab 1.0) darf über Nähte hinweg zusammenlegen und spart dort wirklich etwas.
//   MESHOPT=… (0.22, zum Lesen) MESHNEU=… (ab 1.0) node stufen.mjs a1.glb a1_fern.bin
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { lies, netzteil } from '../assets/glb_lesen.mjs';
const { MeshoptSimplifier: M } = await import(pathToFileURL(path.resolve(process.env.MESHNEU || 'node_modules/meshoptimizer', 'meshopt_simplifier.js')).href); await M.ready;
const STUFEN = process.env.STUFEN ? JSON.parse(process.env.STUFEN) : [[0.42, 0.018, 0.55], [0.14, 0.06, 0.2], [0.05, 0.14, 0.08]];   // Anteil, erlaubter Fehler in Metern, Anteil der Blätter
// FELDER=0.9,1.1,1.4: Wände und Dächer aus großen Feldern mit eigenem Bild (tools/bauten). Felder ab dieser Größe (Meter, je Stufe) werden für sich und nur entlang ihrer Nähte vereinfacht:
// sonst wüchsen Dreiecke über mehrere Felder, entschmiert() zöge sie auf eines zurück und in der Mauer klaffte ein Loch. Probe: tools/bauten/deckung.mjs
const FELDER = (process.env.FELDER || '').split(',').filter(Boolean).map(Number);
const TREU = /Regal/;   // Bücherregale: die losen Bücher bleiben alle stehen, aus der Ferne nur ihre Rücken (vorn = +z)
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
// teilt die Dreiecke in große Felder (Insel mindestens gross Meter) und alles andere
function felder(I, T, { V, L }, gross) {
  const { Q } = T, weit = new Map(), gut = [], rest = []; for (const [q, l] of L) { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const v of l) for (let c = 0; c < 3; c++) { a[c] = Math.min(a[c], Q[v * 3 + c]); b[c] = Math.max(b[c], Q[v * 3 + c]); } weit.set(q, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) >= gross); }
  for (let t = 0; t < I.length; t += 3) (weit.get(V[I[t]]) ? gut : rest).push(I[t], I[t + 1], I[t + 2]); return [Uint32Array.from(gut), Uint32Array.from(rest)];
}
// nur die benutzten Ecken übergeben: fremde Ecken an derselben Stelle (die Rückschicht) hielte der Vereinfacher sonst für Bildnähte
function einfach(R, T, k, e, quer = true) {   // quer: Ecken dürfen auch über Bildnähte wandern
   if (!R.length) return []; const alt = [...new Set(R)], neu = new Map(alt.map((v, i) => [v, i])), Q = new Float32Array(alt.length * 3), W = new Float32Array(alt.length * 5); alt.forEach((v, i) => { for (let c = 0; c < 3; c++) Q[i * 3 + c] = T.Q[v * 3 + c]; for (let c = 0; c < 5; c++) W[i * 5 + c] = T.W[v * 5 + c]; }); return Array.from(M.simplifyWithAttributes(Uint32Array.from(R, v => neu.get(v)), Q, 3, W, 5, [0.03, 0.03, 0.03, 0.5, 0.5], null, Math.max(3, Math.floor(R.length * k / 3) * 3), e, quer ? ['ErrorAbsolute', 'Prune', 'Permissive'] : ['ErrorAbsolute'])[0], v => alt[v]); }
const FERNNETZ = new Set(J.scenes[0].nodes.map(i => J.nodes[i].name).filter(n => /^WI_.*_fern$/.test(n)).flatMap(n => [n, n.slice(0, -5)]));   // Festschmuck: Baum, Girlande und Bäumchen bringen ihr eigenes Fernnetz mit (winter.py)
for (const top of J.scenes[0].nodes) {
  const q = J.nodes[top], L = []; if (FERNNETZ.has(q.name)) continue; for (const p of J.meshes[q.mesh].primitives) L.push(netzteil(G, p));
  L.forEach((T, i) => {
    const klein = [], rest = [], d = (I) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const j of I) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], T.P[j * 3 + k]); b[k] = Math.max(b[k], T.P[j * 3 + k]); } return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); };
    // Rückseiten doppelseitiger Flächen (werk.py, beidseitig) getrennt vereinfachen: zusammen gelten sie als flacher Hohlkörper und verschwänden spurlos
    const ort = new Map(), id = Array.from({ length: T.n }, (_, v) => { const k = T.Q[v * 3] + ',' + T.Q[v * 3 + 1] + ',' + T.Q[v * 3 + 2]; if (!ort.has(k)) ort.set(k, ort.size); return ort.get(k); }), schl = (a, b, c) => { const m = Math.min(a, b, c); return m === a ? `${a},${b},${c}` : m === b ? `${b},${c},${a}` : `${c},${a},${b}`; }, vorn = [], hinten = new Map(), nT = T.I.length / 3, D = (t) => [T.I[t * 3], T.I[t * 3 + 1], T.I[t * 3 + 2]], SCH = Array.from({ length: nT }, (_, t) => schl(...D(t).map(v => id[v]))), je1 = new Map(); SCH.forEach((k, t) => je1.set(k, t));
    const zwilling = Int32Array.from(SCH, (k, t) => { const [a, b, c] = D(t).map(v => id[v]), z = je1.get(schl(c, b, a)); return z ?? -1; });
    if (zwilling.some(z => z >= 0)) {   // die Reihenfolge ist nach dem Packen gemischt: Vorder- und Rückschicht hängen je über gegenläufige Kanten zusammen; die Schicht mit den einseitigen Flächen ist die vordere
      const U = Int32Array.from({ length: nT }, (_, t) => t), w = (i) => { while (U[i] !== i) i = U[i] = U[U[i]]; return i; }, K = new Map(); for (let t = 0; t < nT; t++) { const e = D(t).map(v => id[v]); for (let k = 0; k < 3; k++) { const q = e[k] + ',' + e[(k + 1) % 3]; if (!K.has(q)) K.set(q, []); K.get(q).push(t); } }
      for (let t = 0; t < nT; t++) { const e = D(t).map(v => id[v]); for (let k = 0; k < 3; k++) for (const o of K.get(e[(k + 1) % 3] + ',' + e[k]) || []) if (o !== zwilling[t]) U[w(o)] = w(t); }
      const Z = new Map(); for (let t = 0; t < nT; t++) { const r = w(t); if (!Z.has(r)) Z.set(r, { t: [], frei: 0 }); const z = Z.get(r); z.t.push(t); if (zwilling[t] < 0) z.frei++; } const fertig = new Uint8Array(nT);
      for (const z of [...Z.values()].sort((a, b) => b.frei - a.frei || a.t[0] - b.t[0])) for (const t of z.t) { const o = zwilling[t]; if (o >= 0 && fertig[o]) hinten.set(SCH[o], D(t)); else { fertig[t] = 1; vorn.push(...D(t)); } }
    } else vorn.push(...T.I);
    const ruecken = (I) => { const o = []; for (let t = 0; t < I.length; t += 3) { const h = hinten.get(schl(id[I[t]], id[I[t + 1]], id[I[t + 2]])); if (h) o.push(...h); } return o; };
    for (const s of stuecke(vorn, T.Q, T.n)) (s.length <= 30 && d(s) < 1.3 ? klein : rest).push(s); klein.forEach((s, j) => { klein[j] = [...s, ...ruecken(s)]; }); const R = Uint32Array.from(rest.flat()), R2 = Uint32Array.from(ruecken(R)), INS = inseln(T), je = new Map(); for (let v = 0; v < T.n; v++) { const k = T.Q[v * 3] + ',' + T.Q[v * 3 + 1] + ',' + T.Q[v * 3 + 2]; if (!je.has(k)) je.set(k, []); je.get(k).push(v); } let quer = '';
    const buch = (s, ab) => { const o = []; for (let t = 0; t < s.length; t += 3) { const p = [0, 1, 2].map(k => [0, 1, 2].map(c => T.Q[s[t + k] * 3 + c])), u = p[1].map((v, c) => v - p[0][c]), v = p[2].map((w, c) => w - p[0][c]), nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0]; if (nz / (Math.hypot(nx, ny, nz) || 1) > ab) o.push(s[t], s[t + 1], s[t + 2]); } return o; };
    const grob = (k, e, blatt, s) => { const Z = [R, R2].flatMap(R => { if (!FELDER[s] || !R.length) return einfach(R, T, k, +e); const [F, G] = felder(R, T, INS, FELDER[s]); return [...einfach(F, T, k, +e, false), ...einfach(G, T, k, +e)]; }), [Z1, a, b] = entschmiert(Z, T, INS, je, e * 2.5); quer += ` ${a}/${b}`; return [...Z1, ...(TREU.test(q.name) ? klein.flatMap(s => buch(s, k < 0.4 ? 0.55 : -0.3)) : klein.filter((_, j) => (j * 0.618034) % 1 < blatt).flat())]; };
    const JJ = STUFEN.map((q, s) => grob(...q, s)); S[0] += T.I.length / 3; JJ.forEach((Z, k) => { S[k + 1] += Z.length / 3; }); if (T.n > 65535) throw new Error('zu viele Ecken: ' + q.name);
    const e = [q.name, i, T.n, T.I.length]; for (const Z of JJ) { e.push(ab, Z.length); daten.push(Buffer.from(Uint16Array.from(Z).buffer)); ab += Z.length; } kopf.push(e); console.log(q.name.padEnd(22), T.I.length / 3, '→', JJ.map(Z => Z.length / 3).join(' → '), ' lose:', klein.length, ' quer/weit:' + quer);
  });
}
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(ziel, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten])); console.log('Dreiecke', S.join(' → '), '·', fs.statSync(ziel).size, 'Byte');
