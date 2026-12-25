// GLB-Dateien fürs Netz verkleinern (Meshopt, EXT_meshopt_compression). Aufruf:
//   npm i meshoptimizer@0.22.0            (einmal, in einem Ordner außerhalb des Projekts; MESHOPT=<dessen node_modules/meshoptimizer>)
//   node glb_pack.mjs [--flach] [--ordnung[=Regex]] datei.glb [weitere …]      überschreibt die Dateien
// --flach:   flach schattierte Netze ohne Normalen speichern (three setzt dann flatShading) und gleiche Ecken teilen
// --ordnung: Ecken und Dreiecke bleiben in ihrer Reihenfolge (nötig, wenn der Code Teile nach ihr einfärbt); mit Regex nur bei Knoten,
//            deren Name passt
// Lagen auf 17, Farben und Normalen auf 12 Bit genau; Indizes, Gewichte, Zeiten und Bilder bleiben unverändert.
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const lib = process.env.MESHOPT || 'node_modules/meshoptimizer', load = (n) => import(pathToFileURL(path.resolve(lib, n)).href);
const { MeshoptEncoder: E } = await load('meshopt_encoder.module.js'), { MeshoptDecoder: D } = await load('meshopt_decoder.module.js'); await E.ready; await D.ready;
const args = process.argv.slice(2), FLACH = args.includes('--flach'), FOLGE = args.find(a => a.startsWith('--ordnung')), NUR = FOLGE?.includes('=') ? new RegExp(FOLGE.slice(10)) : null, files = args.filter(a => !a.startsWith('--'));
const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, EXT = 'EXT_meshopt_compression';

for (const file of files) {
  const src = lesePackung(file), jl = src.readUInt32LE(12), J = JSON.parse(src.subarray(20, 20 + jl).toString('utf8')), BIN = src.subarray(28 + jl);
  if (J.extensionsUsed?.includes(EXT)) { console.log(path.basename(file), 'ist schon gepackt'); continue; }
  const read = (i) => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], T = CT[a.componentType], c = NC[a.type], st = v.byteStride || c * T.BYTES_PER_ELEMENT, o = (v.byteOffset || 0) + (a.byteOffset || 0), out = new T(a.count * c), dv = new DataView(BIN.buffer, BIN.byteOffset, BIN.byteLength), B = T.BYTES_PER_ELEMENT, get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
    for (let k = 0; k < a.count; k++) for (let e = 0; e < c; e++) out[k * c + e] = dv[get](o + k * st + e * B, true); return { A: out, c, ct: a.componentType, n: a.count, norm: !!a.normalized, type: a.type }; };
  const chunks = [], views = [], accs = []; let len = 0, fall = 0, maxErr = 0;
  const put = (u8) => { const o = len; chunks.push(u8); len += u8.length; const pad = (4 - len % 4) % 4; if (pad) { chunks.push(new Uint8Array(pad)); len += pad; } return o; };
  // ein Merkmal als eigene, gepackte Ansicht; bits: Genauigkeit für Kommazahlen (0 = verlustfrei)
  const attr = (x, bits, mode = 'SharedComponent', target = 34962, minmax = false) => {
    const eb = x.A.BYTES_PER_ELEMENT * x.c, st = Math.ceil(eb / 4) * 4; let raw = new Uint8Array(x.n * st); const s = new Uint8Array(x.A.buffer, x.A.byteOffset, x.A.byteLength); if (st === eb) raw.set(s); else for (let i = 0; i < x.n; i++) raw.set(s.subarray(i * eb, i * eb + eb), i * st);
    const exp = bits > 0 && x.ct === 5126, inp = exp ? E.encodeFilterExp(new Float32Array(raw.buffer), x.n, st, bits, mode) : raw, enc = E.encodeGltfBuffer(inp, x.n, st, 'ATTRIBUTES'), view = { buffer: 1, byteOffset: fall, byteLength: x.n * st, ...(st !== eb || target === 34962 ? { byteStride: st } : {}), ...(target ? { target } : {}), extensions: { [EXT]: { buffer: 0, byteOffset: put(enc), byteLength: enc.length, byteStride: st, count: x.n, mode: 'ATTRIBUTES', ...(exp ? { filter: 'EXPONENTIAL' } : {}) } } };
    fall += x.n * st; views.push(view); const acc = { bufferView: views.length - 1, componentType: x.ct, count: x.n, type: x.type, ...(x.norm ? { normalized: true } : {}) };
    const dec = new Uint8Array(x.n * st); D.decodeGltfBuffer(dec, x.n, st, enc, 'ATTRIBUTES', exp ? 'EXPONENTIAL' : 'NONE');
    if (exp) { const F = new Float32Array(dec.buffer); for (let i = 0; i < F.length; i++) maxErr = Math.max(maxErr, Math.abs(F[i] - x.A[i]) / Math.max(1, Math.abs(x.A[i]))); } else if (Buffer.compare(Buffer.from(dec), Buffer.from(raw))) throw new Error('Dekodierung stimmt nicht: ' + file);
    if (minmax) { const V = new CT[x.ct](dec.buffer), w = st / x.A.BYTES_PER_ELEMENT, lo = Array(x.c).fill(Infinity), hi = Array(x.c).fill(-Infinity); for (let i = 0; i < x.n; i++) for (let e = 0; e < x.c; e++) { const q = V[i * w + e]; if (q < lo[e]) lo[e] = q; if (q > hi[e]) hi[e] = q; } acc.min = lo; acc.max = hi; }
    accs.push(acc); return accs.length - 1; };
  const index = (I, n, ORDNUNG) => { const T = n > 65535 ? Uint32Array : Uint16Array, A = new T(I), mode = ORDNUNG ? 'INDICES' : 'TRIANGLES', sz = T.BYTES_PER_ELEMENT, enc = E.encodeGltfBuffer(new Uint8Array(A.buffer), A.length, sz, mode);
    views.push({ buffer: 1, byteOffset: fall, byteLength: A.byteLength, target: 34963, extensions: { [EXT]: { buffer: 0, byteOffset: put(enc), byteLength: enc.length, byteStride: sz, count: A.length, mode } } }); fall += Math.ceil(A.byteLength / 4) * 4; accs.push({ bufferView: views.length - 1, componentType: sz === 4 ? 5125 : 5123, count: A.length, type: 'SCALAR' }); return accs.length - 1; };

  // ---- Netze
  const done = new Map(); let ev = 0, en = 0;
  const namen = (J.meshes || []).map(() => []); const lauf = (i, oben) => { const k = J.nodes[i], n = [...oben, k.name || '']; if (k.mesh !== undefined) namen[k.mesh].push(...n); for (const c of k.children || []) lauf(c, n); }; for (const s of J.scenes || []) for (const i of s.nodes || []) lauf(i, []);
  for (const [mi, m] of (J.meshes || []).entries()) for (const p of m.primitives) {
    const ORDNUNG = !!FOLGE && (!NUR || namen[mi].some(n => NUR.test(n)));
    const key = JSON.stringify([p.attributes, p.indices, p.material]); if (done.has(key)) { Object.assign(p, structuredClone(done.get(key))); continue; }
    const mat = JSON.stringify(J.materials?.[p.material] || {}), hasTex = /"index":/.test(mat), at = {}; for (const [k, i] of Object.entries(p.attributes)) at[k] = read(i); const P = at.POSITION; ev += P.n;
    let I = p.indices !== undefined ? Uint32Array.from(read(p.indices).A) : Uint32Array.from({ length: P.n }, (_, i) => i);
    for (const k of Object.keys(at)) if (/^COLOR_[1-9]/.test(k) || (/^TEXCOORD_[1-9]/.test(k) && !new RegExp('"texCoord":' + k.at(-1)).test(mat)) || (k === 'TANGENT' && !/normalTexture/.test(mat)) || (FLACH && k === 'TEXCOORD_0' && !hasTex)) delete at[k];
    if (FLACH && at.NORMAL && P.ct === 5126) { const N = at.NORMAL, A = P.A, f = N.ct === 5120 ? 1 / 127 : N.ct === 5122 ? 1 / 32767 : 1; let ok = true;
      for (let t = 0; ok && t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = A[b] - A[a], uy = A[b + 1] - A[a + 1], uz = A[b + 2] - A[a + 2], vx = A[c] - A[a], vy = A[c + 1] - A[a + 1], vz = A[c + 2] - A[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) * 0.99; if (l < 1e-9) continue; for (const i of [a, b, c]) if ((x * N.A[i] + y * N.A[i + 1] + z * N.A[i + 2]) * f < l) ok = false; }
      if (ok) delete at.NORMAL; }
    let n = P.n; const remap = (R, u) => { for (const x of Object.values(at)) { const B = new x.A.constructor(u * x.c); for (let i = 0; i < x.n; i++) if (R[i] !== 0xffffffff) for (let e = 0; e < x.c; e++) B[R[i] * x.c + e] = x.A[i * x.c + e]; x.A = B; x.n = u; } n = u; };
    if (!ORDNUNG) {
      const seen = new Map(), R = new Uint32Array(n), keys = Object.values(at); let u = 0; for (let i = 0; i < n; i++) { let k = ''; for (const x of keys) for (let e = 0; e < x.c; e++) k += (x.A[i * x.c + e] + 0) + ','; let q = seen.get(k); if (q === undefined) { q = u++; seen.set(k, q); } R[i] = q; }
      for (let i = 0; i < I.length; i++) I[i] = R[I[i]]; remap(R, u); const [R2, u2] = E.reorderMesh(I, true, true); remap(R2, u2);
    }
    en += n; const out = { attributes: {}, indices: index(I, n, ORDNUNG) };
    for (const [k, x] of Object.entries(at)) out.attributes[k] = attr(x, k === 'POSITION' ? 17 : k === 'TEXCOORD_0' ? 16 : k === 'NORMAL' || k === 'TANGENT' || k === 'COLOR_0' ? 12 : 0, k === 'NORMAL' ? 'Separate' : 'SharedComponent', 34962, k === 'POSITION');
    done.set(key, out); Object.assign(p, structuredClone(out));
  }
  // ---- Skelette und Bewegungen
  const once = new Map(), keep = (i, bits, mode) => { const k = i + '/' + bits; if (!once.has(k)) once.set(k, attr(read(i), bits, mode, 0, J.accessors[i].min !== undefined && bits === 0)); return once.get(k); };
  for (const s of J.skins || []) if (s.inverseBindMatrices !== undefined) s.inverseBindMatrices = keep(s.inverseBindMatrices, 0);
  for (const a of J.animations || []) { const ch = new Map(a.channels.map(c => [c.sampler, c.target.path])); a.samplers.forEach((s, i) => { s.input = keep(s.input, 0); s.output = keep(s.output, ch.get(i) === 'rotation' ? 15 : 17, ch.get(i) === 'rotation' ? 'Separate' : 'SharedComponent'); }); }
  // ---- Bilder
  for (const im of J.images || []) if (im.bufferView !== undefined) { const v = J.bufferViews[im.bufferView], d = BIN.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); views.push({ buffer: 0, byteOffset: put(d), byteLength: d.length }); im.bufferView = views.length - 1; }
  J.accessors = accs; J.bufferViews = views; J.buffers = [{ byteLength: len }, { byteLength: fall, extensions: { [EXT]: { fallback: true } } }];
  for (const k of ['extensionsUsed', 'extensionsRequired']) J[k] = [...new Set([...(J[k] || []), EXT])];
  let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]); const head = Buffer.alloc(20), bh = Buffer.alloc(8), bin = Buffer.concat(chunks); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bin.length, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16); bh.writeUInt32LE(bin.length, 0); bh.write('BIN\0', 4);
  const out = Buffer.concat([head, js, bh, bin]); if (out.length < src.length) fs.writeFileSync(file, out);
  console.log(`${path.basename(file).padEnd(28)} ${(src.length / 1024).toFixed(0).padStart(6)} -> ${(out.length / 1024).toFixed(0).padStart(6)} KB  Ecken ${ev} -> ${en}  größte Abweichung ${maxErr.toExponential(1)}${out.length < src.length ? '' : '  (unverändert, wäre größer)'}`);
}
