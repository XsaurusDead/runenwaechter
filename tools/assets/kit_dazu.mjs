// Bausteine aus einem fertig gepackten Kit in ein anderes gepacktes Kit übernehmen (z. B. neue Pflanzen in <kit>_plus.glb). Die gepackten Daten werden
// unverändert übernommen, Stoffe nach Namen zugeordnet; Bilder kommen nicht mit. Gleichnamige Bausteine im Ziel werden ersetzt (alte Daten vorher mit teilkit entfernen).
//   node kit_dazu.mjs ziel.glb quelle.glb Name Name …      (danach stufen.mjs / weitstufe.mjs für das Ziel neu laufen lassen)
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs'; const [ziel, quelle, ...N] = process.argv.slice(2);
const lies = (p) => { const b = lesePackung(p), n = b.readUInt32LE(12); return { J: JSON.parse(b.subarray(20, 20 + n)), B: b.subarray(28 + n, 28 + n + b.readUInt32LE(20 + n)) }; };
const Z = lies(ziel), Q = lies(quelle), J = Z.J, V = Q.J, out = [Z.B]; let len = Z.B.length; const MESH = 'EXT_meshopt_compression';
const da = new Set(N), alt = J.scenes[0].nodes.length; J.scenes[0].nodes = J.scenes[0].nodes.filter(i => !da.has(J.nodes[i].name)); const weg = alt - J.scenes[0].nodes.length;
const vn = new Map(), an = new Map(), mn = new Map(), sn = new Map(J.materials.map((m, i) => [m.name, i])), leer = J.buffers.length > 1 ? 1 : null;
const auf = (n) => { const p = (4 - len % 4) % 4; if (p) { out.push(Buffer.alloc(p)); len += p; } const o = len; len += n; return o; };
const sicht = (i) => { if (!vn.has(i)) { const v = structuredClone(V.bufferViews[i]), x = v.extensions?.[MESH]; if (x) { const u = Q.B.subarray(x.byteOffset || 0, (x.byteOffset || 0) + x.byteLength); x.byteOffset = auf(u.length); x.buffer = 0; out.push(u); if (leer !== null) { const B = J.buffers[leer]; v.buffer = leer; v.byteOffset = B.byteLength; B.byteLength += (v.byteLength + 3) & ~3; } } else { const u = Q.B.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); v.byteOffset = auf(u.length); v.buffer = 0; out.push(u); } vn.set(i, J.bufferViews.push(v) - 1); } return vn.get(i); };
const zugriff = (i) => { if (!an.has(i)) an.set(i, J.accessors.push({ ...V.accessors[i], bufferView: sicht(V.accessors[i].bufferView) }) - 1); return an.get(i); };
const stoff = (i) => { const m = V.materials[i]; if (!sn.has(m.name)) { const q = structuredClone(m); delete q.normalTexture; delete q.emissiveTexture; if (q.pbrMetallicRoughness) delete q.pbrMetallicRoughness.baseColorTexture; sn.set(m.name, J.materials.push(q) - 1); } return sn.get(m.name); };
const netz = (i) => { if (!mn.has(i)) { const m = V.meshes[i]; mn.set(i, J.meshes.push({ ...m, primitives: m.primitives.map(p => ({ ...p, indices: zugriff(p.indices), attributes: Object.fromEntries(Object.entries(p.attributes).map(([k, x]) => [k, zugriff(x)])), material: stoff(p.material) })) }) - 1); } return mn.get(i); };
const knoten = (i) => { const q = structuredClone(V.nodes[i]); if (q.mesh !== undefined) q.mesh = netz(q.mesh); if (q.children) q.children = q.children.map(knoten); return J.nodes.push(q) - 1; };
let zahl = 0; for (const i of V.scenes[0].nodes) if (da.has(V.nodes[i].name)) { J.scenes[0].nodes.push(knoten(i)); zahl++; } if (zahl !== N.length) throw new Error(`nur ${zahl} von ${N.length} Bausteinen gefunden`);
for (const k of ['extensionsUsed', 'extensionsRequired']) { const e = new Set([...(J[k] || []), ...(V[k] || []).filter(x => !/texture/.test(x))]); if (e.size) J[k] = [...e]; }
const p = (4 - len % 4) % 4; if (p) { out.push(Buffer.alloc(p)); len += p; } J.buffers[0].byteLength = len;
const js = Buffer.from(JSON.stringify(J)), jp = (4 - js.length % 4) % 4, H = Buffer.alloc(20), B8 = Buffer.alloc(8); H.write('glTF', 0); H.writeUInt32LE(2, 4); H.writeUInt32LE(28 + js.length + jp + len, 8); H.writeUInt32LE(js.length + jp, 12); H.write('JSON', 16); B8.writeUInt32LE(len, 0); B8.write('BIN\0', 4);
fs.writeFileSync(ziel, Buffer.concat([H, js, Buffer.alloc(jp, 32), B8, ...out])); console.log(zahl, 'Bausteine übernommen,', weg, 'ersetzt ·', fs.statSync(ziel).size, 'Byte');
