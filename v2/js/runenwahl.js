// Welcher Zauber ist gemeint, und wann rastet er ein? Reine Rechnung ohne Szene, damit tools/runen/pruef.mjs dasselbe prüfen kann wie das Spiel.
import { matchRunes, prefixScore, annahme, RUNES } from './runes.js';
import { SPELLS } from './spells.js';

// Wie lange die Stabspitze am Ende stillstehen muss (Sekunden). Kann die Zeichnung noch der Anfang einer anderen ausgerüsteten Rune sein, rastet sie erst
// nach längerem Verweilen ein (oder beim Loslassen, dann zählt die fertige Zeichnung).
export const DWELL = { base: 0.14, line: 0.18, rune: 0.2, closed: 0.08, wait: 0.5, waitLine: 0.32 };
const besser = (a, b) => (b && b.score > a.score + 0.02 ? b : a);

// eq: ausgerüstete Zauber [{ key, id }], sichten: dieselbe Zeichnung aus einer oder mehreren Blickrichtungen (Punktlisten). zeit(id): Verbesserung „Zauberzeit“
export function waehle(sichten, eq, still, final, zeit = () => 1) {
  const ids = [...new Set(eq.map(e => SPELLS[e.id].rune))]; let res = null, P = sichten[0];
  for (const p of sichten) { const m = matchRunes(p, ids), alt = res; res = res ? besser(res, m) : m; if (res !== alt) P = p; }
  if (!res?.id) return { res, treffer: null };
  const basis = eq.some(e => e.key[0] === 'b' && SPELLS[e.id].rune === res.id);
  if (!annahme(res, basis)) return { res, treffer: null };
  const rune = RUNES[res.id], entry = eq.find(e => SPELLS[e.id].rune === res.id);
  if (!final) {
    // Noch am Zeichnen? Passt die Zeichnung fast so gut zum Anfang einer anderen ausgerüsteten Rune (z. B. die erste Windung
    // einer Spirale zum Kreis), wird weitergezeichnet statt eingerastet
    const laenger = ids.some(id => id !== res.id && prefixScore(P, id) > res.score - 0.06);
    const need = laenger ? (rune.line != null ? DWELL.waitLine : DWELL.wait)
      : (rune.closed && res.closed && res.score > 0.88 ? DWELL.closed : basis ? DWELL.base : rune.line != null ? DWELL.line : DWELL.rune) * zeit(entry.id);
    if (still < need) return { res, treffer: null };
  }
  return { res, treffer: entry };
}

// ---------------------------------------------------------------- Ebene der Zeichnung
// Niemand malt genau senkrecht zur Blickrichtung: Der Arm schwingt um die Schulter, mancher zeichnet schräg nach unten oder zur Seite. Deshalb wird die Rune
// zusätzlich in der Ebene gelesen, in der sie wirklich liegt (kleinste Hauptachse der Punktwolke). p: [{x,y,z}], B: { v: vorn, h: hoch, k: Kopf }
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], skalar = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], eins = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export function malEbene(p, B) {
  const n = p.length; if (n < 8) return null; let mx = 0, my = 0, mz = 0; for (const q of p) { mx += q.x; my += q.y; mz += q.z; } mx /= n; my /= n; mz /= n;
  let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0; for (const q of p) { const x = q.x - mx, y = q.y - my, z = q.z - mz; a += x * x; b += y * y; c += z * z; d += x * y; e += x * z; f += y * z; }
  // Eigenwerte der 3x3-Streuung (Jacobi)
  const M = [[a, d, e], [d, b, f], [e, f, c]], E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let r = 0; r < 12; r++) for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) { if (Math.abs(M[i][j]) < 1e-12) continue; const w = 0.5 * Math.atan2(2 * M[i][j], M[j][j] - M[i][i]), C = Math.cos(w), S = Math.sin(w); for (let k = 0; k < 3; k++) { const x = M[k][i], y = M[k][j]; M[k][i] = C * x - S * y; M[k][j] = S * x + C * y; } for (let k = 0; k < 3; k++) { const x = M[i][k], y = M[j][k]; M[i][k] = C * x - S * y; M[j][k] = S * x + C * y; } for (let k = 0; k < 3; k++) { const x = E[k][i], y = E[k][j]; E[k][i] = C * x - S * y; E[k][j] = S * x + C * y; } }
  const o = [0, 1, 2].sort((i, j) => M[i][i] - M[j][j]), [l0, l1, l2] = o.map(i => M[i][i]);
  if (l1 < l2 * 0.03 || l0 > l1 * 0.35) return null;   // fast ein Strich oder gar nicht flach: Die Blickrichtung entscheidet
  let N = eins([E[0][o[0]], E[1][o[0]], E[2][o[0]]]); if (skalar(N, [mx - B.k.x, my - B.k.y, mz - B.k.z]) < 0) N = N.map(q => -q);
  const v = [B.v.x, B.v.y, B.v.z], h = [B.h.x, B.h.y, B.h.z]; if (Math.abs(skalar(N, v)) > 0.94) return null;   // liegt schon (fast) quer zum Blick
  const s = h.map((q, i) => q + 0.35 * v[i]), t = skalar(s, N), H = eins(s.map((q, i) => q - N[i] * t)), R = kreuz(N, H);
  return p.map(q => { const w = [q.x - mx, q.y - my, q.z - mz]; return { x: skalar(w, R), y: skalar(w, H) }; });
}
