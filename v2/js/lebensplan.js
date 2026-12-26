// Lebendige Welten, Teil 1: wohin die neuen Bausteine und Tiere kommen (Paket „Lebendige Welten“). Reine Rechnung ohne Darstellung.
// planeLeben(level, L, da) läuft nach makeLayoutN und vor dem Weltbau. Es sucht für jedes Stück die freieste passende Stelle (Abstand zu
// Hindernissen, Wegen, Lagern, Fallen, Truhen), trägt es in die Listen der Karte ein (L.statics, L.small, L.leben) und legt Kollision an.
// Eigener Würfel aus dem Karten-Seed: gleicher Seed = gleiche Plätze auf jedem Gerät, die übrige Karte bleibt, wie sie ist.
// da(name) sagt, ob es den Baustein gibt; fehlt das Zusatzkit, bleibt die Karte leer wie bisher.
import { passeAn, pcFormen, FASSUNG } from './umriss.js';
import { makeRng } from './rng.js';

const TAU = Math.PI * 2, hyp = Math.hypot;

// ---- Was schon da ist: Kreise [x, z, r] in einem Raster. hart = darf nie überdeckt werden
class Felder {
  constructor(cell = 8) { this.c = cell; this.g = new Map(); }
  dazu(x, z, r) { if (!Number.isFinite(x + z + r) || r <= 0) return; const e = [x, z, r], c = this.c; for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) { const k = i * 4096 + j; if (!this.g.has(k)) this.g.set(k, []); this.g.get(k).push(e); } }
  // Abstand zum nächsten Kreis, höchstens max (negativ = überdeckt)
  luft(x, z, max = 8) { const c = this.c; let d = max; for (let i = Math.floor((x - max) / c); i <= Math.floor((x + max) / c); i++) for (let j = Math.floor((z - max) / c); j <= Math.floor((z + max) / c); j++) for (const e of this.g.get(i * 4096 + j) || []) d = Math.min(d, hyp(e[0] - x, e[1] - z) - e[2]); return d; }
}
// Halbmesser, den die Dinge der Karte freihalten: Name der Liste (oder des Einzelplatzes) -> r oder Funktion
const FREI = {
  trees: (o) => 1.3 * (o.s || 1), rocks: (o) => 1.4 * (o.s || 1), bushes: (o) => 0.9 * (o.s || 1), spires: (o) => 1.8 * (o.s || 1), crystals: (o) => o.rad + 0.3, statics: (o) => o.s ? 0.9 : 0.9, lanterns: 0.8, houses: 5.5, chests: 2.2, tueren: 3,
  camps: 7.5, ambush: (o) => (o.r || 7) * 0.75, traps: 2.4, spores: (o) => o.r + 1, arrows: 3, nests: 2, bogs: (o) => o.r + 0.8, sets: (o) => o.r || 3, landmarks: 3.5, miniDeko: 2.5, sites: 0, stadtfrei: (o) => o.r, towers: 6, ruins: 7,
  seals: (o) => o.r + 1.5, pois: (o) => (o.r || 6) + 2, thin: (o) => o.r + 1, springs: (o) => (o.r || 2) + 1, geysers: 3, drops: 2, tents: 3, fires: 2.4, pyramids: (o) => o.S * 0.72 + 3, relics: (o) => o.r + 1, quick: (o) => o.r + 0.8, plates: 1.6, pillars: (o) => o.r + 0.6,
  start: 5, arrival: 5, gate: 11, camp: (o) => o.r + 4, cross: 4, grove: 7, hamlet: 5, hut: 6, pond: (o) => o.r + 0.4, tower: 7, gross: (o) => o.r, shrine: 7.5, altar: 4, fire: 3, bossChest: 3, miniOrt: 8, steg: 4, lake: (o) => o.r + 0.6, oasis: (o) => o.r * 0.92, castle: (o) => o.P + 4, mine: 7, exit: 5, bossSpot: 8,
};
function aufnehmen(L) {
  const F = new Felder(); for (const [k, w] of Object.entries(FREI)) { const v = L[k]; if (!v) continue; for (const o of Array.isArray(v) ? v : [v]) F.dazu(o.x, o.z, typeof w === 'function' ? w(o) : w); }
  const c = L.crevasse; if (c) for (let t = 0; t <= 1; t += 2 / c.len) F.dazu(c.ax + (c.bx - c.ax) * t, c.az + (c.bz - c.az) * t, c.w / 2 + 2.5);
  return F;
}

// Platz suchen. o: r = freier Halbmesser, weg = [mindestens, höchstens] Abstand vom Weg, um = { x, z, von, bis } (sonst ganze Karte), hang = erlaubter
// Höhenunterschied, wald = 1 will Wald, -1 meidet ihn, abst = Abstand zu den bisherigen Plätzen derselben Art
function sucher(L, F, r) {
  const H = L.heightAt, col = L.col, W = L.pathDist || (() => 6);
  return (o, liste = []) => {
    let best = null, bw = -1e9; const [w0, w1] = o.weg || [1.5, 60], R = L.R - o.r - (o.rand ?? 10);
    for (let i = 0; i < (o.versuche || 170); i++) {
      let x, z; const a = r() * TAU, u = r();
      if (o.um) { const d = Math.sqrt(o.um.von ** 2 + u * (o.um.bis ** 2 - o.um.von ** 2)); x = o.um.x + Math.cos(a) * d; z = o.um.z + Math.sin(a) * d; } else { const d = Math.sqrt(u) * R; x = Math.cos(a) * d; z = Math.sin(a) * d; }
      if (hyp(x, z) > R) continue; const w = W(x, z); if (w < w0 + o.r || w > w1 + o.r) continue;
      if (o.feld ? x < o.feld.x0 + o.r || x > o.feld.x1 - o.r || z < o.feld.z0 + o.r || z > o.feld.z1 - o.r : L.field && x > L.field.x0 - o.r && x < L.field.x1 + o.r && z > L.field.z0 - o.r && z < L.field.z1 + o.r) continue;
      if (o.nur && !o.nur(x, z)) continue; if (liste.some(p => hyp(p.x - x, p.z - z) < (o.abst ?? 12))) continue;
      const l = F.luft(x, z, 8) - o.r; if (l < 0 || col.nah(x, z, o.r * 0.95) || L.grotte?.eingaenge.some(e => Math.hypot(x - e.x, z - e.z) < 11 + o.r)) continue;   // die Eingänge der Eisgrotten bleiben frei
      const y = H(x, z); let u0 = y, u1 = y; for (let k = 0; k < 8; k++) { const b = k / 8 * TAU, h = H(x + Math.cos(b) * o.r * 0.8, z + Math.sin(b) * o.r * 0.8); u0 = Math.min(u0, h); u1 = Math.max(u1, h); } if (u1 - u0 > (o.hang ?? 0.35 + o.r * 0.22)) continue;
      const wald = L.forest ? L.forest(x, z) : 0, g = Math.min(l, o.eng ?? 2.5) * 0.7 - (u1 - u0) * 1.5 - Math.abs(w - o.r - (o.nahe ?? (w0 + Math.min(w1, w0 + 9)) / 2)) * 0.09 + wald * (o.wald || 0) * 3 + r() * 1.2;
      if (g > bw) { bw = g; best = { x, z, y }; }
    }
    return best;
  };
}
// Drehung, mit der die Vorderseite (+z) zum Weg zeigt
function zumWeg(L, x, z) { const W = L.pathDist; if (!W) return 0; const e = 1.5; return Math.atan2(W(x - e, z) - W(x + e, z), W(x, z - e) - W(x, z + e)); }

// ---- Pläne der Ebenen. n = Baustein, zahl, r, k = Kollision (Halbmesser oder Liste [x, z, r] in Modellmaßen), art: 's' feste Netze, 'k' Kleinkram (nur nah sichtbar)
const PLAN = {
  1: (L) => { const hof = L.farm, dorf = L.hamlet, T = L.pond; return [
    { n: 'Windmuehle', zahl: 1, r: 4.8, k: 2.35, um: { x: hof.x, z: hof.z, von: 12, bis: 46 }, weg: [4, 30], hang: 1.6, wald: -1, blick: 1, name: 'muehle' },
    { n: 'Pilzhaus', zahl: 4, r: 2.7, k: 1.55, weg: [2.5, 16], wald: 0.6, blick: 1, abst: 40, name: 'pilzhaus' },
    { n: 'Ballon', zahl: 2, abst: 80, r: 3.6, k: 0.95, weg: [5, 24], hang: 1.0, wald: -1, blick: 1 },
    { n: 'Trauerweide', zahl: 2, r: 1.7, k: 0.5, um: { x: T.x, z: T.z, von: T.r + 2, bis: T.r + 7 }, weg: [1.5, 40], abst: 9, hang: 1.4, name: 'weide' },
    { n: 'Apfelbaum', zahl: 6, r: 2.0, k: 0.32, um: { x: hof.x, z: hof.z, von: 7, bis: 30 }, weg: [1.5, 24], abst: 5.6, hang: 1.0, wald: -1 },
    { n: 'Apfelbaum', zahl: 2, r: 2.0, k: 0.32, um: { x: dorf.x, z: dorf.z, von: 8, bis: 26 }, weg: [1.5, 20], abst: 7, hang: 1.0, wald: -1 },
    { n: 'Heuhaufen', zahl: 2, r: 2.0, k: 1.45, um: { x: hof.x, z: hof.z, von: 6, bis: 32 }, weg: [2, 24], abst: 9, wald: -1 },
    { n: 'Heuballen', zahl: 8, r: 1.3, k: 0.85, um: { x: hof.x, z: hof.z, von: 6, bis: 34 }, weg: [1.5, 24], abst: 4.5, wald: -1, name: 'ballen' },
    { n: 'Bienenkoerbe', zahl: 4, r: 1.8, k: [[-1.0, 0, 0.5], [0, 0, 0.55], [1.0, 0, 0.5]], weg: [2, 10], wald: -0.5, blick: 1, abst: 40 },
    { n: 'Vogelscheuche', zahl: 1, r: 1.4, k: 0.22, feld: L.field, um: { x: (L.field.x0 + L.field.x1) / 2, z: (L.field.z0 + L.field.z1) / 2, von: 0, bis: 6 }, weg: [-9, 90], hang: 1.4, blick: 1 },
    { n: 'Blumenwagen', zahl: 1, r: 2.0, k: [[-0.7, 0, 0.75], [0.6, 0, 0.75]], um: { x: dorf.x, z: dorf.z, von: 5, bis: 20 }, weg: [0.8, 8], blick: 1 },
    { n: 'Picknick', zahl: 5, r: 1.7, weg: [2, 12], wald: -0.6, blick: 1, abst: 35, hang: 0.45, dy: 0.04 },
    { n: 'Kaninchenbau', zahl: 7, r: 2.0, k: 1.1, weg: [3, 16], blick: 1, abst: 24, wald: -0.3, name: 'bau' },
    { n: 'Vogelhaus', zahl: 10, r: 0.7, k: 0.16, weg: [0.5, 4], blick: 1, abst: 22 },
    { n: 'Feenpilze', zahl: 11, r: 1.3, k: 0.42, weg: [2.5, 20], wald: 1, abst: 14, blick: 1 },
    { n: 'Sonnenblumen', zahl: 7, r: 1.1, um: { x: hof.x, z: hof.z, von: 6, bis: 34 }, weg: [0.8, 20], abst: 3.4, wald: -1, blick: 1 },
    { n: 'Sonnenblumen', zahl: 3, r: 1.1, um: { x: dorf.x, z: dorf.z, von: 6, bis: 22 }, weg: [0.8, 12], abst: 5, wald: -1, blick: 1 },
    { n: 'Lavendel', zahl: 55, r: 0.6, weg: [0.6, 14], abst: 1.5, wald: -0.6, art: 'k', eng: 0.8, versuche: 40, truppe: 5 },
    { n: 'Pusteblumen', zahl: 48, r: 0.45, weg: [0.6, 12], abst: 1.3, wald: -0.6, art: 'k', eng: 0.6, versuche: 40, truppe: 4 },
  ]; },
  2: (L) => { const S = L.lake; return [
    { n: 'Blockhuette', zahl: 2, r: 4.6, k: 3.0, weg: [2.5, 18], hang: 1.2, blick: 1, name: 'huette' },
    { n: 'Iglu', zahl: 3, r: 3.6, k: 2.55, weg: [2.5, 18], hang: 1.0, blick: 1, abst: 45, name: 'iglu' },
    { n: 'Schneeburg', zahl: 2, r: 3.2, k: [[-1.6, 0, 1.1], [0, 0, 1.2], [1.5, 0, 1.1]], weg: [2, 14], hang: 0.9, blick: 1 },
    { n: 'Schmucktanne', zahl: 6, r: 2.0, k: 0.55, weg: [1, 7], abst: 30 },
    { n: 'Schneemann', zahl: 8, r: 1.3, k: 0.7, weg: [0.8, 5], abst: 26, blick: 1 },
    { n: 'Totempfahl', zahl: 4, r: 1.6, k: 0.5, weg: [1.2, 8], abst: 50, blick: 1 },
    { n: 'Nordlichtbaum', zahl: 9, r: 1.9, k: 0.4, weg: [2.5, 18], abst: 26 },
    { n: 'Eisschwan', zahl: 2, r: 1.4, k: 0.75, um: { x: S.x, z: S.z, von: S.r + 1.5, bis: S.r + 10 }, weg: [0.5, 60], abst: 8, hang: 1.0, blick: 1 },
    { n: 'Schneegloeckchen', zahl: 48, r: 0.5, weg: [0.5, 9], abst: 1.3, art: 'k', eng: 0.6, versuche: 40, truppe: 5 },
  ]; },
  4: (L) => { const O = L.oasis; return [
    { n: 'Wuestenschiff', zahl: 2, r: 4.8, k: [[-2.6, 0, 1.3], [-0.6, 0, 1.6], [1.6, 0, 1.4], [3.4, 0, 0.8]], weg: [4, 26], hang: 1.8, blick: 1, abst: 90 },
    { n: 'Riesenhand', zahl: 2, r: 2.2, k: 1.15, weg: [4, 24], blick: 1, abst: 90 },
    { n: 'Teeplatz', zahl: 3, r: 2.2, k: [[-1.35, -1.0, 0.2], [1.35, -1.0, 0.2]], weg: [1.8, 9], blick: 1, abst: 50, hang: 0.7, eben: 2.3, name: 'tee' },
    { n: 'Toepferei', zahl: 2, r: 2.2, k: 0.85, weg: [1.6, 9], blick: 1, abst: 70, hang: 0.7, eben: 2.0 },
    { n: 'Windspiel', zahl: 6, r: 1.7, k: [[-1.1, 0, 0.16], [1.1, 0, 0.16]], weg: [1.2, 8], blick: 1, abst: 34 },
    { n: 'Drachenbaum', zahl: 10, r: 1.8, k: 0.42, weg: [2, 20], abst: 20, hang: 1.2 },
    { n: 'Saguaro', zahl: 26, r: 1.2, k: 0.38, weg: [1.5, 24], abst: 10, hang: 1.2 },
    { n: 'Feigenkaktus', zahl: 14, r: 1.4, k: 0.75, weg: [1.5, 20], abst: 13, blick: 1 },
    { n: 'Kugelkakteen', zahl: 20, r: 0.9, k: 0.5, weg: [1, 14], abst: 9 },
    { n: 'Bluetenteppich', zahl: 14, r: 0.9, um: { x: O.x, z: O.z, von: O.r + 0.5, bis: O.r + 14 }, weg: [0.4, 60], abst: 2.2, art: 'k', eng: 0.8 },
    { n: 'Bluetenteppich', zahl: 27, r: 0.9, weg: [0.6, 14], abst: 2.0, art: 'k', eng: 0.8, versuche: 50, truppe: 3 },
  ]; },
};
// Vorsatz der Namen in den Listen der jeweiligen Ebene
const NAME = { 1: (n) => n, 2: (n) => 'RF_' + n, 4: (n) => 'SG_' + n };

export function planeLeben(level, L, da = () => true) {
  const r = makeRng(((L.seed || 4711) ^ 0x1eb3) >>> 0), orte = {}, tiere = []; L.lebensTiere = tiere;
  const dreh = (o, x, z) => { const s = Math.sin(o.rot), c = Math.cos(o.rot); return [o.x + x * c + z * s, o.z - x * s + z * c]; };   // Punkt im Modell -> Karte
  const anlegen = (o, k, cols = [L.col]) => { for (const [x, z, rad] of typeof k === 'number' ? [[0, 0, k]] : k || []) { const [a, b] = dreh(o, x * (o.s || 1), z * (o.s || 1)); for (const c of cols) c.addCircle(a, b, rad * (o.s || 1), 'prop').of = o; } };
  if (level === 3) planeMine(L, r, da, anlegen, orte, tiere); else if (level === 5) planeSchlund(L, r, da, anlegen, tiere);
  if (!PLAN[level]) return orte;
  const F = aufnehmen(L), such = sucher(L, F, r), nn = NAME[level];
  for (const p of PLAN[level](L)) {
    if (!da(p.n)) continue; const liste = orte[p.name || p.n] ||= []; let kern = null, rest = 0;
    for (let i = 0; i < p.zahl; i++) {
      if (p.truppe && rest <= 0) { kern = null; rest = p.truppe; }   // Blumen wachsen in Gruppen
      const q = such(kern ? { ...p, um: { x: kern.x, z: kern.z, von: 0.6, bis: 3.4 } } : p.truppe ? { ...p, versuche: 60, abst: 12 } : p, liste); rest--; if (!q) { rest = 0; continue; } if (p.truppe && !kern) kern = q;
      const o = { n: nn(p.n), x: q.x, z: q.z, rot: p.blick ? zumWeg(L, q.x, q.z) + (r() - 0.5) * 0.5 : r() * TAU, s: p.k && p.r > 2 ? 1 : 0.9 + r() * 0.22, dy: p.dy ?? -0.03, leben: true };
      if (p.eben) L.ebne?.(q.x, q.z, p.eben * o.s, 1.8);   // flache Böden (Teppich, Werkstatt) stehen auf geglättetem Sand
      liste.push(o); F.dazu(q.x, q.z, p.r); (p.art === 'k' ? L.small : L.statics).push(o); anlegen(o, p.k);
      for (const [k, f] of RAEUMEN) if (L[k] && p.art !== 'k') { const rr = p.r * f; L[k] = L[k].filter(g => hyp(g.x - q.x, g.z - q.z) > rr); }   // Gras und Kies unter dem Baustein weg
    }
  }
  for (const [n, liste] of Object.entries(LEUCHTET[level] || {})) for (const o of orte[n] || []) for (const [x, y, z, k, glanz = 0, c = 'lamp'] of liste) { const [a, b] = dreh(o, x * o.s, z * o.s); L.lights?.push({ x: a, y: y * o.s, z: b, c, k, nurSchein: !glanz, glanz }); }
  TIERE[level]?.(L, r, orte, tiere, F, such); passeAn(L); if (FASSUNG.pc) pcFormen(L); return orte;
}
// Lampen, Fenster und Kerzen der Bausteine: [x, y, z im Modell, Stärke, Lichtkugel (0 = nur Schein auf der Umgebung), Farbe]
const LEUCHTET = {
  2: { huette: [[0.98, 1.85, 2.6, 0.55, 1], [-1.4, 1.3, 3.1, 0.55], [2.95, 1.3, 0, 0.5], [-2.95, 1.3, 0, 0.5]], iglu: [[-1.05, 0.96, 2.75, 0.55, 1]], Schmucktanne: [[0.9, 1.3, 1.9, 0.4], [-1.9, 1.3, -0.6, 0.4]] },
  4: { tee: [[0, 1.5, 0, 0.6, 0.35]], Riesenhand: [[0, 2.3, 1.0, 0.7, 0.4, 'crystal']] },
};
const RAEUMEN = [['grass', 1.05], ['flowers', 0.85], ['small', 0.8], ['stones', 0.7]];

// ---- Tiere: { id, x, z, r = Umkreis, ... }. Jedes Rudel wohnt an einem Ort
const TIERE = {
  1(L, r, O, T, F, such) {
    const rund = (id, p, n, d0, d1, rad, o = {}) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = d0 + r() * (d1 - d0); T.push({ id, x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, r: rad, ...o }); } };
    const w = such({ r: 3.6, um: { x: L.farm.x, z: L.farm.z, von: 10, bis: 50 }, weg: [1.5, 30], hang: 2.2, wald: -1 }) || such({ r: 3.2, weg: [1.5, 34], hang: 2.4, wald: -1, versuche: 400 }); if (w) rund('schaf', w, 6, 1, 5.5, 5);
    const h = such({ r: 2.6, um: { x: L.farm.x, z: L.farm.z, von: 5, bis: 22 }, weg: [0.6, 18], hang: 1.2, wald: -1 }); if (h) rund('huhn', h, 6, 0.4, 3, 3.2);
    const d = such({ r: 2.2, um: { x: L.hamlet.x, z: L.hamlet.z, von: 5, bis: 20 }, weg: [0.6, 14], hang: 1.2, wald: -1 }); if (d) rund('huhn', d, 3, 0.4, 2.4, 2.6);
    // Lindenau, Obstgarten und Burghof: Hühner auf dem Platz, eine zweite Herde Schafe auf der Weide daneben
    const G = L.ort || {}; for (const [o, zahl, bis] of [[G.linde, 4, 16], [G.garten, 3, 18]]) if (o) { const p = such({ r: 2.2, um: { x: o.x, z: o.z, von: 3, bis: bis + o.r }, weg: [0.6, 16], hang: 1.4, wald: -1 }); if (p) rund('huhn', p, zahl, 0.4, 2.4, 2.8); }
    for (const o of [G.linde, G.see, G.aqua]) if (o) { const p = such({ r: 3.4, um: { x: o.x, z: o.z, von: o.r, bis: o.r + 26 }, weg: [2, 40], hang: 2.4, wald: -1 }); if (p) rund('schaf', p, 4, 1, 5, 5); }
    for (const b of O.bau || []) rund('hase', b, 2, 2, 4, 4.5); for (const p of O.Feenpilze || []) if (r() < 0.6) rund('igel', p, 1, 1.4, 2.4, 2.6); for (const p of (O.Apfelbaum || []).slice(0, 2)) rund('igel', p, 1, 1.2, 2.4, 2.4);
    const dunkel = L.variant === 'nacht' || L.variant === 'herbst'; for (const b of (O.ballen || []).slice(0, dunkel ? 2 : 1)) T.push({ id: 'waldkauz', x: b.x, z: b.z, r: 0, sitz: 'ballen', yaw: r() * TAU });
  },
  2(L, r, O, T, F, such) {
    const S = L.lake, um = (von, bis) => ({ x: S.x, z: S.z, von: S.r + von, bis: S.r + bis }), rund = (id, p, n, d0, d1, rad) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = d0 + r() * (d1 - d0); T.push({ id, x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, r: rad }); } };
    const k = such({ r: 2.4, um: um(1, 9), weg: [0.5, 60], hang: 1.6 }); if (k) { rund('pinguin', k, 5, 0.6, 3, 3.4); rund('pinguinkueken', k, 4, 0.4, 2, 2.4); }
    for (const p of O.iglu || []) { rund('pinguin', p, 1, 3.6, 4.6, 3); rund('pinguinkueken', p, 1, 3.6, 4.6, 2.6); }
    const liste = []; for (let i = 0; i < 3; i++) { const q = such({ r: 1.3, um: um(0.6, 4), weg: [0.5, 60], hang: 1.2, abst: 3 }, liste); if (q) { liste.push(q); T.push({ id: 'robbe', x: q.x, z: q.z, r: 1.6 }); } }
    const m = such({ r: 4.5, weg: [4, 26], hang: 2.0 }); if (m) rund('mammut', m, 2, 1.5, 4, 5.5);
    for (let i = 0, l = []; i < 4; i++) { const q = such({ r: 1.8, weg: [1.5, 16], hang: 1.4, abst: 26 }, l); if (q) { l.push(q); rund('schneehase', q, 1, 0, 1, 4.5); } }
    for (const p of (O.Totempfahl || []).slice(0, 1)) T.push({ id: 'schneeeule', x: p.x, z: p.z, r: 0, sitz: 'Totempfahl', yaw: p.rot }); for (const p of (O.huette || [])) T.push({ id: 'schneeeule', x: p.x, z: p.z, r: 0, sitz: 'huette', yaw: p.rot });
  },
  4(L, r, O, T, F, such) {
    const rund = (id, p, n, d0, d1, rad) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = d0 + r() * (d1 - d0); T.push({ id, x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, r: rad }); } };
    for (let i = 0, l = []; i < 4; i++) { const q = such({ r: 1.8, weg: [1.6, 12], hang: 0.9, abst: 60 }, l); if (q) { l.push(q); rund('erdmaennchen', q, i < 2 ? 4 : 3, 0.4, 1.8, 2.2); } }
    if (L.quelle) { const p = L.quelle; for (let i = 0; i < 4; i++) { const a = r() * TAU, d = 8 + r() * 4.4; T.push({ id: 'ibis', x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, r: 2.2 }); } }
    for (const p of O.tee || []) { const q = such({ r: 2.2, um: { x: p.x, z: p.z, von: 4, bis: 10 }, weg: [1.2, 20], hang: 1.0 }); if (q) rund('kamel', q, 1, 0, 0.6, 3.2); }
    const o = L.oasis, q = such({ r: 2.2, um: { x: o.x, z: o.z, von: o.r + 1, bis: o.r + 9 }, weg: [1, 60], hang: 1.2 }); if (q) rund('kamel', q, 1, 0, 0.6, 3.4);
    for (let i = 0; i < 4; i++) { const a = r() * TAU, d = o.r * (0.82 + r() * 0.2); T.push({ id: 'ibis', x: o.x + Math.cos(a) * d, z: o.z + Math.sin(a) * d, r: 2.4 }); }
    for (const p of [...(O.Feigenkaktus || []).slice(0, 3), ...(O.Kugelkakteen || []).slice(0, 3)]) rund('gecko', p, 1, 1.2, 2, 2);
    for (let i = 0, l = []; i < 8; i++) { const w = such({ r: 1.6, weg: [1.5, 18], hang: 1.2, abst: 30 }, l); if (w) { l.push(w); T.push({ id: 'steppenroller', x: w.x, z: w.z, r: 22 }); } }
  },
};

// ---- Ebene 3: je Seitengrotte (layout3.js) ein Thema. Das große Stück steht hinten und schaut zum Durchschlupf, davor bleibt Platz zum Stehen
// Teil: [Name, quer, nach hinten (von der Mitte), Drehung, Größe, Kollision]
const GROTTEN = [
  { licht: [0.45, 0.62, 1.0], teile: [['Riesenkristalle', 0.15, 0.75, 0, 1, 1.0], ['Koboldtuer', -1.15, -1.1, 1.35, 0.72, 0]], tier: 'maulwurf' },
  { licht: [0.25, 0.9, 0.62], teile: [['Pilzgarten', 0, 0.55, 0, 1, 1.0], ['Kanarienkaefig', 1.35, -0.9, -0.7, 0.9, 0.2]], tier: 'maulwurf' },
  { licht: [1.0, 0.5, 0.18], teile: [['Schmelzofen', -0.2, 0.55, 0, 0.92, 1.25]] },
  { licht: [0.3, 0.75, 0.95], teile: [['Sinterbecken', 0, 0.5, 0, 1, 1.1]], tier: 'flatterer' },
  { licht: [0.85, 0.42, 0.95], teile: [['Edelsteinbaum', 0, 0.45, 0, 1.05, 0.55], ['Koboldtuer', 1.2, 1.35, -0.5, 0.7, 0]], tier: 'maulwurf' },
  { licht: [1.0, 0.72, 0.42], teile: [['Fossilienwand', 0, 1.35, 0, 1.05, 0.7], ['Kanarienkaefig', -1.4, -0.3, 0.8, 0.9, 0.2]], tier: 'flatterer' },
  { licht: [0.55, 0.8, 1.0], teile: [['Wasserrad', 0, 0.45, 0, 0.95, 1.15]], tier: 'flatterer' },
  { licht: [1.0, 0.66, 0.34], teile: [['Grubenlok', 0, 0.35, 0, 0.95, [[-1.0, 0, 0.55], [0, 0, 0.6], [1.0, 0, 0.55]]]], tier: 'maulwurf' },
];
function planeMine(L, r, da, anlegen, orte, T) {
  L.leben = []; const G = [...(L.grotten || [])], arten = GROTTEN.map((g, i) => [g, i < 7 ? r() : 0.6 + r() * 0.6]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
  G.forEach((g, i) => {
    const th = arten[i % arten.length], rot0 = Math.atan2(-g.dx, -g.dz), qx = Math.cos(rot0), qz = -Math.sin(rot0); let gebaut = false;   // rot0: Vorderseite zum Durchschlupf
    for (const [n, q, h, w, s, k] of th.teile) { if (!da(n)) continue; gebaut = true; const o = { n, x: g.x + g.dx * h + qx * q, z: g.z + g.dz * h + qz * q, rot: rot0 + w, s, y: 0 }; L.leben.push(o); anlegen(o, k || null, [L.col, L.colP]); }
    if (!gebaut) return;
    L.lamps.push({ x: g.x - g.dx * 0.6, y: 2.1, z: g.z - g.dz * 0.6, c: th.licht, k: 1.15, R: 6.5, soft: 2.4, hidden: true });
    if (th.tier === 'maulwurf') T.push({ id: 'maulwurf', x: g.x - g.dx * 1.2 + qx * 0.6, z: g.z - g.dz * 1.2 + qz * 0.6, r: 1.4 });
    if (th.tier === 'flatterer') for (const s of [-1, 1]) T.push({ id: 'hoehlenflatterer', x: g.x + qx * s * 0.9 - g.dx * (0.6 + s * 0.4), z: g.z + qz * s * 0.9 - g.dz * (0.6 + s * 0.4), r: 3, haengt: true });
  });
  // Wächterhalle: Kristalle am Rand hinter den Pfeilern, Fledermäuse unter der Kuppel
  const A = L.arena; for (let i = 0; i < 7; i++) { const a = r() * TAU, d = 3 + r() * (A.r - 7); T.push({ id: 'hoehlenflatterer', x: A.x + Math.cos(a) * d, z: A.z + Math.sin(a) * d, r: 5, haengt: true }); }
}

// ---- Ebene 5: Spawnraum, Gänge, Insel und Vorsprung haben feste Maße, die Plätze stehen deshalb fest. Dazu Basaltinseln im Lavasee mit den großen Stücken
// Zeile: [Name, x, z, Drehung, Größe, Kollision, Höhe]
function planeSchlund(L, r, da, anlegen, T) {
  const R = L.room, y0 = L.ledge.y, I = L.island; L.leben = [];
  const setz = (n, x, z, rot, s = 1, k = 0, y = y0) => { if (!da(n)) return null; const o = { n, x, z, rot, s, y }; L.leben.push(o); if (k) anlegen(o, k); return o; };
  // An der Wand stehen schon zufällig verteilte Kleinteile (layout5.js): Fundstücke rücken an ihr entlang bis zur nächsten freien Stelle, ohne freie Stelle entfallen sie
  const PLATZ = { Drachenbrunnen: 1.3, Stundenglas: 0.85, Obsidianrose: 0.55, Glutgloeckchen: 0.45, Lavakaktus: 0.72, Druse: 0.72, Schlot: 0.7, Ei: 0.6, Stalagmit: 0.75, Splitter: 0.5, Banner: 0.42, Truemmer: 0.5, Altar: 0.8, Amboss: 0.6 }, HAENGT = /^(Kaefig|Kette|Rad|Zapfen|Siegel)/;
  const belegt = [...L.gangLights.map(([x, z]) => [x, z, 0.3]), ...L.gangDeco.map(([x, z]) => [x, z, 0.45]), ...L.gangSchmuck.filter(q => !HAENGT.test(q.n)).map(q => [q.x, q.z, (PLATZ[q.n] || 0.34) * (q.s || 1)])];
  const wand = (n, x, z, rot, s, k) => { const w = PLATZ[n] * s, fx = Math.sin(rot), fz = Math.cos(rot); for (let i = 0; i < 97; i++) { const d = 0.15 * Math.ceil(i / 8), a = i * TAU / 8, u = x + Math.sin(a) * d, v = z + Math.cos(a) * d;
    if (L.walk(u, v) && !L.walk(u - fx * 0.95, v - fz * 0.95) && belegt.every(([p, q, b]) => Math.hypot(p - u, q - v) > b + w)) { belegt.push([u, v, w]); return setz(n, u, v, rot, s, k); } } return null; };
  setz('Drachenbrunnen', R.x + 5.0, R.z + 2.6, -2.05, 0.92, 1.4); setz('Stundenglas', R.x - 5.6, R.z + 2.4, 1.95, 1, 0.8); belegt.push([R.x + 5.0, R.z + 2.6, 1.25], [R.x - 5.6, R.z + 2.4, 0.85], ...[-1, 1].flatMap(k => [[R.x + k * 4.2, R.z - 2.5, 1.2], [R.x + k * 4.4, R.z + 6.1, 0.42]]));   // Brunnen, Stundenglas, Feuerbecken und Banner am Portal
  wand('Lavakaktus', R.x - 7.0, R.z - 3.3, 1.13, 0.85, 0.5); wand('Obsidianrose', R.x - 7.4, R.z - 1.0, 1.44, 0.9, 0.35); wand('Obsidianrose', R.x + 2.9, R.z - 6.9, 0.3, 0.8, 0.3); wand('Glutgloeckchen', R.x - 2.7, R.z - 7.1, 0.5, 0.9); wand('Glutgloeckchen', R.x + 7.0, R.z - 1.2, 4.4, 0.85);
  // Gänge: Kleines am Fuß der Wände, in den Ecken Kakteen und Ranken
  const c = L.CHW - 0.42; for (const [n, x, z, rot, s, k] of [['Glutgloeckchen', -c, 114.4, 1.57, 0.62], ['Glutgloeckchen', 5.0, 110 + c, 3.14, 0.6], ['Lavakaktus', 13.35, 111.2, -2.4, 0.62, 0.34], ['Obsidianrose', 12 - c + 0.1, 99.6, 1.57, 0.55, 0.22], ['Glutgloeckchen', 4.4, 96 - c, 0, 0.62], ['Glutgloeckchen', -3.6, 96 + c, 3.14, 0.6], ['Lavakaktus', -10.3, 97.2, 2.4, 0.6, 0.34], ['Glutgloeckchen', -9 + c, 86.4, -1.57, 0.6], ['Obsidianrose', 1.2, 82.8, -0.9, 0.55, 0.22]]) wand(n, x, z + R.z - 128, rot, s, k || 0);
  // Vorsprung und Insel
  for (const k of [-1, 1]) setz('Dornenranke', ...L.neu(k * 7.0, 60.6), k * -1.5, 0.8, 0.3); setz('Drachennest', I.x + 3.6, I.z + 4.2, -2.5, 0.85, 1.05, I.y); setz('Obsidianrose', I.x - 5.8, I.z - 0.3, 1.1, 0.85, 0.35, I.y); setz('Lavakaktus', I.x - 3.4, I.z + 4.6, 2.5, 0.85, 0.5, I.y);
  T.push({ id: 'phoenixkueken', x: I.x + 2.4, z: I.z + 4.4, r: 1.2 }, { id: 'phoenixkueken', x: I.x + 4.6, z: I.z + 0.9, r: 1.2 }, { id: 'lavaschildkroete', x: R.x - 2.6, z: R.z + 5.6, r: 2.2 }, { id: 'lavaschildkroete', x: I.x - 1.8, z: I.z - 4.2, r: 1.8 }, { id: 'lavaschildkroete', x: 11.8, z: 104.4 + R.z - 128, r: 1.2 });
  // Basaltinseln im Lavasee: gut zu sehen von Vorsprung, Dämmen und Plattform, unerreichbar
  if (da('Basaltinsel')) for (const [a, d, y, n, s, n2] of [[0.62, 33.5, -0.5, 'Seelenorgel', 1.35, 'Glutgloeckchen'], [-0.62, 33.5, -0.5, 'Hoellenglocke', 1.3, 'Glutgloeckchen'], [1.5, 34.5, 0.3, 'Knochenbaum', 1.5, 'Obsidianrose'], [-1.5, 34.5, 0.3, 'Knochenbaum', 1.4, 'Lavakaktus'], [2.45, 34, -0.2, 'Drachenbrunnen', 1.35, 'Dornenranke'], [-2.45, 34, -0.2, 'Dornenranke', 1.7, 'Obsidianrose']]) {
    const [x, z] = L.neu(Math.sin(a) * d, Math.cos(a) * d), rot = Math.atan2(-x, -z); setz('Basaltinsel', x, z, r() * TAU, 1, 0, y); setz(n, x, z, rot, s, 0, y - 0.04); for (const k of [-1, 1]) setz(n2, x + Math.cos(rot) * 1.75 * k + Math.sin(rot) * 0.9, z - Math.sin(rot) * 1.75 * k + Math.cos(rot) * 0.9, rot + k * 0.6, 0.72, 0, y - 0.04);
  }
}
