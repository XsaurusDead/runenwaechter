// Ebene 4 – Die versunkene Wüste: Zufallskarte als reine Daten (ohne Grafik). Gleicher Seed = gleiche Karte auf jedem Gerät.
// Eine riesige Höhle tief unter der Erde, darin ein Meer aus Sand: Dünen, eine Oase, Ruinen und begehbare Pyramiden. Im Süden
// kommt man durch den rot glühenden Durchgang aus der Mine an, im Norden steht die große Pyramide. Ihr Tor öffnet sich erst,
// wenn die drei Sonnensteine aus den kleineren Pyramiden erweckt sind. In ihrer Halle wartet der Boss; ist er besiegt, bricht
// der Boden der Halle ein – unten glüht das rote Portal in die Hölle (Ebene 5).
// Bausteine aus dem Wüsten-Paket „Sonnengrab“ (SG_…): die Maße der Orte folgen den Modellen (große Pyramide 60 m, kleine
// Pyramiden aus SG_PyramideKlein mit S/24 skaliert). Jeder der 100 Bausteine steht in jeder Karte mindestens einmal.
import { makeRng } from './rng.js';
import { Hoehennetz } from './hoehennetz.js';
import { pickVariant } from './variant.js';
import { Colliders } from './collide.js';
import { Footprints } from './placing.js';
import { Wiese } from './wiese.js';
import { verteileArten, richtePyramide } from './pyramidenbau.js';
import { passeAn } from './umriss.js';
import { PFOSTEN4 } from './pfosten4.js';
import { sonnentempel } from './arenaplan.js';
import { STADT, stadtrahmen, podest, stadt } from './bauplan4.js';
import { waehleHoehle, baueHoehle, richteHoehleEin, hoehlenDach } from './hoehlenplan.js';
import { waehleOrte4, schliesseAn4, baueOrte4, ankunft4, wegrand4, quellHoehe, QUELLE, FUNDE4 } from './weite4.js';

export const R4 = 190;                 // Rand der Höhle (dahinter steigt die Felswand bis zur Decke)
export const FELD4 = { m: 440, n: 220 };   // Kantenlänge des Geländes, Felder je Seite (Brille)
export const WALK4 = R4 - 10;          // begehbarer Radius
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp01 = (v) => Math.max(0, Math.min(1, v));
function seg(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = clamp01(((x - ax) * dx + (z - az) * dz) / l2); return [Math.hypot(ax + dx * t - x, az + dz * t - z), t]; }
// Höhe der Höhlendecke über (x, z): in der Mitte am höchsten
export const ceilAt = (x, z) => 66 - Math.pow(Math.min(1.2, Math.hypot(x, z) / R4), 2) * 32;
// … und mit den Buckeln der sichtbaren Decke
export const ceilY = (x, z) => ceilAt(x, z) + Math.sin(x * 0.11) * Math.cos(z * 0.13) * 2.2 + Math.sin(x * 0.31 + z * 0.27) * 0.9;

// Alle Bausteine des Pakets (ohne „SG_“): am Ende der Karte wird geprüft, dass jeder mindestens einmal steht
const SG_ALL = ['Pyramide', 'PyramideKlein', 'Stufenpyramide', 'Pylon', 'Obelisk', 'Sphinx', 'Kolossstatue', 'Saeule', 'SaeuleBruch', 'Tempelwand',
  'Kolonnade', 'Treppe', 'Thron', 'Sonnenstein', 'Sonnenscheibe', 'Banner', 'Wandrelief', 'Anubis', 'Horus', 'Grabtor', 'Widdersphinx', 'Sarkophag',
  'Goldsarg', 'SarkophagOffen', 'Mumie', 'Kanopen', 'Siegeltuer', 'Schrein', 'Totenbuch', 'Schriftrollen', 'Opfertisch', 'Weihrauch', 'Sonnenbarke',
  'Uschebti', 'Seelenwaage', 'Wandfackel', 'Feuerschale', 'Oellampe', 'Knochen', 'Druckplatte', 'Speerfalle', 'Duene', 'Sandhaufen', 'Sandfall',
  'Treibsand', 'FelsGross', 'FelsKlein', 'Tropfstein', 'Stalagmit', 'Felssaeule', 'Bernstein', 'Lichtschacht', 'Felsbogen', 'Felsnadel', 'Geroell',
  'Steinbloecke', 'Glutpilze', 'Sandwirbel', 'Hoehlenwand', 'Tunnel', 'PalmeGross', 'PalmeKlein', 'Palmengruppe', 'Oase', 'Papyrus', 'Wuestenbusch',
  'Lotus', 'Zelt', 'Lagerfeuer', 'Amphoren', 'Teppich', 'Kisten', 'Brunnen', 'Handkarren', 'Marktstand', 'Laterne', 'Schatzhaufen', 'Truhe',
  'Goldmaske', 'Insignien', 'Ankh', 'Skarabaeus', 'HorusAuge', 'Schluessel', 'Salbgefaesse', 'Kelch', 'Schmuck', 'Bastet', 'Siegelstein', 'Portal',
  'Sonnenkreis', 'Sternkarte', 'Gong', 'Hallensaeule', 'Einsturzboden', 'Hoellenportal', 'Ankunft', 'Pfeilfalle', 'Kamel', 'Riesengerippe'];
// Diese stehen nicht als feste Bausteine, sondern bewegen sich (Welt) oder sind Truhen (Ansicht)
const SG_LIVE = new Set(['Pyramide', 'PyramideKlein', 'Truhe', 'Siegelstein', 'Einsturzboden', 'Hoellenportal', 'Portal', 'Ankunft', 'Thron']);   // der Thron der alten Halle: jetzt AR4_Thron
const SG_KAMMER = new Set(['Banner', 'Gong', 'Seelenwaage', 'Sternkarte', 'Wandrelief', 'Schriftrollen', 'Siegeltuer', 'Wandfackel']);   // kommen erst mit richteKammern() in die kleinen Pyramiden

// Grundflächen der Bausteine [x0, x1, z0, z1] in Metern bei Größe 1 (gemessen; Palmen nur mit dem Stamm): damit nichts ineinander steht
const FOOT4 = {
  SG_Amphoren: [-1.04, 1.06, -0.98, 0.87], SG_Ankh: [-0.49, 0.49, -0.47, 0.47], SG_Anubis: [-0.83, 1.08, -0.8, 0.8], SG_Bastet: [-0.48, 0.51, -0.56, 0.49], SG_Bernstein: [-0.82, 0.66, -0.8, 0.79], SG_Brunnen: [-1, 1, -0.93, 0.93],
  SG_Duene: [-5.3, 5.3, -2.81, 2.81], SG_FelsGross: [-2.28, 2.45, -2.29, 2.2], SG_FelsKlein: [-0.96, 0.91, -0.94, 0.93], SG_Felsbogen: [-5.64, 5.63, -1.52, 1.64], SG_Felsnadel: [-1.29, 1.01, -1.28, 1.23],
  SG_Felssaeule: [-7.59, 8.75, -7.75, 7.82], SG_Feuerschale: [-0.82, 0.82, -0.82, 0.83], SG_Geroell: [-1.49, 1.72, -1.61, 1.47], SG_Glutpilze: [-0.54, 0.38, -0.47, 0.48], SG_Goldmaske: [-0.46, 0.46, -0.38, 0.38],
  SG_Goldsarg: [-0.43, 0.43, -0.32, 0.45], SG_Gong: [-1.04, 1.04, -0.24, 0.31], SG_Grabtor: [-3.32, 3.32, -1.03, 1.23], SG_Hallensaeule: [-1.97, 1.97, -1.97, 1.97], SG_Handkarren: [-0.63, 1.62, -0.62, 0.63],
  SG_Hoehlenwand: [-5.51, 5.76, -2.01, 2], SG_Horus: [-0.74, 0.75, -0.68, 0.72], SG_HorusAuge: [-0.68, 0.68, -0.46, 0.46], SG_Insignien: [-0.36, 0.38, -0.32, 0.32], SG_Kamel: [-0.75, 0.74, -1.2, 1.81], SG_Kanopen: [-0.64, 0.64, -0.18, 0.18],
  SG_Kelch: [-0.31, 0.31, -0.29, 0.29], SG_Kisten: [-1.48, 1.48, -0.53, 0.63], SG_Knochen: [-0.78, 0.9, -0.93, 0.75], SG_Kolonnade: [-6.2, 6.2, -0.87, 1.03], SG_Kolossstatue: [-3.9, 3.9, -2.75, 3.02],
  SG_Lagerfeuer: [-0.94, 0.96, -0.97, 0.95], SG_Laterne: [-0.3, 0.75, -0.26, 0.26], SG_Lotus: [-0.85, 0.85, -0.79, 0.79], SG_Marktstand: [-1.17, 1.17, -0.7, 0.7], SG_Mumie: [-1.43, 1.51, -0.53, 0.53], SG_Oase: [-3.51, 3.48, -2.85, 2.86],
  SG_Obelisk: [-1.09, 1.09, -1.04, 1.04], SG_Oellampe: [-0.4, 0.41, -0.2, 0.19], SG_Opfertisch: [-0.8, 0.8, -0.43, 0.43], SG_PalmeGross: [-0.6, 0.9, -0.6, 0.6], SG_PalmeKlein: [-0.5, 0.8, -0.5, 0.5], SG_Palmengruppe: [-1.6, 1.8, -1.6, 1.6],
  SG_Papyrus: [-0.43, 0.46, -0.45, 0.45], SG_Pfeilfalle: [-2.05, 2.05, -0.55, 0.83], SG_Pylon: [-7.13, 7.56, -1.66, 1.88], SG_Riesengerippe: [-10.66, 10.33, -5.36, 5.36], SG_Saeule: [-0.86, 0.86, -0.86, 0.86],
  SG_SaeuleBruch: [-0.81, 3.44, -0.81, 2.64], SG_Salbgefaesse: [-0.46, 0.46, -0.24, 0.24], SG_Sandfall: [-2.2, 2.2, -2.18, 2.18], SG_Sandhaufen: [-1.3, 1.3, -1.19, 1.19], SG_Sandwirbel: [-1.06, 1.31, -1.19, 1.37],
  SG_Sarkophag: [-1.45, 1.45, -0.79, 0.83], SG_SarkophagOffen: [-1.37, 2.4, -0.79, 0.83], SG_Schatzhaufen: [-1.18, 1.21, -1.1, 1.16], SG_Schluessel: [-0.17, 0.17, -0.04, 0.08], SG_Schmuck: [-0.53, 0.53, -0.3, 0.3],
  SG_Schrein: [-0.7, 0.7, -0.65, 0.65], SG_Schriftrollen: [-0.95, 0.95, -0.25, 0.3], SG_Seelenwaage: [-1.13, 1.13, -0.35, 0.35], SG_Siegeltuer: [-2.26, 2.26, -0.61, 0.98], SG_Skarabaeus: [-1.33, 1.33, -0.75, 1.21],
  SG_Sonnenbarke: [-2.8, 2.8, -0.6, 0.67], SG_Sonnenkreis: [-2.59, 2.59, -2.59, 2.59], SG_Sonnenstein: [-1.46, 1.46, -1.34, 1.34], SG_Speerfalle: [-1, 1, -1, 1], SG_Sphinx: [-2.71, 2.71, -6.31, 5.83],
  SG_Stalagmit: [-1.08, 0.92, -1.16, 1.16], SG_Steinbloecke: [-1.96, 1.96, -0.85, 1.05], SG_Sternkarte: [-1.61, 1.61, -0.35, 0.14], SG_Stufenpyramide: [-7, 7, -7, 7.33], SG_Tempelwand: [-4.15, 4.15, -0.7, 1.35],
  SG_Teppich: [-1.31, 1.31, -0.8, 0.8], SG_Thron: [-1.6, 1.6, -1.29, 1.29], SG_Totenbuch: [-0.45, 0.45, -0.43, 0.43], SG_Treibsand: [-2.6, 2.6, -2.6, 2.6], SG_Treppe: [-3.82, 3.82, -5.82, 0.92], SG_Tunnel: [-4.72, 4.61, -4.37, 1.65],
  SG_Uschebti: [-0.46, 0.46, -0.27, 0.27], SG_Wandrelief: [-2.2, 2.2, -0.36, 0.36], SG_Weihrauch: [-0.3, 0.3, -0.22, 0.22], SG_Widdersphinx: [-0.74, 0.74, -1.72, 1.59], SG_Wuestenbusch: [-0.5, 0.55, -0.52, 0.52],
  SG_Zelt: [-2.44, 2.44, -2.16, 2.16], SZ_Glutbecken: [-0.99, 0.99, -1.03, 1.03], SZ_Lotuslaterne: [-0.51, 0.41, -0.49, 0.49], SZ_Schlangenfackel: [-0.28, 0.28, -0.29, 0.29], SZ_Schreiberpult: [-0.97, 0.77, -0.43, 0.44],
  SZ_Sonnenuhr: [-0.84, 0.84, -0.8, 0.8], SZ_Wuestenrose: [-0.78, 0.7, -0.72, 0.69],
  // Teile des Sonnentempels im Freien, Prunkstücke der Pyramiden, Lebenswelt der Wüste
  WE4_Anubis: [-1.02, 1.02, -4.7, -1.71], WE4_Barke: [-7.03, 7.03, -1.74, 1.74], WE4_Gebaelk: [-6.04, 6.04, -0.9, 0.9], WE4_Koloss: [-2.2, 2.2, -5.25, -0.27], WE4_Nische: [-3.86, 3.86, -1, 1.43], WE4_Obelisk: [-0.81, 0.97, -0.79, 0.86], WE4_Saeule: [-2.24, 2.24, -2.24, 2.24], WE4_Schatz: [-2.22, 2.69, -1.83, 1.74], WE4_Thot: [-1.02, 1.02, -4.7, -1.57], WE4_Tor: [-3.9, 3.9, -1.2, 1.43], WE4_Wand: [-3.86, 3.86, 0, 1.43],
  SG_PyrStufen_Saeule: [-0.86, 0.86, -0.82, 0.82], SG_PyrStufen_Koenig: [-0.81, 0.81, -1.06, 1.06], SG_PyrStufen_Djed: [-0.61, 0.61, -0.61, 0.61], SG_PyrStufen_Nilpferd: [-0.68, 0.68, -1.14, 1.14], SG_PyrStufen_Barke: [-1.92, 1.92, -0.54, 0.54], SG_PyrKnick_Saeule: [-0.71, 0.71, -0.71, 0.71], SG_PyrKnick_Armillar: [-1.02, 1.02, -1.02, 1.02], SG_PyrKnick_Wasseruhr: [-0.87, 0.84, -0.56, 0.56], SG_PyrKnick_Apis: [-0.61, 0.61, -1.26, 1.3], SG_PyrKnick_Pavian: [-0.61, 0.61, -0.61, 0.61], SG_PyrKnick_Meteorit: [-0.66, 0.92, -0.81, 0.81], SG_PyrZiegel_Saeule: [-0.8, 0.8, -0.76, 0.76], SG_PyrZiegel_Sachmet: [-0.71, 0.78, -0.71, 0.71], SG_PyrZiegel_Streitwagen: [-0.9, 0.9, -0.56, 2.23], SG_PyrZiegel_Kessel: [-0.88, 0.88, -0.79, 0.99], SG_PyrZiegel_Thron: [-1.01, 1.01, -1.04, 0.91], SG_PyrZiegel_Waffen: [-1.03, 1.03, -0.45, 0.57], SG_PyrZiegel_Loewe: [-0.66, 0.66, -1.45, 1.41], SG_PyrObsidian_Saeule: [-1, 1.01, -1.01, 0.82], SG_PyrObsidian_Anubis: [-0.57, 0.57, -1.3, 1.3], SG_PyrObsidian_Sarg: [-1.01, 1.01, -1.01, 1.01], SG_PyrObsidian_Skarabaeus: [-0.68, 0.68, -0.82, 0.88], SG_PyrObsidian_Obelisken: [-1.21, 1.25, -1.24, 1.24], SG_PyrObsidian_Kaefig: [-0.6, 0.6, -0.6, 0.6], SG_PyrObsidian_Dornen: [-0.99, 1.2, -0.8, 1.08], SG_PyrSchief_Saeule: [-1.58, 1.29, -1.31, 1.53], SG_PyrSchief_Koloss: [-3.2, 2, -1.84, 1.87], SG_PyrSchief_Tisch: [-1.38, 1.66, -0.45, 0.45], SG_PyrSchief_Geruest: [-1.2, 1.2, -1.05, 1.41], SG_PyrSchief_Kobra: [-1.31, 1.33, -1.05, 1.17], SG_PyrSchief_Sanduhr: [-0.76, 0.76, -0.7, 0.66], SG_PyrSchief_Schatz: [-0.99, 1.11, -1.04, 1.05], SG_PyrGarten_Saeule: [-1.32, 1.28, -0.83, 0.87], SG_PyrGarten_Sobek: [-0.63, 0.63, -1.51, 1.51], SG_PyrGarten_Ibis: [-0.96, 0.96, -0.99, 0.89], SG_PyrGarten_Laube: [-1.74, 1.53, -0.92, 1.13], SG_PyrGarten_Isis: [-1.68, 1.68, -0.66, 0.66], SG_PyrGarten_Papyrus: [-0.6, 0.82, -0.61, 0.74],
  SG_Bluetenteppich: [-0.82, 0.83, -0.81, 0.87], SG_Drachenbaum: [-1.57, 1.58, -1.43, 1.58], SG_Feigenkaktus: [-1.3, 1.18, -1, 1.05], SG_Kugelkakteen: [-1.12, 0.92, -0.89, 0.98], SG_Riesenhand: [-1.61, 1.67, -1.83, 1.61], SG_Saguaro: [-1.05, 1.1, -1.07, 0.97], SG_Teeplatz: [-1.75, 1.75, -1.47, 1.44], SG_Toepferei: [-1.68, 1.61, -1.47, 1.63], SG_Windspiel: [-1.35, 1.34, -0.44, 0.42], SG_Wuestenschiff: [-4.58, 4.71, -1.9, 2.42],
};

export function makeLayout4(seed = 9101) {
  const r = makeRng((seed ^ 0x5a3d17) >>> 0), rnd = (a, b) => a + r() * (b - a), pick = (a) => a[Math.floor(r() * a.length)];
  const VAR = pickVariant(4, seed) || { id: 'sonnengrotte', name: 'Sonnengrotte' };
  const L = { name: 'Die versunkene Wüste', offen: true, level: 4, variant: VAR.id, variantName: VAR.name, seed, R: R4, reward: 180, ceilAt };
  const col = L.col = new Colliders(8, R4 + 12);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const frame = (o) => { const c = Math.cos(o.rot), s = Math.sin(o.rot); o.toW = (lx, lz) => [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; o.toL = (x, z) => { const dx = x - o.x, dz = z - o.z; return [dx * c - dz * s, dx * s + dz * c]; }; return o; };

  // ---------------------------------------------------------------- Große Pyramide im Norden (SG_Pyramide), Ankunft im Süden
  // Maße des Modells: Grundseite 60, Höhe 40, Tor 4,2 × 3,3 m, Halle innen bis 26 m (Wände 3,9 m hoch, darüber die Schräge),
  // Loch bei (0, -4) mit 4,6 m, Schacht 16 m tief. Vor dem Tor: Portalbau bis z 34, Prozessionsweg (0,35 m hoch) bis z 46.
  const gx = rnd(-14, 14), gz = -116 + rnd(-4, 3);
  const G = L.great = frame({ id: 'gross', x: gx, z: gz, rot: 0, S: 60, H: 40, door: 4.2, kind: 'gross', sc: 1 });
  G.hi = 26;                                            // halbe Breite der Halle innen
  G.hole = { x: gx, z: gz, r: 4.6 };                    // hier bricht der Boden ein: das Medaillon in der Mitte (der Schacht des Modells zieht mit um, sonnenhalle.js)
  L.start = { x: rnd(-14, 14), z: 158 }; L.start.yaw = Math.atan2(L.start.x - gx, L.start.z - gz);
  L.arrival = { n: 'DG_Ankunftstor', x: L.start.x + Math.sin(L.start.yaw) * 5.4, z: L.start.z + Math.cos(L.start.yaw) * 5.4, rot: L.start.yaw };   // rot glühendes Felsentor aus der Mine (Vorderseite nach −z, zur Höhle)
  L.boss = { key: 'skarabaeus', x: gx, z: gz - 12 };
  L.exit = { x: G.hole.x, z: G.hole.z };
  L.bossSpot = { x: gx, z: gz };

  // ---------------------------------------------------------------- Gelände: Dünen, Oase, Felswand
  const W = []; for (let i = 0; i < 6; i++) W.push([rnd(0.02, 0.06), rnd(0, 6.28), rnd(0.02, 0.06), rnd(0, 6.28), rnd(0.4, 1.1)]);
  const wind = rnd(0, 6.28), wx = Math.cos(wind), wz = Math.sin(wind);
  // Oasenstadt (bauplan4.js): Ihre Prachtstraße liegt genau auf der Achse Ankunft – große Pyramide, der See auf einer der beiden Seiten daneben
  const C = L.stadt = (() => { const dx = L.start.x - gx, dz = L.start.z - (gz + 56), rot = Math.atan2(dx, dz), a = rnd(40, 58), m = a + STADT.tor + 6, s = r() < 0.5 ? -1 : 1, c = Math.cos(rot), n = Math.sin(rot); return stadtrahmen({ x: gx + n * m - s * STADT.weg * c, z: gz + 56 + c * m + s * STADT.weg * n, rot, s, y: 0.4 }); })();
  const inStadt = (x, z, rand = 0) => { const [u, v] = C.uv(x, z); return Math.abs(u) < 34.5 + rand && Math.abs(v) < 36 + rand; };
  const oasis = L.oasis = { x: C.x, z: C.z, r: STADT.see, y: -0.6 };
  const flats = [];   // ebene Plätze: { x, z, r, y?, b } (Lager, Ruinen; b = Breite des Übergangs)
  const dunes = (x, z) => { let h = 0; for (let i = 0; i < W.length; i++) { const w = W[i]; h += Math.sin(x * w[0] + w[1]) * Math.cos(z * w[2] + w[3]) * w[4]; } const u = x * wx + z * wz, v = -x * wz + z * wx; return h * 0.8 + (Math.sin(u * 0.11 + Math.sin(v * 0.035) * 2.2) * 0.5 + 0.5) ** 2 * 3.2; };
  const ang0 = (x, z) => Math.atan2(z, x);
  const baseH = (x, z) => {
    let h = dunes(x, z);
    const d = Math.hypot(x, z), ang = Math.atan2(z, x);
    h += sm(R4 - 22, R4 + 4, d) * (14 + 6 * Math.sin(ang * 6 + wind) + 4 * Math.sin(ang * 13)) + sm(R4, R4 + 30, d) * 40;   // Felswand bis zur Decke
    { const [u, v] = C.uv(x, z), ds = Math.hypot(Math.max(0, Math.abs(u) - 35), Math.max(0, Math.abs(v) - 38)); if (ds < 10) h += (C.y - h) * sm(10, 0, ds); }   // ebener Grund der Stadt
    const dl = Math.hypot(x - oasis.x, z - oasis.z); h += (oasis.y - h) * sm(oasis.r + 2.4, oasis.r - 0.5, dl); if (dl < oasis.r) h -= 0.8 * sm(oasis.r - 0.1, oasis.r - 5.5, dl + 0.35 * Math.sin(ang0(x - oasis.x, z - oasis.z) * 3 + wind) + 0.2 * Math.sin(ang0(x - oasis.x, z - oasis.z) * 7));   // Mulde für das Wasser
    for (const f of flats) { const R = f.r + f.b, fx = x - f.x, fz = z - f.z; if (fx > R || fx < -R || fz > R || fz < -R) continue; const df = Math.hypot(fx, fz); if (df < R) h += (f.y - h) * sm(R, f.r, df); }
    if (L.quelle) h = quellHoehe(L.quelle, h, x, z);
    return h;
  };
  // Pyramiden stehen auf einem ebenen Sockel (quadratisch, etwas größer als die Grundfläche); vor der großen liegt ein Vorplatz
  const pyrs = L.pyramids = [];
  const inSquare = (p, x, z, pad) => { const [lx, lz] = p.toL(x, z); return Math.abs(lx) < p.S / 2 + pad && lz > -p.S / 2 - pad && lz < p.S / 2 + pad + (p === G ? 18 : 2); };
  const hoehe = (x, z, sand) => {
    let h = baseH(x, z);
    for (const p of pyrs) { const [lx, lz] = p.toL(x, z), m = Math.max(Math.abs(lx), Math.abs(lz)) - p.S / 2; if (m < 10) h += (p.y - h) * (1 - sm(4, 10, m)); }
    if (G.y != null) {
      const [lx, lz] = G.toL(x, z), m = Math.max(Math.abs(lx) - 13, lz - 50, 28 - lz); if (m < 6) h += (G.y - h) * (1 - sm(0, 6, m));
      if (!sand && Math.abs(lx) < 4.1 && lz > 30.4 && lz < 46.05) h = G.y + 0.35;   // Prozessionsweg des Modells
    }
    for (const q of L.quick || []) if (q.y != null) { const dq = Math.hypot(x - q.x, z - q.z); if (dq < q.r + 4.2) h += (q.y - h) * sm(q.r + 4.2, q.r + 1.2, dq); }
    if (!sand) { const [u, v] = C.uv(x, z); if (Math.abs(u) < 33 && Math.abs(v) < 15) h += podest(u, v); }   // Stufen und Terrasse des Palasts, Pavillon
    // Eingestürzter Boden in der Halle der großen Pyramide (nach dem Sieg): tiefes Loch, unten das Portal
    if (L.holeOpen) { const dh = Math.hypot(x - G.hole.x, z - G.hole.z); if (dh < G.hole.r) h = G.y - 15.5; }
    if (L.grotte && x * x + z * z > 19600) h = hoehlenDach(L.grotte, x, z, h);
    return h;
  };
  const genau = (x, z) => { const u = L.grotte && x * x + z * z > 22500 ? L.grotte.boden(x, z) : null; return u ?? hoehe(x, z, false); };   // in der Skorpiongruft deren Boden
  let loch = false; const heightAt = (x, z) => { const N = L.netz; if (!N) return genau(x, z); if (loch !== !!L.holeOpen) { loch = !loch; N.leere(); } return N.hole(x, z); };   // ab Spielbeginn aus dem Höhennetz; öffnet sich der Boden der Halle, fängt es neu an
  L.netz = null; L.genau = genau; L.schnell = () => { L.netz ||= new Hoehennetz(genau); };
  // Schacht unter der Halle: wer einmal im Loch ist, bleibt darin (sonst hebt einen der Rand wieder in die Halle hinauf)
  L.groundAt = (x, z, y) => L.holeOpen && y < G.y - 0.7 && Math.hypot(x - G.hole.x, z - G.hole.z) < G.hole.r + 3 ? G.y - 15.5 : heightAt(x, z);
  L.schacht = (p, y) => { if (!L.holeOpen || y > G.y - 0.7) return; const dx = p.x - G.hole.x, dz = p.z - G.hole.z, d = Math.hypot(dx, dz), m = G.hole.r - 0.45; if (d > m && d < G.hole.r + 3) { p.x = G.hole.x + dx / d * m; p.z = G.hole.z + dz / d * m; } };
  L.heightAt = heightAt; L.sandAt = (x, z) => hoehe(x, z, true);   // sandAt: Netz des Sandes; unter dem Prozessionsweg läuft er eben weiter, sonst läge er genau auf Höhe des Pflasters
  const pad = L.ebne = (x, z, r2, b = 4) => flats.push({ x, z, r: r2, b, y: baseH(x, z) });   // ebnet den Sand unter einem Bauwerk (auch für Teeplatz und Töpferei, lebensplan.js)
  const lowAt = (x, z, e) => { let y = heightAt(x, z); for (let i = 0; i < 8; i++) y = Math.min(y, heightAt(x + Math.cos(i * 0.7854) * e, z + Math.sin(i * 0.7854) * e)); return y; };   // tiefster Punkt unter einer Grundfläche
  L.walk = (x, z) => Math.hypot(x, z) < WALK4 || !!L.grotte?.drin(x, z, 0.1); L.drin = (x, z, m) => !!L.grotte?.drin(x, z, m); L.ceilAt = (x, z) => x * x + z * z > 22500 && L.grotte?.drin(x, z, 1) ? L.grotte.decke(x, z) : ceilAt(x, z);

  // ---------------------------------------------------------------- Orte belegen
  const sites = [];
  const free = (x, z, rad, gap = 6) => Math.hypot(x, z) < WALK4 - rad - 4 && dist({ x, z }, G) > G.S * 0.72 + 10 + rad && !inSquare(G, x, z, rad + 4) && Math.hypot(x - oasis.x, z - oasis.z) > oasis.r + 6 + rad && dist({ x, z }, L.start) > 24 + rad && sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + rad + gap);
  const spot = (rad, area, gap) => { for (let i = 0; i < 500; i++) { const p = area(); if (free(p.x, p.z, rad, gap)) return p; } return null; };
  G.y = 0.4; pyrs.push(G); sites.push({ x: gx, z: gz, r: G.S * 0.72 }); sites.push({ x: G.toW(0, 40)[0], z: G.toW(0, 40)[1], r: 13 });
  for (const [u, v, q] of [[0, 0, 37], [21, 23, 15], [-21, 23, 15], [21, -23, 15], [-21, -23, 15]]) { const [x, z] = C.W(u, v); sites.push({ x, z, r: q }); }   // Stadt
  const KARAWANE = (() => { const [x, z] = C.W(-6, 51); return { x, z }; })(); sites.push({ ...KARAWANE, r: 13 });   // Rastplatz vor dem Südtor
  for (const [ax, az, bx, bz] of [[L.start.x, L.start.z, ...C.W(STADT.weg, 38)], [...C.W(STADT.weg, -38), gx, gz + 56]]) for (const t of [0.15, 0.32, 0.5, 0.68, 0.85]) sites.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, r: 5 });   // Straße vor den Toren
  // Kleine Pyramiden: drei mit Sonnenstein (öffnen gemeinsam die große), dazu Schatz- und Grabpyramiden. Die Gänge der kleinen
  // Pyramide sind im Modell 2,5 m hoch (bei S = 24): kleiner als 22,5 m wird keine, damit auch große Spieler aufrecht gehen.
  const KINDS = ['relikt', 'relikt', 'relikt', ...r.shuffle(['schatz', 'gruft', 'schatz'])];
  const areas = [() => ({ x: rnd(-150, -70), z: rnd(-70, 40) }), () => ({ x: rnd(70, 150), z: rnd(-70, 40) }), () => ({ x: (r() < 0.5 ? -1 : 1) * rnd(70, 125), z: rnd(35, 115) }), () => ({ x: rnd(-140, -55), z: rnd(50, 120) }), () => ({ x: rnd(55, 140), z: rnd(50, 120) }), () => ({ x: (r() < 0.5 ? -1 : 1) * rnd(60, 150), z: rnd(-95, 15) })];
  KINDS.forEach((kind, i) => {
    const S = i === 2 ? rnd(39, 42) : kind === 'relikt' ? rnd(28, 32) : rnd(26, 31), half = S * 0.72;
    const p = spot(half, areas[i], 16) || spot(half, () => ({ x: rnd(-150, 150), z: rnd(-80, 125) }), 10) || spot(half, () => ({ x: rnd(-150, 150), z: rnd(-80, 125) }), 2); if (!p) return;
    const sc = S / 24, P = frame({ id: 'p' + pyrs.length, x: p.x, z: p.z, S, H: S * 0.62, door: 3 * sc, kind, sc, rot: Math.atan2(L.start.x * 0.3 - p.x, (L.start.z * 0.3 + gz * 0.7) - p.z) });
    P.rot = Math.round(P.rot / (Math.PI / 8)) * (Math.PI / 8); frame(P); P.hi = 9.4 * sc; P.y = 0.4;
    pyrs.push(P); sites.push({ x: p.x, z: p.z, r: half });
  });
  verteileArten(pyrs.filter(p => p !== G), makeRng((L.seed ^ 0x9e61) >>> 0));   // sechs verschiedene Bauten (pyramidenbau.js)
  for (const p of pyrs) p.y = Math.max(-0.2, Math.min(2.2, dunes(p.x, p.z) * 0.5));
  G.y = 0.6;
  // Zwölf große Orte (weite4.js): eigener Würfel, die übrige Karte bleibt davon unberührt
  const qw = makeRng((L.seed ^ 0x4c21) >>> 0); L.gross = waehleOrte4({ q: qw, R: WALK4, frame, sites, luft: (x, z, rad) => { if (inSquare(G, x, z, rad + 5)) return -9; let l = Math.min(Math.hypot(x - L.start.x, z - L.start.z) - 26 - rad, WALK4 - 5 - rad - Math.hypot(x, z)); for (const q of sites) l = Math.min(l, Math.hypot(q.x - x, q.z - z) - q.r - rad); return l; } });
  L.ort = Object.fromEntries(L.gross.map(o => [o.k, o])); for (const o of L.gross) if (o.eben) flats.push({ x: o.x, z: o.z, r: o.eben, b: 7, y: 0.4 });

  // ---------------------------------------------------------------- Wege: Hauptweg zur großen Pyramide, Abzweige zu allen Pyramiden
  const segs = [], paths = [];
  const addPath = (pts) => { paths.push(pts); for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]); };
  const pathDist = (x, z) => { let b = 1e9; for (const [ax, az, bx, bz] of segs) b = Math.min(b, seg(x, z, ax, az, bx, bz)[0]); return b; };
  L.pathDist = pathDist; L.paths = paths;
  const front = (p, d) => p.toW(0, (p === G ? 46 : p.S / 2) + d);
  const [gfx, gfz] = front(G, 10);
  // Kein Weg führt durch eine Pyramide oder die Stadt (dort nur auf der Straße): es werden Stützpunkte gewürfelt, bis die Strecke frei ist
  const blocked = (ax, az, bx, bz, ohne) => { let n = 0; const len = Math.hypot(bx - ax, bz - az); for (let t = 0; t <= len; t += 1.5) { const x = ax + (bx - ax) * t / len, z = az + (bz - az) * t / len; if (Math.hypot(x, z) > WALK4 - 5 || Math.hypot(x - KARAWANE.x, z - KARAWANE.z) < 13.5) n++; for (const o of L.gross) if (Math.hypot(x - o.x, z - o.z) < o.r * 0.94 && !ohne?.includes(o)) n++; const [u, v] = C.uv(x, z); if (Math.abs(u) < 36.5 && Math.abs(v) < 38 && Math.abs(u - STADT.weg) > 2.4) n += 2; for (const p of pyrs) { const [lx, lz] = p.toL(x, z); if (Math.max(Math.abs(lx), Math.abs(lz)) < p.S / 2 + (p === G ? 1 : 4)) n++; } } return n; };
  const [M1, M2] = [39, -39].map(v => { const [x, z] = C.W(STADT.weg, v); return { x, z }; });   // vor dem Südtor, hinter dem Nordtor
  const zwischen = (a, b, t, w) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), k = rnd(-w, w); return [a[0] + dx * t - dz / l * k, a[1] + dz * t + dx / l * k]; };
  const main = [[L.start.x, L.start.z], zwischen([L.start.x, L.start.z], [M1.x, M1.z], 0.36, 3), zwischen([L.start.x, L.start.z], [M1.x, M1.z], 0.7, 3), [M1.x, M1.z], [M2.x, M2.z], zwischen([M2.x, M2.z], [gfx, gfz], 0.5, 3), [gfx, gfz], G.toW(0, 31)], M2i = 4;
  addPath(main);
  const nearMain = (p) => { let best = main[0], bd = 1e9; for (const q of main.slice(0, -1)) { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < bd) { bd = d; best = q; } } return best; };
  for (const p of pyrs) { if (p === G) continue; const a = nearMain(p), e = front(p, 1.5), f = front(p, 9); let m = null, best = 1e9; for (let i = 0; i < 40 && best; i++) { const w = 8 + i * 0.8, q = [(a[0] + e[0]) / 2 + rnd(-w, w), (a[1] + e[1]) / 2 + rnd(-w, w)], n = blocked(...a, ...q) + blocked(...q, ...f); if (n < best) { best = n; m = [q]; } }
    // Eingang auf der abgewandten Seite: mit zwei Stützpunkten außen herum
    for (let i = 0; i < 400 && best; i++) { const u = p.toW((i % 2 ? 1 : -1) * (p.S / 2 + rnd(6, 16)), p.S / 2 + rnd(2, 12)), w = 8 + i * 0.12, q = [(a[0] + u[0]) / 2 + rnd(-w, w), (a[1] + u[1]) / 2 + rnd(-w, w)], n = blocked(...a, ...q) + blocked(...q, ...u) + blocked(...u, ...f); if (n < best) { best = n; m = [q, u]; } }
    // … oder um eine Ecke der Stadtmauer
    for (let i = 0; i < 480 && best; i++) { const q = C.W((i & 1 ? 1 : -1) * rnd(39, 50), (i & 2 ? 1 : -1) * rnd(41, 50)), u = p.toW((i & 4 ? 1 : -1) * (p.S / 2 + rnd(6, 16)), p.S / 2 + rnd(2, 12)), n = blocked(...a, ...q) + blocked(...q, ...u) + blocked(...u, ...f); if (n < best) { best = n; m = [q, u]; } }
    addPath([a, ...m, f, e]); p.vor = f; }
  schliesseAn4({ q: qw, O: L.gross, blocked, addPath, frame, pathDist, knoten: [...main.slice(1, -1).map(([x, z]) => ({ x, z })), ...pyrs.filter(p => p.vor).map(p => ({ x: p.vor[0], z: p.vor[1], pyr: 1 }))] });
  // Skorpiongruft (hoehlenplan.js): begehbare Höhle in der Felswand, möglichst in der Nähe der großen Pyramide; ein Weg führt bis vor das Tor
  { const norden = (a) => 9 * Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) / 1.5), M = L.grotte = waehleHoehle(4, { seed: L.seed, R: R4 - 18, nah: norden, orte: [...sites, ...pyrs.map(p => ({ x: p.x, z: p.z, r: p.S * 0.72 })), { x: L.start.x, z: L.start.z, r: 26 }, ...L.gross, ...segs.flatMap(([a, b, c, d]) => [[a, b], [c, d]]).map(([x, z]) => ({ x, z, r: 6 }))] }), e = M.eingaenge[0], V = e.toW(0, 11);
    let best = null; for (const [x, z] of paths.flat()) { const l = Math.hypot(x - V[0], z - V[1]), n = blocked(x, z, ...V), w = n * 25 + l; if (!best || w < best.w) best = { w, x, z, n }; }
    for (const m of [null, ...Array.from({ length: best.n ? 60 : 0 }, () => [(best.x + V[0]) / 2 + (qw() - 0.5) * 70, (best.z + V[1]) / 2 + (qw() - 0.5) * 70])]) { const P = m ? [[best.x, best.z], m, V] : [[best.x, best.z], V]; let n = 0; for (let i = 0; i + 1 < P.length; i++) n += blocked(...P[i], ...P[i + 1]); if (best.pn == null || n < best.pn) { best.pn = n; best.P = P; } }
    addPath([...best.P, e.toW(0, 1.5)]); const [fx, fz] = e.toW(0, 1); M.y0 = baseH(...e.toW(0, 5)); flats.push({ x: fx, z: fz, r: 9.5, b: 8, y: M.y0 }); sites.push({ x: e.x, z: e.z, r: 11 }); }
  // Ankunftsplatz (weite4.js): Prachtstraße vom Durchgang aus, links ein Nomadenlager, rechts ein kleiner Garten mit Wasser
  { const [[ax, az], [bx, bz]] = main, rot = Math.atan2(ax - bx, az - bz), o = L.ankunft = frame({ k: 'ankunft', x: ax, z: az, r: 22, rot }), [mx, mz] = o.toW(0, -10); flats.push({ x: mx, z: mz, r: 21, b: 8, y: 0.4 }); sites.push({ x: mx, z: mz, r: 17 }); }
  L.quelle = L.ort.quelle || null;   // ab hier steht seine Drehung fest: Gelände mit See, Insel und Damm

  // ---------------------------------------------------------------- Helfer
  L.statics = []; L.chests = []; L.camps = []; L.ambush = []; L.critters = []; L.lights = []; L.relics = []; L.pillars = []; L.plates = []; L.quick = []; L.pois = []; L.fires = []; L.springs = []; L.spears = [];
  // Baustein: n Name, Lage, Drehung, Größe, Höhenversatz, Kollisionsradius; o: seg [halbe Länge, Radius] entlang der lokalen
  // x-Achse, y absolute Höhe, sy Höhenmaßstab (relativ), rx Neigung um die lokale x-Achse, deko kleines Zeug (eigener Stapel),
  // room Pyramide, in deren Halle der Baustein steht (wird nur in der Nähe gezeichnet)
  const F = new Footprints(FOOT4, 8);   // belegte Flächen im Freien
  const S = (n, x, z, rot = 0, s = 1, dy = 0, cr = 0, tag = 'ding', o = {}) => { const e = { n, x, z, rot, s, dy, ...o }; L.statics.push(e); if (!o.room) F.add(F.of(n, x, z, rot, s), n); if (PFOSTEN4[n]) { const c = Math.cos(rot) * s, d = Math.sin(rot) * s; for (const [a, b, q] of PFOSTEN4[n]) col.addCircle(x + c * a + d * b, z - d * a + c * b, q * s, tag).of = e; } else if (cr) col.addCircle(x, z, cr, tag).of = e; if (o.seg) { const [hl, rr] = o.seg, c = Math.cos(rot) * hl * s, sn = Math.sin(rot) * hl * s; col.addSeg(x - c, z + sn, x + c, z - sn, rr, tag).of = e; } return e; };
  // Wie S, aber nur, wenn der Platz frei ist (gap = Abstand in Metern)
  const put = (gap, n, x, z, rot, s, ...a) => F.hit(F.of(n, x, z, rot, s), gap) ? false : S(n, x, z, rot, s, ...a);
  const light = (x, y, z, c, k = 1, o = {}) => L.lights.push({ x, y, z, c, k, ...o });
  const chest = (id, x, z, rot, y) => { L.chests.push({ id, x, z, rot, y }); col.addCircle(x, z, 0.55, 'chest'); if (y == null) F.add(F.rect(x, z, 0.7, 0.55, rot), 'truhe'); };
  const camp = (id, x, z, mobs, o = {}) => L.camps.push({ id, x, z, mobs, ...o });
  baueHoehle(L.grotte, L, WALK4 + 4); richteHoehleEin(L.grotte, { L, chest, camp });
  // Baustein in einer Pyramide: lokale Lage, Drehung relativ zur Pyramide
  const inP = (p, n, lx, lz, lrot = 0, s = 1, cr = 0, o = {}) => { const [x, z] = p.toW(lx, lz); return S(n, x, z, p.rot + lrot, s, 0, cr, 'ding', { y: p.y + (o.dy || 0), room: p.id, ...o }); };
  // An der Innenwand der Halle: side n (hinten), o (rechts, +x), w (links), s (Türseite); t = Lage entlang der Wand
  // VOR: so weit vor der Wand, dass Sockelsteine, Rauten und Gesims der Halle nicht durch das Stück ragen
  const VOR = { SG_Wandrelief: 0.17, SG_Sternkarte: 0.23, SG_Banner: 0.21, SG_Schriftrollen: 0.11, SG_Wandfackel: -0.05 };
  const onWall = (p, n, side, t, y, s = 1, o = {}) => {
    const q = p.hi - 0.04 - (VOR[n] || 0), [lx, lz, lr] = { n: [t, -q, 0], s: [t, q, Math.PI], o: [q, t, -Math.PI / 2], w: [-q, t, Math.PI / 2] }[side];
    const [x, z] = p.toW(lx, lz); return S(n, x, z, p.rot + lr, s, 0, 0, 'ding', { y: p.y + y, room: p.id, ...o });
  };

  // ---------------------------------------------------------------- Pyramiden: Kollision der Modelle, Innenräume, Truhen, Gegner
  // Wände: außen die Grundkante (mit Türlücke), innen die Hallenwand, dazwischen der Gang durch die Schräge
  const walls = (p) => {
    const h = p.S / 2, hi = p.hi, dw = p.door / 2 + 0.3, W2 = (lx, lz) => p.toW(lx, lz), big = p === G;
    // q2: wo die Wand wirklich sichtbar ist (außen beginnt die Schräge erst hinter der Grundkante, innen steht die Hallenwand)
    const kanten = (q, gap) => [[-q, -q, q, -q], [-q, -q, -q, q], [q, -q, q, q], [-q, q, -gap, q], [gap, q, q, q]].map(([a, b, c, d]) => [...W2(a, b), ...W2(c, d), 0.45]), ring = (q, gap, q2) => { const N = kanten(q2, gap); kanten(q, gap).forEach((k, i) => { col.addSeg(...k, 'wand').statt = N[i]; }); };
    ring(h, dw, h - 0.5); if (!big) ring(hi, dw, hi + 0.38);   // die Wände der großen Halle setzt sonnentempel()
    const outer = big ? 34 : h + 1.2 * p.sc;
    for (const sd of [-1, 1]) col.addSeg(...W2(sd * dw, hi), ...W2(sd * dw, outer), 0.4, 'wand');   // Gang (bei der großen durch den Portalbau)
    if (big) {
      // Portalbau, Bannermasten, Sockel der Goldpharaonen, Feuerschalen und Obelisken am Prozessionsweg
      for (const sd of [-1, 1]) {
        col.addSeg(...W2(sd * dw, 34), ...W2(sd * 5.4, 34), 0.4, 'wand'); col.addSeg(...W2(sd * 5.4, 34), ...W2(sd * 5.4, 29.6), 0.4, 'wand');
        col.addCircle(...W2(sd * 4.4, 34.8), 0.35, 'saeule'); col.addCircle(...W2(sd * 8.2, 36.45), 1.35, 'saeule');
        col.addCircle(...W2(sd * 6.3, 39.5), 0.8, 'feuer'); col.addCircle(...W2(sd * 6.0, 45.0), 1.0, 'saeule');
      }
    } else for (const sd of [-1, 1]) col.addCircle(...W2(sd * 2.0 * p.sc, 12.85 * p.sc), 0.55 * p.sc, 'wand');   // Türpfosten
  };
  for (const p of pyrs) {
    walls(p);
    if (p === G) continue;
    const W2 = (lx, lz) => p.toW(lx, lz), hi = p.hi, sc = p.sc;
    // Feuerschalen am Eingang, Fackeln in der Halle (zwei hat das Modell schon an der rechten Wand und hinten links)
    for (const sd of [-1, 1]) { const [x, z] = W2(sd * (p.door / 2 + 1.9), p.S / 2 + 2.6); S('SG_Feuerschale', x, z, p.rot, 0.85, 0, 0.6, 'feuer'); light(x, 2.0, z, 'fire', 0.9); }
    // In der Gruft stehen an der linken Wand Regal und Siegeltür: die Fackeln hängen dort daneben
    for (const sd of [-1, 1]) { inP(p, 'SZ_Schlangenfackel', sd * (p.door / 2 + 1.0), hi - 0.7, 0, 1, 0.3); const [x, z] = W2(sd * (p.door / 2 + 1.0), hi - 0.7); light(x, 2.2, z, 'fire', 0.7, { pyr: p.id }); }   // Schlangenfackeln (Sonnenfeuer) innen am Eingang
    // Halle und Einrichtung nach der Art des Baus (pyramidenbau.js); hier nur, was zum Spielablauf gehört
    richtePyramide(L, p, { inP, onWall, light }, pyrs.indexOf(p) - 1);
    if (p.kind === 'relikt') {
      // Sonnenstein auf dem Altar genau unter der Spitze (dort schießt der Lichtstrahl hinaus); wer ihn berührt, weckt die Wächter der Gruft
      L.relics.push({ id: 'sonne' + L.relics.length, x: p.x, z: p.z, pyr: p.id, r: 5.5 }); inP(p, 'SG_Sonnenstein', 0, 0, 0, 1, 1.35);
      for (const sd of [-1, 1]) inP(p, 'SG_Weihrauch', sd * 1.9, -1.2, 0, 1, 0.3);
      camp('l4_' + p.id, ...W2(0, hi * 0.52), L.relics.length === 3 ? ['sandgolem'] : ['mumie', 'mumie'], { wake: 18, tight: 1.5 });
    } else if (p.kind === 'schatz') {
      chest('c_' + p.id, ...W2(0, -hi + 1.4), p.rot);
      for (const sd of [-1, 1]) inP(p, 'SG_Schatzhaufen', sd * 3.3, -hi + 1.3, sd * 0.4, 1, 1.0);
      inP(p, 'SG_Schluessel', 3.3, -hi + 1.25, 0.3, 1, 0, { dy: 0.12 });   // steckt im Goldhaufen
      camp('l4_' + p.id, ...W2(0, hi * 0.3), ['mumie', 'sandskorpion'], { wake: 16, tight: 1.6 });
    } else if (p.kind === 'gruft') {
      // Grabkammer mit Zwischenwand und Grabtor: der Weg führt durch das Tor zur Truhe; vorn Särge und Speerfallen
      // Zwischenwand mit Lücke für das Grabtor (dessen Durchgang ist 3 m breit). Das Tor ist 6 m hoch: weiter außen stieße es durch die Schräge
      const wz = -hi * 0.15, gc = hi * 0.33, wall = [[-hi, wz], [gc - 2.3, wz]];
      col.addSeg(...W2(-hi, wz), ...W2(gc - 1.9, wz), 0.45, 'wand'); col.addSeg(...W2(gc + 1.9, wz), ...W2(hi, wz), 0.45, 'wand'); p.inner = [wall, [[gc + 2.3, wz], [hi, wz]]];
      inP(p, 'SG_Grabtor', gc, wz, 0, 1); chest('c_' + p.id, ...W2(-hi * 0.4, -hi + 1.3), p.rot);
      inP(p, 'SG_Schrein', -hi * 0.4 - 2.4, -hi + 0.8, 0, 1, 0.7); inP(p, 'SG_Totenbuch', -hi * 0.4 + 2.2, -hi + 0.8, 0, 1, 0.45);
      for (let i = 0; i < 2; i++) inP(p, 'SG_Sarkophag', -hi * 0.6 + i * 3.2, hi * 0.62, 0, 1, 0, { seg: [1.3, 0.7] });
      for (const [lx, lz] of [[gc, hi * 0.15], [-hi * 0.55, hi * 0.1]]) { inP(p, 'SG_Speerfalle', lx, lz, 0, 1, 0, { dy: 0.01 }); const [x, z] = W2(lx, lz); L.spears.push({ x, z, r: 1.1 }); }
      for (const [lx, lz] of [[-hi * 0.8, -hi * 0.35], [-hi * 0.12, hi * 0.22]]) inP(p, 'SG_Knochen', lx, lz, r() * 6, 1);
      camp('l4_' + p.id, ...W2(hi * 0.3, hi * 0.3), ['mumie', 'mumie', 'grabgeist'], { wake: 16, tight: 1.6 });
    }
  }
  // Große Pyramide: Tor (öffnet sich nach drei Sonnensteinen), Gang mit Pfeilwänden, Halle mit Säulenring, Thron und Truhe.
  // Die Halle ist hohl wie die Pyramide (Decke = Schräge): hohe Figuren stehen weiter innen, an den Wänden nur Flaches.
  { const W2 = (lx, lz) => G.toW(lx, lz), hi = G.hi;
    L.gateCol = col.addSeg(...W2(-G.door / 2 - 0.3, G.S / 2 - 0.2), ...W2(G.door / 2 + 0.3, G.S / 2 - 0.2), 0.5, 'tor');
    G.gate = { x: W2(0, G.S / 2 + 2)[0], z: W2(0, G.S / 2 + 2)[1] };
    for (let i = 0; i < 3; i++) { const [x, z] = W2(0, hi + 1.0 + i * 1.6); L.plates.push({ id: 'pfeil' + i, x, z, r: 0.9, side: i % 2 ? 1 : -1 }); S('SG_Druckplatte', x, z, G.rot, 0.9, 0.08); }
    for (const sd of [-1, 1]) inP(G, 'SG_Pfeilfalle', sd * 2.45, hi + 2.6, -sd * Math.PI / 2, 1, 0, { dy: 0.08, room: null });
    sonnentempel(L, G, { light, col });   // Halle: Grundriss, Einrichtung und Hindernisse in arenaplan.js
    // Sonnenportal: steigt nach dem Sieg zwischen den Säulen vor dem Koloss des Thot aus dem Boden
    { const [x, z] = W2(-15.6, 15.6), w = Math.PI * 0.75; G.portal = { x, z, rot: G.rot + w }; G.portal.pfosten = [-1, 1].map(sd => col.addCircle(...W2(-15.6 + sd * 2.2 * Math.cos(w), 15.6 - sd * 2.2 * Math.sin(w)), 0.7, 'saeule')); for (const c of G.portal.pfosten) c.off = true; }   // halten erst auf, wenn das Portal aus dem Boden steigt (world4.js)
    // Vorplatz: Riesensäulen und Kolosse aus der alten Halle säumen den Prozessionsweg
    for (const sd of [-1, 1]) { const st = (n, lx, lz, rot, s, cr, o) => S(n, ...W2(lx, lz), G.rot + rot, s, 0, cr, 'saeule', o); st('SG_Kolossstatue', sd * 15.5, 34.6, 0, 1, 0, { seg: [3.4, 2.2] }); st(sd < 0 ? 'SG_Anubis' : 'SG_Horus', sd * 10.6, 41.0, -sd * 0.5, 1, 0.85); st('SG_Hallensaeule', sd * 12.4, 46.6, 0, 0.8, 1.2); }
    S('SG_Sonnenbarke', ...W2(19.4, 41.6), G.rot + 1.25, 1, 0, 0, 'saeule', { seg: [2.7, 0.7] });
    for (const sd of [-1, 1]) { const [x, z] = W2(sd * 6.3, 39.5); light(x, 2.4, z, 'fire', 1.2); }
  }

  // ---------------------------------------------------------------- Oasenstadt um den See: Häuser, Palast, Mauern, Straße (bauplan4.js)
  L.bauten = []; L.stadtfeuer = []; L.stadtfrei = []; L.stadtfuss = []; let palmen = 0;
  L.pflaster = (x, z) => { const [u, v] = C.uv(x, z); return Math.abs(u - STADT.weg) < 3.4 && Math.abs(v) < 39.8 || Math.hypot(u - 15.2, v + 1) < 4.8 || Math.abs(v + 2.7) < 1.8 && u > 14 && u < 31.2 || Math.abs(u + 13.4) < 1.8 && Math.abs(v) < 4.8; };
  const bauer = (C, mehr = {}) => ({ C, circle: (x, z, q) => col.addCircle(x, z, q, 'wand'), seg: (ax, az, bx, bz, q) => col.addSeg(ax, az, bx, bz, q, 'wand'),
    fuss: (x, z, rot, hx, hz) => { F.add(F.rect(x, z, hx, hz, rot), 'stadt'); L.stadtfuss.push({ x, z, rot, hx, hz }); const laengs = hx > hz, n = Math.max(1, Math.round(Math.max(hx, hz) / Math.min(hx, hz))), q = Math.min(hx, hz) * 1.25, l = Math.abs(hx - hz); for (let i = 0; i < n; i++) { const t = n > 1 ? (i / (n - 1) * 2 - 1) * l : 0, a = laengs ? t : 0, b = laengs ? 0 : t; L.stadtfrei.push({ x: x + a * Math.cos(rot) + b * Math.sin(rot), z: z - a * Math.sin(rot) + b * Math.cos(rot), r: q }); } },
    setz: (n, x, z, rot, o = {}) => { if (/PalmeA$/.test(n)) return void S(palmen++ % 3 ? 'SG_PalmeGross' : 'SG_PalmeKlein', x, z, rot, o.s, -0.05); if (/PalmeB$/.test(n)) return void S('SG_Palmengruppe', x, z, rot, o.s, -0.05, 1.3, 'tree'); L.bauten.push({ n, x, z, rot, s: o.s || 1, y: /Laterne/.test(n) ? hoehe(x, z, true) - 0.04 : C.y + (o.tief || 0), flach: o.flach }); }, licht: (x, z, y, c, k = 1, o = {}) => light(x, C.y + y, z, c, k, { abs: 1, stadt: 1, ...o }),
    feuer: (x, z, y, b, h) => { L.stadtfeuer.push({ x, z, y: C.y + y, b, h }); light(x, C.y + y + h * 0.4, z, 'fire', 1.1, { abs: 1, stadt: 1, glanz: 0.7 }); }, truhe: chest, lager: camp, brunnen: (x, z) => { (L.brunnen ||= []).push({ x, z, y: C.y }); }, ...mehr });
  stadt(bauer(C, {
    rad: (P) => { const [x, z] = P(0, 0); L.schoepfrad = { x, z, rot: P.rot, y: C.y + 2.65 }; }, fall: (P) => { L.wasserturm = { x: P(0, 0)[0], z: P(0, 0)[1], P: [P(0, 1.55), P(0, 2.6)], rot: P.rot }; }, tauben: (x, z) => { L.tauben = { x, z }; }, boot: ([x, z]) => { L.boot = { x, z }; } }));
  for (let v = -39; v <= 39; v += 3) { const [x, z] = C.W(STADT.weg, v); L.stadtfrei.push({ x, z, r: 3.6 }); } { const [x, z] = C.W(15.2, -1); L.stadtfrei.push({ x, z, r: 5 }); }
  S('SG_Brunnen', ...C.W(-9.6, 27.4), C.blick(0.4), 1, 0, 0.9); S('SG_Handkarren', ...C.W(6.8, 13.9), C.blick(2.2), 1, 0, 0.9);

  baueOrte4({ L, q: makeRng((L.seed ^ 0x6d13) >>> 0), S, K: bauer, light, chest, camp });
  ankunft4({ L, q: makeRng((L.seed ^ 0x2b9d) >>> 0), S, K: bauer, light, chest, camp });

  // ---------------------------------------------------------------- Orte im Sand (alle neun; wer keinen Platz findet, rückt enger)
  const POOL = ['saeulenhalle', 'karawane', 'sphinx', 'baustelle', 'gerippe', 'treibsand', 'obelisken', 'kristalle'];
  const RAD = { karawane: 13, obelisken: 9, saeulenhalle: 13, gerippe: 11, kristalle: 9, treibsand: 10, sphinx: 11, baustelle: 11 };
  const EBEN = { karawane: 13, obelisken: 9, saeulenhalle: 16, gerippe: 11.5, kristalle: 9.5, treibsand: 10.5, sphinx: 13, baustelle: 12.5 };   // so weit ist der Sand unter dem Ort eben
  for (const k of POOL) {
    const abseits = () => { for (let i = 0; i < 30; i++) { const p = area(); if (pathDist(p.x, p.z) > RAD[k] * 0.75) return p; } return area(); };   // möglichst neben den Wegen
    const area = () => ({ x: rnd(-WALK4 + 16, WALK4 - 16), z: rnd(-WALK4 + 40, WALK4 - 16) });
    const p = k === 'karawane' ? KARAWANE : spot(RAD[k], abseits) || spot(RAD[k], area) || spot(RAD[k] * 0.85, area, 3) || spot(RAD[k] * 0.7, area, 1); if (!p) continue;
    const o = frame({ k, x: p.x, z: p.z, r: RAD[k], rot: k === 'karawane' ? C.blick(Math.PI / 2) : r() * 6.283 }); L.pois.push(o); sites.push(o); flats.push({ x: o.x, z: o.z, r: EBEN[k], b: 6, y: 0.4 });
    const W2 = (lx, lz) => o.toW(lx, lz), at = (n, lx, lz, lrot = 0, s = 1, cr = 0, op = {}) => { const [x, z] = W2(lx, lz); return S(n, x, z, o.rot + lrot, s, op.dy || 0, cr, op.tag || 'ding', op); };
    if (k === 'karawane') {
      // Rastplatz einer Karawane: Zelte, Lagerfeuer (wärmt und heilt), Kamele, Händler, Ladung
      at('SG_Zelt', -7.8, -1.6, 1.0, 1, 0, { seg: [1.9, 1.4] }); at('SG_Zelt', 7.6, -2.6, -1.0, 1, 0, { seg: [1.9, 1.4] });
      { const [x, z] = W2(0, -7.6); L.bauten.push({ n: 'B4_Zelt', x, z, rot: o.rot, s: 1, y: 0.4 }); F.add(F.rect(x, z, 3.3, 3.3, o.rot), 'zelt'); L.stadtfrei.push({ x, z, r: 4.2 }); const E = Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * 6.2832; return W2(Math.sin(a) * 3.45, -7.6 + Math.cos(a) * 3.45); }); for (let i = 0; i < 7; i++) col.addSeg(...E[i], ...E[i + 1], 0.15, 'wand'); light(...(([a, b]) => [a, C.y + 2.6, b])(W2(0, -6.6)), 'lamp', 1.2, { abs: 1, stadt: 1, glanz: 0.3 }); }
      L.fires.push({ x: o.x, z: o.z, r: 3.6 }); at('SG_Lagerfeuer', 0, 0, 0, 1, 0.7, { tag: 'feuer' }); light(o.x, 1.0, o.z, 'fire', 1.6, { fire: 1 });
      at('SG_Teppich', 0, 2.6, Math.PI, 1); at('SG_Kamel', -6.4, 4.0, 1.2, 1, 0, { seg: [0.2, 0.9] }); at('SG_Kamel', 7.0, 3.4, -1.6, 1, 0, { seg: [0.2, 0.9] });
      at('SG_Marktstand', 6.6, -7.6, -0.5, 1, 0, { seg: [0.9, 0.6] }); at('SG_Kisten', -10.4, 2.0, 1.4, 1, 0, { seg: [1.2, 0.6] }); at('SG_Amphoren', 9.8, 0.6, 0, 1, 0.9);
      at('SG_Handkarren', -5.4, 7.4, 0.7, 1, 0.9); at('SZ_Sonnenuhr', -6.4, -6.4, 0, 1, 0.8); for (const sd of [-1, 1]) { at('SZ_Lotuslaterne', sd * 2.4, -3.0, 0, 1, 0.5); const [x, z] = W2(sd * 2.4, -3.0); light(x, 1.0, z, 'lamp', 0.6, { glanz: 0.4 }); } for (const sd of [-1, 1]) { at('SG_Laterne', sd * 3.0, 5.4, sd > 0 ? Math.PI : 0, 1, 0.25); const [x, z] = W2(sd * 2.41, 5.4); light(x, 2.23, z, 'lamp', 0.7); }
      chest('c_karawane', ...W2(0, -9.3), o.rot);
      camp('l4_karawane', ...W2(0, 9), ['schakal', 'schakal', 'schakal'], { wake: 22 });
    } else if (k === 'obelisken') {
      // Obeliskenkreis um ein leuchtendes Bodenmosaik
      for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 - o.rot, x = o.x + Math.cos(a) * 6, z = o.z + Math.sin(a) * 6; S('SG_Obelisk', x, z, -a, 1 + r() * 0.2, -0.05, 1.0, 'saeule'); light(x, 8.6, z, 'rune', 0.5); }
      at('SG_Sonnenkreis', 0, 0, 0, 1, 0, { dy: 0.04 }); chest('c_obelisk', ...W2(0, 0.2), r() * 6); at('SZ_Sonnenuhr', 3.3, -3.3, 0.8, 1, 0.8);
      camp('l4_obelisk', o.x, o.z, ['grabgeist', 'grabgeist', 'wuestenkobra'], { wake: 18 });
    } else if (k === 'saeulenhalle') {
      // Tempel: Pylon mit geflügelter Sonne am Eingang, zwei Säulengänge, Tempelwand mit Treppe und Relief, gestürzte Säulen
      at('SG_Pylon', 0, 10.5, 0, 1); for (const sd of [-1, 1]) col.addSeg(...W2(sd * 3.3, 10.5), ...W2(sd * 5.3, 10.5), 1.8, 'wand');   // nur die Türme, der Durchgang bleibt frei
      at('SG_Sonnenscheibe', 0, 12.4, 0, 0.9, 0, { dy: 6.4 });
      for (const sd of [-1, 1]) at('SG_Kolonnade', sd * 4.9, 0, Math.PI / 2, 1, 0, { seg: [5.8, 0.9] });
      at('SG_Tempelwand', 0, -10.5, 0, 1, 0, { seg: [4.0, 0.9] }); at('SG_Treppe', 0, -4.0, 0, 1); for (const lz of [-4.6, -8.2]) col.addSeg(...W2(-2.2, lz), ...W2(2.2, lz), 1.8, 'wand');   // Treppe zur Tempelwand (nicht begehbar)
      for (const [lx, lz] of [[-8.6, -4], [8.4, 4.4]]) { const e = at('SG_SaeuleBruch', lx, lz, (lx < 0 ? Math.PI : 0) + (r() - 0.5) * 0.6, 1, 0.9, { tag: 'saeule' }), c = Math.cos(e.rot), s = Math.sin(e.rot), W = (a, b) => [e.x + a * c + b * s, e.z - a * s + b * c]; col.addSeg(...W(1.1, 0.4), ...W(2.65, 1.65), 0.65, 'saeule').niedrig = 1; }   // auch das umgestürzte Stück hält auf
      for (const [lx, lz] of [[-8.6, 4], [8.6, -4]]) at('SG_Saeule', lx, lz, 0, 1.1, 0.9, { tag: 'saeule' });
      chest('c_tempel', ...W2(0, 1.5), o.rot); at('SZ_Schreiberpult', 2.6, -2.1, 0.3, 1, 0.7);
      for (const sd of [-1, 1]) { at('SZ_Glutbecken', sd * 2.6, 14.0, 0, 1, 1.0, { tag: 'feuer' }); const [x, z] = W2(sd * 2.6, 14.0); light(x, 2.5, z, 'fire', 1.1); }
      camp('l4_tempel', o.x, o.z, ['grabwaechter', 'mumie', 'mumie'], { wake: 18 });
    } else if (k === 'gerippe') {
      // Gerippe eines riesigen Sandwurms, halb im Sand
      { const g = at('SG_Riesengerippe', 0, 0, 0, 1, 0, { seg: [8.6, 1.4] }); col.addCircle(...W2(-8.8, -0.3), 1.6, 'knochen').of = g; }
      at('SG_Knochen', 4.6, 6.8, 1, 1); at('SG_Knochen', -5, -6.9, 2, 1); at('SG_Sandhaufen', 6.6, -7.0, 0, 1, 1.0);
      chest('c_gerippe', ...W2(1.5, 6.6), o.rot + 1);
      camp('l4_gerippe', ...W2(0, 8), ['sandskorpion', 'sandskorpion', 'schakal'], { wake: 18 });
    } else if (k === 'kristalle') {
      // Bernsteingrotte: leuchtende Kristalle, Glutpilze, Stalagmiten
      const wT = r() * 6, gasse = (x, z, s) => { const dx = x - o.x, dz = z - o.z; return dx * Math.sin(wT) + dz * Math.cos(wT) > 0 && Math.abs(dx * Math.cos(wT) - dz * Math.sin(wT)) < 1.2 + 0.6 * s; };   // vor der Truhe bleibt immer eine Gasse frei
      const rund = (n, i, a, d, da, dd, s, ...q) => { for (let k = 0; k < 30; k++) { const aa = a + (r() - 0.5) * da * (1 + k * 0.05), dk = d + (r() - 0.5) * dd, x = o.x + Math.cos(aa) * dk, z = o.z + Math.sin(aa) * dk; if (gasse(x, z, s)) continue; const e = put(0.12, n, x, z, r() * 6, s, ...q); if (e) return e; } return null; };   // nächster freier Platz im Kreis
      chest('c_kristall', o.x, o.z, wT); at('SG_Stalagmit', 8.2, 2, 0, 1.2, 1.1); at('SG_Stalagmit', -7.6, -3.5, 1, 1.0, 1.0);
      for (let i = 0; i < 9; i++) { const s = 0.9 + r() * 1.0, e = rund('SG_Bernstein', i, i * 2.4, 5.4, 1.2, 5.4, s, -0.05, 0.55 * s, 'kristall'); if (e && i % 3 === 0) light(e.x, 1.4 * s, e.z, 'crystal', 0.6); }
      for (let i = 0; i < 4; i++) rund('SZ_Wuestenrose', i, i * 1.57 + 0.8, 5.2, 0.8, 1.5, 1 + r() * 0.5, -0.05, 0.7);
      for (let i = 0; i < 4; i++) rund('SG_Glutpilze', i, i * 1.6, 7.5, 1, 1, 1 + r() * 0.5, 0, 0.4);
      camp('l4_kristall', o.x, o.z, ['sandskorpion', 'grabgeist'], { wake: 16 });
    } else if (k === 'treibsand') {
      // Treibsand: zieht hinab und bremst; Sandteufel wirbeln; mitten darin ein halb versunkener Schatz
      const a0 = r() * 6.283; for (let i = 0; i < 4; i++) { const rr = i ? 2.2 + r() : 3.2, a = a0 + i * 2.094 + (r() - 0.5) * 0.5, d = i ? 3.5 + rr + r() : 0; L.quick.push({ id: 'sand' + L.quick.length, x: o.x + Math.cos(a) * d, z: o.z + Math.sin(a) * d, r: rr, flach: 1 }); }
      at('SG_Sandwirbel', -7.5, -6, 0, 1); at('SG_Sandwirbel', 7.8, -5.5, 0, 0.8);
      chest('c_treibsand', ...W2(6.5, 6.5), r() * 6);
      camp('l4_treibsand', ...W2(-6, 6), ['sandskorpion', 'sandskorpion'], { wake: 16 });
    } else if (k === 'sphinx') {
      // Sphinx mit einer Allee aus Widdersphingen und zwei Feuerschalen davor
      at('SG_Sphinx', 0, -1.5, 0, 1, 0, { seg: [0.2, 3.1] }); col.addSeg(...W2(0, -4.9), ...W2(0, 1.0), 2.6, 'wand'); for (const sd of [-1, 1]) col.addSeg(...W2(sd * 1.7, 0), ...W2(sd * 1.7, 3.3), 0.95, 'wand');   // Rumpf und Pfoten: die Truhe davor muss frei stehen
      for (const sd of [-1, 1]) { for (const lz of [7.4, 11.0]) at('SG_Widdersphinx', sd * 3.6, lz, -sd * Math.PI / 2, 1, 1.3, { tag: 'saeule' }); at('SZ_Glutbecken', sd * 4.8, 4.4, 0, 1, 1.0, { tag: 'feuer' }); const [x, z] = W2(sd * 4.8, 4.4); light(x, 2.2, z, 'fire', 1.1); }
      chest('c_sphinx', ...W2(0, 6.2), o.rot);
      camp('l4_sphinx', ...W2(0, 12), ['grabwaechter', 'schakal'], { wake: 18 });
    } else if (k === 'baustelle') {
      // Verlassene Baustelle: Stufenpyramide mit Feuerbecken, behauene Blöcke, Geröll und Sand
      at('SG_Stufenpyramide', 0, -1, 0, 1); { const eck = (q) => [[-q, -q, q, -q], [-q, q, q, q], [-q, -q, -q, q], [q, -q, q, q]].map(([a, b, c2, d]) => [...W2(a, b - 1), ...W2(c2, d - 1), 0.4]), N = eck(6.62); eck(7.2).forEach((k, i) => { col.addSeg(...k, 'wand').statt = N[i]; }); }
      light(...(() => { const [x, z] = W2(0, -1); return [x, 10.25, z]; })(), 'fire', 1.2);
      at('SG_Steinbloecke', -9.8, 5.6, 0.6, 1, 0, { seg: [1.9, 0.9] }); at('SG_Steinbloecke', 9.8, 5.2, -0.9, 1, 0, { seg: [1.9, 0.9] });
      at('SG_Geroell', 4.4, 8.4, 0, 1, 1.2); at('SG_Sandhaufen', -4.8, 8.6, 0, 1, 1.0);
      chest('c_baustelle', ...W2(0, 8.2), o.rot);
      camp('l4_baustelle', ...W2(0, 9.5), ['mumie', 'sandskorpion', 'mumie'], { wake: 18 });
    }
  }
  // Grabtunnel in der Höhlenwand: behauener Eingang zwischen zwei Felswänden, davor eine Truhe
  { let best = null; for (let i = 0; i < 80 && !best; i++) { const a = rnd(0, 6.283), d = WALK4 - 3, x = Math.cos(a) * d, z = Math.sin(a) * d; if (sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + 14) && dist({ x, z }, L.start) > 30 && !inSquare(G, x, z, 14)) best = { x, z, a }; }
    if (best) { const rot = Math.atan2(-best.x, -best.z), o = frame({ k: 'grabtunnel', x: best.x, z: best.z, r: 8, rot }); L.pois.push(o); sites.push(o); flats.push({ x: o.x, z: o.z, r: 11, b: 6, y: 0.4 });
      const W2 = (lx, lz) => o.toW(lx, lz), at = (n, lx, lz, lrot = 0, s = 1, cr = 0, op = {}) => { const [x, z] = W2(lx, lz); return S(n, x, z, o.rot + lrot, s, op.dy || 0, cr, 'wand', op); };
      at('SG_Tunnel', 0, 0, 0, 1, 0, { seg: [4.0, 1.6] }); at('SG_Siegeltuer', 0, -2.8, 0, 0.78);   // die Siegeltür schließt den Gang ab, sonst endet er in einer schwarzen Fläche
      for (const sd of [-1, 1]) at('SG_Hoehlenwand', sd * 9.4, -1.2, -sd * 0.25, 1, 0, { seg: [5.0, 1.6] });
      for (const sd of [-1, 1]) { at('SZ_Schlangenfackel', sd * 2.6, 2.6, 0, 1.1, 0.35); const [x, z] = W2(sd * 2.6, 2.6); light(x, 2.6, z, 'fire', 1.0); }
      chest('c_tunnel', ...W2(0, 6), o.rot); camp('l4_tunnel', ...W2(0, 8), ['grabgeist', 'mumie'], { wake: 16 }); } }

  // ---------------------------------------------------------------- Oase: Wasser heilt, Palmen, Papyrus, Lotus, Brunnen
  L.springs.push({ x: oasis.x, z: oasis.z, r: oasis.r - 1.2 });
  L.palms = []; const ufer = (x, z) => Math.hypot(x - oasis.x, z - oasis.z) > oasis.r + 1.6 && !L.pflaster(x, z) && !L.pflaster(x + 0.7, z) && !L.pflaster(x - 0.7, z) && !L.pflaster(x, z + 0.7) && !L.pflaster(x, z - 0.7);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.4, d = oasis.r + 1.3, x = oasis.x + Math.cos(a) * d, z = oasis.z + Math.sin(a) * d; if (L.pflaster(x, z) || !put(0.2, 'SZ_Lotuslaterne', x, z, r() * 6, 0.9, -0.05, 0.45)) continue; light(x, 0.9, z, 'lamp', 0.55, { glanz: 0.4 }); }   // Lotuslaternen (Sonnenfeuer)
  { const kinds = ['SG_PalmeKlein', 'SG_PalmeGross', 'SG_PalmeKlein', 'SG_Palmengruppe', 'SG_PalmeKlein', 'SG_PalmeGross', 'SG_PalmeKlein', 'SG_PalmeKlein'];
    kinds.forEach((n, i) => { const a = i / kinds.length * 6.283 + r() * 0.3, d = oasis.r + 1.9 + r() * 2.4, e = { n, x: oasis.x + Math.cos(a) * d, z: oasis.z + Math.sin(a) * d, rot: r() * 6.283, s: 0.9 + r() * 0.3 }; if (!F.fit(e, 4, 0.5, ufer) || !ufer(e.x, e.z)) return; L.palms.push({ x: e.x, z: e.z }); S(n, e.x, e.z, e.rot, e.s, -0.05, n === 'SG_Palmengruppe' ? 1.4 : 0.4, 'tree'); }); }
  for (let i = 0, k = 0; i < 80 && k < 9; i++) { const a = r() * 6.283, d = oasis.r + 0.2 + r() * 0.9; if (!L.pflaster(oasis.x + Math.cos(a) * d, oasis.z + Math.sin(a) * d) && put(0.05, 'SG_Papyrus', oasis.x + Math.cos(a) * d, oasis.z + Math.sin(a) * d, r() * 6, 0.9 + r() * 0.4, -0.1)) k++; }
  // Ein zweiter, kleiner Teich mit Steinrand (heilt auch) und Lotusbecken draußen vor der Mauer
  { const pool = (n, s, cr, q) => { for (let i = 0; i < 400; i++) { const a = r() * 6.283, d = rnd(44, 110), x = oasis.x + Math.cos(a) * d, z = oasis.z + Math.sin(a) * d; if (inStadt(x, z, 5) || Math.hypot(x, z) > WALK4 - 8 || F.hit(F.of(n, x, z, -a, s), 0.4) || pathDist(x, z) < 5 || pyrs.some(p => inSquare(p, x, z, 5)) || sites.some(k => Math.hypot(k.x - x, k.z - z) < k.r + q)) continue; pad(x, z, q); sites.push({ x, z, r: q + 1 }); S(n, x, z, -a, s, 0, cr); return [x, z]; } return null; };
    const pp = pool('SG_Oase', 1, 0, 4); if (pp) L.springs.push({ x: pp[0], z: pp[1], r: 2.6 }); pool('SG_Lotus', 1, 0.8, 1.4); pool('SG_Lotus', 0.9, 0.7, 1.4); }
  // Treibsand auch draußen in den Dünen (abseits der Wege)
  for (let i = 0; i < 500 && L.quick.length < 14; i++) { const x = rnd(-145, 145), z = rnd(-70, 140), rr = rnd(2, 3.4); if (!free(x, z, rr + 2) || pathDist(x, z) < rr + 4 || L.quick.some(q => Math.hypot(q.x - x, q.z - z) < q.r + rr + 6)) continue; L.quick.push({ id: 'sand' + L.quick.length, x, z, r: rr }); }
  for (const q of L.quick) if (!q.flach) pad(q.x, q.z, q.r + 0.6);
  for (const q of L.quick) S('SG_Treibsand', q.x, q.z, r() * 6, q.r / 2.5, -0.02);

  // Am Hauptweg: Feuerschalen und Messinglaternen im Wechsel, vor der großen Pyramide eine Allee aus Widdersphingen
  L.lanterns = [];
  for (let i = 0; i < main.length - 2; i++) { const [ax, az] = main[i], [bx, bz] = main[i + 1], len = Math.hypot(bx - ax, bz - az); for (let t = i ? 4 : 12; t < len - 6; t += 19 + r() * 6) { const ux = (bx - ax) / len, uz = (bz - az) / len, sd = L.lanterns.length % 2 ? 1 : -1, x = ax + ux * t - uz * 3.0 * sd, z = az + uz * t + ux * 3.0 * sd; if (inStadt(x, z, 1) || L.quick.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1.5) || pyrs.some(p => inSquare(p, x, z, 2))) continue; const lamp = L.lanterns.length % 2; if (!put(0.3, lamp ? 'SG_Laterne' : 'SG_Feuerschale', x, z, Math.atan2(ux, uz), lamp ? 1 : 0.85, 0, lamp ? 0.25 : 0.6, 'lantern')) continue; pad(x, z, 1); L.lanterns.push({ x, z }); light(x + (lamp ? uz * 0.59 : 0), lamp ? 2.23 : 1.9, z - (lamp ? ux * 0.59 : 0), lamp ? 'lamp' : 'fire', 0.8); } }
  { const [ax, az] = main[M2i + 1], [bx, bz] = main[M2i + 2], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, yaw = Math.atan2(ux, uz);
    for (let t = len - 4, k = 0; t > Math.max(6, len - 40) && k < 8; t -= 7, k += 2) for (const sd of [-1, 1]) { const x = ax + ux * t - uz * 4.2 * sd, z = az + uz * t + ux * 4.2 * sd; if (inSquare(G, x, z, 1) || pyrs.some(p => p !== G && inSquare(p, x, z, 2.5)) || L.quick.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 2)) continue; if (put(0.3, 'SG_Widdersphinx', x, z, yaw - sd * Math.PI / 2, 1, 0, 0, 'saeule', { seg: [0.3, 1.0] })) pad(x, z, 2); } }

  // ---------------------------------------------------------------- Höhle: Felssäulen bis zur Decke, Felsen, Tropfsteine, Sand
  const clear = (x, z, pad) => pathDist(x, z) > 2.8 + pad && !L.grotte.weg(x, z, Math.max(0, pad)) && !pyrs.some(p => inSquare(p, x, z, 6 + pad)) && !inStadt(x, z, 1.5 + pad) && Math.hypot(x - L.start.x, z - L.start.z) > 8 + pad && sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + pad) && !L.quick.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1 + pad);
  const scatter = (n, pad, rmin, rmax, fn) => { for (let i = 0, k = 0; i < n * 40 && k < n; i++) { const a = r() * 6.283, d = rmin + Math.sqrt(r()) * (rmax - rmin), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, pad)) continue; if (fn(x, z, k) !== false) k++; } };
  const SAEULENFUSS = [[0, 0, 4.3], [14, 5.2, 1.4], [66, 5.5, 1.5], [120, 5.9, 1.4], [187, 5.2, 1.4], [241, 5.8, 1.4]];   // Umriss am Boden: Kern und fünf Ausläufer (Winkel in Grad, Abstand, Halbmesser)
  L.columns = [];   // gewaltige Felssäulen vom Boden bis zur Decke (SG_Felssaeule, in der Höhe gestreckt)
  for (let i = 0, n = 0; i < 1200 && n < 13; i++) { const a = r() * 6.283, d = rnd(60, WALK4 - 8), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 8) || L.columns.some(c => Math.hypot(c.x - x, c.z - z) < 40)) continue; const rr = rnd(4.5, 7), y = lowAt(x, z, rr * 0.9) - 0.4, w = r() * 6.283; const fs = put(0.5, 'SG_Felssaeule', x, z, w, rr / 6.4, 0, 0, 'fels', { y, sy: (ceilY(x, z) + 2 - y) / 32.6 / (rr / 6.4) }); if (!fs) continue; L.columns.push({ x, z, r: rr }); for (const [g, d2, q] of SAEULENFUSS) { const e = g * Math.PI / 180, lx = Math.cos(e) * d2, lz = Math.sin(e) * d2, k = rr / 6.4; col.addCircle(x + (lx * Math.cos(w) + lz * Math.sin(w)) * k, z + (lz * Math.cos(w) - lx * Math.sin(w)) * k, q * k, 'fels').of = fs; } n++; }
  // Felswände an der Höhlengrenze (zur Mitte gewandt)
  for (const [zahl, weg, s0, s1, tief] of [[26, 3, 1.5, 2.0, -0.7], [30, 11, 2.2, 3.0, -1.6]]) for (let i = 0; i < zahl; i++) { const a = (i + (zahl > 26 ? 0.5 : 0)) / zahl * 6.283 + r() * 0.12, d = WALK4 + weg, x = Math.cos(a) * d, z = Math.sin(a) * d; if (L.pois.some(o => o.k === 'grabtunnel' && Math.hypot(o.x - x, o.z - z) < 24) || Math.hypot(x - L.start.x, z - L.start.z) < 20 || L.grotte.weg(x, z, 6.5)) continue; put(0.3, 'SG_Hoehlenwand', x, z, Math.atan2(-x, -z) + (r() - 0.5) * 0.5, s0 + r() * (s1 - s0), tief); }   // zwei Reihen: unten kleinere Bänke, darüber hohe Felsen
  // Fundstücke am Wegrand (weite4.js), in jeder Karte andere
  L.funde = []; for (const [n, s, cr, l] of qw.shuffle([...FUNDE4]).slice(0, 15)) for (let i = 0; i < 90; i++) { const a = qw() * 6.283, d = 26 + Math.sqrt(qw()) * (WALK4 - 34), x = Math.cos(a) * d, z = Math.sin(a) * d, w = pathDist(x, z); if (w < cr + 2.2 || w > cr + 13 || !clear(x, z, cr) || L.funde.some(q => Math.hypot(q.x - x, q.z - z) < 24)) continue; let nah = segs[0], nd = 1e9; for (const g of segs) { const e = seg(x, z, ...g)[0]; if (e < nd) { nd = e; nah = g; } } const t = seg(x, z, ...nah)[1], rot = Math.atan2(nah[0] + (nah[2] - nah[0]) * t - x, nah[1] + (nah[3] - nah[1]) * t - z); if (!put(0.6, 'SG_' + n, x, z, rot, s, -0.04, cr, 'saeule')) continue; pad(x, z, cr + 0.6, 3); L.funde.push({ x, z }); sites.push({ x, z, r: cr + 1.4 }); if (l) light(x, l[0] * s, z, l[1], l[2], { glanz: 0.5 }); if (L.funde.length % 5 === 0) chest('c_fund' + L.funde.length, x + Math.sin(rot) * (cr + 1.3), z + Math.cos(rot) * (cr + 1.3), rot); break; }
  // Streuung: Großes zuerst, jedes Stück nur auf freiem Platz
  L.rocks = []; const rot = () => r() * 6.283;
  scatter(6, 6.0, 40, WALK4 - 6, (x, z) => { const w = rot(), s = 1 + r() * 0.3, fuss = (sd) => heightAt(x + Math.cos(w) * 4.4 * s * sd, z - Math.sin(w) * 4.4 * s * sd); if (Math.abs(fuss(1) - fuss(-1)) > 0.8 || Math.abs(fuss(1) - heightAt(x, z)) > 0.6) return false; const fb = put(0.6, 'SG_Felsbogen', x, z, w, s, -0.2, 0, 'rock'); if (!fb) return false; for (const sd of [-1, 1]) col.addCircle(x + Math.cos(w) * 4.4 * s * sd, z - Math.sin(w) * 4.4 * s * sd, 1.3 * s, 'rock').of = fb; });
  // Sandfälle aus Spalten der Decke und Lichtschächte (bis an die Decke gestreckt)
  scatter(9, 2.4, 30, WALK4 - 8, (x, z) => { const s = 1.1, y = lowAt(x, z, 1.8) - 0.05; return !!put(0.4, 'SG_Sandfall', x, z, rot(), s, 0, 1.6, 'rock', { y, sy: (ceilY(x, z) - y + 0.8) / 12.8 / s }); });
  scatter(VAR.id === 'sonnengrotte' ? 11 : 6, 1.0, 15, WALK4 - 14, (x, z) => { const s = 1.2, y = lowAt(x, z, 1.6); if (F.hit(F.rect(x, z, 2.1, 2.1), 0.3)) return false; F.add(F.rect(x, z, 1.4, 1.4), 'licht'); S('SG_Lichtschacht', x, z, rot(), s, 0, 0, 'ding', { y, sy: (ceilY(x, z) - y + 0.8) / 14.25 / s }); });
  scatter(16, 3.0, 40, WALK4 - 6, (x, z) => !!put(0.2, 'SG_Duene', x, z, rot(), 1 + r() * 0.4, -0.3, 0, 'rock', { seg: [4.2, 1.5] }));
  scatter(48, 2.0, 0, WALK4 - 2, (x, z) => { const s = 0.7 + r() * 0.7; if (!put(0.2, 'SG_FelsGross', x, z, rot(), s, -0.15, 1.9 * s, 'rock')) return false; L.rocks.push({ x, z }); });
  scatter(13, 2.0, 30, WALK4 - 4, (x, z) => !!put(0.2, 'SG_Felsnadel', x, z, rot(), 0.9 + r() * 0.6, -0.1, 1.1, 'rock'));
  scatter(22, 1.4, 20, WALK4 - 4, (x, z) => !!put(0.2, 'SG_Stalagmit', x, z, rot(), 0.9 + r() * 0.8, -0.05, 1.0, 'rock'));
  scatter(15, 1.6, 20, WALK4 - 3, (x, z) => !!put(0.2, 'SG_Geroell', x, z, rot(), 0.9 + r() * 0.5, -0.05, 1.2, 'rock'));
  scatter(12, 1.4, 20, WALK4 - 4, (x, z) => !!put(0.2, 'SG_Sandhaufen', x, z, rot(), 0.9 + r() * 0.4, -0.1, 1.1, 'rock'));
  scatter(66, 1.0, 0, WALK4 - 2, (x, z) => { const s = 0.7 + r() * 0.8; return !!put(0.15, 'SG_FelsKlein', x, z, rot(), s, -0.05, 0.75 * s, 'rock'); });
  scatter(5, 1.0, 20, WALK4 - 10, (x, z) => !!put(0.2, 'SG_Sandwirbel', x, z, 0, 0.8 + r() * 0.4, 0));
  scatter(22, 1.0, 10, WALK4 - 4, (x, z) => !!put(0.15, 'SZ_Wuestenrose', x, z, rot(), 0.8 + r() * 0.6, -0.05, 0.6, 'rock'));
  scatter(26, 0.6, 40, WALK4 - 2, (x, z) => !!put(0.1, 'SG_Glutpilze', x, z, rot(), 0.9 + r() * 0.7, 0, 0.35));
  // Tropfsteine hängen von der Decke (Ursprung oben)
  { const zapfen = []; for (let i = 0; i < 800 && zapfen.length < 86; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK4 + 4), x = Math.cos(a) * d, z = Math.sin(a) * d, s = 1.2 + r() * 1.4;
      if (zapfen.some(q => Math.hypot(q[0] - x, q[1] - z) < 4.5) || L.columns.some(c => Math.hypot(c.x - x, c.z - z) < c.r * 1.3 + 2.5) || L.statics.some(q => q.sy && Math.hypot(q.x - x, q.z - z) < 5)) continue;
      zapfen.push([x, z]); S('SG_Tropfstein', x, z, r() * 6.283, s, 0, 0, 'ding', { y: Math.min(ceilY(x, z), ceilY(x + s, z), ceilY(x - s, z), ceilY(x, z + s), ceilY(x, z - s)) + 0.25 }); } L.zapfen = zapfen; }
  // Kleinzeug: Dornbüsche, Knochen mit Skarabäen, Kiesel
  L.small = [];
  scatter(130, -0.4, 0, WALK4 - 2, (x, z) => !!put(0.1, 'SG_Wuestenbusch', x, z, rot(), 0.7 + r() * 0.6, -0.02, 0, 'ding', { deko: 1 }));
  scatter(40, -0.2, 0, WALK4 - 2, (x, z) => !!put(0.1, 'SG_Knochen', x, z, rot(), 0.6 + r() * 0.5, -0.02, 0, 'ding', { deko: 1 }));
  scatter(56, -0.4, 0, WALK4 - 2, (x, z) => { if (F.at(x, z, 0.3)) return false; L.small.push({ n: 'SG_Kiesel', x, z, rot: r() * 6.283, s: 0.42 + r() * 0.42 }); });

  // ---------------------------------------------------------------- Gegner, Tiere, Truhen am Weg
  for (const q of L.relics) { const p = pyrs.find(y => y.id === q.pyr); q.rot = p.rot; q.um = { r: p.S * 0.8, h: p.H * 1.25 }; }   // um: Kartenzeichen liegt um die Pyramide (wegmale.js)
  camp('l4_weg2', ...C.W(STADT.weg, -26), ['grabwaechter', 'wuestenkobra'], { wake: 14 });
  camp('l4_tor', gfx, gfz + 2, ['grabwaechter', 'grabgeist', 'grabwaechter'], { wake: 30 });
  // Hinterhalte: Skorpione brechen aus dem Sand, Mumien steigen auf
  for (let i = 0; i < 200 && L.ambush.length < 6; i++) { const sg = pick(segs), t = r(), x = sg[0] + (sg[2] - sg[0]) * t, z = sg[1] + (sg[3] - sg[1]) * t; if (dist({ x, z }, L.start) < 40 || dist({ x, z }, G) < G.S + 10 || L.ambush.some(q => Math.hypot(q.x - x, q.z - z) < 40) || sites.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 8)) continue;
    L.ambush.push({ id: 'amb' + L.ambush.length, x, z, r: 7, mobs: r() < 0.6 ? ['sandskorpion', 'sandskorpion', 'schakal'] : ['mumie', 'mumie', 'grabgeist'] }); }
  for (let i = 0, n = 0; i < 300 && n < 11; i++) { const a = r() * 6.283, d = rnd(15, WALK4 - 10), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 3)) continue; L.critters.push({ k: 'fennek', x, z }); n++; }

  // Wegränder beleben (weite4.js, eigener Würfel): nicht in Orten, Lagern, Stadt, Wasser oder Treibsand
  { const lager = [...L.camps, ...L.ambush, ...L.chests].map(c => [c.x, c.z]), leer = (x, z, d) => Math.hypot(x, z) < WALK4 - 3 && !pyrs.some(p => inSquare(p, x, z, 2 + d)) && !inStadt(x, z, 1 + d) && !L.pflaster(x, z) && Math.hypot(x - oasis.x, z - oasis.z) > oasis.r + 2 + d && !L.quick.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1.2 + d) && !L.springs.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1 + d);
    wegrand4({ L, S, light, r: makeRng((seed ^ 0x51c7) >>> 0), ok: (n, x, z, rot, s) => { const f = F.of(n, x, z, rot, s); return leer(x, z, 0) && pathDist(x, z) > 2.2 && !F.hit(f, 0.35) && lager.every(q => Math.hypot(q[0] - x, q[1] - z) > 3.4) && Math.hypot(heightAt(x + 0.8, z) - heightAt(x - 0.8, z), heightAt(x, z + 0.8) - heightAt(x, z - 0.8)) < 0.8; },
      weg: (x, z) => leer(x, z, 0.5) && Math.hypot(x - L.start.x, z - L.start.z) > 26 && sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + 1) }); }

  // ---------------------------------------------------------------- Jeder Baustein mindestens einmal: was fehlt, kommt an den Rand
  const have = new Set(L.statics.map(s => s.n));
  for (const n of SG_ALL) { if (SG_LIVE.has(n) || SG_KAMMER.has(n) || !FOOT4['SG_' + n] || have.has('SG_' + n)) continue;
    for (let i = 0; i < 200; i++) { const a = r() * 6.283, d = rnd(WALK4 - 26, WALK4 - 6), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 3) || !put(0.3, 'SG_' + n, x, z, Math.atan2(-x, -z), 1, 0, 1.2, 'ding')) continue; pad(x, z, 2.5); sites.push({ x, z, r: 4 }); break; } }
  L.statics = L.statics.filter(o => o.y != null || !L.grotte.weg(o.x, o.z)); L.small = L.small.filter(o => !L.grotte.weg(o.x, o.z));
  L.sgMissing = SG_ALL.filter(n => !SG_LIVE.has(n) && !L.statics.some(s => s.n === 'SG_' + n));

  // ---- Trockenes Dünengras, Dornbüsche und Kiesel (wiese.js, eigener Würfel): am Fuß von Felsen, Säulen und Pyramiden, in Inseln und entlang der Wege
  { const fest = col.all.filter(c => !c.off && /^(rock|fels|saeule)$/.test(c.tag)), wasser = (x, z) => Math.hypot(x - oasis.x, z - oasis.z) < oasis.r + 0.7 || L.springs.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 0.9) || L.quelle && Math.hypot(x - L.quelle.x, z - L.quelle.z) < QUELLE.r + 1.6;
    const frei = (x, z, was) => Math.hypot(x, z) < WALK4 && pathDist(x, z) > (was === 2 ? 1.5 : 2.3) && !wasser(x, z) && !pyrs.some(p => inSquare(p, x, z, was === 3 ? 0.1 : 0.5)) && !L.quick.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 0.7) && Math.hypot(x - L.start.x, z - L.start.z) > 5 && !L.pflaster(x, z) && !L.chests.some(q => Math.hypot(q.x - x, q.z - z) < 1.3) && !sites.some(q => q.k && q.k !== 'oase' && Math.hypot(q.x - x, q.z - z) < q.r * 0.75) && !F.at(x, z, 0.02);
    const W = new Wiese(seed, fest, frei), klein = (n, x, z, rot, s) => L.small.push({ n, x, z, rot, s }), halm = (x, z, w) => klein(w() < 0.6 ? 'WH_Halme1' : 'WH_Halme2', x, z, w() * 6.283, 0.7 + 0.7 * w()), kiesel = (x, z, w) => klein('SG_Kiesel', x, z, w() * 6.283, 0.25 + 0.4 * w());
    const waende = pyrs.flatMap(p => { const h = p.S / 2, e = [[-h, -h], [h, -h], [h, h], [-h, h]].map(q => p.toW(...q)); return e.map(([ax, az], i) => { const [bx, bz] = e[(i + 1) % 4]; return { ax, az, bx, bz, r: 0.15, seite: -(bz - az) * ((ax + bx) / 2 - p.x) + (bx - ax) * ((az + bz) / 2 - p.z) > 0 ? 1 : -1 }; }); });
    W.saum(fest.filter(c => c.t === 0), 0.85, halm, { ab: 0.05, breit: 0.9 }); W.saum(fest.filter(c => c.t === 0), 0.22, kiesel, { ab: 0.05, breit: 1.3 });
    W.saum(waende, 0.55, halm, { ab: 0, breit: 0.9, was: 3 }); W.saum(waende, 0.12, kiesel, { ab: 0, breit: 1.4, was: 3 });
    const saum = segs.flatMap(([ax, az, bx, bz]) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 5)); return Array.from({ length: n }, (_, i) => ({ ax: ax + (bx - ax) * i / n, az: az + (bz - az) * i / n, bx: ax + (bx - ax) * (i + 1) / n, bz: az + (bz - az) * (i + 1) / n, r: 1.75 })); });
    W.saum(saum, 0.2, halm, { ab: 0, breit: 1.4, was: 2 }); W.saum(saum, 0.08, kiesel, { ab: 0, breit: 1.0, was: 2 });
    for (let gx = -WALK4; gx < WALK4; gx += 10) for (let gz = -WALK4; gz < WALK4; gz += 10) { const m = W.mitte(gx + 1, gz + 1, 10); if (m.w < 0.34 || !frei(m.x, m.z, 0)) continue;
      const g = 0.7 + 0.8 * W.w(), busch = W.w() < 0.4; if (busch && !F.at(m.x, m.z, 0.5)) klein('SG_Wuestenbusch', m.x, m.z, W.w() * 6.283, 0.8 + 0.5 * W.w());
      for (let k = 0, n = 6 + Math.floor(W.w() * 11 * g); k < n; k++) { const x = m.x + W.normal() * 1.3 * g, z = m.z + W.normal() * 1.3 * g; if (frei(x, z, 0) && !(busch && Math.hypot(x - m.x, z - m.z) < 0.35)) halm(x, z, W.w); }
      for (let k = 0, n = Math.floor(W.w() * 4); k < n; k++) { const x = m.x + W.normal() * 1.8 * g, z = m.z + W.normal() * 1.8 * g; if (frei(x, z, 0)) kiesel(x, z, W.w); } } }

  // Truhen aus dem Paket (Deckel klappt auf); Nebel, Ende
  L.chestKit = 'SG_Truhe'; L.chestLid = 'SG_Truhe_Teil0';
  L.fog = { x: gx, z: gz, r0: 300, r1: 18 };
  // Treibsand liegt ganz zum Schluss eben: Bauwerke in der Nähe haben den Sand ringsum verändert, sonst verschwände die Falle unter einer Kuppe
  const eben = L.quick.map(q => heightAt(q.x, q.z)); L.quick.forEach((q, i) => { q.y = eben[i]; });
  passeAn(L);   // Hindernisse auf die sichtbare Form bringen (ganz zum Schluss, das Verteilen rechnet mit den einfachen Kreisen)
  return L;
}
