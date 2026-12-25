// Fernlisten für Figuren mit Skelett, direkt in der GLB-Datei: zu jedem Netz kürzere Dreieckslisten auf denselben Ecken (Gewichte und Bewegung bleiben gültig).
// Die Listen hängen als eigene Zugriffe an der Datei; primitive.extras.fern = [Zugriff, …], die feinste zuerst. Gelesen von fernlisten() in mages.js.
//   MESHOPT=… node figurfern.mjs Fehler[,Fehler…] datei.glb …     (Fehler in Metern; nach jeder Änderung an einer Figur neu ausführen, vorhandene Listen werden ersetzt)
//   Quest: node figurfern.mjs .011 …_mobil.glb     PC: node figurfern.mjs .005,.011 ….glb
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { lies, netzteil, vereinfache } from './glb_lesen.mjs';
const { MeshoptEncoder: E } = await import(pathToFileURL(path.resolve(process.env.MESHOPT, 'meshopt_encoder.module.js')).href); await E.ready; const EXT = 'EXT_meshopt_compression';
const FE = process.argv[2].split(',').map(Number), S = FE.map(() => 0); let S0 = 0, n = 0, mehr = 0;
for (const d of process.argv.slice(3)) {
  let roh = lesePackung(d), jl = roh.readUInt32LE(12), J = JSON.parse(roh.subarray(20, 20 + jl)), bin = roh.subarray(28 + jl, 28 + jl + J.buffers[0].byteLength); const vorher = roh.length;
  if (J.asset.extras?.fern) { const [v, a, b0, b1] = J.asset.extras.fern; J.bufferViews.length = v; J.accessors.length = a; bin = bin.subarray(0, b0); J.buffers[0].byteLength = b0; J.buffers[1].byteLength = b1; for (const m of J.meshes) for (const p of m.primitives) if (p.extras) delete p.extras.fern; }
  J.asset.extras = { ...J.asset.extras, fern: [J.bufferViews.length, J.accessors.length, J.buffers[0].byteLength, J.buffers[1].byteLength] };
  const G = lies(d), stuecke = [Buffer.from(bin)]; let len = bin.length, fall = J.buffers[1].byteLength; const da = new Map(); const fuell = () => { const p = (4 - len % 4) % 4; if (p) { stuecke.push(Buffer.alloc(p)); len += p; } }; fuell(); fall = Math.ceil(fall / 4) * 4;
  const alle = J.meshes.flatMap(m => m.primitives);
  for (const p of alle) {
    if (da.has(p.indices)) { p.extras = { ...p.extras, fern: da.get(p.indices) }; continue; } const T = netzteil(G, p), z = T.I.length / 3; if (z < 150) continue;
    const L = FE.map(f => vereinfache(T, 40, f, 0.002, 0.4));   // die Texturlage zählt stark, sonst zieht der Vereinfacher Farben über die Nähte
    S0 += z; L.forEach((N, i) => { S[i] += N.length / 3; });
    const fern = L.map(N => { const A = T.n > 65535 ? Uint32Array.from(N) : Uint16Array.from(N), sz = A.BYTES_PER_ELEMENT, enc = E.encodeGltfBuffer(new Uint8Array(A.buffer), A.length, sz, 'TRIANGLES'); fuell(); J.bufferViews.push({ buffer: 1, byteOffset: fall, byteLength: A.byteLength, target: 34963, extensions: { [EXT]: { buffer: 0, byteOffset: len, byteLength: enc.length, byteStride: sz, count: A.length, mode: 'TRIANGLES' } } }); stuecke.push(Buffer.from(enc)); len += enc.length; fall = Math.ceil((fall + A.byteLength) / 4) * 4;
      J.accessors.push({ bufferView: J.bufferViews.length - 1, componentType: sz === 4 ? 5125 : 5123, count: A.length, type: 'SCALAR' }); return J.accessors.length - 1; });
    p.extras = { ...p.extras, fern }; da.set(p.indices, fern);
  }
  fuell(); J.buffers[0].byteLength = len; J.buffers[1].byteLength = fall; const K0 = Buffer.from(JSON.stringify(J)), K = Buffer.concat([K0, Buffer.alloc((4 - K0.length % 4) % 4, 32)]), kopf = Buffer.alloc(20), k2 = Buffer.alloc(8), ges = 28 + K.length + len;
  kopf.write('glTF', 0); kopf.writeUInt32LE(2, 4); kopf.writeUInt32LE(ges, 8); kopf.writeUInt32LE(K.length, 12); kopf.write('JSON', 16); k2.writeUInt32LE(len, 0); k2.write('BIN\0', 4); const aus = Buffer.concat([kopf, K, k2, ...stuecke]); fs.writeFileSync(d, aus); n++; mehr += aus.length - vorher;
}
console.log(n, 'Figuren, Dreiecke im Mittel', [S0, ...S].map(x => Math.round(x / n)).join(' → '), '· mehr Bytes je Datei', Math.round(mehr / n));
