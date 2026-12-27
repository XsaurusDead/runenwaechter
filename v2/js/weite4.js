// Ebene 4, weite Karte: zwölf große Orte zwischen Oasenstadt, Pyramiden und Höhlenwand. Reine Daten wie layout4.js: gleicher Seed = gleiche Karte.
// waehleOrte4() sucht die Plätze, schliesseAn4() legt die Wege, baueOrte4() stellt alles auf, wenn das Gelände steht. Jeder Ort hat ein eigenes
// Koordinatensystem: Mitte = 0, +z zeigt zum Weg, der ihn anschließt. Bausteine: SG_ und SZ_ (Wüste), B4_ (Oasenstadt), SG_Pyr… (Prunkstücke der Pyramiden),
// WE4_ (Bauteile des Sonnentempels mit normalem Tageslicht, aussenstoffe() in arenen.js).
import { stuecke } from './bauplan4.js';

// Name, Halbmesser des ganzen Ortes, ebene Fläche (0 = folgt dem Gelände), Abstand des Zugangs von der Mitte
export const ORTE4 = [
  { k: 'karawanserei', name: 'Karawanserei', r: 23, eben: 21, tor: 21 },
  { k: 'kolosse', name: 'Felsentempel der Kolosse', r: 22, eben: 20, tor: 21 },
  { k: 'viertel', name: 'Versunkenes Viertel', r: 21, eben: 19, tor: 19 },
  { k: 'quelle', name: 'Lotusquellen', r: 21, eben: 0, tor: 17 },
  { k: 'graeber', name: 'Tal der Gräber', r: 20, eben: 18, tor: 18 },
  { k: 'loewin', name: 'Tempel der Löwin', r: 19, eben: 17, tor: 17 },
  { k: 'flotte', name: 'Versunkene Flotte', r: 19, eben: 16, tor: 16 },
  { k: 'sonnenuhr', name: 'Große Sonnenuhr', r: 17, eben: 15, tor: 15 },
  { k: 'schlucht', name: 'Bernsteinschlucht', r: 17, eben: 14, tor: 16 },
  { k: 'tal', name: 'Blühendes Tal', r: 17, eben: 0, tor: 14 },
  { k: 'nomaden', name: 'Nomadenlager', r: 16, eben: 14, tor: 14 },
  { k: 'sternwarte', name: 'Sternwarte des Thot', r: 16, eben: 14, tor: 14 },
];
const hyp = Math.hypot, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// luft(x, z, r): Abstand zu allem, was schon steht (negativ = belegt). Der freieste von vielen Würfen gewinnt
export function waehleOrte4({ q, R, luft, frame, sites }) {
  const O = [];
  for (const T of ORTE4) {
    let best = null; for (let i = 0; i < 700; i++) { const a = q() * 6.283, d = R * Math.sqrt(0.06 + 0.94 * q()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (d + T.r > R - 4) continue; const l = Math.min(luft(x, z, T.r), 10) + q() * 3; if (!best || l > best.l) best = { x, z, l }; }
    if (!best || best.l < 1.5) continue;   // kein Platz auf dieser Karte
    const o = frame({ ...T, x: best.x, z: best.z, rot: 0 }); O.push(o); sites.push(o);
  }
  return O;
}
// knoten: Punkte des Wegenetzes { x, z, ort? }; blocked(ax, az, bx, bz, ohne): wie stark eine Strecke durch Bauwerke führt
export function schliesseAn4({ q, O, knoten, blocked, addPath, frame, pathDist }) {
  const offen = [...O], strecke = (k, o, orte) => {
    let best = null; const rot0 = Math.atan2(k.x - o.x, k.z - o.z), probe = (m) => { const l = m || k, rot = Math.atan2(l.x - o.x, l.z - o.z), t = [o.x + Math.sin(rot) * o.tor, o.z + Math.cos(rot) * o.tor], P = m ? [[k.x, k.z], [m.x, m.z], t] : [[k.x, k.z], t]; let n = 0, len = 0; for (let i = 0; i + 1 < P.length; i++) { n += blocked(...P[i], ...P[i + 1], orte); len += hyp(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); } const w = n * 25 + len; if (!best || w < best.w) best = { w, n, P, rot }; };
    probe(null); const d = hyp(k.x - o.x, k.z - o.z); if (best.n) for (let i = 0; i < 46 && best.n; i++) { const s = 0.25 + q() * 0.6, b = (q() - 0.5) * (14 + i * 1.5); probe({ x: k.x + (o.x - k.x) * s + Math.cos(rot0) * b, z: k.z + (o.z - k.z) * s - Math.sin(rot0) * b }); } else if (d > 40) { const b = (q() - 0.5) * 12, m = { x: (k.x + o.x) / 2 + Math.cos(rot0) * b, z: (k.z + o.z) / 2 - Math.sin(rot0) * b }, w = best.w; best.w = 1e9; const alt = { ...best, w }; probe(m); if (best.n) best = alt; }
    return best;
  };
  while (offen.length) {   // immer der Ort zuerst, der dem Wegenetz am nächsten liegt
    let i0 = 0, bd = 1e9; offen.forEach((o, i) => { for (const k of knoten) { const d = hyp(k.x - o.x, k.z - o.z) - o.r; if (d < bd) { bd = d; i0 = i; } } }); const o = offen.splice(i0, 1)[0];
    let best = null; for (const k of [...knoten].sort((a, b) => hyp(a.x - o.x, a.z - o.z) - hyp(b.x - o.x, b.z - o.z)).slice(0, 7)) { if (hyp(k.x - o.x, k.z - o.z) < o.tor + 2) continue; const b = strecke(k, o, [o, k.ort]); if (!best || b.w < best.w) best = b; }
    if (!best) continue; o.rot = best.rot; frame(o); addPath(best.P); knoten.push({ x: best.P.at(-1)[0], z: best.P.at(-1)[1], ort: o });
  }
  // Querwege zwischen Nachbarn: So läuft man im Kreis statt überall denselben Weg zurück
  const Z = knoten.filter(k => k.ort || k.pyr), paare = []; for (let i = 0; i < Z.length; i++) for (let j = i + 1; j < Z.length; j++) { const d = hyp(Z[i].x - Z[j].x, Z[i].z - Z[j].z); if (d > 24 && d < 96) paare.push([d, Z[i], Z[j]]); }
  paare.sort((a, b) => a[0] - b[0]); let n = 0; for (const [, a, b] of paare) { if (n >= 7) break; if (pathDist((a.x + b.x) / 2, (a.z + b.z) / 2) < 14 || blocked(a.x, a.z, b.x, b.z, [a.ort, b.ort])) continue; addPath([[a.x, a.z], [b.x, b.z]]); n++; }
}

// Lotusquellen: See mit Insel, ein Damm führt vom Zugang hinüber. h = Höhe ohne See, der Rand liegt auf eben
export const QUELLE = { r: 13.5, insel: 4.6, damm: 1.6, eben: 0.45, wasser: 0.02 };
export function quellHoehe(o, h, x, z) {
  const Q = QUELLE, dx = x - o.x, dz = z - o.z, d = hyp(dx, dz); if (d > Q.r + 13) return h; h += (Q.eben - h) * sm(Q.r + 13, Q.r + 4, d);
  const a = Math.atan2(dz, dx); let q = d; if (d > 7) q += 0.8 * Math.sin(a * 2 + o.x) + 0.5 * Math.sin(a * 3 + o.z) + 0.3 * Math.sin(a * 7 + o.x);
  let tief = 1.55 * sm(Q.r + 2.6, Q.r - 2.4, q); tief *= 1 - sm(Q.insel + 2.6, Q.insel, d); const [lx, lz] = o.toL(x, z); if (lz > 0) tief *= 1 - sm(Q.damm + 2.2, Q.damm, Math.abs(lx)) * 0.97; return h - tief;
}

// Teile des Sonnentempels, deren Ursprung in der Wand oder am Boden der Halle liegt statt unter ihnen: so weit vor (z) und so weit herunter (y)
const VOR = { WE4_Anubis: 3.2, WE4_Thot: 3.13, WE4_Koloss: 2.76 }, AB = { WE4_Anubis: 7.33, WE4_Thot: 7.33, WE4_Koloss: 1.42, WE4_Gebaelk: 11 };
// ---- Aufbau. c: { L, q, S, K(C) = Handwerkszeug der Stadt, light, chest, camp }
// Wegränder: alle paar Schritte etwas zu sehen. ok(n, x, z, rot, s): Platz neben dem Weg frei · weg(x, z): Wegstück ohne Pflaster, Wasser oder Ort
const RAND4 = ['kaktus', 'kaktus', 'kugeln', 'kugeln', 'busch', 'busch', 'laterne', 'laterne', 'amphoren', 'amphoren', 'bruch', 'bloecke', 'bernstein', 'bernstein', 'rose', 'pilze', 'knochen', 'karren', 'kisten', 'palme', 'palme', 'obelisk', 'blueten', 'blueten', 'schale', 'rar', 'rar'];
const RAR4 = [['SG_HorusAuge', 1, 0.7], ['SZ_Sonnenuhr', 1, 0.8], ['SG_Bastet', 1, 0.6], ['SG_Kamel', 1, 0.9], ['SG_Windspiel', 1, 0.6], ['SG_Ankh', 1, 0.5], ['SG_Schrein', 0.9, 0.7], ['SG_Skarabaeus', 0.7, 0.9]];
export function wegrand4({ L, S, light, r, ok, weg }) {
  const qr = (a, b) => a + r() * (b - a); let stapel = [], sd = 1, rar = Math.floor(r() * RAR4.length);
  for (const P of L.paths) for (let i = 0, rest = 6; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len; let t = rest;
    for (; t < len; t += qr(7, 10)) { const mx = ax + ux * t, mz = az + uz * t; if (!weg(mx, mz)) continue;
      if (!stapel.length) stapel = RAND4.map(v => [r(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]); const k = stapel[stapel.length - 1]; sd = -sd;
      for (const g of [sd, -sd]) { const zu = Math.atan2(uz * g, -ux * g), W = (a, b) => [mx - uz * g * b + ux * a, mz + ux * g * b + uz * a], frei = r() * 6.283; let da = false;
        // setze: Stück an der Stelle a entlang des Weges, b Meter neben seiner Mitte
        const setze = (n, a, b, rot, s = 1, cr = 0, dy = -0.03, o = {}) => { const [x, z] = W(a, b); if (!ok(n, x, z, rot, s)) return null; da = true; return S(n, x, z, rot, s, dy, cr, 'ding', o); }, klein = (n, a, b, s) => setze(n, a, b, r() * 6.283, s, 0, -0.03, { deko: 1 });
        if (k === 'kaktus') { if (setze(r() < 0.5 ? 'SG_Saguaro' : 'SG_Feigenkaktus', 0, qr(3.4, 3.9), frei, qr(0.75, 1), 0.6)) klein('SG_Wuestenbusch', 1.6, 3.2, 0.8); }
        else if (k === 'kugeln') { if (setze('SG_Kugelkakteen', 0, 3.2, frei, qr(0.8, 1.1), 0.7)) klein('SG_Wuestenbusch', -1.6, 3.4, 0.7); }
        else if (k === 'busch') for (const [a, b] of [[0, 3], [1.3, 3.5], [-1.1, 3.8]]) klein('SG_Wuestenbusch', a, b, qr(0.8, 1.3));
        else if (k === 'laterne') { const rot = Math.atan2(uz * g, -ux * g) - Math.PI / 2, q = setze('SG_Laterne', 0, 2.7, rot, 1, 0.25); if (q) { light(q.x + Math.cos(rot) * 0.59, 2.23, q.z - Math.sin(rot) * 0.59, 'lamp', 0.8); klein('SG_Wuestenbusch', 0.9, 3.2, 0.7); } }
        else if (k === 'amphoren') { if (setze('SG_Amphoren', 0, 3.2, zu, qr(0.8, 1), 0.8)) setze('SG_Teppich', 2.1, 3.1, zu + 0.3, 0.8, 0, -0.02); }
        else if (k === 'bruch') setze('SG_SaeuleBruch', 0, 4.2, frei, qr(0.55, 0.75), 0.8, -0.1);
        else if (k === 'bloecke') setze('SG_Steinbloecke', 0, 3.6, zu + qr(-0.4, 0.4), qr(0.6, 0.85), 0, -0.2, { seg: [1.3, 0.6] });
        else if (k === 'bernstein') { const q = setze('SG_Bernstein', 0, 3.1, frei, qr(0.6, 0.95), 0.5, -0.08); if (q) light(q.x, 0.8, q.z, 'lamp', 0.5, { glanz: 0.4 }); }
        else if (k === 'rose') { setze('SZ_Wuestenrose', 0, 3.1, frei, qr(0.7, 1), 0.5, -0.05); klein('SG_Wuestenbusch', 1.4, 3.5, 0.8); }
        else if (k === 'pilze') for (const [a, b] of [[0, 2.9], [1.1, 3.4]]) setze('SG_Glutpilze', a, b, r() * 6.283, qr(0.8, 1.2), 0.3, 0);
        else if (k === 'knochen') { klein('SG_Knochen', 0, 3.0, qr(0.8, 1.1)); klein('SG_Wuestenbusch', 1.5, 3.4, 0.7); }
        else if (k === 'karren') setze('SG_Handkarren', 0, 3.2, zu + Math.PI / 2 + qr(-0.4, 0.4), 1, 0.8);
        else if (k === 'kisten') setze('SG_Kisten', 0, 3.2, zu, 0.85, 0, -0.03, { seg: [1.0, 0.5] });
        else if (k === 'palme') { if (setze('SG_PalmeKlein', 0, 3.8, frei, qr(0.8, 1.1), 0.35, -0.08)) for (const a of [-1.2, 1.1]) klein('SG_Wuestenbusch', a, 3.4, qr(0.7, 1)); }
        else if (k === 'obelisk') setze('SG_Obelisk', 0, 3.6, zu, qr(0.38, 0.5), 0.55, -0.1);
        else if (k === 'blueten') { klein('SG_Bluetenteppich', 0, 3.0, qr(0.8, 1.1)); klein('SG_Bluetenteppich', 1.9, 3.7, 0.8); }
        else if (k === 'schale') { const q = setze('SG_Feuerschale', 0, 3.1, zu, 0.75, 0.55, 0); if (q) light(q.x, 1.75, q.z, 'fire', 0.8); }
        else { const [n, s, cr] = RAR4[rar % RAR4.length]; if (setze(n, 0, 3.3, zu, s, cr)) rar++; }
        if (da) { stapel.pop(); break; } } }
    rest = Math.max(1, t - len); }
}
export function baueOrte4(c) { for (const o of c.L.gross) { o.y = c.L.heightAt(o.x, o.z); BAU[o.k](werkzeug(c, o), o, c); } }
function werkzeug(c, o) {
  const { L, q } = c, C = { x: o.x, z: o.z, y: o.y, rot: o.rot, s: 1, W: (u, v) => o.toW(u, v), blick: (f) => o.rot + f, laengs: (f) => o.rot + f }, K = c.K(C), w = {
    ...stuecke(K), q, qr: (a, b) => a + q() * (b - a), O: Math.PI / 2,
    // T: feste Höhe über dem ebenen Boden · D: steht auf dem Sand, wie er dort liegt · B: Baustein der Stadt ohne eigenes Hindernis (schief, versunken)
    T: (n, x, z, rot = 0, s = 1, cr = 0, p = {}) => { const v = (VOR[n] || 0) * s; if (v && cr) w.kreis(x, z, cr, 'saeule'); if (v) { x += Math.sin(rot) * v; z += Math.cos(rot) * v; cr = 0; } const [a, b] = o.toW(x, z); return c.S(n, a, b, o.rot + rot, s, 0, cr, p.tag || 'ding', { ...p, ort: 1, y: o.y + (p.ly || 0) - (AB[n] || 0) * s }); },
    // freistehende Wand aus Tempelteilen: vorn das Stück n, dahinter Rücken an Rücken ein zweites Wandfeld
    wand: (n, x, z, rot = 0, s = 1) => { w.T(n, x, z, rot, s); const t = /Nische|Tor/.test(n) ? 0.98 * s : 0; w.T('WE4_Wand', x - Math.sin(rot) * t, z - Math.cos(rot) * t, rot + Math.PI, s); },
    // Kopf eines Kolosses: gleicher Ursprung wie der Körper
    koenig: (kopf, x, z, rot = 0, s = 1) => { const v = VOR.WE4_Koloss * s, [a, b] = o.toW(x + Math.sin(rot) * v, z + Math.cos(rot) * v); return c.S('WE4_' + kopf, a, b, o.rot + rot, s, 0, 0, 'ding', { ort: 1, y: o.y - AB.WE4_Koloss * s }); },
    D: (n, x, z, rot = 0, s = 1, cr = 0, dy = -0.03, p = {}) => { const [a, b] = o.toW(x, z); return c.S(n, a, b, o.rot + rot, s, dy, cr, p.tag || 'ding', p); },
    B: (n, x, z, rot = 0, p = {}) => { const [a, b] = o.toW(x, z); L.bauten.push({ n: 'B4_' + n, x: a, z: b, rot: o.rot + rot, s: p.s || 1, y: o.y + (p.ly || 0), rx: p.rx || 0, rz: p.rz || 0 }); },
    kreis: (x, z, r, tag = 'wand') => { const k = L.col.addCircle(...o.toW(x, z), r, tag); k.genau = true; return k; }, seg: (ax, az, bx, bz, r, tag = 'wand') => { const k = L.col.addSeg(...o.toW(ax, az), ...o.toW(bx, bz), r, tag); k.genau = true; return k; },
    // gedrehter Kasten als Hindernis: Mitte, halbe Maße
    block: (x, z, hx, hz, rot = 0, r = 0.4) => { const cs = Math.cos(rot), sn = Math.sin(rot), P = (a, b) => [x + a * cs + b * sn, z - a * sn + b * cs], a = hx - r, b = hz - r, E = [P(-a, -b), P(a, -b), P(a, b), P(-a, b)]; E.forEach((e, i) => w.seg(...e, ...E[(i + 1) % 4], r)); if (Math.min(a, b) > 1) { const k = Math.min(b, 1.5), l = Math.max(0.01, hx - k - 0.05); w.seg(...P(-l, 0), ...P(l, 0), k); } },
    licht: (x, z, y, art, k = 1, p = {}) => K.licht(...o.toW(x, z), y, art, k, p), feuer: (x, z, y, b, h) => K.feuer(...o.toW(x, z), y, b, h),
    schale: (x, z, s = 0.85) => { const [a, b] = o.toW(x, z); c.S('SG_Feuerschale', a, b, o.rot, s, 0, 0.6 * s / 0.85, 'feuer'); c.light(a, 2.0 * s / 0.85, b, 'fire', 0.9); },
    laterne: (x, z, rot = 0) => { const [a, b] = o.toW(x, z), r = o.rot + rot; c.S('SG_Laterne', a, b, r, 1, 0, 0.25, 'lantern'); c.light(a + Math.cos(r) * 0.59, 2.23, b - Math.sin(r) * 0.59, 'lamp', 0.8); },
    lotus: (x, z, s = 1) => { const [a, b] = o.toW(x, z); c.S('SZ_Lotuslaterne', a, b, q() * 6, s, -0.03, 0.45); c.light(a, 0.95, b, 'lamp', 0.55, { glanz: 0.4 }); },
    truhe: (x, z, rot = 0) => { const [a, b] = o.toW(x, z); c.chest(`c_${o.k}${w.n = (w.n || 0) + 1}`, a, b, o.rot + rot); }, lager: (x, z, mobs, p = {}) => { const [a, b] = o.toW(x, z); c.camp(`l4_${o.k}${w.m = (w.m || 0) + 1}`, a, b, mobs, { wake: 18, ...p }); },
    ring: (n, rad, fn, a0 = 0) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.2832; fn(Math.sin(a) * rad, Math.cos(a) * rad, a, i); } },   // a = 0 liegt am Zugang; Blick nach außen = a, zur Mitte = a + π
  };
  return w;
}

const PI = Math.PI;
// Ankunftsplatz vor dem Flammendurchgang: gepflasterte Allee mit Obelisken, Widdersphingen und zwei Kolossen, links ein Nomadenlager mit Feuer (wärmt und heilt),
// rechts ein Garten um eine Quelle mit einem gestrandeten Wüstenschiff. Der Weg führt entlang −z; was einem anderen Weg im Weg stünde, bleibt weg.
export function ankunft4(c) {
  const { L } = c, o = L.ankunft; o.y = L.heightAt(o.x, o.z); const w = werkzeug(c, o), { O, q } = w, weg = (x, z, r) => { const [a, b] = o.toW(x, z); return L.pathDist(a, b) > r + 1.4 && L.walk(a, b); };
  for (let v = -2.4, i = 0; v > -21; v -= 4, i++) for (const s of [-1, 1]) w.platte(s * 1.52, v, i % 2 ? 0 : PI);
  for (const s of [-1, 1]) {
    w.T('SG_Obelisk', s * 6.4, -2.6, 0, 0.95, 1.1); w.licht(s * 6.4, -2.6, 7.4, 'rune', 0.5, { glanz: 0.5 });
    for (const z of [-8.6, -14.2, -19.8]) w.T('SG_Widdersphinx', s * 4.7, z, -s * O, 1.05, 0, { seg: [0.3, 1.0] }); w.schale(s * 3.9, -5.4, 0.9); w.schale(s * 3.9, -17.0, 0.9);
    w.T('SG_Kolossstatue', s * 10.8, -24.6, -s * 0.22, 1.05, 0, { seg: [3.4, 2.2] }); w.licht(s * 10.8, -21.6, 1.6, 'fire', 0.6, { glanz: 0.2 });
  }
  if (weg(-16.2, -8.4, 3.4)) { const x = -16.2, z = -8.4, r = O - 0.1; w.B('Zelt', x, z, r); const E = Array.from({ length: 8 }, (_, i) => { const a = r + (i + 0.5) / 8 * 6.2832; return [x + Math.sin(a) * 3.45, z + Math.cos(a) * 3.45]; }); for (let i = 0; i < 7; i++) w.seg(...E[i], ...E[i + 1], 0.15); w.licht(x + 1, z, 2.6, 'lamp', 1.2, { glanz: 0.3 }); w.truhe(-17.6, -8.4, O); }
  if (weg(-10.4, -8.4, 1.6)) { const [a, b] = o.toW(-10.4, -8.4); L.fires.push({ x: a, z: b, r: 3.2 }); w.T('SG_Lagerfeuer', -10.4, -8.4, 0, 1.1, 0.75, { tag: 'feuer' }); c.light(a, 1.1, b, 'fire', 1.5, { fire: 1 }); for (const f of [2.2, 3.6, 5.2]) w.T('SG_Teppich', -10.4 + Math.sin(f) * 2.7, -8.4 + Math.cos(f) * 2.7, f + PI, 1); }
  for (const [n, x, z, a, s, cr, p] of [['SG_Teeplatz', -11.6, -14.2, 0.6, 1.05, 1.5], ['SG_Kamel', -10.2, -2.4, 1.9, 1, 0, { seg: [0.2, 0.9] }], ['SG_Kamel', -13.2, -1.0, 1.2, 1, 0, { seg: [0.2, 0.9] }], ['SG_Kisten', -15.4, -3.2, 0.5, 1, 0, { seg: [1.2, 0.6] }], ['SG_Amphoren', -13.4, -11.8, 0, 1, 0.9], ['SG_Handkarren', -8.4, -13.4, 2.0, 1, 0.9], ['SG_Marktstand', -16.0, -14.6, 0.9, 1, 0, { seg: [0.9, 0.6] }], ['SG_Windspiel', -8.2, -4.4, 0.3, 1, 0.2],
    ['SG_PalmeGross', 9.2, -5.0, 0.4, 1.05, 0.4, { tag: 'tree' }], ['SG_Palmengruppe', 16.0, -6.4, 2.0, 1, 1.4, { tag: 'tree' }], ['SG_Drachenbaum', 15.6, -12.6, 1.1, 1.35, 0.6, { tag: 'tree' }], ['SG_Feigenkaktus', 8.4, -12.8, 0.7, 1.15, 0.85], ['SG_Kugelkakteen', 9.0, -1.8, 0.2, 1.2, 0.6], ['SG_Saguaro', 17.6, -9.8, 0.9, 1.3, 0.5], ['SG_Riesenhand', 14.6, -1.4, 3.6, 1.15, 1.7], ['SG_Wuestenschiff', 17.4, -18.6, 0.7, 1.1, 0, { seg: [3.6, 1.7] }]])
    if (weg(x, z, 1.2)) w.D(n, x, z, a, s, cr, -0.04, p);
  if (weg(12.2, -9.0, 3.2)) { w.D('SG_Oase', 12.2, -9.0, 0.3, 1, 0); const [a, b] = o.toW(12.2, -9.0); L.springs.push({ x: a, z: b, r: 2.6 }); w.lotus(8.8, -8.8, 0.9); w.lotus(12.4, -5.0, 0.9); w.lotus(12.0, -13.2, 0.9); }
  w.laterne(-7.0, -10.6, 0); w.laterne(7.2, -10.6, PI);
  for (let i = 0; i < 26; i++) { const x = w.qr(6.4, 18), z = w.qr(-17, -1), [a, b] = o.toW(x, z); if (Math.hypot(x - 12.2, z + 9) > 4 && L.pathDist(a, b) > 3.4) w.D(i % 3 ? 'SG_Bluetenteppich' : 'SG_Wuestenbusch', x, z, q() * 6.283, w.qr(0.9, 1.3), 0, -0.03, { deko: 1 }); }
}

const BAU = {
  // Karawanserei: Handelshof hinter Mauern, Tor mit zwei Türmen, Händler, Brunnen, Stall für Kamele
  karawanserei(w) {
    const { O } = w; w.tor(0, 16, 0); for (const s of [-1, 1]) { w.mauer(s * 11.6, 16, 0); w.turm(s * 17.6, 16, s * 0.5); w.turm(s * 17.6, -16.4, PI - s * 0.5); for (const v of [10.6, 3.0, -4.6, -11.6]) s > 0 && v === -4.6 ? w.bruch(s * 17.6, v, -O) : w.mauer(s * 17.6, v, O); }
    for (const u of [-12.4, -4.4, 3.6, 11.6]) w.mauer(u, -16.4, 0);
    w.hausC(-9.2, -11.4, 0); w.hausB(7.6, -10.8, 0); w.stand(12.6, 1.4, -O); w.stand(12.6, 7.0, -O - 0.2); w.stand(-12.8, 1.0, O); w.brunnen(0, -0.6); w.palme('A', -3.6, -10.8, 1, 1.1); w.palme('B', 13.4, -13.0, 2, 1); w.palme('A', 13.6, 12.2, 3, 0.95); w.palme('A', -13.6, -5.4, 0.4, 1.05);
    for (const v of [13.0, 9.0, 5.0]) for (const s of [-1, 1]) w.platte(s * 1.52, v, v % 8 > 4 ? 0 : PI); for (const [u, v] of [[-5, 11], [5, 11], [-6.6, -5.6], [4.8, -5.4]]) w.lampe(u, v, 0);
    w.T('SG_Zelt', -12.6, 9.8, O + 0.5, 1, 0, { seg: [1.9, 1.4] }); for (const [x, z, a] of [[-8.6, 7.2, 1.9], [-9.4, 4.4, 1.2], [-6.4, 13.0, 2.6]]) w.T('SG_Kamel', x, z, a, 1, 0, { seg: [0.2, 0.9] });
    w.T('SG_Kisten', 9.4, 13.4, 0.2, 1, 0, { seg: [1.2, 0.6] }); w.T('SG_Kisten', 14.0, 4.2, O, 1, 0, { seg: [1.2, 0.6] }); w.T('SG_Amphoren', 1.6, -12.8, 0, 1, 0.9); w.T('SG_Amphoren', -14.2, -8.2, 2, 1, 0.9); w.T('SG_Handkarren', 7.4, 4.4, 2.4, 1, 0.9); w.T('SG_Teppich', 9.0, 1.4, O, 1); w.T('SG_Teppich', -9.2, 1.0, O, 1); w.T('SG_Teppich', 8.6, 7.4, O + 0.2, 1); w.T('SZ_Schreiberpult', 3.4, -11.6, 0.3, 1, 0.7); w.T('SZ_Sonnenuhr', -5.2, 3.6, 0.4, 1, 0.8);
    w.truhe(0.2, -8.0); w.truhe(-14.0, 12.8, O); w.lager(0, 7.0, ['schakal', 'mumie', 'schakal'], { wake: 15 });
  },
  // Felsentempel der Kolosse: Vier thronende Könige wachen vor der Tempelwand, davor eine Allee aus Widdersphingen
  kolosse(w) {
    const { O } = w; for (const s of [-1, 1]) { for (const [x, kopf] of s < 0 ? [[4.6, 'Anubis'], [10.2, 'Horus']] : [[4.6, 'Thot'], [10.2, 'Sachmet']]) { w.T('WE4_Koloss', s * x, -12.6, 0, 1.25, 0); w.koenig(kopf, s * x, -12.6, 0, 1.25); w.block(s * x, -12.6, 2.5, 3.0); } w.wand('WE4_Wand', s * 7.7, -16.6, 0, 1.25); w.wand('WE4_Wand', s * 15.6, -15.4, -s * 0.35, 1.2); w.seg(s * 3.4, -16.6, s * 12, -16.6, 0.9); w.seg(s * 12, -16.6, s * 19, -14.2, 0.9); }
    w.wand('WE4_Nische', 0, -16.4, 0, 1.25); w.seg(-3.6, -17.4, 3.6, -17.4, 1.0); w.T('SG_Sonnenscheibe', 0, -15.0, 0, 1.2, 0, { ly: 7.6 }); w.T('SG_Schrein', 0, -14.4, 0, 1.2, 0.8); w.truhe(0, -11.4); for (const s of [-1, 1]) w.T('SZ_Schlangenfackel', s * 1.7, -14.8, 0, 1.2, 0.35);
    for (const s of [-1, 1]) { for (const z of [15.4, 10.6, 5.8, 1.0]) w.T('SG_Widdersphinx', s * 4.6, z, -s * O, 1.05, 1.3); w.T('SG_Obelisk', s * 5.4, -5.0, 0, 1.25, 1.2); w.licht(s * 5.4, -5.0, 9.6, 'rune', 0.5, { glanz: 0.5 }); w.schale(s * 2.9, -7.6, 1.0); w.schale(s * 4.8, 18.4, 0.95); w.T('SZ_Glutbecken', s * 12.6, -7.0, 0, 1.2, 1.1); w.licht(s * 12.6, -7.0, 2.6, 'fire', 1.1); }
    w.T('SG_SaeuleBruch', 11.6, 6.4, 0.6, 1.2, 1.0); w.T('SG_Saeule', -11.8, 7.6, 0, 1.2, 1.0); w.T('SG_SaeuleBruch', -12.6, 1.4, 2.4, 1.1, 1.0); w.T('SG_PyrSchief_Koloss', 12.2, -0.6, -1.1, 1.5, 2.2); w.T('SG_Geroell', -9.6, 12.8, 0, 1.1, 1.2); w.D('SG_Sandhaufen', 14.6, 10.4, 0.4, 1.4, 1.2); w.T('SG_Steinbloecke', -14.8, -5.4, 0.9, 1, 0, { seg: [1.9, 0.9] });
    w.truhe(13.8, -9.6, -O); w.lager(0, -2.4, ['grabwaechter', 'grabwaechter', 'grabgeist'], { wake: 17 });
  },
  // Versunkenes Viertel: ein Stadtteil, den der Sand verschluckt hat. Häuser stehen schief, nur die Dächer schauen heraus
  viertel(w) {
    const haus = (n, x, z, rot, ly, rx, rz, hx, hz, s = 1) => { w.B(n, x, z, rot, { ly, rx, rz, s }); w.block(x, z, hx * s, hz * s, rot); };
    haus('HausA', -10.4, -6.6, 0.5, -1.7, 0.10, -0.06, 3.7, 3.6); haus('HausD', 9.4, -8.6, -0.7, -4.4, -0.07, 0.11, 3.2, 3.0); haus('HausB', 10.6, 5.2, -1.8, -2.9, 0.09, 0.08, 3.5, 3.6); haus('HausC', -11.2, 6.6, 1.35, -1.5, 0.05, 0.09, 4.4, 2.9); haus('Taubenturm', -1.4, -13.0, 0.2, -2.6, 0.12, 0.05, 2.05, 2.05); haus('Sonnenturm', 15.4, -1.6, 0.8, -7.6, 0.0, -0.17, 3.0, 3.0);
    w.B('MauerBruch', -15.0, -0.4, 1.3, { ly: -1.2, rz: 0.10 }); w.seg(-15.6, 2.0, -14.4, -2.8, 0.9); w.B('MauerBruch', 4.6, 15.2, 0.15 + Math.PI, { ly: -0.9, rx: -0.08 }); w.seg(2.0, 15.5, 7.2, 14.8, 0.9); w.B('Aquaedukt', -6.8, -14.6, 0.35, { ly: -1.6, rz: -0.07 }); w.seg(-10.6, -13.2, -3.4, -15.8, 0.7);
    for (const [x, z, a, s] of [[-6.2, -9.6, 0.4, 0.8], [5.2, -10.8, 2.0, 0.9], [13.6, 9.6, 1.0, 0.9], [-7.0, 10.6, 2.6, 0.8], [6.8, 0.8, 1.5, 0.7]]) w.D('SG_Duene', x, z, a, s, 0, -0.5); for (const [x, z, s] of [[-4.6, 3.2, 1.3], [4.0, 6.2, 1.1], [0.6, -7.8, 1.5]]) w.D('SG_Sandhaufen', x, z, w.q() * 6, s, 1.0 * s);
    w.T('SG_SaeuleBruch', -3.0, 9.6, 1.2, 1, 0.9); w.T('SG_Saeule', 3.8, -3.6, 0, 1.0, 0.9, { ly: -1.4, rx: 0.12 }); w.T('SG_Brunnen', -1.6, -2.4, 0.4, 1, 0.9); w.D('SG_Amphoren', -5.6, -3.2, 1, 1, 0.9); w.D('SG_Handkarren', 6.2, 10.0, 0.7, 1, 0.9); w.D('SG_Knochen', 2.4, 2.4, 0, 1); w.D('SG_Knochen', -6.8, 1.2, 2, 0.9);
    for (const [x, z] of [[-7.6, -3.6], [7.4, -4.8], [7.6, 6.8], [-8.2, 5.4]]) w.licht(x, z, 1.7, 0x48d8c8, 0.8, { glanz: 0.6 });
    w.D('SG_PalmeKlein', -4.2, 14.0, 1, 1.1, 0.45); w.D('SG_PalmeGross', 14.8, 13.0, 2, 1, 0.45); w.truhe(1.2, -10.4); w.truhe(-13.0, 11.8, 2.4); w.lager(0.6, 3.0, ['sandskorpion', 'grabgeist', 'sandskorpion', 'schakal'], { wake: 18 }); w.lager(-2.0, -9.0, ['grabgeist', 'mumie'], { wake: 12, tight: 1.4 });
  },
  // Lotusquellen: warmer See mit Pavillon auf der Insel, Palmen, Schilf, Wasser heilt
  quelle(w, o, c) {
    const { q } = w, Q = QUELLE; c.L.springs.push({ x: o.x, z: o.z, r: Q.r - 1.2 }); w.pavillon(0, 0, 0); w.licht(0, 0, 3.4, 0x58e0e8, 1.0, { glanz: 0.4 });
    for (const s of [-1, 1]) for (const z of [6.6, 10.2, 13.8]) w.lotus(s * 1.95, z, 0.9);
    const ufer = (a, d) => [Math.sin(a) * d, Math.cos(a) * d]; for (let i = 0; i < 13; i++) { const a = 0.32 + i / 13 * 5.75, [x, z] = ufer(a, Q.r + 3.0 + q() * 2.6); w.D(['SG_PalmeGross', 'SG_PalmeKlein', 'SG_Palmengruppe', 'SG_PalmeKlein'][i % 4], x, z, q() * 6.283, 0.95 + q() * 0.35, i % 4 === 2 ? 1.4 : 0.42, -0.05, { tag: 'tree' }); }
    for (let i = 0; i < 15; i++) { const [x, z] = ufer(0.3 + q() * 5.7, Q.r + 0.4 + q() * 1.2); w.D('SG_Papyrus', x, z, q() * 6, 0.9 + q() * 0.5, 0, -0.1); } for (let i = 0; i < 12; i++) { const [x, z] = ufer(0.25 + q() * 5.8, Q.r + 2.4 + q() * 3.6); w.D('SG_Bluetenteppich', x, z, q() * 6, 0.9 + q() * 0.4, 0, -0.02, { deko: 1 }); }
    for (const a of [1.2, 2.5, 4.0, 5.1]) { const [x, z] = ufer(a, Q.r + 2.6); w.D('SG_Lotus', x, z, q() * 6, 1, 0.8); } { const [x, z] = ufer(3.14, Q.r + 4.6); w.D('SG_PyrGarten_Isis', x, z, 0, 1.6, 1.3); w.licht(x, z, 3.6, 0x58e0e8, 0.9, { glanz: 0 }); w.truhe(x + 2.8, z + 1.0, 0); }
    for (const [a, n, s, cr] of [[1.75, 'SG_PyrGarten_Ibis', 1.1, 1.0], [4.6, 'SG_PyrGarten_Sobek', 1.2, 1.3], [0.62, 'SG_PyrGarten_Laube', 1.2, 1.4], [5.62, 'SG_PyrGarten_Papyrus', 1.2, 0.7]]) { const [x, z] = ufer(a, Q.r + 3.2); w.D(n, x, z, a + PI, s, cr); }
    w.lager(...ufer(2.4, Q.r + 5), ['wuestenkobra', 'wuestenkobra', 'schakal'], { wake: 14 });
  },
  // Tal der Gräber: Felsfassade mit drei Nischen, Reihen kleiner Stufengräber, Sarkophage und Obelisken
  graeber(w) {
    const { O } = w; for (const [x, n] of [[0, 'WE4_Tor'], [-8.2, 'WE4_Nische'], [8.2, 'WE4_Nische']]) w.wand(n, x, -14.6, 0, 1.08); w.seg(-12, -14.8, 12, -14.8, 1.2); for (const s of [-1, 1]) { w.T('SG_Hoehlenwand', s * 15.6, -11.8, -s * 0.75, 1.2, 0, { ly: -0.4 }); w.seg(s * 12, -14.8, s * 19, -9.0, 1.7); }
    w.T('SG_Goldsarg', -8.2, -13.0, 0, 1.3, 0.6); w.T('SG_Goldsarg', 8.2, -13.0, 0, 1.3, 0.6); w.T('SG_PyrObsidian_Sarg', 0, -11.4, 0, 1.15, 1.2); w.licht(0, -11.4, 1.6, 0xb070ff, 0.9, { glanz: 0.5 });
    for (const s of [-1, 1]) { for (const [i, z] of [[0, 8.2], [1, -0.6]]) { const f = 0.5; w.T('SG_Stufenpyramide', s * 11.0, z, -s * O, f, 0); w.block(s * 11.0, z, 3.5, 3.5); w.licht(s * 11.0, z, 5.8, 'fire', 0.7, { glanz: 0 }); w.T(i ? 'SG_SarkophagOffen' : 'SG_Sarkophag', s * 5.8, z - 0.4, -s * O, 1, 0, { seg: [1.3, 0.7] }); } w.T('WE4_Anubis', s * 3.6, 14.6, 0, 1.15, 1.3); w.schale(s * 6.4, 15.4, 0.9); w.T('SG_Obelisk', s * 4.2, 4.0, 0, 0.85, 0.9); w.T('SG_Obelisk', s * 4.2, -5.6, 0, 0.85, 0.9); w.T('SZ_Schlangenfackel', s * 2.8, -12.6, 0, 1.2, 0.35); w.licht(s * 2.8, -12.6, 2.6, 'fire', 0.9); }
    w.T('SG_Kanopen', -5.4, -12.9, 0, 1.2, 0.6); w.T('SG_Mumie', 5.6, -9.2, 0.4, 1, 0, { seg: [1.3, 0.5] }); w.T('SG_Opfertisch', -4.4, -9.4, 0.2, 1, 0, { seg: [0.8, 0.45] }); w.T('SG_Seelenwaage', 0, -2.2, 0, 1.4, 0.9); w.D('SG_Knochen', 1.6, 6.8, 1, 1); w.D('SG_Knochen', -7.4, 3.6, 3, 0.8);
    w.truhe(-8.2, -10.8); w.truhe(8.2, -10.8); w.lager(0, 1.6, ['mumie', 'mumie', 'grabwaechter'], { wake: 18 }); w.lager(0, -8.0, ['grabgeist', 'grabgeist'], { wake: 12, tight: 1.5 });
  },
  // Tempel der Löwin: offener Säulenhof mit umgestürztem Dach, hinten die Göttin Sachmet
  loewin(w) {
    const { O } = w, S = 0.64; for (const s of [-1, 1]) { [10.4, 3.4, -3.6, -10.6].forEach((z, i) => { if (s > 0 && i === 1) return; w.T('WE4_Saeule', s * 7.2, z, 0, S, 0.85); }); for (const z of s > 0 ? [-7.1] : [6.9, -0.1, -7.1]) w.T('WE4_Gebaelk', s * 7.2, z, O, 0.6, 0, { ly: 11 * S }); w.wand('WE4_Wand', s * 12.6, -6.6, -s * O, 0.95); w.seg(s * 13.0, -10.2, s * 13.0, -3.0, 0.8); w.wand('WE4_Wand', s * 7.0, -15.0, 0, 0.95); w.T('SG_PyrZiegel_Loewe', s * 3.6, 14.0, 0, 1.35, 1.5); w.T('SG_PyrZiegel_Kessel', s * 3.4, -8.6, 0, 1.2, 1.1); w.licht(s * 3.4, -8.6, 2.4, 'fire', 1.1); w.schale(s * 10.4, 13.2, 0.95); }
    w.wand('WE4_Nische', 0, -15.0, 0, 1.0); w.seg(-10.6, -15.4, 10.6, -15.4, 0.9); w.T('SG_PyrZiegel_Sachmet', 0, -13.0, 0, 1.55, 1.3); w.licht(0, -11.2, 3.6, 'fire', 0.8, { glanz: 0 }); w.T('WE4_Gebaelk', 9.8, 5.6, 0.9, 0.6, 0, { ly: -0.2 }); w.seg(7.8, 8.2, 11.8, 3.0, 0.7); w.T('SG_SaeuleBruch', 6.6, 1.6, 0.5, 1.2, 1.1); w.T('SG_Geroell', 11.2, 9.0, 0, 1, 1.2);
    for (const x of [-1.6, 1.6]) for (const z of [9.6, 5.6, 1.6, -2.4]) w.platte(x, z, 0); w.T('SG_PyrZiegel_Thron', -9.8, 6.0, O, 1.1, 1.2); w.T('SG_PyrZiegel_Streitwagen', -10.0, -0.6, 0.7, 1.05, 1.3); w.T('SG_PyrZiegel_Waffen', 10.6, -11.6, -0.6, 1.1, 0.8); w.T('SG_PyrZiegel_Waffen', -10.6, -11.6, 0.6, 1.1, 0.8);
    w.truhe(0, -9.4); w.lager(0, 0, ['grabwaechter', 'schakal', 'schakal', 'wuestenkobra'], { wake: 18 });
  },
  // Versunkene Flotte: die Sonnenbarke des Königs und drei Wüstenschiffe, gestrandet zwischen Dünen
  flotte(w) {
    w.T('WE4_Barke', 0, -5.4, 0.25, 1.05, 0, { ly: 0.75, rx: 0.10 }); w.seg(-2.7, -4.72, 2.7, -6.08, 1.25); w.licht(0, -4.0, 4.6, 'rune', 0.9, { glanz: 0.4 });
    for (const [x, z, a, s, ly, rx] of [[-10.4, 4.6, 0.9, 1.05, -0.7, 0.14], [10.6, 3.8, -0.7, 0.95, -1.1, -0.16], [8.0, -11.8, 0.4, 1.1, -0.5, 0.10]]) { w.T('SG_Wuestenschiff', x, z, a, s, 0, { ly, rx }); const c = Math.cos(a), n = Math.sin(a); w.seg(x - 3.0 * c, z + 3.0 * n, x + 3.2 * c, z - 3.2 * n, 1.05); }
    for (const [x, z, a, s] of [[-6.2, 9.0, 0.3, 0.8], [13.0, -3.0, 1.4, 0.8], [-9.6, -10.4, 2.2, 0.9]]) w.D('SG_Duene', x, z, a, s, 0, -0.45); w.T('WE4_Schatz', -5.6, -10.8, 0.7, 0.8, 1.8); w.licht(-5.0, -9.4, 1.8, 'lamp', 0.8, { glanz: 0 });
    for (const [n, x, z, a, cr] of [['Kisten', 5.0, 0.4, 0.5, 1.0], ['Kisten', -13.4, -1.0, 1.2, 1.0], ['Amphoren', 3.0, 5.4, 0, 0.9], ['Amphoren', -4.0, 1.6, 1, 0.9], ['Knochen', -2.6, 7.2, 0, 0], ['Knochen', 6.8, 9.2, 2, 0], ['Handkarren', 6.6, 12.0, 2.2, 0.9], ['Sandhaufen', 3.4, -11.8, 0, 1.1]]) w.D('SG_' + n, x, z, a, 1, cr); w.laterne(-2.4, 11.4, PI); w.laterne(2.4, 11.4, 0); w.D('SG_PalmeGross', -13.6, 10.4, 1, 1, 0.45); w.D('SG_PyrSchief_Geruest', 14.0, 8.6, 0.6, 1, 1.3);
    w.truhe(0.6, 0.2, PI); w.truhe(-7.6, -7.6, 0.8); w.lager(0, 4.0, ['sandskorpion', 'grabgeist', 'grabgeist'], { wake: 18 });
  },
  // Große Sonnenuhr: ein riesiger Obelisk als Zeiger, zwölf Stundensteine, leuchtendes Zifferblatt
  sonnenuhr(w) {
    w.T('SG_Sonnenkreis', 0, 0, 0, 3.3, 0, { ly: 0.05 }); w.T('SG_Obelisk', 0, 0, 0, 2.3, 2.5, { rx: -0.10 }); w.licht(0, 0, 18.4, 'rune', 1.4, { glanz: 1.2 }); w.ring(12, 11.2, (x, z, a, i) => { if (!i) return; const gross = i % 3 === 0; w.T('WE4_Obelisk', x, z, a, gross ? 0.78 : 0.5, gross ? 0.9 : 0.65); w.licht(x, z, gross ? 5.6 : 3.7, i % 2 ? 'rune' : 'lamp', 0.6, { glanz: 0.55 }); });
    w.ring(4, 6.4, (x, z, a) => w.T(a % PI < 0.1 ? 'SG_PyrKnick_Pavian' : 'SG_Horus', x, z, a, 1.05, 0.8), PI / 4); for (const s of [-1, 1]) { w.T('SG_Widdersphinx', s * 3.0, 13.6, 0, 1.1, 0, { seg: [0.3, 1.0] }); w.schale(s * 5.4, 13.0, 0.9); } w.T('SZ_Sonnenuhr', -3.4, -8.6, 0, 1.1, 0.9); w.T('SG_Steinbloecke', 10.0, -10.4, 0.7, 1, 0, { seg: [1.9, 0.9] });
    w.truhe(0, -5.2); w.lager(0, 7.0, ['grabwaechter', 'grabgeist', 'grabgeist'], { wake: 17 });
  },
  // Bernsteinschlucht: Felsnadeln ragen in zwei Reihen auf, dazwischen leuchten mannshohe Kristalle
  schlucht(w) {
    const { q, qr } = w; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = 12.5 - i * 5.2, x = s * (8.6 + 2.0 * Math.sin(i * 1.7 + s)), k = 1.7 + q() * 0.9; w.T('SG_Felsnadel', x, z, q() * 6, k, 1.15 * k, { ly: -0.3 }); if (i % 2) w.T('SG_FelsGross', s * (12.6 + q()), z + 2.2, q() * 6, 1.2, 2.2, { ly: -0.2 }); }
    for (const [x, z, k] of [[-5.4, 8.8, 2.0], [5.6, 6.0, 2.4], [-6.0, 1.0, 2.8], [5.0, -2.0, 1.9], [-4.6, -5.6, 2.3], [5.8, -8.4, 3.0], [0.8, -13.2, 3.4], [-3.4, -12.4, 2.2]]) { w.T('SG_Bernstein', x, z, q() * 6, k, 0.62 * k, { ly: -0.1 }); w.licht(x, z, 1.4 * k, 'crystal', 0.9, { glanz: 0.7 }); }
    for (const [x, z] of [[-3.4, 4.6], [3.0, 1.4], [-2.6, -8.8], [2.8, -5.4]]) w.D('SZ_Wuestenrose', x, z, q() * 6, 1.2 + q() * 0.6, 0.8); for (let i = 0; i < 9; i++) w.D('SG_Glutpilze', qr(-7, 7), qr(-11, 11), q() * 6, 1 + q() * 0.6, 0); w.T('SG_PyrObsidian_Obelisken', 0, -8.6, 0, 1.1, 1.4); w.T('SG_Stalagmit', -9.4, -14.4, 1, 1.6, 1.6); w.T('SG_Stalagmit', 9.8, -13.6, 2, 1.5, 1.5);
    w.truhe(0, -11.0); w.lager(0, 2.0, ['sandskorpion', 'sandskorpion', 'sandskorpion', 'grabgeist'], { wake: 17 }); w.lager(0, -5.6, ['sandgolem'], { wake: 13 });
  },
  // Blühendes Tal: Garten aus Kakteen, Drachenbäumen und Blüten um einen kleinen Teich
  tal(w, o, c) {
    const { q, qr } = w; w.D('SG_Oase', 0, -1.0, 0.3, 1.15, 0); c.L.springs.push({ x: o.toW(0, -1)[0], z: o.toW(0, -1)[1], r: 2.8 }); const belegt = [[0, -1, 5], [0, 12, 3], [0, 8, 2.6], [0, 5, 2.4]], platz = (r) => { for (let i = 0; i < 60; i++) { const a = q() * 6.283, d = Math.sqrt(q()) * 15.5, x = Math.sin(a) * d, z = Math.cos(a) * d; if (belegt.every(([u, v, k]) => hyp(u - x, v - z) > k + r)) { belegt.push([x, z, r]); return [x, z]; } } return null; };
    const setz = (n, zahl, r, cr, s0, s1, p = {}) => { for (let i = 0; i < zahl; i++) { const e = platz(r); if (!e) return; const s = qr(s0, s1); w.D('SG_' + n, e[0], e[1], q() * 6.283, s, cr * s, -0.04, p); } };
    { const e = platz(2.6); if (e) w.D('SG_Riesenhand', e[0], e[1], Math.atan2(-e[0], -e[1]), 1.2, 1.3); } setz('Drachenbaum', 7, 2.4, 0.42, 1.1, 1.7); setz('Saguaro', 8, 1.5, 0.38, 1.0, 1.8); setz('Palmengruppe', 3, 2.2, 1.3, 0.9, 1.1, { tag: 'tree' }); setz('Feigenkaktus', 7, 1.4, 0.75, 1.0, 1.4); setz('Windspiel', 1, 1.6, 0.2, 1, 1); setz('Kugelkakteen', 9, 0.9, 0.5, 1.0, 1.5); setz('Bluetenteppich', 34, 0.7, 0, 0.9, 1.4, { deko: 1 }); setz('Wuestenbusch', 16, 0.4, 0, 0.8, 1.3, { deko: 1 });
    for (const [x, z] of [[-1.8, 11.4], [1.8, 11.4], [-3.4, 3.6], [3.4, 3.6]]) w.lotus(x, z); { const e = platz(1.4) || [4.8, -8]; w.truhe(...e, Math.atan2(-e[0], -e[1])); } w.lager(-3, -8, ['wuestenkobra', 'schakal', 'wuestenkobra'], { wake: 15 });
  },
  // Nomadenlager: Zelte im Kreis um ein großes Feuer, Kamele, Teppiche, Teetafel. Hier wärmt und heilt das Feuer
  nomaden(w, o, c) {
    const zelt = (x, z, rot) => { w.B('Zelt', x, z, rot); const E = Array.from({ length: 8 }, (_, i) => { const a = rot + (i + 0.5) / 8 * 6.2832; return [x + Math.sin(a) * 3.45, z + Math.cos(a) * 3.45]; }); for (let i = 0; i < 7; i++) w.seg(...E[i], ...E[i + 1], 0.15); w.licht(x + Math.sin(rot) * 1, z + Math.cos(rot) * 1, 2.6, 'lamp', 1.2, { glanz: 0.3 }); };
    zelt(0, -10.2, 0); zelt(-10.2, -1.6, PI / 2 + 0.1); for (const [x, z, a] of [[9.8, -5.6, -1.2], [10.6, 2.6, -1.8], [-8.4, 7.8, 2.2]]) w.T('SG_Zelt', x, z, a, 1.1, 0, { seg: [1.9, 1.4] });
    c.L.fires.push({ x: o.x, z: o.z, r: 3.8 }); w.T('SG_Lagerfeuer', 0, 0, 0, 1.25, 0.8, { tag: 'feuer' }); c.light(o.x, 1.1, o.z, 'fire', 1.7, { fire: 1 }); w.ring(5, 3.4, (x, z, a) => w.T('SG_Teppich', x, z, a + PI, 1), PI / 5);
    w.T('SG_Teeplatz', 6.6, 6.8, -2.4, 1.05, 0); w.licht(6.6, 6.8, 1.6, 'lamp', 0.7, { glanz: 0.35 }); for (const [x, z, a] of [[-5.4, 11.4, 1.0], [-2.8, 12.6, 0.6], [11.2, 8.2, -2.0], [7.6, -10.8, 2.4]]) w.T('SG_Kamel', x, z, a, 1, 0, { seg: [0.2, 0.9] }); w.T('SG_Marktstand', -5.6, -8.4, 0.5, 1, 0, { seg: [0.9, 0.6] }); w.T('SG_Kisten', 5.0, -8.6, -0.4, 1, 0, { seg: [1.2, 0.6] }); w.T('SG_Amphoren', -5.6, 4.2, 0, 1, 0.9); w.T('SG_Windspiel', 3.4, 11.8, 0, 1, 0.2);
    for (const [x, z, a] of [[-2.6, 9.2, PI], [2.6, 9.2, 0], [5.6, -3.0, 0], [-4.8, -5.2, PI]]) w.laterne(x, z, a); w.truhe(0, -12.0); w.lager(0, 17.5, ['schakal', 'schakal'], { wake: 12 });
  },
  // Sternwarte des Thot: Bronzene Himmelskugel unter offenem Himmel, der Beobachtungsturm dahinter
  sternwarte(w) {
    const { O } = w; w.sonnenturm(0, -9.6, 0); w.T('SG_Sonnenkreis', 0, 1.0, 0, 2.1, 0, { ly: 0.05 }); w.T('SG_PyrKnick_Armillar', 0, 1.0, 0, 2.3, 2.3); w.licht(0, 1.0, 4.4, 0xffc860, 1.4, { glanz: 0.9 });
    for (const s of [-1, 1]) { w.T('WE4_Thot', s * 6.6, -7.0, -s * 0.5, 1.15, 1.2); w.T('SG_PyrKnick_Saeule', s * 6.6, 7.4, 0, 1, 0.75); w.T('SG_PyrKnick_Saeule', s * 9.4, 0.6, 0, 1, 0.75); w.licht(s * 9.4, 0.6, 5.0, 0x7ae8ff, 0.8, { glanz: 0.6 }); w.licht(s * 6.6, 7.4, 5.0, 0x7ae8ff, 0.8, { glanz: 0.6 }); w.T('SG_PyrKnick_Pavian', s * 3.2, 12.0, 0, 1.15, 0.9); }
    w.T('SG_PyrKnick_Meteorit', 9.6, -4.8, 0, 1.3, 1.0); w.licht(9.6, -4.8, 2.4, 0xff7a30, 0.9, { glanz: 0.4 }); w.T('SG_PyrKnick_Wasseruhr', -9.8, -4.6, 0.9, 1.2, 1.0); w.T('SG_PyrKnick_Apis', -9.4, 5.4, 1.9, 1.1, 1.1); w.T('SG_Sternkarte', 9.4, 5.4, -2.2, 1.2, 0, { seg: [1.4, 0.4] }); w.T('SZ_Schreiberpult', 6.4, 2.6, -O, 1, 0.7);
    w.truhe(3.9, -5.6, 0.2); w.lager(0, 6.6, ['grabgeist', 'grabgeist', 'mumie'], { wake: 16 });
  },
};

// Fundstücke am Wegrand: einzelne Hingucker zwischen den Orten [Baustein, Größe, Hindernis, Licht [Höhe, Farbe, Stärke]?]
export const FUNDE4 = [['PyrSchief_Koloss', 1.9, 2.8], ['PyrStufen_Nilpferd', 1.4, 1.4], ['PyrZiegel_Loewe', 1.5, 1.7], ['PyrObsidian_Dornen', 1.5, 1.5, [1.8, 0xa060ff, 0.8]], ['PyrSchief_Kobra', 1.7, 1.6], ['PyrKnick_Meteorit', 1.4, 1.1, [2.4, 0xff7a30, 0.9]], ['PyrStufen_Djed', 1.6, 1.1], ['PyrSchief_Geruest', 1, 1.4],
  ['PyrObsidian_Kaefig', 1.3, 0.9, [1.8, 0xc090ff, 0.8]], ['PyrStufen_Barke', 1.3, 1.9], ['PyrObsidian_Skarabaeus', 1.6, 1.5, [0.9, 0xb070ff, 0.6]], ['PyrSchief_Sanduhr', 1.5, 1.1, [1.8, 0xffd890, 0.6]], ['PyrSchief_Tisch', 1.1, 1.2, [1.5, 'lamp', 0.6]], ['PyrStufen_Koenig', 1.5, 1.6], ['PyrGarten_Laube', 1.2, 1.5], ['PyrObsidian_Anubis', 1.5, 1.6, [1.6, 0xb070ff, 0.5]], ['PyrKnick_Apis', 1.4, 1.5], ['PyrSchief_Schatz', 1.2, 1.3]];
