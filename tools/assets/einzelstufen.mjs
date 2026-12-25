// Fernlisten nur für einzelne Bausteine eines Kits neu schreiben, mit fester Zielzahl; alle übrigen Einträge der <kit>_fern.bin bleiben, wie sie sind.
// Für Bausteine, deren nahe Fassung feiner geworden ist: In der Ferne bleiben damit so viele Dreiecke wie vorher. Danach rueckseiten.mjs für dasselbe Kit.
//   MESHOPT=… node einzelstufen.mjs kit_fern.bin kit.glb Name=Stufe1 Name=Stufe1,Stufe2,Weit Name_fern=Weit …
//   Name=Stufe1: Baustein mit eigener _fern-Fassung (ab der zweiten Grenze steht ohnehin sie) · Name=a,b,c: Baustein ohne eigene Fernfassung · Name_fern=c: Weitstufe der Fernfassung
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs'; import { lies, netzteil, vereinfache } from './glb_lesen.mjs';
const [bin, kit, ...N] = process.argv.slice(2), G = lies(kit), { J } = G, will = new Map(N.map(q => { const [n, z] = q.split('='); return [n, z.split(',').map(Number)]; }));
const roh = lesePackung(bin), n = roh.readUInt32LE(0), alt = JSON.parse(roh.subarray(4, 4 + n)), I0 = new Uint16Array(new Uint8Array(roh.subarray(4 + n)).buffer), kopf = [], daten = []; let ab = 0;
const lege = (L) => { const o = ab; daten.push(Buffer.from(Uint16Array.from(L).buffer)); ab += L.length; return [o, L.length]; };
for (const e of alt) { if (will.has(e[0])) continue; const k = e.slice(0, 4), da = new Map(); for (let i = 4; i < e.length; i += 2) { if (e[i] < 0) { k.push(-1, 0); continue; } const s = e[i] + '|' + e[i + 1]; if (!da.has(s)) da.set(s, lege(I0.subarray(e[i], e[i] + e[i + 1]))); k.push(...da.get(s)); } kopf.push(k); }
const aus = [];
for (const top of J.scenes[0].nodes) {
  const name = J.nodes[top].name, soll = will.get(name); if (!soll) continue; will.delete(name); const fern = name.endsWith('_fern');
  const L = []; (function geh(i) { const q = J.nodes[i]; if (q.mesh !== undefined) for (const p of J.meshes[q.mesh].primitives) L.push(netzteil(G, p)); (q.children || []).forEach(geh); })(top);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { P } of L) P.forEach((x, i) => { lo[i % 3] = Math.min(lo[i % 3], x); hi[i % 3] = Math.max(hi[i % 3], x); }); const d = Math.hypot(...hi.map((x, i) => x - lo[i])), ganz = L.reduce((s, T) => s + T.I.length / 3, 0);
  // Je Zielzahl: Anteil so lange senken, bis die Summe passt; reicht das nicht, zählen Lichtrichtung, Bildlage und Farbe schrittweise weniger und der Fehler darf größer werden
  const summe = (X) => X.reduce((q, x) => q + x.length / 3, 0), stufen = soll.map((ziel, k) => {
    let best = null; const st = fern ? 2 : k, fehler = Math.min(d * [0.008, 0.02, 0.035][st], [0.05, 0.15, 0.3][st]);
    for (const [gn, gu, gf, m] of [[0.02, 0.05, 0.08, 1], [0.008, 0.03, 0.03, 1.4], [0.004, 0.015, 0.015, 2]]) for (let a = Math.min(1, ziel / ganz), r = 0; r < 6; r++, a *= 0.8) {
      const X = L.map(T => { const z = T.I.length / 3; return z < 12 ? T.I : vereinfache({ ...T, I: Uint32Array.from(T.I) }, z * a, fehler * m, gn, gu, T.F ? gf : 0); }), n = summe(X); if (!best || n < summe(best)) best = X; if (n <= ziel * 1.1) return X; }
    return best; });
  aus.push(`${name} ${ganz}>${stufen.map(summe).join('/')}`);
  L.forEach((T, i) => { if (T.n > 65535) throw new Error('zu viele Ecken: ' + name); const [a, b, c] = stufen.map(X => X[i]), e = [name, i, T.n, T.I.length]; if (fern) { if (a.length < T.I.length * 0.9 && a.length) kopf.push([...e, -1, 0, -1, 0, ...lege(a)]); return; } if ((b || a).length > T.I.length * 0.9) return; const A = lege(a); kopf.push(b ? [...e, ...A, ...lege(b), ...lege(c)] : [...e, ...A, ...A]); });
}
if (will.size) throw new Error('nicht im Kit: ' + [...will.keys()]);
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(bin, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten]));
console.log(bin.split('/').pop(), aus.join(' · '), '·', fs.statSync(bin).size, 'Byte');
