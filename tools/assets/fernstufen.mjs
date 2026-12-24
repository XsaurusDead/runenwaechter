// Fernstufen für das Schloss: zu jedem Teil der MO_-Kits zwei gröbere Dreieckslisten auf denselben Ecken (geladen von mondschloss.js, gezeichnet
// von cells.js ab 6,5 m und ab 11 m). Nach jeder Änderung an einem der Kits neu ausführen, sonst bleibt das geänderte Teil auf jede Entfernung fein.
//   MESHOPT=… node fernstufen.mjs ziel.bin Anteil FehlerInMetern kit.glb [weitere Kits in Ladereihenfolge, spätere ersetzen frühere]
//   Quest: node fernstufen.mjs mondschloss_mobil_fern.bin 0.15 0.045 mondschloss_mobil.glb
//   PC:    node fernstufen.mjs mondschloss_fern.bin       0.10 0.015 mondschloss.glb
// Danach alle Bausteine in beiden Stufen ansehen: Stäbe, Scheiben und Leuchtteile dürfen nicht fehlen (SCHUTZ, FLAECHE, STAEBE)
import fs from 'fs'; import { lies, netzteil, vereinfache, schuetze } from './glb_lesen.mjs';
// GU: Gewicht der Texturlage (klein: Farben laufen über die Nähte), GF: der Eckfarben, SCHUTZ: Kantenlänge (m) je Stufe, größere Flächen verschwinden nie
const GU = +(process.env.GU || 0.3), GF = +(process.env.GF || 0.03), SCH = (process.env.SCHUTZ || '0.06,0.12').split(',').map(Number);
const FL = +(process.env.FLAECHE || 0.6), flaeche = ({ Q }, I) => { let s = 0; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, x = Q[b] - Q[a], y = Q[b + 1] - Q[a + 1], z = Q[b + 2] - Q[a + 2], u = Q[c] - Q[a], v = Q[c + 1] - Q[a + 1], w = Q[c + 2] - Q[a + 2]; s += Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) / 2; } return s; };
const [ziel, anteil, fehler, ...KITS] = process.argv.slice(2), TEILE = new Map();
for (const k of KITS) { const G = lies(k), { J } = G; for (const top of J.scenes[0].nodes) { const L = []; (function geh(i) { const q = J.nodes[i]; if (q.mesh !== undefined) for (const p of J.meshes[q.mesh].primitives) L.push(netzteil(G, p)); (q.children || []).forEach(geh); })(top); TEILE.set(J.nodes[top].name, L); } }
// Erlaubte Abweichung nach Größe: Kleinkram und dünne Dinge (Kerzen, Beine, Ketten) behalten alles, was man aus 6 m noch sieht
const FEIN = /Candle|Cand|Chandelier|Laterne|Fernrohr|Lichterkranz|Stool|Chair|Pflanze|Nightstand|CageSmall|Rollleiter|Armillar|Fensterrahmen|Wegweiser|Schilderkette|Bench|BookStand|Globus/;
const LOCKER = { MO_Gelaenderpfosten: 0.022, MO_Gelaenderstab: 0.014, MO_Bilderrahmen_Ecke: 0.014, MO_CoinPile: 0.012, MO_D_Pedestal2: 0.03, MO_Tisch_Rund: 0.018, MO_Himmelsglobus: 0.05, MO_Kuppelrippe: 0.03, MO_Handlauf: 0.02, MO_Wandpfosten: 0.03 };
// Eigene Abweichung der zweiten Stufe (m), eigener Mindestanteil der Oberfläche in Stufe 2 und Teile, von denen in der Ferne nur der größte Körper bleibt (Goldlinien am Handlauf)
const ZWEIT = { MO_Schilderkette: 0.03, MO_Laterne: 0.03, MO_Bookcase_2_hub: 0.05, MO_Bookcase_2_hub_B: 0.05, MO_Bookcase_2_hub_C: 0.05, MO_Bookcase_2_hub_D: 0.05 }, WENIGER = { MO_Pflanze_6: 0.32, MO_Schilderkette: 0.3, MO_Laterne: 0.45 }, NURGROSS = /Handlauf/, STAEBE = /Laterne|CageSmall/;   // STAEBE: auch dünne Stäbe bleiben stehen
const groesster = ({ Q, n }, I) => { const V = Array.from({ length: n }, (_, i) => i), fund = (i) => { while (V[i] !== i) i = V[i] = V[V[i]]; return i; }, ort = new Map(); for (let v = 0; v < n; v++) { const k = Q[v * 3] + ',' + Q[v * 3 + 1] + ',' + Q[v * 3 + 2]; if (ort.has(k)) V[fund(v)] = fund(ort.get(k)); else ort.set(k, v); }
  for (let t = 0; t < I.length; t += 3) { V[fund(I[t + 1])] = fund(I[t]); V[fund(I[t + 2])] = fund(I[t]); } const M = new Map(); for (let t = 0; t < I.length; t += 3) { const k = fund(I[t]); if (!M.has(k)) M.set(k, []); M.get(k).push(I[t], I[t + 1], I[t + 2]); }
  return Uint32Array.from([...M.values()].sort((a, b) => flaeche({ Q }, b) - flaeche({ Q }, a))[0]); };
const groesse = (L) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const { P } of L) P.forEach((x, i) => { a[i % 3] = Math.min(a[i % 3], x); b[i % 3] = Math.max(b[i % 3], x); }); return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); };
const kopf = [], daten = []; let ab = 0; const S = [0, 0, 0];
for (const [name, L] of TEILE) {
  const d = groesse(L), f = +fehler / 0.03, e1 = LOCKER[name] ? LOCKER[name] * f : Math.min(+fehler, FEIN.test(name) || d < 1.6 ? Math.min(0.009, 0.002 + 0.007 * d) * f : 1), e2 = ZWEIT[name] ? ZWEIT[name] * f : Math.max(e1 * 1.7, Math.min(0.02 * f, 0.02 * d));
  L.forEach((T, i) => {
    const z = T.I.length / 3, I0 = NURGROSS.test(name) ? groesster(T, T.I) : T.I, ganz = flaeche(T, I0), grob = (k, e, von, sch, fl = FL) => { if (STAEBE.test(name)) sch *= 0.4;
      // Bleibt weniger als FLAECHE der Oberfläche übrig (Handlauf ohne Holz, Pfosten ohne Mitte, Käfig ohne Stäbe), dann mit kleinerem Fehler noch einmal
      for (let runde = 0; runde < 6; runde++, e *= 0.62, k = Math.min(1, k * 1.35)) { let J = vereinfache({ ...T, I: I0 }, z * k, e, 0.02, GU, GF); if (sch) J = schuetze({ ...T, I: I0 }, J, e, 0.02, GU, GF, sch, false, sch * sch); if (J.length >= von.length) return von; if (flaeche(T, J) >= ganz * fl) return J; }
      return von; }, J1 = z < 2 ? T.I : grob(+anteil, e1, I0, SCH[0]), J2 = z < 2 ? T.I : NURGROSS.test(name) ? J1 : grob(anteil / 2, e2, J1, SCH[1], WENIGER[name]); S[0] += z; S[1] += J1.length / 3; S[2] += J2.length / 3;
    if (J2.length > T.I.length * 0.9) return;   // lohnt nicht
    if (T.n > 65535) throw new Error('zu viele Ecken: ' + name); const e = [name, i, T.n, T.I.length];
    for (const J of J2 === J1 ? [J1] : [J1, J2]) { e.push(ab, J.length); daten.push(Buffer.from(Uint16Array.from(J).buffer)); ab += J.length; } if (J2 === J1) e.push(e[4], e[5]); kopf.push(e);
  });
}
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(ziel, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten]));
console.log(TEILE.size, 'Bausteine,', kopf.length, 'Teile mit Fernstufen, Dreiecke', S.join(' → '), '·', fs.statSync(ziel).size, 'Byte');
