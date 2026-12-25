// Einzelmodelle (volle Fassung, ein GLB je Baustein) zu einem Kit ohne Bilder zusammenlegen: Vorstufe für die feinen PC-Zusatzkits (<kit>_plus.glb).
//   node voll_kit.mjs ziel.glb kit.glb Ordner Name Name …      Namen mit Vorsatz (RK_Kiste); Knoten, Bewegung und „ersetzt“ wie im Kit. Danach kit_schonend.mjs, glb_pack.mjs, stufen.mjs
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs'; const [ziel, kit, ordner, ...N] = process.argv.slice(2);
const lies = (p) => { const b = lesePackung(p), n = b.readUInt32LE(12); return { J: JSON.parse(b.subarray(20, 20 + n)), B: b.subarray(28 + n) }; };
const K = lies(kit).J, oben = new Map(K.scenes[0].nodes.map(i => [K.nodes[i].name, K.nodes[i]])), stoffe = [], sn = new Map(), J = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: stoffe, accessors: [], bufferViews: [] }, out = []; let len = 0;
const stoff = (m) => { if (!sn.has(m.name)) { const q = structuredClone(m); delete q.normalTexture; delete q.emissiveTexture; if (q.pbrMetallicRoughness) delete q.pbrMetallicRoughness.baseColorTexture; sn.set(m.name, stoffe.push(q) - 1); } return sn.get(m.name); };
const ext = new Set();
for (const n of N) {
  const { J: V, B } = lies(`${ordner}/${n}.glb`), nv = J.bufferViews.length, na = J.accessors.length, nm = J.meshes.length, nk = J.nodes.length; (V.extensionsUsed || []).forEach(x => ext.add(x));
  const bild = new Set((V.images || []).map(i => i.bufferView)); (V.bufferViews || []).forEach((v, i) => { const q = { ...v, buffer: 0 }; if (bild.has(i)) { q.byteOffset = 0; q.byteLength = 4; J.bufferViews.push(q); return; } const u = B.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), pad = (4 - u.length % 4) % 4; q.byteOffset = len; out.push(u, Buffer.alloc(pad)); len += u.length + pad; J.bufferViews.push(q); });
  for (const a of V.accessors) J.accessors.push({ ...a, bufferView: a.bufferView + nv });
  for (const m of V.meshes) J.meshes.push({ ...m, weights: undefined, primitives: m.primitives.map(p => ({ ...p, targets: undefined, indices: p.indices + na, attributes: Object.fromEntries(Object.entries(p.attributes).map(([k, i]) => [k, i + na])), material: stoff(V.materials[p.material]) })) });
  for (const q of V.nodes) { const k = { ...q }; if (k.mesh !== undefined) k.mesh += nm; if (k.children) k.children = k.children.map(i => i + nk); delete k.skin; J.nodes.push(k); }
  J.scenes[0].nodes.push(J.nodes.push({ ...(oben.get(n)?.extras ? { extras: oben.get(n).extras } : {}), name: n, children: V.scenes[0].nodes.map(i => i + nk) }) - 1);
}
J.buffers = [{ byteLength: len }]; const e = [...ext].filter(x => !/texture/.test(x)); if (e.length) J.extensionsUsed = J.extensionsRequired = e;
const js = Buffer.from(JSON.stringify(J)), jp = (4 - js.length % 4) % 4, H = Buffer.alloc(20), B8 = Buffer.alloc(8); H.write('glTF', 0); H.writeUInt32LE(2, 4); H.writeUInt32LE(28 + js.length + jp + len, 8); H.writeUInt32LE(js.length + jp, 12); H.write('JSON', 16); B8.writeUInt32LE(len, 0); B8.write('BIN\0', 4);
fs.writeFileSync(ziel, Buffer.concat([H, js, Buffer.alloc(jp, 32), B8, ...out])); console.log(N.length, 'Bausteine', (len / 1e6).toFixed(1), 'MB');
