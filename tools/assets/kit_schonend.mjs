// Einzelne Bausteine eines GLB schonend verkleinern und als eigenes Kit ohne Bilder speichern (die Stoffe kommen beim Laden vom Hauptkit).
//   MESHOPT=… node kit_schonend.mjs quelle.glb ziel.glb "Regex:Dreiecke:FehlerInMetern[:Normalen[:Farben]]" …      Regex ohne das MO_ davor; danach glb_pack.mjs ziel.glb
//   Normalen (sonst 0.015) und Farben (sonst FARBE): Gewichte der Lichtrichtungen und Eckfarben. Für gemalte Säulen, Steine und Bänder 0.05–0.1 und 0.3–0.4: mit kleinen
//   Werten verbindet der Vereinfacher schattige mit hellen Ecken, dann laufen dunkle Streifen über glatte Flächen.
// So entstanden (Paket „Mondschloss“; seit „Feinschliff 2“ steckt beides in den Hauptkits):
//   mondschloss_mobil_plus.glb aus mondschloss.glb: Barrel:900:0.006 Flatterbuch:900:0.02 Bilderrahmen_Ecke:260:0.006 CoinPile:2600:0.008
//     Haendler_Kopf:4600:0.004 "BookStack_[12]:900:0.005" "BookGroupSmall_[123]:800:0.005" Mug:700:0.004 Schilderkette:260:0.003 Kamin:7500:0.006
//     Laterne:1100:0.0016 Pflanze_7:2600:0.01 Pflanze_6:2600:0.0012 Pflanze_4:1500:0.004 Pflanze_8:2600:0.012 Kerzenstumpf:260:0.004
//     Cauldron:2800:0.006 Holzscheite:700:0.004 MD_BookOpen:900:0.003 Bilderrahmen_Leiste:48:0.0001 "Banner_[12]:3000:0.0016" CageSmall:2200:0.003
//   mondschloss_extra.glb aus dem Einzelmodell MO_Himmelsglobus.glb: Himmelsglobus:9000:0.006
// Paket „Morgenhain“ (PFX=MH FARBE=0.03, danach glb_pack.mjs und stufen.mjs morgenhain_mobil_plus_fern.bin):
//   morgenhain_mobil_plus.glb aus morgenhain.glb: Skull:900:0.005 Pot2:480:0.008 Pot1Broken:520:0.008 Pot2Broken:460:0.008 Pot3Broken:500:0.008
//     Trittplatte:800:0.004 StallEmpty:1300:0.012 StallCartEmpty:1900:0.012 Falter:420:0.01
import fs from 'fs'; import { lies, netzteil, vereinfache, schuetze } from './glb_lesen.mjs';
const SCHUTZ = +(process.env.SCHUTZ || 0);   // ab dieser Größe (m) verschwindet kein einzelner Körper; Leuchtstoffe und bewegte Teile nie
const PFX = process.env.PFX || 'MO', FARBE = +(process.env.FARBE || 0);   // Vorsatz der Bausteine; Gewicht der Eckfarben
const [src, ziel, ...AUFTRAG] = process.argv.slice(2), G = lies(src), { J, les } = G, views = [], acc = [], out = [], nodes = [], meshes = [], oben = []; let len = 0;
const setz = (A, c, a, idx) => {
  let F = A; const weit = idx ? 0 : c * A.BYTES_PER_ELEMENT, voll = Math.ceil(weit / 4) * 4; if (weit !== voll) { const s = voll / A.BYTES_PER_ELEMENT; F = new A.constructor(A.length / c * s); for (let i = 0; i < A.length; i++) F[Math.floor(i / c) * s + i % c] = A[i]; }   // Ecken stehen immer auf Vierergrenzen
  const u = Buffer.from(F.buffer, F.byteOffset, F.byteLength), pad = (4 - u.length % 4) % 4;
  views.push({ buffer: 0, byteOffset: len, byteLength: u.length, target: idx ? 34963 : 34962, ...(weit !== voll ? { byteStride: voll } : {}) }); out.push(u, Buffer.alloc(pad)); len += u.length + pad;
  const q = { bufferView: views.length - 1, componentType: a.componentType, count: A.length / c, type: a.type }; if (a.normalized) q.normalized = true;
  if (!idx && a.type === 'VEC3') { q.min = [1e9, 1e9, 1e9]; q.max = [-1e9, -1e9, -1e9]; A.forEach((x, i) => { q.min[i % 3] = Math.min(q.min[i % 3], x); q.max[i % 3] = Math.max(q.max[i % 3], x); }); }
  acc.push(q); return acc.length - 1;
};
const dreiecke = (i) => { const q = J.nodes[i]; return (q.mesh !== undefined ? J.meshes[q.mesh].primitives.reduce((s, p) => s + J.accessors[p.indices].count / 3, 0) : 0) + (q.children || []).reduce((s, k) => s + dreiecke(k), 0); };
for (const auftrag of AUFTRAG) {
  const [re, zahl, fehler, gn = 0.015, gf = FARBE] = auftrag.split(':');
  for (const top of J.scenes[0].nodes) {
    if (!new RegExp('^' + PFX + '_(' + re + ')$').test(J.nodes[top].name)) continue; const vor = dreiecke(top), anteil = Math.min(1, +zahl / vor); let nach = 0;
    const geh = (i, oben_) => {
      const q = { ...J.nodes[i] }, id = nodes.length, bew = oben_ || !!q.extras?.bewegung; nodes.push(q);
      if (q.mesh !== undefined) {
        const m = J.meshes[q.mesh], prims = [];
        for (const p of m.primitives) {
          const T = netzteil(G, p), K = SCHUTZ ? schuetze(T, vereinfache(T, T.I.length / 3 * anteil, +fehler, +gn, 0.03, +gf), +fehler, +gn, 0.03, +gf, SCHUTZ, bew || /Aqua|Glut|Gruen|Lila|Flamme|Feuer|Leucht/.test(J.materials[p.material].name)) : vereinfache(T, T.I.length / 3 * anteil, +fehler, +gn, 0.03, +gf); if (!K.length) continue; nach += K.length / 3;
          const neu = new Map(), D = new (new Set(K).size > 65535 ? Uint32Array : Uint16Array)(K.length); K.forEach((v, e) => { if (!neu.has(v)) neu.set(v, neu.size); D[e] = neu.get(v); }); const att = {};
          for (const [name, ai] of Object.entries(p.attributes)) { const { A, c, a } = les(ai), B = new A.constructor(neu.size * c); for (const [alt, w] of neu) for (let e = 0; e < c; e++) B[w * c + e] = A[alt * c + e]; att[name] = setz(B, c, a); }
          prims.push({ attributes: att, indices: setz(D, 1, { componentType: D.BYTES_PER_ELEMENT > 2 ? 5125 : 5123, type: 'SCALAR' }, true), material: p.material });
        }
        if (prims.length) { meshes.push({ name: m.name, primitives: prims }); q.mesh = meshes.length - 1; } else delete q.mesh;
      }
      if (q.children) q.children = q.children.map(k => geh(k, bew)); return id;
    };
    oben.push(geh(top, false)); console.log(J.nodes[top].name, vor, '→', nach);
  }
}
const stoffe = J.materials.map(m => { const q = structuredClone(m); delete q.normalTexture; delete q.emissiveTexture; if (q.pbrMetallicRoughness) delete q.pbrMetallicRoughness.baseColorTexture; return q; });
const quant = (J.extensionsRequired || []).filter(x => x === 'KHR_mesh_quantization'), js = Buffer.from(JSON.stringify({ ...(quant.length ? { extensionsUsed: quant, extensionsRequired: quant } : {}), asset: J.asset, scene: 0, scenes: [{ nodes: oben }], nodes, meshes, materials: stoffe, bufferViews: views, accessors: acc, buffers: [{ byteLength: len }] })), jp = (4 - js.length % 4) % 4, H = Buffer.alloc(20), B8 = Buffer.alloc(8);
H.write('glTF', 0); H.writeUInt32LE(2, 4); H.writeUInt32LE(28 + js.length + jp + len, 8); H.writeUInt32LE(js.length + jp, 12); H.write('JSON', 16); B8.writeUInt32LE(len, 0); B8.write('BIN\0', 4);
fs.writeFileSync(ziel, Buffer.concat([H, js, Buffer.alloc(jp, 32), B8, ...out]));
