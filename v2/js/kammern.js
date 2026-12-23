// Kammern der Pyramiden (Ebene 4): Einrichtung nach Themen, reine Daten (gezeichnet in world4.js, Läufer und Sichtprüfung: kammerwerk.js). Die drei Pyramiden mit Sonnenstein sind je Run ein Sonnentempel, eine
// Schreiberkammer und ein Lotusgarten (Reihenfolge gewürfelt); Schatz- und Grabkammer bekommen Läufer, Verwehungen und Beiwerk. Alles mit eigenem Zufall:
// Wege, Gegner und Truhen der Karte bleiben gleich.
import { makeRng } from './rng.js';

// Höhe der Decke im Abstand d von der Wand (kleine Pyramide, Maßstab sc): Wand mit Gesims, darüber die Schräge
const decke = (d, sc) => 2.75 * sc + 1.2 * d;

// inP(p, n, lx, lz, rot, s, cr, o): Baustein in Pyramidenkoordinaten (Eingang bei +z) · onWall(p, n, Seite, t, y, s): an der Wand · light(x, y, z, Farbe, Stärke, o)
export function richteKammern(L, { inP: setze, onWall, light }) {
  const inP = (p, n, lx, lz, rot, s, cr = 0, o = {}) => setze(p, n, lx, lz, rot, s, cr, { ...o, dy: (o.dy || 0) + 0.04 * p.sc });   // der Hallenboden liegt 4 cm über dem Nullpunkt des Modells
  const q = makeRng((L.seed ^ 0x4a3e7) >>> 0), themen = q.shuffle(['sonne', 'schreiber', 'garten']); let nr = 0;
  const lampe = (p, lx, lz, k = 0.45) => { inP(p, 'SZ_Lotuslaterne', lx, lz, q() * 6.283, 1, 0.38); const [x, z] = p.toW(lx, lz); light(x, 1.15, z, 'lamp', k, { pyr: p.id, glanz: 0.16 }); };
  for (const p of L.pyramids) {
    if (p === L.great) {
      // Thronhalle: Läufer vom Tor bis vor das Mosaik, an den Wänden Grabbeigaben; die Mitte bleibt für den Kampf frei
      inP(p, 'WH_Laeufer_rot', 0, 15.2, 0, 2.1, 0, { dy: 0.026 }); const h = p.hi;
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { inP(p, 'SG_Sandhaufen', a * (h - 1.0), b * (h - 1.0), q() * 6.283, 2.3 + q() * 0.6, 0, { sy: 0.2 + q() * 0.1, dy: -0.03 }); const w = q(), dreh = q() * 6.283; if (a < 0 || b > 0) inP(p, 'SG_Amphoren', a * (h - 1.6), b * (h - 4.4 - w), dreh, 0.95, 0.9); }
      for (const sd of [-1, 1]) { inP(p, 'SG_Sarkophag', sd * (h - 1.4), -2.4, sd * Math.PI / 2, 1, 0, { seg: [1.3, 0.7] }); inP(p, 'SG_Goldsarg', sd * (h - 0.75), 2.6, -sd * Math.PI / 2, 1, 0.45); inP(p, 'SG_Kanopen', sd * (h - 0.6), 9.4, -sd * Math.PI / 2, 1, 0.5); inP(p, 'SG_Uschebti', sd * (h - 0.6), -9.2, -sd * Math.PI / 2, 1, 0.45); lampe(p, sd * 2.6, 22.6); }
      inP(p, 'SG_Schatzhaufen', 21.5, -23.2, 0.6, 1.1, 1.1); inP(p, 'SG_Schatzhaufen', 23.6, -21.4, 2.1, 0.8, 0.85); inP(p, 'SG_Schatzhaufen', -22.6, -22.8, 4.0, 1.0, 1.0); inP(p, 'SG_Kisten', 10.4, h - 0.9, Math.PI - 0.05, 1, 0, { seg: [1.2, 0.5] }); inP(p, 'SG_Kisten', -24.4, -6.0, Math.PI / 2 + 0.1, 0.95, 0, { seg: [1.2, 0.5] });
      continue;
    }
    const hi = p.hi, sc = p.sc, eck = hi - 0.5;
    // Vom Sand verweht: Haufen in den Ecken und am Eingang, flach gedrückt (man geht darüber)
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (q() < 0.8) inP(p, 'SG_Sandhaufen', a * (eck - 0.15), b * (eck - 0.15), q() * 6.283, 1.25 + q() * 0.6, 0, { sy: 0.16 + q() * 0.12, dy: -0.03 });
    for (const sd of [-1, 1]) inP(p, 'SG_Sandhaufen', sd * (p.door / 2 + 0.35), hi - 0.35, q() * 6.283, 1.0 + q() * 0.4, 0, { sy: 0.12 + q() * 0.08, dy: -0.03 });
    if (p.kind === 'relikt') {
      const th = p.thema = themen[nr++ % 3];
      inP(p, 'WH_Laeufer_' + { sonne: 'rot', schreiber: 'blau', garten: 'gruen' }[th], 0, 5.6 * sc, 0, sc, 0, { dy: 0.026 });
      if (th === 'sonne') {
        inP(p, 'SG_Sonnenkreis', 0, 0, 0, 1.12, 0, { dy: 0.015 });
        for (const sd of [-1, 1]) { inP(p, 'SZ_Glutbecken', sd * 3.7, -hi * 0.42, 0, 0.9, 0.8); const [x, z] = p.toW(sd * 3.7, -hi * 0.42); light(x, 2.2, z, 'fire', 0.8, { pyr: p.id }); lampe(p, sd * 1.75, 3.1 * sc); lampe(p, sd * 1.75, 7.6 * sc); }
        inP(p, 'SG_Gong', hi - 1.15, hi * 0.68, -Math.PI / 2, 0.92, 0, { seg: [0.95, 0.35] }); inP(p, 'SG_Kelch', -(hi - 0.55), hi * 0.62, Math.PI / 2, 1, 0.35); inP(p, 'SG_Salbgefaesse', -(hi - 0.5), hi * 0.74, Math.PI / 2, 1, 0.4);
        onWall(p, 'SG_Banner', 'w', -hi * 0.12, 0.02, 0.66 * sc); onWall(p, 'SG_Banner', 'o', -hi * 0.12, 0.02, 0.66 * sc); for (const sd of [-1, 1]) onWall(p, 'SG_Banner', 's', sd * hi * 0.52, 0.02, 0.66 * sc);
      } else if (th === 'schreiber') {
        for (const t of [-0.31, -0.1]) onWall(p, 'SG_Schriftrollen', 'w', t * hi, 0, 1); onWall(p, 'SG_Schriftrollen', 'o', -0.08 * hi, 0, 1); for (const sd of [-1, 1]) onWall(p, 'SG_Schriftrollen', 's', sd * hi * 0.5, 0, 1);
        for (const sd of [-1, 1]) { inP(p, 'SZ_Schreiberpult', sd * hi * 0.6, 0.1, -sd * Math.PI / 2 + (q() - 0.5) * 0.3, 1, 0.75); inP(p, 'SG_Teppich', sd * hi * 0.66, hi * 0.36, sd * (Math.PI / 2 + 0.15), 0.95); lampe(p, sd * hi * 0.42, hi * 0.4); inP(p, 'SG_Totenbuch', sd * 2.9, -hi * 0.36, -sd * 0.35, 1, 0.45); }
        inP(p, 'SG_Seelenwaage', 0, -hi * 0.55, 0, 1, 0, { seg: [0.95, 0.3] }); inP(p, 'SG_Oellampe', hi * 0.5, hi * 0.9, 2.6, 1);
      } else {
        // Lotusgarten: kleine Quellbecken, Palmen zur Mitte geneigt, Wurzeln hängen von der Schräge
        for (const sd of [-1, 1]) {
          const bx = sd * hi * 0.66, bz = hi * 0.02; inP(p, 'SG_Oase', bx, bz, sd > 0 ? 0.4 : 2.7, 0.36, 1.15, { dy: 0.02 });
          for (const [a, d, n, s] of [[0.6, 1.25, 'SG_Papyrus', 0.8], [2.2, 1.3, 'SG_Papyrus', 0.65], [3.9, 1.2, 'SG_Papyrus', 0.75], [5.1, 1.35, 'SG_Wuestenbusch', 0.8]]) inP(p, n, bx + Math.cos(a + sd) * d, bz + Math.sin(a + sd) * d * 0.85, q() * 6.283, s * (0.9 + q() * 0.25));
          inP(p, 'SG_PalmeKlein', sd * hi * 0.5, -hi * 0.26, sd > 0 ? Math.PI + 0.5 : -0.5, 0.78 + q() * 0.1, 0.35); inP(p, 'SG_PalmeKlein', sd * hi * 0.75, hi * 0.29, sd > 0 ? Math.PI - 0.5 : 0.5, 0.64 + q() * 0.1, 0.35);
          inP(p, 'SZ_Wuestenrose', sd * hi * 0.44, -hi * 0.4, q() * 6.283, 0.8, 0.45); inP(p, 'SG_Wuestenbusch', sd * hi * 0.8, hi * 0.37, q() * 6.283, 0.9);
          const wz = -hi * 0.1 + (q() - 0.5) * 2, d = hi * 0.36; inP(p, 'SZ_Wurzelhang', sd * (hi - d), wz, q() * 6.283, 0.55, 0, { dy: decke(d, sc) - 0.09 }); lampe(p, sd * 1.75, 3.1 * sc);
        }
        inP(p, 'SG_Amphoren', -hi * 0.8, hi * 0.72, q() * 6, 0.8, 0.8); inP(p, 'SG_Lotus', 1.7, 1.35, 0.4, 0.45, 0, { dy: 0.01 }); inP(p, 'SG_Lotus', -1.65, 1.4, 2.4, 0.4, 0, { dy: 0.01 });
      }
      if (th !== 'garten') { inP(p, 'SG_Amphoren', -hi * 0.8, hi * 0.8, q() * 6, 0.75, 0.75); if (th === 'schreiber') inP(p, 'SG_Kisten', hi * 0.78, hi * 0.86, Math.PI + 0.06, 0.85, 0, { seg: [1.2, 0.5] }); }
    } else if (p.kind === 'schatz') {
      inP(p, 'WH_Laeufer_rot', 0, 5.4 * sc, 0, sc, 0, { dy: 0.026 }); inP(p, 'SG_Sonnenkreis', 0, -hi * 0.3, 0, 0.62, 0, { dy: 0.015 });
      for (const sd of [-1, 1]) { lampe(p, sd * 1.75, 3.1 * sc); inP(p, 'SG_Horus', sd * hi * 0.62, -hi * 0.7, -sd * 0.5, 0.85, 0.75); inP(p, 'SG_Schatzhaufen', sd * (hi - 1.0), hi * 0.62, q() * 6.283, 0.62 + q() * 0.2, 0.75); onWall(p, 'SG_Banner', 's', sd * hi * 0.6, 0.02, 0.66 * sc); }
      inP(p, 'SG_Kisten', -hi * 0.76, -hi * 0.06, Math.PI / 2 + 0.08, 0.8, 0, { seg: [1.2, 0.5] }); inP(p, 'SG_Amphoren', hi * 0.8, hi * 0.02, q() * 6, 0.75, 0.75);
    } else if (p.kind === 'gruft') {
      inP(p, 'SG_Amphoren', hi * 0.84, hi * 0.86, q() * 6, 0.75, 0.75); inP(p, 'SG_Goldsarg', -hi * 0.46, hi - 0.6, Math.PI, 1, 0.45); inP(p, 'SG_Kanopen', hi * 0.55, hi * 0.9, Math.PI, 1, 0.5); inP(p, 'SG_Weihrauch', -hi * 0.43, hi * 0.36, 0, 1, 0.3);
      for (const [a, b] of [[-0.75, 0.42], [-0.28, 0.42], [0.36, 0.44]]) inP(p, 'SG_Oellampe', a * hi, b * hi, q() * 6.283, 0.9);
      inP(p, 'SG_Teppich', hi * 0.45, -hi * 0.55, Math.PI / 2 - 0.2, 0.9); lampe(p, hi * 0.72, -hi * 0.78); onWall(p, 'SG_Banner', 'n', hi * 0.02, 0.02, 0.62 * sc);
    }
    // Aus einem Riss in der Schräge rieselt Sand auf einen Haufen (nicht im Garten)
    if (p.thema !== 'garten' && p.thema !== 'sonne') { const d = 1.5, a = p.kind === 'gruft' ? -1 : 1, b = p.kind === 'gruft' ? 1 : -1, h = decke(d, sc); if (p.kind !== 'schatz') { inP(p, 'SG_Sandfall', a * (hi - d - 0.4), b * (hi - d - (p.kind === 'gruft' ? 2.4 : 0.6)), 0, 0.3, 0, { sy: h / 12.85 / 0.3 }); } }
  }
}
