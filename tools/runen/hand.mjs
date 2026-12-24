// Zeichnet eine Rune so, wie ein Mensch mit dem Zauberstab sie in die Luft malt: schiefe Proportionen, verrutschte Ecken, runde Kurven statt Ecken,
// leicht gedreht, gewölbt, mit Haken am Anfang, Überstand am Ende und Zittern. stufe 0 = sauber, 1 = normal, 2 = hektisch im Kampf.
export function zufall(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function zeichne(R, r, stufe = 1) {
  const n = () => (r() + r() + r() - 1.5) / 1.5, K = [0.5, 1, 1.6][stufe];
  const formen = [R.pts, ...(R.alt || [])]; let v = formen[Math.floor(r() * formen.length)].map(p => [...p]);
  if (R.mirror && r() < 0.5) v = v.map(([x, y]) => [1 - x, y]);
  if (R.spin) { const a = r() * 6.283, c = Math.cos(a), s = Math.sin(a); v = v.map(([x, y]) => [0.5 + (x - 0.5) * c - (y - 0.5) * s, 0.5 + (x - 0.5) * s + (y - 0.5) * c]); }
  if (R.closed) { const s = Math.floor(r() * v.length); v = [...v.slice(s), ...v.slice(0, s)]; if (r() < 0.5) v.reverse(); v.push([...v[0]]); } else if (r() < 0.3) v.reverse();
  const viele = v.length > 14;
  // Ecken verrutschen (bei fein aufgelösten Kurven wandert stattdessen die ganze Form, siehe Wölbung)
  if (!viele) v = v.map(([x, y]) => [x + n() * 0.09 * K, y + n() * 0.09 * K]);
  // dicht abtasten
  let p = []; for (let i = 0; i < v.length - 1; i++) { const l = Math.hypot(v[i + 1][0] - v[i][0], v[i + 1][1] - v[i][1]), m = Math.max(1, Math.round(l * 40)); for (let k = 0; k < m; k++) p.push([v[i][0] + (v[i + 1][0] - v[i][0]) * k / m, v[i][1] + (v[i + 1][1] - v[i][1]) * k / m]); } p.push(v.at(-1));
  // Ecken abrunden: gleitender Mittelwert über den Weg, wie eine Hand in Bewegung
  const w = Math.round((1 + r() * 2.4) * K); if (w > 0) for (let q = 0; q < 2; q++) p = p.map((_, i) => { let x = 0, y = 0, c = 0; const h = Math.min(w, i, p.length - 1 - i); for (let k = i - h; k <= i + h; k++) { x += p[k][0]; y += p[k][1]; c++; } return [x / c, y / c]; });
  // Wölbung: langsame Welle über die Fläche
  const a1 = n() * 0.05 * K, a2 = n() * 0.05 * K, f1 = 2 + r() * 3, f2 = 2 + r() * 3, h1 = r() * 6, h2 = r() * 6; p = p.map(([x, y]) => [x + Math.sin(y * f1 + h1) * a1, y + Math.sin(x * f2 + h2) * a2]);
  // geschlossene Formen treffen den Anfang nicht genau: zu früh Schluss oder ein Stück darüber hinaus
  if (R.closed) { const e = n() * 0.07 * K; if (e < 0) p = p.slice(0, Math.max(8, Math.round(p.length * (1 + e)))); else p.push(...p.slice(1, 1 + Math.round(p.length * e)).map(([x, y], i) => [x + 0.02 * K * i / 8, y])); }
  // Haken: der Abzug kommt etwas zu früh, die Hand zuckt am Ende nach
  const haken = (vorn) => { if (r() > 0.35 * K) return; const a = r() * 6.283, l = r() * 0.08 * K, q = vorn ? p[0] : p.at(-1), H = []; for (let i = 1; i <= 3; i++) H.push([q[0] + Math.cos(a) * l * i / 3, q[1] + Math.sin(a) * l * i / 3]); if (vorn) p.unshift(...H.reverse()); else p.push(...H); }; haken(true); haken(false);
  // Größe, Seitenverhältnis, Neigung, Zittern
  const g = 0.22 + r() * 0.4, sx = 1 + n() * 0.32 * K, sy = 1 + n() * 0.32 * K, d = n() * 0.24 * K, sch = n() * 0.14 * K, c = Math.cos(d), s = Math.sin(d), z = 0.004 * K; let dx = 0, dy = 0;
  const q = p.map(([x, y]) => { dx = dx * 0.8 + n() * z; dy = dy * 0.8 + n() * z; const X = (x - 0.5) * sx + (y - 0.5) * sch, Y = (y - 0.5) * sy; return { x: (X * c - Y * s + dx) * g, y: (X * s + Y * c + dy) * g }; });
  // Aufnahme wie im Spiel: ein Punkt je 4 mm
  const o = [q[0]]; for (const u of q) if (Math.hypot(u.x - o.at(-1).x, u.y - o.at(-1).y) > 0.004) o.push(u);
  return o;
}
// Gekritzel ohne Sinn: darf nichts auslösen
export function kritzel(r) { let x = 0, y = 0, a = r() * 6.28; const o = []; const l = 0.3 + r() * 1.2; for (let d = 0; d < l; d += 0.006) { a += (r() - 0.5) * 1.1 + (r() < 0.04 ? (r() - 0.5) * 4 : 0); x += Math.cos(a) * 0.006; y += Math.sin(a) * 0.006; o.push({ x, y }); } return o; }
