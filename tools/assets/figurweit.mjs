// Weitstufe für Figuren (nur Brille, ab 55 m, figurStufen in assets.js): je Netz eine sehr kurze Dreiecksliste auf denselben Ecken. Anders als figurstufe.mjs darf der
// Vereinfacher hier über Bildkanten hinweg zusammenfassen („Permissive“, ab meshoptimizer 1.0), denn aus der Ferne trägt die grobe Bildstufe nur noch die Farbe.
//   MESHOPT=<node_modules/meshoptimizer ab 1.0> node figurweit.mjs <Ordner unter v2/assets> Dreiecke Fehler [Name …]     (Fehler in Metern; ohne Namen: alle der Fernliste)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { lesen } from './packen.mjs'; import { lies, netzteil, S } from './glb_lesen.mjs';
const [ordner, ziel, fehler, ...nur] = process.argv.slice(2), A = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../v2/assets', ordner); await S.ready;
const b = lesen(path.join(A, 'figuren_mobil_fern.bin')), n = b.readUInt32LE(0), F = JSON.parse(b.subarray(4, 4 + n)), kopf = [], daten = []; let ab = 0;
// Bilddichte (Bildweg je Meter) der vollen Form, nach Größe sortiert: Ein Dreieck, das weit darüber liegt, spannt sich quer über die Bildtafel und zeigt fremde Farben
const lang = (T, a, b) => Math.hypot(T.Q[a * 3] - T.Q[b * 3], T.Q[a * 3 + 1] - T.Q[b * 3 + 1], T.Q[a * 3 + 2] - T.Q[b * 3 + 2]), bild = (T, a, b) => Math.hypot(T.W[a * 5 + 3] - T.W[b * 5 + 3], T.W[a * 5 + 4] - T.W[b * 5 + 4]);
const dicht = (T) => T.dicht ||= (() => { const L = []; for (let t = 0; t < T.I.length; t++) { const a = T.I[t], b = T.I[t % 3 === 2 ? t - 2 : t + 1], l = lang(T, a, b); if (l > 1e-4) L.push(bild(T, a, b) / l); } return L.sort((x, y) => x - y)[Math.floor(L.length * 0.93)]; })();
const quer = (T, a, b, c) => Math.max(0, ...[[a, b], [b, c], [c, a]].map(([x, y]) => bild(T, x, y) - dicht(T) * 1.6 * lang(T, x, y) - 0.012));
const inhalt = (T, a, b, c) => { const [p, q, r] = [a, b, c].map(v => T.Q.subarray(v * 3, v * 3 + 3)), u = [0, 1, 2].map(i => q[i] - p[i]), v = [0, 1, 2].map(i => r[i] - p[i]); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); };
// Anteil der verschmierten Oberfläche
function schmier(T, N) { let s = 0, g = 0; for (let t = 0; t < N.length; t += 3) { const f = inhalt(T, N[t], N[t + 1], N[t + 2]); g += f; if (quer(T, N[t], N[t + 1], N[t + 2]) > 0) s += f; } return s / g; }
// An Bildkanten liegen mehrere Ecken am selben Ort (in jedem Bildstück eine). Spannt sich ein Dreieck quer über die Tafel, nimmt es die Ecken, die zusammengehören; gibt es an einem Ort
// keine passende, rückt es auf die nächste Ecke des Bildstücks, zu dem die beiden anderen gehören (gleiche Knochen, höchstens nah Meter daneben)
function saubern(T, M, nah = 0.09) {
  const ort = new Map(), k = (v) => T.Q[v * 3] + ',' + T.Q[v * 3 + 1] + ',' + T.Q[v * 3 + 2]; for (const v of new Set(T.I)) { const o = k(v); if (!ort.has(o)) ort.set(o, []); ort.get(o).push(v); }
  const V = Uint32Array.from({ length: T.n }, (_, i) => i), f = (i) => { while (V[i] !== i) i = V[i] = V[V[i]]; return i; }; for (let t = 0; t < T.I.length; t += 3) { V[f(T.I[t + 1])] = f(T.I[t]); V[f(T.I[t + 2])] = f(T.I[t]); }
  const insel = new Map(); for (const v of new Set(T.I)) { const i = f(v); if (!insel.has(i)) insel.set(i, []); insel.get(i).push(v); }
  const N = Uint32Array.from(M); for (let t = 0; t < N.length; t += 3) {
    const E = [N[t], N[t + 1], N[t + 2]]; let w = quer(T, ...E); if (!w) continue; const W = E.map(v => ort.get(k(v))); let best = E;
    for (const a of W[0]) for (const b of W[1]) for (const c of W[2]) { const q = quer(T, a, b, c); if (q < w) { w = q; best = [a, b, c]; } }
    if (w > 0) for (const i of new Set(W.flat().map(f))) { let g = 0; const B = W.map((L, e) => { const da = L.find(v => f(v) === i); if (da !== undefined) return da; let m = -1, d = nah; for (const v of insel.get(i)) { const l = lang(T, v, E[e]); if (l < d) { d = l; m = v; } } g += d; return m; }); if (B.includes(-1) || B[0] === B[1] || B[1] === B[2] || B[0] === B[2]) continue; const q = quer(T, ...B) + g * 0.05; if (q < w) { w = q; best = B; } }
    N.set(best, t);
  }
  return N;
}
for (const name of new Set(F.map(k => k[0]))) {
  const datei = path.join(A, name + '_mobil.glb'); if (nur.length && !nur.includes(name) || !fs.existsSync(datei)) continue; const G = lies(datei);
  for (const m of G.J.meshes) for (const p of m.primitives) {
    const T = netzteil(G, p), f = F.find(k => k[0] === name && k[1] === T.n && k[2] === T.I.length); if (!f || T.n > 65535) continue;
    let best = null; for (const gu of [0.12, 0.3, 0.8]) for (const g of [1, 1.3]) { const [M, e] = S.simplifyWithAttributes(T.I, T.Q, 3, T.W, 5, [0.02, 0.02, 0.02, gu, gu], null, Math.round(ziel * g) * 3, +fehler, ['ErrorAbsolute', 'Prune', 'Permissive']), N = saubern(T, M), v = schmier(T, N), w = v * 6 + N.length / 3 / ziel * 0.12; if (!best || w < best.w) best = { N, e, v, w }; } const { N, e, v } = best;
    if (N.length < 240 || N.length > f[4] * 0.6) { console.log('–', name, f[4] / 3, '→', N.length / 3, 'lohnt nicht'); continue; }
    kopf.push([name, T.n, T.I.length, ab, N.length]); daten.push(Buffer.from(Uint16Array.from(N).buffer)); ab += N.length; console.log(name, T.I.length / 3, '→', f[4] / 3, '→', N.length / 3, 'Fehler', e.toFixed(3), 'verschmiert', (v * 100).toFixed(1) + ' %');
  }
}
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(path.join(A, 'figuren_mobil_weit.bin'), Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten]));
