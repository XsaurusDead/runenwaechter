// Fundstücke des Frostschlosses (Ebene 2): Iglu, Schneemann, Schneeburg, Eisschwan, Totempfahl, Schneeglöckchen, Nordlichtbaum und Schmucktanne
// (assets/firnwerk.glb und firnwerk_mobil.glb, Bausteine FN_<Name>, Quelle tools/firnwerk/).
// ladeFirn() läuft nach dem Zusatzkit assets/lebenswelt/w2: dort heißen die Objekte RK_<Name>. Ihre festen und bewegten Teile werden durch die neuen ersetzt;
// Funken bleiben. Karte, Kollision und Lichter gelten weiter. Fehlt das Kit, bleibt alles beim Alten. Die Blockhütte bleibt, wie sie ist.
import { lib } from './assets.js';
import { ladeHD, tauscheHD, fuerEbene } from './hd.js';
import { ersetze, starr } from './wiesenwerk.js';

const FUNKEN = (p) => p.mov?.bew === 'funken';
const wachs = (von, bis, hoch, hz, takt = 0) => [0, 0, 1, 0, 0, 0, 0, 0, von, bis, hoch, hz, 0, takt];   // wird größer und kleiner: waagerecht von … bis, senkrecht um das Vielfache davon
const tuch = (hz, hoch, weg, takt = 0) => [0, 0, 0, 1, 0, hz, 0, 0, 1, 1, hoch, 0, weg, takt];   // hängender Stoff, weht nach vorn und hinten
//             Fische an der Leine: x, y, z
const FISCHE = [[1.9448, 1.408, 1.438], [2.096, 1.362, 1.240], [2.2472, 1.362, 1.042], [2.3984, 1.408, 0.844]];
//             Schneeglöckchen: Büschel, x, z, Größe, Drehung
const GLOCKEN = [[1, 0.02, 0.06, 1.05, 0], [2, 0.15, -0.05, 0.92, 2.1], [3, -0.14, 0.03, 1.0, 4.0], [1, -0.06, -0.15, 0.9, 1.2], [2, 0.09, 0.19, 0.85, 5.1], [3, 0.24, 0.10, 0.8, 0.7], [1, -0.22, 0.15, 0.78, 3.1], [2, -0.02, 0.26, 0.72, 2.6]];
//             pulsierende Lichter der Schmucktanne auf der Spirale der Kette (dieselbe wie in tools/firnwerk/firn2.py)
const LICHTER = Array.from({ length: 20 }, (_, i) => { const s = (i + 0.5) / 20 + 0.0085, z = 0.80 + 4.15 * s, w = Math.PI * 13 * s, r = 1.95 * (1 - (z - 0.53) / 5.05) ** 0.92 * (0.945 + 0.03 * Math.sin(w * 3)) * 1.03; return [r * Math.cos(w), z - 0.115, -r * Math.sin(w)]; });
const NICKEN = starr(0, [0.24254, 0, 0.97014], 0.07854, 0.16667);
const BAU = {
  Iglu: { bleibt: FUNKEN, teile: [['Iglu'], ...FISCHE.map(([x, y, z], i) => [`Hangfisch_${i % 2 + 1}`, x, y, z, 0.918, 1, starr(0, [0.8, 0, -0.6], 0.15708, 0.25, 0, 0, i * 0.23)]), ['Firnlaterne', -1.05, 1.305, 2.62, 0, 1, starr(0, [0, 0, 1], 0.10472, 0.25)], ['Iglu_Fell', 0, 0.92, 2.30, 0, 1, tuch(0.25, 0.9, 0.045), null, 'tuch']] },
  Schneemann: { bleibt: FUNKEN, teile: [['Schneemann'], ['Schneemann_Kopf', 0, 1.66, 0, 0, 1, NICKEN], ['Rotkehlchen', -0.10, 2.60, 0.02, 0.5, 1, NICKEN, [0, 1.66, 0]], ['Schneemann_Arm_R', 0.36, 1.42, 0.05, 0, 1, starr(0, [0, 0, 1], 0.34907, 0.41667)], ['Schneemann_Arm_L', -0.34, 1.40, 0.05, 0, 1, starr(0, [0, 0, 1], 0.06981, 0.16667)], ['Schneemann_Schal', 0.1865, 1.62, 0.4142, 0, 1, tuch(0.33333, 0.625, 0.07), null, 'tuch']] },
  Schneeburg: { bleibt: FUNKEN, teile: [['Schneeburg'], ...[1, -1].map((s, i) => [`Burgfahne_${i + 1}`, s * 1.7357, 2.555, -0.7728, 0, 1, starr(0, [0, 1, 0], 0.22689, 0.33333, 0, 0, i * 0.4)]), ['Schneeball', -0.45, 0.95, 0.55, 0, 1, starr(1.0472, [0.95783, 0.28735, 0], 0, 0, 0.35, 0.41667)]] },
  Eisschwan: { bleibt: FUNKEN, teile: [['Eisschwan'], ['Schwan', 0, 0.8, 0, 0, 1, wachs(0.988, 1.012, 0.6, 0.16667)]] },
  Totempfahl: { bleibt: FUNKEN, teile: [['Totempfahl'], ...[-1, 0, 1].map(k => ['Totemfedern', k * 0.24, 2.70, k ? 0.335 : 0.415, k * 0.62, 1, starr(0, [0.95783, 0, 0.28735], 0.12, 0.33333, 0, 0, 0.3 + k * 0.3)])] },
  Schneegloeckchen: { bleibt: FUNKEN, teile: [['Schneeglock_Beet'], ...GLOCKEN.map(([a, x, z, s, r], i) => [`Schneeglock_${a}`, x, 0.045, z, r, s, starr(0, [Math.cos(i * 0.5), 0, Math.sin(i * 0.5)], 0.075, [0.25, 0.33333, 0.41667][i % 3], 0, 0, i * 0.17)])] },
  Nordlichtbaum: { bleibt: FUNKEN, teile: [['Nordlichtbaum'], ...[0, 1, 2].map(i => [`Nordlicht_${i + 1}`, 0, 0, 0, 0, 1, starr(0, [Math.cos(i * 2.1), 0, Math.sin(i * 2.1)], 0.018, [0.16667, 0.25, 0.33333][i], 0, 0, i * 0.33), [0, 6.2, 0]])] },
  Schmucktanne: { bleibt: () => false, teile: [['Schmucktanne'], ['Tannenstern', 0, 5.72, 0, 0, 1, starr(0.5236, [0, 1, 0])], ...LICHTER.map(([x, y, z], i) => ['Tannenlicht', x, y, z, 0, 1, wachs(0.65, 1.35, 1, i % 2 ? 0.41667 : 0.25, i * 0.764 % 1)])] },
};
let NEU = false;
export async function ladeFirn(loadKit, leicht) {
  if (NEU || !lib.RK_Schneeburg || !await ladeHD(loadKit, 'firnwerk', 'FN', leicht)) return; NEU = true;
  const M = new Set(); for (const n in lib) if (n.startsWith('FN_')) for (const p of lib[n].parts) M.add(p.mat);
  for (const m of M) if (m.emissiveMap) { m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 0.9; }
  ersetze(BAU, 'RK', 'FN', (m) => m);
}
fuerEbene(2, () => tauscheHD('FN', () => null));
