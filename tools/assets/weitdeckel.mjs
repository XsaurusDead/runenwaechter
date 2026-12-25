// Deckel für die Weitstufe: Kleinteile bekommen in der Ferne nur so viele Dreiecke, wie ihre Bildgröße hergibt. Schreibt in <kit>_fern.bin ausschließlich die dritte
// Stufe der Bausteine neu, die deutlich darüber liegen; nahe und mittlere Listen und alle übrigen Einträge bleiben, wie sie sind. Danach rueckseiten.mjs für dasselbe Kit.
//   MESHOPT=… node weitdeckel.mjs kit_fern.bin kit.glb [Dreiecke je m² = 180] [größter Fehler in m = 0.035] [nur Namen (Regex)]
//   180 je m² passt zu 22 m Abstand auf der Quest (rund 50 Bildpunkte je Meter); für 30 m reichen 100, für 40 m 60.
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs'; import { lies, netzteil, vereinfache } from './glb_lesen.mjs';
const [bin, kit, dichte = 180, fehler = 0.035, nur = '.'] = process.argv.slice(2), G = lies(kit), { J } = G, namen = new Set(J.scenes[0].nodes.map(i => J.nodes[i].name)), re = new RegExp(nur);
const roh = lesePackung(bin), n = roh.readUInt32LE(0), alt = JSON.parse(roh.subarray(4, 4 + n)), I0 = new Uint16Array(new Uint8Array(roh.subarray(4 + n)).buffer), wo = new Map(alt.map(e => [e[0] + '|' + e[1], e])), kopf = [], daten = [], neu = new Map(); let ab = 0, vor = 0, nach = 0; const aus = [];
const lege = (L) => { const o = ab; daten.push(Buffer.from(Uint16Array.from(L).buffer)); ab += L.length; return [o, L.length]; }, liste = (e, k) => e && e[4 + 2 * k] >= 0 && e.length > 5 + 2 * k ? I0.subarray(e[4 + 2 * k], e[4 + 2 * k] + e[5 + 2 * k]) : null;
for (const top of J.scenes[0].nodes) {
  const name = J.nodes[top].name; if (/_mittel$|_Wolke_|RoofTower/.test(name) || namen.has(name + '_fern') || !re.test(name)) continue;   // gezeichnet wird in der Ferne die _fern-Fassung, wenn es sie gibt
  const L = []; (function geh(i) { const q = J.nodes[i]; if (q.mesh !== undefined) for (const p of J.meshes[q.mesh].primitives) L.push({ ...netzteil(G, p), laub: /Leaves|Grass/.test(J.materials[p.material]?.name || '') }); (q.children || []).forEach(geh); })(top);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { P } of L) P.forEach((x, i) => { lo[i % 3] = Math.min(lo[i % 3], x); hi[i % 3] = Math.max(hi[i % 3], x); });
  const g = [0, 1, 2].map(i => hi[i] - lo[i]).sort((a, b) => b - a), d = Math.hypot(...g), I = L.map((T, i) => { const e = wo.get(name + '|' + i); return Uint32Array.from(liste(e, 2) || liste(e, 1) || liste(e, 0) || T.I); }), summe = (X) => X.reduce((q, x) => q + x.length / 3, 0), da = summe(I), ziel = 20 + dichte * g[0] * g[1];
  if (da <= ziel * 1.35 || da < 60 || L.some(T => T.n > 65535)) continue; let best = null;
  for (const [gn, gu, gf, m] of [[0.02, 0.05, 0.08, 1], [0.008, 0.03, 0.03, 1.3], [0.004, 0.015, 0.015, 1.7]]) { for (let a = ziel / da, r = 0; r < 5; r++, a *= 0.8) { const X = L.map((T, i) => I[i].length < 36 || T.laub ? I[i] : vereinfache({ ...T, I: I[i] }, I[i].length / 3 * a, Math.min(fehler, d * 0.05) * m, gn, gu, T.F ? gf : 0)), s = summe(X); if (!best || s < summe(best)) best = X; if (s <= ziel * 1.1) break; } if (summe(best) <= ziel * 1.2) break; }
  const jetzt = summe(best); if (jetzt > da * 0.8) continue; vor += da; nach += jetzt; aus.push([name, da, jetzt, Math.round(ziel)]); best.forEach((X, i) => { if (X.length < I[i].length) neu.set(name + '|' + i, [name, i, L[i].n, L[i].I.length, X]); });
}
const merk = new Map(), kopie = (a, l) => { if (a < 0) return [-1, 0]; const s = a + '|' + l; if (!merk.has(s)) merk.set(s, lege(I0.subarray(a, a + l))); return merk.get(s); };
for (const e of alt) { const k = e.slice(0, 4), N = neu.get(e[0] + '|' + e[1]); neu.delete(e[0] + '|' + e[1]); for (let i = 4; i < (N ? 8 : e.length); i += 2) k.push(...kopie(e[i], e[i + 1])); if (N) k.push(...lege(N[4])); kopf.push(k); }
for (const [name, i, nv, ni, X] of neu.values()) kopf.push([name, i, nv, ni, -1, 0, -1, 0, ...lege(X)]);
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(bin, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten]));
aus.sort((a, b) => (b[1] - b[2]) - (a[1] - a[2])); console.log(bin.split('/').pop(), aus.length, 'Bausteine, Dreiecke', Math.round(vor), '→', Math.round(nach), '·', fs.statSync(bin).size, 'Byte\n  ', aus.slice(0, 14).map(a => `${a[0]} ${a[1]}→${a[2]} (Ziel ${a[3]})`).join(' · '));
