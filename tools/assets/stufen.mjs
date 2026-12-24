// Fernstufen für die HD-Kits der Ebenen (Morgenhain und folgende): zu jedem Baustein OHNE eigene Fernfassung (kein <Name>_mittel / <Name>_fern im Kit)
// zwei gröbere Dreieckslisten auf denselben Ecken. Gleiches Dateiformat wie fernstufen.mjs, geladen von fernstufen() in mondschloss.js.
//   [KLUMPEN=1] MESHOPT=… node stufen.mjs ziel.bin kit.glb [Anteil1 Fehler1 Anteil2 Fehler2]     (Fehler in Metern; nach jeder Änderung am Kit neu ausführen)
//   KLUMPEN=1 (feine PC-Zusatzkits): Teile aus vielen einzelnen Formen, an denen der Vereinfacher scheitert, im Raster zusammenfassen; Eckfarben zählen mit, dünne Dinge bleiben genauer
import fs from 'fs'; import { lies, netzteil, vereinfache, klumpen, schuetze } from './glb_lesen.mjs';
const [ziel, kit, a1 = 0.4, f1 = 0.012, a2 = 0.12, f2 = 0.04] = process.argv.slice(2).map((x, i) => i > 1 ? +x : x), G = lies(kit), { J } = G, da = new Set(J.scenes[0].nodes.map(i => J.nodes[i].name));
const SCH = (process.env.SCHUTZ || '0.10,0.16').split(',').map(Number);   // Kantenlänge (m): Flächen, die größer sind als dieses Quadrat, verschwinden in Stufe 1 bzw. 2 nie (Glasfüllungen, Bretter)
const GU = +(process.env.GU || 0.04), GF = +(process.env.GF ?? (process.env.KLUMPEN ? 0.06 : 0));   // Gewichte der Texturlage und der Eckfarben: 0.3 und 0.1, wenn Ziegel, Muster oder Bemalung verlaufen
const KL = !!process.env.KLUMPEN, kopf = [], daten = [], S = [0, 0, 0]; let ab = 0, zahl = 0;
for (const top of J.scenes[0].nodes) {
  const name = J.nodes[top].name; if (/_(mittel|fern|rand)$/.test(name) || da.has(name + '_fern') || da.has(name + '_mittel')) continue; zahl++;
  const L = []; (function geh(i) { const q = J.nodes[i]; if (q.mesh !== undefined) for (const p of J.meshes[q.mesh].primitives) L.push(netzteil(G, p)); (q.children || []).forEach(geh); })(top);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { P } of L) P.forEach((x, i) => { lo[i % 3] = Math.min(lo[i % 3], x); hi[i % 3] = Math.max(hi[i % 3], x); }); const d = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  L.forEach((T, i) => { const z = T.I.length / 3, grob = (k, e, von, sch) => { const g = Math.min(e, e * 0.25 + e * 0.75 * d / 2.5) * (KL && /Kette|Laterne|laterne|leuchter|Kochtopf|Schwert|Drachenei|Rolle|rolle|Waage|waage|Schluessel|Seil|Trank|trank|Eimer/.test(name) ? 0.45 : 1); let N = vereinfache(T, z * k, g, 0.02, GU, GF); if (KL && !/Sonnenzeichen/.test(name) && N.length > T.I.length * k * 1.4) { const M = klumpen(T, T.I, z * k, g * 0.6, true); if (M.length < N.length * 0.85) N = M; } if (sch) N = schuetze(T, N, g, 0.02, GU, GF, sch, false, sch * sch); return N.length < von.length ? N : von; }, J1 = z < 12 ? T.I : grob(a1, f1, T.I, SCH[0]), J2 = z < 12 ? T.I : grob(a2, f2, J1, SCH[1]);
    S[0] += z; S[1] += J1.length / 3; S[2] += J2.length / 3; if (J2.length > T.I.length * 0.9) return; if (T.n > 65535) throw new Error('zu viele Ecken: ' + name);
    const e = [name, i, T.n, T.I.length]; for (const N of [J1, J2]) { e.push(ab, N.length); daten.push(Buffer.from(Uint16Array.from(N).buffer)); ab += N.length; } kopf.push(e); });
}
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(ziel, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten]));
console.log(zahl, 'Bausteine ohne eigene Fernfassung,', kopf.length, 'Teile mit Fernstufen, Dreiecke', S.map(x => Math.round(x)).join(' → '), '·', fs.statSync(ziel).size, 'Byte');
