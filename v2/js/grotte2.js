// Eisgrotten der Ebene 2: ein Rundweg tief unter den Bergen, zusammengesteckt aus dem Höhlenkit (assets/stage2_neu, RK_Hoehlen…). Reine Daten: gleicher Seed = gleiche Höhle.
// Alles liegt in einem eigenen Koordinatensystem: x quer zum Berg, z = 0 am Talrand (+z zum Tal, −z in den Berg), Höhe relativ zum Boden vor den Eingängen (y0).
// Zwei Eingänge → Rampen → Zapfenhalle, Lager der Forscher, Bilderkammer (−8 m) → Kristalldom mit dem Mammut im Eis, Grottensee, Geodenkammer (−12 m)
// → Siegelhalle und Schatzkammer (−16 m). Die Wände des Kits sieht man nur von innen: Alles muss unter dem Berg liegen.
const PI = Math.PI, O = PI / 2, hyp = Math.hypot, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const HALB = 1.9;   // so weit läuft man neben der Gangmitte
// Gang (lang L), Rampe (hoch = Höhe oben, bei +z), Kurve, Kammer, Halle (s = Größe). aus: Blickrichtungen (Winkel um y, 0 = +z), in denen ein Tor offen ist
const TEILE = [
  { art: 'gang', x: -40, z: 3.5, L: 4, y: 0, n: null, vorn: 5.5 }, { art: 'rampe', x: -40, z: -3, rot: 0, y: 0 }, { art: 'gang', x: -40, z: -12, L: 8, y: -4 }, { art: 'kurve', x: -40, z: -22, rot: 0, y: -4 }, { art: 'rampe', x: -29, z: -22, rot: -O, y: -4 },
  { art: 'halle', k: 'zapfen', x: -12.5, z: -22, y: -8, s: 1, aus: [-O, O, PI], zu: [0] },
  { art: 'gang', x: 3.5625, z: -22, rot: O, L: 9.125, y: -8 }, { art: 'gang', x: 12.6875, z: -22, rot: O, L: 9.125, y: -8 },
  { art: 'kammer', k: 'lager', x: 24.25, z: -22, rot: PI, y: -8, aus: [-O, O, PI], zu: [] }, { art: 'kammer', k: 'bilder', x: 38.25, z: -22, rot: 0, y: -8, aus: [-O, O, 0], zu: [] },
  { art: 'rampe', x: -12.5, z: -38.5, rot: 0, y: -8 }, { art: 'rampe', x: 24.25, z: -34, rot: 0, y: -8 }, { art: 'gang', x: 24.25, z: -44.125, L: 10.25, y: -12 },
  { art: 'halle', k: 'dom', x: -12.5, z: -60.75, y: -12, s: 1.5, aus: [0, O, -O], zu: [PI] }, { art: 'gang', x: 8.75, z: -60.75, rot: O, L: 8, y: -12 },
  { art: 'halle', k: 'see', x: 24.25, z: -60.75, y: -12, s: 1, aus: [0, O, -O], zu: [PI] }, { art: 'kammer', k: 'geoden', x: -36.75, z: -60.75, rot: 0, y: -12, aus: [O], zu: [0, -O] },
  { art: 'rampe', x: 40.75, z: -60.75, rot: -O, y: -12 }, { art: 'halle', k: 'siegel', x: 63, z: -60.75, y: -16, s: 1.5, aus: [0, O, -O], zu: [PI] },
  { art: 'gang', x: 84.25, z: -60.75, rot: O, L: 8, y: -16 }, { art: 'kammer', k: 'schatz', x: 95.25, z: -60.75, rot: 0, y: -16, aus: [-O], zu: [0, O] },
  { art: 'rampe', x: 63, z: -38.5, rot: 0, y: -12 }, { art: 'gang', x: 63, z: -30.75, L: 5.5, y: -12 }, { art: 'kurve', x: 63, z: -22, rot: PI, y: -12 }, { art: 'rampe', x: 51.125, z: -22, rot: -O, y: -8, L: 11.75 },
  { art: 'rampe', x: 38.25, z: -10, rot: 0, y: -4 }, { art: 'rampe', x: 38.25, z: 0, rot: 0, y: 0 }, { art: 'gang', x: 38.25, z: 6.5, L: 4, y: 0, n: null, vorn: 8.5 },
];
const rampeY = (s) => -4 * (0.65 * s + 0.35 * s * s * (3 - 2 * s));
// Fugen: wo zwei Bausteine aneinanderstoßen. w zeigt aus dem Teil hinaus, rampe: 1 = ins Teil hinein geht es hinauf, -1 = hinab, gross = Tor einer großen Halle, k = Größe
export function fugen(teile) {
  const F = new Map(), dazu = (x, z, y, w, rampe = 0, L = 10, gross = false, k = 1) => { const n = Math.round(x * 2) + ',' + Math.round(z * 2), f = F.get(n), q = { rampe, L, gross }; if (!f) F.set(n, { x, z, y, w, k, innen: q, aussen: { rampe: 0, L: 10, gross: false } }); else f.aussen = q; };
  for (const t of teile) { if (t.n === null) continue; const rot = t.rot || 0, c = Math.cos(rot), s = Math.sin(rot);
    if (t.art === 'gang') for (const v of [1, -1]) dazu(t.x + v * s * t.L / 2, t.z + v * c * t.L / 2, t.y, v > 0 ? rot : rot + PI);
    else if (t.art === 'rampe') { const L = t.L || 10; dazu(t.x + s * L / 2, t.z + c * L / 2, t.y, rot, -1, L); dazu(t.x - s * L / 2, t.z - c * L / 2, t.y - 4, rot + PI, 1, L); }
    else if (t.art === 'kurve') { dazu(t.x + 6 * s, t.z + 6 * c, t.y, rot); dazu(t.x + 6 * c, t.z - 6 * s, t.y, rot + O); }
    else { const g = t.s || 1, tor = t.art === 'halle' ? 11.5 * g : 7; for (const w of t.aus) dazu(t.x + Math.sin(w) * tor, t.z + Math.cos(w) * tor, t.y, w, 0, 10, g > 1); for (const w of t.zu) dazu(t.x + Math.sin(w) * tor, t.z + Math.cos(w) * tor, t.y, w, 0, 10, false, g); } }
  return [...F.values()];
}
// Manschette um eine Fuge: liegt überall ein paar Zentimeter hinter Wand, Decke und Boden und schließt die Schlitze, durch die man sonst ins Leere sieht.
// Gibt zwei Bahnen aus Reihen von Punkten [x, y, z] in der Karte der Höhle: Bogen und Schwelle; profil = Bogen des Gangs (Fuß bis Fuß)
export function manschette(f, profil) {
  const c = Math.cos(f.w), s = Math.sin(f.w), hoch = (d) => { const q = d < 0 ? f.innen : f.aussen; return f.y - q.rampe * rampeY(Math.abs(d) / q.L); }, reihe = (d, R) => { const h = hoch(d * f.k); return R.map(([a, b]) => [f.x + (a * c + d * s) * f.k, h + b * f.k, f.z + (d * c - a * s) * f.k]); };
  const bahn = (M) => [...(f.innen.gross ? [] : M.map(([d, o]) => [-d, o])), [0, 0.06], ...(f.aussen.gross ? [] : [...M].reverse())].map(([d, o]) => { const p = profil.map(([a, b]) => [a * (1 + o / 2.31), b * (1 + o / 3.96)]); return reihe(d, [[p[0][0], -0.12], ...p, [p.at(-1)[0], -0.12]]); });
  return [bahn([[1.0, 0.45], [0.5, 0.08]]), [[-1.9, -0.4], [-1.6, -0.005], [-0.8, -0.005], [0, -0.005], [0.8, -0.005], [1.6, -0.005], [1.9, -0.4]].map(([d, y]) => reihe(d, Array.from({ length: 9 }, (_, i) => [(i / 4 - 1) * 2.42, y])))];
}
// Abstand eines Punktes (Raum des Teils) zur begehbaren Fläche, negativ = drin
const kasten = (x, z, a, b) => { const p = Math.abs(x) - a, q = Math.abs(z) - b; return hyp(Math.max(p, 0), Math.max(q, 0)) + Math.min(Math.max(p, q), 0); };
function abstand(t, x, z) {
  const c = t.c, s = t.sn, dx = x - t.x, dz = z - t.z, a = dx * c - dz * s, b = dx * s + dz * c;   // Karte der Höhle → Teil
  if (t.art === 'gang' || t.art === 'rampe') return kasten(a, b, HALB, (t.L ?? 10) / 2 + 0.05);
  if (t.art === 'kurve') { const u = 6 - a, v = 6 - b, r = hyp(u, v); return u >= -0.05 && v >= -0.05 ? Math.abs(r - 6) - HALB : 9; }
  const R = t.art === 'halle' ? 9 * t.s : 4.8, T = t.art === 'halle' ? 11.5 * t.s : 7; let d = hyp(dx, dz) - R;
  for (const w of t.aus) { const p = dx * Math.cos(w) - dz * Math.sin(w), q = dx * Math.sin(w) + dz * Math.cos(w); d = Math.min(d, kasten(p, q - T / 2, HALB, T / 2 + 0.05)); }
  return d;
}
function bodenIn(t, x, z) { if (t.art !== 'rampe') return t.y; const b = (x - t.x) * t.sn + (z - t.z) * t.c, L = t.L ?? 10; return t.y + rampeY(Math.max(0, Math.min(1, 0.5 - b / L))); }

// winkel: Richtung der Höhle vom Tal aus, R: Abstand von z = 0 zur Talmitte. plan (hoehlenplan.js): eigene Teile und Eingänge für andere Ebenen
export function planeGrotte({ winkel, R, r, plan = null }) {
  const X = Math.cos(winkel) * R, Z = Math.sin(winkel) * R, rot = Math.atan2(-Math.cos(winkel), -Math.sin(winkel)), c = Math.cos(rot), s = Math.sin(rot);
  const T = (plan?.teile || TEILE).map(t => { const q = { rot: 0, ...t }; q.c = Math.cos(q.rot); q.sn = Math.sin(q.rot); q.um = t.art === 'halle' ? 11.5 * t.s + 1 : t.art === 'kammer' ? 8 : 9; return q; });
  const G = { x: X, z: Z, rot, y0: 0, teile: T, toW: (x, z) => [X + x * c + z * s, Z - x * s + z * c], toL: (x, z) => { const dx = x - X, dz = z - Z; return [dx * c - dz * s, dx * s + dz * c]; } };
  const [x0, x1, z0, z1] = plan ? G.rand = [Math.min(...T.map(t => t.x - t.um)) - 3, Math.max(...T.map(t => t.x + t.um)) + 3, Math.min(...T.map(t => t.z - t.um)) - 3, 13] : [-48, 104, -82, 13];
  let letztX = NaN, letztZ = NaN, letztD = 9, letztT = null;
  const suche = (x, z) => { if (x === letztX && z === letztZ) return letztD; const dx = x - X, dz = z - Z, a = dx * c - dz * s, b = dx * s + dz * c; letztX = x; letztZ = z; letztD = 9; letztT = null; if (a < x0 || a > x1 || b > z1 || b < z0) return 9; for (const t of T) { if (Math.abs(a - t.x) > t.um || Math.abs(b - t.z) > t.um) continue; const d = abstand(t, a, b); if (d < letztD) { letztD = d; letztT = t; } } return letztD; };
  G.abstand = suche; G.drin = (x, z, m = 0) => suche(x, z) < m; G.teil = (x, z) => { suche(x, z); return letztT; };
  // Boden der Höhle (Weltkoordinaten) oder null, wenn dort keine ist
  G.boden = (x, z) => { const d = suche(x, z); if (d > 2.6) return null; const t = letztT; if (d > 0.6 && t.n === null) return null; const [a, b] = G.toL(x, z); return G.y0 + bodenIn(t, a, b); };
  // Decke über dem Boden: im Gang 3,6 m, in Hallen nach der Kuppel
  G.decke = (x, z) => { const d = suche(x, z); if (d > 2.6) return Infinity; const t = letztT, [a, b] = G.toL(x, z), y = G.y0 + bodenIn(t, a, b); if (t.art !== 'halle' && t.art !== 'kammer') return y + 3.7; const k = t.s || 1, h = t.art === 'halle' ? 9 * k : 5.6, q = hyp(a - t.x, b - t.z) / (t.art === 'halle' ? 11.2 * k : 6.3); return y + Math.max(3.7, h * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, q), 2.4)), 0.78) - 0.4); };
  // 0 = Tageslicht, 1 = tief unten
  G.tiefe = (x, z) => { const y = suche(x, z) < 2.6 ? bodenIn(letztT, ...G.toL(x, z)) : 0; return sm(-0.8, -6.6, y); };
  G.ein = plan?.ein || [[-40, 5], [38.25, 8]]; G.eingaenge = G.ein.map(([x, z], i) => { const [wx, wz] = G.toW(x, z); return { i, x: wx, z: wz, rot, toW: (a, b) => G.toW(x + a, z + b), toL: (a, b) => { const q = G.toL(a, b); return [q[0] - x, q[1] - z]; } }; });
  // Gelände über der Höhle: Der Berg reicht überall über die Decke, vor den Eingängen bleibt es eben
  G.dach = (x, z, h) => { for (const e of G.eingaenge) { const dx = x - e.x, dz = z - e.z; if (dx * dx + dz * dz > 1600) continue; const [a, b] = e.toL(x, z), k = sm(-1.9, -4.0, b) * sm(-36, -24, b) * sm(13.5, 8.2, Math.abs(a)); if (k > 0) { const z0 = G.y0 + 7.4 + Math.max(0, -b - 4) * 0.25; if (h < z0) h += (z0 - h) * k; } } return h; };
  G.halle = (k) => { const t = T.find(q => q.k === k), [x, z] = G.toW(t.x, t.z); return { x, z, y: G.y0 + t.y, s: t.s || 1, lx: t.x, lz: t.z }; };
  G.wurf = r; return G;
}

// Wände als Strecken: Umriss der begehbaren Fläche (Marching Squares), zu langen Stücken zusammengefasst
export function grottenWaende(G, col) {
  const C = 0.8, [x0, xb, z0, zb] = G.rand || [-48, 104, -80, 10], nx = Math.ceil((xb - x0) / C), nz = Math.ceil((zb - z0) / C), F = new Float32Array((nx + 1) * (nz + 1)), at = (i, j) => F[j * (nx + 1) + i], f = (x, z) => { let d = 9; for (const t of G.teile) if (Math.abs(x - t.x) <= t.um && Math.abs(z - t.z) <= t.um) d = Math.min(d, abstand(t, x, z)); return d; };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) F[j * (nx + 1) + i] = f(x0 + i * C, z0 + j * C) - 0.30;   // die Strecken sind 0,3 m dick
  const K = new Map(), key = (p) => Math.round(p[0] * 200) + ',' + Math.round(p[1] * 200), S = [], add = (p, q) => { if (hyp(p[0] - q[0], p[1] - q[1]) < 1e-4) return; const n = S.length; S.push([p, q, false]); for (const e of [p, q]) { const k = key(e); if (!K.has(k)) K.set(k, []); K.get(k).push(n); } };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const v = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], P = [[0, 0], [1, 0], [1, 1], [0, 1]], E = []; for (let e = 0; e < 4; e++) { const a = v[e], b = v[(e + 1) % 4]; if (a < 0 === b < 0) continue; const t = a / (a - b), p = P[e], q = P[(e + 1) % 4]; E.push([x0 + (i + p[0] + (q[0] - p[0]) * t) * C, z0 + (j + p[1] + (q[1] - p[1]) * t) * C]); }
    if (E.length === 2) add(E[0], E[1]); else if (E.length === 4) { add(E[0], E[1]); add(E[2], E[3]); }
  }
  // Ketten bilden und begradigen (Douglas-Peucker, 6 cm)
  const n0 = col.all.length, dp = (Q, a, b, aus) => { let m = 0, w = -1; const [ax, az] = Q[a], [bx, bz] = Q[b], l = hyp(bx - ax, bz - az) || 1e-9; for (let i = a + 1; i < b; i++) { const d = Math.abs((Q[i][0] - ax) * (bz - az) - (Q[i][1] - az) * (bx - ax)) / l; if (d > m) { m = d; w = i; } } if (m > 0.06) { dp(Q, a, w, aus); aus.push(Q[w]); dp(Q, w, b, aus); } };
  for (let i = 0; i < S.length; i++) {
    if (S[i][2]) continue; S[i][2] = true; const Q = [S[i][0], S[i][1]]; for (const vorn of [false, true]) for (;;) { const e = vorn ? Q[0] : Q[Q.length - 1], n = K.get(key(e)).find(q => !S[q][2]); if (n === undefined) break; S[n][2] = true; const p = key(S[n][0]) === key(e) ? S[n][1] : S[n][0]; vorn ? Q.unshift(p) : Q.push(p); }
    const stuecke = Math.max(1, Math.ceil(Q.length / 40)); for (let k = 0; k < stuecke; k++) { const a = Math.floor(k * (Q.length - 1) / stuecke), b = Math.floor((k + 1) * (Q.length - 1) / stuecke), aus = [Q[a]]; dp(Q, a, b, aus); aus.push(Q[b]); for (let m = 0; m + 1 < aus.length; m++) { const vorn = G.ein.reduce((e, q) => Math.abs(q[0] - aus[m][0]) < Math.abs(e[0] - aus[m][0]) ? q : e)[1] + 0.6; if (aus[m][1] > vorn && aus[m + 1][1] > vorn) continue; const c = col.addSeg(...G.toW(...aus[m]), ...G.toW(...aus[m + 1]), 0.3, 'hoehle'); c.genau = true; } }   // vor den Eingängen bleibt es offen
  }
  return col.all.length - n0;
}

// Einrichtung. K = { L, col, chest, camp } aus layout2.js. Die Stücke kommen in G.statics (eigene Netze in grottenbau.js), Höhen absolut
export function richteGrotteEin(G, { L, col, chest, camp }) {
  const S = G.statics = [], q = G.wurf, qr = (a, b) => a + q() * (b - a), klein = G.klein = [], deckeP = [];
  const stelle = (n, x, z, y, rot = 0, s = 1, cr = 0, p = {}) => { const [a, b] = G.toW(x, z); S.push({ n, x: a, z: b, y: G.y0 + y, rot: G.rot + rot, s, ...p }); if (cr) { const c = col.addCircle(a, b, cr, p.tag || 'ding'); c.genau = true; } if (p.seg) { const d = Math.cos(rot) * p.seg[0], e = Math.sin(rot) * p.seg[0], c = col.addSeg(...G.toW(x - d, z + e), ...G.toW(x + d, z - e), p.seg[1], 'ding'); c.genau = true; } };
  const licht = (x, z, y, c, k, p = {}) => { const [a, b] = G.toW(x, z); L.lights.push({ x: a, z: b, y: G.y0 + y, c, k, abs: true, tief: 1, ...p }); };
  const CY = 0x7ce4ff, VI = 0xc08cff, FL = 0x58b4ff;
  // Bausteine des Kits
  const ende = (x, z, y, w, s = 1) => stelle('RK_Hoehlenende', x, z, y, w + PI, s);   // w: Richtung nach außen
  let nr = 0; G.ringe = [];   // Hallentore, die größer sind als der Gang dahinter: Ring aus Eis dazwischen
  for (const t of G.teile) {
    nr++; if (t.n === null) continue; const s = t.s || 1;
    if (t.art === 'gang') { stelle('RK_Hoehlengang', t.x, t.z, t.y + 0.012, t.rot + (nr % 2 ? PI : 0), 1, 0, { sz: t.L / 8 }); const g = nr % 3 === 0 ? VI : CY; licht(t.x, t.z, t.y + 2.0, g, 0.8, { nurSchein: 1 }); }
    else if (t.art === 'rampe') { stelle('RK_Hoehlenrampe', t.x, t.z, t.y, t.rot, 1, 0, { sz: (t.L || 10) / 10 }); licht(t.x, t.z, t.y + 0.2, CY, 0.9, { nurSchein: 1 }); }
    else if (t.art === 'kurve') { stelle('RK_Hoehlenkurve', t.x, t.z, t.y, t.rot, 1); const c = Math.cos(t.rot), d = Math.sin(t.rot); licht(t.x + 1.4 * c + 1.4 * d, t.z - 1.4 * d + 1.4 * c, t.y + 1.4, CY, 0.9, { nurSchein: 1 }); }
    else {
      const halle = t.art === 'halle', tor = halle ? 11.5 * s : 7; stelle(halle ? 'RK_Hoehlenhalle' : 'RK_Hoehlenkammer', t.x, t.z, t.y, t.rot, s); for (const w of t.zu) ende(t.x + Math.sin(w) * tor, t.z + Math.cos(w) * tor, t.y, w, s);
      if (halle) { licht(t.x, t.z, t.y + 6.2 * s, CY, 1.5 * s); [45, 135, 225, 315].forEach((g, i) => { const u = (g + 6 * (i % 2 ? -1 : 1)) * PI / 180, x = Math.sin(u) * 7 * s, z = Math.cos(u) * 7 * s, [a, b] = G.toW(t.x + x, t.z + z), c = col.addCircle(a, b, 1.2 * s, 'saeule'); c.genau = true; licht(t.x + x * 1.22 + Math.cos(u) * 1.3 * s, t.z + z * 1.22 - Math.sin(u) * 1.3 * s, t.y + 1.3 * s, i % 2 ? VI : CY, 1.0); }); if (s > 1) for (const w of t.aus) G.ringe.push({ x: t.x + Math.sin(w) * tor, z: t.z + Math.cos(w) * tor, y: t.y, w, s }); }
      else { const c = Math.cos(t.rot), d = Math.sin(t.rot); for (const [x, z, f] of [[3.6, -3.3, CY], [-3.9, -3.0, VI]]) licht(t.x + x * c + z * d, t.z - x * d + z * c, t.y + 1.2, f, 1.0); }
    }
  }
  const M = Object.fromEntries(G.teile.filter(t => t.k).map(t => [t.k, t])), im = (k) => { const t = M[k]; return { t, an: (w, d) => [t.x + Math.sin(w) * d, t.z + Math.cos(w) * d], T: (n, x, z, rot = 0, s = 1, cr = 0, p = {}) => stelle(n, t.x + x, t.z + z, t.y + (p.ly || 0), rot, s, cr, p), l: (x, z, y, c, f, p) => licht(t.x + x, t.z + z, t.y + y, c, f, p), fackel: (x, z) => { stelle('RK_Frostfackel', t.x + x, t.z + z, t.y, 0, 1.1, 0.25); licht(t.x + x, t.z + z, t.y + 2.1, FL, 0.9); }, truhe: (id, x, z, rot) => { const [a, b] = G.toW(t.x + x, t.z + z); chest(id, a, b, G.rot + rot); }, lager: (id, x, z, mobs, p) => { const [a, b] = G.toW(t.x + x, t.z + z); camp(id, a, b, mobs, p); }, W: (x, z) => G.toW(t.x + x, t.z + z), zapfen: (x, z, s = 1) => { const y = t.y + 0; deckeP.push([t.x + x, t.z + z, s]); } }; };
  // Zapfen, die von der Decke fallen, wenn jemand darunter steht
  const D = (o, x, z, s = 1) => { const [a, b] = o.W(x, z); L.drops.push({ x: a, z: b, s, y: G.decke(a, b) - G.boden(a, b) + 0.1 }); };
  { // Zapfenhalle: erste große Halle, Bodenzapfen und ein Wolfsrudel
    const o = im('zapfen'); for (const [w, d, s] of [[0.42, 8.0, 1.2], [-0.45, 7.8, 1.0], [2.4, 4.6, 0.9], [-2.0, 4.4, 1.1]]) o.T('RK_Bodenzapfen', ...o.an(w, d).map((v, i) => v - (i ? o.t.z : o.t.x)), w * 3, s, 0.8 * s); o.T('RK_Hoehlenkristalle', 1.2, 7.6, 0.4, 1.5, 1.1); o.l(1.2, 7.6, 1.8, CY, 1.0); o.T('RK_Knochenhaufen', -3.4, 1.8, 0.8, 1.2, 0.9); o.T('RK_Knochenhaufen', 3.2, -4.2, 2.2, 1.0, 0.8);
    for (const [x, z] of [[-8.0, 2.9], [-8.0, -2.9], [2.8, -8.2], [-2.8, -8.2], [8.2, 2.9], [8.2, -2.9]]) o.fackel(x, z); o.truhe('c_grotte1', -2.6, 8.0, PI); o.lager('l2_grotte1', 0, 0, ['frostwolf', 'frostwolf', 'eisskorpion', 'frostwolf'], { wake: 13 }); D(o, 2.6, 2.4, 1.0); D(o, -2.4, -3.0, 1.2); D(o, 4.4, -1.6, 0.9); }
  { // Lager der Forscher: Feuer zum Aufwärmen, Zelt, Skier, Felle
    const o = im('lager'); { const [x, z] = o.W(0.4, 0.6); L.fires.push({ x, z, r: 3.2, tief: 1 }); licht(o.t.x + 0.4, o.t.z + 0.6, o.t.y + 1.0, 'fire', 1.5, { fire: 1 }); } o.T('RF_Lagerfeuer', 0.4, 0.6, 1, 0.95, 0.7); o.T('RF_Zelt', -2.6, 3.4, 2.5, 0.9, 1.4); o.T('RK_Skistaender', 2.2, 4.3, 3.0, 0.9, 0.7); o.T('RK_Fellrahmen', 4.2, 2.4, -1.9, 0.9, 0.6); o.T('RF_Schlafplatz', 1.8, 2.2, 0.7, 0.95); o.T('RF_Schlafplatz', -1.4, 1.4, 2.0, 0.95); o.T('RF_Kiste', 3.4, 3.4, 0.5, 0.85, 0.5); o.T('RF_Fass', 0.2, 4.4, 0, 0.9, 0.4); o.T('RF_Kochtopf', 1.8, 0.2, 0.4, 0.9, 0.4); o.truhe('c_grotte2', -3.9, -2.0, O); D(o, -2.2, -2.2, 0.9); }
  { // Bilderkammer: leuchtende Höhlenmalerei an der Rückwand
    const o = im('bilder'); o.T('RK_Hoehlenmalerei', 0, -4.4, 0, 1.25, 0, { seg: [2.1, 0.5] }); o.l(0, -3.2, 2.0, 0xffb060, 1.0); o.T('RK_Knochenhaufen', 3.4, 2.6, 0.4, 1.0, 0.8); o.fackel(-2.9, -3.7); o.fackel(2.9, -3.7); o.T('RF_Kerzen', -1.2, -3.2, 0, 1); o.T('RF_Kerzen', 1.4, -3.0, 1, 1); o.lager('l2_grotte2', 0, 0.6, ['schneegeist', 'schneegeist'], { wake: 10 }); D(o, 1.8, 0.6, 1.0); }
  { // Kristalldom: 30 m weite Kuppel, hinten das Mammut im Eis
    const o = im('dom'); o.T('RK_Frostmammut', 0, -10.4, 0, 1.45, 0, {}); { const [a, b] = o.W(0, -10.6), c = col.addCircle(a, b, 4.3, 'ding'); c.genau = true; } o.l(0, -5.6, 3.6, CY, 1.4); for (const x of [-5.4, 5.4]) o.fackel(x, -7.6);
    for (const [x, z, s, v] of [[-9.8, 3.2, 2.0, 0], [9.6, 4.4, 1.8, 1], [-4.2, 11.4, 1.5, 1], [4.6, 11.2, 1.5, 0], [10.4, -4.6, 1.7, 0], [-10.6, -4.2, 1.9, 1]]) { o.T(v ? 'RK_Hoehlenkristalle_violett' : 'RK_Hoehlenkristalle', x, z, x, s, 0.8 * s); o.l(x, z, 1.9 * s, v ? VI : CY, 1.0); }
    o.T('RF_Schwebekristall', 0, 1.6, 0, 1.5, 1.0); o.l(0, 1.6, 3.6, 'crystal', 1.2); o.T('RK_Hoehlensaeule', -6.0, 5.6, 0.4, 1.0, 0.9); o.T('RK_Hoehlensaeule', 6.2, 0.4, 1.4, 0.9, 0.8); o.T('RK_Bodenzapfen', -4.8, -1.2, 0, 1.4, 1.0); o.T('RK_Bodenzapfen', 3.4, 6.6, 2, 1.2, 0.9); o.T('RF_Mammutschaedel', 7.8, -7.8, -0.8, 1.0, 1.3);
    o.truhe('c_grotte3', -8.4, -8.4, 0.8); o.truhe('c_grotte4', 11.4, 0.4 + 2.4, -O); o.lager('l2_grotte3', 0, 5.6, ['frostritter', 'frostlaterne', 'frostritter'], { wake: 15 }); o.lager('l2_grotte4', 0, -3.4, ['eisskorpion', 'eisskorpion', 'schneegeist'], { wake: 11 }); D(o, 2.6, -1.4, 1.5); D(o, -2.4, 3.6, 1.4); D(o, 5.2, 4.2, 1.2); D(o, -6.6, 0.6, 1.3); }
  { // Geodenkammer hinter dem Eisvorhang
    const o = im('geoden'); o.T('RK_Eisvorhang', 6.7, 0, O, 1.02, 0, { ly: 3.7 }); for (const [x, z, a, s] of [[-3.4, 1.6, 1.8, 1.25], [-3.2, -2.2, 0.9, 1.15], [0.2, -3.6, 0, 1.0], [0.8, 3.8, 3.2, 1.0]]) { o.T('RK_Eisgeode', x, z, a, s, 1.1 * s); o.l(x * 0.8, z * 0.8, 1.2, x < -1 ? VI : CY, 1.1); } o.truhe('c_grotte5', -1.2, 0, O); o.T('RF_Schatzhaufen', -1.0, 1.4, 1, 0.9); }
  { // Grottensee: leuchtendes Wasser in der Mitte
    const o = im('see'); o.T('RK_Hoehlenteich', 0, 0, 0.6, 2.0, 0); for (const [x, z, r] of [[-1.8, 0.9, 2.6], [1.8, -1.0, 2.6]]) { const [a, b] = o.W(x, z), c = col.addCircle(a, b, r, 'ding'); c.genau = true; c.niedrig = 1; } o.l(0, 0, 1.6, 0x4af0e0, 1.5); o.T('RF_Eisschwan', 6.6, 2.2, -2.2, 1.0, 0.7); o.T('RK_Eisangelplatz', -6.4, 2.4, 1.2, 0.9, 0.8);
    for (const [x, z, s] of [[-3.6, 6.8, 1.2], [3.8, 6.6, 1.1], [-3.4, -7.0, 1.2]]) { o.T('RK_Hoehlenkristalle', x, z, z, s, 0.8 * s); o.l(x, z, 1.4 * s, CY, 0.9); } for (let i = 0; i < 9; i++) { const w = q() * 6.283, d = qr(4.9, 6.2); o.T(i % 3 ? 'RF_Leuchtpilze' : 'RF_Eisblume', Math.sin(w) * d, Math.cos(w) * d, w, qr(0.8, 1.2)); } o.truhe('c_grotte6', 0.6, -8.2, 0); o.lager('l2_grotte5', 4.6, 5.4, ['schneegeist', 'schneegeist', 'frostlaterne'], { wake: 12 }); D(o, 5.0, -2.6, 1.0); D(o, -5.2, -2.4, 1.1); }
  { // Siegelhalle: das dritte Frostsiegel, bewacht vom Frostriesen
    const o = im('siegel'); for (const s of [-1, 1]) { o.T('RF_Statue', s * 6.4, 11.2, PI - s * 0.4, 1.5, 1.1); o.T('RF_Statue', s * 6.4, -11.2, s * 0.4, 1.5, 1.1); o.T('RF_Banner', s * 3.8, -13.6, 0, 1.25); o.fackel(s * 3.4, -11.6); o.fackel(s * 3.2, 12.4); o.fackel(s * 12.2, 3.2); o.fackel(s * 12.2, -3.2); } o.T('RF_Thron', 0, -13.2, 0, 1.35, 0, { seg: [3.0, 1.8] }); o.l(0, -10.8, 3.4, 'heart', 1.4); o.T('RF_Eisgrab', 10.0, 7.6, -2.2, 1.2, 1.2); o.T('RF_Eisgrab', -10.0, 7.6, 2.2, 1.2, 1.2); o.T('RF_Runenstein', 9.8, -7.8, -0.9, 1.2, 0.9); o.T('RF_Runenstein', -9.8, -7.8, 0.9, 1.2, 0.9); }
  { // Schatzkammer
    const o = im('schatz'); o.T('RK_Eisschatz', 2.6, -1.0, -O, 1.35, 1.5); o.l(1.6, -0.6, 1.8, 0xffc860, 1.4); for (const [x, z, s] of [[2.2, 2.4, 1.1], [0.4, -3.4, 1.0], [-1.6, 3.4, 0.9]]) o.T('RF_Schatzhaufen', x, z, x, s, 0.5); o.T('RF_Sarkophag', 0.4, 3.9, 0, 0.9, 0, { seg: [1.1, 0.5] }); o.truhe('c_grotte7', -2.4, -3.3, 0.6); o.truhe('c_grotte8', 3.4, 1.2, -O); o.T('RF_Kandelaber', -3.2, 2.6, 0, 0.9, 0.3); o.l(-3.2, 2.6, 2.6, 'lamp', 0.9); o.lager('l2_grotte6', -0.8, 0, ['frostritter', 'frostritter'], { wake: 9 }); }
  // Vor den Eingängen: der Gletscherhügel, Laternen, Wegweiser
  for (const e of G.eingaenge) { const [x, z] = G.toL(e.x, e.z); stelle('RK_Hoehleneingang', x, z, 0, 0, 1); for (const s of [-1, 1]) { const a = col.addSeg(...e.toW(s * 4.9, -3.6), ...e.toW(s * 4.9, 3.0), 2.3, 'wand'); a.genau = true; const b = col.addCircle(...e.toW(s * 3.7, 6.3), 0.5, 'menhir'); b.genau = true; } licht(x, z, 2.6, CY, 1.0, { tief: 0 }); }
}
