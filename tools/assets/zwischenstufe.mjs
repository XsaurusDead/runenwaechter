// Zwischenstufe: Bausteine mit eigener Fernfassung (<Name>_fern), aber ohne <Name>_mittel, blieben zwischen erster und zweiter Grenze ganz fein. Hier bekommen sie
// für diese Strecke eine kürzere Dreiecksliste auf denselben Ecken. Ergänzt eine vorhandene <kit>_fern.bin, alle anderen Einträge bleiben Byte für Byte gleich.
//   MESHOPT=… node zwischenstufe.mjs kit_fern.bin kit.glb Anteil Fehler     (Fehler in Metern; nach stufen.mjs, vor weitstufe.mjs, nach jeder Änderung am Kit)
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs'; import { lies, netzteil, vereinfache, klumpen, schuetze } from './glb_lesen.mjs';
const GU = +(process.env.GU || 0.04), GF = +(process.env.GF ?? 0.06), SCH = +(process.env.SCHUTZ || '0').split(',')[0], OK = !process.env.OHNEKLUMPEN;   // wie in stufen.mjs
const [bin, kit, a = 0.35, f = 0.016] = process.argv.slice(2).map((x, i) => i > 1 ? +x : x), G = lies(kit), { J } = G, da = new Set(J.scenes[0].nodes.map(i => J.nodes[i].name));
const roh = lesePackung(bin), n = roh.readUInt32LE(0), kopf = JSON.parse(roh.subarray(4, 4 + n)), I0 = roh.subarray(4 + n), hat = new Set(kopf.filter(e => e[4] >= 0).map(e => e[0] + '|' + e[1])), daten = [I0]; let ab = I0.length / 2, vor = 0, nach = 0, zahl = 0; const liste = [];
const soll = new Map();   // veraltete Einträge (Baustein neu gebaut oder nicht mehr im Kit) fallen weg
for (const top of J.scenes[0].nodes) { let i = 0; (function geh(k) { const q = J.nodes[k]; if (q.mesh !== undefined) for (const p of J.meshes[q.mesh].primitives) soll.set(J.nodes[top].name + '|' + i++, J.accessors[p.attributes.POSITION].count + '|' + J.accessors[p.indices].count); (q.children || []).forEach(geh); })(top); }
for (let k = kopf.length - 1; k >= 0; k--) { const e = kopf[k], c = soll.get(e[0] + '|' + e[1]); if (c !== e[2] + '|' + e[3]) { kopf.splice(k, 1); hat.delete(e[0] + '|' + e[1]); } }
for (const top of J.scenes[0].nodes) {
  const name = J.nodes[top].name; if (/_(mittel|fern|rand)$/.test(name) || !da.has(name + '_fern') || da.has(name + '_mittel')) continue;
  const L = []; (function geh(i) { const q = J.nodes[i]; if (q.mesh !== undefined) for (const p of J.meshes[q.mesh].primitives) L.push({ ...netzteil(G, p), laub: /Leaves|Grass/.test(J.materials[p.material]?.name || '') }); (q.children || []).forEach(geh); })(top);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { P } of L) P.forEach((x, i) => { lo[i % 3] = Math.min(lo[i % 3], x); hi[i % 3] = Math.max(hi[i % 3], x); }); const d = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  L.forEach((T, i) => {
    const z = T.I.length / 3; if (z < 60 || T.n > 65535 || hat.has(name + '|' + i)) return; const g = Math.min(f, f * 0.25 + f * 0.75 * d / 2.5) * (/Kette|aterne|leuchter|Waage|waage|Seil/.test(name) ? 0.5 : 1);
    let N = vereinfache(T, z * a, g, 0.02, GU, GF); if (OK && N.length > T.I.length * a * 1.4) { const M = klumpen(T, T.I, z * a, g * 0.6, true); if (M.length < N.length * 0.85) N = M; } if (SCH) N = schuetze(T, N, g, 0.02, GU, GF, SCH, false, SCH * SCH); if (N.length > T.I.length * 0.8) return;
    kopf.push([name, i, T.n, T.I.length, ab, N.length, ab, N.length]); daten.push(Buffer.from(Uint16Array.from(N).buffer)); ab += N.length; vor += z; nach += N.length / 3; zahl++; liste.push([name + '|' + i, z, N.length / 3]);
  });
}
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(bin, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten]));
if (process.env.LISTE) for (const l of liste.sort((x, y) => y[1] - y[2] - x[1] + x[2]).slice(0, 25)) console.log(l.join(' '));
console.log(zahl, 'Teile mit Zwischenstufe, Dreiecke', Math.round(vor), '→', Math.round(nach), '·', fs.statSync(bin).size, 'Byte');
