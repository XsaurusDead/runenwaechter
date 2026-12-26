// Ebene 5, Weg vom Startraum zum Schwarzen Tor: sechs große Abschnitte im Fels, reine Rechnung ohne Darstellung (glutthron.js zeichnet sie).
//   Startraum → Drachengerippe → Glutstrom (Damm zwischen Lavaflüssen) → Lavakessel → Kettenbrücke → Kolonnade der Wächter → Seelenkammer → Dornengang → Kettengang → Torhof → glühender Schlund → enger Hals durch das Tor
// Jeder Teil hat zwei Umrisse: den Boden (hw, r) und den Raum bis zur Felswand (aw, ar). Wo der Raum breiter ist (offen), fließt dazwischen Lava.
import { makeRng } from './rng.js';
import { steg, stegort, steghoehe } from './bauplan5.js';

const PI = Math.PI, hyp = Math.hypot;
export const RAUM5 = { x: 0, z: 190, r: 12.5 };
const seg = (n, a, b, hw, aw, h, offen = 0) => { const l = hyp(b[0] - a[0], b[1] - a[1]); return { n, k: 's', ax: a[0], az: a[1], bx: b[0], bz: b[1], l, ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l, hw, aw, h, offen }; }, kreis = (n, x, z, r, ar, h, offen = 0) => ({ n, k: 'k', x, z, r, ar, h, offen });
export const TEILE5 = [
  kreis('start', RAUM5.x, RAUM5.z, RAUM5.r, RAUM5.r + 0.4, 12.5), seg('rippen', [0, 179], [0, 153], 5.2, 5.6, 10.4), kreis('ecke1', 0, 153, 5.8, 8.2, 12.5, 1), seg('strom', [0, 153], [27, 153], 2.7, 8.2, 12.5, 1),
  kreis('kessel', 27, 153, 6.6, 11.4, 16, 1), seg('schlucht', [27, 153], [27, 129], 0, 8.2, 13, 1), kreis('wende', 27, 124, 7.4, 7.8, 11), seg('kolonnade', [27, 124], [-22, 124], 6.0, 6.4, 12.2), kreis('seelen', -22, 124, 8.8, 9.2, 13),
  seg('dornen', [-22, 124], [-22, 102], 4.4, 4.8, 9.6), kreis('ecke5', -22, 102, 5.2, 5.6, 10.2), seg('ketten', [-22, 102], [0, 102], 4.4, 4.8, 9.6), kreis('torhof', 0, 102, 7.6, 8.0, 11.5), seg('hals', [0, 102], [0, 77], 1.9, 2.02, 5.6), seg('schlund', [0, 94], [0, 85.2], 3.3, 3.55, 8.8),
];
const T = Object.fromEntries(TEILE5.map(t => [t.n, t]));
const ort = (t, x, z) => { const dx = x - t.ax, dz = z - t.az; return [dx * t.ux + dz * t.uz, dx * t.uz - dz * t.ux]; };   // [längs, quer]
const in_ = (t, x, z, w, pad, laengs = pad) => { if (t.k === 'k') return hyp(x - t.x, z - t.z) < w + pad; const [a, q] = ort(t, x, z); return a > -laengs && a < t.l + laengs && Math.abs(q) < w + pad; };
// Die Kammern mit Namen: erscheinen beim ersten Betreten und auf der Weltenkarte
export const KAMMERN5 = [['Drachengerippe', 0, 166, 5], ['Lavakessel', 27, 153, 6.5], ['Kettenbrücke', 27, 139, 5], ['Ahnenhalle', 3, 124, 8], ['Seelenkammer', -22, 124, 8], ['Dornengang', -22, 109, 4.6], ['Hof der Höllenglocke', 0, 102, 7]].map(([n, x, z, r]) => ({ n, x, z, r }));
export const GANGZUG = [[0, 178], [0, 153], [27, 153], [27, 124], [-22, 124], [-22, 102], [0, 102], [0, 77]];
export const BRUECKE5 = steg('BrueckeB', { ...T.kessel, y: 2.6 }, { ...T.wende, y: 2.6 }, 15.4, 0.95);

const aufBruecke = (x, z, pad) => { const [t, q] = stegort(BRUECKE5, x, z); return t > -0.4 && t < BRUECKE5.L + 0.4 && Math.abs(q) < 1.28 + pad; };
const aufGang = (x, z, pad = 0) => TEILE5.some(t => (t.r || t.hw) && in_(t, x, z, t.k === 'k' ? t.r : t.hw, pad, Math.min(pad, 0)));
export const imGang = (x, z, pad = 0) => aufGang(x, z, pad) || aufBruecke(x, z, pad);
export const imRaum = (x, z, pad = 0) => TEILE5.some(t => in_(t, x, z, t.k === 'k' ? t.ar : t.aw, pad, Math.min(pad, 0)));
export const imOffen = (x, z) => TEILE5.some(t => t.offen && in_(t, x, z, t.k === 'k' ? t.ar : t.aw, 0));
export const gangHoehe = (x, z, y) => aufGang(x, z, 0.5) ? y : aufBruecke(x, z, 0.6) ? steghoehe(BRUECKE5, x, z) : null;
export function deckenhoehe(x, z, pad = 0) { let h = 0; for (const t of TEILE5) { if (!in_(t, x, z, t.k === 'k' ? t.ar : t.aw, pad, Math.min(pad, 0))) continue; h = Math.max(h, t.h + (t.k === 'k' && t.ar > 8.5 ? 2.2 * Math.sqrt(Math.max(0, 1 - (hyp(x - t.x, z - t.z) / t.ar) ** 2)) : 0)); } return h; }
// Nächste Punkte auf festem Boden (Kante hält Spieler, Gegner und Beute fest). M: Abstand zur Kante
export function naechste(x, z, M) {
  const aus = []; for (const t of TEILE5) { if (t.k === 'k') { const dx = x - t.x, dz = z - t.z, d = hyp(dx, dz) || 1, k = Math.min(1, (t.r - M) / d); aus.push([t.x + dx * k, t.z + dz * k]); } else if (t.hw) { const [a, q] = ort(t, x, z), u = Math.max(0, Math.min(t.l, a)), v = Math.max(M - t.hw, Math.min(t.hw - M, q)); aus.push([t.ax + t.ux * u + t.uz * v, t.az + t.uz * u - t.ux * v]); } }
  { const s = BRUECKE5, [a, q] = stegort(s, x, z), u = Math.max(0, Math.min(s.L, a)), v = Math.max(M - 1.28, Math.min(1.28 - M, q)); aus.push([s.ax + s.ux * u + s.uz * v, s.az + s.uz * u - s.ux * v]); } return aus;
}
// Umriss des Raums (raum = true) oder des Bodens: fn(x, z, nx, nz, teil, neu) mit Normale nach außen, neu = Lücke davor. weg: Abstand vom Umriss
export function umriss(raum, schritt, weg, fn) {
  const innen = raum ? imRaum : aufGang; for (const t of TEILE5) {
    const w = t.k === 'k' ? raum ? t.ar : t.r : raum ? t.aw : t.hw; if (!w) continue; const P = [];
    if (t.k === 'k') { const n = Math.ceil(2 * PI * w / schritt); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * PI; P.push([t.x + Math.sin(a) * w, t.z + Math.cos(a) * w, Math.sin(a), Math.cos(a)]); } }
    else { const n = Math.max(1, Math.round(t.l / schritt)), m = Math.max(1, Math.round(2 * w / schritt)); for (const s of [1, -1]) { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * t.l; P.push([t.ax + t.ux * a + t.uz * w * s, t.az + t.uz * a - t.ux * w * s, t.uz * s, -t.ux * s]); } P.push(null);
      for (let i = 0; i < m; i++) { const q = (i + 0.5) / m * 2 * w - w, e = s > 0 ? t.l : 0; P.push([t.ax + t.ux * e + t.uz * q, t.az + t.uz * e - t.ux * q, t.ux * s, t.uz * s]); } P.push(null); } }
    let neu = true; for (const p of P) { if (!p || innen(p[0] + p[2] * 0.12, p[1] + p[3] * 0.12, 0)) { neu = true; continue; } fn(p[0] + p[2] * weg, p[1] + p[3] * weg, p[2], p[3], t, neu); neu = false; }
  }
}

// Einrichtung: schmuck (Stücke des Kits GT), bauten (B5), Fackeln, Fälle, Lichter, Glut im Boden, Lager, Truhen, Augen im Fels
export function richteGang(L, col, y) {
  const q = makeRng(L.seed ^ 0x5c4a), qr = (a, b) => a + q() * (b - a), S = [], B = [], F = [], G = [], A = [], fackeln = [], faelle = [], ORANGE = [1.0, 0.40, 0.09], LAVA = [1.05, 0.36, 0.07], VIOLETT = [0.46, 0.24, 0.95];
  const zu = (r, h = 3.2) => (x, z) => { if (r) col.addCircle(x, z, r, 'deko').top = y + h; }, st = (n, x, z, rot = 0, s = 1, rad = 0, mehr) => { S.push({ n, x, z, rot, s, ...mehr }); zu(rad, /Banner|Knochenbaum/.test(n) ? 5.5 : 3.2)(x, z); }, b5 = (n, x, z, rot = 0, s = 1, rad = 0) => { B.push({ n: 'B5_' + n, x, z, y, rot, s, gang: 1 }); zu(rad, n === 'Statue' ? 5.2 * s : 3.2)(x, z); };
  const licht = (x, h, z, r, c = ORANGE) => F.push([x, y + h, z, r, c]), glut = (x, z, k) => G.push([x, z, k]), fackel = (x, z, yaw) => { fackeln.push([x, z, yaw]); col.addCircle(x, z, 0.26, 'deko').top = y + 2.6; };
  const wandseite = (t, a, s, d) => [t.ax + t.ux * a + t.uz * (t.hw - d) * s, t.az + t.uz * a - t.ux * (t.hw - d) * s, Math.atan2(-t.uz * s, t.ux * s)];   // Platz an der Wand: Stelle a, Seite s, Abstand d; blickt in den Gang
  // Kleine Gruppen am Fuß der Wände; jede Art kommt erst wieder, wenn alle dran waren
  const ARTEN = ['pilze', 'kristall', 'stein', 'waffen', 'urnen', 'lilien']; let stapel = [];
  const gruppe = (x, z, rot, k = 1) => {
    if (!stapel.length) { stapel = [...ARTEN]; for (let i = stapel.length - 1; i > 0; i--) { const j = Math.floor(q() * (i + 1)); [stapel[i], stapel[j]] = [stapel[j], stapel[i]]; } }
    const art = stapel.pop(), c = Math.cos(rot), n = Math.sin(rot), an = (u, v) => [x + (u * c + v * n) * k, z + (-u * n + v * c) * k], w = () => q() * 6;
    const viele = (L) => { for (const [m, u, v, r, s, rad, mehr] of L) st(m, ...an(u, v), r, s * k, rad ? rad * k : 0, mehr); };
    if (art === 'pilze') viele([['Glutpilz', 0, 0, w(), 1.0, 0.3], ['Glutpilz', 0.95, -0.1, w(), 0.62], ['Aschefarn', -0.9, 0, w(), 0.95], ['Aschefarn', 0.4, 0.6, w(), 0.6]]);
    else if (art === 'kristall') { viele([['Druse', 0, 0, rot, 0.95, 0.65], ['Druse', 1.1, 0.1, w(), 0.55, 0.4], ['Splitter', -1.0, 0.25, w(), 0.9]]); glut(x, z, 0.6); licht(x, 1.0, z, 6.5); }
    else if (art === 'stein') viele([['Stalagmit', 0, 0, w(), 0.9, 0.6], ['Stalagmit', 1.05, -0.2, w(), 0.55, 0.4], ['Truemmer', -1.1, 0.1, w(), 0.6]]);
    else if (art === 'waffen') viele([['Schild', 0, -0.22, rot, 1.05, 0.35, { kipp: -0.24, y: 0.05 }], ['Helm', 1.0, 0.1, rot + 0.5, 0.95, 0.3], ['Klinge', -0.95, 0.1, w(), 0.95, 0.25], ['Schaedel', 0.5, 0.65, w(), 0.9]]);
    else if (art === 'urnen') viele([['Urne', 0, 0, w(), 1.15, 0.5], ['Urne', 0.95, 0.05, w(), 0.8, 0.35], ['Schaedel', -0.8, 0.25, rot + 0.7, 1.0], ['Schaedel', -0.45, 0.55, rot - 0.4, 0.75]]);
    else viele([['Lilie', 0, 0, w(), 1.05], ['Aschefarn', 0.85, 0.1, w(), 0.9], ['Lilie', -0.8, 0.1, w(), 0.7]]);
  };
  const auge = (x, z, nx, nz, h) => A.push([x, y + h, z, nx, nz]);
  // Große Teile aus stage5_neu: K = Kreise der Kollision in Maßen des Bausteins [quer, vor, Halbmesser, Höhe]
  const SEELE = [0.16, 0.62, 0.36], neu = (n, x, z, rot = 0, s = 1, K = [], mehr) => { S.push({ n, x, z, rot, s, ...mehr }); const c = Math.cos(rot), m = Math.sin(rot); for (const [u, v, r, h = 9] of K) col.addCircle(x + (u * c + v * m) * s, z + (v * c - u * m) * s, r * s, 'haus').top = y + h * s; };
  // Durchflughöhen: Unter Toren, Bögen und Vorhängen sinkt der Besen von selbst. [halbe Breite, halbe Tiefe, Höhe, rund] in Maßen des Bausteins
  const BOGEN = { Schaedelportal: [3.2, 3.6, 5.1], Fallgittertor: [3.0, 1.3, 5.5], Rippenbogen: [5.0, 0.8, 9.2, 1], Rueckgrat: [1.2, 2, 8.9], Dornenbogen: [4.4, 0.7, 9.0, 1], Kettenvorhang: [2.6, 0.5, 3.4] };
  const boegen = () => S.filter(o => BOGEN[o.n]).map(o => { const [hb, ht, h, rund] = BOGEN[o.n], s = o.s || 1; return { x: o.x, z: o.z, c: Math.cos(o.rot || 0), m: Math.sin(o.rot || 0), hb: hb * s, ht: ht * s, h: y + h * s, y, rund }; });
  const seele = (x, z, s, hoch, r = 6) => { S.push({ n: 'Seelenkaefig', x, z, rot: x + z, s, hoch }); licht(x, hoch - 4.9 * s, z, r, SEELE); };

  // ---- Startraum: Fahnen und Kristalle um den Ausgang, Feuerbecken, Seelenkäfige um das große Rad
  { const R = RAUM5; for (const k of [-1, 1]) {
    st('Banner', R.x + k * 7.2, R.z - 9.3, Math.atan2(-k * 7.2, 9.3), 1.25, 0.3); neu('Lavaspeier', R.x + k * 9.45, R.z - 8.55, -k * 0.835, 1, [[-0.9, 0.9, 1.1, 1.2], [0.9, 0.9, 1.1, 1.2], [0, 1.3, 1.1, 1.2], [0, 0, 1.6, 6]]); glut(R.x + k * 6.0, R.z - 4.2, 0.75); glut(R.x + k * 8.2, R.z - 7.4, 0.5); licht(R.x + k * 7.9, 2.2, R.z - 7.1, 8, LAVA);
    neu('Titan', R.x + k * 11.3, R.z, -k * PI / 2, 1.2, [[-2.1, 0, 1.2], [0, 0.3, 1.35], [2.1, 0, 1.2]]); licht(R.x + k * 7.6, 6.4, R.z - 1.0, 9, [1.5, 0.62, 0.18]); glut(R.x + k * 9.0, R.z, 0.7); st('Stalagmit', R.x + k * 8.6, R.z + 8.0, k, 0.95, 0.65); st('Stalagmit', R.x + k * 7.7, R.z + 9.1, k + 2, 0.55, 0.4);
    st('Kaefig', R.x + k * 5.0, R.z + 4.4, k, 1.15, 0, { hoch: 8.8 }); st('Kaefig', R.x + k * 6.6, R.z - 2.2, k + 1, 1.15, 0, { hoch: 9.4 }); licht(R.x + k * 5, 6.4, R.z + 4.4, 7, VIOLETT); licht(R.x + k * 6.6, 7, R.z - 2.2, 6, VIOLETT); col.addCircle(R.x + k * 6.0, R.z - 4.2, 1.1, 'deko'); col.addCircle(R.x + k * 2.42, R.z + 10.7, 0.42, 'deko'); }
    neu('Schaedelportal', R.x, R.z - 9.8, 0, 1, [-1, 1].flatMap(k => [[k * 4.2, -0.8, 0.9], [k * 4.4, 1.0, 1.35], [k * 3.15, 2.9, 0.5, 3]])); licht(R.x, 3.4, R.z - 6.4, 9, [0.9, 0.42, 0.16]);
    st('Rad', R.x, R.z, 0, 1.25, 0, { hoch: 8.6, kipp: PI / 2 }); st('Kette', R.x, R.z, 0.4, 1.1, 0, { hoch: 12.6 }); st('Kaefig', R.x, R.z, 0.8, 1.4, 0, { hoch: 8.7 }); licht(R.x, 5.2, R.z, 11, VIOLETT); for (const a of [1.13, 2.02, 4.26, 5.15]) { const x = R.x + Math.sin(a) * 11.7, z = R.z + Math.cos(a) * 11.7; fackel(x, z, a + PI); } }
  // ---- Drachengerippe: hinter dem Schädelportal spannen sich vier Rippenbögen über den Gang, darüber läuft das Rückgrat
  { const t = T.rippen; for (let z = 174; z > 160; z -= 4) { neu('Rippenbogen', 0, z, 0, 1, [[-5.3, 0, 0.95], [5.3, 0, 0.95]]); neu('Rueckgrat', 0, z + 2); licht(0, 5.4, z, 7, [0.95, 0.42, 0.16]); } glut(0, 170, 0.5); glut(0, 162, 0.5);
    for (const [a, s] of [[3, 1], [15, -1], [11, 1], [23, -1]]) { const [x, z, r] = wandseite(t, a, s, 0.55); gruppe(x, z, r); } for (const [a, s] of [[3, -1], [11, -1], [15, 1], [23, 1]]) { const [x, z, r] = wandseite(t, a, s, 0.5); fackel(x, z, r); }
    st('Schaedel', 1.7, 166.9, 2.2, 1.5, 0.4); st('Schaedel', -2.0, 175.6, 0.8, 1.2, 0.3); st('Klinge', -1.6, 159.4, 1.4, 1.15, 0.25); auge(5.6, 166.8, -1, 0, 3.6); auge(-5.6, 169.2, 1, 0, 2.7); auge(-5.6, 158.6, 1, 0, 4.4); }
  // ---- Glutstrom: Damm zwischen zwei Lavaflüssen, aus den Wänden speien Drachenköpfe Lava
  { faelle.push({ x: 9.6, z: 144.8, nx: 0, nz: 1, w: 4.6, top: y + 6.4, kopf: 1, seed: 3 }, { x: 17.2, z: 161.2, nx: 0, nz: -1, w: 4.6, top: y + 6.4, kopf: 1, seed: 17 }, { x: -7.76, z: 150.35, nx: 0.946, nz: 0.323, w: 1.9, top: y + 8.6, seed: 29 });
    for (const x of [7.4, 13.5, 19.6]) for (const s of [-1, 1]) { b5('Laterne', x, 153 + s * 2.35, 0.4, 1.0, 0.3); licht(x, 2.3, 153 + s * 2.35, 5.5); } for (let x = -5; x < 22; x += 4.5) for (const s of [-1, 1]) licht(x, -4.6, 153 + s * 5.4, 8.5, LAVA);
    for (const [x, z, s, n] of [[2.6, 159.4, 0.58, 3], [22.4, 159.6, 0.5, 1], [-5.4, 148.6, 0.6, 3]]) S.push({ n: 'Buendel' + n, x, z, rot: q() * 6, s, tief: 1 });
    for (const [x, z, r] of [[10.0, 159.0, PI], [17.2, 147.0, 0]]) { neu('Speier', x, z, r, 1.65, [], { tief: 1 }); licht(x, 1.6, 153 + Math.sign(z - 153) * 3.6, 6.5); }   // Dämonen auf Pfeilern mitten in der Glut, gegenüber den Fällen
    st('Banner', -3.9, 149.8, 0.85, 1.15, 0.3); st('Druse', -4.6, 154.6, 1.6, 1.1, 0.7); glut(-4.6, 154.6, 0.7); licht(-4.6, 1.2, 154.6, 7); fackel(-2.2, 148.0, 0.4); fackel(3.6, 149.0, -0.8); for (const x of [4, 12, 20]) { st('Zapfen1', x, 153 + qr(-3, 3), q() * 6, qr(0.75, 1.0), 0, { hoch: 12.4 }); st('Zapfen2', x + 3.6, 153 + qr(-5, 5), q() * 6, qr(0.7, 1.0), 0, { hoch: 12.2 }); }
    auge(13.2, 161.2, 0, -1, 2.2); auge(21.6, 144.8, 0, 1, 4.6); auge(5.4, 144.8, 0, 1, 3.0); }
  // ---- Lavakessel: Felsinsel im Rund, drei Fälle, in der Mitte ein Siegel; der Weg knickt zur Kettenbrücke ab
  { const K = T.kessel; for (const [a, w, kopf, top] of [[1.62, 5.2, 1, 8.2], [0.55, 2.2, 0, 11.5], [2.72, 1.8, 0, 10.5], [-0.5, 1.6, 0, 11]]) faelle.push({ x: K.x + Math.sin(a) * K.ar, z: K.z + Math.cos(a) * K.ar, nx: -Math.sin(a), nz: -Math.cos(a), w, top: y + top, kopf, seed: 40 + a * 7 });
    st('Siegel', K.x + 3.9, K.z + 3.1, Math.atan2(-3.9, -3.1), 1.25, 1.3); licht(K.x + 3.9, 3.2, K.z + 3.1, 9, VIOLETT); st('Druse', K.x - 3.4, K.z + 4.6, 1, 1.0, 0.65); glut(K.x - 3.4, K.z + 4.6, 0.6); licht(K.x - 3.4, 1.1, K.z + 4.6, 6); st('Schaedel', K.x + 5.3, K.z - 1.2, 1, 1.2, 0.3); st('Ei', K.x + 5.0, K.z - 2.6, 0.4, 0.95, 0.5); st('Ei', K.x + 4.3, K.z - 3.7, 2, 0.6, 0.35); fackel(K.x - 4.9, K.z - 3.4, 0.8); fackel(K.x + 2.5, K.z - 5.6, -0.4);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; licht(K.x + Math.sin(a) * 9, -4.6, K.z + Math.cos(a) * 9, 8.5, LAVA); } S.push({ n: 'Buendel1', x: K.x + 8.3, z: K.z - 5.6, rot: 1, s: 0.6, tief: 1 }, { n: 'Buendel3', x: K.x - 7.4, z: K.z + 6.4, rot: 2, s: 0.6, tief: 1 }); st('Kettenzug', K.x, K.z, 0, 1, 0, { hoch: 32.3 }); st('Kaefig', K.x, K.z, 0.6, 1.8, 0, { hoch: 10.4 }); licht(K.x, 6, K.z, 9, VIOLETT); auge(K.x - 6.4, K.z + 9.4, 0.5, -0.85, 4); }
  // ---- Kettenbrücke über die Schlucht
  { const s = BRUECKE5; B.push({ n: 'B5_BrueckeB', x: s.x, z: s.z, y: s.y, rot: s.rot, s: 1, kipp: s.kipp, gang: 1 }); for (const e of [-1, 1]) for (const v of [-1, 1]) { const x = s.x + s.ux * e * (s.L / 2 + 0.05) + s.uz * v * 1.92, z = s.z + s.uz * e * (s.L / 2 + 0.05) - s.ux * v * 1.92; col.addCircle(x, z, 0.44, 'haus').top = y + 4.2; licht(x, 3.4, z, 6); }
    for (let z = 131; z < 147; z += 4) for (const v of [-1, 1]) licht(27 + v * 5, -4.6, z, 8.5, LAVA); faelle.push({ x: 18.8, z: 138.6, nx: 1, nz: 0, w: 2.4, top: y + 9.5, seed: 71 }, { x: 35.2, z: 134.4, nx: -1, nz: 0, w: 4.4, top: y + 6.2, kopf: 1, seed: 83 });
    for (const [x, z, h] of [[21.4, 134.6, 22.5], [32.4, 141.4, 23.5], [22.6, 143.2, 22]]) st('Kettenzug', x, z, q() * 3, 1, 0, { hoch: h }); S.push({ n: 'Buendel1', x: 21.2, z: 143.6, rot: 3, s: 0.62, tief: 1 }, { n: 'Buendel3', x: 32.6, z: 138.4, rot: 1, s: 0.7, tief: 1 }); auge(35.2, 143.2, -1, 0, 3.8); auge(18.8, 132.2, 1, 0, 2.4);
    neu('Kettenanker', 19.0, 135.4, PI / 2, 1.2); neu('Kettenanker', 35.0, 139.8, -PI / 2, 1.2); licht(21.6, 3.4, 135.4, 6); licht(32.4, 3.4, 139.8, 6); seele(23.2, 140.6, 1.5, 12.9, 8); seele(31.2, 134.6, 1.4, 12.9, 8);
    for (const [x, z] of [[23.6, 137], [30.6, 132.4], [25.5, 143.8]]) st('Zapfen1', x, z, q() * 6, qr(0.8, 1.1), 0, { hoch: 12.8 }); }
  // ---- Kolonnade der Wächter: steinerne Ritter auf beiden Seiten, zwei Drachentore
  { const W = T.wende; b5('Medaillon', W.x, W.z, PI, 1.0); neu('Klauenbecken', W.x + 4.7, W.z + 3.4, 0.4, 1.05, [[0, 0, 1.25, 4]]); neu('Feuerauge', W.x + 7.45, W.z, -PI / 2, 1.05, [], { hoch: 6.0 }); licht(W.x + 5.4, 6, W.z, 9); fackel(W.x + 2.6, W.z - 6.5, 0); fackel(W.x - 3.4, W.z + 5.9, PI); licht(W.x + 4.7, 3.0, W.z + 3.4, 9); glut(W.x + 4.7, W.z + 3.4, 0.8); neu('Runenobelisk', W.x + 4.6, W.z - 4.0, -0.86, 0.8, [[0, 0, 1.5, 7]]); licht(W.x + 3.6, 2.6, W.z - 3.0, 6, VIOLETT);
    // Ein Fallgittertor öffnet die Ahnenhalle; an den Wänden wechseln Schädelnischen und Lavafenster, davor die Wächter
    neu('Fallgittertor', 21.4, 124, PI / 2, 1, [[-5.5, 0, 1.2], [-3.95, 0, 1.2], [3.95, 0, 1.2], [5.5, 0, 1.2]]); licht(23.4, 4.2, 124, 8);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = 17.6 - i * 5.6, z = 124 + s * 6.25; neu(i % 2 ? 'Lavafenster' : 'Hoellenwand', x, z, s > 0 ? PI : 0); col.addSeg(x - 2.8, z - s * 0.45, x + 2.8, z - s * 0.45, 0.6, 'haus').top = y + 9.6; if (i % 2) { licht(x, 4.6, 124 + s * 4.4, 7.5, LAVA); glut(x, 124 + s * 3.9, 0.5); } else licht(x, 3.4, 124 + s * 4.0, 5.5, [0.85, 0.34, 0.12]); }
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b5('Statue', 14.8 - i * 5.6, 124 + s * 4.15, s > 0 ? PI : 0, 1.2, 1.1);
    for (const s of [-1, 1]) fackel(-14.4, 124 + s * 5.4, s > 0 ? PI : 0); for (const x of [6.4, -4.8]) b5('Medaillon', x, 124, PI / 2, 0.9); seele(9.2, 124, 1, 12.6); seele(-2, 124, 1, 12.6); }
  // ---- Seelenkammer: die Seelenorgel an der Westwand, Käfige im Kreis darüber
  { const K = T.seelen; st('Seelenorgel', K.x - 6.4, K.z, PI / 2, 1.75, 0); for (const s of [-1.5, 0, 1.5]) col.addCircle(K.x - 6.6, K.z + s, 1.5, 'haus'); licht(K.x - 4.4, 3.4, K.z, 11, VIOLETT); licht(K.x - 5, 1.4, K.z, 6); b5('Medaillon', K.x, K.z, PI / 2, 1.15);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.3, x = K.x + Math.sin(a) * 5, z = K.z + Math.cos(a) * 5; seele(x, z, 1.15 - (i % 3) * 0.17, 13.4); } for (const [a, r] of [[0.55, 1], [2.6, 1]]) { const x = K.x + Math.sin(a) * 7.3, z = K.z + Math.cos(a) * 7.3; b5('Galgen', x, z, a + PI - 0.4, 1.15, 0.8); licht(x, 2.5, z, 6, VIOLETT); } st('Siegel', K.x - 2.4, K.z + 6.7, 2.8, 1.0, 1.1); st('Siegel', K.x - 2.4, K.z - 6.7, 0.35, 1.0, 1.1); for (const s of [-1, 1]) fackel(K.x + 4.9, K.z + s * 6.7, Math.atan2(-4.9, -s * 6.7)); }
  // ---- Dornengang: Ranken wölben sich über den Weg
  { const t = T.dornen; for (const z of [114.9, 110.0, 105.9]) neu('Dornenbogen', -22, z, 0, 1, [[-4.5, 0, 0.95], [4.5, 0, 0.95]]); for (const z of [112.4, 107.8]) { st('Dornenranke', -22, z, 0, 2.75, 0); for (const s of [-1, 1]) col.addCircle(-22 + s * 3.55, z, 0.75, 'deko'); licht(-22, 4.2, z, 7, [0.9, 0.34, 0.14]); } for (const [a, s] of [[10.4, 1], [15.2, -1]]) { const [x, z, r] = wandseite(t, a, s, 0.6); gruppe(x, z, r); } for (const [a, s] of [[10.4, -1], [15.2, 1]]) { const [x, z, r] = wandseite(t, a, s, 0.5); fackel(x, z, r); } auge(-26.8, 108.4, 1, 0, 3.2);
    st('Knochenbaum', -25.4, 98.7, 0.7, 1.25, 0.9); licht(-25, 3, 98.9, 8); glut(-25.2, 98.9, 0.7); neu('Gebeinhaufen', -25.0, 103.0, 0.9, 0.85, [[0, 0, 1.55, 2.4]]); seele(-22, 102, 0.85, 10.6); }
  // ---- Kettengang: zwei Paare Kettenpfeiler, dazwischen Vorhänge aus Ketten und Haken
  { const t = T.ketten; for (const x of [-17.0, -11.6]) { for (const s of [-1, 1]) { neu('Kettenpfeiler', x, 102 + s * 3.5, PI / 2, 1, [[0, 0, 1.35]]); licht(x + 1.9, 4.6, 102 + s * 2.6, 5); } neu('Kettenvorhang', x, 102, PI / 2); } seele(-14.3, 102.6, 0.85, 10.0);
    b5('Galgen', -14.4, 98.7, 0.3, 1.15, 0.8); licht(-14, 2.5, 99.8, 6, VIOLETT); for (const [a, s] of [[7.7, -1], [13.6, 1]]) { const [x, z, r] = wandseite(t, a, s, 0.6); gruppe(x, z, r); } for (const [a, s] of [[13.2, -1]]) { const [x, z, r] = wandseite(t, a, s, 0.5); fackel(x, z, r); } auge(-12.4, 106.8, 0, -1, 3.4); }
  // ---- Torhof: die Höllenglocke vor dem Schwarzen Tor, ein Drachentor fasst den engen Durchgang ein
  { const K = T.torhof; st('DammTor', 0, 94.7, 0, [0.86, 0.80, 0.86]); for (const s of [-1, 1]) col.addCircle(s * 3.1, 94.7, 0.85, 'haus'); licht(0, 5.2, 95.4, 8, [0.9, 0.36, 0.10]); st('Hoellenglocke', K.x + 4.6, K.z + 3.0, -2.2, 1.35, 0); { const w = -2.2, c = Math.cos(w), n = Math.sin(w); for (const s of [-1, 1]) col.addCircle(K.x + 4.6 + s * 1.75 * c, K.z + 3.0 - s * 1.75 * n, 0.75, 'haus'); } licht(K.x + 4.2, 3.2, K.z + 2.6, 9); b5('Medaillon', K.x, K.z, 0, 0.95); for (const s of [-1, 1]) { neu('Hoellenwaechter', K.x + s * 4.5, K.z - 4.5, -s * 0.5, 0.72, [[-1.0, 0, 1.55, 8], [1.0, 0, 1.55, 8]]); fackel(K.x + s * 2.55, K.z - 6.75, -s * 0.36); } seele(K.x - 3.4, K.z + 2.6, 1, 11.9); fackel(K.x - 1.4, K.z + 7.0, PI - 0.2); gruppe(K.x + 1.9, K.z + 6.4, PI + 0.3, 0.9); }
  // ---- Schlund: letzter Raum vor dem Schwarzen Tor, beidseitig hohe Lavafenster, dazwischen ein Rippenbogen mit Rückgrat
  { for (const z of [91.65, 87.35]) for (const s of [-1, 1]) { neu('Lavafenster', s * 3.45, z, -s * PI / 2, 0.72); col.addSeg(s * 3.13, z - 2.0, s * 3.13, z + 2.0, 0.43, 'haus').top = y + 6.9; licht(s * 2.3, 3.4, z, 6.5, LAVA); glut(s * 1.9, z, 0.55); }
    neu('Rippenbogen', 0, 89.5, 0, 0.68, [[-5.2, 0, 0.9], [5.2, 0, 0.9]]); neu('Rueckgrat', 0, 91.3, 0, 0.68); licht(0, 5.0, 89.5, 7, [1.0, 0.42, 0.14]); for (const [x, z, w, s] of [[-2.2, 89.1, 0.9, 1.1], [2.25, 90.0, -1.2, 0.9], [2.0, 86.0, -0.6, 1.0]]) st('Schaedel', x, z, w, s); auge(0.9, 94.0, 0, -1, 7.2); auge(-0.9, 94.0, 0, -1, 7.2); }
  // ---- Riesenketten quer durch Schlucht und Glutstrom: { n, von, bis, s }
  for (const [von, bis, s] of [[[18.6, y + 11.5, 142.4], [35.4, y + 5.6, 136.2], 1.5], [[35.4, y + 11.8, 144.0], [18.6, y + 6.4, 133.0], 1.35], [[8.8, y + 11.2, 144.6], [11.8, y + 6.0, 161.4], 1.35], [[20.6, y + 10.6, 161.4], [17.8, y + 5.2, 144.6], 1.5], [[36.0, y + 13.5, 147.6], [17.2, y + 9.6, 158.6], 1.4]]) S.push({ n: 'Kettenzug', x: (von[0] + bis[0]) / 2, z: (von[2] + bis[2]) / 2, von, bis, s, hoch: 6 });
  const camps = [{ id: 'l5rippen', x: 0, z: 159, mobs: ['imp', 'hound', 'imp'], tight: 2.6, wake: 15 }, { id: 'l3gang', x: 13.5, z: 153, mobs: ['imp', 'imp', 'hound'], tight: 1.6, wake: 16 }, { id: 'l5kolonnade', x: 1.5, z: 124, mobs: ['brute', 'hound', 'hound'], tight: 2.6, wake: 17 }, { id: 'l3gang2', x: -21, z: 124, mobs: ['watcher', 'imp', 'spitter', 'imp'], tight: 2.8, wake: 15 }, { id: 'l5ketten', x: -8, z: 102, mobs: ['imp', 'spitter', 'hound'], tight: 2.4, wake: 14 }];
  const truhen = [{ id: 'l5g1', x: 31.0, z: 156.6, rot: -2.2 }, { id: 'l5g2', x: -18.0, z: 130.4, rot: PI + 0.55 }, { id: 'l5g3', x: -18.7, z: 98.6, rot: -0.75 }];
  return { schmuck: S, bauten: B, licht: F, glut: G, augen: A, fackeln, faelle, camps, truhen, boegen: boegen() };
}
