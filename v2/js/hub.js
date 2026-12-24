// Hub: das Magierschloss. Runde Bibliothek unter einer Glaskuppel mit Nachthimmel, Kaminecke, zwei Treppen zur begehbaren Empore
// (Ruhmeshalle mit Trophäenwand, Bestiarium, Sternwarte, Lesebalkon), östlich der Zauberladen mit Skin-Ecke, westlich das eigene Zimmer.
import * as THREE from 'three';
import { feuer, feuerDa, feuerMesh, KERZE } from './feuer.js';
import { still } from './scenegraph.js';
import { lib, creatures, StaticBatch, instantiate, buendeln } from './assets.js';
import { Spuren } from './spuren.js';
import { Colliders } from './collide.js';
import { GLOW } from './fx.js';
import { makeRng } from './rng.js';
import { LEVELS, LOOKS, profile } from './progress.js';
import { makeWizard } from './wizard.js';
import { MageFigure } from './mages.js';
import { Zauberstab } from './staebe.js';
import { Leuchtspur } from './spur.js';
import { haendlerDa, macheMirko } from './haendler.js';
import { hatHimmel, globusWolken } from './himmel.js';
import { nimmLuft } from './luft.js';
import { makeNightSky, nightWindowMaterial, MOON_DIR, NOISE } from './hubsky.js';
import { RFT } from './rfmove.js';
import { MO, hat, lege, tonAus, lichter, gruppe, zwischen, rahmen, teppich, macheHaendler, macheLeitern, macheTor } from './mondschloss.js';
import { kassettendecke } from './kassetten.js';
import { makeTier, oben } from './lebenswelt.js';
import { zauberbilder } from './zauberbilder.js';
import { canvasTex, normalFrom, plankTexture, mosaicTexture, rugTexture, paintingTexture, signTexture, makeFire } from './hubparts.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const mtx = (x, y, z, rot = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, rot), typeof s === 'number' ? V(s, s, s) : s);

// ---- Maße (Meter). Winkel a: 0 = Osten (+x), π/2 = Süden (+z), π = Westen, -π/2 = Norden
const WIRFT = /^(Bookcase_2_hub|Sessel|Tisch_Rund|TableLarge|Chair_1|D_Chair|Pflanze_|MD_CandelabrumTall|Bench|CrateWooden|Barrel|Workbench|Cabinet|Stool|BedTwin1|NightstandShelf|BookStand|Spiegel|Cauldron|CageSmall|CandleStickStand|D_Pedestal2|Fernrohr|Wegweiser|ColumnRound|Kamin$|BookStack_2|Holzscheite|Standuhr|Harfe|Zauberschach|Schaukelstuhl|Aquarium)/;
export const RL = 11.5, HL = 9.6;           // Radius der Halle und Höhe der Wand bis zum Kuppelfuß
const DH = 7.2;                             // Höhe der Glaskuppel
const GY = 4.5, GR = 9.0;                   // Empore: Bodenhöhe und Innenkante (Geländer)
const RS0 = 7.55, RS1 = GR;                 // Treppen laufen innen an der Empore entlang (Band zwischen diesen Radien)
const STEPS = 26, LAND = 0.2;               // Stufen je Treppe; Länge des Podests als Anteil der Treppe
// Zwei Treppen: beginnen neben den Türen im Osten und Westen und steigen nach Süden zum Balkon über dem Portal
const STAIRS = [{ aB: 0.40, aT: 1.22 }, { aB: Math.PI - 0.40, aT: Math.PI - 1.22 }];
for (const s of STAIRS) s.aE = s.aB + (s.aT - s.aB) * (1 + LAND);
const BEAST_A = [-0.44, -0.22, 0, 0.22, 0.44];   // Bestiarium auf der Empore im Osten: ein Sockel je Ebene
const DOOR = 1.7, DOORH = 3.9;              // halbe Breite und Höhe der Durchgänge
// Laden und Zimmer sieht man aus der Halle nur durch den Türbogen und umgekehrt. verdeckt() sagt für einen Kasten (B ab b: kleinste und größte
// Ecke), ob er vom Standort aus ganz hinter der Mauer liegt. 0,2 m Zugabe je Seite, weil das Blickfeld beider Augen einen gemeinsamen Punkt hat.
export function verdeckt(cx, cy, cz, B, b = 0) {
  for (let s = -1; s < 2; s += 2) {
    const c = s * cx, u0 = s > 0 ? B[b] : -B[b + 3], u1 = s > 0 ? B[b + 3] : -B[b]; let W;
    if (c < 11.2 && u0 > 11.4) W = 11.4; else if (c > 11.85 && u1 < 11.76) W = 11.65; else continue;
    const f0 = (u0 - c) / (W - c), f1 = (u1 - c) / (W - c), d = DOOR + 0.2, h = DOORH + 0.2;
    if (B[b + 2] > cz + Math.max((d - cz) * f0, (d - cz) * f1) || B[b + 5] < cz + Math.min((-d - cz) * f0, (-d - cz) * f1)) return true;
    if (B[b + 1] > cy + Math.max((h - cy) * f0, (h - cy) * f1) || B[b + 4] < cy + Math.min((-0.2 - cy) * f0, (-0.2 - cy) * f1)) return true;
  }
  return false;
}
const SHOP = { x0: 11.65, x1: 21.6, z0: -4.8, z1: 4.8, h: 4.9 };
const ROOM = { x0: -21.6, x1: -11.65, z0: -4.8, z1: 4.8, h: 4.7 };
// Feste Plätze der Einrichtung (gelten für Aufbau und Kollision)
const CX = SHOP.x1 - 2.9;                   // Ladentheke
const DOLL = [17.0, 3.7];                   // Puppe im Skin-Laden
const FIG = [ROOM.x0 + 1.0, 0];             // Abbild vor dem Spiegel
const BED = [ROOM.x1 - 1.05, 3.4];
const HEARTH = [ROOM.x1 - 0.5, -3.2];       // Kamin im Zimmer
const CHAIRS = [[-1.95, -7.5], [1.95, -7.5]];   // Sessel am Kamin der Halle
const TABLES = [[3.66, -3.41, 0.82], [-3.66, -3.41, -0.82], [4.07, 2.9, -0.95], [-4.07, 2.9, 0.95]];
const NOOK = [-0.785, Math.PI + 0.785];     // Leseecken unter der Empore: genau zwischen zwei Säulen
const LADDERS = [-0.42, Math.PI + 0.42, 2.1, 1.02];   // Rollleitern an den Regalen im Erdgeschoss
const AUSLAGE = -2.6;               // runder Tisch mit Ware im Laden (gegenüber steht die Bank mit den Alraunen)
const TAFEL = { x: 2.6, y: 1.5, z: 2.27, ry: -0.56, w: 1.5 };   // freistehende Tafel am Globus
const HIMMEL = [10.62, -Math.PI / 2 - 0.19];   // Himmelsglobus in der Sternwarte (Radius, Winkel)
const LADDERS_G = [-1.1, Math.PI + 1.1, 0.95, 2.45];  // … und auf der Empore
const pol = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];

// Neue Möbel aus dem Paket „Lebendige Welten“: Name, x, z, Blickrichtung, Größe, Bereich, Halbmesser zum Dagegenlaufen
const zurMitte = (a) => -a - Math.PI / 2;
const NEU = [
  ['Standuhr', ...pol(10.4, -1.09), zurMitte(-1.09), 1, 'h', 0.38],
  ['Harfe', ...pol(8.3, -1.02), zurMitte(-1.02) + 0.5, 1, 'h', 0.4],
  ['Zauberschach', 0, -7.95, 0, 1, 'h', 0.42],
  ['Schaukelstuhl', ...pol(9.95, Math.PI + 1.12), zurMitte(Math.PI + 1.12) + 0.25, 1, 'h', 0.5],
  ['Aquarium', SHOP.x1 - 0.42, 3.15, -Math.PI / 2, 1, 's', 0.5],
  ['Besen', -15.95, ROOM.z0 + 0.5, 0, 1, 'r', 0.3],
  ['Grammophon', -18.86, ROOM.z1 - 0.42, Math.PI, 1, 'r', 0.36],
];
const TEE = pol(10.15, Math.PI + 0.995), ALRAUNEN = [SHOP.x0 + 0.5, 2.7];   // Teetisch am Schaukelstuhl, Bank mit Alraunen im Laden
const AMPELN = [[...pol(9.8, -0.93), GY - 0.3, 'h'], [...pol(9.8, Math.PI + 0.93), GY - 0.3, 'h'], [SHOP.x0 + 0.8, 3.55, SHOP.h, 's'], [ROOM.x0 + 0.85, 3.2, ROOM.h, 'r']];   // x, z, Höhe des Hakens

// ================================================================ Layout: Kollision je Stockwerk, Boden, Startpunkt, Stationen
export function makeHubLayout() {
  const col = new Colliders(4, 40), colUp = new Colliders(4, 40);
  const arc = (c, r, a0, a1, rad = 0.2) => { const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) * r / 0.7)); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; c.addSeg(Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r, rad); } };
  const rc = RL - 0.78, da = Math.asin(DOOR / rc);
  // ---- Erdgeschoss: Rundwand (Vorderkante der Regale) mit Durchgängen nach Osten und Westen
  arc(col, rc, da, Math.PI - da); arc(col, rc, Math.PI + da, Math.PI * 2 - da);
  for (const [R, s] of [[SHOP, 1], [ROOM, -1]]) {
    const xi = s > 0 ? R.x0 : R.x1, xo = s > 0 ? R.x1 : R.x0, xc = s * Math.cos(da) * rc;
    for (const z of [-DOOR, DOOR]) { col.addSeg(xc, z, xi, z, 0.2); col.addSeg(xi, z, xi, z < 0 ? R.z0 : R.z1, 0.2); }
    col.addSeg(xi, R.z0, xo, R.z0, 0.2); col.addSeg(xo, R.z0, xo, R.z1, 0.2); col.addSeg(xo, R.z1, xi, R.z1, 0.2);
  }
  // ---- Treppen: Wangen auf beiden Stockwerken; unten ist der Raum unter dem Podest zu, oben öffnet sich das Podest zur Empore
  for (const s of STAIRS) {
    for (const c of [col, colUp]) { arc(c, RS0, s.aB, s.aE, 0.12); arc(c, RS1, s.aB, s.aT, 0.12); const [x0, z0] = pol(RS0, s.aE), [x1, z1] = pol(RS1, s.aE); c.addSeg(x0, z0, x1, z1, 0.12); }
    arc(col, RS1, s.aT, s.aE, 0.12);
  }
  // ---- Empore: außen die Regale, innen das Geländer (offen an den beiden Podesten)
  arc(colUp, rc, 0, Math.PI * 2);
  { const gaps = STAIRS.map(s => [Math.min(s.aB, s.aE), Math.max(s.aB, s.aE)]).sort((a, b) => a[0] - b[0]); let a = gaps[1][1] - Math.PI * 2; for (const [g0, g1] of gaps) { arc(colUp, GR, a, g0, 0.12); a = g1; } }
  // ---- Möbel im Erdgeschoss
  col.addCircle(0, 0, 1.6, 'globus');
  for (const [x, z] of TABLES) col.addCircle(x, z, 1.25);
  for (let i = 0; i < 16; i++) { const [x, z] = pol(GR + 0.2, (i + 0.5) / 16 * Math.PI * 2); col.addCircle(x, z, 0.3); }   // Säulen unter der Empore
  col.addSeg(-1.7, -RL + 1.25, 1.7, -RL + 1.25, 0.25);                                  // Kamin
  for (const [x, z] of CHAIRS) { col.addCircle(x, z, 0.55); col.addCircle(Math.sign(x) * 3.1, -9.5, 0.42); }   // Sessel und Beistelltische am Kamin
  for (const a of NOOK) { const [x, z] = pol(10.0, a), [tx, tz] = pol(10.15, a + 0.11); col.addCircle(x, z, 0.55); col.addCircle(tx, tz, 0.42); }     // Leseecken unter der Empore
  // Gang hinter den Treppen: Bank und Kiste nah am Regal, der Gang bleibt frei
  for (const s of [1, -1]) { const a = s > 0 ? 0.85 : Math.PI - 0.85, [x, z] = pol(10.42, a), tx = -Math.sin(a) * 0.55, tz = Math.cos(a) * 0.55, [cx, cz] = pol(10.4, a - s * 0.22); col.addSeg(x - tx, z - tz, x + tx, z + tz, 0.2); col.addCircle(cx, cz, 0.22); }
  // Füße der Leitern: sie gleiten bis zu 0,52 m am Regal entlang (macheLeitern), deshalb mit Spielraum eintragen
  const leiterCol = [...LADDERS.map(a => [a, col]), ...LADDERS_G.map(a => [a, colUp])].map(([a, c]) => { const [x, z] = pol(10.3, a), k = c.addCircle(x, z, 0.8); k.r = 0.22; return k; });
  // Laden
  col.addSeg(CX, -2.1, CX, 2.1, 0.55, 'theke'); col.addCircle(DOLL[0], DOLL[1], 0.7); col.addCircle(SHOP.x1 - 1.0, -3.9, 0.6); col.addCircle(SHOP.x1 - 2.3, -4.2, 0.45); col.addCircle(SHOP.x0 + 0.85, -4.15, 0.75); col.addCircle(SHOP.x0 + 0.45, 4.25, 0.4);
  col.addSeg(SHOP.x1 - 2.3, SHOP.z1 - 0.35, SHOP.x1 - 0.7, SHOP.z1 - 0.35, 0.3); col.addSeg(SHOP.x1 - 0.35, -0.75, SHOP.x1 - 0.35, 0.75, 0.3);
  // Zimmer
  col.addCircle(FIG[0], FIG[1], 0.75); col.addSeg(BED[0], BED[1] - 1.0, BED[0], BED[1] + 1.0, 1.0); col.addSeg(-15.2, -4.05, -13.8, -4.05, 0.5); col.addCircle(-18.6, -4.1, 0.45); col.addCircle(-15.0, 4.0, 0.42);
  col.addSeg(HEARTH[0] - 0.1, HEARTH[1] - 1.2, HEARTH[0] - 0.1, HEARTH[1] + 1.2, 0.45); col.addCircle(-13.6, -2.2, 0.52); col.addSeg(ROOM.x0 + 0.4, -3.6, ROOM.x0 + 0.4, -2.2, 0.4);
  // Dazu: Alchemietisch und Auslagetisch im Laden, Bücherregal und Bank im Zimmer, Gestell der freistehenden Tafel (siehe „Einrichtung“ im Aufbau)
  col.addSeg(17.1, -4.25, 18.4, -4.25, 0.36); col.addCircle(18.0, -3.3, 0.24); col.addCircle(12.9, AUSLAGE, 0.6);
  col.addSeg(-20.5, 4.55, -19.4, 4.55, 0.2); col.addSeg(-20.6, -4.45, -19.2, -4.45, 0.18);
  { const c = Math.cos(TAFEL.ry) * 0.7, d = -Math.sin(TAFEL.ry) * 0.7; col.addSeg(TAFEL.x - c, TAFEL.z - d, TAFEL.x + c, TAFEL.z + d, 0.12); }
  // ---- Neue Möbel
  for (const [n, x, z, , , , rad] of NEU) if (hat(n)) col.addCircle(x, z, rad); if (hat('Teeservice')) col.addCircle(TEE[0], TEE[1], 0.36); if (hat('Alraunen')) col.addSeg(ALRAUNEN[0], ALRAUNEN[1] - 0.5, ALRAUNEN[0], ALRAUNEN[1] + 0.5, 0.3);
  // ---- Möbel auf der Empore
  for (const a of BEAST_A) { const [x, z] = pol(10.75, a); colUp.addCircle(x, z, 0.45); }          // Bestiarium
  { const [x, z] = pol(HIMMEL[0], HIMMEL[1]); colUp.addCircle(x, z, 0.38); }                                 // Himmelsglobus
  colUp.addCircle(0, -10.45, 0.42);                                                                         // Fernrohr
  for (const a of [1.45, 1.69]) { const [x, z] = pol(10.5, a); colUp.addCircle(x, z, 0.45); }               // Lesebalkon
  const L = {
    name: 'Das Magierschloss', R: 40, col, colUp, leiterCol, heightAt: () => 0, tables: TABLES,
    // Kollision des Stockwerks, auf dem man steht (auf der Treppe gelten ohnehin deren Wangen)
    colFor: (y) => y > GY - 1.0 ? colUp : col,
    // Boden unter den Füßen: Treppe (Rampe), Podest, Empore oder Hallenboden. y = aktuelle Fußhöhe
    groundAt(x, z, y) {
      const r = Math.hypot(x, z), a = Math.atan2(z, x);
      if (r > RS0 - 0.35 && r < RS1 + 0.35) for (const s of STAIRS) {
        const t = (a - s.aB) / (s.aT - s.aB);
        if (t > -0.04 && t < 1 + LAND + 0.02) { const h = GY * Math.max(0, Math.min(1, t)); if (Math.abs(y - h) < 1.5) return h; }
      }
      return y > GY - 1.2 && r > GR - 0.4 ? GY : 0;
    },
    start: { x: 0, z: 5.4, yaw: 0 },
    // Tafeln: Mitte, Drehung um die Hochachse (Vorderseite zeigt zum Betrachter), Breite in Metern
    stations: {
      globus: { ...TAFEL },
      laden: { x: 15.2, y: 1.8, z: SHOP.z0 + 0.14, ry: 0, w: 2.3 },
      skins: { x: 14.4, y: 1.8, z: SHOP.z1 - 0.14, ry: Math.PI, w: 2.3 },
      spiegel: { x: ROOM.x0 + 0.14, y: 1.74, z: 2.75, ry: Math.PI / 2, w: 2.0 },
      stab: { x: -17.2, y: 1.74, z: ROOM.z0 + 0.14, ry: 0, w: 2.0 },
      pult: { x: -17.2, y: 1.74, z: ROOM.z1 - 0.14, ry: Math.PI, w: 2.0 },
      trophaeen: { x: -(RL - 0.2), y: GY + 1.78, z: 0, ry: Math.PI / 2, w: 2.0 },   // Ruhmeshalle auf der Empore (Westseite)
    },
  };
  return L;
}

// ================================================================ Netz-Baukasten: Vierecke mit richtiger Blickseite
class MB {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; }
  // a,b,c,d umlaufend; want = grobe Richtung der sichtbaren Seite; uvs/normals optional je Ecke; color optional
  quad(a, b, c, d, want, uvs, normals, color) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    let P = [a, b, c, d], U = uvs || [[0, 0], [1, 0], [1, 1], [0, 1]], N = normals;
    if (nx * want[0] + ny * want[1] + nz * want[2] < 0) { P = [a, d, c, b]; U = [U[0], U[3], U[2], U[1]]; if (N) N = [N[0], N[3], N[2], N[1]]; nx = -nx; ny = -ny; nz = -nz; }
    const k = this.pos.length / 3;
    for (let i = 0; i < 4; i++) { this.pos.push(...P[i]); if (N) this.nor.push(...N[i]); else this.nor.push(nx, ny, nz); this.uv.push(U[i][0], U[i][1]); if (color) this.col.push(color[0], color[1], color[2]); }
    this.idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx); return g;
  }
}
// Gebogene Wand: sichtbar von innen (inward) oder außen; Normale radial, damit die Rundung weich beleuchtet wird
function arcWall(mb, r, a0, a1, y0, y1, tile, inward = true, yTop = null) {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) * r / 0.8)), s = inward ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const ta = yTop ? yTop(a) : y1, tb = yTop ? yTop(b) : y1;
    mb.quad([ca * r, y0, sa * r], [cb * r, y0, sb * r], [cb * r, tb, sb * r], [ca * r, ta, sa * r], [s * ca, 0, s * sa],
      [[a * r / tile, -y0 / tile], [b * r / tile, -y0 / tile], [b * r / tile, -tb / tile], [a * r / tile, -ta / tile]], [[s * ca, 0, s * sa], [s * cb, 0, s * sb], [s * cb, 0, s * sb], [s * ca, 0, s * sa]]);
  }
}
// Kreisring-Boden (oder -Decke) zwischen zwei Radien, Textur läuft den Bogen entlang
function ringFloor(mb, r0, r1, a0, a1, y, tile, up = 1, color = null) {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) * r1 / 0.8)), rm = (r0 + r1) / 2;
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n;
    mb.quad([Math.cos(a) * r0, y, Math.sin(a) * r0], [Math.cos(a) * r1, y, Math.sin(a) * r1], [Math.cos(b) * r1, y, Math.sin(b) * r1], [Math.cos(b) * r0, y, Math.sin(b) * r0], [0, up, 0],
      [[a * rm / tile, r0 / tile], [a * rm / tile, r1 / tile], [b * rm / tile, r1 / tile], [b * rm / tile, r0 / tile]], null, color);
  }
}
function flatWall(mb, ax, az, bx, bz, y0, y1, tile, want) {
  const l = Math.hypot(bx - ax, bz - az);
  mb.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], want, [[0, -y0 / tile], [l / tile, -y0 / tile], [l / tile, -y1 / tile], [0, -y1 / tile]]);
}
function flatRect(mb, x0, z0, x1, z1, y, tile, up = 1, alongZ = false) {
  const uv = alongZ ? [[z0 / tile, x0 / tile], [z0 / tile, x1 / tile], [z1 / tile, x1 / tile], [z1 / tile, x0 / tile]] : [[x0 / tile, z0 / tile], [x1 / tile, z0 / tile], [x1 / tile, z1 / tile], [x0 / tile, z1 / tile]];
  mb.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, up, 0], uv);
}

// Innere Bogenlinie eines Torbogen-Bausteins: je Höhe die halbe lichte Weite (aus den Dreiecken des Modells gemessen)
function archProfile(name, sx, sy, n) {
  const e = lib[name], out = []; if (!e) return out;
  const H = e.box.max.y * sy, ys = []; for (let i = 0; i <= n; i++) ys.push(H * i / n * 0.999 + 0.0005);
  const inner = ys.map(() => 1e9), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const p of e.parts) { const P = p.geo.attributes.position, I = p.geo.index, m = I ? I.count : P.count;
    for (let t = 0; t < m; t += 3) {
      a.fromBufferAttribute(P, I ? I.getX(t) : t); b.fromBufferAttribute(P, I ? I.getX(t + 1) : t + 1); c.fromBufferAttribute(P, I ? I.getX(t + 2) : t + 2);
      const y0 = Math.min(a.y, b.y, c.y) * sy, y1 = Math.max(a.y, b.y, c.y) * sy;
      ys.forEach((y, k) => { if (y < y0 || y > y1) return; let lo = 1e9, hi = -1e9;
        for (const [u, v] of [[a, b], [b, c], [c, a]]) { const uy = u.y * sy, vy = v.y * sy; if ((uy - y) * (vy - y) > 0 || uy === vy) continue; const x = (u.x + (v.x - u.x) * (y - uy) / (vy - uy)) * sx; lo = Math.min(lo, x); hi = Math.max(hi, x); }
        if (lo > hi) return; inner[k] = lo <= 0 && hi >= 0 ? 0 : Math.min(inner[k], Math.abs(lo), Math.abs(hi)); });
    } }
  ys.forEach((y, k) => out.push([y, inner[k] > 1e8 ? 0 : inner[k]]));
  return out;
}

// Die Weltkarte ist in SH_Globus eingebettet.

// Schilder sind von beiden Seiten lesbar (aus Laden und Zimmer kommend sah man sonst durch einen leeren Rahmen): hinten läuft das Bild andersherum
const schildstoff = (text, o) => {
  const m = new THREE.MeshBasicMaterial({ map: signTexture(text, o), fog: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, gl_FrontFacing ? vMapUv : vec2(1.0 - vMapUv.x, vMapUv.y));'); };
  m.customProgramCacheKey = () => 'schild'; return m;
};
// ================================================================ Aufbau
export function buildHub(L, scene) {
  const r = makeRng(4242);
  const group = still(new THREE.Group()); group.name = 'hub'; scene.add(group);
  const I = new THREE.Matrix4();
  // ---- Materialien: Stein, Putz und Holz aus dem Dorf-Paket (mit Relief aus der eigenen Zeichnung), dazu eigene Dielen
  const findMat = (name, fallback) => {
    for (const e of Object.values(lib)) for (const p of e.parts) if (p.mat.name === name) { const m = p.mat.clone(); m.side = THREE.DoubleSide; if (!m.normalMap && m.map) { m.normalMap = normalFrom(m.map, 2.4); if (m.normalMap) m.normalScale = new THREE.Vector2(0.9, 0.9); } return m; }
    return new THREE.MeshLambertMaterial({ color: fallback, side: THREE.DoubleSide });
  };
  const brick = findMat('MI_Brick', 0x8a8478), stone = findMat('MI_UnevenBrick', 0x7a766c), plaster = findMat('MI_Plaster', 0xd8c8a0);
  const torStein = brick.clone(); torStein.emissive = new THREE.Color(0x6e5236); torStein.emissiveMap = brick.map; if (!brick.map) torStein.emissive.set(0x1c150e);
  const plankMap = plankTexture(5), plankNor = normalFrom(plankMap, 3.0);
  const planks = new THREE.MeshLambertMaterial({ map: plankMap, normalMap: plankNor, side: THREE.DoubleSide }); planks.normalScale.set(0.8, -0.8);
  const planksDark = new THREE.MeshLambertMaterial({ map: plankMap, normalMap: plankNor, color: 0xa08a72, side: THREE.DoubleSide }); planksDark.normalScale.set(1, -1);   // Decken und Unterseiten
  const darkWood = new THREE.MeshLambertMaterial({ color: 0x3a2618, side: THREE.DoubleSide });
  const gold = new THREE.MeshLambertMaterial({ color: 0xc9a227, emissive: 0x3a2a08 });
  const bronze = new THREE.MeshLambertMaterial({ color: 0x7a5a30, emissive: 0x241808 });
  const bookMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const flatMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });   // einfarbige Möbel (Kamin, Sessel, Pflanzen) in einem Zeichenaufruf
  const runnerMat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: canvasTex(128, 128, (g, W, H) => { g.fillStyle = '#6a1626'; g.fillRect(0, 0, W, H); g.fillStyle = '#c9a240'; g.fillRect(0, 0, 10, H); g.fillRect(W - 10, 0, 10, H); g.fillStyle = '#8a2234'; g.fillRect(18, 0, 5, H); g.fillRect(W - 23, 0, 5, H); g.fillStyle = 'rgba(255,220,160,0.25)'; for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(W / 2, y + 4); g.lineTo(W / 2 + 14, y + 16); g.lineTo(W / 2, y + 28); g.lineTo(W / 2 - 14, y + 16); g.closePath(); g.fill(); } }, { repeat: true }) });
  const weite = MO.leicht ? { stufen: [6, 9.5] } : {};   // Quest: Fernstufen etwas früher
  const fixed = new StaticBatch({ cell: 3.5, verdeckt, ...weite });
  const flatCache = new Map();
  const baseName = (n) => n.replace(/\.\d+$/, '');
  const flatGeo = (p, tint) => {
    const key = p.geo.uuid + '|' + (tint ?? ''); if (flatCache.has(key)) return flatCache.get(key);
    const g = p.geo.clone(), n = g.attributes.position.count, c = new Float32Array(n * 3), col = tint != null ? new THREE.Color(tint) : p.mat.color, src = p.mat.vertexColors ? p.geo.attributes.color : null;
    for (let i = 0; i < n; i++) { c[i * 3] = col.r * (src ? src.getX(i) : 1); c[i * 3 + 1] = col.g * (src ? src.getY(i) : 1); c[i * 3 + 2] = col.b * (src ? src.getZ(i) : 1); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    flatCache.set(key, g); return g;
  };
  const tintCache = new Map();
  const tinted = (mat, color) => { const k = mat.uuid + '|' + color; if (!tintCache.has(k)) { const m = mat.clone(); m.color.set(color); tintCache.set(k, m); } return tintCache.get(k); };
  // Kit-Baustein setzen. chunk: Bereich fürs Ausblenden außerhalb des Blickfelds. tints: { Materialname: Farbe } färbt einzelne Teile um
  // Sternhof: retain existing layouts and only substitute models inside the castle.
  const orbit = [];
  const pivots = { Ekliptik:.391, Zeit:.209, Funken:.82, Irrlicht:.262, Blaetter:.426 };
  const steht = [];   // Möbel auf Fliesen, Teppich oder Empore: bekommen vor dem Zusammenbauen einen Kontaktschatten
  const putM = (name, m, chunk = 'h', tints = null) => {
    if (WIRFT.test(name) && (Math.abs(m.elements[13]) < 0.1 || Math.abs(m.elements[13] - GY) < 0.1)) steht.push([name, m]);
    if (hat(name)) return lege(fixed, name, m, chunk, tonAus(tints));   // Mondschloss: gleicher Name, gleiche Lage
    const alternate = lib['SH_'+name];
    if (alternate) {
      for (const p of alternate.parts) {
        const track = p.mat.name.split('_')[2];
        p.mat.side = THREE.DoubleSide;
        const lit = p.mat.emissive.getHex() !== 0;
        if (Object.hasOwn(pivots,track)) {
          const pivot = new THREE.Group(), base = new THREE.Group();
          base.matrix.copy(m); base.matrixAutoUpdate=false;
          const part = new THREE.Mesh(p.geo,p.mat);
          pivot.position.y=pivots[track]; part.position.y=-pivot.position.y;
          pivot.add(part); base.add(pivot); group.add(base); orbit.push({pivot,track});
        } else if (lit) fixed.addGeo(p.geo,p.mat,m,chunk);
        else fixed.addGeo(flatGeo(p),flatMat,m,chunk);
      }
      return;
    }
    const e = lib[name]; if (!e) { console.warn('Baustein fehlt:', name); return; }
    for (const p of e.parts) { const tint = tints?.[baseName(p.mat.name)]; if (p.mat.map) fixed.addGeo(p.geo, tint != null ? tinted(p.mat, tint) : p.mat, m, chunk); else fixed.addGeo(flatGeo(p, tint), flatMat, m, chunk); }
  };
  // Auflegen: Kleinkram (Bücher, Schriftrollen, Krüge, Flaschen …), der über dem Boden steht, wird auf die echte Oberfläche des
  // Möbels darunter gesetzt (Strahl von oben gegen die Geometrie) und so weit zur Mitte geschoben (notfalls etwas verkleinert),
  // bis er ganz aufliegt und nicht übersteht. Zwei Dinge auf derselben Fläche weichen einander aus.
  const ITEM = /^(Kerzenstumpf|Book|MD_Book|Scroll|Mug|Bottle|SmallBottle|Potion|Chalice|CoinPile|Feder|Sanduhr|Pot\d|Skull|Apple|Candles_)/;
  const supports = [], items = [], ray = new THREE.Raycaster(), rayMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), DOWN = V(0, -1, 0);
  const partsOf = (name) => (lib['SH_' + name] || lib[name])?.parts || [];
  const boxOf = (name) => { const b = new THREE.Box3(); for (const p of hat(name) ? lib['MO_' + name].parts.filter(p => !p.mov) : partsOf(name)) { p.geo.computeBoundingBox(); b.union(p.geo.boundingBox); } return b; };
  const addSupport = (name, m) => { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(m); for (const p of partsOf(name)) g.add(new THREE.Mesh(p.geo, rayMat)); g.updateMatrixWorld(true); const fein = () => { const f = new THREE.Group(); f.matrixAutoUpdate = false; f.matrix.copy(m); for (const p of lib['MO_' + name].parts) if (!p.mov) f.add(new THREE.Mesh(p.geo, rayMat)); f.updateMatrixWorld(true); return f; }; const b = new THREE.Box3().setFromObject(g); if (b.isEmpty() || b.max.y < 0.25) return; supports.push({ g, b, fein: hat(name) ? fein : null }); };
  // Gesucht wird die Ablage auf den alten, einfachen Netzen; die letzte Höhe liefert das feine Modell (ein Strahl je Gegenstand)
  const feinHoehe = (x, y, z) => { let best = null; ray.set(V(x, y + 0.12, z), DOWN); ray.far = 0.3; for (const sp of supports) if (sp.fein && x > sp.b.min.x && x < sp.b.max.x && z > sp.b.min.z && z < sp.b.max.z && sp.b.max.y > y - 0.2 && sp.b.min.y < y + 0.1) { if (typeof sp.fein === 'function') sp.fein = sp.fein(); for (const h of ray.intersectObject(sp.fein, true)) if (best == null || h.point.y > best) best = h.point.y; } return best ?? y; };
  const surface = (x, y, z, list) => { ray.set(V(x, y + 0.12, z), DOWN); ray.far = 0.45; let best = null; for (const sp of list) for (const h of ray.intersectObject(sp.g, true)) if (best == null || h.point.y > best) best = h.point.y; return best; };
  const settle = (name, x, y, z, rot, s) => {
    if (!ITEM.test(name)) return [x, y, z, s];
    if (y < 0.05) {   // am Boden: steckt der Gegenstand in einem Möbel, wird er daneben gestellt
      const bx = boxOf(name), hx = Math.max(Math.abs(bx.min.x), Math.abs(bx.max.x)) * s, hz = Math.max(Math.abs(bx.min.z), Math.abs(bx.max.z)) * s, rr = Math.hypot(hx, hz);
      const blocked = (px, pz) => { const near = supports.filter(sp => px > sp.b.min.x - rr && px < sp.b.max.x + rr && pz > sp.b.min.z - rr && pz < sp.b.max.z + rr && sp.b.min.y < 0.3); if (!near.length) return null;
        for (const [u, v] of [[0, 0], [hx, hz], [-hx, hz], [hx, -hz], [-hx, -hz]]) { ray.set(V(px + u, 3, pz + v), DOWN); ray.far = 3; for (const sp of near) for (const h of ray.intersectObject(sp.g, true)) if (h.point.y > 0.06 && h.point.y < 2.2) return sp; } return null; };
      let px = x, pz = z; for (let i = 0; i < 30; i++) { const sp = blocked(px, pz); if (!sp) return [px, y, pz, s]; const c = sp.b.getCenter(V()), dx = px - c.x, dz = pz - c.z, l = Math.hypot(dx, dz) || 1; px += dx / l * 0.05; pz += dz / l * 0.05; }
      return [x, y, z, s];
    }
    const near = supports.filter(sp => x > sp.b.min.x - 0.05 && x < sp.b.max.x + 0.05 && z > sp.b.min.z - 0.05 && z < sp.b.max.z + 0.05 && sp.b.max.y > y - 0.3 && sp.b.min.y < y);
    if (!near.length) return [x, y, z, s];
    const y0 = surface(x, y, z, near); if (y0 == null) return [x, y, z, s];
    const bx = boxOf(name), c = Math.cos(rot), sn = Math.sin(rot), cen = near.reduce((a, sp) => a.add(sp.b.getCenter(V())), V()).multiplyScalar(1 / near.length);
    const fits = (px, pz, sc) => { const hx = Math.max(Math.abs(bx.min.x), Math.abs(bx.max.x)) * sc * 0.9, hz = Math.max(Math.abs(bx.min.z), Math.abs(bx.max.z)) * sc * 0.9;
      for (const [u, v] of [[hx, hz], [-hx, hz], [hx, -hz], [-hx, -hz], [hx, 0], [-hx, 0], [0, hz], [0, -hz]]) { const wx = px + u * c + v * sn, wz = pz - u * sn + v * c, h = surface(wx, y0, wz, near); if (h == null || Math.abs(h - y0) > 0.035) return false; }
      const rr = Math.hypot(bx.max.x - bx.min.x, bx.max.z - bx.min.z) * sc * 0.35; return !items.some(it => Math.abs(it.y - y0) < 0.05 && Math.hypot(it.x - px, it.z - pz) < it.r + rr); };
    let px = x, pz = z, sc = s;
    for (let k = 0; k < 4; k++, sc *= 0.86) { px = x; pz = z; for (let i = 0; i < 18; i++) { if (fits(px, pz, sc)) { items.push({ x: px, z: pz, y: y0, r: Math.hypot(bx.max.x - bx.min.x, bx.max.z - bx.min.z) * sc * 0.35 }); return [px, y0 + 0.002, pz, sc]; } const dx = cen.x - px, dz = cen.z - pz, l = Math.hypot(dx, dz) || 1; px += dx / l * 0.025; pz += dz / l * 0.025; } }
    return [x, y0 + 0.002, z, s * 0.8];
  };
  // Dochte der Leuchter in Modellkoordinaten (dort sitzen die Flammen); wax: das Modell hat nur den Halter, die Kerze kommt dazu
  const TIPS = { CandleStick: { wax: true, at: [[0, 0.262, 0]] }, CandleStickTriple_hub: { at: [[0.026, 0.468, 0.003], [-0.17, 0.345, 0.001], [0.173, 0.344, 0.002]] },
    CandleStickStand: { at: [[-0.29, 1.306, 0], [0.315, 1.302, -0.02], [-0.222, 1.302, 0.202], [0.209, 1.302, -0.201], [0, 1.279, 0.315], [0, 1.279, -0.311], [-0.224, 1.262, -0.224], [0.22, 1.262, 0.224]] },
    MD_CandelabrumTall: { at: [[0.002, 1.838, -0.005], [0.002, 1.695, 0.367], [0.002, 1.685, -0.366], [0.381, 1.685, 0.002], [-0.383, 1.683, 0.002]] },
    Chandelier_hub: { at: Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3) * 0.553, -1.003, Math.sin(i * Math.PI / 3) * 0.553]) } };
  const put = (name, x, y, z, rot = 0, s = 1, chunk = 'h', tints = null) => {
    if (typeof s === 'number') {
      [x, y, z, s] = settle(name, x, y, z, rot, s); if (ITEM.test(name) && y > 0.05 && hat(name)) y = feinHoehe(x, y, z) + 0.001;
      if (y === 0 || y === GY) { const b = boxOf(name); if (b.min.y < -0.008 && b.min.y > -0.08) y -= b.min.y * s; }   // Füße knapp unter dem Nullpunkt: auf den Boden heben
    }
    const m = mtx(x, y, z, rot, s); putM(name, m, chunk, tints); if (!ITEM.test(name)) addSupport(name, m);
    const tips = TIPS[name]; if (hat(name)) for (const l of lichter(name)) { const q = V(...l).applyMatrix4(m); glanz.push(q.x, q.y, q.z); } else if (tips) for (const t of tips.at) { const q = V(...t).applyMatrix4(m); candle(q.x, q.y, q.z, tips.wax); }
  };
  const add = (mb, mat, chunk) => fixed.addGeo(mb.geo(), mat, I, chunk);
  // Balken zwischen zwei Punkten (Handläufe, Leitern, Rahmen)
  const beam = (p0, p1, w, h, mat, chunk) => { const d = p1.clone().sub(p0), len = d.length(); fixed.addGeo(new THREE.BoxGeometry(1, 1, 1), mat, new THREE.Matrix4().compose(p0.clone().add(p1).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), d.normalize()), V(len, h, w)), chunk); };
  const da = Math.asin(DOOR / RL);
  const extra = [];       // Dinge mit eigener Textur (Bilder, Schilder, Teppiche, Fenster)
  const windows = [];     // Fenstermaterialien (Zeit für das Funkeln)
  const flames = [];      // Kerzenlichter als Leuchtpunkte
  const glanz = [];       // Lichthöfe der Mondschloss-Kerzen (Wachs und Flamme stecken schon im Modell)
  const waxSpots = [];    // Kerzen, die im Modell fehlen (einfache Halter, Laternen): hier kommt ein Wachsstumpf dazu
  const candle = (x, y, z, wax = false) => { flames.push(x, y, z); if (wax) waxSpots.push(x, y, z); };

  // ================================================================ Halle: Boden, Wände, Empore, Kuppel
  { // Mosaik in der Mitte, außen Steinplatten
    const mosaic = new THREE.Mesh(new THREE.CircleGeometry(7.0, 72).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: mosaicTexture(), color: 0xd8d0c6 })); mosaic.position.y = 0.002; group.add(mosaic); extra.push(mosaic);
    const mb = new MB(); ringFloor(mb, 6.95, RL + 0.2, 0, Math.PI * 2, 0, 2.6); add(mb, stone, 'h');
  }
  { // Wände unten und oben, Gesims am Kuppelfuß
    const mb = new MB();
    arcWall(mb, RL, da, Math.PI - da, 0, DOORH, 2.4); arcWall(mb, RL, Math.PI + da, Math.PI * 2 - da, 0, DOORH, 2.4); arcWall(mb, RL, 0, Math.PI * 2, DOORH, HL + 0.05, 2.4);
    add(mb, brick, 'h');
    if (hat('Kuppelgesims')) putM('Kuppelgesims', mtx(0, HL, 0), 'g');
    else { fixed.addGeo(new THREE.TorusGeometry(RL - 0.12, 0.26, 8, 72).rotateX(Math.PI / 2), stone, mtx(0, HL, 0), 'g'); fixed.addGeo(new THREE.CylinderGeometry(RL - 0.02, RL - 0.02, 0.5, 72, 1, true), stone, mtx(0, HL - 0.42, 0), 'g'); }
  }
  let kassetten = null;
  { // Empore: Dielen oben, Balkendecke unten, Stirnbrett
    const top = new MB(); ringFloor(top, GR, RL, 0, Math.PI * 2, GY, 2.2, 1);
    for (const s of STAIRS) ringFloor(top, RS0, RS1, s.aT, s.aE, GY, 2.2, 1);
    add(top, planks, 'g');
    // zwischen den Balken bemalte Kassetten, von den Laternen darunter beleuchtet (eine glatte Holzdecke lag hier ganz im Schwarzen)
    const lampen = []; for (let i = 0; i < 16; i++) { const [x, z] = pol(GR + 0.75, i / 16 * Math.PI * 2 + 0.02); lampen.push([x, GY - (i === 12 ? 1.6 : 0.98), z, i]); }
    kassetten = kassettendecke({ r0: GR, r1: RL, y: GY - 0.3, lampen, zeit: RFT, leicht: MO.leicht }); group.add(kassetten);
    const fascia = new MB(); arcWall(fascia, GR, 0, Math.PI * 2, GY - 0.32, GY + 0.02, 1.2, true); add(fascia, planksDark, 'h');
    for (let i = 0; i < 32; i++) { const a = (i + 0.5) / 32 * Math.PI * 2, m = mtx(Math.cos(a) * (GR + RL) / 2, GY - 0.42, Math.sin(a) * (GR + RL) / 2, -a + Math.PI / 2); if (hat('Deckenbalken')) putM('Deckenbalken', m, 'h'); else fixed.addGeo(new THREE.BoxGeometry(0.2, 0.24, RL - GR - 0.1), darkWood, m, 'h'); }
  }
  // Geländer der Empore: Stäbe, Handlauf und Fußleiste; an den Podesten offen
  const railing = (rr, a0, a1, yOf, chunk) => {
    const n = Math.max(2, Math.round(Math.abs(a1 - a0) * rr / 0.42)); let prev = null;
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n, y = yOf(a), [x, z] = pol(rr, a), post = i % 4 === 0 || i === n;
      if (hat('Gelaenderstab')) putM(post ? 'Gelaenderpfosten' : 'Gelaenderstab', mtx(x, y, z, -a), chunk);
      else fixed.addGeo(new THREE.CylinderGeometry(post ? 0.045 : 0.022, post ? 0.05 : 0.022, 0.96, post ? 8 : 5), post ? darkWood : gold, mtx(x, y + 0.48, z), chunk);
      if (post && !hat('Gelaenderstab')) fixed.addGeo(new THREE.SphereGeometry(0.07, 8, 6), gold, mtx(x, y + 1.02, z), chunk);
      const top = V(x, y + 0.96, z), low = V(x, y + 0.08, z);
      if (prev && hat('Handlauf')) { putM('Handlauf', zwischen(prev[0], top, 1), chunk); putM('Handlauf', zwischen(prev[1], low, 1, 'x', 0.75, 0.6), chunk); }
      else if (prev) { beam(prev[0], top, 0.09, 0.06, darkWood, chunk); beam(prev[1], low, 0.05, 0.05, darkWood, chunk); }
      prev = [top, low];
    }
  };
  { const gaps = STAIRS.map(s => [Math.min(s.aT, s.aE), Math.max(s.aT, s.aE)]).sort((a, b) => a[0] - b[0]); let a = gaps[1][1] - Math.PI * 2; for (const [g0, g1] of gaps) { railing(GR, a, g0, () => GY, 'g'); a = g1; } }

  // ---- Treppen: Stufen aus Dielen mit rotem Läufer, gemauerte Wangen, Geländer auf beiden Seiten
  for (const s of STAIRS) {
    const tread = new MB(), runner = new MB(), wall = new MB(), tor = new MB(), dir = Math.sign(s.aT - s.aB), hOf = (a) => GY * Math.max(0, Math.min(1, (a - s.aB) / (s.aT - s.aB)));
    for (let i = 0; i < STEPS; i++) {
      const a0 = s.aB + (s.aT - s.aB) * i / STEPS, a1 = s.aB + (s.aT - s.aB) * (i + 1) / STEPS, y0 = GY * i / STEPS, y1 = GY * (i + 1) / STEPS;
      const P = (rr, a, y) => [Math.cos(a) * rr, y, Math.sin(a) * rr], down = [Math.sin(a0) * dir, 0, -Math.cos(a0) * dir];   // Richtung treppab
      if (hat('Treppenstufe')) { putM('Treppenstufe', mtx(0, y0, 0, -(a0 + a1) / 2), 'h'); continue; }
      tread.quad(P(RS0, a0, y1), P(RS1, a0, y1), P(RS1, a1, y1), P(RS0, a1, y1), [0, 1, 0], [[0, i * 0.3], [0.66, i * 0.3], [0.66, i * 0.3 + 0.12], [0, i * 0.3 + 0.12]]);
      tread.quad(P(RS0, a0, y0), P(RS1, a0, y0), P(RS1, a0, y1), P(RS0, a0, y1), down, [[0, i * 0.3 + 0.13], [0.66, i * 0.3 + 0.13], [0.66, i * 0.3 + 0.2], [0, i * 0.3 + 0.2]]);
      const q0 = RS0 + 0.32, q1 = RS1 - 0.32, e = 0.008;
      runner.quad(P(q0, a0, y1 + e), P(q1, a0, y1 + e), P(q1, a1, y1 + e), P(q0, a1, y1 + e), [0, 1, 0], [[0, i], [1, i], [1, i + 0.6], [0, i + 0.6]]);
      runner.quad([P(q0, a0, y0)[0] + down[0] * e, y0, P(q0, a0, y0)[2] + down[2] * e], [P(q1, a0, y0)[0] + down[0] * e, y0, P(q1, a0, y0)[2] + down[2] * e], [P(q1, a0, y1)[0] + down[0] * e, y1 + e, P(q1, a0, y1)[2] + down[2] * e], [P(q0, a0, y1)[0] + down[0] * e, y1 + e, P(q0, a0, y1)[2] + down[2] * e], down, [[0, i + 0.6], [1, i + 0.6], [1, i + 1], [0, i + 1]]);
    }
    // Wangen: innen zur Halle, außen zum Gang unter der Empore; Stirnwand unter dem Podest
    const stepTop = (a) => GY * Math.min(STEPS, Math.ceil((a - s.aB) / (s.aT - s.aB) * STEPS - 1e-6)) / STEPS;
    for (let i = 0; i < STEPS; i++) { const a0 = s.aB + (s.aT - s.aB) * i / STEPS, a1 = s.aB + (s.aT - s.aB) * (i + 1) / STEPS, y = GY * (i + 1) / STEPS; arcWall(wall, RS0 - 0.01, a0, a1, 0, y, 2.4, true); arcWall(wall, RS1 + 0.01, a0, a1, 0, y, 2.4, false); }
    arcWall(wall, RS0 - 0.01, s.aT, s.aE, 0, GY, 2.4, true); arcWall(wall, RS1 + 0.01, s.aT, s.aE, 0, GY - 0.3, 2.4, false);
    { const [x0, z0] = pol(RS0 - 0.01, s.aE), [x1, z1] = pol(RS1 + 0.01, s.aE); flatWall(tor, x0, z0, x1, z1, 0, GY, 2.4, [-Math.sin(s.aE) * dir, 0, Math.cos(s.aE) * dir]);
      // Durchgang zum Abenteuertor: Wandteppich und zwei Leuchter je Seite (die Wand steht quer zum Hallenlicht und wäre sonst fast schwarz, daher torStein)
      if (hat('Teppich_Laeufer')) { const nx = -Math.sin(s.aE) * dir, nz = Math.cos(s.aE) * dir, [mx, mz] = pol((RS0 + RS1) / 2, s.aE), ry = Math.atan2(nx, nz), W = mtx(mx + nx * 0.03, 0, mz + nz * 0.03, ry);
        putM('Teppich_Laeufer', W.clone().multiply(new THREE.Matrix4().makeTranslation(0, 2.05, 0)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(0.42, 1, 0.56)), 'h', { t: dir > 0 ? 0x8a2a3a : 0x3f5a9a });
        const H = V(0, 0, 0); putM('Deckenbalken', zwischen(H.clone().set(-0.55, 3.12, 0.02).applyMatrix4(W), V(0.55, 3.12, 0.02).applyMatrix4(W), 2.4, 'z', 0.3, 0.3), 'h');
        for (const k of [-1, 1]) { const m = W.clone().multiply(mtx(k * 0.57, 1.55, 0.1, 0, 0.8)); putM('CandleStickTriple_hub', m, 'h'); putM('Deckenbalken', zwischen(V(k * 0.57 - 0.13, 1.5, 0.07).applyMatrix4(W), V(k * 0.57 + 0.13, 1.5, 0.07).applyMatrix4(W), 2.4, 'z', 0.35, 0.9), 'h'); for (const l of lichter('CandleStickTriple_hub')) { const q = V(...l).applyMatrix4(m); glanz.push(q.x, q.y, q.z); } } } }
    if (!hat('Treppenstufe')) { add(tread, planks, 'h'); add(runner, runnerMat, 'h'); } add(wall, brick, 'h'); add(tor, torStein, 'h');
    void stepTop;
    // Geländer: innen über Treppe und Podest, außen entlang der Treppe, quer am Ende des Podests
    railing(RS0 + 0.06, s.aB, s.aE, hOf, 'h'); railing(RS1 - 0.24, s.aB, s.aT, hOf, 'h');
    { const n = 4; let prev = null; for (let i = 0; i <= n; i++) { const rr = RS0 + 0.06 + (RS1 - RS0 - 0.12) * i / n, [x, z] = pol(rr, s.aE - dir * 0.008); if (hat('Gelaenderstab')) putM('Gelaenderstab', mtx(x, GY, z, -s.aE), 'g'); else fixed.addGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.96, 5), gold, mtx(x, GY + 0.48, z), 'g'); const top = V(x, GY + 0.96, z); if (prev && hat('Handlauf')) putM('Handlauf', zwischen(prev, top, 1), 'g'); else if (prev) beam(prev, top, 0.09, 0.06, darkWood, 'g'); prev = top; } }
    // Wegweiser am Fuß der Treppe
    { const [x, z] = pol(RS0 - 0.5, s.aB - dir * 0.07); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), schildstoff('Zur Empore')); m.position.set(x, 2.35, z); m.lookAt(0, 2.35, 0); group.add(m); extra.push(m);
      if (hat('Wegweiser')) { const ry = Math.atan2(-x, -z), l = Math.hypot(x, z); m.position.set(x - x / l * 0.075, 1.86, z - z / l * 0.075); m.rotation.set(0, ry, 0); put('Wegweiser', x, 0, z, ry); putM('Schild', mtx(m.position.x, 1.86, m.position.z, ry, 1.5), 'h'); }
      else fixed.addGeo(new THREE.CylinderGeometry(0.04, 0.05, 2.2, 6), darkWood, mtx(x, 1.1, z), 'h'); }
  }

  // ---- Säulen unter der Empore, Bögen an den Durchgängen, Südportal
  for (let i = 0; i < 16; i++) { const [x, z] = pol(GR + 0.2, (i + 0.5) / 16 * Math.PI * 2); put('ColumnRound', x, 0, z, 0, V(0.8, (GY - 0.3) / 3.99, 0.8)); }
  put('ArchGothic', RL - 0.12, 0, 0, -Math.PI / 2, V(1.1, 1.05, 1)); put('ArchGothic', -RL + 0.12, 0, 0, Math.PI / 2, V(1.1, 1.05, 1));
  const tor = hat('DoorsGothicArch') ? macheTor(archProfile('ArchGothic', 1.04, 1.08, 40).filter(q => q[1] > 0.02).map(([y, h]) => [y, h + 0.06]), 1.16) : null; if (tor) { tor.root.position.set(0, 0, RL - 0.215); tor.root.rotation.y = Math.PI; group.add(tor.root); } else put('DoorsGothicArch', 0, 0, RL - 0.2, Math.PI, 1.16);
  put('ArchGothic', 0, 0, RL - 0.05, Math.PI, V(1.04, 1.08, 1));

  // ---- Glaskuppel: Rippen und Ringe aus Bronze, hauchdünnes Glas, dahinter der Nachthimmel
  const domeP = (a, e) => V(Math.cos(a) * RL * Math.cos(e) * 0.985, HL + DH * Math.sin(e), Math.sin(a) * RL * Math.cos(e) * 0.985);
  if (hat('Kuppelrippe')) { for (let i = 0; i < 16; i++) putM('Kuppelrippe', mtx(0, HL, 0, -i / 16 * Math.PI * 2), 'g'); putM('Kuppelringe', mtx(0, HL, 0), 'g'); }
  else {
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, pts = []; for (let k = 0; k <= 10; k++) pts.push(domeP(a, 0.02 + k / 10 * 1.42)); fixed.addGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, i % 2 ? 0.05 : 0.08, 5, false), bronze, I, 'g'); }
  for (const [e, t] of [[0.42, 0.06], [0.82, 0.055], [1.16, 0.05], [1.44, 0.08]]) fixed.addGeo(new THREE.TorusGeometry(RL * Math.cos(e) * 0.985, t, 6, 64).rotateX(Math.PI / 2), bronze, mtx(0, HL + DH * Math.sin(e), 0), 'g');
  fixed.addGeo(new THREE.SphereGeometry(0.3, 10, 8), gold, mtx(0, HL + DH - 0.05, 0), 'g');
  for (let i = 0; i < 8; i++) beam(domeP(i / 8 * Math.PI * 2, 1.44), V(0, HL + DH - 0.05, 0), 0.06, 0.06, bronze, 'g');   // Speichen vom obersten Ring zur Knaufkugel
  }
  const glassTex = canvasTex(512, 256, (g, W, H) => { g.clearRect(0, 0, W, H); for (let i = 0; i < 26; i++) { const x = Math.random() * W, y = Math.random() * H, l = 30 + Math.random() * 70; const gr = g.createLinearGradient(x, y, x + l, y + l * 0.5); gr.addColorStop(0, 'rgba(190,215,255,0)'); gr.addColorStop(0.5, `rgba(190,215,255,${0.1 + Math.random() * 0.14})`); gr.addColorStop(1, 'rgba(190,215,255,0)'); g.strokeStyle = gr; g.lineWidth = 2 + Math.random() * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + l * 0.5); g.stroke(); } }, { repeat: true });
  const glass = new THREE.Mesh(new THREE.SphereGeometry(RL * 0.99, 48, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ map: glassTex, color: 0xcfe0ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, fog: false }));
  glass.scale.y = DH / (RL * 0.99); glass.position.y = HL; glass.renderOrder = -5; group.add(glass); extra.push(glass);
  const sky = makeNightSky(V(0, HL - 1, 0), 90); group.add(sky.group);

  // ================================================================ Regale mit Büchern
  const BOOKC = [0x7a2a2a, 0x2a4a7a, 0x2f6a3a, 0x6a4a2a, 0x4a2a6a, 0x8a6a2a, 0x2a5a6a, 0x5a2a3a, 0x3a3a4a, 0x8a3a1a, 0xb8a888].map(c => new THREE.Color(c));
  function books(m, full, chunk) {
    const pos = [], nor = [], colr = [], idx = []; let k = 0;
    const quad = (a, b, c, d, n, cc) => { pos.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { nor.push(...n); colr.push(cc.r, cc.g, cc.b); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4; };
    for (const sy of [0.737, 1.117, 1.502, 1.887]) {   // Oberkanten der vier Bretter
      let x = -0.575;
      while (x < 0.55) {
        if (r() < 0.07) { x += 0.05 + r() * 0.12; continue; }
        const w = Math.min(0.575 - x, 0.035 + r() * 0.045), h = 0.2 + r() * 0.13, z1 = 0.1 + r() * 0.045, z0 = -0.08, c = BOOKC[Math.floor(r() * BOOKC.length)].clone().multiplyScalar(0.8 + r() * 0.4);
        const x1 = x + w, y1 = sy + h;
        quad([x, sy, z1], [x1, sy, z1], [x1, y1, z1], [x, y1, z1], [0, 0, 1], c);
        if (full) { const d = c.clone().multiplyScalar(0.7); quad([x, y1, z1], [x1, y1, z1], [x1, y1, z0], [x, y1, z0], [0, 1, 0], new THREE.Color(0xd8ccb0)); quad([x, sy, z0], [x, sy, z1], [x, y1, z1], [x, y1, z0], [-1, 0, 0], d); quad([x1, sy, z1], [x1, sy, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], d); }
        x = x1 + 0.004;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx);
    fixed.addGeo(g, bookMat, m, chunk);
  }
  const regalNr = {};   // vier gefüllte Regale im Wechsel, damit sich die Wand nicht wiederholt
  const shelf = (x, y, z, rot, full = true, chunk = 'h') => { const m = mtx(x, y, z, rot); if (hat('Bookcase_2_hub')) return putM('Bookcase_2_hub' + ['', '_C', '_B', '_D'][(regalNr[chunk] = (regalNr[chunk] ?? (full ? -1 : 1)) + 1) % 4], m, chunk); fixed.add('Bookcase_2_hub', m, chunk); books(m, full, chunk); };
  const near = (a, c, w) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))) < w;
  // Rollleiter, die an einem Regal lehnt
  const leitern = []; let rollen = null;   // Rollleitern des Mondschlosses fahren selbst (macheLeitern)
  const ladder = (a, y, chunk) => { const rr = RL - 0.62, [lx, lz] = pol(rr, a); if (hat('Rollleiter')) return leitern.push({ a, y, m: mtx(lx, y, lz, -a - Math.PI / 2), col: L.leiterCol?.[leitern.length] }); const [x0, z0] = pol(rr - 0.75, a), [x1, z1] = pol(rr, a), tx = -Math.sin(a) * 0.26, tz = Math.cos(a) * 0.26; for (const s of [-1, 1]) beam(V(x0 + tx * s, y, z0 + tz * s), V(x1 + tx * s, y + 2.9, z1 + tz * s), 0.05, 0.06, darkWood, chunk); for (let i = 1; i < 9; i++) { const k = i / 9.2; beam(V(x0 + (x1 - x0) * k - tx, y + 2.9 * k, z0 + (z1 - z0) * k - tz), V(x0 + (x1 - x0) * k + tx, y + 2.9 * k, z0 + (z1 - z0) * k + tz), 0.04, 0.035, darkWood, chunk); } };
  { const step = 1.52 / (RL - 0.3), n = Math.floor(Math.PI * 2 / step);
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n * Math.PI * 2, [x, z] = pol(RL - 0.3, a), rot = -a - Math.PI / 2;
      if (!(near(a, 0, 0.3) || near(a, Math.PI, 0.3) || near(a, Math.PI / 2, 0.24) || near(a, -Math.PI / 2, 0.34))) shelf(x, 0, z, rot, true, 'h');
      if (!(near(a, -Math.PI / 2, 0.3) || near(a, Math.PI, 0.22) || near(a, 0, 0.56) || near(a, Math.PI / 2, 0.26))) shelf(x, GY, z, rot, false, 'g');
    }
    for (const a of LADDERS) ladder(a, 0, 'h');
    for (const a of LADDERS_G) ladder(a, GY, 'g'); if (leitern.length) { rollen = macheLeitern(leitern, RL - 0.62, 10.3); group.add(rollen.root); }
  }

  // ================================================================ Bilder, Schilder, Teppiche, Fenster
  // Lebendige Gemälde: das gemalte Bild bleibt, der Shader bewegt es. Landschaften: Gras wogt, Wolkenschleier ziehen;
  // Porträts: die Figur wiegt sich und atmet, ab und zu blinzelt ein Lichtschein über das Bild; Sternenbild: Sterne funkeln,
  // eine Sternschnuppe zieht; Lavabild: Glut pulsiert und die Hitze flimmert. Dazu steigen überall feine Zauberfunken auf.
  const livingT = { value: 0 };
  const livingPainting = (tex, kind) => new THREE.ShaderMaterial({ fog: false,
    uniforms: { map: { value: tex }, uT: livingT, uKind: { value: kind === 'portrait' ? 1 : kind === 'sterne' ? 2 : kind === 'lava' || kind === 'mine' ? 3 : 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform float uT, uKind; varying vec2 vUv;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        vec2 uv = vUv; float t = uT; vec3 add = vec3(0.0); float mul = 1.0;
        if (uKind < 0.5) {
          float low = smoothstep(0.5, 0.15, uv.y); uv.x += sin(uv.y * 40.0 + t * 1.7) * 0.0045 * low;
          float cl = vn(vec2(uv.x * 3.0 - t * 0.035, uv.y * 6.0)) * vn(vec2(uv.x * 7.0 - t * 0.06, uv.y * 11.0 + 3.0)); add += vec3(1.0, 0.98, 0.94) * smoothstep(0.3, 0.62, cl) * 0.3 * smoothstep(0.5, 0.78, uv.y);
          mul = 1.0 + 0.05 * sin(t * 0.6);
        } else if (uKind < 1.5) {
          vec2 p = uv - vec2(0.5, 0.46); float m = smoothstep(0.5, 0.12, length(p * vec2(1.0, 0.8)));
          float gaze = sin(t * 0.37) * 0.6 + sin(t * 0.83 + 1.3) * 0.4; uv.x += gaze * 0.016 * m; uv.y += sin(t * 1.15) * 0.006 * m + abs(gaze) * 0.004 * m;
          float sweep = fract(t * 0.07) * 3.0 - 1.0; add += vec3(1.0, 0.9, 0.7) * smoothstep(0.08, 0.0, abs(uv.x + uv.y * 0.4 - sweep)) * 0.12;
        } else if (uKind < 2.5) {
          vec2 g = floor(uv * 46.0); float s = h21(g); float tw = step(0.93, s) * (0.5 + 0.5 * sin(t * (1.5 + s * 4.0) + s * 40.0)); vec2 f = fract(uv * 46.0) - 0.5; add += vec3(0.9, 0.95, 1.0) * tw * smoothstep(0.32, 0.0, length(f)) * 0.9;
          float k = fract(t * 0.11), on = step(k, 0.18); vec2 a = vec2(0.15 + k * 3.6, 0.9 - k * 1.6); float d = length((uv - a) * vec2(1.0, 2.2)); add += vec3(1.0) * on * smoothstep(0.05, 0.0, d);
        } else {
          uv.x += sin(uv.y * 32.0 + t * 3.1) * 0.004; uv.y += sin(uv.x * 26.0 + t * 2.3) * 0.003;
        }
        vec3 c = texture2D(map, uv).rgb;
        if (uKind > 2.5) { float hot = smoothstep(0.25, 0.7, c.r - c.b); mul = 1.0 + hot * (0.28 * sin(t * 2.1 + uv.x * 7.0) + 0.14 * sin(t * 5.3 + uv.y * 9.0)); }
        vec2 sp = vec2(uv.x * 30.0, uv.y * 30.0 - t * 0.9); float sk = h21(floor(sp)); add += vec3(1.0, 0.85, 0.5) * step(0.985, sk) * smoothstep(0.3, 0.0, length(fract(sp) - 0.5)) * (0.5 + 0.5 * sin(t * 3.0 + sk * 30.0)) * 0.6;
        gl_FragColor = vec4(c * mul * 0.86 + add, 1.0);
        #include <colorspace_fragment>
      }` });
  // Gemälde im Goldrahmen; (x, y, z) = Mitte, ry = Blickrichtung der Bildseite. Mit dem Kit Zauberbilder ist jedes Bild ein Fenster in eine kleine Welt (zauberbilder.js)
  const zauber = zauberbilder(group);
  const picture = (kind, seed, w, h, x, y, z, ry, chunk = 'h') => {
    if (zauber.haenge(kind, seed, w, h, x, y, z, ry)) return;
    const tex = paintingTexture(kind, seed), live = kind !== 'wiese';   // die meisten Bilder leben, wie es sich für ein Zaubererschloss gehört
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), live ? livingPainting(tex, kind) : new THREE.MeshLambertMaterial({ map: tex })); p.position.set(x, y, z); p.rotation.y = ry; group.add(p); extra.push(p);
    if (hat('Bilderrahmen_Leiste')) return rahmen(fixed, mtx(x, y, z, ry), w, h, chunk);
    const m = mtx(x, y, z, ry), fr = (lx, ly, sx, sy) => fixed.addGeo(new THREE.BoxGeometry(sx, sy, 0.07), gold, new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeTranslation(lx, ly, -0.012)), chunk);
    fr(0, h / 2 + 0.04, w + 0.16, 0.08); fr(0, -h / 2 - 0.04, w + 0.16, 0.08); fr(-w / 2 - 0.04, 0, 0.08, h); fr(w / 2 + 0.04, 0, 0.08, h);
  };
  const signAt = (text, w, x, y, z, ry, sub) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), schildstoff(text, { sub })); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); extra.push(m); if (hat('Schild')) putM('Schild', mtx(x, y, z, ry, w), y > GY ? 'g' : x > RL ? 's' : x < -RL ? 'r' : 'h'); return m; };
  const rug = (colors, w, l, x, z, ry = 0, seed = 1, y = 0.014) => { if (hat('Teppich_Gross')) return teppich(fixed, w, l, mtx(x, y - 0.012, z, ry), y > GY ? 'g' : x > RL ? 's' : x < -RL ? 'r' : 'h', colors[3]); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: rugTexture(colors, { seed }) })); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); extra.push(m); };
  // Fenster mit Nachtblick: Glasfläche mit Sternen, Holzrahmen, auf Wunsch Vorhänge
  const nightWindow = (x, y, z, ry, w, h, seed, { moon = false, curtain = 0, tint = 0x7a2430, frame = true, chunk = 'h' } = {}) => {
    const mat = nightWindowMaterial(seed, { moon }); windows.push(mat);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.position.set(x, y, z); p.rotation.y = ry; group.add(p); extra.push(p);
    const m = mtx(x, y, z, ry), box = (lx, ly, sx, sy, sz = 0.1) => fixed.addGeo(new THREE.BoxGeometry(sx, sy, sz), darkWood, new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeTranslation(lx, ly, 0.02)), chunk);
    if (frame && hat('Fensterrahmen')) putM('Fensterrahmen', m.clone().scale(V(w / 1.7, h / 2.3, curtain ? 0.6 : 1)), chunk);
    else if (frame) { box(0, -h / 2 - 0.06, w + 0.3, 0.12, curtain ? 0.12 : 0.3); box(-w / 2 - 0.05, -h * 0.11, 0.1, h * 0.78); box(w / 2 + 0.05, -h * 0.11, 0.1, h * 0.78); }
    // Vorhänge: curtain = Breite der Stange im Verhältnis zum Fenster
    if (curtain) putM('Vorhang', new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().compose(V(-0.012 * w * curtain, -h / 2 - 0.5, 0.38), new THREE.Quaternion(), V(w * curtain / 3.46, (h + 0.9) / 4.34, 0.8))), chunk, { Couch_Blue: tint });
  };
  // Sessel: face = Blickrichtung als Drehung um die Hochachse (0 = nach Süden, +z)
  const sessel = (x, z, face, color, chunk = 'h', y = 0) => put('Sessel', x, y, z, face, 0.42, chunk, { Couch_Blue: color });
  const plant = (n, x, z, s = 1, chunk = 'h', y = 0) => put('Pflanze_' + n, x, y, z, r() * 6.28, s, chunk);
  const sideTable = (x, z, chunk = 'h', y = 0) => { put('Tisch_Rund', x, y, z, 0, 0.44, chunk); put(r() < 0.5 ? 'BookStack_1' : 'BookStack_2', x + 0.08, y + 0.5, z - 0.05, r() * 6, 1, chunk); put('CandleStick', x - 0.16, y + 0.5, z + 0.1, r() * 6, 1, chunk); };

  // Schilder über den Durchgängen (hängen unter der Empore) und auf der Empore
  signAt('Zauberladen', 2.6, GR - 0.06, 3.72, 0, -Math.PI / 2, 'Zauber · Skins'); signAt('Dein Zimmer', 2.6, -GR + 0.06, 3.72, 0, Math.PI / 2, 'Spiegel · Stab · Lesepult');
  for (const s of [-1, 1]) for (const z of [-1.0, 1.0]) if (hat('Schilderkette')) putM('Schilderkette', mtx(s * (GR - 0.045), 4.2, z), 'h'); else fixed.addGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 5), bronze, mtx(s * (GR - 0.045), 4.2, z), 'h');   // Ketten der beiden Schilder

  // Kamin: Modell in Steinfarbe, rußige Feuerkammer, Scheite und Flammen. Liefert das Feuer (für die Animation)
  const fires = [];
  const fireplace = (x, z, rot, s, chunk) => {
    const m = mtx(x, 0, z, rot, s), at = (lx, ly, lz, ry = 0, sc = 1) => new THREE.Matrix4().multiplyMatrices(m, mtx(lx, ly, lz, ry, sc));
    put('Kamin', x, 0, z, rot, s, chunk, { Marble: 0xb4a894 });
    const feuer = hat('Kaminfeuer'); if (feuer) putM('Kaminfeuer', m, chunk); else {
    const mb = new MB(), ca = [0.05, 0.04, 0.035], cb = [0.09, 0.07, 0.06], x0 = -0.895, x1 = 0.895, y0 = 0.725, y1 = 1.875, z0 = -0.355, z1 = 0.245;
    mb.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, 1], null, null, ca);
    mb.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [1, 0, 0], null, null, cb); mb.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [-1, 0, 0], null, null, cb);
    mb.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, -1, 0], null, null, ca); mb.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, 1, 0], null, null, cb);
    fixed.addGeo(mb.geo(), flatMat, m, chunk);
    const log = new THREE.CylinderGeometry(0.075, 0.085, 0.95, 7).rotateZ(Math.PI / 2);
    fixed.addGeo(log, darkWood, at(-0.12, 0.81, -0.13, 0.25), chunk); fixed.addGeo(log, darkWood, at(0.15, 0.81, 0.06, -0.3), chunk); fixed.addGeo(log, darkWood, at(0.02, 0.95, -0.04, 0.06, 0.85), chunk);
    }
    const f = makeFire(1.4 * s, 1.05 * s); f.group.position.set(0, 0.76, -0.05).applyMatrix4(m); f.group.rotation.y = rot; if (!feuer) group.add(f.group); fires.push(f);
    f.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xff8a30, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.5 })); f.glow.scale.setScalar(2.4 * s); f.glow.position.set(0, 1.25, feuer && feuerDa() ? -0.28 : 0.3).applyMatrix4(m); f.schein = feuer && feuerDa() ? 0.5 : 1; group.add(f.glow);
    f.pos = V(0, 1.05, 0.05).applyMatrix4(m); f.s = s;   // Ausgangspunkt der Funken
    return f;
  };

  // ================================================================ Erdgeschoss der Halle
  // ---- Kaminecke im Norden
  fireplace(0, -RL + 0.6, 0, 1.0, 'h');
  { const mb = new MB(); flatWall(mb, -1.75, -RL + 0.95, 1.75, -RL + 0.95, 2.5, GY - 0.3, 2.4, [0, 0, 1]); flatWall(mb, -1.75, -RL + 0.95, -1.75, -RL + 0.1, 2.5, GY - 0.3, 2.4, [-1, 0, 0]); flatWall(mb, 1.75, -RL + 0.95, 1.75, -RL + 0.1, 2.5, GY - 0.3, 2.4, [1, 0, 0]); add(mb, brick, 'h'); }
  picture('schloss', 3, 1.5, 1.05, 0, 3.35, -RL + 0.99, 0);
  // Auf dem Sims, vor dem Kaminmantel (dessen Vorderseite liegt bei -RL + 0,95)
  put('CandleStickTriple_hub', -1.1, 2.56, -RL + 1.09, 0); put('CandleStickTriple_hub', 1.1, 2.56, -RL + 1.09, 0); put('BookGroupSmall_1', 0.3, 2.56, -RL + 1.1, 0.1); put('Chalice', -0.35, 2.56, -RL + 1.09);
  rug(['#5a1a2c', '#2a1420', '#c9a240', '#8a2a3a'], 3.0, 2.7, 0, -8.3, Math.PI / 2, 2);
  sessel(CHAIRS[0][0], CHAIRS[0][1], 2.56, 0x7a2430); sessel(CHAIRS[1][0], CHAIRS[1][1], -2.56, 0x2f5a3a);
  sideTable(-3.1, -9.5); sideTable(3.1, -9.5);
  plant(8, -2.45, -10.55, 1.25); plant(8, 2.45, -10.55, 1.25); if (hat('Holzscheite')) { putM('Holzscheite', mtx(3.15, 0, -10.6, 0.12, 1.15), 'h'); putM('Holzscheite', mtx(3.14, 0.345, -10.6, 0.05, 1.1), 'h'); } else put('Barrel', 3.15, 0, -10.55, 0, 0.75); if (!hat('Holzscheite')) for (let i = 0; i < 4; i++) fixed.addGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 6).rotateX(Math.PI / 2), darkWood, mtx(3.15 + (i % 2 - 0.5) * 0.16, 0.72 + Math.floor(i / 2) * 0.13, -10.55), 'h');

  // ---- Lesetische
  for (const [x, z, rot] of TABLES) {
    put('TableLarge', x, 0, z, rot);
    const c = Math.cos(rot), s = Math.sin(rot), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    for (const [lx, lz, ry] of [[-0.7, 0.85, Math.PI], [0.6, 0.85, Math.PI], [0.1, -0.85, 0]]) { const [px, pz] = at(lx, lz); put('Chair_1', px, 0, pz, rot + ry + (r() - 0.5) * 0.5); }
    { const [px, pz] = at(-0.8, 0); put('BookStack_1', px, 0.81, pz, r() * 6); } { const [px, pz] = at(0.9, 0.1); put('CandleStickTriple_hub', px, 0.81, pz, rot); }
    { const [px, pz] = at(0.1, 0); const open = r() < .5, size = r() < .5 ? .34 : 1; put(open ? 'MD_BookOpen' : 'BookGroupSmall_1', px, .814, pz, rot + 1.4, open ? Math.min(size,.41) : size); } { const [px, pz] = at(-0.3, -0.25); put('Scroll_1', px, 0.81, pz, r() * 6); } { const [px, pz] = at(0.5, -0.2); put('Mug', px, 0.81, pz, r() * 6); }
  }
  // ---- Eingang im Süden: Läufer, Pflanzen, Banner
  rug(['#2a3a5a', '#1a2238', '#c9a240', '#5a6a9a'], 2.0, 3.6, 0, 9.2, 0, 5);
  plant(6, -1.78, 10.55, 1.05); plant(6, 1.78, 10.55, 1.05); put('MD_CandelabrumTall', -2.7, 0, 10.2); put('MD_CandelabrumTall', 2.7, 0, 10.2);
  // Banner links und rechts vom Tor: an der runden Wand, über den Regalen
  for (const s of [-1, 1]) { const a = Math.PI / 2 - s * 0.19, [x, z] = pol(RL - 0.06, a); put(s < 0 ? 'Banner1Cloth' : 'Banner2Cloth', x, 4.2, z, -a - Math.PI / 2, 0.74, 'h', { MI_Banner: s < 0 ? 0xb03040 : 0x3558b0 }); }
  // ---- Leseecken unter der Empore (Nordost und Nordwest)
  for (const [a, col] of [[NOOK[0], 0x2a4a7a], [NOOK[1], 0x6a3a6a]]) {
    const [x, z] = pol(10.0, a); sessel(x, z, -a - Math.PI / 2, col); const [tx, tz] = pol(10.15, a + 0.11); sideTable(tx, tz); const [px, pz] = pol(10.35, a - 0.12); plant(7, px, pz, 0.8);
    const [rx, rz] = pol(9.6, a); if (hat('Teppich_Rund')) { putM('Teppich_Rund', mtx(rx, 0.002, rz, -a - Math.PI / 2, V(1.07, 1, 1.07)), 'h', { ton: 0x6a4a8a }); continue; } const m = new THREE.Mesh(new THREE.CircleGeometry(1.25, 32).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: rugTexture(['#3a2a4a', '#1e1428', '#c9a240', '#6a4a8a'], { round: true, seed: 7 }) })); m.position.set(rx, 0.014, rz); group.add(m); extra.push(m);
  }
  // ---- Gang hinter den Treppen: Bank, Bücherstapel, Kisten
  for (const s of [1, -1]) { const a = s > 0 ? 0.85 : Math.PI - 0.85, [x, z] = pol(10.35, a); put('Bench', x, 0, z, -a - Math.PI / 2); const [bx, bz] = pol(10.35, a + s * 0.36); put('BookStack_2', bx, 0, bz, r() * 6, 1.6); const [cx, cz] = pol(10.3, a - s * 0.22); put('CrateWooden', cx, 0, cz, r(), 0.7); put('BookStack_1', cx, 0.62, cz, r()); }   // Bücher neben, nicht unter der Leiter
  // ---- Bilder an den Treppenwangen (zur Halle hin)
  for (const [s, kinds] of [[STAIRS[0], ['wiese', 'portrait']], [STAIRS[1], ['mine', 'lava']]]) kinds.forEach((kind, i) => { const a = s.aB + (s.aT - s.aB) * (0.62 + i * 0.3), [x, z] = pol(RS0 - 0.06, a), wide = kind !== 'portrait'; picture(kind, 3 + i, wide ? 1.3 : 0.85, wide ? 0.95 : 1.1, x, 1.5 + i * 0.9, z, -a - Math.PI / 2); });

  // ================================================================ Empore
  // ---- Norden: Sternwarte mit Fernrohr vor dem großen Fenster
  nightWindow(0, GY + 2.05, -RL + 0.08, 0, 2.5, 3.7, 3, { moon: true, frame: false, chunk: 'g' }); put('ArchGothic', 0, GY, -RL + 0.14, 0, V(1.12, 1.2, 1), 'g');
  signAt('Sternwarte', 1.6, 0, GY + 4.58, -RL + 0.2, 0);   // zwischen Fensterbogen und Mauerkranz (der beginnt bei 9,34 m)
  { // Fernrohr auf Dreibein, auf den Mond gerichtet
    if (hat('Fernrohr')) putM('Fernrohr', mtx(0, GY, -10.45), 'g'); else {
    const base = V(0, GY, -10.45), head = base.clone().add(V(0, 1.35, 0)), dir = MOON_DIR.clone();
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; beam(base.clone().add(V(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42)), head, 0.05, 0.05, darkWood, 'g'); }
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
    fixed.addGeo(new THREE.CylinderGeometry(0.09, 0.07, 1.5, 12), bronze, new THREE.Matrix4().compose(head.clone().addScaledVector(dir, 0.35), q, V(1, 1, 1)), 'g');
    fixed.addGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.12, 12), gold, new THREE.Matrix4().compose(head.clone().addScaledVector(dir, 1.1), q, V(1, 1, 1)), 'g');
    fixed.addGeo(new THREE.CylinderGeometry(0.05, 0.055, 0.3, 10), gold, new THREE.Matrix4().compose(head.clone().addScaledVector(dir, -0.5), q, V(1, 1, 1)), 'g');
    fixed.addGeo(new THREE.SphereGeometry(0.09, 10, 8), gold, mtx(head.x, head.y, head.z), 'g');
    }
  }
  if (hat('Himmelsglobus')) { const [x, z] = pol(HIMMEL[0], HIMMEL[1]); put('D_Pedestal2', x, GY, z, 0, V(0.4, 0.22, 0.4), 'g'); putM('Himmelsglobus', mtx(x, GY + 0.51 + 1.533 * 0.21, z, 0.5, 0.21), 'g'); }   // unter der Sternkarte
  { const [x, z] = pol(10.5, -Math.PI / 2 + 0.2); put('Tisch_Rund', x, GY, z, 0, 0.5, 'g'); put('MD_BookOpen', x, GY + 0.57, z, 0.6, 0.3, 'g'); put('Scroll_2', x + 0.2, GY + 0.57, z + 0.25, 1, 1, 'g'); }
  picture('sterne', 1, 0.9, 1.2, ...(() => { const [x, z] = pol(RL - 0.06, -Math.PI / 2 - 0.2); return [x, GY + 1.9, z]; })(), -(-Math.PI / 2 - 0.2) - Math.PI / 2, 'g');
  // ---- Westen: Ruhmeshalle mit der Trophäenwand
  signAt('Ruhmeshalle', 2.0, -(RL - 0.2), GY + 3.2, 0, Math.PI / 2, 'Erfolge und Trophäen');
  for (const s of [-1, 1]) { const [x, z] = pol(RL - 0.1, Math.PI + s * 0.16); put(s < 0 ? 'Banner1Cloth' : 'Banner2Cloth', x, GY + 3.3, z, -(Math.PI + s * 0.16) - Math.PI / 2, 1.2, 'g', { MI_Banner: s < 0 ? 0xd0a030 : 0x7a48b0 }); const [px, pz] = pol(10.75, Math.PI + s * 0.2); put('CandleStickStand', px, GY, pz, 0, 1, 'g'); }
  // ---- Osten: Bestiarium – besiegte Bosse stehen als kleine Abbilder auf Sockeln
  signAt('Bestiarium', 2.0, RL - 0.2, GY + 4.35, 0, -Math.PI / 2, 'Besiegte Wächter');   // über den Bannern, damit keines das Schild verdeckt
  const BEASTS = [{ lvl: 1, file: 'assets/creatures/ForestGiant.glb', name: 'Eichbart, der Waldriese', s: 0.34 }, { lvl: 2, file: 'assets/creatures/FrostColossus.glb', name: 'Hrimgar, der Frostkoloss', s: 0.22 },
    { lvl: 3, file: 'assets/creatures/SkeletonCoalMiner.glb', name: 'Morl, der Skelett-Kumpel', s: 0.44 }, { lvl: 4, file: 'assets/creatures/ScarabKing.glb', name: 'Kheret, der Skarabäuskönig', s: 0.26 },
    { lvl: 5, file: 'assets/creatures/AzgorothQuest.glb', name: 'Azgoroth, der Lavadrache', s: 0.165, near: 9 }];
  BEASTS.forEach((b, i) => { b.a = BEAST_A[i]; });
  for (const b of BEASTS) {
    const [x, z] = pol(10.75, b.a); put('D_Pedestal2', x, GY - 0.02, z, -b.a - Math.PI / 2, V(0.5, 0.36, 0.5), 'g');   // Sockel zur Hallenmitte gedreht, damit das Schild gerade davor sitzt
    b.fig = new MageFigure(b.s); b.fig.root.position.set(x, GY + 0.82, z); b.fig.root.rotation.y = -b.a - Math.PI / 2; b.fig.root.visible = false; group.add(b.fig.root);
    // Namensschild: bündig an der Vorderseite des Sockels, genau in dessen Flucht (nicht mehr frei davor und verdreht)
    const front = ((lib.D_Pedestal2?.box.max.z ?? 1) - (lib.D_Pedestal2?.box.min.z ?? -1)) / 2 * 0.5 + 0.012;
    const [sx, sz] = pol(10.75 - front, b.a); b.plate = signAt('???', 0.66, sx, GY + 0.7, sz, -b.a - Math.PI / 2, 'noch unbesiegt'); b.shown = false;   // an der Deckplatte, gut lesbar
    const [bx, bz] = pol(RL - 0.06, b.a); put(b.lvl % 2 ? 'Banner1Cloth' : 'Banner2Cloth', bx, GY + 4.3, bz, -b.a - Math.PI / 2, 1.2, 'g', { MI_Banner: [0x4a9a4a, 0x70a8d8, 0x7a58a8, 0xd8a040, 0xd05a28][b.lvl - 1] });
  }
  // ---- Süden: Lesebalkon über dem Portal
  nightWindow(...(() => { const [x, z] = pol(RL - 0.08, Math.PI / 2); return [x, GY + 2.3, z]; })(), Math.PI, 2.6, 3.4, 8, { chunk: 'g' });
  for (const [a, col] of [[1.45, 0x7a2430], [1.69, 0x2a4a7a]]) { const [x, z] = pol(10.5, a); sessel(x, z, -a - Math.PI / 2, col, 'g', GY); }
  { const [x, z] = pol(10.7, Math.PI / 2); sideTable(x, z, 'g', GY); const [px, pz] = pol(10.35, 1.27); plant(8, px, pz, 1.0, 'g', GY); const [qx, qz] = pol(10.8, 1.84); plant(3, qx, qz, 1.2, 'g', GY); }
  if (hat('Teppich_Gross')) rug(['#2f5a3a', '#1a2a1e', '#c9a240', '#5a8a5a'], 1.6, 3.6, 0, 10.0, Math.PI / 2, 9, GY + 0.014);
  else { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.6).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: rugTexture(['#2f5a3a', '#1a2a1e', '#c9a240', '#5a8a5a'], { seed: 9 }) })); m.position.set(0, GY + 0.014, 10.0); m.rotation.y = Math.PI / 2; group.add(m); extra.push(m); }

  // ================================================================ Flügel: Zauberladen und eigenes Zimmer (Wände, Böden, Balkendecken)
  for (const [R, s, ch] of [[SHOP, 1, 's'], [ROOM, -1, 'r']]) {
    const xi = s > 0 ? R.x0 : R.x1, xo = s > 0 ? R.x1 : R.x0, xr = s * RL * Math.cos(da), xa = Math.min(xi, xo), xb = Math.max(xi, xo), cx = (xa + xb) / 2;
    const fl = new MB(), ce = new MB(), wp = new MB(), wb = new MB();
    flatRect(fl, xa, R.z0, xb, R.z1, 0, 2.6, 1); flatRect(fl, Math.min(xr, xi) - 0.3, -DOOR, Math.max(xr, xi) + 0.3, DOOR, 0.004, 2.6, 1); flatRect(ce, xa, R.z0, xb, R.z1, R.h, 2.6, -1);
    for (const [ax, az, bx, bz] of [[xi, R.z0, xo, R.z0], [xo, R.z0, xo, R.z1], [xo, R.z1, xi, R.z1], [xi, R.z1, xi, DOOR], [xi, -DOOR, xi, R.z0]]) {
      const want = [cx - (ax + bx) / 2, 0, -(az + bz) / 2]; if (Math.abs(bx - ax) > 0.01) want[0] = 0; else want[2] = 0;
      flatWall(wp, ax, az, bx, bz, 1.15, R.h, 3, want); flatWall(wb, ax, az, bx, bz, 0, 1.15, 2.4, want);
      const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 2.4)), ang = Math.atan2(-(bz - az), bx - ax);
      if (hat('Wandpfosten')) {
        const A = V(ax, 0, az), B = V(bx, 0, bz), P = (k, y) => A.clone().lerp(B, k).setY(y);   // im Fenster des Zimmers (x = -14,5) steht kein Pfosten
        for (let i = 0; i <= n; i++) if (s > 0 || az !== bz || az > 0 || Math.abs(ax + (bx - ax) * i / n + 14.5) > 1.1) putM('Wandpfosten', new THREE.Matrix4().compose(P(i / n, 0), new THREE.Quaternion().setFromAxisAngle(UP, s > 0 ? ang : ang + Math.PI), V(1, R.h / 4.8, 1)), ch);
        for (let i = 0; i < n; i++) { putM('Deckenbalken', zwischen(P(i / n, 1.15), P((i + 1) / n, 1.15), 2.4, 'z', 0.16 / 0.24, 0.6), ch); putM('Deckenbalken', zwischen(P(i / n, R.h - 0.1), P((i + 1) / n, R.h - 0.1), 2.4, 'z', 0.2 / 0.24, 0.8), ch); }
        continue;
      }
      for (let i = 0; i <= n; i++) fixed.addGeo(new THREE.BoxGeometry(0.2, R.h, 0.2), darkWood, mtx(ax + (bx - ax) * i / n, R.h / 2, az + (bz - az) * i / n), ch);
      fixed.addGeo(new THREE.BoxGeometry(l, 0.16, 0.12), darkWood, mtx((ax + bx) / 2, 1.15, (az + bz) / 2, ang), ch);
      fixed.addGeo(new THREE.BoxGeometry(l, 0.2, 0.16), darkWood, mtx((ax + bx) / 2, R.h - 0.1, (az + bz) / 2, ang), ch);
    }
    flatWall(wp, xi, -DOOR, xi, DOOR, DOORH - 0.3, R.h, 3, [s, 0, 0]);
    // Zwickel über dem Spitzbogen: Der Durchgang ist rechteckig, der Bogen läuft spitz zu – zwischen Bogenrücken und Sturz
    // klaffte Luft. Eine Mauerscheibe in der Tiefe des Bogens füllt genau diese Flächen (Bogenlinie aus dem Modell gemessen).
    { const prof = archProfile('ArchGothic', 1.1, 1.05, 48), xs = s * (RL + 0.07);
      for (let i = 0; i < prof.length - 1; i++) { const y0 = prof[i][0], y1 = Math.min(DOORH, prof[i + 1][0]); if (y1 <= y0) continue; const half = Math.max(prof[i][1], prof[i + 1][1]) + 0.09; if (half >= DOOR - 0.02) continue;
        for (const [za, zb] of [[-DOOR, -half], [half, DOOR]]) for (const [dx, n] of [[-0.012, -s], [0.012, s]]) flatWall(wb, xs + dx * s, za, xs + dx * s, zb, y0, y1, 2.4, [n, 0, 0]); } }
    for (const z of [-DOOR, DOOR]) flatWall(wb, xr, z, xi, z, 0, DOORH, 2.4, [0, 0, -z]);   // Laibung des Durchgangs
    { const x0 = Math.min(xr, xi), x1 = Math.max(xr, xi), N = [-s * 0.86, -0.51, 0], u = (x, z) => [z / 2.4, x / 2.4];   // Sturz: zur Halle hin beleuchtet, sonst liegt über dem Bogen ein schwarzer Strich
      wb.quad([x0, DOORH, -DOOR], [x1, DOORH, -DOOR], [x1, DOORH, DOOR], [x0, DOORH, DOOR], [0, -1, 0], [u(x0, -DOOR), u(x1, -DOOR), u(x1, DOOR), u(x0, DOOR)], [N, N, N, N]); }
    for (const [mb, mat] of [[fl, planks], [ce, planksDark], [wp, plaster], [wb, brick]]) add(mb, mat, ch + '0');   // reicht bis in den Durchgang, deshalb eine eigene Zelle
    for (let x = xa + 1.7; x < xb; x += 2.2) if (hat('Deckenbalken')) { const k = 4, l = (R.z1 - R.z0) / k; for (let i = 0; i < k; i++) putM('Deckenbalken', new THREE.Matrix4().compose(V(x, R.h - 0.15, R.z0 + (i + 0.5) * l), new THREE.Quaternion(), V(1.2, 1.25, l / 2.4)), ch); } else fixed.addGeo(new THREE.BoxGeometry(0.24, 0.3, R.z1 - R.z0), darkWood, mtx(x, R.h - 0.15, 0), ch);
  }

  // ---------------- Zauberladen
  { const sx = SHOP.x1, wx = SHOP.x0, ch = 's';
    // Theke mit Auslage, dahinter der Händler
    put('Workbench', CX, 0, -1.02, Math.PI / 2, 1, ch); put('Workbench', CX, 0, 1.02, Math.PI / 2, 1, ch);
    put('ShelfSmallBottles', CX - 0.05, 0.92, -1.44, -Math.PI / 2, 1, ch); put('Scroll_1', CX - 0.1, 0.9, -0.2, 0.5, 1, ch); put('Scroll_2', CX + 0.1, 0.9, 0.2, 2, 1, ch); put('Potion_1', CX - 0.2, 0.9, 0.75, -Math.PI / 2, 1, ch); put('Potion_2', CX + 0.05, 0.9, 1.05, -Math.PI / 2, 1, ch); put('Potion_4', CX - 0.15, 0.9, 1.45, -Math.PI / 2, 1, ch);
    put('CoinPile', CX + 0.1, 0.9, -0.65, 0, 1, ch); put('Chalice', CX - 0.1, 0.9, 1.8, 0, 1, ch); put('BookStack_1', CX + 0.1, 0.9, -1.0, 1, 1, ch); put('CandleStick', CX - 0.15, 0.9, -0.55, 0, 1, ch);
    // Ostwand: zwei Regale, links und rechts Fenster mit Nachtblick und Vorhängen
    shelf(sx - 0.3, 0, -0.75, -Math.PI / 2, true, ch); shelf(sx - 0.3, 0, 0.75, -Math.PI / 2, true, ch);
    for (const z of [-3.1, 3.1]) nightWindow(sx - 0.07, 2.4, z, -Math.PI / 2, 1.7, 2.3, z > 0 ? 11 : 12, { moon: z < 0, curtain: 1.8, tint: 0x2c3c6c, chunk: ch });
    put('D_Chair', sx - 1.1, 0, 1.7, -Math.PI / 2 - 0.4, 1, ch);
    // Nordwand: Tafel des Zauberladens, links Fässer und Trankbord, rechts Kessel und Käfig
    put('Barrel', wx + 0.5, 0, -4.2, 0, 1, ch); put('Barrel', wx + 1.25, 0, -4.25, 1, 1, ch); put('CrateWooden', wx + 0.5, 0.926, -4.2, 0.3, 0.46, ch); if (hat('Kerzenstumpf')) { put('Kerzenstumpf', wx + 1.25, 0.93, -4.25, 0.4, 1, ch); put('Kerzenstumpf', wx + 1.12, 0.93, -4.33, 2, 0.7, ch); }
    put('ShelfArch', wx + 1.0, 2.3, SHOP.z0 + 0.01, 0, 1.1, ch); put('SmallBottles_1', wx + 0.8, 2.45, SHOP.z0 + 0.2, 0, 1.6, ch); put('SmallBottles_1', wx + 1.3, 2.45, SHOP.z0 + 0.2, 0, 1.6, ch); put('BookGroupSmall_3', wx + 1.0, 1.86, SHOP.z0 + 0.22, 0, 1, ch);
    put('Cauldron', sx - 1.0, 0, -3.9, 0, 0.95, ch); put('CageSmall', sx - 2.3, 0, -4.2, 0.4, 0.8, ch);
    put('ShelfArch', sx - 3.4, 2.3, SHOP.z0 + 0.01, 0, 1.1, ch); put('Potion_1', sx - 3.6, 2.42, SHOP.z0 + 0.2, 0, 1.3, ch); put('Potion_2', sx - 3.2, 2.42, SHOP.z0 + 0.2, 0, 1.3, ch); put('Potion_4', sx - 3.4, 1.86, SHOP.z0 + 0.2, 0, 1.3, ch);
    put('Banner_2', sx - 2.0, 3.5, SHOP.z0, -Math.PI / 2, 0.75, ch, { MI_Banner: 0x7a48b0 });
    // Südwand: Skin-Tafel, Puppe auf dem Sockel, Stoffbahnen, Schrank
    put('D_Pedestal2', DOLL[0], -0.52, DOLL[1], 0, V(0.62, 0.3, 0.62), ch); put('Cabinet', sx - 1.8, 0, SHOP.z1 - 0.32, Math.PI, V(1.2, 1.8, 1.2), ch); put('PegRack', sx - 3.4, 2.0, SHOP.z1 - 0.002, Math.PI, 1, ch);
    put('Banner1Cloth', wx + 0.8, 3.9, SHOP.z1 - 0.044, Math.PI, 1.25, ch, { MI_Banner: 0xb03040 }); put('Banner2Cloth', 16.15, 3.9, SHOP.z1 - 0.044, Math.PI, 1.25, ch, { MI_Banner: 0x2f7a4a });
    plant(8, wx + 0.45, 4.25, 1.3, ch); plant(4, sx - 0.55, 4.45, 1.0, ch);
    picture('portrait', 5, 0.8, 1.05, wx + 0.13, 2.3, -3.3, Math.PI / 2, ch); picture('lava', 2, 1.25, 0.9, wx + 0.13, 2.3, 3.3, Math.PI / 2, ch);
    put('Chandelier_hub', 15.6, SHOP.h + 0.1, 0, 0, 1.3, ch);
    rug(['#2a3a5a', '#1a2238', '#c9a240', '#5a6a9a'], 3.0, 6.0, 15.2, 0, 0, 3);
  }
  const BREW = V(SHOP.x1 - 1.0, 0.82, -3.9);
  const brew = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0x6aff8a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); brew.scale.setScalar(1.2); brew.position.copy(BREW); group.add(brew);

  // ---------------- Eigenes Zimmer
  { const rx = ROOM.x0, ex = ROOM.x1, ch = 'r';
    // Westwand: Spiegel mit Abbild auf dem Podest, Schrank
    put('D_Pedestal2', FIG[0], -0.52, FIG[1], 0, V(0.62, 0.3, 0.62), ch); put('Cabinet', rx + 0.35, 0, -2.9, Math.PI / 2, V(1.25, 1.9, 1.25), ch); plant(8, rx + 0.5, -4.2, 1.3, ch); plant(6, rx + 0.6, 4.2, 1.0, ch);
    // Nordwand: Stabständer-Tafel mit ausgestelltem Stab, Schreibtisch unter dem Fenster
    put('Stool', -18.7, 0, -4.1, 0, 1, ch); if (hat('Stabhalter')) putM('Stabhalter', mtx(-18.7, 0.582, -4.1), ch); else fixed.addGeo(new THREE.CylinderGeometry(0.045, 0.08, 0.07, 10), gold, mtx(-18.7, 0.617, -4.1), ch);   // Hocker mit Halter für den ausgestellten Stab
    put('TableLarge', -14.5, 0, -4.0, 0, V(0.62, 1, 0.85), ch); put('Chair_1', -14.5, 0, -3.25, Math.PI, 1, ch); put('MD_BookOpen', -14.7, 0.81, -3.95, 0.3, 0.3, ch); put('CandleStick', -13.85, 0.81, -4.0, 0, 1, ch); put('Scroll_1', -14.2, 0.81, -3.8, 1, 1, ch); put('Bottle_1', -15.15, 0.81, -4.05, 0, 0.8, ch);
    nightWindow(-14.5, 2.5, ROOM.z0 + 0.07, 0, 1.7, 2.1, 21, { moon: true, curtain: 2.0, chunk: ch });
    put('Banner_2', -20.0, 3.5, ROOM.z0, -Math.PI / 2, 0.75, ch, { MI_Banner: 0x3558b0 });
    // Ostwand (nördlich der Tür): Kamin mit Sessel
    picture('portrait', 2, 0.75, 1.0, ex - 0.13, 3.0, HEARTH[1], -Math.PI / 2, ch);
    sessel(-13.6, -2.2, 2.05, 0x7a2430, ch); plant(4, ex - 0.3, 2.0, 1.0, ch);
    put('CandleStickTriple_hub', ex - 0.75, 2.0, HEARTH[1] + 0.7, Math.PI / 2, 1, ch); put('BookGroupSmall_2', ex - 0.75, 2.0, HEARTH[1] - 0.6, Math.PI / 2, 1, ch);
    // Südwand: Lesepult-Tafel mit Pult, Bett mit Nachttisch
    put('BookStand', -15.0, 0, 4.0, Math.PI, 1, ch); put('BedTwin1', BED[0], 0, BED[1], 0, 1, ch); put('NightstandShelf', BED[0] - 1.35, 0, 4.4, Math.PI, 1, ch); put('CandleStick', BED[0] - 1.35, 1.21, 4.4, 0, 1, ch); put('BookStack_1', BED[0] - 1.35, 0.46, 4.4, Math.PI, 0.9, ch);
    picture('wiese', 6, 1.3, 0.95, BED[0], 2.5, ROOM.z1 - 0.13, Math.PI, ch); put('Banner_1', -19.6, 3.6, ROOM.z1, Math.PI / 2, 0.75, ch, { MI_Banner: 0xb03040 });
    put('BookStack_2', BED[0] - 1.3, 0, 3.3, 1, 1.5, ch);
    put('Chandelier_hub', -16.4, ROOM.h + 0.1, 0.4, 0, 1.1, ch);
    rug(['#5a1a2c', '#2a1420', '#c9a240', '#8a2a3a'], 3.2, 5.4, -16.8, 0, Math.PI / 2, 4); rug(['#2f5a3a', '#1a2a1e', '#c9a240', '#5a8a5a'], 1.5, 2.4, -13.6, -2.7, 0.5, 6);
  }
  fireplace(HEARTH[0], HEARTH[1], -Math.PI / 2, 0.78, 'r');
  // Spiegel: goldener Rahmen mit schimmernder Fläche, davor das eigene Abbild
  const mirror = new THREE.Group(); mirror.position.set(ROOM.x0 + 0.1, 0, FIG[1]); mirror.rotation.y = Math.PI / 2; group.add(mirror);
  { const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.8, 0.08), gold); frame.position.y = 1.55; if (hat('Spiegel')) putM('Spiegel', mtx(mirror.position.x, 0, mirror.position.z, mirror.rotation.y), 'r'); else mirror.add(frame);
    const glassM = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 2.58), new THREE.ShaderMaterial({ fog: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float t; varying vec2 vU; void main(){ float w = sin(vU.y * 9.0 + t * 0.7) * 0.5 + sin((vU.x + vU.y) * 14.0 - t) * 0.5; vec3 c = mix(vec3(0.16,0.22,0.36), vec3(0.42,0.55,0.75), vU.y * 0.7 + w * 0.08); gl_FragColor = vec4(c, 1.0); }' }));
    glassM.position.set(0, 1.55, 0.045); mirror.add(glassM); mirror.userData.glass = glassM; }

  // ---------------- Einrichtung: was Laden und Zimmer wohnlich macht (nur mit dem Kit Mondschloss, ohne den gemeinsamen Würfel)
  if (hat('TableLarge')) {
    // Laterne an zwei Kettengliedern unter einem Deckenbalken
    const ampel = (x, y, z, ch) => { for (let k = 0; k < 3; k++) putM('Schilderkette', mtx(x, y - 0.2 - k * 0.41, z, k * 1.57), ch); const m = mtx(x, y - 1.92, z, 0.4); putM('Laterne', m, ch); for (const l of lichter('Laterne')) { const q = V(...l).applyMatrix4(m); glanz.push(q.x, q.y, q.z); } };
    { const ch = 's';   // Alchemietisch zwischen Tafel und Käfig
      put('TableLarge', 17.75, 0, -4.25, 0, V(0.62, 1, 0.75), ch); put('MD_BookOpen', 17.62, 0.81, -4.1, 0.15, 0.3, ch); put('SmallBottles_1', 18.35, 0.81, -4.42, 0, 1.5, ch); put('Potion_2', 17.08, 0.81, -4.42, 0.4, 1.3, ch); put('Potion_4', 17.3, 0.81, -4.45, 1, 1.2, ch); put('CandleStickTriple_hub', 17.85, 0.81, -4.47, 0, 0.8, ch); put('Chalice', 18.36, 0.81, -4.05, 0, 1, ch); put('Scroll_1', 17.1, 0.81, -4.08, 0.5, 1, ch);
      put('CrateWooden', 17.35, 0.03, -4.4, 0.1, 0.5, ch); put('Stool', 18.0, 0, -3.3, 0.6, 0.9, ch);
      // Auslagetisch neben dem Eingang
      const b = AUSLAGE; put('Tisch_Rund', 12.9, 0, b, 0, 0.6, ch);
      put('Sanduhr', 12.72, 0.69, b - 0.1, 0.3, 0.9, ch); put('SmallBottles_1', 13.12, 0.69, b - 0.24, 0.2, 1.4, ch); put('CandleStick', 12.94, 0.69, b + 0.3, 0, 1, ch); put('CoinPile', 13.24, 0.69, b + 0.12, 0, 1, ch);
      for (const [x, z] of [[13.35, 2.1], [13.35, -2.0], [19.95, 2.6], [17.75, -2.9]]) ampel(x, SHOP.h - 0.33, z, ch); }
    { const ch = 'r';   // eigenes Regal unter der roten Fahne, Bank unter der blauen, Krimskrams auf dem Schrank
      putM('Bookcase_2_hub_C', mtx(-19.95, 0, ROOM.z1 - 0.22, Math.PI, V(0.92, 0.88, 0.95)), ch); putM('Globusmond', mtx(-20.3, 2.07 + 0.15, ROOM.z1 - 0.26, 0.7, 0.15), ch); put('BookStack_1', -19.75, 2.07, ROOM.z1 - 0.26, 0.5, 1, ch);
      put('Bench', -19.9, 0, -4.48, 0, V(0.6, 0.9, 0.9), ch); put('BookStack_2', -20.35, 0.49, -4.48, 0.9, 1.1, ch); putM('Teppich_Rund', mtx(-19.6, 0.012, 3.2, 0.3, 0.8), ch, { t: 0x5a8a5a });
      put('Armillar', ROOM.x0 + 0.33, 1.8, -3.35, 0.4, 0.4, ch); put('BookStack_1', ROOM.x0 + 0.33, 1.9, -2.55, 1.1, 1, ch);
      putM('Luftschiff', mtx(-14.4, 3.15, 0.7, 0.9, 0.62), ch); putM('Schilderkette', mtx(-14.4, 3.83, 0.7), ch); putM('Schilderkette', mtx(-14.4, 4.24, 0.7, 1.57), ch);   // Modell-Luftschiff über dem Weg zum Bett
      for (const [x, z] of [[-19.9, 2.9], [-19.9, -2.7], [-15.5, 3.0]]) ampel(x, ROOM.h - 0.33, z, ch); }
    { // Gestell der Tafel am Globus: zwei Pfosten auf Querfüßen; die Rückseite der Tafel zeigt eine Sternkarte (sternenwerk.js)
      const { x, z, ry, w } = TAFEL, T = mtx(x, 0, z, ry), hin = (lx, ly, lz, ax = null, ang = 0, sc = V(1, 1, 1)) => T.clone().multiply(new THREE.Matrix4().compose(V(lx, ly, lz), new THREE.Quaternion().setFromAxisAngle(ax || UP, ang), sc)), P = (lx, ly, lz) => V(lx, ly, lz).applyMatrix4(T);
      for (const k of [-1, 1]) { const lx = k * (w / 2 - 0.16); putM('Gelaenderpfosten', hin(lx, 0.04, -0.1, null, 0, V(1.15, 0.98, 1.15)), 'h'); putM('Deckenbalken', zwischen(P(lx, 0.05, -0.42), P(lx, 0.05, 0.3), 2.4, 'z', 0.55, 0.42), 'h'); }
      putM('Deckenbalken', zwischen(P(-w / 2 + 0.16, 0.32, -0.1), P(w / 2 - 0.16, 0.32, -0.1), 2.4, 'z', 0.4, 0.32), 'h'); }
  }

  { const [x,z] = pol(10.5,-Math.PI/2+.2);
    put('Armillar',x-.271,GY+.57,z-.142,0,.62,'g');
  }
  put('Feder',-14.27,.815,-4.41,0,.78,'r');
  put('Sanduhr',-15.15,.815,-4.06,0,.72,'r');
  // ---- Neue Möbel: Standuhr, Harfe, Zauberschach, Schaukelstuhl mit Tee, Aquarium, Alraunen, Besen, Grammophon, Blumenampeln
  for (const [n, x, z, rot, s, ch] of NEU) if (hat(n)) { if (n !== 'Grammophon') { put(n, x, 0, z, rot, s, ch); continue; } put('Tisch_Rund', x, 0, z, 0, 0.56, ch); putM(n, mtx(x, boxOf('Tisch_Rund').max.y * 0.56, z, rot, s), ch); }
  if (hat('Teeservice')) { put('Tisch_Rund', TEE[0], 0, TEE[1], 0, 0.5, 'h'); putM('Teeservice', mtx(TEE[0], boxOf('Tisch_Rund').max.y * 0.5, TEE[1], 0.6, 0.9), 'h'); }
  if (hat('Alraunen')) { put('Bench', ALRAUNEN[0], 0, ALRAUNEN[1], Math.PI / 2, 1, 's'); putM('Alraunen', mtx(ALRAUNEN[0], boxOf('Bench').max.y, ALRAUNEN[1], Math.PI / 2), 's'); }
  if (hat('Blumenampel')) for (const [x, z, y, ch] of AMPELN) putM('Blumenampel', mtx(x, y, z, r() * 6.28), ch);
  for (const p of lib.SH_MD_BookOpen.parts) p.mat.side = THREE.DoubleSide;
  { let y0 = 0; const S = new Spuren({ hoehe: () => y0 + 0.012, frei: () => true, seed: 11, ton: 0x6a5140, kraft: 1, rand: 0, weit: 30 }), v = V();
    for (const [n, m] of steht) {
      const B = boxOf(n), e = m.elements, kx = Math.hypot(e[0], e[2]), kz = Math.hypot(e[8], e[10]), hx = (B.max.x - B.min.x) / 2 * kx, hz = (B.max.z - B.min.z) / 2 * kz, offen = /Table|Tisch|Workbench|Bench|Stool|Chair|Sessel/.test(n); v.set((B.min.x + B.max.x) / 2, 0, (B.min.z + B.max.z) / 2).applyMatrix4(m); y0 = e[13] > 1 ? GY : 0;
      const rund = /Pflanze|Candelabrum|CandleStickStand|ColumnRound|Fernrohr|Tisch_Rund/.test(n) ? (/Pflanze/.test(n) ? 0.5 : 0.8) : 0.95; S.schatten(v.x, v.z, Math.atan2(e[8], e[10]), hx * rund, hz * rund, offen ? 0.72 : 0.9, 0.14 + 0.1 * Math.min(2, hx + hz));
    }
    y0 = 0; for (const [x, z] of [DOLL, FIG]) S.schatten(x, z, 0, 0.46, 0.46, 0.95, 0.4); S.schatten(0, 0, 0, 0.66, 0.66, 0.95, 0.75);   // Puppensockel und Fuß des Globus
    // Fuß der Wände in Laden und Zimmer; an der Wand zur Halle bleibt der Durchgang frei
    for (const [q, tuer] of [[SHOP, 1], [ROOM, -1]]) { const x0 = Math.min(q.x0, q.x1) + 0.1, x1 = Math.max(q.x0, q.x1) - 0.1, z0 = q.z0 + 0.1, z1 = q.z1 - 0.1, E = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]; for (let i = 0; i < 4; i++) { const a = E[i], b = E[(i + 1) % 4]; if (i === (tuer > 0 ? 3 : 1)) { const d = 1.45, s = Math.sign(b[1] - a[1]); S.kante(...a, a[0], -d * s, 0.55, 0.6); S.kante(a[0], d * s, ...b, 0.55, 0.6); } else S.kante(...a, ...b, 0.55, 0.6); } }
    S.build(group); }
  const chunks = fixed.build(group);
  void chunks;

  // ================================================================ Licht: warm von innen, kühl vom Mond
  group.add(new THREE.HemisphereLight(0xffe6c4, 0x927660, 1.05));
  const lights = [[0, 7.0, 0, 0xffd9a0, 26, 44], [0, 1.5, -RL + 1.9, 0xff9a4a, 11, 15], [15.6, 3.5, 0, 0xffcf90, 9, 15], [-15.2, 3.2, -0.8, 0xffc080, 9, 15]].map(([x, y, z, c, i, d]) => { const l = new THREE.PointLight(c, i, d, 0.9); l.position.set(x, y, z); l.userData.base = i; group.add(l); return l; });
  const moonLight = new THREE.DirectionalLight(0x9ab6ff, 0.55); moonLight.position.copy(MOON_DIR).multiplyScalar(40).add(V(0, HL, 0)); group.add(moonLight);
  // Mondlicht fällt durch die Kuppel: zarter Lichtkegel und heller Fleck auf dem Mosaik
  const pool = V(1.3, 0, 3.1);
  { const top = pool.clone().addScaledVector(MOON_DIR, (HL + 4) / MOON_DIR.y), mid = pool.clone().add(top).multiplyScalar(0.5), len = top.distanceTo(pool);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.5, len, 24, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float t; varying vec2 vU; void main(){ float a = (0.05 + 0.02 * sin(vU.x * 50.0 + t * 0.2)) * smoothstep(1.0, 0.55, vU.y) * smoothstep(0.0, 0.12, vU.y); gl_FragColor = vec4(vec3(0.55, 0.68, 1.0) * a, 1.0); }' }));
    shaft.position.copy(mid); shaft.quaternion.setFromUnitVectors(UP, MOON_DIR); shaft.renderOrder = 6; group.add(shaft); mirror.userData.shaft = shaft;
    const spot = new THREE.Mesh(new THREE.CircleGeometry(3.0, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: GLOW, color: 0x7a9cff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); spot.position.set(pool.x, 0.02, pool.z); spot.renderOrder = 4; group.add(spot); mirror.userData.spot = spot; }
  // Laternen unter der Empore: hängen an Ketten, mit Kerze darin (vorher schwebten hier nur Lichtpunkte)
  const late = new StaticBatch({ cell: 3.5, verdeckt, ...weite });   // was nach dem großen Zusammenfassen noch dazukommt (Laternen, Wachsstümpfe)
  { const iron = new THREE.MeshLambertMaterial({ color: 0xb48a3c, emissive: 0x5a3e12 }), parts = [], K = 1.7;   // Messing, das im Kerzenschein glänzt
    const P = (g, x, y, z) => { g.translate(x, y, z); g.scale(K, K, K); parts.push(g); };
    P(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 5), 0, 0.29, 0); P(new THREE.ConeGeometry(0.15, 0.11, 4).rotateY(Math.PI / 4), 0, 0.15, 0); P(new THREE.BoxGeometry(0.21, 0.025, 0.21), 0, -0.175, 0); P(new THREE.BoxGeometry(0.2, 0.018, 0.2), 0, 0.09, 0);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) P(new THREE.BoxGeometry(0.016, 0.27, 0.016), a * 0.092, -0.04, b * 0.092);
    for (let i = 0; i < 16; i++) { if (i === 12) continue;   // hinge genau vor dem Gemälde über dem Kamin
      const [x, z] = pol(GR + 0.75, i / 16 * Math.PI * 2 + 0.02), m = mtx(x, GY - 0.95, z, -i / 16 * Math.PI * 2); if (hat('Laterne')) { lege(late, 'Laterne', m, 'h'); for (const l of lichter('Laterne')) { const q = V(...l).applyMatrix4(m); glanz.push(q.x, q.y, q.z); } continue; } for (const g of parts) late.addGeo(g, iron, m, 'h'); candle(x, GY - 1.069, z, true); } }   // Wachsstumpf steht auf der Bodenplatte
  // ---- Schwebender Lichterkranz über dem Globus und wandernde Irrlichter
  const crown = new THREE.Group(); crown.position.y = 7.3; group.add(crown);
  if (hat('Lichterkranz')) { crown.add(gruppe('Lichterkranz')); const pts = lichter('Lichterkranz').flat(), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); crown.add(new THREE.Points(pg, new THREE.PointsMaterial({ map: GLOW, color: 0xffd890, size: 0.8, opacity: 0.8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); }
  else { crown.add(new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.07, 6, 64).rotateX(Math.PI / 2), gold)); crown.add(new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.045, 6, 48).rotateX(Math.PI / 2), bronze));
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2, p0 = V(Math.cos(a) * 3.1, 0, Math.sin(a) * 3.1), p1 = V(0, HL + DH - 0.05 - 7.3, 0), d = p1.clone().sub(p0), m = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, d.length(), 4), bronze); m.position.copy(p0).add(p1).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); crown.add(m); }   // hängt an vier Ketten von der Kuppelspitze
    const cg = new THREE.OctahedronGeometry(0.16), cm = new THREE.MeshBasicMaterial({ color: 0xffe2a0, fog: false }); const pts = [];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const c = new THREE.Mesh(cg, cm); c.position.set(Math.cos(a) * 3.1, -0.28, Math.sin(a) * 3.1); c.scale.y = 1.5; crown.add(c); pts.push(Math.cos(a) * 3.1, -0.28, Math.sin(a) * 3.1); }
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2; const c = new THREE.Mesh(cg, cm); c.position.set(Math.cos(a) * 2.2, 0.15, Math.sin(a) * 2.2); c.scale.setScalar(0.7); crown.add(c); pts.push(Math.cos(a) * 2.2, 0.15, Math.sin(a) * 2.2); for (const s of [0, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 4), bronze); const a2 = (i + 0.5 + (s ? 0.5 : -0.5)) / 6 * Math.PI * 2; m.position.set((Math.cos(a) * 2.2 + Math.cos(a2) * 3.1) / 2, 0, (Math.sin(a) * 2.2 + Math.sin(a2) * 3.1) / 2); m.lookAt(Math.cos(a2) * 3.1, 0, Math.sin(a2) * 3.1); m.rotateX(Math.PI / 2); crown.add(m); } }
    buendeln(crown);   // 40 Einzelteile, die sich nur gemeinsam drehen: ein Netz je Stoff
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); crown.add(new THREE.Points(pg, new THREE.PointsMaterial({ map: GLOW, color: 0xffd890, size: 1.1, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); }
  const WISPS = 16, wispPos = new Float32Array(WISPS * 3), wispCol = new Float32Array(WISPS * 3), wisps = [];
  for (let i = 0; i < WISPS; i++) { wisps.push({ r: 2.5 + r() * 5.5, y: 3.2 + r() * 6.5, a: r() * 6.28, sp: (0.04 + r() * 0.07) * (r() < 0.5 ? 1 : -1), ph: r() * 6.28, bob: 0.3 + r() * 0.6 }); const c = new THREE.Color(r() < 0.7 ? 0xffd890 : 0x9ad8ff); wispCol.set([c.r, c.g, c.b], i * 3); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wispPos, 3).setUsage(THREE.DynamicDrawUsage)); wg.setAttribute('color', new THREE.BufferAttribute(wispCol, 3));
  const wispPts = new THREE.Points(wg, new THREE.PointsMaterial({ map: GLOW, vertexColors: true, size: 0.75, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); wispPts.frustumCulled = false; group.add(wispPts);
  // schwebende Bücher
  const floaters = [];
  for (let i = 0; i < 5; i++) { const b = hat('Flatterbuch') ? gruppe('Flatterbuch', { takt: i * 1.7 }) : instantiate('SH_MD_BookOpen'); b.scale.setScalar(0.3); const f = { o: b, r: 3.6 + r() * 2.4, y: 4.4 + r() * 2.2, a: i / 5 * 6.28 + r(), sp: 0.05 + r() * 0.05, ph: r() * 6 }; group.add(b); floaters.push(f); }
  // Kerzen: Wachsstumpf (wo das Modell keinen hat), eine kleine flackernde Flamme und ein zarter Lichthof.
  // Vorher verdeckte ein großer Leuchtpunkt die Kerze ganz – man sah nur schwebende Kugeln.
  { const wax = new THREE.MeshLambertMaterial({ color: 0xf2e2ba, emissive: 0x3a2c14 }), wg = new THREE.CylinderGeometry(0.02, 0.023, 0.13, 7).translate(0, -0.09, 0);
    for (let i = 0; i < waxSpots.length; i += 3) late.addGeo(wg, wax, mtx(waxSpots[i], waxSpots[i + 1], waxSpots[i + 2]), 'h');
    late.build(group); }
  const flameMat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, fog: false,
    vertexShader: `uniform float uT; varying float vH;
      void main() { vec3 p = position; vec4 c = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float ph = c.x * 7.3 + c.z * 5.1 + c.y * 3.7, k = clamp((p.y + 0.02) / 0.07, 0.0, 1.0); vH = k;
        p.y *= 1.0 + 0.24 * sin(uT * 9.0 + ph) * k; p.x += 0.007 * sin(uT * 6.3 + ph * 1.7) * k * k; p.z += 0.006 * cos(uT * 5.1 + ph) * k * k;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying float vH; void main() { vec3 col = mix(vec3(1.0, 0.93, 0.62), vec3(1.0, 0.5, 0.1), smoothstep(0.25, 1.0, vH)); gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
      }` });
  if (feuerDa()) { const l = []; for (let i = 0; i < flames.length; i += 3) l.push(...feuer({ x: flames[i], y: flames[i + 1] - 0.018, z: flames[i + 2], bx: 0.03, h: 0.082, art: KERZE })); if (l.length) { const m = feuerMesh(l); m.frustumCulled = false; group.add(m); extra.push(m); } }
  else { const fgeo = new THREE.LatheGeometry([[0.0001, -0.02], [0.012, -0.012], [0.016, 0.002], [0.011, 0.022], [0.0001, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 6);
    const n = flames.length / 3, im = new THREE.InstancedMesh(fgeo, flameMat, n), m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) im.setMatrixAt(i, m4.makeTranslation(flames[i * 3], flames[i * 3 + 1] + 0.005, flames[i * 3 + 2]));
    im.frustumCulled = false; group.add(im); extra.push(im); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute([...flames.map((v, i) => i % 3 === 1 ? v + 0.02 : v), ...glanz], 3));
  const flameGlow = new THREE.Points(fg, new THREE.PointsMaterial({ map: GLOW, color: 0xffb860, size: 0.34, opacity: 0.5, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); flameGlow.frustumCulled = false; group.add(flameGlow);

  // ================================================================ Globus
  const globe = new THREE.Group(); group.add(globe);
  { const base = hat('D_Pedestal2') ? gruppe('D_Pedestal2') : instantiate('SH_D_Pedestal2'); base.scale.set(0.76, 0.52, 0.76); globe.add(base); }
  const GYC = 2.7, GRAD = 1.28;
  const compass = instantiate('SH_Globus'); compass.position.y = GYC; globe.add(compass);
  const ball = compass.children.find(m => m.material.name === 'SH_Weltkarte');
  const map = ball.material.map;
  ball.material = new THREE.MeshPhongMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.38, shininess: 31, specular: 0x1b2533 });
  for (const mesh of compass.children) if (mesh !== ball) mesh.material.side = THREE.DoubleSide;
  // nod neigt die Kugel zum Betrachter (hohe und tiefe Breiten), tilt ist die feste Achsneigung, ball dreht sich um die Achse
  const nod = new THREE.Group(); nod.position.y = GYC; globe.add(nod);
  const tilt = new THREE.Group(); tilt.rotation.z = 0.41; nod.add(tilt); tilt.add(ball);
  if (hat('Globusgestell')) { for (const mesh of [...compass.children]) compass.remove(mesh); compass.add(gruppe('Globusgestell')); }   // die Weltkugel selbst bleibt
  // Weltkarte mit allen fünf Regionen (Frostkontinent mit Wappen, Wüstenkontinent im Südosten); bis sie geladen ist, bleibt die alte
  new THREE.TextureLoader().load('assets/weltkarte.jpg', (tx) => {
    tx.flipY = false; tx.colorSpace = map.colorSpace; tx.wrapS = map.wrapS; tx.wrapT = map.wrapT; tx.anisotropy = Math.max(4, map.anisotropy || 1);
    ball.material.map = tx; ball.material.emissiveMap = tx; ball.material.needsUpdate = true; map.dispose();
  });
  const RING = new THREE.RingGeometry(0.82, 1, 40);
  const markers = LEVELS.map(l => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffd870, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
    const c = Math.cos(l.lat), n = V(Math.cos(l.lon) * c, Math.sin(l.lat), -Math.sin(l.lon) * c); m.position.copy(n).multiplyScalar(GRAD + 0.03); m.scale.setScalar(0.3); ball.add(m);
    m.userData.n = n; m.userData.rings = [0, 1].map(() => { const g = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color: 0xffe890, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
      g.position.copy(n).multiplyScalar(GRAD + 0.006); g.quaternion.setFromUnitVectors(V(0, 0, 1), n); g.visible = false; ball.add(g); return g; });
    return m;
  });
  const globeGlow = new THREE.PointLight(0x9ad0ff, 5, 9, 1.2); globeGlow.position.set(0, GYC, 0); group.add(globeGlow);
  let selLevel = 0, spin = -2.08, spinTarget = null, selT = 9;
  const lastCam = V(2.2, 1.6, 3.0), aimV = V(), aimH = V(), aimK = V(), aimD = V(), aimQ = new THREE.Quaternion(), aimTQ = new THREE.Quaternion(), aimSQ = new THREE.Quaternion(), aimNQ = new THREE.Quaternion();
  const TILTQ = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.41), Y_AX = V(0, 1, 0);
  const aimAt = (l) => {
    // Blickrichtung vom Globus zum Spieler (steht er weit weg, gilt der Platz vor der Tafel)
    aimV.copy(lastCam).sub(V(0, GYC, 0)); if (aimV.length() > 7) aimV.set(2.2, 1.6 - GYC, 3.0); aimV.normalize();
    aimH.set(aimV.x, 0, aimV.z).normalize(); aimK.set(aimH.z, 0, -aimH.x);   // waagrechte Achse quer zur Blickrichtung
    const c = Math.cos(l.lat), p = V(Math.cos(l.lon) * c, Math.sin(l.lat), -Math.sin(l.lon) * c);
    let best = -9, bs = 0, bn = 0;
    for (let n = -0.8; n <= 0.801; n += 0.05) { aimNQ.setFromAxisAngle(aimK, n);
      for (let k = 0; k < 180; k++) { const sp = k * Math.PI / 90; aimSQ.setFromAxisAngle(Y_AX, sp); aimQ.copy(aimNQ).multiply(TILTQ).multiply(aimSQ);
        const sc = aimD.copy(p).applyQuaternion(aimQ).dot(aimV) - Math.abs(n) * 0.04; if (sc > best) { best = sc; bs = sp; bn = n; } } }
    spinTarget = spin + Math.atan2(Math.sin(bs - spin), Math.cos(bs - spin)); aimTQ.setFromAxisAngle(aimK, bn);
  };
  // ---- Der Globus lebt: ziehende Wolken, leuchtende Lufthülle, funkelnde Lichter der Städte, ein kleiner Mond,
  // dazu Luftschiffe und Drachen, die ihn umkreisen
  const globeT = { value: 0 };
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(GRAD * 1.018, 40, 24), hatHimmel(['dunst']) ? globusWolken(globeT) : new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: globeT },
    vertexShader: 'varying vec3 vO; varying vec3 vN; varying vec3 vV; void main(){ vO = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float t; varying vec3 vO; varying vec3 vN; varying vec3 vV; ${NOISE}
      void main(){ vec3 o = normalize(vO); float c = fbm(o * 3.2 + vec3(t * 0.02, 0.0, t * 0.013)) * 0.7 + fbm(o * 8.0 - vec3(0.0, t * 0.01, t * 0.02)) * 0.3; float a = smoothstep(0.5, 0.72, c) * (1.0 - smoothstep(0.75, 1.0, abs(o.y)) * 0.4);
        float l = 0.75 + 0.25 * max(0.0, dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(1.0, 0.99, 0.96) * l, a * 0.23); }` }));
  tilt.add(clouds);
  const air = new THREE.Mesh(new THREE.SphereGeometry(GRAD * 1.1, 40, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, uniforms: { t: globeT },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float t; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(max(0.0, dot(normalize(vN), -normalize(vV))), 2.4); gl_FragColor = vec4(vec3(0.35, 0.65, 1.0) * f * (1.5 + 0.2 * sin(t * 1.3)), 1.0); }' }));
  tilt.add(air);
  { // Lichter auf der Oberfläche: funkeln jedes in eigenem Takt und drehen sich mit dem Globus
    const N = 90, pos = new Float32Array(N * 3), dat = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { const u = r() * 1.7 - 0.85, a = r() * 6.283, c = Math.sqrt(1 - u * u); pos.set([Math.cos(a) * c * (GRAD + 0.012), u * (GRAD + 0.012), Math.sin(a) * c * (GRAD + 0.012)], i * 3); dat.set([r() * 6.283, 0.8 + r() * 2.2], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('dat', new THREE.BufferAttribute(dat, 2));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: globeT },
      vertexShader: 'attribute vec2 dat; uniform float t; varying float vA; void main(){ vA = pow(0.5 + 0.5 * sin(t * dat.y + dat.x), 3.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = (10.0 + 26.0 * vA) / max(0.5, -mv.z); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vA; void main(){ vec2 p = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(p)); gl_FragColor = vec4(vec3(1.0, 0.86, 0.5) * a * a * (0.25 + vA), 1.0); }' }));
    m.frustumCulled = false; ball.add(m); }
  // kleiner Mond auf geneigter Bahn
  const gMoon = hat('Globusmond') ? new THREE.Group() : new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), new THREE.MeshLambertMaterial({ color: 0xd8d4c8, emissive: 0x3a3a44, flatShading: true })); if (hat('Globusmond')) { const m = gruppe('Globusmond'); m.scale.setScalar(0.11); gMoon.add(m); } tilt.add(gMoon);
  { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xcfe0ff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.5 })); s.scale.setScalar(0.5); gMoon.add(s); }
  // Luftschiffe (Ballon, Gondel, Laterne) und Drachen (schlagende Flügel) auf eigenen Kreisbahnen
  const flyers = [];
  { const hull = new THREE.SphereGeometry(1, 10, 8), box = new THREE.BoxGeometry(1, 1, 1), cone = new THREE.ConeGeometry(1, 1, 6).rotateX(Math.PI / 2);
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.05, 0, 0, -0.06, 0.13, 0.01, -0.04], 3)); wing.computeVertexNormals();
    const cols = [0xc04030, 0x3a70c0, 0xd8a030];
    const mk = (kind, i) => { const g = new THREE.Group(), neu = hat('Luftschiff');
      if (neu) { const m = gruppe(kind === 'schiff' ? 'Luftschiff' : 'Globusdrache', { ton: kind === 'schiff' ? [0xe05848, 0x4a88e0, 0xf0b840][i % 3] : i % 2 ? 0x4ab070 : 0xc84a38, takt: i * 2.3 }); m.scale.setScalar(kind === 'schiff' ? 0.1 : 0.2); g.add(m); if (kind === 'schiff') { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffd080, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); l.scale.setScalar(0.09); l.position.set(0, -0.0035, 0.0405); g.add(l); } }
      else if (kind === 'schiff') { const b = new THREE.Mesh(hull, new THREE.MeshLambertMaterial({ color: cols[i % 3], emissive: 0x201008 })); b.scale.set(0.035, 0.035, 0.075); b.position.y = 0.035; const k = new THREE.Mesh(box, darkWood); k.scale.set(0.02, 0.014, 0.045); k.position.y = -0.012; const f = new THREE.Mesh(box, gold); f.scale.set(0.004, 0.03, 0.02); f.position.set(0, 0.035, -0.075);
        const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffd080, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); l.scale.setScalar(0.09); l.position.set(0, -0.012, 0.03); g.add(b, k, f, l); }
      else { const mat = new THREE.MeshLambertMaterial({ color: i % 2 ? 0x3a8a5a : 0xa03a2a, emissive: 0x180c08, side: THREE.DoubleSide }); const body = new THREE.Mesh(cone, mat); body.scale.set(0.014, 0.014, 0.1); const tail = new THREE.Mesh(cone, mat); tail.scale.set(0.007, 0.007, 0.08); tail.position.z = -0.08; tail.rotation.x = Math.PI;
        const wl = new THREE.Mesh(wing, mat), wr = new THREE.Mesh(wing, mat); wr.scale.x = -1; g.add(body, tail, wl, wr); g.userData.wings = [wl, wr]; }
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 2 - 1, r() * 6.283, r() * 2 - 1));
      flyers.push({ g, q, rad: GRAD + 0.24 + r() * 0.16, sp: (kind === 'schiff' ? 0.16 : 0.4) * (r() < 0.5 ? 1 : -1) * (0.8 + r() * 0.4), ph: r() * 6.283, bob: r() * 6.283 }); tilt.add(g); };
    for (let i = 0; i < 3; i++) mk('schiff', i); for (let i = 0; i < 2; i++) mk('drache', i); }
  const fP = V(), fF = V(), fU = V(), fR = V(), fM = new THREE.Matrix4();
  const animGlobe = (t) => {
    globeT.value = t; clouds.rotation.y = spin * 1.25 + t * 0.03; gMoon.position.set(Math.cos(t * 0.35) * 1.95, Math.sin(t * 0.35) * 0.5, Math.sin(t * 0.35) * 1.95); gMoon.rotation.y = t * 0.5;
    for (const f of flyers) { const a = f.ph + t * f.sp, rr = f.rad + Math.sin(t * 0.7 + f.bob) * 0.03, dir = Math.sign(f.sp);
      fP.set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(f.q); fF.set(-Math.sin(a) * dir, 0, Math.cos(a) * dir).applyQuaternion(f.q); fU.copy(fP); fR.crossVectors(fU, fF).normalize();
      f.g.position.copy(fP).multiplyScalar(rr); f.g.quaternion.setFromRotationMatrix(fM.makeBasis(fR, fU, fF));
      const w = f.g.userData.wings; if (w) { const fl = Math.sin(t * 9 + f.bob) * 0.7; w[0].rotation.z = fl; w[1].rotation.z = -fl; } }
  };

  // ================================================================ Figuren: Abbild im Spiegel, Puppe im Skin-Laden, Händler
  let wandShow = null, wandCharm = null, schauId = 'standard', schauT = 99;
  const figure = new MageFigure(0.9); figure.root.position.set(FIG[0], 0.19, FIG[1]); figure.root.rotation.y = Math.PI / 2; group.add(figure.root);
  const doll = new MageFigure(0.9); doll.root.position.set(DOLL[0], 0.19, DOLL[1]); doll.root.rotation.y = Math.PI + 0.5; group.add(doll.root);
  figure.sockel = doll.sockel = 0.64;
  figure.kopf = 0.55; doll.kopf = 0.8;   // so weit drehen sie den Kopf zum Betrachter
  let dollT = 0, beastT = 0, figT = 0, figNah = false; const GESTEN = ['Winken', 'Attack', 'Jubel', 'Nicken', 'Attack', 'Reden']; let geste = 0;
  // Prunk-Skins zeigen sich: große Pose, Zauber, Jubel, dazu dreht sich die Puppe einmal ganz herum (Schwingen, Schweife und Umhänge sitzen hinten)
  const SCHAU = ['Pose', 'Attack', 'Jubel', 'Attack', 'Winken', 'Attack'], DOLLW = Math.PI + 0.5; let drehT = 0;
  const merchant = haendlerDa() ? macheMirko() : hat('Haendler_Koerper') ? macheHaendler() : makeWizard(LOOKS.haendler, { hat: 'krempe', robe: 0x3a2a5a, trim: 0xd8b040, hatc: 0x2a1c44 });
  merchant.root.position.set(SHOP.x1 - 1.6, 0, 0.2); merchant.root.rotation.y = -Math.PI / 2; group.add(merchant.root);
  const wandSpot = new THREE.Group(); wandSpot.position.set(-18.7, 1.02, -4.1); group.add(wandSpot);
  const wandLight = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xb48cff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.6 })); wandLight.scale.setScalar(0.5); wandSpot.add(wandLight); const wandTurn = new THREE.Group(); wandSpot.add(wandTurn);
  // Messinghaken neben dem Stab, an dem der Anhänger groß ausgestellt ist
  const haken = (() => { const y = 0.64 - wandSpot.position.y, x = 0.112, z = -0.122, P = [[0, 0], [0.006, 0.10], [0, 0.22], [-0.004, 0.34], [0.012, 0.405], [0.05, 0.425], [0.082, 0.40], [0.084, 0.365], [0.066, 0.352], [0.056, 0.366]].map(([r, h]) => new THREE.Vector3(x + r * 0.68, y + h, z - r * 0.73)), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 60, 0.0052, 10), m = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ color: 0xd8a040, specular: 0xffe0a0, shininess: 70 })); for (const [h, r] of [[0.006, 0.020], [0.10, 0.010], [0.34, 0.010]]) { const k = new THREE.Mesh(new THREE.TorusGeometry(r, 0.005, 10, 28), m.material); k.rotation.x = Math.PI / 2; k.position.set(x, y + h, z); m.add(k); } m.userData.ende = new THREE.Vector3(x + 0.073 * 0.68, y + 0.351, z - 0.073 * 0.73); m.visible = false; m.name = 'anhaengerhaken'; wandSpot.add(m); return m; })();
  const schau = new Leuchtspur({ max: 300, schritt: 0.009, flug: () => wandShow?.flug, mitKreis: false }).an(wandSpot), SP = new THREE.Vector3(), SR = new THREE.Vector3(1, 0, 0), SU = new THREE.Vector3(0, 0, 1), SH = new THREE.Vector3(0, 1, 0);
  // Umriss mit reichlich Zugabe für die Bewegung: was hinter dem Rücken steht, zeichnet three dann nicht
  const umriss = (b) => { b.modell = b.fig.model; b.fig.root.updateMatrixWorld(true); b.fig.root.traverse(o => { if (!o.isSkinnedMesh) return; o.computeBoundingSphere(); o.boundingSphere.radius *= 1.6; o.frustumCulled = true; }); };
  // Bestiarium: Abbild erscheint, sobald der Boss der Ebene einmal besiegt wurde
  const beasts = () => { for (const b of BEASTS) { const won = (profile.stats?.['lvl' + b.lvl] || 0) >= 1; if (won === b.shown) continue; b.shown = won; b.fig.root.visible = won; if (won) b.fig.set(b.file); b.plate.material.map = signTexture(won ? b.name.split(',')[0] : '???', { sub: won ? b.name.split(', ')[1] || '' : 'noch unbesiegt' }); b.plate.material.needsUpdate = true; } };
  beasts();

  // ---- Die Schlosskatze wohnt am Kamin und streift durch die Halle, die Eule sitzt auf der Standuhr
  const tiere = [], wuerfel = makeRng(77), frei = (x, z) => Math.hypot(x, z) < 10.2 && !L.col.nah(x, z, 0.24);
  if (creatures.schlosskatze) tiere.push(makeTier({ id: 'schlosskatze', x: 0.95, z: -8.9, r: 5.2, yaw: 0.4 }, () => 0, frei, wuerfel));
  if (creatures.schlosseule && hat('Standuhr')) { const [x, z] = [NEU[0][1], NEU[0][2]]; tiere.push(makeTier({ id: 'schlosseule', x, z, y: oben(lib.MO_Standuhr, 0, 0) - 0.01, r: 0, yaw: NEU[0][3] }, () => 0, () => true, wuerfel)); }
  for (const c of tiere) group.add(c.root);

  const tmp = V();
  // Bewegte Dinge in Laden und Zimmer: nur zeichnen, wenn man sie durch den Türbogen sehen kann (Kasten ±1 m, 2,6 m hoch)
  let ton = null; const torSchild = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshBasicMaterial({ map: signTexture('Abenteuertor', { sub: 'Wähle dein Ziel am Globus' }), fog: false })); torSchild.position.set(0, 1.95, RL - 0.16); torSchild.rotation.y = Math.PI; torSchild.visible = false; if (tor) group.add(torSchild);
  const TORFARBE = [0x58d878, 0x78c8ff, 0xb080ff, 0xffc050, 0xff5a28].map(c => new THREE.Color(c)); let torT = -99;
  const KASTEN = new Float32Array(6), zeigen = (o, x, z, cam) => { KASTEN[0] = x - 1; KASTEN[1] = 0; KASTEN[2] = z - 1; KASTEN[3] = x + 1; KASTEN[4] = 2.6; KASTEN[5] = z + 1; return o.visible = !verdeckt(cam.x, cam.y, cam.z, KASTEN); };
  return {
    group, fog: new THREE.Fog(0x14101c, 40, 120), background: new THREE.Color(0x0a0812), stations: L.stations,
    // Abbild im Spiegel und Puppe im Skin-Laden: Datei des Skins (assets/mages/...)
    set ton(f) { ton = f; }, tor, rollen, merchant, figure, doll,
    setFigure(file) { figure.set(file); },
    setDoll(file) { if (doll.file !== file) { drehT = 0; geste = 0; dollT = 1.6; } doll.set(file); },
    // Nach einem Kauf: der Händler freut sich, die Puppe jubelt
    gekauft(skin) { merchant.freue?.(); if (skin) { dollT = 0; doll.prunk?.auftritt(); doll.zeige('Jubel'); } },
    // Ausgestellter Stab mit Anhänger
    // steht im Halter: Stab, Anhänger daneben, die Leuchtspur windet sich darum. figur() baut den Anhänger
    setWand(model, figur, glow, kit = null, spur = 'standard', charmId = null) {
      const H = 0.64 - wandSpot.position.y;
      if (wandShow?.name_ !== model) { wandShow?.dispose(); wandShow = new Zauberstab(model, glow, { funken: group, kit }); wandShow.name_ = model; wandShow.rotation.x = Math.PI / 2; wandShow.scale.setScalar(1.6); wandShow.position.y = H + 0.092 * 1.6; wandTurn.add(wandShow); }
      if (wandCharm?.name_ !== charmId) { wandCharm?.dispose?.(); if (wandCharm) wandSpot.remove(wandCharm); wandCharm = figur?.() || null; if (wandCharm) { wandCharm.name_ = charmId; wandCharm.scale.setScalar(2.8); wandCharm.position.copy(haken.userData.ende); wandSpot.add(wandCharm); } haken.visible = !!wandCharm; }
      if (schauId !== spur) { schauId = spur; schauT = 99; }
      wandLight.material.color.set(glow); wandLight.position.y = H + 0.49;
    },
    auslage: () => Promise.all([wandShow?.bereit, wandCharm?.bereit]),
    setLevel(i) { if (i !== selLevel) selT = 0; selLevel = i; aimAt(LEVELS[i]); },
    update(dt, t, camPos, fx) {
      if (camPos && camPos.distanceTo(globe.position) < 7) lastCam.copy(camPos);
      if (spinTarget != null) { let d = spinTarget - spin; d = Math.atan2(Math.sin(d), Math.cos(d)); spin += d * Math.min(1, dt * 2.2); } else spin += dt * 0.12;
      nod.quaternion.slerp(aimTQ, Math.min(1, dt * 2.0)); selT += dt;
      for (const {pivot,track} of orbit) {
        if (track==='Blaetter') pivot.rotation.z=.038*Math.sin(t*Math.PI/2);
        else pivot.rotation.y=t*Math.PI*(track==='Ekliptik'||track==='Zeit' ? .25 : .5);
      }
      ball.rotation.y = spin; animGlobe(t);
      markers.forEach((m, i) => { const on = i === selLevel, pop = on ? Math.exp(-selT * 3.5) * Math.sin(selT * 11) * 0.35 : 0;   // frisch gewählt: der Marker springt kurz auf
        m.material.color.set(on ? 0xffe890 : 0x8a7a5a); m.material.opacity = on ? 0.68 : 0.52; m.scale.setScalar(on ? 0.42 + Math.sin(t * 4) * 0.07 + pop : 0.22);
        m.userData.rings.forEach((g, k) => { g.visible = on; if (!on) return; const f = (t * 0.6 + k * 0.5) % 1; g.scale.setScalar(0.04 + f * 0.3); g.material.opacity = (1 - f) * 0.75 * Math.min(1, selT * 2); }); });
      globeGlow.intensity = 5 + Math.sin(t * 1.3) * 0.8;
      // Feuer flackert (Kamine stärker als die Leuchter)
      const fl = 1 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23.7) * 0.06 + Math.sin(t * 5.3) * 0.05;
      lights[0].intensity = lights[0].userData.base * (1 + Math.sin(t * 7) * 0.012); lights[1].intensity = lights[1].userData.base * fl; lights[2].intensity = lights[2].userData.base * (1 + Math.sin(t * 9) * 0.02); lights[3].intensity = lights[3].userData.base * (0.9 + (fl - 1) * 0.6 + 0.1);
      fires.forEach((f, i) => { f.update(t + i * 3.3); f.glow.material.opacity = (0.42 + (fl - 1) * 0.9) * f.schein; });
      flameMat.uniforms.uT.value = t; RFT.value = t; livingT.value = t; flameGlow.material.size = 0.34 * (0.94 + 0.06 * fl);
      nimmLuft(null); sky.update(dt, t, Math.min(2, window.devicePixelRatio || 1) * 1.2); for (const w of windows) w.uniforms.t.value = t;
      mirror.userData.glass.material.uniforms.t.value = t; mirror.userData.shaft.material.uniforms.t.value = t; mirror.userData.spot.material.opacity = 0.27 + Math.sin(t * 0.23) * 0.05;
      crown.rotation.y = t * 0.05; crown.position.y = 7.3 + Math.sin(t * 0.5) * 0.08;
      for (let i = 0; i < WISPS; i++) { const w = wisps[i], a = w.a + t * w.sp; wispPos[i * 3] = Math.cos(a) * (w.r + Math.sin(t * 0.21 + w.ph) * 0.8); wispPos[i * 3 + 1] = w.y + Math.sin(t * 0.37 + w.ph) * w.bob; wispPos[i * 3 + 2] = Math.sin(a) * (w.r + Math.cos(t * 0.17 + w.ph) * 0.8); }
      wg.attributes.position.needsUpdate = true;
      for (const f of floaters) { const a = f.a + t * f.sp; f.o.position.set(Math.cos(a) * f.r, f.y + Math.sin(t * 0.6 + f.ph) * 0.25, Math.sin(a) * f.r); f.o.rotation.set(Math.sin(t * 0.4 + f.ph) * 0.25, -a + 1.2, Math.sin(t * 0.3 + f.ph) * 0.2); }
      dollT += dt; if (doll.model) drehT += dt; { const k = THREE.MathUtils.smootherstep(drehT % 17, 7.5, 14.5); doll.root.rotation.y = DOLLW + (doll.prunk ? Math.PI * 2 * k : 0); } if (dollT > (doll.prunk ? 4 : 5)) { dollT = 0; const G = doll.prunk ? SCHAU : GESTEN, n = G[geste++ % G.length]; if (n === 'Attack' || !doll.zeige(n)) doll.attack(); }
      if (camPos) kassetten.visible = camPos.y < GY - 0.25;
      if (camPos) for (const c of tiere) c.update(dt, camPos, c.sichtbar(camPos)); rollen?.update(dt, camPos); if (camPos) zauber.update(dt, t, camPos, verdeckt);
      if (tor) { const d = camPos.y < 3.4 ? Math.hypot(camPos.x, camPos.z - RL) : 99; torSchild.visible = tor.portal.visible; if (tor.update(dt, t, d < (tor.offen ? 4.3 : 3.6), TORFARBE[selLevel] || TORFARBE[0]) && t - torT > 12) { torT = t; ton?.('portal'); } }
      if (zeigen(figure.root, FIG[0], FIG[1], camPos)) { const d = camPos.distanceTo(figure.root.position), nah = d < 3.4; figT += dt; if (nah && !figNah && figT > 14 && figure.zeige('Winken')) figT = 0; else if (nah && figT > 16) { figT = 0; figure.zeige(figure.prunk ? 'Pose' : 'Nicken'); } figNah = nah; figure.update(dt); figure.schau(dt, d < 8 ? camPos : null); }
      if (zeigen(doll.root, DOLL[0], DOLL[1], camPos)) { doll.update(dt); doll.schau(dt, camPos.distanceTo(doll.root.position) < 6 ? camPos : null); }
      if (zeigen(merchant.root, merchant.root.position.x, merchant.root.position.z, camPos)) merchant.update(dt, t, camPos.distanceTo(merchant.root.position) < 8 ? camPos : null);
      beastT -= dt; if (beastT <= 0) { beastT = 3; beasts(); } for (const b of BEASTS) if (b.shown) { if (b.near) b.fig.root.visible = camPos.y > GY - 0.5 && camPos.distanceTo(b.fig.root.position) < b.near; if (!b.fig.root.visible) continue; b.fig.update(dt); if (b.modell !== b.fig.model) umriss(b); }   // near: detailreiche Figur nur aus der Nähe und nur auf der Empore
      // Auslage im Stabständer: der Stab dreht sich und lädt zwischendurch auf, die Leuchtspur zeichnet eine Schraube um ihn
      if (wandShow && (!camPos || camPos.distanceTo(SP.setFromMatrixPosition(wandSpot.matrixWorld)) < 9)) {
        schauT += dt; const z = schauT % 9, H = 0.64 - wandSpot.position.y; if (schauT > 9) { schauT = 0; schau.beginne(schauId, wandSpot, SR, SU, SH); }
        wandTurn.rotation.y = t * 0.8; wandShow.update(dt, t, z < 3.4 ? 1 : z < 6 ? 2 : 0, wandShow.grund); if (wandCharm?.update) wandCharm.update(dt, wandShow.l, 0, 0);
        if (schau.zustand === 'zeichnen') { if (z < 3.4) { const k = z / 3.4, w = k * 15 + 0.6, r = 0.105 + 0.03 * Math.sin(k * Math.PI); SP.set(Math.cos(w) * r, H + 0.06 + k * 0.62, Math.sin(w) * r); if (!schau.P.length || schau.P[schau.P.length - 1].distanceTo(SP) > 0.008) schau.punkt(SP); else schau.kopf(SP); } else if (z > 6) schau.verpuffe(); }
        schau.update(dt, t);
      }
      brew.material.opacity = 0.5 + Math.sin(t * 3) * 0.15;
      if (fx) {
        if (Math.random() < dt * 6) { const a = Math.random() * 6.28, rr = GRAD + 0.3 + Math.random() * 0.5; fx.emit(tmp.set(Math.cos(a) * rr, GYC + (Math.random() - 0.5) * 2, Math.sin(a) * rr), 1, 0xbfe0ff, { speed: 0.15, life: 1.6, gravity: -0.15 }); }
        if (Math.random() < dt * 4) fx.emit(tmp.set(BREW.x + (Math.random() - 0.5) * 0.5, 0.85, BREW.z + (Math.random() - 0.5) * 0.5), 1, 0x6aff8a, { speed: 0.2, life: 1.4, gravity: -0.5 });
        // Funken aus den Kaminen
        for (const f of fires) if (Math.random() < dt * 7 * f.s) fx.emit(tmp.copy(f.pos).add(V((Math.random() - 0.5) * 0.9 * f.s, (Math.random() - 0.3) * 0.4, (Math.random() - 0.5) * 0.2)), 1, Math.random() < 0.5 ? 0xff8a30 : 0xffd060, { speed: 0.35, life: 1.0, gravity: -1.2, jitter: 0.5 });
      }
    },
  };
}
