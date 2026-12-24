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

// Ebene 2: Winterhof. Vor der Ringmauer (18 Ecken) läuft eine Schaufassade aus Glasfenstern, Ritternischen und Eisfällen, dazwischen Strebepfeiler mit Laternen;
// vier hohe Säulen mit Eiskronen als Deckung, Laternenketten bis zur Mauer, im Norden der Thron vor einem Fächer aus Eis
export function winterhof(L, light, r) {
  const C = L.castle, { x: cx, z: cz } = C, N = 18, teile = [], schatten = [], feuer = [], RI = 22.2, ec = RI / Math.cos(PI / N), ang = (i) => i / N * 2 * PI + PI / 2, P = (i, d) => [cx + Math.cos(ang(i)) * d, cz + Math.sin(ang(i)) * d], ein = (a) => Math.atan2(-Math.cos(a), -Math.sin(a));
  const T = (n, x, z, rot, o = {}) => { teile.push({ n, x, z, rot, s: 1, y: 0, ...o }); };
  // Fassade: zwei Folgen vom Tor zum Thron, links und rechts gleich
  const F = r() < 0.5 ? ['Glas1', 'Ritter', 'Glas2', 'Eisfall', 'Glas1', 'Ritter', 'Glas2'] : ['Glas2', 'Eisfall', 'Glas1', 'Ritter', 'Glas2', 'Eisfall', 'Glas1'];
  for (let k = 0; k < 7; k++) for (const i of [k + 1, N - 2 - k]) { const am = (ang(i) + ang(i + 1)) / 2, x = cx + Math.cos(am) * RI, z = cz + Math.sin(am) * RI, rot = ein(am), n = F[k]; T('AR2_' + (n[0] === 'G' ? 'Fenster' : n), x, z, rot); if (n[0] === 'G') T('AR2_' + n, x, z, rot);
    const q = (RI - 0.56) / Math.cos(PI / N), [x0, z0] = P(i, q), [x1, z1] = P(i + 1, q); L.col.addSeg(x0, z0, x1, z1, 0.56, 'wall'); if (n === 'Eisfall') L.col.addCircle(cx + Math.cos(am) * (RI - 0.4), cz + Math.sin(am) * (RI - 0.4), 1.3, 'wall'); if (n === 'Eisfall') light(cx + Math.cos(am) * (RI - 1.9), C.h + 2.4, cz + Math.sin(am) * (RI - 1.9), 'torch', 0.7, { abs: 1, nurSchein: 1 }); }
  for (let i = 1; i < N; i++) { if (i === N / 2) continue; const a = ang(i), [x, z] = P(i, ec), [u, v] = P(i, ec - 0.72), [p, q] = P(i, ec - 1.75); T('AR2_Strebe', x, z, ein(a)); L.col.addCircle(u, v, 0.78, 'wall'); light(p, C.h + 3.75, q, 'lamp', 0.75, { abs: 1 }); }
  for (const sd of [-1, 1]) { const x = cx + sd * 5.3, z = C.gate.z - 1.0; T('AR2_Strebe', x, z, PI); L.col.addCircle(x, z - 0.72, 0.78, 'wall'); light(x, C.h + 3.75, z - 1.75, 'lamp', 0.75, { abs: 1 }); }   // am Torbau
  for (const i of [2, 7, N - 7, N - 2]) { const [x, z] = P(i, 20.95); T('AR2_Kristall', x, z, ein(ang(i)) + 0.3 * (i % 2 ? 1 : -1), { s: 0.62 }); L.col.addCircle(x, z, 0.95, 'wall'); schatten.push({ x, z, r: 1.7, k: 0.5 }); }
  // Säulen mit blauem Feuer, Ketten zu den drei nächsten Pfeilern
  C.pillars = [];
  for (const a of [50, 130, 230, 310].map(g => g / 180 * PI)) { const x = cx + Math.cos(a) * 13, z = cz + Math.sin(a) * 13; C.pillars.push({ x, z }); T('AR2_Saeule', x, z, ein(a)); L.col.addCircle(x, z, 1.28, 'saeule'); schatten.push({ x, z, r: 2.9 }); feuer.push({ x, z, y: 6.45, b: 1.5, h: 2.1, funken: 8, ton: [0.28, 1.0, 3.4], hof: 7, farbe: 0x58c8ff }); light(x, C.h + 7.6, z, 'torch', 1.2, { abs: 1 });
    for (const d of [-PI / 9, 0, PI / 9]) { const b = a + d, X = cx + Math.cos(b) * (ec - 1.0), Z = cz + Math.sin(b) * (ec - 1.0), l = Math.hypot(X - x, Z - z), ux = (X - x) / l, uz = (Z - z) / l, x0 = x + ux * 1.15, z0 = z + uz * 1.15, w = l - 1.15; T('AR2_Kette', (x0 + X) / 2, (z0 + Z) / 2, Math.atan2(-uz, ux), { y: 6.42, sx: w / 9 }); } }
  // Feuerbecken geben dem Hof Wärme
  for (const sd of [-1, 1]) for (const [dx, dz] of [[18.7, 5.6], [18.7, -5.0], [10.4, -16.2], [7.6, 18.2]]) { const x = cx + sd * dx, z = cz + dz; T('AR2_Becken', x, z, dx); L.col.addCircle(x, z, 0.92, 'lantern'); schatten.push({ x, z, r: 1.7 }); feuer.push({ x, z, y: 1.3, b: 1.05, h: 1.5, funken: 10, hof: 5.5 }); }
  // Thron
  { const z = cz - 21.9; T('AR2_Thron', cx, z, 0); L.col.addCircle(cx, z, 4.72, 'wall'); for (const s of [-1, 1]) L.col.addCircle(cx + s * 4.2, z + 1.1, 0.9, 'wall'); light(cx, C.h + 6.2, z + 3.2, 'rune', 1.0, { abs: 1, nurSchein: 1 }); }
  L.bossChest = { id: 'c_boss', x: cx - 6.0, z: cz - 17.6, rot: 0.5 }; L.col.addCircle(L.bossChest.x, L.bossChest.z, 0.5, 'chest');
  L.arenaBau = { nr: 2, x: cx, z: cz, rot: 0, R: C.r, teile, feuer, laub: [], schatten };
}
