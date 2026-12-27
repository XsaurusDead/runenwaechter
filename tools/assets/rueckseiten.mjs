// Rückseiten für die Kits: Die Stoffe der Bausteine sind einseitig. Wo man im Spiel von hinten auf eine Fläche sieht (Kesselwand von innen, Dachkante von
// unten, Mühlenflügel, Pilzhut), wäre dort ein Loch. Dieses Werkzeug schaut jeden Baustein aus Augenhöhe von allen Seiten an, so wie er auf den Karten steht,
// und schreibt je Dreiecksliste (nah, Fernstufe 1, 2, Weitstufe) die Dreiecke auf, deren Rückseite zu sehen ist. mondschloss.js (rueckseiten) legt dort
// beim Laden Gegenstücke mit umgedrehter Lichtrichtung an.
//   MESHOPT=… node rueckseiten.mjs ziel.bin kit.glb kit_fern.bin standorte.json…     nach jeder Änderung am Kit oder seinen Fernstufen neu ausführen
//   standorte.json: { "MH_Kessel": [[9 Zahlen der Drehung samt Größe (spaltenweise), Höhe über dem Boden], …] }, mitgeschrieben beim Weltbau
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs'; import { lies, netzteil } from './glb_lesen.mjs';
const [ziel, kit, fern, ...orte] = process.argv.slice(2), NUR = process.env.NUR ? new RegExp(process.env.NUR) : null, OHNE = process.env.OHNE ? new RegExp(process.env.OHNE) : null, LAUT = !!process.env.LAUT, AB = +(process.env.AB || 8e-5);
const G = lies(kit), { J } = G, STAND = {}; for (const f of orte) for (const [n, l] of Object.entries(JSON.parse(fs.readFileSync(f)))) (STAND[n] ||= []).push(...l);
const FERN = new Map(); if (fern && fs.existsSync(fern)) { const B = lesePackung(fern), kl = B.readUInt32LE(0), D = new Uint16Array(B.buffer.slice(B.byteOffset + 4 + kl, B.byteOffset + B.length)); for (const [n, i, e, z, ...L] of JSON.parse(B.subarray(4, 4 + kl))) FERN.set(n + '|' + i, { e, z, L: [0, 1, 2].map(k => L[k * 2 + 1] ? D.subarray(L[k * 2], L[k * 2] + L[k * 2 + 1]) : null) }); }
const LUFT = /Flamme|Staub|Strahl|Licht|Stern|Glas/, ZWEI = /Leaves|Grass|Laub/, WAND = /^MO_(Kamin|Spiegel|PegRack|Fensterrahmen|Shelf|Cabinet|Bookcase|Bilderrahmen|Schild$|Wandleuchte|Banner.Cloth)/, UNTEN = /^MO_Teppich/, INNEN = /^MO_Kuppel/;   // durchsichtig oder leuchtend: verdeckt nichts · Laub ist ohnehin beidseitig
const WEITE = [[0.6, 2, 5, 11], [5, 10], [11, 20], [20, 32]], STRAHLEN = 10;
// AB_GROSS=24,40,80 AB_KLEIN=6,14,26: Umschaltweiten der Ebene für Fernstufe 1, 2 und Weitstufe (große Bausteine ab 2 m Halbmesser, kleine darunter). Ohne Angabe gelten die Weiten des Schlosses.
// FLUG=16: dazu Augen bis in diese Höhe über dem Boden (nah tiefer, sonst wäre die feine Fassung gar nicht zu sehen), für Ebenen, in denen man fliegt.
// Was im Erdboden steckt, zählt nicht. OHNE=Regex: diese Bausteine auslassen (Randberge, hinter denen niemand steht).
const GRENZ = (e) => process.env[e]?.split(',').map(Number), GROSS = GRENZ('AB_GROSS'), KLEIN = GRENZ('AB_KLEIN'), FLUG = +(process.env.FLUG || 0);
const weiten = (stufe, rad) => { const g = rad > 2 ? GROSS : KLEIN || GROSS; return stufe && g ? [g[stufe - 1] * 0.8, g[stufe - 1] * 1.35] : WEITE[stufe]; };

// ---- Baum über Dreiecke: verdeckt(o, z) sagt, ob zwischen Auge o und Punkt z etwas steht oder am Punkt selbst eine Vorderseite liegt
function baum(P, I) {
  const n = I.length / 3, C = new Float32Array(n * 3), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3), ord = Uint32Array.from({ length: n }, (_, i) => i);
  for (let t = 0; t < n; t++) for (let e = 0; e < 3; e++) { const a = P[I[t * 3] * 3 + e], b = P[I[t * 3 + 1] * 3 + e], c = P[I[t * 3 + 2] * 3 + e]; lo[t * 3 + e] = Math.min(a, b, c); hi[t * 3 + e] = Math.max(a, b, c); C[t * 3 + e] = (a + b + c) / 3; }
  const K = [], bau = (von, bis) => {
    const k = K.length; K.push(null); const q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = von; i < bis; i++) for (let e = 0; e < 3; e++) { q[e] = Math.min(q[e], lo[ord[i] * 3 + e]); q[e + 3] = Math.max(q[e + 3], hi[ord[i] * 3 + e]); }
    if (bis - von <= 4) { K[k] = [...q, -1, von, bis]; return k; }
    const c0 = [1e9, 1e9, 1e9], c1 = [-1e9, -1e9, -1e9]; for (let i = von; i < bis; i++) for (let e = 0; e < 3; e++) { const c = C[ord[i] * 3 + e]; c0[e] = Math.min(c0[e], c); c1[e] = Math.max(c1[e], c); }
    const w = c1.map((v, e) => v - c0[e]), ax = w[0] >= w[1] && w[0] >= w[2] ? 0 : w[1] >= w[2] ? 1 : 2, m = (von + bis) >> 1; ord.subarray(von, bis).sort((a, b) => C[a * 3 + ax] - C[b * 3 + ax]);
    const l = bau(von, m), r = bau(m, bis); K[k] = [...q, r, l, 0]; return k; };
  bau(0, n); const N = new Float32Array(K.length * 9); K.forEach((q, i) => N.set(q, i * 9)); const st = new Int32Array(64);
  // Treffer: ruft fn(t, Entfernung, vorn) für jedes Dreieck auf dem Weg; bricht ab, sobald fn wahr liefert
  const eins = (t, ox, oy, oz, dx, dy, dz) => { const A = I[t * 3] * 3, B = I[t * 3 + 1] * 3, D = I[t * 3 + 2] * 3, ax = P[A], ay = P[A + 1], az = P[A + 2], e1 = P[B] - ax, e2 = P[B + 1] - ay, e3 = P[B + 2] - az, f1 = P[D] - ax, f2 = P[D + 1] - ay, f3 = P[D + 2] - az;
    const px = dy * f3 - dz * f2, py = dz * f1 - dx * f3, pz = dx * f2 - dy * f1, det = e1 * px + e2 * py + e3 * pz; if (Math.abs(det) < 1e-12) return -1; const v = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * v; if (u < 0 || u > 1) return -1;
    const qx = ty * e3 - tz * e2, qy = tz * e1 - tx * e3, qz = tx * e2 - ty * e1, w = (dx * qx + dy * qy + dz * qz) * v; if (w < 0 || u + w > 1) return -1; return (f1 * qx + f2 * qy + f3 * qz) * v; };
  const los = (ox, oy, oz, dx, dy, dz, weit, fn) => {
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let s = 0; st[s++] = 0;
    while (s) { const k = st[--s] * 9, x0 = (N[k] - ox) * ix, x1 = (N[k + 3] - ox) * ix, y0 = (N[k + 1] - oy) * iy, y1 = (N[k + 4] - oy) * iy, z0 = (N[k + 2] - oz) * iz, z1 = (N[k + 5] - oz) * iz;
      const a = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0), b = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), weit); if (a > b + 1e-5) continue;
      if (N[k + 6] >= 0) { st[s++] = N[k + 6]; st[s++] = N[k + 7]; continue; }
      for (let i = N[k + 7]; i < N[k + 8]; i++) { const t = ord[i], A = I[t * 3] * 3, B = I[t * 3 + 1] * 3, D = I[t * 3 + 2] * 3, ax = P[A], ay = P[A + 1], az = P[A + 2], e1 = P[B] - ax, e2 = P[B + 1] - ay, e3 = P[B + 2] - az, f1 = P[D] - ax, f2 = P[D + 1] - ay, f3 = P[D + 2] - az;
        const px = dy * f3 - dz * f2, py = dz * f1 - dx * f3, pz = dx * f2 - dy * f1, det = e1 * px + e2 * py + e3 * pz; if (Math.abs(det) < 1e-12) continue; const v = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * v; if (u < -1e-5 || u > 1.00001) continue;
        const qx = ty * e3 - tz * e2, qy = tz * e1 - tx * e3, qz = tx * e2 - ty * e1, w = (dx * qx + dy * qy + dz * qz) * v; if (w < -1e-5 || u + w > 1.00001) continue; const q = (f1 * qx + f2 * qy + f3 * qz) * v; if (q > 1e-4 && q < weit && fn(t, q, det > 0)) return true; } }
    return false; };
  los.eins = eins; return los;
}
// Augen im Raum des Bausteins, für jede Art, wie er auf den Karten steht (Neigung, Größe, Höhe über dem Boden)
function augen(name, lo, hi, stufe, frei) {
  const L = STAND[name.replace(/_(mittel|fern)$/, '')] || [[1, 0, 0, 0, 1, 0, 0, 0, 1, 0]], arten = new Map();
  for (const m of L) { const k = [m[1], m[4], m[7], m[9] * 3].map(v => Math.round(v * 3)).join() + '|' + Math.round(Math.log2(Math.hypot(m[0], m[1], m[2]) || 1) * 2), a = arten.get(k); if (a) a.n++; else arten.set(k, { m, n: 1 }); }
  const A = [...arten.values()].sort((a, b) => b.n - a.n), hoch = [...A].sort((a, b) => a.m[9] - b.m[9]), wahl = new Set([...A.slice(0, stufe ? 2 : 5), hoch[0], hoch[hoch.length - 1]]), O = [];
  for (const { m } of wahl) {
    const [a, b, c, d, e, f, g, h, i, dy] = m, det = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e); if (Math.abs(det) < 1e-9) continue;
    const inv = (x, y, z) => [(x * (e * i - f * h) + y * (f * g - d * i) + z * (d * h - e * g)) / det, (x * (c * h - b * i) + y * (a * i - c * g) + z * (b * g - a * h)) / det, (x * (b * f - c * e) + y * (c * d - a * f) + z * (a * e - b * d)) / det];
    const s = Math.hypot(a, b, c), rad = Math.max(...[lo[0], hi[0]].map(Math.abs), ...[lo[2], hi[2]].map(Math.abs), Math.hypot(a, c) < s * 0.8 ? Math.max(Math.abs(lo[1]), hi[1]) : 0) * s, mx = 0, dreh = O.length * 0.37;
    for (const w of weiten(stufe, rad)) for (let k = 0; k < STRAHLEN; k++) { const al = dreh + (k + w * 0.13) * Math.PI * 2 / STRAHLEN; O.push([...inv(Math.sin(al) * (rad + w), 1.6 - dy, Math.cos(al) * (rad + w)), s, b, e, h, dy]); if (FLUG && !(k & 1)) { const q = rad + Math.max(1, stufe ? w * 0.9 : w); O.push([...inv(Math.sin(al + 0.3) * q, FLUG * [0.28, 0.6, 1, 1][stufe] - dy, Math.cos(al + 0.3) * q), s, b, e, h, dy]); } }
    if (!stufe) for (const q of [0, 0.35, 0.7, 0.95]) for (let k = 0; k < (q ? 6 : 1); k++) { const al = dreh + k * Math.PI / 3 + q, p = inv(Math.sin(al) * rad * q, 1.6 - dy, Math.cos(al) * rad * q); if (frei(p, s)) O.push([...p, s, b, e, h, dy]); }   // unter Vordächern, in offenen Zelten
  }
  // An der Wand (Rücken bei −z), auf dem Boden, rund um den Raum: dahinter, darunter und draußen steht niemand
  return UNTEN.test(name) ? O.filter(o => o[1] > hi[1]) : WAND.test(name) ? O.filter(o => o[2] > lo[2] + 0.05) : INNEN.test(name) ? O.filter(o => Math.hypot(o[0], o[2]) < Math.max(hi[0], hi[2]) * 0.9) : O;
}
const kopf = [], daten = [], SUM = [0, 0, 0, 0], ALLE = [0, 0, 0, 0], liste = []; let ab = 0;
for (const top of J.scenes[0].nodes) {
  const name = J.nodes[top].name; if (NUR && !NUR.test(name) || OHNE?.test(name)) continue; const T = [], eins = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], mal = (A, B) => { const R = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) R[c * 4 + r] += A[k * 4 + r] * B[c * 4 + k]; return R; };
  const lage = (q) => { if (q.matrix) return q.matrix; const [x, y, z, w] = q.rotation || [0, 0, 0, 1], [a, b, c] = q.scale || [1, 1, 1], t = q.translation || [0, 0, 0]; return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, ...t, 1]; };
  (function geh(i, M) { const q = J.nodes[i]; if (i !== top) M = mal(M, lage(q)); if (q.mesh !== undefined) for (const p of J.meshes[q.mesh].primitives) { const t = netzteil(G, p), X = new Float32Array(t.P.length); for (let v = 0; v < t.n; v++) for (let e = 0; e < 3; e++) X[v * 3 + e] = M[e] * t.P[v * 3] + M[4 + e] * t.P[v * 3 + 1] + M[8 + e] * t.P[v * 3 + 2] + M[12 + e]; const m = J.materials[p.material]; T.push({ I: t.I, X, n: t.n, m: m.name, zwei: !!m.doubleSided && !/^AR\d/.test(m.name) || ZWEI.test(m.name), luft: LUFT.test(m.name) || m.alphaMode === 'BLEND' }); } (q.children || []).forEach(k => geh(k, M)); })(top, eins());
  T.forEach((t, i) => { const F = FERN.get(name + '|' + i); if (F && F.e === t.n && F.z === t.I.length) t.F = F.L; }); const eigen = /_mittel$/.test(name) ? 1 : /_fern$/.test(name) ? 2 : 0, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of T) t.X.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
  const ERG = T.map(() => [null, null, null, null]), hat = [0, 1, 2, 3].map(k => k >= eigen); let info = [];
  for (let st = 0; st < 4; st++) {
    if (!hat[st]) continue; const LI = T.map(t => st === 0 ? t.I : t.F?.[2 === st ? 1 : st === 1 ? 0 : 2] || (st === 3 ? t.F?.[1] : null) || t.I), teile = []; let nv = 0, ni = 0; T.forEach((t, i) => { if (!t.luft) { teile.push([i, nv, ni]); nv += t.n; ni += LI[i].length; } }); if (!ni) continue;
    const P = new Float32Array(nv * 3), I = new Uint32Array(ni), wer = new Uint16Array(ni / 3); for (const [i, v, k] of teile) { P.set(T[i].X, v * 3); LI[i].forEach((x, j) => { I[k + j] = x + v; }); wer.fill(i, k / 3, (k + LI[i].length) / 3); }
    const weg = baum(P, I), nt = ni / 3; ALLE[st] += nt;
    const frei = ([x, y, z], s) => { let offen = 0, nah = false; for (let k = 0; k < 24; k++) { const a = k * 2.399963, h = ((k * 0.618) % 1) * 0.9 - 0.45, c = Math.sqrt(1 - h * h); let treffer = false; weg(x, y, z, Math.sin(a) * c, h, Math.cos(a) * c, 200, (t, q) => { treffer = true; if (q * s < 0.3) nah = true; return nah; }); if (nah) return false; if (!treffer) offen++; } return offen >= 3; };
    const O = augen(name, lo, hi, Math.max(st, eigen), frei), W = new Float32Array(nt), tol = 0.004, merk = [0, 0, 0, 0]; let platz = 0;   // merk: die letzten Verdecker, meist verdecken sie auch den nächsten Strahl
   
    for (let t = 0; t < nt; t++) { if (T[wer[t]].zwei) continue; const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...N); if (l < 1e-10) continue; const F = l / 2; N[0] /= l; N[1] /= l; N[2] /= l;
      const BA = F > 0.05 ? [[0.33, 0.33], [0.7, 0.15], [0.15, 0.7], [0.15, 0.15], [0.45, 0.45], [0.05, 0.45], [0.45, 0.05]] : F > 0.0005 ? [[0.33, 0.33], [0.7, 0.15], [0.15, 0.7], [0.15, 0.15]] : [[0.33, 0.33]];
      let best = 0; for (const [ox, oy, oz, s, my, ny, py, hoch] of O) { const d0 = (ox - P[a]) * N[0] + (oy - P[a + 1]) * N[1] + (oz - P[a + 2]) * N[2]; if (d0 > -0.004) continue; let g = 0, summe = 0, moeglich = F * -d0 / Math.pow(Math.hypot(ox - P[a], oy - P[a + 1], oz - P[a + 2]), 3); if (moeglich <= best * 0.9) continue;
        for (const [u, v] of BA) { const x = P[a] + e1[0] * u + e2[0] * v, y = P[a + 1] + e1[1] * u + e2[1] * v, z = P[a + 2] + e1[2] * u + e2[2] * v; if (my * x + ny * y + py * z + hoch < -0.03 - 0.08 * Math.hypot(x, z) * s) continue; let dx = x - ox, dy = y - oy, dz = z - oz; const d = Math.hypot(dx, dy, dz); dx /= d; dy /= d; dz /= d; const co = -d0 / d; if (co < 0.05) continue; let zu = false; for (const k of merk) if (k !== t) { const q = weg.eins(k, ox, oy, oz, dx, dy, dz); if (q > 1e-4 && q < d - tol / co) { zu = true; break; } }
          if (!zu && !weg(ox, oy, oz, dx, dy, dz, d + tol / co, (k, q, vorn) => { if (k === t) return false; if (q < d - tol / co) { merk[platz = (platz + 1) & 3] = k; return true; } return vorn; })) g += F * co / (d * d); }
        g /= BA.length; if (g > best) best = g; }
      W[t] = best; }
    // Zusammenhängende Flächen gemeinsam werten: viele winzige Dreiecke ergeben zusammen auch ein Loch
    const ort = new Map(), par = new Int32Array(nv).map((_, i) => i), wu = (x) => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }, gl = new Int32Array(nv); for (let v = 0; v < nv; v++) { const k = Math.round(P[v * 3] * 2000) + ',' + Math.round(P[v * 3 + 1] * 2000) + ',' + Math.round(P[v * 3 + 2] * 2000); if (!ort.has(k)) ort.set(k, v); gl[v] = ort.get(k); }
    for (let t = 0; t < nt; t++) if (W[t] > 0) { const a = wu(gl[I[t * 3]]); par[wu(gl[I[t * 3 + 1]])] = a; par[wu(gl[I[t * 3 + 2]])] = a; } const S = new Map(); for (let t = 0; t < nt; t++) if (W[t] > 0) { const k = wu(gl[I[t * 3]]); S.set(k, (S.get(k) || 0) + W[t]); }
    const grenze = AB * [1, 0.6, 0.4, 0.4][Math.max(st, eigen)]; let zahl = 0, summe = 0; for (const [i, , k] of teile) { if (T[i].zwei) continue; const R = []; for (let j = 0; j < LI[i].length; j += 3) { const t = (k + j) / 3; if (W[t] > 0 && S.get(wu(gl[I[t * 3]])) >= grenze) { R.push(LI[i][j], LI[i][j + 1], LI[i][j + 2]); summe += W[t]; } } if (R.length) ERG[i][st] = R; zahl += R.length / 3; } SUM[st] += zahl; info.push(zahl + '/' + nt + ' ' + (summe * 1000).toFixed(1)); if (!st) liste.push([name, zahl, nt, summe]);
  }
  if (LAUT) console.log(name, info.join(' · ')); 
  // Hat ein Teil für eine Stufe keine eigene Liste, zeigt das Spiel dort die davor: was dann zu sehen ist, gehört zu jener
  const dazu = (E, von, nach) => { if (!E[von]) return; const da = new Set(), R = E[nach] || []; for (let j = 0; j < R.length; j += 3) da.add(R[j] + ',' + R[j + 1] + ',' + R[j + 2]); for (let j = 0; j < E[von].length; j += 3) { const [a, b, c] = E[von].slice(j, j + 3), k = a + ',' + b + ',' + c; if (!da.has(k)) { da.add(k); R.push(a, b, c); } } E[nach] = R; E[von] = null; };
  ERG.forEach((E, i) => { for (let k = 3; k; k--) if (!T[i].F?.[k - 1]) dazu(E, k, k - 1); });
  ERG.forEach((E, i) => { if (!E.some(Boolean)) return; const e = [name, i, T[i].n, T[i].I.length]; for (const R of E) { e.push(ab, R ? R.length : 0); if (R) { daten.push(Buffer.from(Uint16Array.from(R).buffer)); ab += R.length; } } kopf.push(e); });
}
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(ziel, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten]));
console.log(kit.split('/').pop(), '·', kopf.length, 'Teile mit Rückseiten, Dreiecke je Stufe', SUM.map((s, i) => s + ' von ' + ALLE[i]).join(' · '), '·', fs.statSync(ziel).size, 'Byte'); if (LAUT) console.log(liste.sort((a, b) => b[1] - a[1]).slice(0, 40).map(q => `${q[0]} ${q[1]}/${q[2]} ${(q[3] * 1000).toFixed(0)}`).join(' | '));
