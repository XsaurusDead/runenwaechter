// Ebene 4 – Die versunkene Wüste: Zufallskarte als reine Daten (ohne Grafik). Gleicher Seed = gleiche Karte auf jedem Gerät.
// Eine riesige Höhle tief unter der Erde, darin ein Meer aus Sand: Dünen, eine Oase, Ruinen und begehbare Pyramiden. Im Süden
// kommt man durch den rot glühenden Durchgang aus der Mine an, im Norden steht die große Pyramide. Ihr Tor öffnet sich erst,
// wenn die drei Sonnensteine aus den kleineren Pyramiden erweckt sind. In ihrer Halle wartet der Boss; ist er besiegt, bricht
// der Boden der Halle ein – unten glüht das rote Portal in die Hölle (Ebene 5).
// Bausteine aus dem Wüsten-Paket „Sonnengrab“ (SG_…): die Maße der Orte folgen den Modellen (große Pyramide 60 m, kleine
// Pyramiden aus SG_PyramideKlein mit S/24 skaliert). Jeder der 100 Bausteine steht in jeder Karte mindestens einmal.
import { makeRng } from './rng.js';
import { pickVariant } from './variant.js';
import { Colliders } from './collide.js';

export const R4 = 132;                 // Rand der Höhle (dahinter steigt die Felswand bis zur Decke)
export const WALK4 = R4 - 10;          // begehbarer Radius
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp01 = (v) => Math.max(0, Math.min(1, v));
function seg(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = clamp01(((x - ax) * dx + (z - az) * dz) / l2); return [Math.hypot(ax + dx * t - x, az + dz * t - z), t]; }
// Höhe der Höhlendecke über (x, z): in der Mitte am höchsten
export const ceilAt = (x, z) => 62 - Math.pow(Math.min(1.2, Math.hypot(x, z) / R4), 2) * 30;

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
const SG_LIVE = new Set(['Pyramide', 'PyramideKlein', 'Truhe', 'Siegelstein', 'Einsturzboden', 'Hoellenportal', 'Portal', 'Ankunft']);

export function makeLayout4(seed = 9101) {
  const r = makeRng((seed ^ 0x5a3d17) >>> 0), rnd = (a, b) => a + r() * (b - a), pick = (a) => a[Math.floor(r() * a.length)];
  const VAR = pickVariant(4, seed) || { id: 'sonnengrotte', name: 'Sonnengrotte' };
  const L = { name: 'Die versunkene Wüste', level: 4, variant: VAR.id, variantName: VAR.name, seed, R: R4, reward: 180, ceilAt };
  const col = L.col = new Colliders(8, R4 + 12);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const frame = (o) => { const c = Math.cos(o.rot), s = Math.sin(o.rot); o.toW = (lx, lz) => [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; o.toL = (x, z) => { const dx = x - o.x, dz = z - o.z; return [dx * c - dz * s, dx * s + dz * c]; }; return o; };

  // ---------------------------------------------------------------- Große Pyramide im Norden (SG_Pyramide), Ankunft im Süden
  // Maße des Modells: Grundseite 60, Höhe 40, Tor 4,2 × 3,3 m, Halle innen bis 26 m (Wände 3,9 m hoch, darüber die Schräge),
  // Loch bei (0, -4) mit 4,6 m, Schacht 16 m tief. Vor dem Tor: Portalbau bis z 34, Prozessionsweg (0,35 m hoch) bis z 46.
  const gx = rnd(-14, 14), gz = -74 + rnd(-4, 3);
  const G = L.great = frame({ id: 'gross', x: gx, z: gz, rot: 0, S: 60, H: 40, door: 4.2, kind: 'gross', sc: 1 });
  G.hi = 26;                                            // halbe Breite der Halle innen
  G.hole = { x: gx, z: gz - 4, r: 4.6 };                // hier bricht der Boden ein
  L.start = { x: rnd(-14, 14), z: 104 }; L.start.yaw = Math.atan2(L.start.x - gx, L.start.z - gz);
  L.arrival = { x: L.start.x + Math.sin(L.start.yaw) * 3.4, z: L.start.z + Math.cos(L.start.yaw) * 3.4, rot: L.start.yaw + Math.PI };   // rot glühender Durchgang aus der Mine (Öffnung zur Höhle)
  L.boss = { key: 'skarabaeus', x: gx, z: gz - 12 };
  L.exit = { x: G.hole.x, z: G.hole.z };
  L.bossSpot = { x: gx, z: gz };

  // ---------------------------------------------------------------- Gelände: Dünen, Oase, Felswand
  const W = []; for (let i = 0; i < 6; i++) W.push([rnd(0.02, 0.06), rnd(0, 6.28), rnd(0.02, 0.06), rnd(0, 6.28), rnd(0.4, 1.1)]);
  const wind = rnd(0, 6.28), wx = Math.cos(wind), wz = Math.sin(wind);
  const oasis = L.oasis = (() => { for (let i = 0; i < 80; i++) { const p = { x: rnd(-60, 60), z: rnd(-20, 60), r: rnd(9, 12) }; if (Math.hypot(p.x - L.start.x, p.z - L.start.z) > 38 && Math.abs(p.x - (L.start.x + gx) / 2) > 16) return p; } return { x: 48, z: 20, r: 10 }; })();
  oasis.y = -0.9;
  const flats = [];   // ebene Plätze: { x, z, r, y? } (Lager, Ruinen)
  const dunes = (x, z) => { let h = 0; for (const [fx, px, fz, pz, a] of W) h += Math.sin(x * fx + px) * Math.cos(z * fz + pz) * a; const u = x * wx + z * wz, v = -x * wz + z * wx; return h * 0.8 + (Math.sin(u * 0.11 + Math.sin(v * 0.035) * 2.2) * 0.5 + 0.5) ** 2 * 3.2; };
  const baseH = (x, z) => {
    let h = dunes(x, z);
    const d = Math.hypot(x, z), ang = Math.atan2(z, x);
    h += sm(R4 - 22, R4 + 4, d) * (14 + 6 * Math.sin(ang * 6 + wind) + 4 * Math.sin(ang * 13)) + sm(R4, R4 + 30, d) * 40;   // Felswand bis zur Decke
    const dl = Math.hypot(x - oasis.x, z - oasis.z); h += (oasis.y - h) * sm(oasis.r + 6, oasis.r - 0.5, dl);
    for (const f of flats) { const df = Math.hypot(x - f.x, z - f.z); h += ((f.y ?? 0.4) - h) * sm(f.r + 6, f.r, df); }
    return h;
  };
  // Pyramiden stehen auf einem ebenen Sockel (quadratisch, etwas größer als die Grundfläche); vor der großen liegt ein Vorplatz
  const pyrs = L.pyramids = [];
  const inSquare = (p, x, z, pad) => { const [lx, lz] = p.toL(x, z); return Math.abs(lx) < p.S / 2 + pad && lz > -p.S / 2 - pad && lz < p.S / 2 + pad + (p === G ? 18 : 2); };
  const heightAt = (x, z) => {
    let h = baseH(x, z);
    for (const p of pyrs) { const [lx, lz] = p.toL(x, z), m = Math.max(Math.abs(lx), Math.abs(lz)) - p.S / 2; if (m < 7) h += (p.y - h) * (1 - sm(1, 7, m)); }
    if (G.y != null) {
      const [lx, lz] = G.toL(x, z), m = Math.max(Math.abs(lx) - 13, lz - 50, 28 - lz); if (m < 6) h += (G.y - h) * (1 - sm(0, 6, m));
      if (Math.abs(lx) < 4.1 && lz > 30.4 && lz < 46.05) h = G.y + 0.35;   // Prozessionsweg des Modells
    }
    // Eingestürzter Boden in der Halle der großen Pyramide (nach dem Sieg): tiefes Loch, unten das Portal
    if (L.holeOpen) { const dh = Math.hypot(x - G.hole.x, z - G.hole.z); if (dh < G.hole.r) h = G.y - 15.5; }
    return h;
  };
  L.heightAt = heightAt;
  L.walk = (x, z) => Math.hypot(x, z) < WALK4;

  // ---------------------------------------------------------------- Orte belegen
  const sites = [];
  const free = (x, z, rad, gap = 6) => Math.hypot(x, z) < WALK4 - rad - 4 && dist({ x, z }, G) > G.S * 0.72 + 10 + rad && !inSquare(G, x, z, rad + 4) && Math.hypot(x - oasis.x, z - oasis.z) > oasis.r + 6 + rad && dist({ x, z }, L.start) > 24 + rad && sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + rad + gap);
  const spot = (rad, area, gap) => { for (let i = 0; i < 500; i++) { const p = area(); if (free(p.x, p.z, rad, gap)) return p; } return null; };
  G.y = 0.4; pyrs.push(G); sites.push({ x: gx, z: gz, r: G.S * 0.72 }); sites.push({ x: G.toW(0, 40)[0], z: G.toW(0, 40)[1], r: 13 });
  // Kleine Pyramiden: drei mit Sonnenstein (öffnen gemeinsam die große), dazu Schatz- und Grabpyramiden. Die Gänge der kleinen
  // Pyramide sind im Modell 2,5 m hoch (bei S = 24): kleiner als 22,5 m wird keine, damit auch große Spieler aufrecht gehen.
  const KINDS = ['relikt', 'relikt', 'relikt', ...r.shuffle(['schatz', 'gruft', 'schatz'])];
  const areas = [() => ({ x: rnd(-100, -55), z: rnd(-45, 30) }), () => ({ x: rnd(55, 100), z: rnd(-45, 30) }), () => ({ x: rnd(-40, 40), z: rnd(30, 70) }), () => ({ x: rnd(-95, -40), z: rnd(35, 80) }), () => ({ x: rnd(40, 95), z: rnd(35, 80) }), () => ({ x: rnd(-60, 60), z: rnd(-50, 10) })];
  KINDS.forEach((kind, i) => {
    const S = kind === 'relikt' ? rnd(25, 28) : rnd(22.5, 24.5), half = S * 0.72;
    const p = spot(half, areas[i]) || spot(half, () => ({ x: rnd(-100, 100), z: rnd(-50, 85) })) || spot(half, () => ({ x: rnd(-100, 100), z: rnd(-50, 85) }), 2); if (!p) return;
    const sc = S / 24, P = frame({ id: 'p' + pyrs.length, x: p.x, z: p.z, S, H: S * 0.62, door: 3 * sc, kind, sc, rot: Math.atan2(L.start.x * 0.3 - p.x, (L.start.z * 0.3 + gz * 0.7) - p.z) });
    P.rot = Math.round(P.rot / (Math.PI / 8)) * (Math.PI / 8); frame(P); P.hi = 9.4 * sc; P.y = 0.4;
    pyrs.push(P); sites.push({ x: p.x, z: p.z, r: half });
  });
  for (const p of pyrs) p.y = Math.max(-0.2, Math.min(2.2, dunes(p.x, p.z) * 0.5));
  G.y = 0.6;

  // ---------------------------------------------------------------- Wege: Hauptweg zur großen Pyramide, Abzweige zu allen Pyramiden
  const segs = [], paths = [];
  const addPath = (pts) => { paths.push(pts); for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]); };
  const pathDist = (x, z) => { let b = 1e9; for (const [ax, az, bx, bz] of segs) b = Math.min(b, seg(x, z, ax, az, bx, bz)[0]); return b; };
  L.pathDist = pathDist; L.paths = paths;
  const front = (p, d) => p.toW(0, (p === G ? 46 : p.S / 2) + d);
  const [gfx, gfz] = front(G, 10);
  const M1 = { x: L.start.x * 0.6 + rnd(-10, 10), z: rnd(60, 74) }, M2 = { x: (M1.x + gx) / 2 + rnd(-16, 16), z: rnd(2, 22) };
  for (const m of [M1, M2]) { const d = dist(m, oasis); if (d < oasis.r + 9) { const k = (oasis.r + 9) / (d || 1); m.x = oasis.x + (m.x - oasis.x) * k; m.z = oasis.z + (m.z - oasis.z) * k; } }
  const main = [[L.start.x, L.start.z], [M1.x, M1.z], [M2.x, M2.z], [gfx, gfz], G.toW(0, 31)];
  addPath(main);
  const nearMain = (p) => { let best = main[0], bd = 1e9; for (const q of main.slice(0, 4)) { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < bd) { bd = d; best = q; } } return best; };
  for (const p of pyrs) { if (p === G) continue; const a = nearMain(p), e = front(p, 1.5), mx = (a[0] + e[0]) / 2 + rnd(-8, 8), mz = (a[1] + e[1]) / 2 + rnd(-8, 8); addPath([a, [mx, mz], front(p, 9), e]); }

  // ---------------------------------------------------------------- Helfer
  L.statics = []; L.chests = []; L.camps = []; L.ambush = []; L.critters = []; L.lights = []; L.relics = []; L.pillars = []; L.plates = []; L.quick = []; L.pois = []; L.fires = []; L.springs = []; L.spears = [];
  // Baustein: n Name, Lage, Drehung, Größe, Höhenversatz, Kollisionsradius; o: seg [halbe Länge, Radius] entlang der lokalen
  // x-Achse, y absolute Höhe, sy Höhenmaßstab (relativ), rx Neigung um die lokale x-Achse, deko kleines Zeug (eigener Stapel),
  // room Pyramide, in deren Halle der Baustein steht (wird nur in der Nähe gezeichnet)
  const S = (n, x, z, rot = 0, s = 1, dy = 0, cr = 0, tag = 'ding', o = {}) => { const e = { n, x, z, rot, s, dy, ...o }; L.statics.push(e); if (cr) col.addCircle(x, z, cr, tag); if (o.seg) { const [hl, rr] = o.seg, c = Math.cos(rot) * hl * s, sn = Math.sin(rot) * hl * s; col.addSeg(x - c, z + sn, x + c, z - sn, rr, tag); } return e; };
  const light = (x, y, z, c, k = 1, o = {}) => L.lights.push({ x, y, z, c, k, ...o });
  const chest = (id, x, z, rot, y) => { L.chests.push({ id, x, z, rot, y }); col.addCircle(x, z, 0.55, 'chest'); };
  const camp = (id, x, z, mobs, o = {}) => L.camps.push({ id, x, z, mobs, ...o });
  // Baustein in einer Pyramide: lokale Lage, Drehung relativ zur Pyramide
  const inP = (p, n, lx, lz, lrot = 0, s = 1, cr = 0, o = {}) => { const [x, z] = p.toW(lx, lz); return S(n, x, z, p.rot + lrot, s, 0, cr, 'ding', { y: p.y + (o.dy || 0), room: p.id, ...o }); };
  // An der Innenwand der Halle: side n (hinten), o (rechts, +x), w (links), s (Türseite); t = Lage entlang der Wand
  const onWall = (p, n, side, t, y, s = 1, o = {}) => {
    const q = p.hi - 0.04, [lx, lz, lr] = { n: [t, -q, 0], s: [t, q, Math.PI], o: [q, t, -Math.PI / 2], w: [-q, t, Math.PI / 2] }[side];
    const [x, z] = p.toW(lx, lz); return S(n, x, z, p.rot + lr, s, 0, 0, 'ding', { y: p.y + y, room: p.id, ...o });
  };

  // ---------------------------------------------------------------- Pyramiden: Kollision der Modelle, Innenräume, Truhen, Gegner
  // Wände: außen die Grundkante (mit Türlücke), innen die Hallenwand, dazwischen der Gang durch die Schräge
  const walls = (p) => {
    const h = p.S / 2, hi = p.hi, dw = p.door / 2 + 0.3, W2 = (lx, lz) => p.toW(lx, lz), big = p === G;
    const ring = (q, gap) => { col.addSeg(...W2(-q, -q), ...W2(q, -q), 0.45, 'wand'); col.addSeg(...W2(-q, -q), ...W2(-q, q), 0.45, 'wand'); col.addSeg(...W2(q, -q), ...W2(q, q), 0.45, 'wand'); col.addSeg(...W2(-q, q), ...W2(-gap, q), 0.45, 'wand'); col.addSeg(...W2(gap, q), ...W2(q, q), 0.45, 'wand'); };
    ring(h, dw); ring(hi, dw);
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
    onWall(p, 'SG_Wandfackel', 'w', -4.7 * sc, 1.7); onWall(p, 'SG_Wandfackel', 'w', 4.7 * sc, 1.7); onWall(p, 'SG_Wandfackel', 'n', 4.7 * sc, 1.7);
    for (const sd of [-1, 1]) { inP(p, 'SZ_Schlangenfackel', sd * (p.door / 2 + 1.0), hi - 0.7, 0, 1, 0.3); const [x, z] = W2(sd * (p.door / 2 + 1.0), hi - 0.7); light(x, 2.2, z, 'fire', 0.7, { pyr: p.id }); }   // Schlangenfackeln (Sonnenfeuer) innen am Eingang
    for (const [lx, lz] of [[9 * sc, 4.7 * sc], [9 * sc, -4.7 * sc], [-9 * sc, -4.7 * sc], [-9 * sc, 4.7 * sc], [-4.7 * sc, -9 * sc], [4.7 * sc, -9 * sc]]) { const [x, z] = W2(lx, lz); light(x, 2.0, z, 'torch', 0.8, { wall: 1, pyr: p.id }); }
    if (p.kind === 'relikt') {
      // Sonnenstein auf dem Altar, ringsum Lotussäulen, Särge, Opfergaben; wer ihn berührt, weckt die Wächter der Gruft
      const [ax, az] = W2(0, -hi * 0.25); L.relics.push({ id: 'sonne' + L.relics.length, x: ax, z: az, pyr: p.id, r: 5.5 }); inP(p, 'SG_Sonnenstein', 0, -hi * 0.25, 0, 1, 1.35);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) inP(p, 'SG_Saeule', sx * hi * 0.6, sz * hi * 0.6, 0, 1, 0.8);
      inP(p, 'SG_Sarkophag', -(hi - 1.1), -hi * 0.55, Math.PI / 2, 1, 0, { seg: [1.3, 0.7] });
      inP(p, 'SG_SarkophagOffen', hi - 1.4, -hi * 0.55, -Math.PI / 2, 1, 0, { seg: [1.5, 0.9] });
      for (const sd of [-1, 1]) inP(p, 'SG_Goldsarg', sd * (hi - 0.7), -hi + 0.6, 0, 1, 0.45);
      for (const sd of [-1, 1]) inP(p, 'SG_Weihrauch', sd * 1.9, -hi * 0.25 - 1.2, 0, 1, 0.3);
      inP(p, 'SG_Opfertisch', -2.6, -hi + 0.7, 0, 1, 0, { seg: [0.8, 0.45] }); inP(p, 'SG_Oellampe', 2.6, -hi + 0.5, 0, 1);
      inP(p, 'SG_Mumie', -(hi - 0.7), hi * 0.3, Math.PI / 2, 1, 0, { seg: [1.3, 0.5] }); inP(p, 'SG_Kanopen', hi - 0.5, hi * 0.3, -Math.PI / 2, 1, 0.5);
      onWall(p, 'SG_Wandrelief', 'n', 0, 0.15, 0.75);
      camp('l4_' + p.id, ...W2(0, hi * 0.4), L.relics.length === 3 ? ['sandgolem'] : ['mumie', 'mumie'], { wake: 18, tight: 1.5 });
    } else if (p.kind === 'schatz') {
      // Schatzkammer: Truhe vor der Rückwand, Gold, Grabbeigaben und Wächterfiguren
      chest('c_' + p.id, ...W2(0, -hi + 1.4), p.rot);
      for (const sd of [-1, 1]) { inP(p, 'SG_Schatzhaufen', sd * 3.3, -hi + 1.3, sd * 0.4, 1, 1.0); inP(p, 'SG_Saeule', sd * hi * 0.45, hi * 0.35, 0, 1, 0.8); inP(p, 'SG_Bastet', sd * 2.4, hi - 0.9, Math.PI, 1, 0.5); }
      inP(p, 'SG_Goldmaske', 0, -hi * 0.3, 0, 1, 0.45); inP(p, 'SG_Ankh', -hi * 0.4, -hi * 0.1, 0, 1, 0.5); inP(p, 'SG_Skarabaeus', hi * 0.4, -hi * 0.1, 0, 0.9, 1.0);
      inP(p, 'SG_Insignien', -(hi - 0.5), -2.2, Math.PI / 2, 1, 0.4); inP(p, 'SG_Schmuck', hi - 0.5, -2.2, -Math.PI / 2, 1, 0.45);
      inP(p, 'SG_Kelch', -(hi - 0.5), 2.0, Math.PI / 2, 1, 0.35); inP(p, 'SG_Salbgefaesse', hi - 0.5, 2.0, -Math.PI / 2, 1, 0.4);
      inP(p, 'SG_HorusAuge', -(hi - 1.1), -(hi - 1.1), 0.6, 1, 0.6); inP(p, 'SG_Schluessel', hi - 1.1, -(hi - 1.1), -0.6, 1.2, 0.3);
      camp('l4_' + p.id, ...W2(0, 0), ['mumie', 'sandskorpion'], { wake: 16, tight: 1.6 });
    } else if (p.kind === 'gruft') {
      // Grabkammer mit Zwischenwand und Grabtor: der Weg führt durch das Tor zur Truhe; vorn Särge und Speerfallen
      // Zwischenwand mit Lücke für das Grabtor (dessen Durchgang ist 3 m breit)
      const wz = -hi * 0.15, gc = hi * 0.725, wall = [[-hi, wz], [gc - 2.3, wz]];
      col.addSeg(...W2(-hi, wz), ...W2(gc - 1.9, wz), 0.45, 'wand'); col.addSeg(...W2(gc + 1.9, wz), ...W2(hi, wz), 0.45, 'wand'); p.inner = [wall, [[gc + 2.3, wz], [hi, wz]]];
      inP(p, 'SG_Grabtor', gc, wz, 0, 1);
      chest('c_' + p.id, ...W2(-hi * 0.4, -hi + 1.3), p.rot);
      inP(p, 'SG_Schrein', -hi * 0.4 - 2.4, -hi + 0.8, 0, 1, 0.7); inP(p, 'SG_Totenbuch', -hi * 0.4 + 2.2, -hi + 0.8, 0, 1, 0.45);
      onWall(p, 'SG_Schriftrollen', 'w', -hi * 0.55, 0, 1); col.addCircle(...W2(-hi + 0.4, -hi * 0.55), 0.6, 'ding');
      inP(p, 'SG_Uschebti', hi * 0.25, -hi + 0.6, 0, 1, 0.45); inP(p, 'SG_Oellampe', hi * 0.55, -hi + 0.5, 0, 1);
      inP(p, 'SZ_Schreiberpult', hi * 0.7, -hi * 0.55, -Math.PI / 2, 1, 0.7);
      onWall(p, 'SG_Siegeltuer', 'w', hi * 0.45, -0.05, 0.85); col.addCircle(...W2(-hi + 0.6, hi * 0.45), 1.2, 'ding');
      for (let i = 0; i < 2; i++) inP(p, 'SG_Sarkophag', -hi * 0.6 + i * 3.2, hi * 0.62, 0, 1, 0, { seg: [1.3, 0.7] });
      inP(p, 'SG_Mumie', hi * 0.55, hi * 0.62, 0, 1, 0, { seg: [1.3, 0.5] });
      for (const [lx, lz] of [[hi * 0.72, hi * 0.15], [-hi * 0.55, hi * 0.1]]) { inP(p, 'SG_Speerfalle', lx, lz, 0, 1, 0, { dy: 0.01 }); const [x, z] = W2(lx, lz); L.spears.push({ x, z, r: 1.1 }); }
      for (const [lx, lz] of [[-hi * 0.8, -hi * 0.4], [hi * 0.2, hi * 0.2]]) inP(p, 'SG_Knochen', lx, lz, r() * 6, 1);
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
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + Math.PI / 8, x = G.x + Math.cos(a) * 15, z = G.z + Math.sin(a) * 15; L.pillars.push({ x, z, r: 1.3, h: 16, pyr: 'gross' }); S('SG_Hallensaeule', x, z, -a, 1, 0, 1.4, 'saeule', { y: G.y }); }
    const [tx, tz] = W2(0, -21); L.throne = { x: tx, z: tz }; inP(G, 'SG_Thron', 0, -21, 0, 1.25, 1.7);
    L.bossChest = { id: 'c_boss', x: W2(-5, -18.5)[0], z: W2(-5, -18.5)[1], rot: 0.5 }; col.addCircle(L.bossChest.x, L.bossChest.z, 0.55, 'chest');
    inP(G, 'SG_Sonnenkreis', 0, -14.5, 0, 1, 0, { dy: 0.04 });
    for (const sd of [-1, 1]) {
      inP(G, 'SG_Kolossstatue', sd * 12, -15.6, 0, 1, 0, { seg: [3.4, 2.2] });
      inP(G, 'SG_Anubis', sd * 4.2, -22.4, 0, 1, 0.85); inP(G, 'SG_Horus', sd * 19.5, -19.5, -sd * 0.5, 1.1, 0.8);
      for (const [fx, fz] of [[sd * 6.6, -17.5], [sd * 20.5, 6]]) { inP(G, 'SG_Feuerschale', fx, fz, 0, 1.1, 0.8); const [x, z] = W2(fx, fz); light(x, 2.4, z, 'fire', 1.3); }
      for (const t of [-13, 13]) onWall(G, 'SG_Wandrelief', sd > 0 ? 'o' : 'w', t, 0.15, 1.1);
      onWall(G, 'SG_Banner', sd > 0 ? 'o' : 'w', 0, 0.35, 0.9); onWall(G, 'SG_Banner', 'n', sd * 9, 0.35, 0.9); onWall(G, 'SG_Banner', 's', sd * 9, 0.35, 0.9);
    }
    for (const sd of [-1, 1]) { inP(G, 'SZ_Glutbecken', sd * 5.5, 21.5, 0, 1.1, 1.0); const [x, z] = W2(sd * 5.5, 21.5); light(x, 2.6, z, 'fire', 1.2); }   // Glutbecken (Sonnenfeuer) am Halleneingang
    onWall(G, 'SG_Sternkarte', 's', -16, 0.4, 1); onWall(G, 'SG_Wandrelief', 'n', -16, 0.15, 1.1); onWall(G, 'SG_Wandrelief', 'n', 16, 0.15, 1.1);
    // Geflügelte Sonne an der Schräge über dem Thron (zur Halle geneigt)
    inP(G, 'SG_Sonnenscheibe', 0, -17.6, 0, 1.4, 0, { dy: 14.6, rx: 0.6435 });
    inP(G, 'SG_Sonnenbarke', -17.5, 15.5, Math.PI / 2, 1, 0, { seg: [2.7, 0.7] }); inP(G, 'SG_Gong', 17.5, 16.5, -Math.PI * 0.75, 1, 0.9); inP(G, 'SG_Seelenwaage', 18, -6, -Math.PI / 2, 1, 0.9);
    inP(G, 'SG_Schatzhaufen', -9, -21.5, 0.3, 1, 1.0); inP(G, 'SG_Opfertisch', 6.5, -21.8, 0, 1, 0, { seg: [0.8, 0.45] }); inP(G, 'SG_Weihrauch', 2.6, -18.5, 0, 1, 0.3);
    // Sonnenportal: erscheint nach dem Sieg an der Wand neben dem Eingang (Kollision der Pfosten gilt immer, dort läuft man nicht)
    { const [x, z] = W2(-15, 23.3); G.portal = { x, z, rot: G.rot + Math.PI }; for (const sd of [-1, 1]) col.addCircle(...W2(-15 + sd * 2.2, 23.3), 0.7, 'saeule'); }
    // Lichter: die acht Wandfackeln und die Feuerschalen des Modells
    for (const [lx, lz] of [[13, -25.65], [-13, -25.65], [-25.65, -13], [-25.65, 13], [-13, 25.65], [13, 25.65], [25.65, 13], [25.65, -13]]) { const [x, z] = W2(lx, lz); light(x, 2.6, z, 'torch', 0.9, { wall: 1, pyr: 'gross' }); }
    for (const sd of [-1, 1]) { const [x, z] = W2(sd * 6.3, 39.5); light(x, 2.4, z, 'fire', 1.2); }
  }

  // ---------------------------------------------------------------- Orte im Sand (alle neun; wer keinen Platz findet, rückt enger)
  const POOL = ['saeulenhalle', 'karawane', 'sphinx', 'baustelle', 'gerippe', 'treibsand', 'obelisken', 'kristalle'];
  const RAD = { karawane: 11, obelisken: 9, saeulenhalle: 13, gerippe: 11, kristalle: 9, treibsand: 10, sphinx: 11, baustelle: 11 };
  for (const k of POOL) {
    const area = () => ({ x: rnd(-WALK4 + 16, WALK4 - 16), z: rnd(-WALK4 + 30, WALK4 - 16) });
    const p = spot(RAD[k], area) || spot(RAD[k] * 0.85, area, 3) || spot(RAD[k] * 0.7, area, 1); if (!p) continue;
    const o = frame({ k, x: p.x, z: p.z, r: RAD[k], rot: r() * 6.283 }); L.pois.push(o); sites.push(o); flats.push({ x: o.x, z: o.z, r: o.r * 0.75, y: 0.4 });
    const W2 = (lx, lz) => o.toW(lx, lz), at = (n, lx, lz, lrot = 0, s = 1, cr = 0, op = {}) => { const [x, z] = W2(lx, lz); return S(n, x, z, o.rot + lrot, s, op.dy || 0, cr, op.tag || 'ding', op); };
    if (k === 'karawane') {
      // Rastplatz einer Karawane: Zelte, Lagerfeuer (wärmt und heilt), Kamele, Händler, Ladung
      at('SG_Zelt', -4.6, -3.0, 0.4, 1, 0, { seg: [1.9, 1.4] }); at('SG_Zelt', 4.4, -3.4, -0.4, 1, 0, { seg: [1.9, 1.4] });
      L.fires.push({ x: o.x, z: o.z, r: 3.6 }); at('SG_Lagerfeuer', 0, 0, 0, 1, 0.7, { tag: 'feuer' }); light(o.x, 1.0, o.z, 'fire', 1.6, { fire: 1 });
      at('SG_Teppich', 0, 2.6, Math.PI, 1); at('SG_Kamel', -6.2, 2.4, 1.2, 1, 0, { seg: [0.2, 0.9] }); at('SG_Kamel', 6.4, 1.8, -1.6, 1, 0, { seg: [0.2, 0.9] });
      at('SG_Marktstand', 0.6, -6.6, 0, 1, 0, { seg: [0.9, 0.6] }); at('SG_Kisten', -6.4, -1.0, 1.4, 1, 0, { seg: [1.2, 0.6] }); at('SG_Amphoren', 5.6, -0.8, 0, 1, 0.9);
      at('SG_Handkarren', -3.2, 5.6, 0.7, 1, 0.9); at('SZ_Sonnenuhr', 7.6, -4.4, 0, 1, 0.8); for (const sd of [-1, 1]) { at('SZ_Lotuslaterne', sd * 2.0, -7.4, 0, 1, 0.5); const [x, z] = W2(sd * 2.0, -7.4); light(x, 1.4, z, 'lamp', 0.6); } for (const sd of [-1, 1]) { at('SG_Laterne', sd * 3.0, 4.6, 0, 1, 0.25); const [x, z] = W2(sd * 3.0, 4.6); light(x, 2.4, z, 'lamp', 0.7); }
      chest('c_karawane', ...W2(2.6, -4.6), o.rot);
      camp('l4_karawane', ...W2(0, 9), ['schakal', 'schakal', 'schakal'], { wake: 22 });
    } else if (k === 'obelisken') {
      // Obeliskenkreis um ein leuchtendes Bodenmosaik
      for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + o.rot, x = o.x + Math.cos(a) * 6, z = o.z + Math.sin(a) * 6; S('SG_Obelisk', x, z, -a, 1 + r() * 0.2, -0.05, 1.0, 'saeule'); light(x, 8.6, z, 'rune', 0.5); }
      at('SG_Sonnenkreis', 0, 0, 0, 1, 0, { dy: 0.04 }); chest('c_obelisk', ...W2(0, 0.2), r() * 6); at('SZ_Sonnenuhr', 3.3, -3.3, 0.8, 1, 0.8);
      camp('l4_obelisk', o.x, o.z, ['grabgeist', 'grabgeist', 'wuestenkobra'], { wake: 18 });
    } else if (k === 'saeulenhalle') {
      // Tempel: Pylon mit geflügelter Sonne am Eingang, zwei Säulengänge, Tempelwand mit Treppe und Relief, gestürzte Säulen
      at('SG_Pylon', 0, 10.5, 0, 1); for (const sd of [-1, 1]) col.addSeg(...W2(sd * 3.3, 10.5), ...W2(sd * 5.3, 10.5), 1.8, 'wand');   // nur die Türme, der Durchgang bleibt frei
      at('SG_Sonnenscheibe', 0, 12.4, 0, 0.9, 0, { dy: 6.4 });
      for (const sd of [-1, 1]) at('SG_Kolonnade', sd * 4.8, 0, Math.PI / 2, 1, 0, { seg: [5.8, 0.9] });
      at('SG_Tempelwand', 0, -10.5, 0, 1, 0, { seg: [4.0, 0.9] }); at('SG_Treppe', 0, -4.0, 0, 1); for (const lz of [-4.6, -8.2]) col.addSeg(...W2(-2.2, lz), ...W2(2.2, lz), 1.8, 'wand');   // Treppe zur Tempelwand (nicht begehbar)
      for (const [lx, lz] of [[-8.6, -4], [8.4, 5]]) at('SG_SaeuleBruch', lx, lz, r() * 6, 1, 0.9, { tag: 'saeule' });
      for (const [lx, lz] of [[-8.6, 4], [8.6, -4]]) at('SG_Saeule', lx, lz, 0, 1.1, 0.9, { tag: 'saeule' });
      chest('c_tempel', ...W2(0, 1.5), o.rot); at('SZ_Schreiberpult', 3.0, -2.2, 0.3, 1, 0.7);
      for (const sd of [-1, 1]) { at('SZ_Glutbecken', sd * 2.6, 14.0, 0, 1, 1.0, { tag: 'feuer' }); const [x, z] = W2(sd * 2.6, 14.0); light(x, 2.5, z, 'fire', 1.1); }
      camp('l4_tempel', o.x, o.z, ['grabwaechter', 'mumie', 'mumie'], { wake: 18 });
    } else if (k === 'gerippe') {
      // Gerippe eines riesigen Sandwurms, halb im Sand
      at('SG_Riesengerippe', 0, 0, 0, 1, 0, { seg: [8.6, 1.4] }); col.addCircle(...W2(-8.4, 1.0), 2.2, 'knochen');
      at('SG_Knochen', 4, 6.4, 1, 1); at('SG_Knochen', -5, -6.2, 2, 1); at('SG_Sandhaufen', 6.6, -5.4, 0, 1, 1.0);
      chest('c_gerippe', ...W2(1.5, 6.0), o.rot + 1);
      camp('l4_gerippe', ...W2(0, 7), ['sandskorpion', 'sandskorpion', 'schakal'], { wake: 18 });
    } else if (k === 'kristalle') {
      // Bernsteingrotte: leuchtende Kristalle, Glutpilze, Stalagmiten
      for (let i = 0; i < 9; i++) { const a = r() * 6.283, d = 2.5 + Math.sqrt(r()) * 6, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, s = 0.9 + r() * 1.0; S('SG_Bernstein', x, z, r() * 6, s, -0.05, 0.55 * s, 'kristall'); if (i % 3 === 0) light(x, 1.4 * s, z, 'crystal', 0.6); }
      for (let i = 0; i < 4; i++) { const a = i * 1.6 + r(), x = o.x + Math.cos(a) * 7.5, z = o.z + Math.sin(a) * 7.5; S('SG_Glutpilze', x, z, r() * 6, 1 + r() * 0.5, 0, 0.4); }
      at('SG_Stalagmit', 8.2, 2, 0, 1.2, 1.1); at('SG_Stalagmit', -7.6, -3.5, 1, 1.0, 1.0);
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.8 + r() * 0.5, x = o.x + Math.cos(a) * 5.2, z = o.z + Math.sin(a) * 5.2; S('SZ_Wuestenrose', x, z, r() * 6, 1 + r() * 0.5, -0.05, 0.7); }
      chest('c_kristall', o.x, o.z, r() * 6);
      camp('l4_kristall', o.x, o.z, ['sandskorpion', 'grabgeist'], { wake: 16 });
    } else if (k === 'treibsand') {
      // Treibsand: zieht hinab und bremst; Sandteufel wirbeln; mitten darin ein halb versunkener Schatz
      for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(), d = i ? 4.5 + r() * 2 : 0; L.quick.push({ id: 'sand' + L.quick.length, x: o.x + Math.cos(a) * d, z: o.z + Math.sin(a) * d, r: i ? 2.2 + r() : 3.2 }); }
      at('SG_Sandwirbel', -7.5, -6, 0, 1); at('SG_Sandwirbel', 7.8, -5.5, 0, 0.8);
      chest('c_treibsand', ...W2(6.5, 6.5), r() * 6);
      camp('l4_treibsand', ...W2(-6, 6), ['sandskorpion', 'sandskorpion'], { wake: 16 });
    } else if (k === 'sphinx') {
      // Sphinx mit einer Allee aus Widdersphingen und zwei Feuerschalen davor
      at('SG_Sphinx', 0, -1.5, 0, 1, 0, { seg: [0.2, 3.1] }); col.addSeg(...W2(0, -8), ...W2(0, 4.8), 2.7, 'wand');
      for (const sd of [-1, 1]) { for (const lz of [7.4, 11.0]) at('SG_Widdersphinx', sd * 3.6, lz, -sd * Math.PI / 2, 1, 1.3, { tag: 'saeule' }); at('SZ_Glutbecken', sd * 4.8, 4.4, 0, 1, 1.0, { tag: 'feuer' }); const [x, z] = W2(sd * 4.8, 4.4); light(x, 2.2, z, 'fire', 1.1); }
      chest('c_sphinx', ...W2(0, 6.2), o.rot);
      camp('l4_sphinx', ...W2(0, 12), ['grabwaechter', 'schakal'], { wake: 18 });
    } else if (k === 'baustelle') {
      // Verlassene Baustelle: Stufenpyramide mit Feuerbecken, behauene Blöcke, Geröll und Sand
      at('SG_Stufenpyramide', 0, -1, 0, 1); { const q = 7.2; for (const [a, b, c2, d] of [[-q, -q, q, -q], [-q, q, q, q], [-q, -q, -q, q], [q, -q, q, q]]) col.addSeg(...W2(a, b - 1), ...W2(c2, d - 1), 0.4, 'wand'); }
      light(...(() => { const [x, z] = W2(0, -1); return [x, 11, z]; })(), 'fire', 1.2);
      at('SG_Steinbloecke', -9.8, 5.6, 0.6, 1, 0, { seg: [1.9, 0.9] }); at('SG_Steinbloecke', 9.8, 5.2, -0.9, 1, 0, { seg: [1.9, 0.9] });
      at('SG_Geroell', 4.4, 8.4, 0, 1, 1.2); at('SG_Sandhaufen', -4.8, 8.6, 0, 1, 1.0);
      chest('c_baustelle', ...W2(0, 8.2), o.rot);
      camp('l4_baustelle', ...W2(0, 9.5), ['mumie', 'sandskorpion', 'mumie'], { wake: 18 });
    }
  }
  // Grabtunnel in der Höhlenwand: behauener Eingang zwischen zwei Felswänden, davor eine Truhe
  { let best = null; for (let i = 0; i < 80 && !best; i++) { const a = rnd(0, 6.283), d = WALK4 - 3, x = Math.cos(a) * d, z = Math.sin(a) * d; if (sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + 14) && dist({ x, z }, L.start) > 30 && !inSquare(G, x, z, 14)) best = { x, z, a }; }
    if (best) { const rot = Math.atan2(-best.x, -best.z), o = frame({ k: 'grabtunnel', x: best.x, z: best.z, r: 8, rot }); L.pois.push(o); sites.push(o); flats.push({ x: o.x, z: o.z, r: 9, y: 0.4 });
      const W2 = (lx, lz) => o.toW(lx, lz), at = (n, lx, lz, lrot = 0, s = 1, cr = 0, op = {}) => { const [x, z] = W2(lx, lz); return S(n, x, z, o.rot + lrot, s, op.dy || 0, cr, 'wand', op); };
      at('SG_Tunnel', 0, 0, 0, 1, 0, { seg: [4.0, 1.6] }); for (const sd of [-1, 1]) at('SG_Hoehlenwand', sd * 9.4, -1.2, -sd * 0.25, 1, 0, { seg: [5.0, 1.6] });
      for (const sd of [-1, 1]) { at('SZ_Schlangenfackel', sd * 2.6, 2.6, 0, 1.1, 0.35); const [x, z] = W2(sd * 2.6, 2.6); light(x, 2.6, z, 'fire', 1.0); }
      chest('c_tunnel', ...W2(0, 6), o.rot); camp('l4_tunnel', ...W2(0, 8), ['grabgeist', 'mumie'], { wake: 16 }); } }

  // ---------------------------------------------------------------- Oase: Wasser heilt, Palmen, Papyrus, Lotus, Brunnen
  L.springs.push({ x: oasis.x, z: oasis.z, r: oasis.r - 1.2 });
  L.palms = [];
  { const kinds = ['SG_PalmeGross', 'SG_PalmeKlein', 'SG_PalmeGross', 'SG_Palmengruppe', 'SG_PalmeKlein', 'SG_PalmeGross', 'SG_PalmeKlein', 'SG_Palmengruppe', 'SG_PalmeGross', 'SG_PalmeKlein', 'SG_PalmeGross'];
    kinds.forEach((n, i) => { const a = i / kinds.length * 6.283 + r() * 0.3, d = oasis.r + 1.6 + r() * 3, x = oasis.x + Math.cos(a) * d, z = oasis.z + Math.sin(a) * d; L.palms.push({ x, z }); S(n, x, z, r() * 6.283, 0.9 + r() * 0.3, -0.05, n === 'SG_Palmengruppe' ? 1.4 : 0.4, 'tree'); }); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.4, d = oasis.r + 0.9, x = oasis.x + Math.cos(a) * d, z = oasis.z + Math.sin(a) * d; S('SZ_Lotuslaterne', x, z, r() * 6, 0.9, -0.05, 0.45); light(x, 1.3, z, 'lamp', 0.55); }   // Lotuslaternen (Sonnenfeuer)
  for (let i = 0; i < 9; i++) { const a = r() * 6.283, d = oasis.r + 0.2 + r() * 0.9; S('SG_Papyrus', oasis.x + Math.cos(a) * d, oasis.z + Math.sin(a) * d, r() * 6, 0.9 + r() * 0.4, -0.1); }
  // Ein zweiter, kleiner Teich mit Steinrand (heilt auch), Ziehbrunnen und Lotusbecken
  { const a = r() * 6.283; const pool = (k, n, s, cr) => { const aa = a + k, d = oasis.r + 8.5, x = oasis.x + Math.cos(aa) * d, z = oasis.z + Math.sin(aa) * d; S(n, x, z, -aa, s, 0, cr); return [x, z]; };
    const [px, pz] = pool(0, 'SG_Oase', 1, 0); L.springs.push({ x: px, z: pz, r: 2.6 }); pool(1.1, 'SG_Brunnen', 1, 0.9); pool(-1.0, 'SG_Lotus', 1, 0.8); pool(2.3, 'SG_Lotus', 0.9, 0.7); }
  // Treibsand auch draußen in den Dünen (abseits der Wege)
  for (let i = 0; i < 300 && L.quick.length < 9; i++) { const x = rnd(-100, 100), z = rnd(-40, 95), rr = rnd(2, 3.4); if (!free(x, z, rr + 2) || pathDist(x, z) < rr + 4 || L.quick.some(q => Math.hypot(q.x - x, q.z - z) < q.r + rr + 6)) continue; L.quick.push({ id: 'sand' + L.quick.length, x, z, r: rr }); }
  for (const q of L.quick) S('SG_Treibsand', q.x, q.z, r() * 6, q.r / 2.5, -0.02);

  // ---------------------------------------------------------------- Höhle: Felssäulen bis zur Decke, Felsen, Tropfsteine, Sand
  const clear = (x, z, pad) => pathDist(x, z) > 2.8 + pad && !pyrs.some(p => inSquare(p, x, z, 6 + pad)) && Math.hypot(x - oasis.x, z - oasis.z) > oasis.r + 4 + pad && Math.hypot(x - L.start.x, z - L.start.z) > 8 + pad && sites.every(s => Math.hypot(x - s.x, z - s.z) > s.r + pad) && !L.quick.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1 + pad);
  const scatter = (n, pad, rmin, rmax, fn) => { for (let i = 0, k = 0; i < n * 40 && k < n; i++) { const a = r() * 6.283, d = rmin + Math.sqrt(r()) * (rmax - rmin), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, pad)) continue; if (fn(x, z, k) !== false) k++; } };
  L.columns = [];   // gewaltige Felssäulen vom Boden bis zur Decke (SG_Felssaeule, in der Höhe gestreckt)
  for (let i = 0, n = 0; i < 600 && n < 7; i++) { const a = r() * 6.283, d = rnd(55, WALK4 - 8), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 8) || L.columns.some(c => Math.hypot(c.x - x, c.z - z) < 40)) continue; const rr = rnd(4.5, 7); L.columns.push({ x, z, r: rr }); col.addCircle(x, z, rr * 0.9, 'fels');
    const y0 = heightAt(x, z), hh = ceilAt(x, z) + 1.5 - y0; S('SG_Felssaeule', x, z, r() * 6.283, rr / 6.4, -0.4, 0, 'fels', { sy: hh / 32.6 / (rr / 6.4) }); n++; }
  L.rocks = [];
  scatter(26, 2.0, 0, WALK4 - 2, (x, z) => { const s = 0.7 + r() * 0.7; L.rocks.push({ x, z }); S('SG_FelsGross', x, z, r() * 6.283, s, -0.15, 1.9 * s, 'rock'); });
  scatter(36, 1.0, 0, WALK4 - 2, (x, z) => { const s = 0.7 + r() * 0.8; S('SG_FelsKlein', x, z, r() * 6.283, s, -0.05, 0.75 * s, 'rock'); });
  scatter(12, 1.4, 20, WALK4 - 4, (x, z) => { S('SG_Stalagmit', x, z, r() * 6.283, 0.9 + r() * 0.8, -0.05, 1.0, 'rock'); });
  scatter(6, 2.0, 30, WALK4 - 4, (x, z) => { S('SG_Felsnadel', x, z, r() * 6.283, 0.9 + r() * 0.6, -0.1, 1.1, 'rock'); });
  scatter(3, 6.0, 40, WALK4 - 6, (x, z) => { const rot = r() * 6.283, s = 1 + r() * 0.3; S('SG_Felsbogen', x, z, rot, s, -0.2, 0, 'rock'); for (const sd of [-1, 1]) col.addCircle(x + Math.cos(rot) * 4.4 * s * sd, z - Math.sin(rot) * 4.4 * s * sd, 1.3 * s, 'rock'); });
  scatter(8, 1.6, 20, WALK4 - 3, (x, z) => { S('SG_Geroell', x, z, r() * 6.283, 0.9 + r() * 0.5, -0.05, 1.2, 'rock'); });
  scatter(14, 0.6, 40, WALK4 - 2, (x, z) => { S('SG_Glutpilze', x, z, r() * 6.283, 0.9 + r() * 0.7, 0, 0.35); });
  scatter(8, 3.0, 40, WALK4 - 6, (x, z) => { const rot = r() * 6.283; S('SG_Duene', x, z, rot, 1 + r() * 0.4, -0.3, 0, 'rock', { seg: [4.2, 1.5] }); });
  scatter(12, 1.0, 10, WALK4 - 4, (x, z) => { S('SZ_Wuestenrose', x, z, r() * 6.283, 0.8 + r() * 0.6, -0.05, 0.6, 'rock'); });
  scatter(6, 1.4, 20, WALK4 - 4, (x, z) => { S('SG_Sandhaufen', x, z, r() * 6.283, 0.9 + r() * 0.4, -0.1, 1.1, 'rock'); });
  scatter(3, 1.0, 20, WALK4 - 10, (x, z) => { S('SG_Sandwirbel', x, z, 0, 0.8 + r() * 0.4, 0); });
  // Sandfälle aus Spalten der Decke und Lichtschächte (bis an die Decke gestreckt)
  scatter(5, 2.4, 30, WALK4 - 8, (x, z) => { const y0 = heightAt(x, z), s = 1.1; S('SG_Sandfall', x, z, r() * 6.283, s, -0.05, 1.6, 'rock', { sy: (ceilAt(x, z) - y0 + 0.5) / 12.8 / s }); });
  scatter(VAR.id === 'sonnengrotte' ? 6 : 3, 1.0, 15, WALK4 - 14, (x, z) => { const y0 = heightAt(x, z), s = 1.2; S('SG_Lichtschacht', x, z, r() * 6.283, s, 0, 0, 'ding', { sy: (ceilAt(x, z) - y0 + 0.5) / 14.25 / s }); });
  // Tropfsteine hängen von der Decke (Ursprung oben)
  for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (WALK4 + 4), x = Math.cos(a) * d, z = Math.sin(a) * d; S('SG_Tropfstein', x, z, r() * 6.283, 1.2 + r() * 1.4, 0, 0, 'ding', { y: ceilAt(x, z) + 0.6 }); }
  // Felswände an der Höhlengrenze (zur Mitte gewandt)
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + r() * 0.3, d = WALK4 + 2, x = Math.cos(a) * d, z = Math.sin(a) * d; if (L.pois.some(o => o.k === 'grabtunnel' && Math.hypot(o.x - x, o.z - z) < 16) || Math.hypot(x - L.start.x, z - L.start.z) < 20) continue; S('SG_Hoehlenwand', x, z, Math.atan2(-x, -z), 1.2 + r() * 0.4, -0.5); }
  // Kleinzeug: Dornbüsche, Knochen mit Skarabäen, Kiesel
  L.small = [];
  scatter(70, -0.4, 0, WALK4 - 2, (x, z) => { S('SG_Wuestenbusch', x, z, r() * 6.283, 0.7 + r() * 0.6, -0.02, 0, 'ding', { deko: 1 }); });
  scatter(22, -0.2, 0, WALK4 - 2, (x, z) => { S('SG_Knochen', x, z, r() * 6.283, 0.6 + r() * 0.5, -0.02, 0, 'ding', { deko: 1 }); });
  scatter(30, -0.4, 0, WALK4 - 2, (x, z) => { L.small.push({ n: 'Pebble_Round_2', x, z, rot: r() * 6.283, s: 0.6 + r() * 0.6 }); });
  // Am Hauptweg: Feuerschalen und Messinglaternen im Wechsel, vor der großen Pyramide eine Allee aus Widdersphingen
  L.lanterns = [];
  for (let i = 0; i < main.length - 2; i++) { const [ax, az] = main[i], [bx, bz] = main[i + 1], len = Math.hypot(bx - ax, bz - az); for (let t = 12; t < len - 8; t += 20 + r() * 6) { const ux = (bx - ax) / len, uz = (bz - az) / len, sd = L.lanterns.length % 2 ? 1 : -1, x = ax + ux * t - uz * 3.0 * sd, z = az + uz * t + ux * 3.0 * sd; if (Math.hypot(x - oasis.x, z - oasis.z) < oasis.r + 2 || L.quick.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1.5) || inSquare(G, x, z, 2)) continue; const lamp = L.lanterns.length % 2; L.lanterns.push({ x, z }); S(lamp ? 'SG_Laterne' : 'SG_Feuerschale', x, z, Math.atan2(ux, uz), lamp ? 1 : 0.85, 0, lamp ? 0.25 : 0.6, 'lantern'); light(x, lamp ? 2.4 : 1.9, z, lamp ? 'lamp' : 'fire', 0.8); } }
  { const [ax, az] = main[2], [bx, bz] = main[3], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, yaw = Math.atan2(ux, uz);
    for (let t = len - 4, k = 0; t > Math.max(6, len - 40) && k < 8; t -= 7, k += 2) for (const sd of [-1, 1]) { const x = ax + ux * t - uz * 4.2 * sd, z = az + uz * t + ux * 4.2 * sd; if (inSquare(G, x, z, 1) || L.quick.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 2)) continue; S('SG_Widdersphinx', x, z, yaw - sd * Math.PI / 2, 1, 0, 0, 'saeule', { seg: [0.3, 1.0] }); } }

  // ---------------------------------------------------------------- Gegner, Tiere, Truhen am Weg
  for (const q of L.relics) { const p = pyrs.find(y => y.id === q.pyr); q.rot = p.rot; }
  { const p = [(M1.x + M2.x) / 2, (M1.z + M2.z) / 2]; camp('l4_weg1', p[0] + 6, p[1], ['schakal', 'schakal']); camp('l4_weg2', (M2.x + gfx) / 2 - 6, (M2.z + gfz) / 2, ['grabwaechter', 'wuestenkobra']); }
  camp('l4_tor', gfx, gfz + 2, ['grabwaechter', 'grabgeist', 'grabwaechter'], { wake: 30 });
  // Hinterhalte: Skorpione brechen aus dem Sand, Mumien steigen auf
  for (let i = 0; i < 80 && L.ambush.length < 3; i++) { const sg = pick(segs), t = r(), x = sg[0] + (sg[2] - sg[0]) * t, z = sg[1] + (sg[3] - sg[1]) * t; if (dist({ x, z }, L.start) < 40 || dist({ x, z }, G) < G.S + 10 || L.ambush.some(q => Math.hypot(q.x - x, q.z - z) < 40) || sites.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 8)) continue;
    L.ambush.push({ id: 'amb' + L.ambush.length, x, z, r: 7, mobs: r() < 0.6 ? ['sandskorpion', 'sandskorpion', 'schakal'] : ['mumie', 'mumie', 'grabgeist'] }); }
  for (let i = 0, n = 0; i < 200 && n < 6; i++) { const a = r() * 6.283, d = rnd(15, WALK4 - 10), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 3)) continue; L.critters.push({ k: 'fennek', x, z }); n++; }

  // ---------------------------------------------------------------- Jeder Baustein mindestens einmal: was fehlt, kommt an den Rand
  const have = new Set(L.statics.map(s => s.n));
  for (const n of SG_ALL) { if (SG_LIVE.has(n) || have.has('SG_' + n)) continue;
    for (let i = 0; i < 200; i++) { const a = r() * 6.283, d = rnd(WALK4 - 26, WALK4 - 6), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 3)) continue; S('SG_' + n, x, z, Math.atan2(-x, -z), 1, 0, 1.2, 'ding'); sites.push({ x, z, r: 4 }); break; } }
  L.sgMissing = SG_ALL.filter(n => !SG_LIVE.has(n) && !L.statics.some(s => s.n === 'SG_' + n));

  // Truhen aus dem Paket (Deckel klappt auf); Nebel, Ende
  L.chestKit = 'SG_Truhe'; L.chestLid = 'SG_Truhe_Teil0';
  L.fog = { x: gx, z: gz, r0: 210, r1: 18 };
  return L;
}
