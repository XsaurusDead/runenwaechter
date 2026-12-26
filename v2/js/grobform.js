// Grobformen für die Ferne, beim Laden gerechnet (nur Brille), für die Weit- und die Horizontstufe. c = Rasterweite in Metern. Zwei Schritte:
// 1. Was in der Ferne schmaler als ein Bildpunkt ist, entfällt: die Seitenflächen von Ziegeln, Brettern und Balken (unter c / 5 hoch) und winzige Teile (unter c / 2 groß).
//    Gezählt wird je Körper (Flächen, die sich berühren); besteht er überwiegend aus schmalen Flächen (Pfosten, Seile), bleibt er ganz.
// 2. Ein Raster von c Metern fasst die übrigen Ecken zusammen. Es entstehen nur neue Dreieckslisten auf denselben Ecken. Zusammengefasst wird immer innerhalb einer zusammenhängenden Fläche (Insel), so bleibt jedes Dreieck in seinem
// Stück der Bildtafel und nichts verschmiert. Nahtstellen zwischen Inseln wählen dieselbe Ecke, deshalb klaffen keine Fugen. Verliert eine Insel dabei zu viel Fläche
// (Pfosten, Zaunlatten, Stiele), nimmt sie ein feineres Raster oder behält ihre alte Form.
const MIN = 100, FLAECHE = 0.72, KNICK = 0.5;

export function grobform(geo, I, c) {
  if (!I || I.length < MIN * 3 || !geo.attributes.position) return I; const M = geo.userData.grob ||= new Map(), K = c + '|' + I.length; let L = M.get(K); if (!L) M.set(K, L = rechne(geo, I, c)); return L;
}

function rechne(geo, I0, c0) {
  const P = geo.attributes.position, n = P.count, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), u = new Int32Array(n), f = (i) => { while (u[i] !== i) i = u[i] = u[u[i]]; return i; };
  let x0 = 1e9, y0 = 1e9, z0 = 1e9; for (let i = 0; i < n; i++) { X[i] = P.getX(i); Y[i] = P.getY(i); Z[i] = P.getZ(i); u[i] = i; if (X[i] < x0) x0 = X[i]; if (Y[i] < y0) y0 = Y[i]; if (Z[i] < z0) z0 = Z[i]; }
  const flaeche = (a, b, d) => { const ax = X[b] - X[a], ay = Y[b] - Y[a], az = Z[b] - Z[a], bx = X[d] - X[a], by = Y[d] - Y[a], bz = Z[d] - Z[a]; return Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx); }, weite = (a, b) => Math.hypot(X[a] - X[b], Y[a] - Y[b], Z[a] - Z[b]);
  const ort = (i) => Math.round((X[i] - x0) * 1000) + Math.round((Y[i] - y0) * 1000) * 131071 + Math.round((Z[i] - z0) * 1000) * 131071 * 65521;
  // Körper: Dreiecke, die sich an einem Ort berühren (auch über Farb- und Kantennähte hinweg)
  const an = new Map(); for (let t = 0; t < I0.length; t += 3) { let r = f(I0[t]); for (let e = 0; e < 3; e++) { const i = I0[t + e], o = ort(i), w = an.get(o); if (w === undefined) an.set(o, i); else { u[f(w)] = r = f(r); } u[f(i)] = r = f(r); } }
  const koerper = new Map(); for (let t = 0; t < I0.length; t += 3) { const k = f(I0[t]); let q = koerper.get(k); if (!q) koerper.set(k, q = { voll: 0, schmal: 0, n: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }); const a = I0[t], b = I0[t + 1], d = I0[t + 2], g = flaeche(a, b, d), h = g / Math.max(weite(a, b), weite(b, d), weite(a, d), 1e-6); q.voll += g; q.n++; if (h < c0 / 5) q.schmal += g; for (const i of [a, b, d]) { const V = [X[i], Y[i], Z[i]]; for (let e = 0; e < 3; e++) { if (V[e] < q.lo[e]) q.lo[e] = V[e]; if (V[e] > q.hi[e]) q.hi[e] = V[e]; } } }
  // Schmal heißt noch nicht überflüssig: Eine runde, fein geteilte Fläche (Tierleib, Schornstein) besteht nur aus schmalen Dreiecken. Seitenfläche eines Steins oder Bretts ist es erst, wenn an einer der beiden langen Kanten ein Knick liegt
  const nah = new Map(), eins = (i) => { const o = ort(i); let w = nah.get(o); if (w === undefined) nah.set(o, w = nah.size); return w; }, W = new Int32Array(I0.length); for (let k = 0; k < I0.length; k++) W[k] = eins(I0[k]);
  const NX = [], kante = new Map(), kk = (a, b) => a < b ? a * 1048576 + b : b * 1048576 + a; for (let t = 0; t < I0.length; t += 3) { const a = I0[t], b = I0[t + 1], d = I0[t + 2], ax = X[b] - X[a], ay = Y[b] - Y[a], az = Z[b] - Z[a], bx = X[d] - X[a], by = Y[d] - Y[a], bz = Z[d] - Z[a], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1; NX.push(x / l, y / l, z / l); for (let e = 0; e < 3; e++) { const k = kk(W[t + e], W[t + (e + 1) % 3]), v = kante.get(k); if (v) v.push(t); else kante.set(k, [t]); } }
  const knick = (t, e) => { for (const o of kante.get(kk(W[t + e], W[t + (e + 1) % 3]))) if (o !== t && NX[t] * NX[o] + NX[t + 1] * NX[o + 1] + NX[t + 2] * NX[o + 2] < KNICK) return true; return false; };
  const seite = (t) => { const l = [weite(I0[t], I0[t + 1]), weite(I0[t + 1], I0[t + 2]), weite(I0[t + 2], I0[t])], kurz = l.indexOf(Math.min(...l)); for (let e = 0; e < 3; e++) if (e !== kurz && knick(t, e)) return true; return false; };
  const I = []; for (let t = 0; t < I0.length; t += 3) { const a = I0[t], b = I0[t + 1], d = I0[t + 2], q = koerper.get(f(a)); if (Math.hypot(q.hi[0] - q.lo[0], q.hi[1] - q.lo[1], q.hi[2] - q.lo[2]) < c0 / 2) continue; if (q.schmal < q.voll * 0.36 && flaeche(a, b, d) / Math.max(weite(a, b), weite(b, d), weite(a, d), 1e-6) < c0 / 5 && seite(t)) continue; I.push(a, b, d); }
  for (let i = 0; i < n; i++) u[i] = i;
  // Inseln: über gemeinsame Ecken verbundene Dreiecke
  for (let t = 0; t < I.length; t += 3) { const a = f(I[t]); u[f(I[t + 1])] = a; u[f(I[t + 2])] = a; }
  const inseln = new Map(); for (let t = 0; t < I.length; t += 3) { const k = f(I[t]); let l = inseln.get(k); if (!l) inseln.set(k, l = []); l.push(t); }
  // Naht: Orte, an denen sich mehrere Inseln berühren (auf 1 mm)
  const wer = new Map(), naht = new Uint8Array(n), da = new Uint8Array(n);
  for (let k = 0; k < I.length; k++) { const i = I[k]; if (da[i]) continue; da[i] = 1; const o = ort(i), r = f(i), w = wer.get(o); if (w === undefined) wer.set(o, r); else if (w !== r) wer.set(o, -1); }
  for (let i = 0; i < n; i++) if (da[i] && wer.get(ort(i)) === -1) naht[i] = 1;
  const O = []; for (const l of inseln.values()) {
    let voll = 0; for (const t of l) voll += flaeche(I[t], I[t + 1], I[t + 2]); let neu = null;
    if (l.length > 6) for (const c of [c0, c0 / 2, c0 / 4]) {
      const wahl = new Map(), key = (i) => Math.round((X[i] - x0) / c) + Math.round((Y[i] - y0) / c) * 4096 + Math.round((Z[i] - z0) / c) * 16777216;
      for (const t of l) for (let e = 0; e < 3; e++) { const i = I[t + e], k = key(i), rx = (X[i] - x0) / c, ry = (Y[i] - y0) / c, rz = (Z[i] - z0) / c, d = Math.abs(rx - Math.round(rx)) + Math.abs(ry - Math.round(ry)) + Math.abs(rz - Math.round(rz)) - (naht[i] ? 4 : 0), w = wahl.get(k); if (!w || d < w[0]) wahl.set(k, [d, i]); }
      const S = new Set(); let g = 0; neu = []; for (const t of l) { let a = wahl.get(key(I[t]))[1], b = wahl.get(key(I[t + 1]))[1], d = wahl.get(key(I[t + 2]))[1]; if (a === b || b === d || a === d) continue; const p = Math.min(a, b, d), q = Math.max(a, b, d), s = p * 4294967296 + (a + b + d - p - q) * 65536 + q; if (S.has(s)) continue; S.add(s); g += flaeche(a, b, d); neu.push(a, b, d); }
      if (g >= voll * FLAECHE) break; neu = null;
    }
    if (neu) for (const i of neu) O.push(i); else for (const t of l) O.push(I[t], I[t + 1], I[t + 2]);
  }
  return O.length < I0.length * 0.88 ? new I0.constructor(O) : I0;
}
