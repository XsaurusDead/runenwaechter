// Fundstücke des Höllenschlunds (Ebene 5): Drachenbrunnen, Stundenglas, Obsidianrosen, Glutglöckchen, Lavakaktus, Drachennest, Dornenranke, Knochenbaum, Höllenglocke, Seelenorgel
// und Basaltinsel (assets/glutwerk.glb und glutwerk_mobil.glb, Bausteine HG_<Name>, Quelle tools/glutwerk/).
// ladeGlut() läuft nach dem Zusatzkit assets/lebenswelt/w5: dort heißen die Objekte GT_<Name>. Ihre festen und bewegten Teile werden durch die neuen ersetzt;
// Funken und Kerzenflammen bleiben. Karte, Kollision und Lichter gelten weiter. Fehlt das Kit, bleibt alles beim Alten.
import * as THREE from 'three';
import { lib } from './assets.js';
import { ladeHD, tauscheHD, fuerEbene } from './hd.js';
import { ersetze, starr } from './wiesenwerk.js';

const FUNKEN = (p) => p.feuer || p.mov?.bew === 'funken' || p.mov?.bew === 'flackern';   // p.feuer = Kerzenflammen und aufsteigende Funken aus feuer.js
const wachs = (von, bis, hoch, hz, takt = 0) => [0, 0, 1, 0, 0, 0, 0, 0, von, bis, hoch, hz, 0, takt];   // wird größer und kleiner: waagerecht von … bis, senkrecht um das Vielfache davon
const richtung = (x, y, z) => [Math.atan2(x, z), Math.atan2(Math.hypot(x, z), y)];   // [Drehung, Kippen]: der Baustein schaut danach in diese Richtung statt nach oben
//             Rosen: Stängel x, z, Höhe, Größe, Neigung x, z (dieselben wie ROSEN in tools/glutwerk/glut.py)
const ROSEN = [[0, 0, 1.15, 0.30, 0.10, 0.14], [0.38, 0.18, 0.80, 0.23, 0.45, 0.25], [-0.36, 0.14, 0.92, 0.25, -0.35, 0.30], [0.10, -0.36, 0.66, 0.20, 0.10, -0.50], [-0.24, -0.30, 0.48, 0.15, -0.40, -0.35]];
//             Blüten des Lavakaktus: Ort, [Drehung, Kippen], Größe
const KAKTUS = [[0.0704, 0.8391, 0, [1.5708, 0.1155], 0.96], [0.5129, 1.1681, 0.0931, [1.4032, 0.390], 0.62], [-0.3658, 1.1722, 0.137, [-1.0427, 0.2597], 0.58], [0.1004, 1.301, -0.2979, [2.8369, 0.2578], 0.66], [0.7235, 0.3803, 0.3289, [1.1773, 0.3175], 0.52], [0.8055, 0.5578, 0.4806, [0.512, 0.2858], 0.40], [-0.6341, 0.4484, -0.3071, [-2.2047, 0.1761], 0.62]];
//             Blüten der Dornenranke: Ort, Stelle auf dem Bogen (0 … 1), Seite
const DORNEN = [[-1.1708, 0.5691, 0.0491, 0.10, -1], [-1.2557, 1.4211, -0.0677, 0.22, 1], [-0.6402, 2.0353, 0.1823, 0.36, 1], [-0.1597, 2.4618, -0.2831, 0.50, -1], [0.7037, 2.165, 0.2179, 0.63, 1], [0.9974, 1.2754, -0.07, 0.77, 1], [1.3546, 0.5401, -0.0558, 0.90, -1]];
const HAENGER = [[-0.7744, 2.1691, -0.1247, 1, 0.94], [0.1037, 2.3944, 0.1575, 2, 1], [0.65, 2.0939, -0.1102, 1, 1.06], [-0.8855, 1.5475, 0.2118, 2, 0.82], [1.0454, 1.5744, 0.1077, 2, 0.91]];
const LATERNEN = [[1.3113, 2.49, 0.1261], [0.5715, 2.74, 1.1554], [-0.6899, 2.89, 1.0293], [-1.2113, 2.54, -0.1261], [-0.4715, 2.69, -1.1554]], BLAETTER = [[0.9, 2.3, 0], [-0.6637, 2.3, 0.6079], [0.0787, 2.3, -0.8965], [0.5475, 2.3, 0.7143], [-0.8862, 2.3, -0.1569]];
//             Seelen auf den Pfeifen der Orgel: Ort, Pendeln je Sekunde, Hub, Hub je Sekunde, Takt
const SEELEN = [[-1.12, 2.94, -0.32, 0.33333, 0.07, 0.33333, 0], [-0.7467, 3.031, -0.3533, 0.5, 0.13, 0.5, 0.74], [-0.3733, 3.7325, -0.3867, 0.41667, 0.07, 0.33333, 0.48], [0, 4.14, -0.42, 0.33333, 0.13, 0.5, 0.22], [0.3733, 3.7325, -0.3867, 0.5, 0.07, 0.33333, 0.96], [0.7467, 3.031, -0.3533, 0.41667, 0.13, 0.5, 0.7], [1.12, 2.94, -0.32, 0.33333, 0.07, 0.33333, 0.44]];
const BAU = {
  Drachenbrunnen: { bleibt: FUNKEN, teile: [['Drachenbrunnen'], ['Lavaspiegel', 0, 0.47, 0, 0, 1, starr(0.2618, [0, 1, 0], 0, 0, 0.018, 0.41667)], ['Lavastrahl', 0, 1.2, 0.6, 0, 1, wachs(0.94, 1.06, 0, 0.66667)], ...[0, 0.5].map(t => ['Lavaring', 0, 0.492, 0.83, 0, 1, wachs(0.5, 2.6, 1, 0.83333, t)])] },
  Stundenglas: { bleibt: FUNKEN, teile: [['Stundenglas'], ['Glutsand_oben', 0, 1.05, 0, 0, 1, wachs(0.985, 1.015, 2.6, 0.08333)], ['Glutsand_unten', 0, 0.27, 0, 0, 1, wachs(0.985, 1.015, 2.6, 0.08333, 0.5)], ['Sandfaden', 0, 0.9, 0, 0, 1, wachs(0.6, 1.4, 0, 1.66667)], ['Runenring', 0, 1.04, 0, 0, 1, starr(0.5236, [0, 0.98558, 0.16918], 0, 0, 0.04, 0.25)]] },
  Obsidianrose: { bleibt: FUNKEN, teile: [['Obsidianrose'], ...ROSEN.flatMap(([x, z, h, r, nx, nz], i) => { const l = Math.hypot(nx, 1, nz), q = r * 0.42 / l, X = x + nx * 0.4, Z = z + nz * 0.4, R = richtung(nx, 1, nz), hz = [0.25, 0.33333][i % 2]; return [['Rose_aussen', X, h, Z, R, r, wachs(0.955, 1.045, -0.06, hz, i * 0.2)], ['Rose_innen', X, h, Z, R, r, wachs(0.925, 1.075, -0.08, hz, i * 0.2 + 0.06)], ['Rosenherz', X + nx * q, h + q, Z + nz * q, R, r, wachs(0.78, 1.22, 1, 0.5, i * 0.2)]]; })] },
  Glutgloeckchen: { bleibt: FUNKEN, teile: [['Glutglocken_Beet'], ...Array.from({ length: 9 }, (_, i) => { const w = i * 2.4, r = 0.34 * Math.sqrt((i + 0.3) / 9); return [`Glutglocke_${[1, 2, 1, 3, 2, 1, 3, 2, 3][i]}`, r * Math.cos(w), 0.02, r * Math.sin(w), -w, 1 - 0.03 * (i % 3), starr(0, [Math.sin(w) * 0.95783, 0, -Math.cos(w) * 0.95783], 0.075, [0.25, 0.33333, 0.41667][i % 3], 0, 0, i * 0.13)]; })] },
  Lavakaktus: { bleibt: FUNKEN, teile: [['Lavakaktus'], ...KAKTUS.map(([x, y, z, r, s], i) => ['Glutbluete', x, y, z, r, s, wachs(0.87, 1.13, 0.1, [0.25, 0.33333, 0.41667][i % 3], i * 0.17)])] },
  Drachennest: { bleibt: FUNKEN, teile: [['Drachennest'], ['Drachenei_1', -0.26, 0.26, 0.06, 0, 1, starr(0, [0.44721, 0, 0.89443], 0.06, 0.58333)], ['Drachenei_2', 0.30, 0.26, 0.10, 0, 1, starr(0, [0.44721, 0, 0.89443], 0.02793, 0.16667, 0, 0, 0.3)], ['Drachenei_3', 0.02, 0.26, -0.32, 0, 1, starr(0, [0.44721, 0, 0.89443], 0.0384, 0.25, 0, 0, 0.6)]] },
  Dornenranke: { bleibt: FUNKEN, teile: [['Dornenranke'], ...DORNEN.map(([x, y, z, t, s], i) => ['Glutbluete', x, y, z, richtung(-0.6 * Math.cos(Math.PI * t), 0.5, s), 0.92, wachs(0.88, 1.12, 0, [0.16667, 0.25, 0.33333][i % 3], i * 0.19)]), ...HAENGER.map(([x, y, z, n, s], i) => [`Glutranke_${n}`, x, y, z, i * 1.3, s, starr(0, [0.37139, 0, 0.92848], 0.12217, i % 2 ? 0.33333 : 0.25, 0, 0, i * 0.21)])] },
  Knochenbaum: { bleibt: FUNKEN, teile: [['Knochenbaum'], ...LATERNEN.map(([x, y, z], i) => ['Schaedellaterne', x, y, z, Math.atan2(x, z), 1, starr(0, [0.44721, 0, 0.89443], 0.08727, i % 2 ? 0.33333 : 0.25, 0, 0, i * 0.17)]), ...BLAETTER.map(([x, y, z], i) => ['Glutblatt', x, y, z, i * 1.7, 1.15, starr(0, [0.44023, 0.88045, 0.17609], 0.87266, 0.41667, 0.45, i % 2 ? 0.16667 : 0.08333, i * 0.2)])] },
  Hoellenglocke: { bleibt: FUNKEN, teile: [['Hoellenglocke'], ['Glocke', 0, 2.6, 0, 0, 1, starr(0, [1, 0, 0], 0.19199, 0.33333)], ['Kloeppel', 0, 2.45, 0, 0, 1, starr(0, [1, 0, 0], 0.29671, 0.33333, 0, 0, 0.08)], ...[-1, 1].map(s => ['Glockenkette', s * 0.51, 3.56, 0.30, 0, 1, starr(0, [0.95783, 0, 0.28735], 0.10472, 0.33333, 0, 0, 0.2 + s * 0.1)])] },
  Seelenorgel: { bleibt: FUNKEN, teile: [['Seelenorgel'], ...SEELEN.map(([x, y, z, hz, hub, hz2, t]) => ['Seele', x, y, z, 0, 1, starr(0, [0, 0, 1], 0.20944, hz, hub, hz2, t)]), ...[2, 6, 10, 14, 18].map((n, i) => ['Orgeltaste', -0.74 + 1.48 / 21 * (n + 0.5), 1.065, 0.14, 0, 1, starr(0, [1, 0, 0], 0.08727, i % 2 ? 0.75 : 0.5, 0, 0, (i * 0.87 + 0.29) % 1)]), ...[-1, 1].map(s => ['Orgelnoten', s * 0.34, 1.205, 0.03, 0, 1, starr(0, [1, 0, 0], 0.04363, 0.33333, 0, 0, 0.5 + 0.3 * s)])] },
  Basaltinsel: { bleibt: FUNKEN, teile: [['Basaltinsel']] },
};
let NEU = false;
export async function ladeGlut(loadKit, leicht) {
  if (NEU || !lib.GT_Drachenbrunnen || !await ladeHD(loadKit, 'glutwerk', 'HG', leicht)) return; NEU = true;
  const M = new Set(); for (const n in lib) if (n.startsWith('HG_')) for (const p of lib[n].parts) M.add(p.mat);
  for (const m of M) if (m.emissiveMap) { m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 1.0; }
  for (const p of lib.HG_Stundenglas?.parts || []) {   // Glas nur von innen zeichnen: so sieht man durch die Vorderseite den Sand rieseln
    const alt = p.mat, m = alt.clone(); m.side = THREE.FrontSide; m.onBeforeCompile = alt.onBeforeCompile; m.customProgramCacheKey = alt.customProgramCacheKey; m.userData = { ...alt.userData }; p.mat = m; if (p.still) p.still = m;
  }
  ersetze(BAU, 'GT', 'HG', (m) => m);
}
fuerEbene(5, () => tauscheHD('HG', () => null));
