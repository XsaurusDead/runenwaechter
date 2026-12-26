// Sechs verschiedene kleine Pyramiden für Ebene 4 (Bausatz assets/stage4_neu.glb, geladen in duenenglanz.js): welche Art wo steht und wie ihre Halle
// eingerichtet ist. Reine Daten, ohne three.js: Läufer und Gast rechnen dasselbe. Gezeichnet wird in world4.js, gerufen aus layout4.js.
//   SG_Pyr<Art>         Außenbau mit Portal und Gang, Maße wie SG_PyramideKlein (24 m Kante, Tor 3 × 2,48 m; Maßstab p.sc)
//   SG_Pyr<Art>_Halle   Innenraum dazu (9,4 m halbe Weite), gehört zu den Innenräumen und wird von außen nur durch das Tor gezeichnet
//   SG_Pyr<Art>_<Teil>  Saeule, Wandbild, Sockel, Haenge und fünf bis sechs Prunkstücke
export const PYR_ARTEN = ['Stufen', 'Knick', 'Ziegel', 'Obsidian', 'Schief', 'Garten'];
export const pyrAussen = (p) => p.art ? 'SG_Pyr' + p.art : 'SG_PyramideKlein';
export const pyrHalle = (p) => p.art ? `SG_Pyr${p.art}_Halle` : null;

// Prunkstücke: Halbmesser für die Kollision, m = darf mitten im Raum stehen, licht = eigenes Licht [Höhe, Farbe, Stärke]
const STUECKE = {
  Stufen: { gross: ['Koenig', 1.0], ecken: [['Djed', 0.7], ['Gefaesse', 0.9]], seite: [['Nilpferd', 1.0], ['Barke', 1.3]] },
  Knick: { gross: ['Armillar', 1.05, [1.9, 0xffc860, 0.5]], ecken: [['Meteorit', 0.75, [1.7, 0xff7a30, 0.6]], ['Wasseruhr', 0.8]], seite: [['Apis', 1.0], ['Pavian', 0.7]] },
  Ziegel: { gross: ['Sachmet', 0.8], ecken: [['Kessel', 0.95, [1.8, 'fire', 0.8]], ['Thron', 1.0]], seite: [['Streitwagen', 1.2], ['Loewe', 1.1]], extra: ['Waffen', 0.6] },
  Obsidian: { gross: ['Sarg', 1.05, [1.2, 0xb070ff, 0.7]], ecken: [['Kaefig', 0.7, [1.4, 0xc090ff, 0.5]], ['Dornen', 1.05, [1.4, 0xa060ff, 0.5]]], seite: [['Anubis', 1.1], ['Skarabaeus', 0.95]], extra: ['Obelisken', 1.3, [1.4, 0xb070ff, 0.6]] },
  Schief: { gross: ['Koloss', 1.3], ecken: [['Kobra', 1.0], ['Schatz', 1.05]], seite: [['Tisch', 1.0], ['Sanduhr', 0.75, [1.4, 0xffd890, 0.4]]], extra: ['Geruest', 1.25] },
  Garten: { gross: ['Brunnen', 1.25], ecken: [['Isis', 0.8], ['Papyrus', 0.6]], seite: [['Sobek', 1.1], ['Ibis', 1.0]], extra: ['Laube', 1.2] },
};
// Höhe der Decke im Abstand r von der Mitte (Maßstab 1), an den Modellen gemessen: [r, y] von innen nach außen
const DECKE = { Stufen: [[5.6, 8.2], [9.4, 3.2]], Knick: [[4.7, 8.5], [9.4, 2.9]], Ziegel: [[5.0, 7.9], [9.4, 2.9]], Obsidian: [[4.4, 8.5], [9.4, 2.9]], Schief: [[6.3, 6.4], [9.4, 2.9]], Garten: [[5.2, 7.35], [9.4, 2.9]] };
export const pyrDecke = (art, r) => { const [[a, h], [b, k]] = DECKE[art]; return r <= a ? h : h + (k - h) * Math.min(1, (r - a) / (b - a)); };
const LAEUFER = { Stufen: 'rot', Knick: 'blau', Ziegel: 'rot', Garten: 'gruen' };
const KLEIN = [['Salbgefaesse', 0.85], ['Uschebti', 0.85], ['Kanopen', 0.6], ['Oellampe', 1]], STAND = ['Goldmaske', 'Kelch', 'Insignien', 'Schmuck', 'HorusAuge', 'Ankh'];   // Grabbeigaben auf den Sockeln und auf eigenen Ständern
const FACKEL = { Obsidian: 0xb890ff, Knick: 'lamp', Garten: 'lamp' };   // Farbe der Wandleuchten, sonst Fackelschein

// q: eigener Würfel des Aufrufers. Welche Pyramide welche Art bekommt: alle sechs kommen vor, bei weniger Plätzen fehlen die letzten der gemischten Reihe
export function verteileArten(pyrs, q) { const A = q.shuffle([...PYR_ARTEN]); pyrs.forEach((p, i) => { p.art = A[i % A.length]; }); }

// Einrichtung einer Halle. Sonnenstein, Truhe, Grabtor, Zwischenwand, Speerfallen und Gegner setzt layout4.js wie bisher; ihre Plätze bleiben hier frei.
//   relikt: Mitte frei (Sonnenstein) · schatz: Truhe vor der Rückwand · gruft: Zwischenwand bei z = −0,15 hi mit Tor bei x = 0,33 hi, Truhe hinten links
export function richtePyramide(L, p, { inP, onWall, light }, nr = 0) {
  const art = p.art, V = STUECKE[art], hi = p.hi, sc = p.sc, T = `SG_Pyr${art}_`, boden = 0.04 * sc;
  const setz = (n, x, z, rot, s, cr, o = {}) => inP(p, T + n, x * hi, z * hi, rot, s, cr, { ...o, dy: (o.dy || 0) + boden });
  const stueck = ([n, r, l], x, z, rot, s = 1) => { setz(n, x, z, rot, s, r * s); if (l) { const [a, b] = p.toW(x * hi, z * hi); light(a, l[0] * s, b, l[1], l[2], { pyr: p.id }); } };
  inP(p, pyrHalle(p), 0, 0, 0, sc);
  for (const [x, z] of [[9, 4.7], [9, -4.7], [-4.7, -9], [4.7, -9], [-9, 0]]) { const [a, b] = p.toW(x * sc, z * sc); light(a, 1.9 * sc, b, FACKEL[art] || 'torch', 0.85, { wall: 1, pyr: p.id }); }
  if (LAEUFER[art]) { inP(p, 'WH_Laeufer_' + LAEUFER[art], 0, 5.6 * sc, 0, sc, 0, { dy: boden + 0.026 }); for (const s of [-1, 1]) { inP(p, 'SZ_Lotuslaterne', s * 1.75, 3.1 * sc, s, 1, 0.38, { dy: boden }); const [a, b] = p.toW(s * 1.75, 3.1 * sc); light(a, 1.15, b, 'lamp', 0.45, { pyr: p.id, glanz: 0.16 }); } }
  let kl = nr; const sockel = (x, z, rot = 0) => { setz('Sockel', x, z, rot, 1, 0.6); const [n, s] = KLEIN[kl++ % KLEIN.length]; inP(p, 'SG_' + n, x * hi, z * hi, rot, s, 0, { dy: boden + 1.0 }); };
  const blick = (x, z) => Math.atan2(-x, -z);   // schaut zur Mitte
  const k = (r) => pyrDecke(art, r) * sc, cs = (k(5.64) - 0.03 * sc) / 5.75;   // Säulen reichen genau bis unter die Decke
  const wandbild = (seite, t) => onWall(p, T + 'Wandbild', seite, t * hi, 0.16 * sc, sc * 0.92);
  const haengt = (x, z, s = 1) => setz('Haenge', x, z, 0.4, s, 0, { dy: k(Math.max(Math.abs(x), Math.abs(z)) * 9.4 + 0.9) - boden });
  if (p.kind === 'gruft') {
    // vorn: zwei Särge und Mumie des Layouts; hinten Truhe links, Prunkstück rechts
    stueck(V.gross, 0.72, -0.72, blick(0.72, -0.72)); stueck(V.ecken[0], -0.8, -0.42, Math.PI / 2, 0.9); stueck(V.ecken[1], 0.8, 0.8, blick(0.8, 0.8)); stueck(V.seite[1], 0.8, 0.12, -Math.PI / 2, 0.95); sockel(0.08, -0.86);
    wandbild('n', 0); wandbild('w', 0.28); wandbild('o', -0.02); haengt(-0.12, 0.42); haengt(0.05, -0.52);
    return;
  }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) setz('Saeule', x * 0.6, z * 0.6, 0, cs, 0.72 * cs);
  for (const t of [-0.25, 0.25]) wandbild('n', t); wandbild('o', 0); for (const t of [-0.27, 0.27]) wandbild('w', t); for (const t of [-0.52, 0.52]) wandbild('s', t);
  if (p.kind === 'schatz') { stueck(V.gross, 0, -0.18, 0); for (const s of [-1, 1]) sockel(s * 0.3, 0.12); } else stueck(V.gross, 0, -0.8, 0);
  stueck(V.ecken[0], -0.79, -0.8, blick(-1, -1)); stueck(V.ecken[1], 0.79, -0.8, blick(1, -1));
  stueck(V.seite[0], -0.8, 0.02, Math.PI / 2); stueck(V.seite[1], 0.8, 0.02, -Math.PI / 2);
  if (V.extra) { stueck(V.extra, -0.78, 0.76, blick(-1, 1)); sockel(0.8, 0.8, 0.4); } else for (const s of [-1, 1]) sockel(s * 0.8, 0.8, 0.4 * s);
  for (const s of [-1, 1]) { haengt(s * 0.3, 0.32); inP(p, 'SG_' + STAND[(nr * 2 + (s > 0)) % STAND.length], s * 0.38 * hi, -0.6 * hi, -s * 0.5, 1, 0.45, { dy: boden }); }
}
