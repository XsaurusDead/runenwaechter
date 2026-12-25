// Fernstufe für Figuren mit Skelett: zu jedem Netz eine kürzere Dreiecksliste auf denselben Ecken (Gewichte und Bewegung bleiben gültig).
// Datei: Länge des Kopfs, Kopf als JSON [[Datei, Ecken, Indizes, Anfang, Länge], …], danach die Listen (Uint16). Geladen von figurStufen() in assets.js.
//   MESHOPT=… [KLEIN=0.012] node figurstufe.mjs ziel.bin Anteil Fehler datei.glb …     (Fehler in Metern; nach jeder Änderung an den Figuren neu ausführen)
//   KLEIN: eigene Körper ab dieser Größe in Metern bleiben erhalten (Augen, Stacheln, Gepäck), auch wenn das Ziel dadurch überschritten wird
//   VOLL: Netze mit mehr Dreiecken bleiben ganz (Federkleid und Schuppen der Drachen: ausgelichtet hätten sie Löcher). Drachen: KLEIN=0.12 VOLL=20000 … 0.26 0.03
//   ALT=<bisherige Datei>: nur die angegebenen Figuren neu rechnen, alle anderen Einträge übernehmen
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs'; import path from 'path'; import { lies, netzteil, vereinfache, schuetze } from './glb_lesen.mjs';
const KLEIN = +(process.env.KLEIN || 0), VOLL = +(process.env.VOLL || 1e9); const [ziel, anteil, fehler, ...dateien] = process.argv.slice(2), kopf = [], daten = []; let ab = 0, vor = 0, nach = 0;
// Zusammenhängende Körper des Netzes: Nummer je Ecke, dazu Größe, Mitte und Dreiecke
function koerper(T) {
  const V = Uint32Array.from({ length: T.n }, (_, i) => i), f = (i) => { while (V[i] !== i) i = V[i] = V[V[i]]; return i; }, ort = new Map(), K = new Map();
  for (let v = 0; v < T.n; v++) { const k = T.Q[v * 3] + ',' + T.Q[v * 3 + 1] + ',' + T.Q[v * 3 + 2]; if (ort.has(k)) V[f(v)] = f(ort.get(k)); else ort.set(k, v); } for (let t = 0; t < T.I.length; t += 3) { V[f(T.I[t + 1])] = f(T.I[t]); V[f(T.I[t + 2])] = f(T.I[t]); }
  for (let t = 0; t < T.I.length; t++) { const k = f(T.I[t]); let e = K.get(k); if (!e) K.set(k, e = { I: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }); e.I.push(T.I[t]); for (let a = 0; a < 3; a++) { const x = T.Q[T.I[t] * 3 + a]; if (x < e.lo[a]) e.lo[a] = x; if (x > e.hi[a]) e.hi[a] = x; } }
  for (const e of K.values()) { e.g = e.hi.map((x, a) => x - e.lo[a]); e.d = Math.hypot(...e.g); e.m = e.hi.map((x, a) => (x + e.lo[a]) / 2); } return { K, f };
}
// Augen sind kleine runde Körper im Kopf: Die Haut rund um sie bleibt stehen, sonst verschwinden sie unter dem vereinfachten Gesicht
function augenhoehlen(T, { K }) {
  const A = [...K.values()].filter(e => e.d < 0.11 && e.I.length > 90 && Math.min(...e.g) > Math.max(...e.g) * 0.5 && [...K.values()].some(q => q !== e && Math.abs(q.m[0] + e.m[0]) < 0.004 && Math.abs(q.m[1] - e.m[1]) < 0.004 && Math.abs(q.d - e.d) < 0.004 && Math.abs(e.m[0]) > 0.005)), L = new Uint8Array(T.n);
  for (let v = 0; v < T.n; v++) for (const e of A) if (Math.hypot(T.Q[v * 3] - e.m[0], T.Q[v * 3 + 1] - e.m[1], T.Q[v * 3 + 2] - e.m[2]) < e.d * 0.62) { L[v] = 1; break; } return A.length ? L : null;
}
// Viele gleiche Kleinteile (Stacheln, Haarspitzen): erst jedes für sich vereinfachen, dann gleichmäßig auslichten, bis das Ziel passt; große Körper bleiben ganz
function duenn(T, M, ziel, { K, f }) {
  if (M.length / 3 <= ziel) return M; const da = new Map(); for (let t = 0; t < M.length; t += 3) { const k = f(M[t]); (da.get(k) || da.set(k, []).get(k)).push(M[t], M[t + 1], M[t + 2]); }
  const fl = (L) => { let s = 0; for (let t = 0; t < L.length; t += 3) { const [a, b, c] = [L[t], L[t + 1], L[t + 2]].map(v => T.Q.slice(v * 3, v * 3 + 3)), u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]); s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); } return s; };
  const klein = [], gross = []; for (const [k, L] of da) (K.get(k).I.length <= 60 ? klein : gross).push(L); if (klein.length < 40) return M;
  const leicht = klein.map(L => { const d = K.get(f(L[0])).d; for (const g of [0.3, 0.2, 0.12]) { const N = vereinfache({ ...T, I: Uint32Array.from(K.get(f(L[0])).I) }, 1, d * g, 0.0005, 0.001, 0, true); if (N.length && N.length < L.length && fl(N) > fl(K.get(f(L[0])).I) * 0.5) return [...N]; } return L; });
  const teil = Math.min(1, Math.max(0.5, (ziel - gross.flat().length / 3) / (leicht.flat().length / 3))); return Uint32Array.from([...gross.flat(), ...leicht.filter((_, i) => Math.floor((i + 1) * teil) > Math.floor(i * teil)).flat()]);
}
for (const d of dateien) {
  const G = lies(d), name = path.basename(d).replace(/(_mobil)?\.glb$/, '');
  for (const m of G.J.meshes) for (const p of m.primitives) {
    const T = netzteil(G, p), z = T.I.length / 3; if (T.n > 65535 || z < 300 || z > VOLL) continue; const KO = KLEIN && koerper(T), zu = KLEIN && augenhoehlen(T, KO); let mehr = 0; if (zu) for (let t = 0; t < T.I.length; t += 3) mehr += zu[T.I[t]] && zu[T.I[t + 1]] && zu[T.I[t + 2]]; let N = vereinfache(T, z * anteil + mehr * 0.6, +fehler, 0.005, 0.01, 0, false, zu || null); if (KLEIN) N = duenn(T, schuetze(T, N, +fehler * 0.4, 0.005, 0.01, 0, KLEIN), z * anteil * 1.6, KO); vor += z; nach += N.length / 3; console.log(name, z, '→', N.length / 3);
    kopf.push([name, T.n, T.I.length, ab, N.length]); daten.push(Buffer.from(Uint16Array.from(N).buffer)); ab += N.length;
  }
}
if (process.env.ALT) { const b = lesePackung(process.env.ALT), n = b.readUInt32LE(0), I = new Uint16Array(new Uint8Array(b.subarray(4 + n)).buffer), neu = new Map(kopf.map((k, i) => [k.slice(0, 3).join(), [k, daten[i]]])), da = new Set(kopf.map(k => k[0])); const K2 = [], D2 = []; ab = 0;
  for (const k of JSON.parse(b.subarray(4, 4 + n))) { const q = neu.get(k.slice(0, 3).join()); if (!q && da.has(k[0])) continue; neu.delete(k.slice(0, 3).join()); const L = q ? q[1] : Buffer.from(Uint16Array.from(I.subarray(k[3], k[3] + k[4])).buffer); K2.push([k[0], k[1], k[2], ab, L.length / 2]); D2.push(L); ab += L.length / 2; }
  for (const [k, L] of neu.values()) { K2.push([k[0], k[1], k[2], ab, L.length / 2]); D2.push(L); ab += L.length / 2; } kopf.splice(0, kopf.length, ...K2); daten.splice(0, daten.length, ...D2); }
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(ziel, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten]));
console.log('zusammen', vor, '→', nach, '·', fs.statSync(ziel).size, 'Byte');
