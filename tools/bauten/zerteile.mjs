// Große Bausteine (über 62000 Ecken) in zwei Netze desselben Bausteins teilen: untere und obere Hälfte, immer ganze lose Stücke. Läuft vor glb_pack.mjs.
//   node zerteile.mjs a.glb a_mobil.glb …   (ungepackte GLB aus werk.py)
import { lesen as lesePackung } from '../assets/packen.mjs';
import fs from 'fs';
for (const datei of process.argv.slice(2)) {
  const b = lesePackung(datei), n = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + n)); let BIN = b.subarray(28 + n), da = 0; if ((J.extensionsUsed || []).includes('EXT_meshopt_compression')) throw new Error('schon gepackt: ' + datei);
  const les = (i) => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], o = (v.byteOffset || 0) + (a.byteOffset || 0); return a.componentType === 5126 ? new Float32Array(BIN.buffer.slice(BIN.byteOffset + o, BIN.byteOffset + o + a.count * 12)) : Uint32Array.from(a.componentType === 5125 ? new Uint32Array(BIN.buffer.slice(BIN.byteOffset + o, BIN.byteOffset + o + a.count * 4)) : new Uint16Array(BIN.buffer.slice(BIN.byteOffset + o, BIN.byteOffset + o + a.count * 2))); };
  for (const m of J.meshes) for (const p of [...m.primitives]) {
    const z = J.accessors[p.attributes.POSITION].count; if (z < 62000) continue; const P = les(p.attributes.POSITION), I = les(p.indices), V = new Int32Array(z), je = new Map(), w = (i) => { while (V[i] !== i) i = V[i] = V[V[i]]; return i; };
    for (let i = 0; i < z; i++) { const k = P[i * 3] + ',' + P[i * 3 + 1] + ',' + P[i * 3 + 2]; if (!je.has(k)) je.set(k, i); V[i] = je.get(k); } for (let t = 0; t < I.length; t += 3) { const a = w(I[t]); V[w(I[t + 1])] = a; V[w(I[t + 2])] = a; }
    const H = new Map(); for (let i = 0; i < z; i++) { const q = w(i), h = H.get(q) || [0, 0]; h[0] += P[i * 3 + 1]; h[1]++; H.set(q, h); } const L = [...H.values()].map(h => [h[0] / h[1], h[1]]).sort((a, c) => a[0] - c[0]); let s = 0, g = 0; for (const [h, c] of L) { s += c; if (s > z / 2) { g = h; break; } }
    const T = [[], []]; for (let t = 0; t < I.length; t += 3) { const h = H.get(w(I[t])); T[h[0] / h[1] < g ? 0 : 1].push(I[t], I[t + 1], I[t + 2]); }
    const neu = T.map(l => { const d = Buffer.from(Uint32Array.from(l).buffer), auf = (4 - BIN.length % 4) % 4; J.bufferViews.push({ buffer: 0, byteOffset: BIN.length + auf, byteLength: d.length }); BIN = Buffer.concat([BIN, Buffer.alloc(auf), d]); J.accessors.push({ bufferView: J.bufferViews.length - 1, componentType: 5125, count: l.length, type: 'SCALAR' }); return { attributes: { ...p.attributes }, indices: J.accessors.length - 1, material: p.material }; });
    m.primitives.splice(m.primitives.indexOf(p), 1, ...neu); da++; console.log(datei.split('/').pop(), m.name, 'geteilt bei', g.toFixed(1), 'm:', T.map(l => l.length / 3).join(' + '), 'Dreiecke');
  }
  if (!da) continue; J.buffers[0].byteLength = BIN.length; let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]); const bn = Buffer.concat([BIN, Buffer.alloc((4 - BIN.length % 4) % 4)]), K = Buffer.alloc(20), B = Buffer.alloc(8);
  K.write('glTF', 0); K.writeUInt32LE(2, 4); K.writeUInt32LE(28 + js.length + bn.length, 8); K.writeUInt32LE(js.length, 12); K.write('JSON', 16); B.writeUInt32LE(bn.length, 0); B.write('BIN\0', 4); fs.writeFileSync(datei, Buffer.concat([K, js, B, bn]));
}
