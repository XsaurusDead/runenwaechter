// Grundriss des Magierschlosses: Räume, Türen, Treppen, Möbel, Kollision je Stockwerk, Startplätze, Tafeln. Nur Zahlen, keine Bilder; schloss.js baut danach.
// Welt: x nach Osten, z nach Süden, y nach oben. Winkel a: 0 = Osten, π/2 = Süden, π = Westen, -π/2 = Norden.
// Jeder Raum hat ein eigenes Maß: Ursprung in der Mitte seiner Türwand am Boden, x nach rechts (beim Hineingehen), z = 0 an der Tür, tiefer im Raum wird z negativ.
import { Colliders } from './collide.js';
import { FEST } from './festzeit.js';

const PI = Math.PI, G = PI / 180;
export const A = 13, SEG = 24, EC = A / Math.cos(PI / SEG);   // Halle: Abstand der 24 Wandfelder von der Mitte, Abstand der Ecken (Säulen)
export const OG = 5, WANDH = 4.62, KUPPEL = 10.72;             // Boden der Empore, Höhe eines Wandfelds, Fuß der Kuppel
export const INNEN = 9.8, GEL = 9.9, WAND = 14.4;             // Innenkante der Empore, Geländer, Türwand der Räume
export const TR = { r0: 8.15, r1: 9.65, unten: 70, oben: 14, n: 27 };   // Treppen: Radien, Winkel ab Süden in Grad (unten, oben), Stufen
const SUED = PI / 2;
export const zurMitte = (a) => -a - PI / 2;
export const pol = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];

// ---------------------------------------------------------------- Räume
// wand: Felder je Wand, von links nach rechts gesehen (wenn man vor der Wand steht): T Täfelung 2 m, W Täfelung 4 m ohne Pfosten in der Mitte, h Täfelung 1 m, F Fenster 2 m, f Erkerfenster 3 m, D Flügeltür 3 m, d Zimmertür 2 m, - nichts 2 m
const R = {}, raum = (id, o) => (R[id] = { id, y: 0, h: 4, b: 11, t: 8, decke: 'Decke', boden: 'Parkett', tapete: 0xffffff, moebel: [], lampen: [], ...o });
const anHalle = (a) => { const [x, z] = pol(WAND, a * G); return { a: a * G, x, z, ry: zurMitte(a * G) }; };
export const inWelt = (r, x, z) => { const c = Math.cos(r.ry), s = Math.sin(r.ry); return [r.x + c * x + s * z, r.z - s * x + c * z]; };
export const inRaum = (r, x, z) => { const c = Math.cos(r.ry), s = Math.sin(r.ry), dx = x - r.x, dz = z - r.z; return [c * dx - s * dz, s * dx + c * dz]; };
export const blick = (r, fx, fz) => { const c = Math.cos(r.ry), s = Math.sin(r.ry); return Math.atan2(-(c * fx + s * fz), -(-s * fx + c * fz)); };   // Drehung des Spielers, der im Raum nach (fx, fz) schaut

raum('halle', { name: 'Große Bibliothek', sinn: 'Globus: Abenteuer wählen', icon: 'globus', farbe: '#ffd070', x: 0, z: 0, ry: 0, y: 0 });
raum('laden', { ...anHalle(-45), t: 10, name: 'Zauberladen', sinn: 'Zauber kaufen, aufrüsten, Startzauber', icon: 'zauber', farbe: '#b48cff', tapete: 0x6a5aa8, boden: 'Fliesen',
  wand: { tuer: 'TTDTT', hinten: 'TTTTT', links: 'TFTFT', rechts: 'TFTFT' },
  moebel: [
    ['SM_Theke', 0, -6.9, 0], ['SM_Podest', 0, -7.9, 0, { s: [0.52, 0.97, 0.52] }], ['SM_Kasse', 1.05, -6.95, 0, { y: 1.06 }], ['SM_Kristallfuss', -1.05, -6.9, 0, { y: 1.06 }], ['SD_Kontobuch', -0.32, -6.80, 0.06, { y: 1.06 }], ['MO_BookStack_1', 0.45, -7.05, 0.3, { y: 1.06 }],
    ['SM_Zauberregal', -3.4, -9.7, 0], ['SM_Zauberregal', -1.13, -9.7, 0], ['SM_Zauberregal', 1.13, -9.7, 0], ['SM_Zauberregal', 3.4, -9.7, 0],
    ['MO_Cauldron', -4.1, -2.6, 0], ['MO_Workbench', 4.75, -5.0, -PI / 2], ['MO_ShelfSmallBottles', 4.9, -5.45, -PI / 2, { y: 0.92 }], ['MO_Potion_1', 4.6, -4.4, 0, { y: 0.92 }], ['MO_Potion_2', 4.75, -4.7, 1, { y: 0.92 }], ['MO_Bottle_1', 4.55, -4.95, 1, { y: 0.92 }], ['MO_SmallBottles_1', 4.5, -5.5, 0.4, { y: 0.92 }],
    ['MO_Barrel', 4.85, -0.95, 0.4], ['MO_Barrel', 4.0, -0.7, 1.4], ['MO_CrateWooden', -4.85, -0.8, 0.15], ['MO_Pflanze_8', -4.8, -8.9, 0], ['MO_Pflanze_7', 4.75, -8.7, 0], ['MO_CandleStickStand', -4.8, -5.0, 0], ['MO_CageSmall', 4.75, -2.6, 0.5], ['MO_CandleStickTriple_hub', 0.75, -6.75, 0, { y: 1.06 }],
    ['TP_Teppich_Laden', 0, -3.7, 0],
  ], haenge: [[0, -4.2]], wandlicht: [['links', -5], ['rechts', -5], ['tuer', -3.55], ['tuer', 3.55]] });
raum('stab', { ...anHalle(0), name: 'Stabmacherei', sinn: 'Stäbe, Anhänger und Leuchtspuren', icon: 'stab', farbe: '#7fe0a0', tapete: 0x4a7a5c,
  wand: { tuer: 'TTDTT', hinten: 'TTTTT', links: 'TFFT', rechts: 'TFFT' }, decke: 'Balkendecke',
  moebel: [
    ['SM_Stabregal', -4.3, -7.7, 0], ['SM_Stabregal', -2.15, -7.7, 0], ['SM_Stabregal', 0, -7.7, 0], ['SM_Stabregal', 2.15, -7.7, 0], ['SM_Stabregal', 4.3, -7.7, 0],
    ['SM_Theke', 0, -5.0, 0], ['SM_Podest', 0, -5.98, 0, { s: [0.52, 0.97, 0.52] }], ['SM_Kasse', -1.05, -5.05, 0, { y: 1.06 }], ['MO_CandleStick', 1.2, -5.1, 0, { y: 1.06 }], ['MO_BookStack_2', 0.75, -5.05, 0.6, { y: 1.06 }],
    ['SM_Vitrine', -4.35, -3.4, PI / 2], ['SM_Drehbank', 4.7, -5.3, -PI / 2], ['MO_NightstandShelf', 3.15, -3.4, -0.6], ['MO_Stool', 3.6, -5.3, 0], ['MO_Barrel', -4.8, -0.85, 0], ['MO_CrateWooden', 4.8, -0.8, 0.1], ['MO_Holzscheite', 4.5, -7.0, 0.8], ['MO_Holzscheite', 4.75, -1.65, 0.2],
    ['TP_Teppich_Stab', 0, -2.7, 0],
  ], haenge: [[0, -2.7]], wandlicht: [['links', -4], ['rechts', -4], ['tuer', -3.55], ['tuer', 3.55]] });
raum('kostuem', { ...anHalle(45), name: 'Kostümschneiderei', sinn: 'Skins kaufen und anziehen', icon: 'kostuem', farbe: '#ff9ac0', tapete: 0xa85a78,
  wand: { tuer: 'TTDTT', hinten: 'TTTTT', links: 'TFFT', rechts: 'TFFT' },
  moebel: [
    ['SM_Stoffregal', -4.3, -7.68, 0], ['SM_Stoffregal', -2.15, -7.68, 0], ['SM_Stoffregal', 0, -7.68, 0], ['SM_Theke', -1.5, -5.2, 0], ['SM_Podest', -1.5, -6.12, 0, { s: [0.52, 0.97, 0.52] }], ['SM_Kasse', -2.5, -5.25, 0, { y: 1.06 }],
    ['SM_Podest', 3.2, -4.1, 0], ['SM_Ankleidespiegel', 4.1, -6.1, -0.5], ['SD_Spiegelruecken', 4.1, -6.1, -0.5], ['SM_Naehtisch', -4.85, -3.9, PI / 2], ['MO_Stool', -4.0, -3.9, 0], ['SM_Kleiderstange', -4.75, -1.4, PI / 2, { s: 0.92 }], ['SM_Kleiderstange', 4.75, -1.35, PI / 2, { s: 0.92 }],
    ['SM_Puppe', 2.0, -7.2, 0.2], ['SM_Puppe_T', 2.0, -7.2, 0.2, { ton: 0x3a68b8 }], ['SM_Puppe', -2.7, -0.75, PI], ['SM_Puppe_T', -2.7, -0.75, PI, { ton: 0xb03a48 }], ['SM_Puppe', 2.7, -0.75, PI], ['SM_Puppe_T', 2.7, -0.75, PI, { ton: 0x4a9a58 }],
    ['TP_Teppich_Kostuem', 0, -2.7, 0],
  ], haenge: [[0, -2.8], [3.2, -4.1]], wandlicht: [['links', -4], ['rechts', -4], ['tuer', -3.55], ['tuer', 3.55]] });
raum('salon', { ...anHalle(135), name: 'Kaminstube', sinn: 'Schach, Musik und Zielwerfen', icon: 'schach', farbe: '#ffb070', tapete: 0x9a4a3a,
  wand: { tuer: 'TTDTT', hinten: 'FTTTF', links: 'TTTT', rechts: 'TFFT' }, decke: 'Balkendecke',
  moebel: [
    ['MO_Kamin', 0, -7.42, 0], ['SM_Sofa', 0, -3.55, PI], ['SM_Sofa_T', 0, -3.55, PI, { ton: 0xa83a30 }], ['MO_Sessel', -2.35, -5.0, 1.15, { s: 0.42, ton: 0x9a3a2c }], ['MO_Sessel', 2.35, -5.0, -1.15, { s: 0.42, ton: 0x9a3a2c }], ['MO_Tisch_Rund', 0, -4.9, 0, { s: 0.42 }], ['MO_Teeservice', 0, -4.9, 0, { y: 0.47 }],
    ['SM_Schachtisch', -3.6, -2.2, 0], ['MO_D_Chair', -3.6, -1.1, PI], ['MO_D_Chair', -3.6, -3.3, 0], ['MO_Grammophon', 4.85, -6.6, -1.0], ['MO_Harfe', -4.6, -6.5, 0.9], ['MO_Standuhr', -5.15, -4.4, PI / 2], ['SM_Zielscheibe', 4.75, -4.0, -PI / 2],
    ['SM_Korb', 1.95, -6.75, 0.3], ['SM_Korb_T', 1.95, -6.75, 0.3, { ton: 0xb04a3a }], ['MO_Holzscheite', -1.95, -7.3, 0.2], ['MO_Holzscheite', -2.3, -7.25, 0.5], ['MO_Bookcase_2_hub', 3.6, -0.32, PI], ['MO_Bookcase_2_hub_B', 2.35, -0.32, PI, { s: [0.7, 1, 1] }], ['MO_Pflanze_6', -4.8, -0.85, 0], ['MO_Pflanze_7', 4.8, -7.4, 0, { s: 0.8 }],
    ['SM_Kissen_T', -0.95, -6.15, 0.4, { ton: 0x3a6a9a }], ['SM_Kissen_T', 0.35, -6.35, 0.9, { ton: 0xc08a3a }], ['TP_Teppich_Salon', 0, -4.8, 0],
  ], feuer: [[0, -7.42, 0, 1]], haenge: [[0, -2.2]], wandlicht: [['links', -5.4], ['rechts', -6.0], ['tuer', -3.55], ['hinten', -2.4], ['hinten', 2.4]] });
raum('ruhm', { ...anHalle(180), name: 'Ruhmeshalle', sinn: 'Erfolge und Trophäen', icon: 'pokal', farbe: '#ffc83a', tapete: 0x8a6a2c, boden: 'Fliesen',
  wand: { tuer: 'TTDTT', hinten: 'TTTTT', links: 'TTTT', rechts: 'TFFT' },
  moebel: [
    ['SM_Trophaeenwand', -3.35, -7.62, 0], ['SM_Trophaeenwand', 0, -7.62, 0], ['SM_Trophaeenwand', 3.35, -7.62, 0], ['SM_Museumssockel', 0, -4.0, 0, { s: 0.75 }],
    ['SM_Absperrung', -1.3, -2.7, 0], ['SM_Absperrung', 1.3, -2.7, 0], ['SM_Absperrung', -1.3, -5.3, 0], ['SM_Absperrung', 1.3, -5.3, 0], ['SM_Kordel', -1.3, -4.6, PI / 2, { y: 0.9 }], ['SM_Kordel', -1.3, -3.4, PI / 2, { y: 0.9 }], ['SM_Kordel', 1.3, -4.6, PI / 2, { y: 0.9 }], ['SM_Kordel', 1.3, -3.4, PI / 2, { y: 0.9 }],
    ['MO_Bench', 4.6, -4.0, PI / 2], ['MO_Pflanze_8', -4.9, -0.8, 0], ['MO_Pflanze_8', 4.9, -0.8, 1], ['MO_MD_CandelabrumTall', -4.8, -6.9, 0, { s: 0.9 }], ['MO_MD_CandelabrumTall', 4.8, -6.9, 0, { s: 0.9 }], ['TP_Teppich_Kurz', 0, -1.45, 0, { s: 0.7 }],
  ], haenge: [[0, -4.0]], wandlicht: [['links', -1.0], ['links', -7.0], ['rechts', -4], ['tuer', -3.55], ['tuer', 3.55]] });
// Fundstücke auf den Säulen im Museum: Modell, Stelle, Blickrichtung, Farbe der Fünkchen (Texte und Bewegung: sammlung.js)
export const FUNDSTUECKE = [
  ['SD_Ammonit', -3.9, 1.01, -1.5, PI / 2 - 0.3, 0xd8b080], ['SD_Eisblume', 3.9, 1.01, -1.5, -PI / 2 + 0.3, 0xa0e0ff], ['SD_Druse', -3.9, 1.01, -3.7, PI / 2, 0xc890ff], ['SD_Goldkaefer', 3.9, 1.01, -3.7, -PI / 2, 0xffd060],
  ['SD_Phoenixfeder', -3.5, 1.01, -10.6, PI / 2, 0xff9a40], ['SD_Drachenei_T', 3.5, 1.01, -10.6, -PI / 2, 0x5ab4a6],
];
raum('museum', { ...anHalle(-135), b: 9, t: 18, h: 6.4, name: 'Museum der Kreaturen', sinn: 'Alle Gegner und Bosse', icon: 'museum', farbe: '#8fd0ff', tapete: 0x35506e, boden: 'Fliesen', decke: 'Balkendecke',
  wand: { tuer: 'ThDhT', hinten: '', links: '', rechts: '' }, haenge: [[0, -2.0], [0, -14.8]], wandlicht: [['tuer', -3.5], ['tuer', 3.5], ['links', -2.6], ['rechts', -2.6]],
  moebel: [['SD_Rundbank', 0, -8.6, 0], ...FUNDSTUECKE.flatMap(([n, x, y, z, ry]) => [['SD_Saeule', x, z, x < 0 ? PI / 2 : -PI / 2], ...(/Drachenei|Goldkaefer/.test(n) ? [] : [[n, x, z, ry, { y }]])])] });
// Schlafturm auf der Empore im Süden: Flur mit vier Zimmern
raum('flur', { ...anHalle(90), y: OG, b: 5, t: 13, name: 'Schlafturm', sinn: 'Zimmer aller Magier', icon: 'flur', farbe: '#e8c890', tapete: 0x6e4a5c,
  wand: { tuer: 'hDh', hinten: 'hfh', links: 'TdThTdT', rechts: 'TdThTdT' },
  moebel: [
    ['TP_Teppich_Laeufer', 0, -3.3, 0], ['TP_Teppich_Laeufer', 0, -9.4, 0], ['MO_NightstandShelf', -2.25, -6.5, PI / 2, { s: 0.85 }], ['MO_NightstandShelf', 2.25, -6.5, -PI / 2, { s: 0.85 }],
    ['MO_Pflanze_8', -2.1, -12.5, 0, { s: 0.9 }], ['MO_Pflanze_8', 2.1, -12.5, 1, { s: 0.9 }],
  ], haenge: [[0, -3], [0, -10]], wandlicht: [['links', -1.55], ['links', -5.0], ['links', -8.0], ['links', -12.0], ['rechts', -1.55], ['rechts', -5.0], ['rechts', -8.0], ['rechts', -12.0]] });
// Ritterrüstungen: Raum, x, z, Blickrichtung, wer darin steckt (Helm und Waffenarm bewegt haushalt.js)
export const RUESTUNGEN = [];
const ruestung = (r, x, z, ry, wer) => { RUESTUNGEN.push([r, x, z, ry, wer]); R[r].moebel.push(['SD_Ruestung', x, z, ry]); };
for (const [r, x, z, a, b] of [['ruhm', 2.3, -0.55, 'scharnier', 'visiera'], ['flur', 1.98, -0.52, 'schnarch', 'knarz']]) { ruestung(r, -x, z, PI, a); ruestung(r, x, z, PI, b); }
for (const [g, wer] of [[-105, 'klirr'], [-75, 'rostfrei']]) { const [x, z] = pol(11.8, g * G); ruestung('halle', x, z, zurMitte(g * G), wer); }
export const ZIMMER = [['Glutzimmer', 0xb0483a, 0xa02c34, '#ff9a70'], ['Sternenzimmer', 0x3a5a9a, 0x2c4aa0, '#80b4ff'], ['Waldzimmer', 0x4a7a4a, 0x2f7a48, '#90e090'], ['Mondzimmer', 0x6a4a94, 0x6a38a8, '#c8a0ff']];
// Persönliches je Zimmer: Lampe auf dem Schreibtisch, Wandbord, Mobile über der Fensterbank, Stofftier (x ist gespiegelt wie das Zimmer)
export const HAUSRAT = [
  { lampe: 'SD_Lampe_Glut', bord: 'SD_Bord_A', mobile: ['SD_Mobile_Glut', 1.5, 3.98, -4.9], pluesch: ['SD_Pluesch_Drache', -1.45, 0.70, -5.15, 0.35] }, { lampe: 'SD_Lampe_Stern', bord: 'SD_Bord_B', mobile: ['SD_Mobile_Stern', 1.5, 3.98, -4.9], pluesch: ['SD_Pluesch_Eule', -1.45, 0.70, -5.15, 0.35] },
  { lampe: 'SD_Lampe_Pilz', bord: 'SD_Bord_B', mobile: ['SD_Mobile_Wald', 1.5, 3.98, -4.9], pluesch: ['SD_Pluesch_Fuchs', -1.45, 0.70, -5.15, 0.35] }, { lampe: 'SD_Lampe_Mond', bord: 'SD_Bord_A', mobile: ['SD_Mobile_Mond', 1.5, 3.98, -4.9], pluesch: ['SD_Pluesch_Hase', -1.45, 0.70, -5.15, 0.35] },
];
ZIMMER.forEach(([name, tapete, stoff, farbe], i) => {
  const s = i % 2 ? 1 : -1, f = R.flur, [x, z] = inWelt(f, s * 2.9, i < 2 ? -3 : -10), u = -s;   // u: Zimmer links und rechts sind Spiegelbilder, damit alle Betten außen stehen
  raum('zimmer' + i, { x, z, ry: f.ry - s * PI / 2, y: OG, b: 6, t: 6, platz: i, name, sinn: 'Schlafzimmer · Spiegel und Magier', icon: 'bett', farbe, tapete, stoff, u, decke: i % 2 ? 'Decke' : 'Balkendecke',
    wand: { tuer: 'TdT', hinten: u < 0 ? 'fhT' : 'Thf', links: 'TTT', rechts: 'TTT' },
    moebel: [
      ['SM_Bett', -1.95 * u, -4.72, 0], ['SM_Bett_T', -1.95 * u, -4.72, 0, { ton: stoff }], ['MO_NightstandShelf', -0.62 * u, -5.7, 0, { s: 0.7 }], ['MO_CandleStick', -0.62 * u, -5.7, 0, { y: 0.84 }],
      ['SM_Schrank', -2.66 * u, -1.15, u * PI / 2], ['SM_Schreibtisch', -2.6 * u, -2.7, u * PI / 2], ['MO_D_Chair', -1.75 * u, -2.7, -u * PI / 2, { s: 0.95 }], ['SM_Truhe', -1.95 * u, -3.15, 0, { s: 0.85 }],
      ['MO_Spiegel', 2.74 * u, -2.05, -u * PI / 2, { s: 0.95 }], ['SB_Fensterkissen_T', 1.5 * u, -6.0, 0, { ton: stoff, fest: 1 }], ['TP_Teppich_Zimmer', 0.55 * u, -2.6, 0], ['TP_Teppich_Zimmer_T', 0.55 * u, -2.6, 0, { ton: stoff }], ['MO_Pflanze_7', 2.5 * u, -5.0, 0, { s: 0.7 }],
      [HAUSRAT[i].lampe, -2.72 * u, -3.2, u * PI / 2, { y: 0.78 }], [HAUSRAT[i].bord, -2.93 * u, -2.7, u * PI / 2, { y: 1.72 }], ['SD_Lichterkette', -1.95 * u, -5.93, 0, { y: 3.12 }], ['SD_Pantoffeln_T', -0.72 * u, -4.15, u * 0.5, { ton: stoff }],
    ], haenge: [[0.2 * u, -3.0]], wandlicht: [[u > 0 ? 'rechts' : 'links', -0.55], [u > 0 ? 'links' : 'rechts', -3.95]] });
});
raum('sternwarte', { ...anHalle(-90), y: OG, t: 11, h: 5, name: 'Sternwarte', sinn: 'Teleskop, Sternbilder, Kristallkugel', icon: 'teleskop', farbe: '#9ab8ff', tapete: 0x2c3a78, decke: '', boden: 'Fliesen',
  wand: { tuer: 'TTDTT', hinten: 'FTfTF', links: 'TFhTFT', rechts: 'TFhTFT' },
  moebel: [
    ['SM_TeleskopFuss', 0, -6.2, 0], ['SM_Orrery', -3.7, -3.1, 0], ['MO_Himmelsglobus', 3.8, -2.9, 0.5, { s: 0.55, y: 0.83 }], ['MO_TableLarge', -4.55, -7.4, PI / 2, { s: 0.85 }], ['MO_Armillar', -4.5, -6.75, 0.4, { y: 0.69 }], ['MO_Scroll_2', -4.5, -7.5, 0.5, { y: 0.69 }], ['MO_BookStack_1', -4.6, -8.15, 0, { y: 0.69 }], ['MO_Sanduhr', -4.35, -7.95, 0, { y: 0.69 }],
    ['SM_Eulenstange', 4.6, -9.6, -0.6], ['SM_Kissen_T', 2.9, -9.3, 0.3, { ton: 0x3a4aa0 }], ['SM_Kissen_T', 2.2, -9.9, 1.0, { ton: 0x7a58b0 }], ['SM_Kissen_T', -2.4, -9.7, 0.5, { ton: 0x4a70b8 }],
    ['SM_Schachtisch', 4.45, -6.4, 0, { s: 0.8, ohneBrett: 1 }], ['SM_Kristallfuss', 4.45, -6.4, 0, { y: 0.585 }], ['TP_Teppich_Sterne', 4.45, -6.4, 0],
  ], haenge: [], wandlicht: [['links', -1.0], ['rechts', -1.0], ['tuer', -3.55], ['tuer', 3.55], ['hinten', -2.6], ['hinten', 2.6]] });
raum('garten', { ...anHalle(0), y: OG, t: 9, name: 'Wintergarten', sinn: 'Kräuter, Alraunen, Aquarium', icon: 'blatt', farbe: '#8fe070', tapete: 0x4c8a58, decke: 'Glas', boden: 'Platten',
  wand: { tuer: 'TTDTT', hinten: 'FFfFF', links: 'FFhFF', rechts: 'FFhFF' },
  moebel: [
    ['MO_Aquarium', -4.75, -4.5, PI / 2], ['MO_Workbench', 4.7, -4.5, -PI / 2], ['MO_Alraunen', 4.6, -4.0, -PI / 2, { y: 0.92 }], ['MO_Alraunen', 4.6, -5.05, -PI / 2, { y: 0.92 }], ['MO_Bench', 0, -7.6, 0], ['MO_Schaukelstuhl', -2.6, -6.9, 0.6], ['TP_Teppich_Garten', 0, -4.4, 0],
    ['MO_Pflanze_8', -4.8, -8.3, 0, { s: 1.25 }], ['MO_Pflanze_7', -3.7, -8.2, 1, { s: 1.1 }], ['MO_Pflanze_6', 4.6, -8.1, 2, { s: 1.15 }], ['MO_Pflanze_8', 3.5, -8.3, 3, { s: 1.1 }], ['MO_Pflanze_4', -4.9, -1.0, 0, { s: 1.4 }], ['MO_Pflanze_6', -4.0, -0.9, 1], ['MO_Pflanze_7', 4.2, -0.9, 2], ['MO_Pflanze_8', 4.95, -1.6, 0, { s: 1.1 }], ['MO_Pflanze_3', -4.9, -6.7, 2, { s: 1.3 }], ['MO_Pflanze_3', 4.95, -7.0, 1, { s: 1.3 }],
    ['SM_Museumssockel', 0, -4.4, 0, { s: 0.62 }], ['MO_Pflanze_6', 0, -4.4, 0.6, { s: 1.3, y: 0.21 }],
  ], ampeln: [[-3.2, -2.6], [3.2, -2.6], [-3.2, -6.0], [3.2, -6.0]], haenge: [], wandlicht: [['tuer', -3.55], ['tuer', 3.55], ['links', -4.5], ['rechts', -4.5]] });
// Strohpuppen im Übungssaal: x, z, Drehung (Füße stehen als Möbel im Raum, die Puppen selbst bewegt uebung.js). KREIS: Mitte und Halbmesser des Bannkreises
export const PUPPEN = [[-2.9, -7.6, 0.36], [0, -7.0, 0], [2.9, -7.6, -0.36]], KREIS = { x: 0, z: -3.0, r: 1.46 };
const BANNER = [['feuer', 0x9a2c1c], ['eis', 0x2c6c9a], ['sturm', 0x3a4aa0], ['natur', 0x3a7a34], ['schatten', 0x4a2c70], ['arkan', 0x8a4a98]];
raum('uebung', { ...anHalle(180), y: OG, t: 10, name: 'Übungssaal', sinn: 'Zauber an Strohpuppen ausprobieren', icon: 'ziel', farbe: '#7ce0d8', tapete: 0x35686e,
  wand: { tuer: 'TTDTT', hinten: 'TTWTT', links: 'TFTFT', rechts: 'TFTFT' },
  moebel: [
    ['UE_Bannkreis', KREIS.x, KREIS.z, 0], ...PUPPEN.map(([x, z, ry]) => ['UE_Puppenfuss', x, z, ry]), ['UE_Tafel', 0, -9.985, 0, { y: 1.84 }],
    ...BANNER.flatMap(([el, ton], i) => { const s = i < 3 ? -1 : 1, z = [-1, -5, -9][i % 3], ry = -s * PI / 2, n = (name, tief, y, o = {}) => [name, s * (5.5 - tief), z, ry, { y, ...o }]; return [n('UE_Banner', 0.03, 3.42), n('UE_Banner_T', 0.03, 3.42, { ton }), n('UE_Zeichen_' + el, 0.092, 2.70)]; }),
    ['UE_Stabkuebel', 2.05, -3.75, 0.4], ['MO_BookStand', -2.35, -3.9, 1.2], ['MO_Bench', -4.95, -3.0, PI / 2], ['SM_Kissen_T', -4.7, -4.7, 0.4, { ton: 0x2f7a78 }], ['SM_Kissen_T', -4.85, -1.95, 1.1, { ton: 0xb0783a }],
    ['MO_CandleStickStand', -4.85, -9.35, 0], ['MO_CandleStickStand', 4.85, -9.35, 0], ['MO_Barrel', 4.85, -6.9, 0.5], ['MO_CrateWooden', 4.75, -2.6, 0.2], ['MO_CrateWooden', 4.7, -3.6, -0.3], ['MO_BookStack_1', 4.7, -2.6, 0.7, { y: 0.78 }],
  ], haenge: [[-2.9, -5.2], [2.9, -5.2]], wandlicht: [['tuer', -3.55], ['tuer', 3.55], ['hinten', -2.75], ['hinten', 2.75]] });
// Besensaal: Ständer der sechs Besen (x, z) von gewöhnlich bis göttlich, Podest für den Vorflug. Aufbau und Tafel: besensaal.js
export const STAENDER = [[-4.55, -2.3], [-4.55, -5.2], [-4.55, -8.1], [4.55, -8.1], [4.55, -5.2], [4.55, -2.3]], PODEST = [0, -5.4];
const BESENTON = [0x8a8f96, 0x2f6ab0, 0x7a3ab0, 0xc07a1c, 0xa01c2c, 0xd8b050];
raum('besen', { ...anHalle(-45), y: OG, t: 12, h: 5, name: 'Besensaal', sinn: 'Flugbesen wählen, Skins kaufen', icon: 'besen', farbe: '#8fe0ff', tapete: 0x2f5a78, decke: 'Balkendecke',
  wand: { tuer: 'TTDTT', hinten: 'TTfTT', links: 'TFTTFT', rechts: 'TFTTFT' },
  moebel: [
    ['SM_Podest', PODEST[0], PODEST[1], 0, { s: [1.15, 1.1, 1.15] }], ['TP_Teppich_Sterne', PODEST[0], PODEST[1], 0, { s: 1.55 }], ['TP_Teppich_Kurz', 0, -1.45, 0, { s: 0.7 }],
    ...STAENDER.map(([x, z]) => ['SD_Saeule', x, z, x < 0 ? PI / 2 : -PI / 2]),
    ...STAENDER.flatMap(([x, z], i) => { const s = Math.sign(x), n = (name, o = {}) => [name, s * 5.47, z, -s * PI / 2, { y: 3.95, ...o }]; return [n('UE_Banner'), n('UE_Banner_T', { ton: BESENTON[i] })]; }),
    ['SM_Theke', -3.0, -9.75, 0], ['SM_Podest', -3.0, -10.7, 0, { s: [0.52, 0.97, 0.52] }], ['SM_Kasse', -4.0, -9.8, 0, { y: 1.06 }], ['MO_Holzscheite', -2.2, -9.8, 0.5, { y: 1.06, s: 0.7 }], ['MO_CandleStick', -2.75, -9.7, 0, { y: 1.06 }],
    ['MO_Workbench', 4.75, -10.6, -PI / 2], ['MO_Holzscheite', 4.65, -10.3, 1.2, { y: 0.92, s: 0.8 }], ['MO_Holzscheite', 4.6, -11.45, 0.3], ['MO_Stool', 3.7, -10.7, 0], ['UE_Stabkuebel', 4.95, -0.75, 0.4], ['MO_Barrel', -4.95, -0.7, 0.6], ['MO_CrateWooden', -4.9, -11.4, 0.2], ['MO_Bench', 0, -10.95, 0], ['SM_Kissen_T', 0.95, -10.3, 0.4, { ton: 0x2f7ab0 }], ['MO_Pflanze_8', 2.3, -11.4, 0], ['MO_Pflanze_7', -1.55, -11.45, 1],
  ], haenge: [[0, -2.3], [0, -8.8]], wandlicht: [['tuer', -3.55], ['tuer', 3.55], ['links', -3.75], ['links', -6.65], ['rechts', -3.75], ['rechts', -6.65], ['hinten', -2.4], ['hinten', 2.4]] });
export const RAUM = R, RAUMLISTE = Object.values(R);

// ---------------------------------------------------------------- Türen: Mitte in der Ebene der Türblätter, ry: Vorderseite (+z) zeigt zum ersten Raum
export const TUEREN = [];
const halletuer = (id) => { const r = R[id], [x, z] = pol(A + 0.03, r.a); TUEREN.push({ id, von: 'halle', nach: id, art: 'Fluegel', x, z, y: r.y, ry: r.ry, halb: 0.95, h: 2.95, tief: WAND - A }); };
for (const id of ['laden', 'stab', 'kostuem', 'salon', 'ruhm', 'museum', 'flur', 'sternwarte', 'garten', 'uebung', 'besen']) halletuer(id);
for (let i = 0; i < 4; i++) { const f = R.flur, s = i % 2 ? 1 : -1, [x, z] = inWelt(f, s * 2.52, i < 2 ? -3 : -10), r = R['zimmer' + i]; TUEREN.push({ id: r.id, von: 'flur', nach: r.id, art: 'Blatt', x, z, y: OG, ry: r.ry, halb: 0.6, h: 2.45, tief: 0.4, platz: i }); }

// Bühnen im Museum: je Ebene eine Nische mit Vorhang. x, z Mitte der Öffnung, ry Blickrichtung aus der Nische in den Saal
export const BUEHNEN = [
  { lvl: 1, x: -4.5, z: -7.6, ry: PI / 2 }, { lvl: 2, x: 4.5, z: -7.6, ry: -PI / 2 }, { lvl: 3, x: -4.5, z: -13.6, ry: PI / 2 }, { lvl: 4, x: 4.5, z: -13.6, ry: -PI / 2 }, { lvl: 5, x: 0, z: -18, ry: 0 },
];
export const BUEHNE = { b: 5.2, t: 4.6, h: 5.2 };

// ---------------------------------------------------------------- Halle: was in den 24 Feldern steht (Feld k: Winkel k · 15°), unten und oben
export const FELD_EG = [], FELD_OG = [];
for (let k = 0; k < SEG; k++) {
  const w = k * 15, tuer = (y) => TUEREN.some(t => t.von === 'halle' && t.y === y && Math.abs(((t.x === 0 && t.z === 0 ? 0 : Math.atan2(t.z, t.x) / G - w) + 540) % 360 - 180) < 1);
  FELD_EG.push(w === 270 ? 'HB_Portal' : w === 90 ? 'HB_Kamin' : tuer(0) ? 'HB_Torwand' : k % 2 ? 'HB_Regal_B' : 'HB_Regal');
  FELD_OG.push(tuer(OG) ? 'HB_Torwand' : k % 6 === 3 ? 'HB_Fenster' : k % 6 === 2 || k % 6 === 4 ? 'HB_Regal' : 'HB_Regal_B');
}
// Möbel der Halle (Weltmaß): unten Lesetische, Sofas am Kamin, Leseecken; oben Lesepulte und Sessel
const tisch = [-22.5, -67.5, -112.5, -157.5].map(g => [...pol(6.7, g * G), zurMitte(g * G) + PI / 2, g]);
const HM = R.halle.moebel;
for (const [x, z, ry] of tisch) { HM.push(['MO_TableLarge', x, z, ry, { s: 0.86 }]); for (const s of [-1, 1]) for (const q of [-0.62, 0.62]) { const c = Math.cos(ry), n = Math.sin(ry), lx = q, lz = s * 0.78; HM.push(['MO_D_Chair', x + c * lx + n * lz, z - n * lx + c * lz, ry + (s > 0 ? PI : 0), { s: 0.92 }]); } }
HM.push(['SM_Sofa', -1.95, 9.35, PI / 2], ['SM_Sofa_T', -1.95, 9.35, PI / 2, { ton: 0x2f4a86 }], ['SM_Sofa', 1.95, 9.35, -PI / 2], ['SM_Sofa_T', 1.95, 9.35, -PI / 2, { ton: 0x2f4a86 }], ['TP_Teppich_Halle', 0, 9.6, 0], ['MO_Tisch_Rund', 0, 9.2, 0, { s: 0.44 }], ['SM_Kissen_T', -0.7, 10.7, 0.3, { ton: 0xa83a48 }], ['SM_Kissen_T', 0.75, 10.75, 0.8, { ton: 0xc08a3a }]);
for (const [g, n, o] of [[-30, 'MO_Sessel', { s: 0.42, ton: 0x7a2c34 }], [-15, 'MO_Tisch_Rund', { s: 0.42 }], [-150, 'MO_Sessel', { s: 0.42, ton: 0x2f5a48 }], [-165, 'MO_Tisch_Rund', { s: 0.42 }], [-60, 'MO_Standuhr', {}], [-120, 'MO_Harfe', {}], [15, 'MO_Pflanze_7', {}], [165, 'MO_Pflanze_6', {}]]) { const [x, z] = pol(n === 'MO_Standuhr' ? 12.1 : 11.55, g * G); HM.push([n, x, z, zurMitte(g * G), o]); }
for (const [g, n, o] of [[-30, 'MO_BookStand', {}], [-150, 'MO_BookStand', {}], [30, 'MO_Sessel', { s: 0.42, ton: 0x7a5a2c }], [15, 'MO_Tisch_Rund', { s: 0.42 }], [150, 'MO_Sessel', { s: 0.42, ton: 0x4a2c7a }], [165, 'MO_Tisch_Rund', { s: 0.42 }], [195, 'MO_Pflanze_8', {}], [-60, 'MO_Pflanze_7', {}], [-120, 'MO_Pflanze_6', {}], [60, 'MO_CandleStickStand', {}], [120, 'MO_CandleStickStand', {}]]) { const [x, z] = pol(11.6, g * G); HM.push([n, x, z, zurMitte(g * G), { ...o, y: OG }]); }

// Festschmuck (nur in der Festzeit, siehe festzeit.js und winterfest.js): die Tanne neben dem Kamin mit Geschenken, dazu Bäumchen in den Räumen
export const BAUM = (() => { const w = 64 * G, [x, z] = pol(11.05, w); return { x, z, ry: zurMitte(w) }; })();
if (FEST) {
  const c = Math.cos(BAUM.ry), s = Math.sin(BAUM.ry), dazu = (n, x, z, ry) => HM.push([n, BAUM.x + c * x + s * z, BAUM.z - s * x + c * z, BAUM.ry + ry]);
  dazu('WI_Baum', 0, 0, 0); dazu('WI_Geschenk_A', -1.04, 0.72, 0.5); dazu('WI_Geschenk_C', 0.42, 1.18, 0); dazu('WI_Geschenk_B', 1.10, 0.56, -0.6);
  R.laden.moebel.push(['WI_Baeumchen', 4.0, -0.7, 0.4, { y: 0.9 }]); R.stab.moebel.push(['WI_Baeumchen', 4.8, -0.8, 1.2, { y: 0.9 }]); R.kostuem.moebel.push(['WI_Baeumchen', -0.55, -5.2, 2.0, { y: 1.06 }]); R.salon.moebel.push(['WI_Baeumchen', 3.3, -7.3, 0.8, { s: 1.8 }]);
  for (let i = 0; i < 4; i++) { const r = R['zimmer' + i]; r.moebel.push(['WI_Baeumchen', 2.2 * r.u, -6.1, i * 1.3, { y: 0.6 }]); }
}

// ---------------------------------------------------------------- Kollision der Möbel: [halbe Länge in x, Halbmesser], Halbmesser oder Liste von Strecken [ax, az, bx, bz, Halbmesser] im Raum des Möbels
const KOL = { UE_Puppenfuss: 0.36, UE_Stabkuebel: 0.24, WI_Baum: 0.92, WI_Geschenk_A: 0.26, WI_Geschenk_B: 0.28, WI_Geschenk_C: 0.23, WI_Baeumchen: 0.16, SD_Rundbank: 1.04, SD_Saeule: 0.34, SD_Ruestung: [0.14, 0.25], SM_Theke: [1.15, 0.42], SM_Zauberregal: [0.85, 0.28], SM_Stabregal: [0.85, 0.28], SM_Stoffregal: [0.85, 0.32], SM_Vitrine: [0.55, 0.4], SM_Drehbank: [0.7, 0.4], SM_Kleiderstange: [0.75, 0.25], SM_Puppe: 0.27, SM_Naehtisch: [0.35, 0.34], SM_Ankleidespiegel: [[-0.6, 0, 0.6, 0, 0.1], [0.6, 0, 1.12, 0.38, 0.1], [-0.6, 0, -1.12, 0.38, 0.1]], SM_Podest: 0.75, SM_Bett: [0.15, 0.98], SM_Schrank: [0.5, 0.34], SM_Schreibtisch: [0.4, 0.36], SM_Truhe: [0.3, 0.28], SM_Sofa: [0.72, 0.46], SM_Trophaeenwand: [1.35, 0.26], SM_Museumssockel: 0.85, SM_Absperrung: 0.08, SM_Schachtisch: 0.55, SM_Zielscheibe: [[-0.32, -0.25, 0.32, -0.25, 0.28]], SM_Korb: 0.3, SM_Eulenstange: 0.24, SM_TeleskopFuss: 0.62, SM_Orrery: 0.62, SM_Schautafel: 0.24,
  MO_Cauldron: 0.5, MO_Workbench: [0.65, 0.42], MO_Barrel: 0.38, MO_CrateWooden: 0.45, MO_Pflanze_8: 0.32, MO_Pflanze_7: 0.38, MO_Pflanze_6: 0.38, MO_Pflanze_4: 0.2, MO_Pflanze_3: 0.2, MO_CandleStickStand: 0.28, MO_CageSmall: 0.42, MO_NightstandShelf: 0.32, MO_Stool: 0.24, MO_Kamin: [1.25, 0.5], MO_Sessel: 1.15, MO_Tisch_Rund: 0.85, MO_D_Chair: 0.27, MO_Grammophon: 0.36, MO_Harfe: [[-0.4, 0.04, 0.28, 0.04, 0.15]], MO_Standuhr: [0.12, 0.22], MO_Bookcase_2_hub: [0.6, 0.2], MO_Bookcase_2_hub_B: [0.6, 0.2], MO_Bench: [1.15, 0.24], MO_MD_CandelabrumTall: 0.3, MO_Spiegel: [[-0.83, 0.03, 0.83, 0.03, 0.1]], MO_TableLarge: [0.95, 0.5], MO_Himmelsglobus: 1.3, MO_Aquarium: [0.35, 0.3], MO_Schaukelstuhl: 0.5, MO_BookStand: 0.32 };
const HOCH = (o) => (o?.y || 0) > 0.05 && Math.abs((o?.y || 0) - OG) > 0.05;   // steht auf einem Möbel: keine eigene Kollision
// Gerahmte Karten: Raum, x, y, z, Drehung, Breite (Ständer und Rahmen dazu: Bausatz „Karte“, tools/schloss/karte.py)
export const KARTEN = [['halle', -2.6, 1.55, 2.27, 0.56, 1.5], ['flur', 2.27, 1.72, -6.5, -PI / 2, 1.5]];
R.halle.moebel.push(['KA_Staender', KARTEN[0][1], KARTEN[0][3], KARTEN[0][4]]); R.flur.moebel.push(['KA_Rahmen', KARTEN[1][1], KARTEN[1][3], KARTEN[1][4], { y: KARTEN[1][2] }]);
export const STANDPLATZ = { spiegel: [1.72, -2.05], tafelSpiegel: [2.62, -4.3] };

export function makeHubLayout() {
  const eg = new Colliders(4, 60), mitte = new Colliders(4, 60), oben = new Colliders(4, 60), beide = (y) => y >= OG - 0.1 ? [oben] : [eg, mitte];
  const seg = (cs, ax, az, bx, bz, r = 0.15, tag) => { for (const c of cs) c.addSeg(ax, az, bx, bz, r, tag); };
  const bogen = (cs, r, g0, g1, rad = 0.12) => { const n = Math.max(1, Math.ceil(Math.abs(g1 - g0) * G * r / 0.7)); for (let i = 0; i < n; i++) seg(cs, ...pol(r, (g0 + (g1 - g0) * i / n) * G), ...pol(r, (g0 + (g1 - g0) * (i + 1) / n) * G), rad); };
  // Wände der Halle: Vorderkante der Regale, mit Lücken an den Türen
  const RW = 12.92, luecke = (halb) => Math.asin(halb / RW) / G;
  for (const [y, cs] of [[0, [eg, mitte]], [OG, [oben]]]) {
    const T = TUEREN.filter(t => t.von === 'halle' && t.y === y).map(t => (Math.atan2(t.z, t.x) / G + 360) % 360).sort((a, b) => a - b), q = luecke(0.95);
    T.forEach((g, i) => { const h = i + 1 < T.length ? T[i + 1] : T[0] + 360; bogen(cs, RW, g + q, h - q, 0.1); const a = g * G, dx = -Math.sin(a), dz = Math.cos(a); for (const s of [-1, 1]) seg(cs, ...pol(RW, (g + s * q) * G), Math.cos(a) * WAND + dx * s * 0.95, Math.sin(a) * WAND + dz * s * 0.95, 0.1); });
  }
  bogen([eg, mitte], 11.95, 82, 98, 0.2);   // Kamin der Halle steht vor
  // Treppen: Wangen; unter der niedrigen Hälfte ist im Erdgeschoss zu
  for (const s of [-1, 1]) {
    const w = (g) => 90 + s * g; for (const cs of [[mitte], [oben]]) { bogen(cs, TR.r0, w(TR.unten), w(TR.oben)); bogen(cs, TR.r1, w(TR.unten), w(TR.oben)); }
    bogen([eg], TR.r0, w(TR.unten), w(46)); bogen([eg], TR.r1, w(TR.unten), w(46)); seg([eg], ...pol(TR.r0, w(46) * G), ...pol(TR.r1, w(46) * G), 0.08);
    seg([oben], ...pol(TR.r0, w(TR.unten) * G), ...pol(TR.r1, w(TR.unten) * G), 0.12);
    seg([oben], ...pol(7.62, w(14.4) * G), ...pol(TR.r0, w(14.4) * G), 0.1);
  }
  bogen([oben], 7.68, 90 - TR.oben, 90 + TR.oben, 0.12); bogen([oben], GEL, 90 + TR.oben, 450 - TR.oben, 0.12);
  // Räume: vier Wände mit Türlücken
  for (const r of RAUMLISTE) { if (!r.wand) continue; const cs = beide(r.y), W = (x, z) => inWelt(r, x, z), strich = (ax, az, bx, bz, rad = 0.12) => seg(cs, ...W(ax, az), ...W(bx, bz), rad), h = r.b / 2;
    const tuer = r.id.startsWith('zimmer') ? 0.6 : 0.95, off = r.id === 'flur' ? [[-3, 0.6], [-10, 0.6]] : [];
    strich(-h, 0, -tuer, 0); strich(tuer, 0, h, 0);
    if (r.id === 'museum') continue;
    strich(-h, -r.t, h, -r.t); for (const s of [-1, 1]) { let z = 0; for (const [m, d] of off) { strich(s * h, z, s * h, m + d); strich(s * h, m + d, s * (h + 0.4), m + d); strich(s * h, m - d, s * (h + 0.4), m - d); z = m - d; } strich(s * h, z, s * h, -r.t); } }
  // Museum: Wände zwischen den Bühnen, Kordeln vor den Bühnen
  { const r = R.museum, cs = beide(0), strich = (ax, az, bx, bz, rad = 0.12) => seg(cs, ...inWelt(r, ax, az), ...inWelt(r, bx, bz), rad); for (const s of [-1, 1]) strich(s * 4.5, 0, s * 4.5, -18); strich(-4.5, -18, 4.5, -18);
    for (const b of BUEHNEN) { const c = Math.cos(b.ry), n = Math.sin(b.ry), P = (x, z) => [b.x + c * x + n * z, b.z - n * x + c * z]; const [ax, az] = P(-2.3, 0.75), [bx, bz] = P(2.3, 0.75); strich(ax, az, bx, bz, 0.1); for (const q of [-2.3, 2.3]) strich(...P(q, 0.75), ...P(q, 0), 0.1); } }
  // Möbel
  for (const r of RAUMLISTE) for (const [n, x, z, ry, o] of r.moebel) {
    const k = KOL[n]; if (!k || HOCH(o) && n !== 'MO_Himmelsglobus') continue; const s = Array.isArray(o?.s) ? o.s[0] : o?.s || 1, [wx, wz] = inWelt(r, x, z), cs = beide(r.id === 'halle' ? o?.y || 0 : r.y);
    if (Array.isArray(k[0])) { const w = r.ry + ry, u = Math.cos(w) * s, v = Math.sin(w) * s; for (const [ax, az, bx, bz, rad] of k) seg(cs, wx + ax * u + az * v, wz - ax * v + az * u, wx + bx * u + bz * v, wz - bx * v + bz * u, rad * s, 'moebel'); }
    else if (typeof k === 'number') for (const c of cs) { const q = c.addCircle(wx, wz, k * s, 'moebel'); if (n === 'UE_Puppenfuss') q.niedrig = 1; } else { const w = r.ry + ry, dx = Math.cos(w) * k[0] * s, dz = -Math.sin(w) * k[0] * s; if (n === 'SM_Bett') { const u = Math.sin(w), v = Math.cos(w); seg(cs, wx + u * 0.25, wz + v * 0.25, wx - u * 0.25, wz - v * 0.25, 0.98, 'moebel'); } else seg(cs, wx - dx, wz - dz, wx + dx, wz + dz, k[1] * s, 'moebel'); }
  }
  for (const c of [eg, mitte]) { c.addCircle(0, 0, 1.1, 'globus'); }
  const GT = { x: 2.6, y: 1.5, z: 2.27, ry: -0.56, w: 1.5 }; { const c = Math.cos(0.56) * 0.75, d = Math.sin(0.56) * 0.75; seg([eg, mitte], -GT.x - c, GT.z + d, -GT.x + c, GT.z - d, 0.12); }

  const tafel = (r, x, y, z, ry, w) => { const [wx, wz] = inWelt(r, x, z); return { x: wx, y: r.y + y, z: wz, ry: r.ry + ry, w, raum: r.id }; };
  const L = {
    name: 'Das Magierschloss', R: 60, koerper: 0.24, col: eg, colUp: oben, mitte, heightAt: () => 0,
    colFor: (y) => y > OG - 1 ? oben : y > 1.3 ? mitte : eg,
    // Boden unter den Füßen: Treppe (Rampe), Balkon, Empore und obere Räume oder Erdgeschoss. y = aktuelle Fußhöhe
    groundAt(x, z, y) {
      const r = Math.hypot(x, z), g = Math.abs(Math.atan2(z, x) / G - 90); 
      if (z > 0 && r > TR.r0 - 0.3 && r < TR.r1 + 0.3 && g > TR.oben - 0.5 && g < TR.unten + 1.5) { const h = OG * Math.max(0, Math.min(1, (TR.unten - g) / (TR.unten - TR.oben))); if (Math.abs(y - h) < 1.5) return h; }
      return y > OG - 1.3 && (r > INNEN - 0.45 || z > 0 && g < TR.oben + 1 && r > 7.4) ? OG : 0;
    },
    // Raum an einer Stelle (y = Fußhöhe); Durchgänge zählen zur Halle
    raumBei(x, z, y) { if (Math.hypot(x, z) > A) for (const r of RAUMLISTE) { if (r.id === 'halle' || Math.abs(r.y - y) > 2.4) continue; const [u, v] = inRaum(r, x, z), e = r.id === 'museum' ? 5 : 0.35; if (v < 0.35 && v > -r.t - e && Math.abs(u) < r.b / 2 + e) return r; } return R.halle; },
    // Startplatz: jeder Spieler in seinem eigenen Zimmer, mit Blick auf Spiegel und Tür
    startFuer(platz = 0) { const r = R['zimmer' + (platz & 3)], [x, z] = inWelt(r, -0.45 * r.u, -3.45); return { x, z, y: OG, yaw: blick(r, 0.72 * r.u, 0.69) }; },
    stations: {
      globus: { ...GT, raum: 'halle' },
      laden: tafel(R.laden, -2.55, 1.86, -6.1, 0.42, 2.2), pult: tafel(R.laden, 2.55, 1.86, -6.1, -0.42, 2.2),
      stab: tafel(R.stab, -2.5, 1.86, -4.3, 0.42, 2.1), skins: tafel(R.kostuem, 0.72, 1.86, -5.0, 0.0, 2.1),
      spiegel: tafel(R.zimmer0, STANDPLATZ.tafelSpiegel[0] * R.zimmer0.u, 1.72, STANDPLATZ.tafelSpiegel[1], -R.zimmer0.u * PI / 2, 1.75),
      uebung: tafel(R.uebung, 2.72, 1.62, -3.35, -1.44, 1.9),
      besen: tafel(R.besen, 2.35, 1.86, -9.2, -0.42, 2.25),
      trophaeen: tafel(R.ruhm, -5.36, 1.86, -4.0, PI / 2, 2.2),
    },
    tafelSpiegel: (platz) => { const r = R['zimmer' + platz]; return tafel(r, STANDPLATZ.tafelSpiegel[0] * r.u, 1.72, STANDPLATZ.tafelSpiegel[1], -r.u * PI / 2, 1.75); },
  };
  L.start = L.startFuer(0); return L;
}
