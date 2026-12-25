// Nimmt Stücke eines Arena-Bausteins heraus (alte Statuen, an deren Stelle die Figuren aus figuren<Nr>.py treten): in a<Nr>.glb, a<Nr>_mobil.glb, a<Nr>_fern.bin
// und a<Nr>_rueck.bin fallen die Dreiecke weg, Ecken, Bilder und alle anderen Listen bleiben unverändert. Ein Stück = zusammenhängendes Netz, das ganz im Kasten liegt.
//   MESHOPT=<meshoptimizer 0.22> node figurraus.mjs <Ordner arena> <Nr> <Baustein>:x0,y0,z0,x1,y1,z1[:x0,…] …      LISTE=1 zeigt nur die Stücke (mit × = fällt weg)
import { lesen as lesePackung } from '../assets/packen.mjs';
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { lies } from '../assets/glb_lesen.mjs';
const { MeshoptEncoder: E } = await import(pathToFileURL(path.resolve(process.env.MESHOPT || 'node_modules/meshoptimizer', 'meshopt_encoder.module.js')).href); await E.ready;
const [ordner, nr, ...wahl] = process.argv.slice(2), W = Object.fromEntries(wahl.map(w => { const [n, ...k] = w.split(':'); return [n, k.map(q => q.split(',').map(Number))]; })), WEG = {};
for (const art of ['', '_mobil']) {
  const datei = `${ordner}/a${nr}${art}.glb`, G = lies(datei), { J } = G, b = lesePackung(datei), n = b.readUInt32LE(12), BIN = b.subarray(28 + n), neu = new Map();
  for (const q of J.nodes) {
    const kaesten = W[q.name]; if (!kaesten) continue; const p = J.meshes[q.mesh].primitives[0], I = G.les(p.indices).A, P = G.komma(G.les(p.attributes.POSITION)), z = P.length / 3, V = new Int32Array(z), je = new Map(), w = (i) => { while (V[i] !== i) i = V[i] = V[V[i]]; return i; };
    for (let i = 0; i < z; i++) { const k = [0, 1, 2].map(e => Math.round(P[i * 3 + e] * 2000)).join(); if (!je.has(k)) je.set(k, i); V[i] = je.get(k); } for (let t = 0; t < I.length; t += 3) { const a = w(I[t]); V[w(I[t + 1])] = a; V[w(I[t + 2])] = a; }
    const S = new Map(); for (let t = 0; t < I.length; t += 3) { const r = w(I[t]); if (!S.has(r)) S.set(r, { a: [1e9, 1e9, 1e9], b: [-1e9, -1e9, -1e9], n: 0 }); const s = S.get(r); s.n++; for (let k = 0; k < 3; k++) for (let e = 0; e < 3; e++) { const x = P[I[t + k] * 3 + e]; s.a[e] = Math.min(s.a[e], x); s.b[e] = Math.max(s.b[e], x); } }
    for (const s of S.values()) s.weg = kaesten.some(k => s.a.every((x, e) => x >= k[e]) && s.b.every((x, e) => x <= k[e + 3]));
    if (process.env.LISTE && !art) for (const s of [...S.values()].sort((a, b) => b.n - a.n)) console.log(s.weg ? '×' : '·', String(s.n).padStart(5), s.a.map(x => x.toFixed(2)).join(' '), '|', s.b.map(x => x.toFixed(2)).join(' '));
    const weg = new Uint8Array(z); for (let i = 0; i < z; i++) weg[i] = S.get(w(i))?.weg ? 1 : 0; const J2 = []; for (let t = 0; t < I.length; t += 3) if (!weg[I[t]]) J2.push(I[t], I[t + 1], I[t + 2]);
    WEG[q.name] ??= { weg, alt: I.length, neu: J2.length }; if (WEG[q.name].alt !== I.length) throw new Error('PC und Quest passen nicht zusammen: ' + q.name); neu.set(J.accessors[p.indices].bufferView, Uint16Array.from(J2)); J.accessors[p.indices].count = J2.length; console.log(datei.split('/').pop(), q.name, I.length / 3, '→', J2.length / 3);
  }
  if (process.env.LISTE) continue;
  const teile = []; let ab = 0, leer = 0; J.bufferViews.forEach((v, i) => {
    const e = v.extensions?.EXT_meshopt_compression, q = e || v; let roh = BIN.subarray(q.byteOffset || 0, (q.byteOffset || 0) + q.byteLength);
    if (neu.has(i)) { const I = neu.get(i); roh = Buffer.from(E.encodeGltfBuffer(new Uint8Array(I.buffer), I.length, 2, 'TRIANGLES')); e.count = I.length; v.byteLength = I.length * 2; }
    q.byteOffset = ab; q.byteLength = roh.length; const pad = (4 - roh.length % 4) % 4; teile.push(roh, Buffer.alloc(pad)); ab += roh.length + pad; if (e) { v.byteOffset = leer; leer += v.byteLength + (4 - v.byteLength % 4) % 4; }
  });
  J.buffers[0].byteLength = ab; J.buffers[1].byteLength = leer; let j = Buffer.from(JSON.stringify(J)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const K = Buffer.alloc(20); K.write('glTF'); K.writeUInt32LE(2, 4); K.writeUInt32LE(28 + j.length + ab, 8); K.writeUInt32LE(j.length, 12); K.write('JSON', 16); const M = Buffer.alloc(8); M.writeUInt32LE(ab, 0); M.write('BIN\0', 4); fs.writeFileSync(datei, Buffer.concat([K, j, M, ...teile]));
}
if (!process.env.LISTE) for (const art of ['fern', 'rueck']) {
  const datei = `${ordner}/a${nr}_${art}.bin`; if (!fs.existsSync(datei)) continue; const B = lesePackung(datei), n = B.readUInt32LE(0), D = new Uint16Array(B.buffer.slice(B.byteOffset + 4 + n, B.byteOffset + B.length)), kopf = [], daten = []; let ab = 0, z = 0;
  for (const [name, i, ecken, zahl, ...L] of JSON.parse(B.subarray(4, 4 + n))) {
    const w = WEG[name]; if (w && (w.weg.length !== ecken || w.alt !== zahl)) throw new Error('Liste passt nicht: ' + name); const e = [name, i, ecken, w ? w.neu : zahl];
    for (let k = 0; k < L.length; k += 2) { if (L[k] < 0 || !L[k + 1]) { e.push(L[k], L[k + 1]); continue; } let I = D.subarray(L[k], L[k] + L[k + 1]); if (w) { const O = []; for (let t = 0; t < I.length; t += 3) if (!w.weg[I[t]]) O.push(I[t], I[t + 1], I[t + 2]); z += (I.length - O.length) / 3; I = Uint16Array.from(O); } e.push(ab, I.length); daten.push(Buffer.from(I.buffer, I.byteOffset, I.byteLength)); ab += I.length; } kopf.push(e);
  }
  const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(datei, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten])); console.log(path.basename(datei), z, 'Dreiecke weniger');
}
