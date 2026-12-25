// Fernlisten nur für einzelne Pflanzen eines Kits neu schreiben; alle übrigen Einträge der <kit>_fern.bin bleiben, wie sie sind. Nach dem Tausch von Bäumen,
// Büschen oder Stauden ausführen (danach rueckseiten.mjs für dasselbe Kit).
//   <Name>_fern  Weitstufe: Der Kern der Krone (einzelne Dreiecke) bleibt ganz, von den Blättern nur jedes k-te; bei Nadelbäumen und Halmen fallen nur wenige Zweige weg.
//   <Name>       (nur ohne eigene _mittel-Fassung) erste Fernstufe: vereinfacht auf denselben Ecken; ab der zweiten steht ohnehin <Name>_fern.
//   MESHOPT=… node pflanzenstufen.mjs kit_fern.bin kit.glb Anteil-Blätter Name Name …
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs'; import { lies, netzteil, vereinfache } from './glb_lesen.mjs';
const [bin, kit, a, ...N] = process.argv.slice(2), ANTEIL = +a, G = lies(kit), { J } = G, will = new Set(N), alle = new Set(J.scenes[0].nodes.map(i => J.nodes[i].name));
const roh = lesePackung(bin), n = roh.readUInt32LE(0), alt = JSON.parse(roh.subarray(4, 4 + n)), I0 = new Uint16Array(new Uint8Array(roh.subarray(4 + n)).buffer), kopf = [], daten = []; let ab = 0, vor = 0, nach = 0;
const lege = (L) => { const o = ab; daten.push(Buffer.from(Uint16Array.from(L).buffer)); ab += L.length; return [o, L.length]; };
let saat = 7; const zufall = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
for (const e of alt) { if (will.has(e[0])) continue; const k = e.slice(0, 4); for (let i = 4; i < e.length; i += 2) k.push(...(e[i] >= 0 ? lege(I0.subarray(e[i], e[i] + e[i + 1])) : [-1, 0])); kopf.push(k); }
for (const top of J.scenes[0].nodes) {
  const name = J.nodes[top].name; if (!will.has(name)) continue; will.delete(name); const fern = name.endsWith('_fern'); if (name.endsWith('_mittel') || !fern && alle.has(name + '_mittel')) continue;
  const L = []; (function geh(i) { const q = J.nodes[i]; if (q.mesh !== undefined) for (const p of J.meshes[q.mesh].primitives) L.push({ ...netzteil(G, p), laub: /Leaves|Grass|Laub/i.test(J.materials[p.material]?.name || '') }); (q.children || []).forEach(geh); })(top);
  L.forEach((T, i) => {
    const z = T.I.length / 3; vor += z; if (z < 24 || T.n > 65535) { nach += z; return; } let X;
    if (!fern) X = [...vereinfache({ ...T, I: Uint32Array.from(T.I) }, z * 0.55, 0.02, 0.01, 0.3, 0.1)];
    else if (!T.laub) X = [...vereinfache({ ...T, I: Uint32Array.from(T.I) }, z * 0.4, 0.09, 0.01, 0.01, 0)];
    else {
      const par = Int32Array.from({ length: T.n }, (_, v) => v), wu = (x) => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }; for (let t = 0; t < T.I.length; t += 3) { const q = wu(T.I[t]); par[wu(T.I[t + 1])] = q; par[wu(T.I[t + 2])] = q; }
      const wer = [], zahl = new Map(); for (let t = 0; t < T.I.length; t += 3) { const q = wu(T.I[t]); wer.push(q); zahl.set(q, (zahl.get(q) || 0) + 1); }
      const kern = wer.filter(q => zahl.get(q) === 1).length, blatt = [...zahl].filter(([, m]) => m >= 2 && m <= 4).map(([q]) => q), teil = kern < 12 ? Math.max(ANTEIL, 0.5) : ANTEIL; for (let k = blatt.length - 1; k > 0; k--) { const j = Math.floor(zufall() * (k + 1)); [blatt[k], blatt[j]] = [blatt[j], blatt[k]]; }
      const weg = new Set(blatt.slice(Math.ceil(blatt.length * teil))); X = []; for (let t = 0; t < wer.length; t++) if (!weg.has(wer[t])) X.push(T.I[t * 3], T.I[t * 3 + 1], T.I[t * 3 + 2]);
    }
    if (!X.length || X.length > T.I.length * 0.88) { nach += z; return; } nach += X.length / 3; const o = lege(X); kopf.push(fern ? [name, i, T.n, T.I.length, -1, 0, -1, 0, ...o] : [name, i, T.n, T.I.length, ...o, ...o]);
  });
}
if (will.size) throw new Error('nicht im Kit: ' + [...will]);
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(bin, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten]));
console.log(bin.split('/').pop(), '·', N.length, 'Pflanzen, Dreiecke', Math.round(vor), '→', Math.round(nach), '·', fs.statSync(bin).size, 'Byte');
