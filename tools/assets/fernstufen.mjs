// Fernstufen für das Schloss: zu jedem Teil der MO_-Kits zwei gröbere Dreieckslisten auf denselben Ecken (geladen von mondschloss.js, gezeichnet
// von cells.js ab 6,5 m und ab 11 m). Nach jeder Änderung an einem der Kits neu ausführen, sonst bleibt das geänderte Teil auf jede Entfernung fein.
//   MESHOPT=… node fernstufen.mjs ziel.bin Anteil FehlerInMetern kit.glb [weitere Kits in Ladereihenfolge, spätere ersetzen frühere]
//   Quest: node fernstufen.mjs mondschloss_mobil_fern.bin 0.15 0.03  mondschloss_mobil.glb mondschloss_extra.glb mondschloss_mobil_plus.glb
//   PC:    node fernstufen.mjs mondschloss_fern.bin       0.1  0.015 mondschloss.glb mondschloss_extra.glb
import fs from 'fs'; import { lies, netzteil, vereinfache } from './glb_lesen.mjs';
const [ziel, anteil, fehler, ...KITS] = process.argv.slice(2), TEILE = new Map();
for (const k of KITS) { const G = lies(k), { J } = G; for (const top of J.scenes[0].nodes) { const L = []; (function geh(i) { const q = J.nodes[i]; if (q.mesh !== undefined) for (const p of J.meshes[q.mesh].primitives) L.push(netzteil(G, p)); (q.children || []).forEach(geh); })(top); TEILE.set(J.nodes[top].name, L); } }
// Erlaubte Abweichung nach Größe: Kleinkram und dünne Dinge (Kerzen, Beine, Ketten) behalten alles, was man aus 6 m noch sieht
const FEIN = /Candle|Cand|Chandelier|Laterne|Fernrohr|Lichterkranz|Stool|Chair|Pflanze|Nightstand|CageSmall|Rollleiter|Armillar|Fensterrahmen|Wegweiser|Schilderkette|Bench|BookStand|Globus/;
const LOCKER = { MO_Gelaenderpfosten: 0.022, MO_Gelaenderstab: 0.014, MO_Bilderrahmen_Ecke: 0.014, MO_CoinPile: 0.012, MO_D_Pedestal2: 0.03, MO_Tisch_Rund: 0.018, MO_Himmelsglobus: 0.05, MO_Kuppelrippe: 0.03 };
const groesse = (L) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const { P } of L) P.forEach((x, i) => { a[i % 3] = Math.min(a[i % 3], x); b[i % 3] = Math.max(b[i % 3], x); }); return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); };
const kopf = [], daten = []; let ab = 0; const S = [0, 0, 0];
for (const [name, L] of TEILE) {
  const d = groesse(L), f = +fehler / 0.03, e1 = LOCKER[name] ? LOCKER[name] * f : Math.min(+fehler, FEIN.test(name) || d < 1.6 ? Math.min(0.009, 0.002 + 0.007 * d) * f : 1), e2 = Math.max(e1 * 1.7, Math.min(0.02 * f, 0.02 * d));
  L.forEach((T, i) => {
    const z = T.I.length / 3, grob = (k, e, von) => { const J = vereinfache(T, z * k, e, 0.02, 0.05); return J.length < von.length ? J : von; }, J1 = z < 2 ? T.I : grob(+anteil, e1, T.I), J2 = z < 2 ? T.I : grob(anteil / 2, e2, J1); S[0] += z; S[1] += J1.length / 3; S[2] += J2.length / 3;
    if (J2.length > T.I.length * 0.9) return;   // lohnt nicht
    if (T.n > 65535) throw new Error('zu viele Ecken: ' + name); const e = [name, i, T.n, T.I.length];
    for (const J of J2 === J1 ? [J1] : [J1, J2]) { e.push(ab, J.length); daten.push(Buffer.from(Uint16Array.from(J).buffer)); ab += J.length; } if (J2 === J1) e.push(e[4], e[5]); kopf.push(e);
  });
}
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(ziel, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten]));
console.log(TEILE.size, 'Bausteine,', kopf.length, 'Teile mit Fernstufen, Dreiecke', S.join(' → '), '·', fs.statSync(ziel).size, 'Byte');
