// Ein Kit in zwei Dateien teilen: node glb_teilen.mjs kit.glb "Name1 Name2 …" auswahl.glb rest.glb
// Bilder, die in beiden Teilen vorkommen, erkennt der Lader an der Prüfsumme im Bildnamen (#…) und hält sie nur einmal im Speicher.
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs'; import crypto from 'crypto';
const [src, namen, a, b] = process.argv.slice(2), wahl = new Set(namen.split(/\s+/)), S = lesePackung(src), jl = S.readUInt32LE(12), text = S.subarray(20, 20 + jl).toString('utf8'), BIN = S.subarray(28 + jl), EXT = 'EXT_meshopt_compression';
for (const [ziel, drin] of [[a, (n) => wahl.has(n)], [b, (n) => !wahl.has(n)]]) {
  const J = JSON.parse(text), neu = {}, nimm = (art, i) => { const m = neu[art] ||= new Map(); if (!m.has(i)) m.set(i, m.size); return m.get(i); };
  const knoten = (i) => { const k = J.nodes[i]; if (k.mesh !== undefined) k.mesh = nimm('meshes', k.mesh); if (k.children) k.children = k.children.map(knoten); return nimm('nodes', i); };
  if (J.skins || J.animations?.length) throw new Error('nur für Kits ohne Skelette und Bewegungen');
  J.scenes[0].nodes = J.scenes[0].nodes.filter(i => drin(J.nodes[i].name)).map(knoten);
  const fertig = (art, fn) => { J[art] = [...(neu[art]?.keys() || [])].map(i => { const o = J[art][i]; fn?.(o); return o; }); if (!J[art].length) delete J[art]; };
  fertig('nodes'); fertig('meshes', m => m.primitives.forEach(p => { for (const k in p.attributes) p.attributes[k] = nimm('accessors', p.attributes[k]); if (p.indices !== undefined) p.indices = nimm('accessors', p.indices); if (p.material !== undefined) p.material = nimm('materials', p.material); }));
  const tex = (o) => { for (const [k, v] of Object.entries(o)) if (v && typeof v === 'object') { if (/Texture$/.test(k) && v.index !== undefined) v.index = nimm('textures', v.index); tex(v); } };
  fertig('materials', tex); const bild = (t) => { if (t.source !== undefined) t.source = nimm('images', t.source); for (const e of Object.values(t.extensions || {})) if (e.source !== undefined) e.source = nimm('images', e.source); }; if (J.textures) fertig('textures', bild);
  const teile = []; let len = 0; const put = (o, n) => { const p = len, d = BIN.subarray(o, o + n), pad = (4 - n % 4) % 4; teile.push(d, Buffer.alloc(pad)); len += n + pad; return p; };
  fertig('accessors', x => { x.bufferView = nimm('bufferViews', x.bufferView); });
  if (J.images) fertig('images', x => { const v = J.bufferViews[x.bufferView], d = BIN.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); x.name = `${(x.name || '').replace(/#\w+$/, '')}#${crypto.createHash('sha1').update(d).digest('hex').slice(0, 10)}`; x.bufferView = nimm('bufferViews', x.bufferView); });
  fertig('bufferViews', v => { const e = v.extensions?.[EXT]; if (e) e.byteOffset = put(e.byteOffset || 0, e.byteLength); else v.byteOffset = put(v.byteOffset || 0, v.byteLength); }); J.buffers[0].byteLength = len;
  let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]); const bin = Buffer.concat(teile), kopf = Buffer.alloc(20), bh = Buffer.alloc(8); kopf.write('glTF', 0); kopf.writeUInt32LE(2, 4); kopf.writeUInt32LE(28 + js.length + bin.length, 8); kopf.writeUInt32LE(js.length, 12); kopf.write('JSON', 16); bh.writeUInt32LE(bin.length, 0); bh.write('BIN\0', 4);
  fs.writeFileSync(ziel, Buffer.concat([kopf, js, bh, bin])); console.log(ziel.split('/').pop(), J.scenes[0].nodes.length, 'Bausteine', ((28 + js.length + bin.length) / 1024).toFixed(0), 'KB,', J.images?.length || 0, 'Bilder');
}
