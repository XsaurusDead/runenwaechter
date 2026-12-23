// Grundrisse der Kampfarenen (nur Zahlen, ohne three.js: läuft auch in den Prüfwerkzeugen). Jede Funktion setzt Bausteine, Feuer, Hindernisse in L.
// Winkel w zählen vom Eingang aus (w = 0) rundum, π liegt gegenüber. dir(w) zeigt nach außen; jedes Randstück schaut zur Mitte.
const PI = Math.PI;
export function kreis(cx, cz, offen) {   // offen = Weltwinkel des Eingangs (atan2(dz, dx))
  const dir = (w) => [Math.cos(offen + w), Math.sin(offen + w)], ort = (w, r) => { const [x, z] = dir(w); return [cx + x * r, cz + z * r]; }, blick = (w) => { const [x, z] = dir(w); return Math.atan2(-x, -z); };   // blick: Drehung, mit der +z zur Mitte zeigt
  const lokal = (x, z, rot, a, b) => [x + a * Math.cos(rot) + b * Math.sin(rot), z - a * Math.sin(rot) + b * Math.cos(rot)];
  return { dir, ort, blick, lokal };
}
// Laubkronen der Ahneneiche: Spitzen der Äste (aus a1.py, Ursprung Stammmitte, y nach oben)
const KRONEN = [[-10.5, 13.3, 4.6, 1.15], [-7.6, 12.6, 6.5, 0.85], [-6.2, 13.6, 0.2, 0.85], [10.4, 13.5, 4.3, 1.15], [7.0, 13.0, 6.6, 0.9], [6.4, 13.4, 0.4, 0.85], [9.0, 16.4, -5.6, 1.1], [4.6, 15.8, -6.4, 0.9], [-1.4, 17.4, -10.0, 1.1], [2.6, 16.4, -8.2, 0.85], [-9.4, 15.6, -4.6, 1.1], [-6.0, 15.0, -6.4, 0.85], [-1.6, 16.8, 8.2, 1.05], [-0.4, 14.2, 5.4, 0.9], [-4.0, 19.6, 4.6, 1.1], [0.6, 19.4, -1.4, 1.3], [4.4, 18.2, 2.4, 1.1], [-4.6, 17.6, -1.6, 1.05]];

const WURZELN = [[-2.35, 6.0], [-0.8, 6.0], [-0.2, 7.5], [0.45, 6.5], [1.2, 5.5], [1.95, 5.5], [2.65, 6.5], [3.35, 7.5]];   // Winkel, Länge (a1.py)

// Ebene 1: Ahnenhain. Ring aus 12 Mauerstücken (Trilith, Nische mit Standbild, Bruch), Wurzeltor vorn, hohle Ahneneiche hinten, vier Runenstelen als Deckung
export function ahnenhain(L, offen, r) {
  const c = L.camp, R = c.r, K = kreis(c.x, c.z, offen), teile = [], schatten = [], feuer = [], laub = [], T = (n, w, d, o = {}) => { const [x, z] = K.ort(w, d), q = { n, x, z, rot: K.blick(w) + (o.dreh || 0), s: o.s || 1, y: o.y || 0 }; teile.push(q); return q; };
  const wand = (x0, z0, x1, z1, rad = 0.6) => L.col.addSeg(x0, z0, x1, z1, rad, 'wall');
  { const q = T('AR1_Tor', 0, R + 0.1); for (const s of [-1, 1]) { const [x, z] = K.lokal(q.x, q.z, q.rot, s * 4.4, 0), [u, v] = K.lokal(q.x, q.z, q.rot, s * 5.6, 0.1), [e, f] = K.lokal(q.x, q.z, q.rot, s * 7.0, 0.9); L.col.addCircle(x, z, 1.05, 'wall'); wand(u, v, e, f, 0.9); schatten.push({ x, z, r: 2.4 }); } }
  const FOLGE = r() < 0.5 ? ['Trilith', 'Nische', 'Bruch', 'Trilith', 'Nische', 'Trilith'] : ['Trilith', 'Bruch', 'Nische', 'Trilith', 'Nische', 'Trilith'], ZWEI = r() < 0.5 ? FOLGE : ['Trilith', 'Nische', 'Trilith', 'Bruch', 'Nische', 'Trilith'], tw = 0.4235, w0 = 0.352 + tw / 2;
  for (const s of [-1, 1]) (s < 0 ? FOLGE : ZWEI).forEach((n, i) => {
    const w = s * (w0 + tw * i), q = T('AR1_' + n, w, R); { const [a, b] = K.lokal(q.x, q.z, q.rot, -3.8, 0), [u, v] = K.lokal(q.x, q.z, q.rot, 3.8, 0); wand(a, b, u, v, 0.66); }
    if (n === 'Nische') { const stag = (i + (s > 0 ? 1 : 0)) % 2 === 0, [x, z] = K.lokal(q.x, q.z, q.rot, 0, 0.42); teile.push({ n: stag ? 'StatueStag' : 'StatueFox', x, z, rot: q.rot + (stag ? PI / 2 * -s * 0.62 : 0), s: stag ? 0.86 : 1.06, y: 0.68 }); const [u, v] = K.lokal(q.x, q.z, q.rot, 0, 0.75); L.col.addCircle(u, v, 1.35, 'wall'); }
    if (n === 'Bruch') { const [x, z] = K.lokal(q.x, q.z, q.rot, 0, 0.9); wand(...K.lokal(q.x, q.z, q.rot, -3.1, 0.75), ...K.lokal(q.x, q.z, q.rot, 1.2, 0.55), 0.62); schatten.push({ x, z, r: 2.6, k: 0.5 }); }
    if (i < 5 && i % 2 === 0) { const [x, z] = K.ort(s * (w0 + tw * (i + 0.5)), R - 0.95); teile.push({ n: 'AR1_Girlande', x, z, rot: K.blick(s * (w0 + tw * (i + 0.5))), s: 1, y: 5.35 }); }
  });
  { const q = T('AR1_Ahnenbaum', PI, R + 1.7); L.ahne = { x: q.x, z: q.z, r: 9.5 }; const ort = (a, b) => K.lokal(q.x, q.z, q.rot, a, b); L.col.addCircle(q.x, q.z, 2.75, 'wall'); for (const [a, b, rad] of [[-2.3, 2.6, 0.8], [2.3, 2.6, 0.8], [0, 1.9, 1.5]]) L.col.addCircle(...ort(a, b), rad, 'wall');
    WURZELN.forEach(([w, l], i) => { const c = Math.cos(w), s = Math.sin(w), k = 0.9 * (-1) ** i, p = (e, f) => ort(c * e - s * k * f, -(s * e + c * k * f)), P = [p(2.6, 0.1), p(3.6, 0.25), p(2.4 + l * 0.45, 0.7), p(2.4 + l * 0.72, 0.98)]; for (let j = 0; j < 3; j++) L.col.addSeg(...P[j], ...P[j + 1], [0.62, 0.5, 0.36][j], 'wall'); });
    KRONEN.forEach(([a, h, b, s], i) => { const [x, z] = K.lokal(q.x, q.z, q.rot, a, b); laub.push({ n: 'MH_Oak_mittel', x, y: h, z, s: s * 0.95, rot: i * 2.4 }); }); schatten.push({ x: q.x, z: q.z, r: 6.2, k: 0.8 }); }
  // Deckung: vier Stelen auf zwei Dritteln des Radius
  for (const w of [0.82, -0.82, PI - 0.95, PI + 0.95]) { const q = T('AR1_Stele', w, 12.2, { dreh: 0 }); L.col.addCircle(q.x, q.z, 1.05, 'prop'); schatten.push({ x: q.x, z: q.z, r: 2.6 }); }
  // Feuerschalen: zwei am Baum, zwei an den Seiten, zwei hinter dem Tor
  const schale = (w, d) => { const q = T('AR1_Schale', w, d, { dreh: w * 3 }); L.col.addCircle(q.x, q.z, 1.05, 'prop'); schatten.push({ x: q.x, z: q.z, r: 1.9 }); feuer.push({ x: q.x, z: q.z, y: 1.22, b: 1.15, h: 1.55, funken: 10, hof: 6 }); return q; };
  const F = schale(PI - 0.40, 15.3); schale(PI + 0.40, 15.3); schale(1.62, 16.2); schale(-1.62, 16.2); schale(0.50, 15.9); schale(-0.50, 15.9); L.fire = { x: F.x, z: F.z, hoch: 1.25 };
  { const q = T('AR1_Thron', PI - 0.70, 15.3); L.col.addCircle(q.x, q.z, 1.75, 'prop'); schatten.push({ x: q.x, z: q.z, r: 2.9 }); }
  { const [x, z] = K.ort(PI, 13.6); L.bossChest = { id: 'c_boss', x, z, rot: K.blick(PI) }; L.col.addCircle(x, z, 0.45, 'chest'); }
  L.arenaBau = { nr: 1, x: c.x, z: c.z, rot: K.blick(PI), R, teile, feuer, laub, schatten }; return K;
}
