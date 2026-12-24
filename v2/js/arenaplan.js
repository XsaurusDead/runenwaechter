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
  { const q = T('AR1_Ahnenbaum', PI, R + 1.7); L.ahne = { x: q.x, z: q.z, r: 9.5 }; const ort = (a, b) => K.lokal(q.x, q.z, q.rot, a, b); L.col.addCircle(q.x, q.z, 2.75, 'wall'); for (const [a, b, rad] of [[-2.3, 2.6, 0.8], [2.3, 2.6, 0.8], [0, 1.7, 1.15]]) L.col.addCircle(...ort(a, b), rad, 'wall');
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
  const M = L.mineSeite < 0 ? 4 : 13;   // hier steckt der alte Mineneingang in der Wand (Kollision in layout2.js)
  for (let k = 0; k < 7; k++) for (const i of [k + 1, N - 2 - k]) { if (i === M) { const am = (ang(i) + ang(i + 1)) / 2; T('AR2_Mine', cx + Math.cos(am) * RI, cz + Math.sin(am) * RI, ein(am)); continue; } const am = (ang(i) + ang(i + 1)) / 2, x = cx + Math.cos(am) * RI, z = cz + Math.sin(am) * RI, rot = ein(am), n = F[k]; T('AR2_' + (n[0] === 'G' ? 'Fenster' : n), x, z, rot); if (n[0] === 'G') T('AR2_' + n, x, z, rot);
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

// Ebene 3: Halle der Zwergenkönige. 16 Wandstücke (Rückseite bei r = 19,7), Pfeiler auf den Ecken, Kassettenkuppel mit Kristallkrone, vier tragende Säulen als Deckung.
// A = Mitte, saeulen = Plätze der vier Säulen, seg/kreis_ = Hindernisse anlegen, lamps = Lichter der Grube
export function koenigshalle(A, saeulen, portal, { seg, circle, lamps }) {
  const { x: cx, z: cz } = A, N = 16, RI = 19.7, ec = RI / Math.cos(PI / N), teile = [], feuer = [], schatten = [], T = (n, x, z, rot, o = {}) => { teile.push({ n: 'AR3_' + n, x, z, rot, s: 1, y: 0, ...o }); };
  const ein = (a) => Math.atan2(-Math.cos(a), -Math.sin(a)), O = (a, r) => [cx + Math.cos(a) * r, cz + Math.sin(a) * r], lokal = (x, z, rot, a, b) => [x + a * Math.cos(rot) + b * Math.sin(rot), z - a * Math.sin(rot) + b * Math.cos(rot)];
  const schein = (x, y, z, c, k, R, soft, o = {}) => lamps.push({ x, y, z, c, k, R, soft, hidden: true, ...o }), GOLD = [1.0, 0.66, 0.36], GLUT = [1.0, 0.45, 0.14], TUER = [0.24, 0.95, 0.84];
  const F = ['Ofen', 'Koenig', 'Ader', 'Koenig', 'Ofen', 'Ader', 'Koenig'], wand = (P, ab, r) => { const [x0, z0] = lokal(...P, ab[0], ab[2]), [x1, z1] = lokal(...P, ab[1], ab[2]); seg(x0, z0, x1, z1, r, 'wall'); };
  for (let k = 0; k < N; k++) {
    const a = -PI / 2 + k / N * 2 * PI, [x, z] = O(a, RI), rot = ein(a), P = [x, z, rot], n = k === 0 ? 'Nord' : k === N / 2 ? 'Tor' : F[Math.min(k, N - k) - 1]; T(n, x, z, rot); T('Kuppel', x, z, rot);
    if (n === 'Tor') for (const s of [-1, 1]) { wand(P, [s * 2.55, s * 4.0, 0.35], 0.5); wand([x, z, rot], [s * 2.52, s * 2.52, -0.1], 0.5); wand(P, [s * 2.5, s * 2.5, -1.3], 0.48); wand(P, [s * 2.5, s * 2.5, -2.3], 0.48); wand(P, [s * 2.6, s * 6.4, -2.35], 0.4); }
    else if (n === 'Nord') { for (const s of [-1, 1]) { wand(P, [s * 3.4, s * 4.0, 0.35], 0.5); wand(P, [s * 3.0, s * 3.0, -0.1], 0.5); } wand(P, [-2.8, 2.8, -0.75], 0.45); }
    else { wand(P, [-3.9, 3.9, 0.35], 0.5); if (n === 'Koenig') wand(P, [-0.95, 0.95, 1.0], 0.72); if (n === 'Ofen') wand(P, [-1.05, 1.05, 0.95], 0.95); if (n === 'Ader') wand(P, [-2.6, 2.6, 0.75], 0.5); }
    if (n === 'Ofen') { const [u, v] = O(a, RI - 2.4); schein(u, 1.5, v, GLUT, 4.2, 12, 9); schatten.push({ x: O(a, RI - 1.2)[0], z: O(a, RI - 1.2)[1], r: 2.4, k: 0.45 }); }
    if (n === 'Ader') { const [u, v] = O(a, RI - 2.2); schein(u, 2.5, v, TUER, 2.4, 11, 8); }
    { const b = a + PI / N, [X, Z] = O(b, ec), [p, q] = O(b, ec - 0.8), [u, v] = O(b, ec - 1.9); T('Pfeiler', X, Z, ein(b)); T('Rippe', X, Z, ein(b)); circle(p, q, 0.86, 'wall'); lamps.push({ x: u, y: 4.35, z: v, c: GOLD, k: 1.35, R: 10, soft: 7, crystal: true }); schatten.push({ x: p, z: q, r: 1.7, k: 0.5 }); }
  }
  T('Krone', cx, cz, 0); schein(cx, 5.5, cz, [0.92, 0.90, 0.82], 10, A.r + 9, 190);
  // tragende Säulen: Deckung im Kampf, je zwei Ketten zur Krone
  for (const p of saeulen) { const a = Math.atan2(p.z - cz, p.x - cx), rot = ein(a), l = Math.hypot(p.x - cx, p.z - cz); T('Saeule', p.x, p.z, rot); circle(p.x, p.z, 1.46, 'saeule'); for (const [u, v] of [[1.12, 1.04], [-1.12, 1.04], [1.12, -1.04], [-1.12, -1.04]]) { const [x, z] = lokal(p.x, p.z, rot, u, v); circle(x, z, 0.32, 'saeule'); } schatten.push({ x: p.x, z: p.z, r: 3.1 }); const [u, v] = O(a, l - 2.0); schein(u, 1.4, v, TUER, 1.4, 8, 4.5);
    const r0 = 2.9, r1 = l - 1.0, [mx, mz] = O(a, (r0 + r1) / 2); T('Kette', mx, mz, rot + PI / 2, { y: 9.5, sx: (r1 - r0) / 8 }); }
  // Feuerbecken an Tor, Durchgang und unter den Königen der Mitte; Ambosse neben den Schmelzöfen
  const becken = (x, z, rot) => { T('Becken', x, z, rot); circle(x, z, 0.95, 'ding'); schatten.push({ x, z, r: 1.7 }); feuer.push({ x, z, y: 1.3, b: 1.1, h: 1.6, funken: 10, hof: 5.5 }); schein(x, 2.0, z, [1.0, 0.52, 0.2], 2.4, 10, 6); };
  for (const s of [-1, 1]) { becken(cx + s * 3.1, portal.z + 1.6, 0); becken(cx + s * 3.6, cz + 17.0, 0); for (const g of [-11.25, 11.25]) { const [x, z] = O((s < 0 ? PI : 0) + g / 180 * PI, 17.0); becken(x, z, 0); }
    for (const g of [33.75, 123.75]) { const a = -PI / 2 + s * g / 180 * PI, [x, z] = O(a, 17.1), rot = ein(a) + s * 0.25; T('Amboss', x, z, rot); for (const [u, v, r] of [[0, 0, 0.72], [-0.85, 0.35, 0.45], [1.05, 0.2, 0.42]]) { const [p, q] = lokal(x, z, rot, u, v); circle(p, q, r, 'ding'); } schatten.push({ x, z, r: 1.5, k: 0.5 }); } }
  return { nr: 3, x: cx, z: cz, rot: 0, R: A.r, teile, feuer, laub: [], schatten };
}

// Ebene 4: Sonnentempel in der großen Pyramide. Achteck: Wandflächen auf den vier Seiten 24,4 m vor der Mitte (je drei Stücke zu 7,73 m), vor den vier Ecken Sockel mit
// Götterkolossen (Vorderkante 25,5 m); darüber die Schräge der Pyramide (Höhe 3,9 + (26 − q) / 0,75, darum sind die Wandstücke auf 0,9 gestaucht). Acht Papyrussäulen
// mit Gebälk (Deckung im Kampf), im Norden der Thron unter dem geflügelten Skarabäus, in der Mitte das Medaillon, das nach dem Sieg einbricht.
export const HALLE4 = { r: 23, saeulen: 18 };
export function sonnentempel(L, G, { light, col }) {
  const cx = G.x, cz = G.z, teile = [], feuer = [], schatten = [], F = 0.9, W2 = Math.SQRT1_2, T = (n, x, z, rot, o = {}) => { teile.push({ n: 'AR4_' + n, x: cx + x, z: cz + z, rot, s: 1, y: 0, ...o }); };
  const wand = (a, b, r, tag = 'wand') => col.addSeg(cx + a[0], cz + a[1], cx + b[0], cz + b[1], r, tag), rund = (x, z, r, tag) => col.addCircle(cx + x, cz + z, r, tag);
  const ort = (rot, t, q) => [Math.cos(rot) * t - Math.sin(rot) * q, -Math.sin(rot) * t - Math.cos(rot) * q];   // t entlang der Wand, q Abstand von der Mitte; rot = Blick zur Mitte
  const becken = (x, z, y = 0) => { T('Schale', x, z, x + z, { y }); if (!y) rund(x, z, 0.92, 'feuer'); schatten.push({ x: cx + x, z: cz + z, r: 1.6, yb: y, k: 0.5 }); feuer.push({ x: cx + x, z: cz + z, y: y + 1.32, b: 1.15, h: 1.7, funken: 8, hof: 0.01 }); };
  // Seiten: Norden Thronwand zwischen zwei Nischen, Süden Tor zwischen zwei Wandbildern, Osten und Westen Sandbecken
  const S = [[0, ['Nische', 'Nord', 'Nische']], [PI, ['Wand', 'Tor', 'Wand']], [-PI / 2, ['Wand', 'Sandfall', 'Nische']], [PI / 2, ['Nische', 'Sandfall', 'Wand']]], sand = [];
  for (const [rot, n] of S) {
    n.forEach((k, i) => { const t = (i - 1) * 7.73, [x, z] = ort(rot, t, 24.9); T(k, x, z, rot, { sy: F }); if (k === 'Nische') wand(ort(rot, t - 1.4, 24.15), ort(rot, t + 1.4, 24.15), 0.5); if (k === 'Sandfall') { wand(ort(rot, -1.05, 24.35), ort(rot, 1.05, 24.35), 1.15); sand.push({ rot, q: 23.32 }); schatten.push({ x: cx + ort(rot, 0, 24)[0], z: cz + ort(rot, 0, 24)[1], r: 3, k: 0.5 }); } });
    for (const s of [-1, 1]) { const [x, z] = ort(rot, s * 3.865, 24.9); T('Pilaster', x, z, rot, { sy: F }); rund(...ort(rot, s * 3.865, 24.75), 0.72, 'wand'); if (rot === PI) { wand(ort(rot, s * 2.76, 24.6), ort(rot, s * 11.7, 24.6), 0.5); wand(ort(rot, s * 2.68, 24.6), ort(rot, s * 2.68, 26.2), 0.42); } }
    if (rot !== PI) wand(ort(rot, -11.7, 24.6), ort(rot, 11.7, 24.6), 0.5);
  }
  // Ecken: Sockel, Koloss, Gold; davor zwei Feuerschalen, an den Knicken des Achtecks Obelisken
  [['Anubis', -1, -1], ['Horus', 1, -1], ['Sachmet', 1, 1], ['Thot', -1, 1]].forEach(([kopf, sx, sz]) => {
    const rot = Math.atan2(-sx, -sz), D = (l, d) => { const [x, z] = ort(rot, l, d); return [x, z]; };   // l seitlich, d Abstand von der Mitte
    T('Ecke', ...D(0, 25.5), rot, { sy: F, sx: 1.02 }); for (const n of ['Koloss', kopf]) T(n, ...D(0, 26.55), rot, { s: 0.88, y: 0.03 }); for (const s of [-1, 1]) T('Schatz', ...D(s * 4.55, 28.0), rot + s * 0.5 + (s > 0 ? PI : 0), { y: 1.25, s: 0.92 });
    wand(D(-9.2, 26), D(9.2, 26), 0.5); for (const s of [-1, 1]) becken(...D(s * 4.5, 24.3)); { const [x, z] = D(0, 23.6); light(cx + x, 2.6, cz + z, 'fire', 1.0, { pyr: 'gross', glanz: 0 }); }
    for (const [x, z] of [[sx * 23.15, sz * 11.0], [sx * 11.0, sz * 23.15]]) { T('Obelisk', x, z, 0); rund(x, z, 0.98, 'saeule'); schatten.push({ x: cx + x, z: cz + z, r: 1.7 }); }
    const h = 1 / Math.hypot(26 * Math.SQRT2, 34.667), a = [-26 * h * sx, 34.667 * h, -26 * h * sz], k = a[1] * W2, m = Math.hypot(a[0], a[2]); T('Grat', sx * 25.0, sz * 25.0, 0, { y: 5.2, sx: 1.42, achsen: [a, [-a[1] * sx * W2, -m, -a[1] * sz * W2]] });
  });
  // Säulenkranz mit Gebälk und Ampeln
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * PI / 4, b = i * PI / 4, x = Math.cos(a) * HALLE4.saeulen, z = Math.sin(a) * HALLE4.saeulen, q = HALLE4.saeulen * Math.cos(PI / 8), rot = Math.atan2(-Math.cos(a), -Math.sin(a)), rb = Math.atan2(-Math.cos(b), -Math.sin(b));
    T('Saeule', x, z, rot); rund(x, z, 1.5, 'saeule'); L.pillars.push({ x: cx + x, z: cz + z, r: 1.3, h: 12, pyr: 'gross' }); schatten.push({ x: cx + x, z: cz + z, r: 2.7 }); T('Gebaelk', Math.cos(b) * q, Math.sin(b) * q, rb);
    for (const t of i === 6 ? [-4.2, 4.2] : [-3.4, 0, 3.4]) { const [u, v] = ort(rb, t, q); T('Ampel', u, v, rb, { y: 11.02 + (t ? 0 : -0.0), s: 1 }); } }
  // Thron, Kobras, Skarabäus über dem Thron; Sonnenbarke schwebt in der Mitte
  T('Thron', 0, -24.6, 0); wand([-3.5, -21.3], [3.5, -21.3], 1.8); wand([-4.0, -23.4], [4.0, -23.4], 1.2); T('Skarabaeus', 0, -24.46, 0, { y: -0.33 }); L.throne = { x: cx, z: cz - 23 };
  for (const s of [-1, 1]) { T('Kobra', s * 6.35, -21.7, 0); rund(s * 6.35, -21.7, 0.98, 'saeule'); schatten.push({ x: cx + s * 6.35, z: cz - 21.7, r: 1.8 }); becken(s * 9.9, -20.9); becken(s * 4.1, 21.5); becken(s * 21.2, 5.0); becken(s * 21.2, -5.0); }
  for (const [x, z] of [[-9.9, -20.9], [9.9, -20.9], [-4.1, 21.5], [4.1, 21.5], [-21, 0], [21, 0]]) light(cx + x, 2.6, cz + z, 'fire', 0.9, { pyr: 'gross', glanz: 0 });
  L.bossChest = { id: 'c_boss', x: cx - 4.3, z: cz - 17.9, rot: 0.35 }; col.addCircle(L.bossChest.x, L.bossChest.z, 0.55, 'chest');
  L.arenaBau = { nr: 4, x: cx, z: cz, rot: 0, R: HALLE4.r, loch: true, teile, feuer, laub: [], schatten, barke: { x: cx, z: cz, y: 11.2 }, sand };
}

// ---- Ebene 5: Krone der Drachen. Runde Plattform (Halbmesser 30) über dem Lavasee: gezinnte Brüstung mit Glutkugeln, Hörnertor im Süden, im Norden ein riesiger
// Drachenschädel, aus dessen Rachen Lava strömt. Zehn Krallen greifen von außen um die Plattform, dazwischen Ketten mit Feuerkörben, Wächterdrachen und Feuerpylone,
// dahinter die Bögen eines zerborstenen Kolosseums. Winkel in Grad ab Süden (x = sin, z = cos); L.cover dient dem Kampf als Deckung, L.pools brennt
export function drachenkrone(L, R) {
  const col = L.col, teile = [], feuer = [], schatten = [], GR = PI / 180, ort = (w, d) => [Math.sin(w * GR) * d, Math.cos(w * GR) * d], T = (n, w, d, o = {}) => { const [x, z] = ort(w, d); teile.push({ n: 'AR5_' + n, x, z, rot: (w + 180) * GR, s: 1, y: 0, ...o }); return [x, z]; };
  for (let k = 0; k < 24; k++) T(k === 0 ? 'Tor' : k === 12 ? 'Schwelle' : 'Rand', k * 15, R + 0.45);
  // Feuerschalen am Fuß der Krallen, Reißzähne als Deckung, Lavabecken dazwischen
  for (let w = 15; w < 360; w += 30) { const [x, z] = T('Schale', w, 28.3); col.addCircle(x, z, 0.96, 'feuer'); schatten.push({ x, z, r: 1.5, k: 0.5 }); feuer.push({ x, z, y: 1.38, b: 1.35, h: 2.5, funken: 9 }); }
  L.cover = []; for (const w of [45, 90, 135, 225, 270, 315]) { const [x, z] = T('Zahn', w, 18.5); L.cover.push({ x, z, r: 1.62, h: 5.3, seed: w * 7919 }); col.addCircle(x, z, 1.7, 'saeule'); schatten.push({ x, z, r: 2.7 }); }
  L.pools = [22.5, 67.5, 112.5, 247.5, 292.5, 337.5].map(w => { const [x, z] = T('Becken', w, 20.8); return { x, z, r: 2.0 }; });
  // Außen: Krallen, Ketten mit Körben, Drachenstatuen, Pylone, Arkaden, Schädel
  for (const s of [-1, 1]) {
    for (const w of [15, 45, 75, 105, 135]) T('Kralle', s * w, 35); for (const w of [60, 90, 120]) T('Kette', s * w, 32.9);
    for (const w of [60, 120]) { const [x, z] = T('Korb', s * w, 32.9, { y: 9.05 }); feuer.push({ x, z, y: 5.0, b: 0.95, h: 1.7, funken: 5 }); }
    for (const w of [30, 150]) T('Waechter', s * w, 34.6); { const [x, z] = T('Pylon', s * 90, 34.6); feuer.push({ x, z, y: 5.15, b: 3.0, h: 5.2, funken: 16 }); }
    [30, 62, 112, 151].forEach((w, i) => T((i + (s < 0)) % 2 ? 'Rang2' : 'Rang1', s * w, 46.5));
  }
  T('Schaedel', 180, 32.9, { s: 1.6 });
  // Kleinkram am Fuß der Brüstung (GT-Bausteine der Welt): [Name, x, z, Drehung, Größe]
  L.arenaDeko = [['Schaedel', 7.5, 0.6, 1.1], ['Klinge', 24, 2, 0.95], ['Helm', 27, 0.4, 0.9], ['Splitter', 36, 1, 0.9], ['Schild', 53, 0, 0.9], ['Truemmer', 65, 2, 0.8], ['Schaedel', 82, 4, 1.0], ['Splitter', 97, 2.2, 0.8], ['Klinge', 118, 5, 1], ['Urne', 128, 0, 0.9], ['Truemmer', 146, 1, 0.9], ['Helm', 156, 3, 0.9], ['Schaedel', 206, 1, 1.0], ['Splitter', 217, 5, 0.9], ['Truemmer', 232, 2, 0.75], ['Klinge', 244, 0.7, 1], ['Schaedel', 262, 2, 1.15], ['Urne', 276, 0, 0.95], ['Helm', 293, 5, 0.9], ['Schild', 307, 0, 0.9], ['Splitter', 322, 3, 0.8], ['Truemmer', 337, 1, 0.8], ['Schaedel', 351, 5.4, 1.0]].map(([n, w, rot, s]) => { const [x, z] = ort(w, 29.1); if (n === 'Schild' || n === 'Urne') col.addCircle(x, z, 0.34, 'deko'); return [n, x, z, n === 'Schild' || n === 'Klinge' ? (w + 180) * GR : rot, s]; });
  L.exit = { x: 0, z: -26.4 }; L.bossChest = { id: 'l3boss', x: -4.4, z: -25.6, rot: 0.32 }; col.addCircle(L.bossChest.x, L.bossChest.z, 0.55, 'chest'); schatten.push({ x: L.bossChest.x, z: L.bossChest.z, r: 1.1 });
  L.arenaBau = { nr: 5, x: 0, z: 0, rot: 0, R, teile, feuer, laub: [], schatten };
}
