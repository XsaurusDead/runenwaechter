// Himmel, Wolken und Luft je Stimmung – alle Zahlen an einer Stelle. Farben sind Bildschirmfarben 0..1.
// himmel/wolken/nacht/finster/polarlicht: siehe Himmelszelt (himmel.js) · luft: siehe nimmLuft (luft.js) · bilder: welche Dateien aus assets/himmel gebraucht werden
// Der Horizont ist immer die Nebelfarbe der Welt: So gehen ferne Berge ohne Kante in den Himmel über.
import { makeRng as zufall } from './rng.js';

const hx = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], G = Math.PI / 180;

// Wolkenkarten auf einem Feld verteilen (−1..1), große mit Abstand zueinander. art: { Name: [Anzahl, Breite von, bis, Höhe von, bis] }
export function wolkenfeld(saat, art) {
  const r = zufall(saat), l = [], paar = { M: ['M1', 'M2', 'M3', 'M4'], T: ['T1', 'T2'], H: ['H1', 'H2'], L: ['L1', 'L2'], CB: ['CB'] };
  for (const [n, [zahl, b0, b1, h0, h1]] of Object.entries(art)) for (let i = 0; i < zahl; i++) {
    let x, z, k = 0; const b = b0 + r() * (b1 - b0); do { x = r() * 2 - 1; z = r() * 2 - 1; } while (++k < 40 && l.some(q => { let dx = Math.abs(q[1] - x), dz = Math.abs(q[2] - z); dx = Math.min(dx, 2 - dx); dz = Math.min(dz, 2 - dz); return Math.hypot(dx, dz) * 560 < (q[4] + b) * 0.42; }));
    l.push([paar[n][(i + (r() * 2 | 0)) % paar[n].length], x, z, (h0 + r() * (h1 - h0)) * 1.3, b, r() < 0.5]); }
  return l;
}

const TAG = ['wolken_a', 'wolken_b', 'zirrus', 'dunst'], NACHT = ['milch', 'mond', 'planeten', 'ringe', 'tafel', 'loch', 'dunst'];
// Sterne und ferne Welten über den Ebenen: tief genug, dass man sie beim Laufen sieht
const nachtwelten = (mond, mondG) => ({ mond, mondG, sterne: 3200, schnuppen: true,
  planeten: [['gas1', -20 * G, 31 * G, 0.105, { ring: true, neig: 0.42, w: 0.05, speed: 0.0006 }], ['ozean', 62 * G, 37 * G, 0.052, { mond: 0.24, neig: 0.3, w: 0.05, speed: -0.0009 }], ['gas2', 152 * G, 27 * G, 0.060, { neig: -0.5, w: 0.06, speed: 0.0007 }], ['lava', -162 * G, 22 * G, 0.027, { w: 0.05, speed: 0.0012 }], ['gestein', 100 * G, 58 * G, 0.030, { w: 0.05, speed: -0.0008 }]],
  ferne: [[0, 24 * G, 52 * G, 0.26, { roll: 0.5, dreht: 0.006, kipp: 0.75, k: 1.15 }], [3, 118 * G, 27 * G, 0.17, { wallt: 1, k: 1.0 }], [4, -62 * G, 20 * G, 0.17, { wallt: 1, k: 1.05 }], [2, -98 * G, 26 * G, 0.10, { roll: -0.5, k: 1.1 }], [6, 172 * G, 55 * G, 0.24, { wallt: 1.2, k: 0.9 }], [7, 42 * G, 22 * G, 0.075, { k: 1.1 }], [5, -140 * G, 46 * G, 0.075, { wallt: 0.8, k: 1.1 }], [1, 85 * G, 76 * G, 0.16, { dreht: -0.005, k: 1.0 }]],
  loch: [-44 * G, 54 * G, 0.20, 0.35], komet: [140 * G, 44 * G, 0.24, -0.5],
  bilder: [['hirsch', 0 * G, 62 * G, 0.20, 0], ['drache', -110 * G, 66 * G, 0.24, 0.2], ['krone', 80 * G, 50 * G, 0.13, 0], ['phoenix', 135 * G, 62 * G, 0.18, -0.1], ['schluessel', -75 * G, 40 * G, 0.12, 0.2], ['zauberer', 200 * G, 38 * G, 0.17, 0]] });
// Über dem Schloss: alles hoch am Himmel, denn man schaut durch die Glaskuppel
const SCHLOSS = { mond: [-0.2, 0.86, -0.46], mondG: 0.075, sterne: 3600, schnuppen: true,
  planeten: [['gas1', 128 * G, 56 * G, 0.115, { ring: true, neig: 0.42, w: 0.05, speed: 0.0030 }], ['ozean', 12 * G, 54 * G, 0.066, { mond: 0.24, neig: 0.3, w: 0.05, speed: 0.0030 }], ['gas2', -70 * G, 42 * G, 0.055, { neig: -0.5, w: 0.06, speed: 0.0030 }], ['lava', 70 * G, 45 * G, 0.032, { w: 0.05, speed: 0.0030 }], ['gestein', 160 * G, 42 * G, 0.034, { w: 0.05, speed: 0.0030 }]],
  ferne: [[0, 60 * G, 74 * G, 0.24, { roll: 0.5, dreht: 0.008, kipp: 0.4, k: 1.25 }], [3, -160 * G, 58 * G, 0.17, { wallt: 1, k: 1.1 }], [4, -25 * G, 44 * G, 0.15, { wallt: 1, k: 1.05 }], [6, 95 * G, 44 * G, 0.20, { wallt: 1.2, k: 0.9 }], [2, 40 * G, 48 * G, 0.10, { roll: 0.6, k: 1.1 }], [5, 172 * G, 74 * G, 0.065, { wallt: 0.8, k: 1.1 }], [7, -95 * G, 34 * G, 0.075, { k: 1 }]],
  loch: [-32 * G, 66 * G, 0.19, 0.35], komet: [-130 * G, 42 * G, 0.20, 0.4],
  bilder: [['hirsch', 25 * G, 66 * G, 0.15, 0], ['drache', 150 * G, 70 * G, 0.18, 0.2], ['krone', -135 * G, 72 * G, 0.10, 0], ['phoenix', 100 * G, 62 * G, 0.14, -0.1], ['schluessel', -60 * G, 56 * G, 0.10, 0.2], ['zauberer', 200 * G, 60 * G, 0.14, 0]] };

const NACHTHIMMEL = { mitte: [0.050, 0.075, 0.205], zenit: [0.012, 0.022, 0.078], hm: 0.42, sterne: 1 };
export const ZELT = {
  // Ebene 1
  tag: { bilder: TAG, himmel: { hor: hx(0xdfe3d6), mitte: [0.52, 0.735, 0.925], zenit: [0.155, 0.395, 0.775], hm: 0.34, sonne: { dir: [-0.45, 0.62, -0.64], farbe: [1.0, 0.925, 0.76], r: 0.026, kranz: 1 }, zirrus: [0.50, 0.22, 0.55], zirrusFarbe: [1, 1, 1] },
    wolken: { liste: wolkenfeld(11, { CB: [1, 330, 330, 62, 62], T: [3, 120, 150, 62, 78], M: [11, 120, 210, 62, 100], H: [8, 60, 105, 70, 125] }), hell: [1.0, 0.985, 0.945], schatten: [0.535, 0.640, 0.800], saum: [1, 0.94, 0.78], dunst: 0.55, zug: [1.5, 0.6] },
    luft: { sonne: [-0.45, 0.62, -0.64], glut: 0.13, farbe: [1.0, 0.82, 0.50], schaerfe: 4, schatten: { zug: [1.5, 0.6], mass: 0.030, k: 0.42 } } },
  nacht: { bilder: NACHT, himmel: { ...NACHTHIMMEL, hor: hx(0x10163a) }, nacht: nachtwelten([-0.40, 0.60, -0.69], 0.070), licht: { dir: [-0.40, 0.60, -0.69], k: 1.25 },
    luft: { sonne: [-0.40, 0.45, -0.69], glut: 0.16, farbe: [0.45, 0.58, 1.0], schaerfe: 4, boden: { ueber: 0.3, dicke: 1.7, dichte: 0.022, max: 0.62, farbe: [0.185, 0.235, 0.420] } } },
  herbst: { bilder: [...TAG, 'decke_0_l', 'decke_0_d'], himmel: { hor: hx(0xd8a078), mitte: [0.900, 0.560, 0.455], zenit: [0.250, 0.235, 0.470], hm: 0.30, sonne: { dir: [-0.62, 0.2, -0.76], farbe: [1.0, 0.70, 0.36], r: 0.034, kranz: 1.4, hell: 1.05 }, bogen: true, zirrus: [0.55, 0.20, 0.45], zirrusFarbe: [1.0, 0.66, 0.52], schaefchen: 0.85, deckeHell: [1.0, 0.70, 0.46], deckeDunkel: [0.470, 0.325, 0.475], deckeMass: 0.34 },
    wolken: { liste: wolkenfeld(23, { T: [2, 120, 150, 58, 70], M: [9, 120, 220, 58, 90], H: [5, 60, 110, 60, 110], L: [5, 150, 240, 90, 150] }), hell: [1.0, 0.735, 0.470], schatten: [0.500, 0.340, 0.455], saum: [1.0, 0.72, 0.36], dunst: 0.55, zug: [1.8, 0.8] },
    luft: { sonne: [-0.62, 0.12, -0.76], glut: 0.34, farbe: [1.0, 0.52, 0.16], schaerfe: 5, schatten: { zug: [1.8, 0.8], mass: 0.030, k: 0.35 }, gegen: { farbe: [0.690, 0.520, 0.560], k: 0.55 }, boden: { ueber: 0.2, dicke: 1.3, dichte: 0.010, max: 0.45, farbe: [0.900, 0.640, 0.460] } } },
  gewitter: { bilder: ['wolken_a', 'wolken_b', 'decke_1_l', 'decke_1_d', 'dunst'], himmel: { hor: hx(0x5a6270), mitte: [0.300, 0.335, 0.390], zenit: [0.170, 0.190, 0.235], hm: 0.30, sonne: { dir: [0.55, 0.35, -0.62], farbe: [0.40, 0.40, 0.34], r: 0, hell: 0.35, kranz: 0 }, decke: 1, deckeHell: [0.545, 0.585, 0.640], deckeDunkel: [0.070, 0.085, 0.125], deckeRand: [0.05, 0.36], deckeMass: 0.150, regenschleier: 0.75, wind: [0.0060, 0.0036] },
    wolken: { liste: wolkenfeld(37, { M: [13, 170, 280, 48, 84], H: [7, 100, 170, 42, 66] }), hell: [0.345, 0.380, 0.440], schatten: [0.095, 0.108, 0.145], saum: [0.55, 0.60, 0.68], dunst: 0.62, deck: 0.92, zug: [5.5, 2.4] },
    luft: { sonne: [0.55, 0.2, -0.62], glut: 0.05, farbe: [0.8, 0.9, 1.0], schaerfe: 3, boden: { ueber: 0.1, dicke: 1.5, dichte: 0.012, max: 0.5, farbe: [0.420, 0.460, 0.520] } } },
  // Ebene 2
  frosttag: { bilder: TAG, himmel: { hor: hx(0xd4e4f2), mitte: [0.500, 0.720, 0.940], zenit: [0.115, 0.330, 0.745], hm: 0.36, sonne: { dir: [0.38, 0.62, 0.7], farbe: [1.0, 0.95, 0.84], r: 0.024, kranz: 1.1 }, halo: 1, zirrus: [0.55, 0.45, 0.55] },
    wolken: { liste: wolkenfeld(51, { L: [7, 150, 250, 85, 140], M: [6, 120, 200, 66, 100], H: [6, 60, 110, 74, 130] }), hell: [1.0, 0.992, 0.975], schatten: [0.560, 0.680, 0.850], saum: [1, 0.96, 0.88], dunst: 0.55, zug: [1.8, -0.7] },
    luft: { sonne: [0.38, 0.62, 0.7], glut: 0.10, farbe: [1.0, 0.90, 0.68], schaerfe: 4, schatten: { zug: [1.8, -0.7], mass: 0.028, k: 0.38 }, boden: { ueber: 0.1, dicke: 1.0, dichte: 0.007, max: 0.40, farbe: [0.880, 0.940, 1.0] } } },
  polarnacht: { bilder: NACHT, himmel: { ...NACHTHIMMEL, hor: hx(0x0c1834), mitte: [0.030, 0.090, 0.175], zenit: [0.010, 0.026, 0.080] }, nacht: { ...nachtwelten([-0.3, 0.55, -0.6], 0.060), ferne: [[0, 24 * G, 60 * G, 0.24, { roll: 0.5, dreht: 0.006, kipp: 0.75, k: 1.0 }], [6, 172 * G, 60 * G, 0.22, { wallt: 1.2, k: 0.8 }]], planeten: [['gas1', -14 * G, 17 * G, 0.085, { ring: true, neig: 0.42, w: 0.05, speed: 0.0004 }], ['ozean', 70 * G, 20 * G, 0.040, { mond: 0.24, w: 0.05, speed: -0.0006 }]], loch: null, komet: null }, polarlicht: true, licht: { dir: [-0.3, 0.55, -0.6], k: 1.1 },
    luft: { sonne: [-0.3, 0.45, -0.6], glut: 0.12, farbe: [0.40, 0.70, 1.0], schaerfe: 4, boden: { ueber: 0.1, dicke: 1.4, dichte: 0.014, max: 0.55, farbe: [0.130, 0.260, 0.380] } } },
  schneesturm: { bilder: ['wolken_a', 'wolken_b', 'decke_2_l', 'decke_2_d', 'dunst'], himmel: { hor: hx(0xb4c0cc), mitte: [0.690, 0.738, 0.790], zenit: [0.500, 0.560, 0.640], hm: 0.85, deckeRand: [0.16, 0.78], sonne: { dir: [0.2, 0.42, 0.5], farbe: [0.42, 0.42, 0.40], r: 0, kranz: 0.3 }, decke: 2, deckeHell: [0.830, 0.870, 0.910], deckeDunkel: [0.430, 0.485, 0.570], deckeMass: 0.120, wind: [0.0100, 0.0050] },
    luft: { sonne: [0.2, 0.42, 0.5], glut: 0.07, farbe: [1.0, 0.95, 0.85], schaerfe: 3, boden: { ueber: 0.1, dicke: 1.4, dichte: 0.030, max: 0.62, farbe: [0.800, 0.850, 0.900] } } },
  finsternis: { bilder: ['milch', 'dunst', 'korona', 'planeten', 'ringe', 'mond', 'tafel', 'wolken_a', 'wolken_b'], himmel: { hor: hx(0x1c1634), mitte: [0.120, 0.090, 0.215], zenit: [0.022, 0.022, 0.075], hm: 0.36, sonne: { dir: [0.27, 0.66, 0.62], farbe: [0.32, 0.26, 0.48], r: 0, kranz: 0.5 }, sterne: 0.55, finster: true },
    nacht: { sterne: 1500, hell: 0.85, planeten: [['gas2', 172 * G, 20 * G, 0.050, { w: 0.05, speed: 0.0005 }], ['gestein', 20 * G, 30 * G, 0.020, { w: 0.05, speed: 0.0005 }]], schnuppen: true }, finster: { dir: [0.27, 0.66, 0.62], g: 0.062 }, licht: { dir: [0.27, 0.66, 0.62], k: 1.1 },
    wolken: { liste: wolkenfeld(73, { H: [6, 90, 150, 60, 105], M: [4, 130, 210, 50, 75] }), hell: [0.520, 0.360, 0.520], schatten: [0.095, 0.075, 0.170], saum: [0.90, 0.70, 1.0], dunst: 0.55, deck: 0.92, zug: [1.2, 0.5] },
    luft: { sonne: [0.27, 0.5, 0.62], glut: 0.14, farbe: [0.75, 0.55, 1.0], schaerfe: 4, boden: { ueber: 0.1, dicke: 1.4, dichte: 0.012, max: 0.5, farbe: [0.230, 0.180, 0.390] } } },
  schloss: { bilder: [...NACHT, 'tal'], himmel: { ...NACHTHIMMEL, hor: [0.085, 0.080, 0.190] }, nacht: SCHLOSS },
};
export const zeltVon = (L) => ZELT[L.variant];
