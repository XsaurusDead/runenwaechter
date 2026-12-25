// Vierte Fernstufe („Horizont“, für die leichten Kits ab rund 60 m): nur noch der Umriss mit seinen Farben. Rechnet auf der dritten Stufe (weitstufe.mjs) samt ihren
// Rückseiten (rueckseiten.mjs) weiter, also genau auf dem, was das Spiel nach beiden Dateien im Speicher hat. Schreibt eine eigene Datei; <kit>_fern.bin und
// <kit>_rueck.bin bleiben unberührt. Bausteine über 60 m (Gipfel) dürfen gröber werden: Sie stehen nur am Rand der Welt. Treppen bleiben, wie sie sind: Ohne Stufen wirken sie auch aus 100 m falsch. Geladen von horizont() in mondschloss.js, geschaltet mit der vierten Zahl in StaticBatch({ stufen: [a, b, c, d] }).
//   MESHOPT=… GU=0.15 GF=0.1 node horizont.mjs ziel_horizont.bin kit.glb kit_fern.bin kit_rueck.bin [Anteil = 0.42] [größter Fehler in m = 0.2]
//   BILD=auswahl.bin (aus bildstufen.mjs waehle, erste Stufe mit der Horizont-Entfernung gerechnet) tritt je Teil mit an, die sparsamere saubere Fassung gewinnt
//   nach jeder Änderung am Kit, seinen Fernstufen oder Rückseiten neu ausführen (passen die Zahlen nicht mehr, übergeht das Spiel den Eintrag)
import { lesen as lesePackung } from './packen.mjs';
import { dichte, schmier } from './verschmiert.mjs';
import fs from 'fs'; import { lies, netzteil, vereinfache, klumpen, schuetze } from './glb_lesen.mjs';
const GU = +(process.env.GU || 0.15), GF = +(process.env.GF || 0.1), [ziel, kit, fern, rueck, a = 0.42, f = 0.2] = process.argv.slice(2).map((x, i) => i > 3 ? +x : x), G = lies(kit), { J } = G, namen = new Set(J.scenes[0].nodes.map(i => J.nodes[i].name));
const datei = (p) => { const M = new Map(); if (!p || !fs.existsSync(p)) return M; const b = lesePackung(p), n = b.readUInt32LE(0), I = new Uint16Array(new Uint8Array(b.subarray(4 + n)).buffer); for (const [name, i, e, z, ...L] of JSON.parse(b.subarray(4, 4 + n))) M.set(name + '|' + i, { e, z, L: [0, 1, 2, 3].map(k => L[k * 2 + 1] && L[k * 2] >= 0 ? I.subarray(L[k * 2], L[k * 2] + L[k * 2 + 1]) : null) }); return M; };
const F = datei(fern), R = datei(rueck), BILD = datei(process.env.BILD), kopf = [], daten = []; let ab = 0, vor = 0, nach = 0; const aus = [], strich = [];
// wie anlegen() in rueckseiten.js: Gegenstücke auf eigenen Ecken mit umgedrehter Lichtrichtung
function samtRueck(T, S) {
  const n = T.n, neu = new Int32Array(n).fill(-1), L = []; for (const l of S) if (l) for (const v of l) if (neu[v] < 0) { neu[v] = n + L.length; L.push(v); } if (n + L.length > 65535) return null;
  const laenger = (A, c, um) => { if (!A) return A; const B = new Float32Array((n + L.length) * c); B.set(A); L.forEach((v, i) => { for (let e = 0; e < c; e++) B[(n + i) * c + e] = A[v * c + e] * (um && e < 3 ? -1 : 1); }); return B; };
  return { ...T, n: n + L.length, P: laenger(T.P, 3), Q: laenger(T.Q, 3), W: laenger(T.W, 5, true), F: laenger(T.F, 3), dazu: (I, l) => { if (!l) return Uint32Array.from(I); const N = [...I]; for (let i = 0; i < l.length; i += 3) N.push(neu[l[i]], neu[l[i + 2]], neu[l[i + 1]]); return Uint32Array.from(N); } };
}
for (const top of J.scenes[0].nodes) {
  const name = J.nodes[top].name, kurz = name.replace(/_(mittel|fern|rand)$/, ''); if (/_Wolke_|RoofTower|_Treppe/.test(name)) continue;
  if (name === kurz && (namen.has(kurz + '_fern') || namen.has(kurz + '_mittel'))) continue; if (/_mittel$/.test(name) && namen.has(kurz + '_fern')) continue;   // in der Ferne steht dort die eigene Fassung
  const L = []; (function geh(i) { const q = J.nodes[i]; if (q.mesh !== undefined) for (const p of J.meshes[q.mesh].primitives) L.push({ ...netzteil(G, p), laub: /Leaves|Grass|Laub/.test(J.materials[p.material]?.name || '') }); (q.children || []).forEach(geh); })(top);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { P } of L) P.forEach((x, i) => { lo[i % 3] = Math.min(lo[i % 3], x); hi[i % 3] = Math.max(hi[i % 3], x); }); const d = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  L.forEach((T0, i) => {
    const e = F.get(name + '|' + i), r = R.get(name + '|' + i), passt = (q) => q && q.e === T0.n && q.z === T0.I.length, l = passt(e) ? e.L : [null, null, null, null], S = passt(r) ? r.L : [null, null, null, null];
    let T = T0, dazu = (I) => Uint32Array.from(I); if (S.some(Boolean)) { const X = samtRueck(T0, S); if (X) { T = X; dazu = X.dazu; } }
    const I = l[2] ? dazu(l[2], S[3]) : l[1] ? dazu(l[1], S[2]) : dazu(T0.I, S[0]), z = I.length / 3, nahZ = dazu(T0.I, S[0]).length; if (z < 14 || T.n > 65535) return;
    const g = d > 60 ? 0.008 * d : Math.min(f, 0.03 + 0.03 * d), Z = { ...T, I }; let N = vereinfache(Z, z * a, g, 0.01, GU, T.F ? GF : 0);
    if (!T.laub) N = schuetze(Z, N, g, 0.01, GU, T.F ? GF : 0, 0.3, false, 0.09);   // Körper ab 30 cm bleiben stehen
    const sauber = (l) => !T.W || schmier(T, l) <= schmier(T, I) + 0.02 * dichte(T).flaeche;   // sonst zöge sich das Farbbild zu Streifen
    if (!sauber(N)) { N = I; strich.push(name + '|' + i); }
    if (N.length > I.length * 0.62) { const M = klumpen(T, I, z * a, T.laub || /Kette/.test(name) ? g * 1.8 : g * 0.7); if (M.length < N.length * 0.85 && sauber(M)) N = M; }
    const b = BILD.get(name + '|' + i), B = passt(b) && b.L[0]; if (B && B.length && B.length < N.length) N = B;
    if (N.length > I.length * 0.8 || !N.length) return; vor += z; nach += N.length / 3; aus.push([name + '|' + i, z, N.length / 3]);
    kopf.push([name, i, T.n, nahZ, ab, N.length]); daten.push(Buffer.from(Uint16Array.from(N).buffer)); ab += N.length;
  });
}
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(ziel, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten]));
console.log(ziel.split('/').pop(), kopf.length, 'Teile, Dreiecke', Math.round(vor), '→', Math.round(nach), '·', fs.statSync(ziel).size, 'Byte'); if (strich.length) console.log('  Streifen, nur gröber zusammengefasst oder ausgelassen:', strich.join(' ')); if (process.env.LAUT) console.log(aus.sort((p, q) => q[1] - q[2] - p[1] + p[2]).slice(0, 40).map(q => `${q[0]} ${q[1]}→${q[2]}`).join(' · '));
