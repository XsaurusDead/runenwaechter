// Fundstücke des Schlosses: Harfe, Standuhr, Grammophon, Teeservice, Aquarium, Alraunen, Schaukelstuhl und Blumenampel (assets/schloss/fs.glb und fs_mobil.glb,
// Bausteine FS_<Name>, Quelle tools/schlossfund/). ladeFund() läuft nach dem Zusatzkit assets/lebenswelt/w0: dort heißen die Objekte MO_<Name>. Ihre festen und
// bewegten Teile werden durch die neuen ersetzt, die Luftblasen im Aquarium bleiben. Aufstellung (schlossplan.js), Kollision, Lichter und Anfassen (schlossdinge.js)
// gelten weiter. Fehlt das Kit, bleibt alles beim Alten.
// Dazu die Zimmerpflanzen (assets/schloss/zp.glb und zp_mobil.glb, Bausteine ZP_<Name>, Quelle tools/schlossfund/zimmer.py): Rosenbäumchen, Leuchtfarn und Monstera
// für MO_Pflanze_8, _6 und _7, gleich hoch und mit gleich großem Topf wie die alten.
import { lib } from './assets.js';
import { fernstufen } from './mondschloss.js';
import { ersetze, starr } from './wiesenwerk.js';

const T = Math.PI * 2, NICHTS = () => false, BLASEN = (p) => p.mov?.bew === 'dampf';
const pulst = (von, bis, sy, hz, takt = 0) => [0, 0, 1, 0, 0, 0, 0, 0, von, bis, sy, hz, 0, takt];
// Saiten der Harfe: Mitte x, y (SAITENORT in tools/schlossfund/fund.py); Noten: Baustein, Ort, Umdrehungen, Hub, Hub je Sekunde
const SAITEN = [[-0.111, 0.8314], [-0.038, 0.889], [0.035, 0.9624], [0.108, 1.0554], [0.181, 1.1454], [0.254, 1.2245]];
const noten = (L) => L.map(([n, x, y, z, spin, hub, hz, t]) => ['Note_' + n, x, y, z, 0, 1, [spin, 0, 1, 0, 0, 0, hub, hz, 0.86, 1.14, 1, 0.25, 0, t]]);
// Fische: Mitte x, y, Halbmesser der Bahn, Richtung, Umdrehungen in 12 s, Hub je Sekunde, Takt
const FISCHE = [[-0.05, 0.95, 0.186, -1, 2, 0.25, 0], [0.16, 1.05, 0.124, 1, 3, 0.33333, 0.3], [0, 0.90, 0.17, -1, 2, 0.25, 0.55], [0.22, 1.14, 0.161, -1, 3, 0.33333, 0.75], [-0.12, 0.92, 0.087, 1, 2, 0.25, 0.1]];
const RANKEN = [[1, 1], [2, 0.95], [3, 0.92], [1, 0.82], [2, 1.05], [3, 1.0], [1, 0.9]], TASSEN = [[0.092, -0.015], [0.02, 0.135], [-0.125, 0.11]], TANG = [[1, -0.40, 0.02, 0, 1], [2, 0.16, -0.13, 0, 1], [1, 0.47, -0.06, 1.2, 0.8]];
// Einschenken: Kanne und Strahl laufen nach derselben Uhr (15. Wert) um denselben Punkt. Kippt die Kanne nach vorn, wächst der Strahl von der Tülle bis in die Tasse; hebt sie sich, reißt er ab.
const GIESSEN = { ort: [-0.075, 0.25, -0.04], kanne: [...starr(0, [0, 0, 1], -0.12, 0.125, 0.006, 0.25, 0), 1], strahl: [0, 0, 1, 0, 0, 0, 0, 0, 0.98, 1.02, 50, 0.125, 0, 0, 1] };
const BAU = {
  Harfe: { bleibt: NICHTS, teile: [['Harfe'], ...SAITEN.map(([x, y], i) => [`Saite_${i + 1}`, x, y, 0, 0, 1, starr(0, [0, 0, 1], 0.012, 1.6 + (i * 7 % 6) * 0.09, 0, 0, i * 0.31 % 1)]), ...noten([[1, -0.02, 1.02, 0.16, 0.5236, 0.10, 0.16667, 0], [2, 0.16, 1.30, 0.14, 1.0472, 0.13, 0.25, 0.3], [3, -0.20, 1.35, 0.10, 0.5236, 0.16, 0.33333, 0.6], [1, 0.06, 1.66, 0.08, 1.0472, 0.10, 0.25, 0.8]])] },
  Standuhr: { bleibt: NICHTS, teile: [['Standuhr'], ['Mondscheibe', 0, 1.83, 0.172, 0, 1, starr(-0.5236, [0, 0, 1])], ['Zeiger_klein', 0, 1.83, 0.186, 0, 1, starr(-0.5236, [0, 0, 1])], ['Zeiger_gross', 0, 1.83, 0.192, 0, 1, starr(-2.0944, [0, 0, 1])],
    ['Pendel', 0, 1.47, 0.03, 0, 1, starr(0, [0, 0, 1], 0.13963, 0.5)], ...[-1, 1].map(s => ['Uhrgewicht', s * 0.115, 1.16 + 0.04 * s, -0.03, 0, 1, starr(0, [0, 1, 0], 0, 0, 0.07 * s, 0.08333)]), ['Eulenaugen', 0, 1.435, 0.149, 0, 1, starr(0, [0, 0, 1], 0.10472, 0.5), [0, 1.52, 0.16]]] },
  Grammophon: { bleibt: NICHTS, teile: [['Grammophon'], ['Schallplatte', -0.01, 0.196, 0.02, 0, 1, starr(-Math.PI, [0, 1, 0])], ['Trichter', -0.02, 0.54, -0.10, 0, 1, pulst(0.978, 1.024, 1, 0.66667)], ['Tonarm', 0.14, 0.262, -0.14, 0, 1, starr(0, [0, 0.95783, 0.28735], 0.022, 0.5)], ['Kurbel', 0.195, 0.10, 0.05, 0, 1, starr(2.0944, [1, 0, 0])],
    ...noten([[2, -0.22, 0.86, 0.24, 0.5236, 0.10, 0.16667, 0], [1, -0.34, 1.02, 0.34, 1.0472, 0.13, 0.25, 0.3], [3, -0.10, 1.06, 0.30, 0.5236, 0.16, 0.33333, 0.6]])] },
  Teeservice: { bleibt: NICHTS, teile: [['Teeservice'], ...TASSEN.map(([x, z], i) => [`Teetasse_${i + 1}`, x, 0.022, z, -i * 1.22, 1, starr(0, [0.92848, 0, 0.37139], 0.05, 0.25 + i / 12, 0.004, 0.25 + i / 12, i * 0.3), [x, 0.018, z]]), ['Teekanne', -0.075, 0.235, -0.04, 0, 1, GIESSEN.kanne, GIESSEN.ort],
    ['Teestrahl', 0.080, 0.1917, -0.03, 0, [1, 0.556, 1], GIESSEN.strahl, GIESSEN.ort], ['Teeloeffel', 0.020, 0.060, 0.135, 0, 1, starr(Math.PI, [0, 1, 0])]] },
  Aquarium: { bleibt: BLASEN, teile: [['Aquarium'], ['Wasserspiegel', 0, 1.225, 0, 0, 1, starr(0, [0, 0, 1], 0.00873, 0.33333, 0.002, 0.41667)], ...FISCHE.map(([x, y, r, d, n, hz, t], i) => [`Fisch_${i + 1}`, x, y, 0.02 + r, d > 0 ? 0 : Math.PI, 1, starr(d * T * n / 12, [0, 1, 0], 0, 0, 0.018, hz, t), [x, y, 0.02]]),
    ...TANG.map(([n, x, z, rot, s], i) => [`Wasserpflanze_${n}`, x, 0.765, z, rot, s, starr(0, [0.28735, 0, 0.95783], 0.105, i % 2 ? 0.33333 : 0.25, 0, 0, i * 0.23)])] },
  Alraunen: { bleibt: NICHTS, teile: [['Alraunen'], ...[[0, 0.184, 0.04, 0.12217, 0.25, 0.010], [0.27, 0.1564, -0.05, 0.06981, 0.08333, 0.004], [-0.26, 0.1472, -0.03, 0.15, 0.41667, 0.012]].map(([x, y, z, osc, hz, hub], i) => [`Alraun_${i + 1}`, x, y, z, 0, 1, [0, 0.33035, 0, 0.94386, osc, hz, hub, hz, 0.98, 1.02, 0.05, hz, 0, i * 0.27]])] },
  Schaukelstuhl: { bleibt: NICHTS, teile: [['Schaukelstuhl', 0, 0.55, 0, 0, 1, starr(0, [1, 0, 0], 0.08727, 0.33333)], ['Wollfaden'], ['Wollknaeuel', 0.42, 0.075, 0.22, 0, 1, starr(0, [0, 0.19612, 0.98058], 0.45379, 0.16667)], ['Strickzeug', 0, 0.60, 0.27, 0, 1, starr(0, [0, 0, 1], 0.05236, 0.5)],
    ...[1, 2].map(k => [`Stricknadel_${k}`, 0, 0.60, 0.27, 0, 1, starr(0, [0, 0.37139, 0.92848], 0.15708, 1, 0, 0, k === 2 ? 0.25 : 0)])] },
  Blumenampel: { bleibt: NICHTS, teile: [['Blumenampel', 0, 0, 0, 0, 1, starr(0, [0.92848, 0, 0.37139], 0.04363, 0.16667)], ['Ampelgruen', 0, 0, 0, 0, 1, starr(0, [0.92848, 0, 0.37139], 0.04363, 0.16667)], ['Irrlicht', 0.06, -0.38, 0, 0, 1, starr(T * 3 / 12, [0.19612, 0.98058, 0], 0, 0, 0.04, 0.33333), [0, -0.38, 0]],
    ...RANKEN.map(([n, s], i) => { const w = i * T / 7; return [`Ampelranke_${n}`, 0.150 * Math.cos(w), -0.598, 0.150 * Math.sin(w), -w, s, starr(0, [Math.sin(w), 0, -Math.cos(w)], 0.075, i % 2 ? 0.25 : 0.16667, 0, 0, i * 0.17 % 1)]; })] },
};
// Zweige, Wedel und Blätter nicken um ihren Ansatz; w = Richtung, in die sie zeigen
const nickt = (w, osc, hz, takt) => starr(0, [Math.sin(w), 0, Math.cos(w)], osc, hz, 0, 0, takt % 1), GOLD = 2.39996;
const KRONEN = [[0, 1.15, 0, 'gross', 0.3], [0.115, 1.00, 0.045, 'klein', 1.0], [-0.115, 0.90, 0.055, 'klein', 2.6], [0.015, 1.045, -0.110, 'klein', 4.1], [0.03, 1.09, 0.105, 'klein', 5.2]];
const PFLANZEN = {
  Pflanze_8: { bleibt: NICHTS, teile: [['Rosenbaum'], ...KRONEN.map(([x, y, z, g, w], i) => [`Krone_${g}`, x, y, z, w, 1, nickt(w, 0.030, i % 2 ? 0.25 : 0.16667, i * 0.21), [x, y - 0.03, z]])] },
  Pflanze_6: { bleibt: NICHTS, teile: [['Farntopf'], ...Array.from({ length: 14 }, (_, i) => [`Wedel_${i % 5 < 3 ? 1 : 2}`, 0, 0.30, 0, i * GOLD, 1 - 0.012 * i, nickt(i * GOLD, 0.045, [0.16667, 0.25, 0.33333][i % 3], i * 0.37)]),
    ...Array.from({ length: 6 }, (_, i) => { const w = T * i / 6 + 0.3; return ['Leuchtbluete', 0, 0.31, 0, w, [1, 0.88, 1.10][i % 3], nickt(w, 0.055, i % 2 ? 0.25 : 0.33333, i * 0.17)]; })] },
  Pflanze_7: { bleibt: NICHTS, teile: [['Monstertopf'], ...[1, 0.92, 1.06, 0.96, 0.88, 1, 1, 0.94, 1.04, 0.9].map((s, i) => [`Blatt_${i < 6 ? 1 : 2}`, 0, 0.30, 0, i * GOLD, s, nickt(i * GOLD, 0.035, i % 2 ? 0.25 : 0.16667, i * 0.29)])] },
};
async function ladePflanzen(loadKit, leicht) {
  const u = 'assets/schloss/zp' + (leicht ? '_mobil' : ''); try { await loadKit(u + '.glb'); } catch (e) { console.warn('Bausatz fehlt, die alten Zimmerpflanzen bleiben:', e.message); return; }
  await fernstufen(u + '_fern.bin').catch(e => console.warn('Fernstufen fehlen, alles bleibt fein:', e)); leuchten('ZP_', 1.2); ersetze(PFLANZEN, 'MO', 'ZP', (m) => m);
}
function leuchten(vorsatz, relief) {
  const M = new Set(); for (const n in lib) if (n.startsWith(vorsatz)) for (const p of lib[n].parts) M.add(p.mat);
  for (const m of M) { if (m.emissiveMap) { m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 1; } else m.emissive.set(0); if (m.normalMap) m.normalScale.set(relief, relief * Math.sign(m.normalScale.y || 1)); }
}
let NEU = false, GRUEN = false;
export async function ladeFund(loadKit, leicht) {   // beide Bausätze zugleich, das spart beim Betreten des Schlosses eine Wartezeit
  const L = []; if (!GRUEN && lib.MO_Pflanze_8) { GRUEN = true; L.push(ladePflanzen(loadKit, leicht)); } if (!NEU && lib.MO_Harfe) { NEU = true; L.push(ladeStuecke(loadKit, leicht)); } await Promise.all(L);
}
async function ladeStuecke(loadKit, leicht) {
  const u = 'assets/schloss/fs' + (leicht ? '_mobil' : '');
  try { await loadKit(u + '.glb'); } catch (e) { NEU = false; console.warn('Bausatz fehlt, die alten Fundstücke bleiben:', e.message); return; }
  await fernstufen(u + '_fern.bin').catch(e => console.warn('Fernstufen fehlen, alles bleibt fein:', e)); leuchten('FS_', 1.6); ersetze(BAU, 'MO', 'FS', (m) => m);
}
