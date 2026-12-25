// Fundstücke der Kohlemine (Ebene 3): Kanarienkäfig, Riesenkristalle, Pilzgarten, Wasserrad, Schmelzofen, Fossilienwand, Grubenlok, Sinterbecken, Edelsteinbaum und Koboldtür
// (assets/grubenwerk.glb und grubenwerk_mobil.glb, Bausteine GW_<Name>, Quelle tools/grubenwerk/).
// ladeGrube() läuft nach dem Zusatzkit assets/lebenswelt/w3: dort heißen die Objekte EH_<Name>. Ihre festen und bewegten Teile werden durch die neuen ersetzt;
// Funken, Flammen und Rauch bleiben. Karte, Kollision und Lichter gelten weiter. Fehlt das Kit, bleibt alles beim Alten.
import { lib } from './assets.js';
import { ladeHD, tauscheHD, fuerEbene } from './hd.js';
import { ersetze, starr } from './wiesenwerk.js';
import { ladeFeuer, feuer, feuerNetz, feuerstoff } from './feuer.js';

const bew = (...arten) => (p) => arten.includes(p.mov?.bew), FUNKEN = (p) => p.feuer || p.mov?.bew === 'funken';   // p.feuer = aufsteigende Funken aus feuer.js
const wachs = (von, bis, hoch, hz, takt = 0) => [0, 0, 1, 0, 0, 0, 0, 0, von, bis, hoch, hz, 0, takt];   // wird größer und kleiner: waagerecht von … bis, senkrecht um das Vielfache davon
//             Riesenkristalle: Fuß, Kleinstes, Größtes, Schwingungen je Sekunde, Takt
const RIESEN = [[0, 0.15, 0, 0.990, 1.010, 0.16667, 0], [0.34, 0.15, 0.12, 0.984, 1.016, 0.25, 0.382], [-0.36, 0.15, 0.06, 0.978, 1.022, 0.33333, 0.764], [0.05, 0.15, -0.36, 0.990, 1.010, 0.16667, 0.146], [-0.10, 0.15, 0.40, 0.984, 1.016, 0.25, 0.528]];
//             Äste des Edelsteinbaums: Gelenk am Stamm, Achse waagerecht
const AESTE = [[-0.0737, 0.86, 0.031, 0.29552, -0.95534], [-0.0944, 0.931, 0.0223, 0.99749, -0.07074], [-0.0943, 1.0038, 0.0126, 0.5155, 0.85689], [-0.086, 1.077, 0.0025, -0.52984, 0.8481], [-0.0621, 1.1467, -0.0088, -0.99616, -0.0875], [-0.0368, 1.2158, -0.0202, -0.55069, -0.83471], [-0.0073, 1.2832, -0.0318, 0.78333, -0.62161], [0.0213, 1.300, -0.0434, 0.04158, 0.99914]];
//             Ringe auf dem Wasser: Mitte, Größe, Schwingungen je Sekunde, Takt
const RINGE = [[-0.15, 0.595, -0.30, 1.5, 0.16667, 0], [-0.15, 0.595, -0.30, 1.5, 0.16667, 0.5], [0.62, 0.341, 0.42, 1, 0.25, 0.2], [0.62, 0.341, 0.42, 1, 0.25, 0.7], [-0.62, 0.187, 0.58, 0.93, 0.33333, 0.4], [-0.62, 0.187, 0.58, 0.93, 0.33333, 0.9]];
const BAU = {
  Kanarienkaefig: { bleibt: () => false, teile: [['Kanarienkaefig'], ['Vogelkaefig', 0.58, 1.90, 0, 0, 1, starr(0, [0.28735, 0, 0.95783], 0.06981, 0.16667)], ['Kanarienvogel', 0.56, 1.208, 0, 0, 1, starr(0, [1, 0, 0], 0.20944, 0.41667, 0.028, 0.66667)]] },
  Riesenkristalle: { bleibt: FUNKEN, teile: [['Riesenkristalle'], ...RIESEN.map(([x, y, z, a, b, hz, t], i) => [`Riesenkristall_${i + 1}`, x, y, z, 0, 1, wachs(a, b, 1, hz, t)])] },
  Pilzgarten: { bleibt: FUNKEN, teile: [['Pilzgarten']] },
  Wasserrad: { bleibt: FUNKEN, teile: [['Wasserrad'], ['Rad', 0, 1.12, 0, 0, 1, starr(-0.5236, [1, 0, 0])], ['Ritzel', 0.84, 0.668, 0, 0, 1, starr(0.5236 * 14 / 8, [1, 0, 0])], ['Wassersturz', 0, 2.30, 0, 0, 1, wachs(0.97, 1.03, 0.3, 1)], ...[0, 0.33333, 0.66667].map(t => ['Wasserring', 0, 0.135, 0.76, 0, 1, wachs(0.3, 1.35, 1, 0.33333, t)])] },
  Schmelzofen: { bleibt: bew('funken', 'flackern'), teile: [['Schmelzofen'], ['Ofenstrom', 0, 0.20, 0.80, 0, 1, wachs(0.94, 1.06, 0.2, 0.41667)], ['Ofenbalg_Deckel', 1.04, 0.50, 0, 0, 1, starr(0, [0, 0, 1], 0.13963, 0.5)], ['Ofenbalg_Falten', 1.04, 0.47, 0, 0, 1, starr(0, [0, 0, 1], 0.08727, 0.5)]] },
  Fossilienwand: { bleibt: () => false, teile: [['Fossilienwand'], ['Grubenlaterne', 1.02, 1.98, 0.06, 0.4, 1, starr(0, [0, 0, 1], 0.12217, 0.25)]] },
  Grubenlok: { bleibt: () => false, teile: [['Grubenlok'], ['Lok_Kessel', 0.40, 0.60, 0, 0, 1, starr(0, [0, 1, 0], 0, 0, 0.006, 2)], ['Lok_Zeiger', -0.345, 1.30, 0.14, 0, 1, starr(0, [-1, 0, 0], 0.15708, 1.5, 0, 0, 0.13)], ['Lok_Lampe', 1.165, 1.42, 0, 0, 1, wachs(0.96, 1.04, 1.7, 0.66667)],
    ['Lok_Stange', 0, 0.32, 0.425, 0, 1, starr(0, [0, 1, 0], 0, 0, 0.004, 2)], ['Lok_Stange', 0, 0.32, -0.425, Math.PI, 1, starr(0, [0, 1, 0], 0, 0, 0.004, 2)]] },
  Sinterbecken: { bleibt: FUNKEN, teile: [['Sinterbecken'], ...[[0.30, 0.60, 0.15], [-0.45, 0.60, 0.28], [0.42, 0.33, 0.92]].map((p, i) => [`Sinterfall_${i + 1}`, ...p, 0, 1, wachs(0.96, 1.04, 0.3, 0.83333)]), ...RINGE.map(([x, y, z, s, hz, t]) => ['Sinterring', x, y, z, 0, s, wachs(0.08, 1.4, 1, hz, t)]),
    ['Hoehlenfisch', 0.17, 0.590, -0.30, -Math.PI / 2, 1, starr(0.5236, [0, 1, 0]), [-0.15, 0.605, -0.30]]] },
  Edelsteinbaum: { bleibt: FUNKEN, teile: [['Edelsteinbaum'], ...AESTE.map(([x, y, z, ax, az], i) => [`Edelzweig_${i + 1}`, x, y, z, 0, 1, starr(0, [ax, 0, az], 0.02793, [0.16667, 0.25, 0.33333][i % 3], 0, 0, i * 0.3)])] },
  Koboldtuer: { bleibt: bew('dampf'), teile: [['Koboldtuer'], ...[-0.034, 0.034].map(x => ['Koboldauge', x, 0.468, 0.322, 0, 1, starr(0, [0, 1, 0], 0.27925, 0.16667, 0.004, 0.25)]), ['Grubenlaterne', 0.66, 0.86, 0.42, -0.5, 0.85, starr(0, [0, 0, 1], 0.13963, 0.25)]] },
};
let NEU = false;
export async function ladeGrube(loadKit, leicht) {
  if (NEU || !lib.EH_Grubenlok || !await ladeHD(loadKit, 'grubenwerk', 'GW', leicht)) return; NEU = true;
  const M = new Set(); for (const n in lib) if (n.startsWith('GW_')) for (const p of lib[n].parts) M.add(p.mat);
  for (const m of M) if (m.emissiveMap) { m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 0.9; }
  // Schmelzofen: Der dunkle Kern steht vor der glühenden Rückwand. Sie rückt nach vorn ins Ofenmaul, davor lodert ein Feuer
  const ofen = lib.GW_Schmelzofen; for (const p of ofen?.parts || []) { const P = p.geo.attributes.position; for (let i = 0; i < P.count; i++) if (Math.abs(P.getZ(i) - 0.43) < 0.02 && Math.abs(P.getX(i)) < 0.42 && P.getY(i) > 0.03 && P.getY(i) < 0.9) P.setZ(i, P.getZ(i) + 0.225); P.needsUpdate = true; }
  ersetze(BAU, 'EH', 'GW', (m) => m);
  if (ofen && await ladeFeuer(leicht)) lib.EH_Schmelzofen.parts.push({ geo: feuerNetz(feuer({ x: 0, y: 0.12, z: 0.74, bx: 0.56, bz: 0.14, h: 0.46 })), mat: feuerstoff(), feuer: true });
}
fuerEbene(3, () => tauscheHD('GW', () => null));
