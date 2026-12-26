// Einrichtung der Häuser im Offenen Grasland: jedes Haus hat andere Bewohner. Reine Daten in Hauskoordinaten (Tür bei +z, Boden bei 0.03),
// gezeichnet wird in world1.js. Kommt ohne den gemeinsamen Würfel der Karte aus: Wege, Gegner und Beute bleiben, wie sie sind.
//   Haus A: 6 × 8 m · B: 6 × 6 m · C: 4 × 6 m. Fenster (Mitte 1,63 m): A links z -1 und 3, rechts z 1 und -3 · B links und rechts z 0 · C links und rechts z 0,
//   hinten je eins rechts, vorn neben der Tür. Balken in 2,98 m Höhe: A z -2, 0, 2 · B und C z -1, 1. Schornstein: A (1.6, -1.6), B (-1.6, 0.46).
const Q = Math.PI / 2, TI = 0.84, SCH = 1.03;   // Höhe von Tischplatte und Schrank
export const BALKEN = 2.97;

const lampe = (x, z, k = 0.42) => [['MO_Schilderkette', x, BALKEN - 0.2, z, 0], ['MO_Laterne', x, BALKEN - 0.4 - 0.66 * k, z, 0.6, k]];   // an einem Kettenglied unter dem Balken
const herd = (x, z, rot, b = 0.6) => [['MO_Kamin', x, 0.03, z, rot, [b, 0.62, 0.75]], ['MO_Kaminfeuer', x, 0.03, z, rot, [b, 0.62, 0.75]]];

// Was auf dem Tisch steht (Mitte x, z), längs in z
const TISCH = {
  gelehrt: (x, z) => [['MO_MD_BookOpen', x - 0.1, TI, z, -Q, 0.32], ['MO_Armillar', x + 0.18, TI, z - 1.02, 0.5, 0.72], ['MO_Feder', x + 0.28, TI, z + 0.28, 0.4, 0.8], ['MO_Scroll_1', x - 0.2, TI, z + 0.62, 0.3], ['MO_Scroll_2', x + 0.16, TI, z + 0.8, 1.2], ['MO_BookStack_1', x + 0.2, TI, z + 1.15, 0.3], ['CandleStickTriple', x + 0.3, TI, z - 0.42, Q], ['MO_BookGroupSmall_1', x - 0.15, TI, z - 0.75, 1.3]],
  familie: (x, z) => [['CandleStickTriple', x, TI, z, Q], ['Mug', x - 0.32, TI, z - 0.5, 1], ['Mug', x - 0.3, TI, z + 0.55, 2.4], ['Mug', x + 0.32, TI, z + 0.1, 4], ['Pot2', x + 0.05, TI, z - 0.85, 0.4, 0.55], ['MO_BookStack_2', x + 0.2, TI, z + 1.05, 0.8], ['MO_Bottle_1', x + 0.15, TI, z + 0.45, 0, 0.8]],
  bauer: (x, z) => [['Candles_1', x + 0.05, TI, z + 0.1, 1, 0.34], ['MH_Kuerbis_2', x - 0.05, TI, z - 0.75, 0.6, 0.62], ['Mug', x - 0.3, TI, z + 0.35, 1], ['Mug', x + 0.3, TI, z - 0.3, 3], ['FarmCrateApple', x + 0.05, TI, z + 0.9, Q + 0.2, 0.72], ['Pot2', x + 0.28, TI, z + 0.42, 0, 0.42]],
  handwerk: (x, z) => [['CandleStick', x + 0.25, TI, z - 0.2, 0], ['MO_Scroll_2', x - 0.1, TI, z + 0.1, 0.4, 1.3], ['MO_Scroll_1', x + 0.1, TI, z + 0.42, 1.1], ['MO_Sanduhr', x + 0.25, TI, z - 0.85, 0.4, 0.8], ['Mug', x - 0.3, TI, z + 0.75, 1], ['MO_BookStack_2', x + 0.1, TI, z + 1.1, 0.3]],
  schneider: (x, z) => [['CandleStick', x + 0.3, TI, z, 0], ['MO_Scroll_1', x - 0.15, TI, z + 0.3, 0.2, 1.2], ['MO_BookStack_1', x + 0.2, TI, z - 0.95, 0.5], ['MO_Chalice', x + 0.25, TI, z + 0.6, 0], ['MO_Pflanze_4', x + 0.05, TI, z + 1.1, 0, 0.6]],
  kraeuter: (x, z) => [['MO_MD_BookOpen', x - 0.12, TI, z - 0.1, -Q, 0.3], ['MO_Potion_1', x + 0.3, TI, z - 0.55, 0, 1.2], ['MO_Potion_2', x + 0.12, TI, z - 0.8, 0, 1.2], ['MO_Potion_4', x + 0.3, TI, z - 0.95, 0, 1.2], ['MO_SmallBottles_1', x + 0.2, TI, z + 0.45, Q, 1.4], ['MO_Chalice', x - 0.25, TI, z + 0.5, 0], ['CandleStick', x + 0.3, TI, z + 0.15, 0], ['MO_Pflanze_3', x + 0.05, TI, z + 1.0, 0.4, 0.55]],
  sterne: (x, z) => [['MO_Armillar', x + 0.1, TI, z - 0.95, 0.5, 0.95], ['MO_MD_BookOpen', x - 0.12, TI, z, -Q, 0.32], ['MO_Sanduhr', x + 0.28, TI, z + 0.5, 0.3, 0.9], ['CandleStickTriple', x + 0.3, TI, z - 0.45, Q], ['MO_Scroll_2', x - 0.1, TI, z + 0.6, 0.9, 1.2], ['MO_BookStack_1', x + 0.15, TI, z + 1.05, 0.3]],
};
const FARBE = { gelehrt: 0x2f4a8a, familie: 0x8a2a30, bauer: 0x3f7a3a, handwerk: 0x7a4a26, schneider: 0x6a3a86, kraeuter: 0x2f6f5a, sterne: 0x2a3a78, jaeger: 0x5a6a2e };

// Haus A: links in der Mitte (zwischen den Pfosten z 0 und 2) und vorn links das Handwerk der Bewohner
const PLATZ_A = {
  gelehrt: [['Bookcase_2', -2.6, 0.03, 1.0, Q], ['BookStand', -1.95, 0.03, 2.85, 2.5], ['BookStack_1', -2.1, 0.03, 2.05, 0.6, 1.2], ['MO_BookStack_2', -2.5, 0.03, 2.2, 2, 1.2], ['MO_BookStack_2', 2.45, 0.03, 3.45, 0.4, 1.2], ['MO_BookStack_1', 2.2, 0.03, 3.15, 1.4, 1.1], ['MO_Globusmond', 2.35, SCH + 0.16, -3.64, 0.4, 0.16]],
  familie: [['MO_Bench', -2.55, 0.03, 1.0, Q, [0.6, 0.95, 0.95]], ['MO_ShelfArch', -2.85, 1.75, 1.0, Q, 0.9], ['Mug', -2.7, 1.875, 0.82, 1, 0.9], ['MO_Bottle_1', -2.71, 1.875, 1.18, 0, 0.6], ['MO_BookGroupSmall_1', -2.7, 1.39, 0.8, Q, 0.9], ['MO_Potion_2', -2.7, 1.39, 1.2, 0], ['MO_Pflanze_8', -2.35, 0.03, 3.3, 0.4], ['Barrel', 2.4, 0.03, 3.35, 0.7], ['MO_Pflanze_4', 2.35, SCH, -3.64, 0, 0.6], ['Pot1Broken', -1.25, 0.03, 3.3, 2, 0.8]],
  bauer: [['BarrelHolder', -2.42, 0.03, 1.0, Q], ['FarmCrateApple', -2.35, 0.03, 2.7, Q], ['FarmCrateCarrot', -2.4, 0.03, 3.35, Q + 0.15], ['FarmCrateEmpty', -1.75, 0.03, 3.45, 0.3], ['BarrelApples', 2.4, 0.03, 3.35, 0.7], ['BucketWooden_1', 2.55, 0.03, -0.2, 0], ['MH_Kuerbis_1', 1.65, 0.03, 3.4, 0.5, 0.9], ['Pot2', 2.35, SCH, -3.64, 0, 0.7]],
  handwerk: [['MO_Workbench', -2.36, 0.03, 1.0, Q, 0.84], ['MO_PegRack', -2.84, 1.75, 1.0, Q], ['WeaponStand', -2.3, 0.03, 3.0, Q, 0.9], ['AnvilLog', 2.3, 0.03, 3.25, -0.7], ['Rope_2', -1.5, 0.03, 3.4, 0, 0.8], ['MO_Bottle_1', 2.35, SCH, -3.64, 0, 0.9], ['ChainCoil', 1.5, 0.03, 3.45, 0.6, 0.55]],
  schneider: [['MO_Spiegel', -2.7, 0.03, 1.0, Q, 0.62], ['MO_Pflanze_6', -2.4, 0.03, 3.3, 0.4, 0.9], ['MO_CrateWooden', 2.35, 0.03, 3.3, 0.15, 0.8], ['MO_BookStack_1', 2.4, SCH, -3.64, 0.5], ['MH_Waesche_Kleid', -2.1, 2.92, 2, 0, 0.9], ['MH_Waesche_Tuch_1', -1.35, 2.92, 2, 0, 0.9], ['MH_Waesche_Decke', 1.7, 2.92, 2, 0, 0.8], ['MH_Waesche_Tuch_3', 2.4, 2.92, 2, 0, 0.85]],
};
const PLATZ_B = {
  kraeuter: [['Cauldron', 2.2, 0.03, -1.3, 0.4, 0.85], ['MO_ShelfSmallBottles', 2.84, 1.6, 1.6, -Q], ['MO_ShelfArch', 0.78, 1.72, -2.84, 0], ['MO_Potion_1', 0.55, 1.86, -2.67, 0, 1.2], ['MO_Potion_4', 0.78, 1.86, -2.67, 0, 1.2], ['MO_Potion_2', 1.0, 1.86, -2.67, 0, 1.1], ['MO_BookGroupSmall_2', 0.62, 1.32, -2.67, 0], ['MO_SmallBottles_1', 0.98, 1.32, -2.67, 0, 1.3], ['MO_Pflanze_6', 0.95, 0.03, -2.45, 0.6, 0.8], ['MO_Pflanze_3', 2.35, SCH, -2.64, 0.2, 0.7], ['MO_Pflanze_4', 1.7, SCH, -2.64, 0.2, 0.55], ['CageSmall', 2.35, 0.03, 2.4, 0.3, 0.8], ['MO_Pflanze_8', -0.85, 0.03, 2.5, 0.4, 0.7]],
  sterne: [['MO_Fernrohr', 2.2, 0.03, -1.35, -0.8, 0.85], ['MO_ShelfArch', 0.78, 1.72, -2.84, 0], ['MO_BookGroupSmall_1', 0.58, 1.86, -2.67, 0], ['MO_Sanduhr', 0.98, 1.86, -2.67, 0.3, 0.7], ['MO_BookGroupSmall_3', 0.98, 1.32, -2.67, 0], ['MO_BookGroupSmall_2', 0.6, 1.32, -2.67, 0], ['MO_Globusmond', 2.3, SCH + 0.2, -2.64, 0.4, 0.2], ['MO_BookStack_1', 1.7, SCH, -2.64, 0.5], ['MO_BookStack_2', 0.95, 0.03, -2.5, 0.3, 1.3], ['MO_BookStack_1', 1.3, 0.03, -2.35, 1.3, 1.2], ['BookStand', 2.3, 0.03, 2.4, -2.4], ['MO_Luftschiff', 1.7, 2.42, 1.0, 0.5, 0.5], ['MO_Schilderkette', 1.7, 2.85, 1.0, 0]],
};
// Hänge-Kräuter kopfüber an einem Balken
const buendel = (z, xs) => xs.map((x, i) => [['RW_FlaxGroup', 'RW_StarGroup', 'RW_PoppyGroup'][i % 3], x, BALKEN + 0.02, z, i * 1.7, [0.17, 0.4 + (i % 2) * 0.06, 0.17], null, true]);

export function stube(typ, art) {
  const t = FARBE[art], ein = []; let moebel, rauchfang = null;
  if (typ === 'C') {
    ein.push(['BedTwin1', -0.88, 0.03, -1.6, 0], ['Barrel', 1.4, 0.03, -2.4, 1], ['MO_Workbench', -1.41, 0.03, 1.5, Q, 0.8], ['MO_PegRack', -1.84, 1.7, 1.5, Q], ['AxeBronze', -1.35, 0.8, 1.15, 0.5, 0.8, null, 'liegt'], ['Mug', -1.5, 0.75, 1.95, 1], ['CandleStick', -1.6, 0.75, 1.5, Q],
      ['Skull', 1.62, 1.69, 1.3, -Q, 0.5], ['ShelfSimple', 1.86, 1.6, 1.3, -Q, 0.9], ['MO_Bottle_1', 1.7, 1.69, 1.65, 0, 0.7], ['Stool', -0.45, 0.03, 1.55, 0.6], ['BearTrapClosed', 1.45, 0.03, 0.4, 0.4, 0.5], ['Rope_2', -1.35, 0.03, 0.25, 0, 0.75], ['MO_Teppich_Rund', 0.35, 0.04, 0.9, 0.3, 0.62, t], ...lampe(-0.1, 1));
    moebel = [[-0.88, -2.06, -0.88, -1.14, 0.72], [1.4, -2.4, 1.4, -2.4, 0.3], [-1.41, 1.05, -1.41, 1.95, 0.4]];
  } else if (typ === 'A') {
    ein.push(['BedTwin1', -1.88, 0.03, -2.6, 0], ['Cabinet', 2.0, 0.03, -3.64, 0], ['CandleStick', 1.65, SCH, -3.64, 0], ['TableLarge', 1.6, 0.03, 1.3, Q], ['Chair_1', 0.86, 0.03, 0.75, Q], ['Chair_1', 0.78, 0.03, 1.85, Q + 0.3], ['Chair_1', 2.42, 0.03, 1.25, -Q], ...herd(2.43, -1.55, -Q), ['MO_Holzscheite', 2.55, 0.03, -0.32, 0], ['MO_Teppich_Kamin', -0.55, 0.04, 0.2, 0, [0.82, 1, 0.86], t], ...TISCH[art](1.6, 1.3), ...PLATZ_A[art], ...lampe(-0.3, 0));
    rauchfang = { seite: 1, z0: -2.2, z1: -0.9, u: [1.26, 1.98, -1.94, -1.3] };
    moebel = [[-1.88, -3.06, -1.88, -2.14, 0.72], [1.6, 0.4, 1.6, 2.2, 0.48], [1.5, -3.64, 2.5, -3.64, 0.2], [2.5, -2.2, 2.5, -0.9, 0.5], [-2.55, 0.5, -2.55, 1.5, art === 'handwerk' ? 0.42 : art === 'bauer' ? 0.38 : 0.24], [2.4, 3.3, 2.4, 3.3, 0.34]];
    if (art === 'gelehrt') moebel.push([-1.95, 2.85, -1.95, 2.85, 0.26]); else if (art === 'bauer') moebel.push([-2.4, 2.6, -2.4, 3.4, 0.3]); else if (art === 'handwerk') moebel.push([-2.3, 2.5, -2.3, 3.5, 0.42]); else moebel.push([-2.4, 3.3, -2.4, 3.3, 0.3]);
  } else {
    ein.push(['BedTwin1', -1.88, 0.03, -1.6, 0], ['Cabinet', 2.0, 0.03, -2.64, 0], ['TableLarge', 1.6, 0.03, 0.9, Q, [0.92, 1, 1]], ['Chair_1', 0.86, 0.03, 0.4, Q], ['Chair_1', 0.78, 0.03, 1.4, Q + 0.3], ...herd(-2.43, 1.62, Q, 0.52), ['MO_Holzscheite', -2.5, 0.03, 0.45, 0], ['MO_Teppich_Rund', -0.35, 0.04, 0.6, 0.3, 0.86, t], ...TISCH[art](1.6, 0.9), ...PLATZ_B[art], ...lampe(0.1, art === 'kraeuter' ? 1 : -1));
    if (art === 'kraeuter') ein.push(...buendel(-1, [0.35, 0.75, 1.15, 1.55, 1.95, 2.4]));
    rauchfang = { seite: -1, z0: 1.05, z1: 2.2, u: [1.26, 1.98, 0.14, 0.78] };
    moebel = [[-1.88, -2.06, -1.88, -1.14, 0.72], [1.6, 0.05, 1.6, 1.75, 0.48], [1.5, -2.64, 2.5, -2.64, 0.2], [-2.5, 1.05, -2.5, 2.2, 0.5], [2.2, -1.35, 2.2, -1.35, 0.42], [2.35, 2.4, 2.35, 2.4, 0.3]];
  }
  const KLEIN = /Mug|SmallBottles_1|Scroll|BookStack|BookGroup|Potion|Bottle|Chalice|Feder|Sanduhr|Armillar|CandleStick|Candles|BookOpen|Pflanze_[34]|Kuerbis|Skull|Axe|FarmCrate|Pot2|Globusmond/;
  return { moebel, rauchfang, furniture: ein.map(([n, x, y, z, r, s = 1, ton = null, kopf = false]) => ({ n, x, y, z, r, s, ton, kopf, klein: KLEIN.test(n) })) };
}
// Bewohner der fünf Häuser: h1 und h3 im Weiler verschieden, h2 (das kleinere) Kräuter- oder Sternkunde, h4 der Hof, h5 die Jägerhütte
export function bewohner(seed) {
  let q = (seed * 2654435761 + 97) >>> 0; const r = () => (q = Math.imul(q ^ (q >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296;
  const l = ['gelehrt', 'familie', 'handwerk', 'schneider'], a = l.splice(Math.floor(r() * 4), 1)[0], b = l[Math.floor(r() * 3)];
  const h2 = r() < 0.5 ? 'kraeuter' : 'sterne', rest = l.filter(x => x !== b);
  return { h1: a, h2, h3: b, h4: 'bauer', h5: 'jaeger', h6: rest[0], h7: h2 === 'sterne' ? 'kraeuter' : 'sterne', h8: rest[1] };
}
