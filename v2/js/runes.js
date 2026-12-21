import * as ss from '../../sternensiegel/control.js';
// Runen: die Zeichen der Zauber und ihre Erkennung.
// Verglichen wird immer nur mit den Runen der ausgerüsteten Zauber (höchstens 6).
// Koordinaten: Einheitsquadrat, y nach oben.

function circle(n = 40) { const p = []; for (let i = 0; i <= n; i++) { const a = Math.PI / 2 - i / n * Math.PI * 2; p.push([0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5]); } return p; }
function heart() { const p = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2 + Math.PI; const x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); p.push([0.5 + x / 34, 0.55 + y / 34]); } return p; }
function star() { const p = []; for (let i = 0; i <= 5; i++) { const a = Math.PI / 2 + i * (Math.PI * 4 / 5); p.push([0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5]); } return p; }
function spiral(turns = 2) { const p = [], n = Math.round(24 * turns); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2 * turns, r = 0.08 + 0.42 * i / n; p.push([0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r]); } return p; }
function wave() { const p = []; for (let i = 0; i <= 32; i++) { const t = i / 32; p.push([t, 0.5 + Math.sin(t * Math.PI * 3) * 0.3]); } return p; }
function scurve() { const p = []; for (let i = 0; i <= 32; i++) { const t = i / 32; p.push([0.5 + Math.sin(t * Math.PI * 2) * 0.35, 1 - t]); } return p; }
function eight() { const p = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2; p.push([0.5 + Math.sin(t) * 0.5, 0.5 + Math.sin(t * 2) * 0.3]); } return p; }
function moon() { const p = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * 0.25 + i / 24 * Math.PI * 1.5; p.push([0.6 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5]); } return p; }

// line: gerader Strich (nur die Richtung zählt). closed: geschlossene Form (Startpunkt und Richtung egal).
export const RUNES = {
  strich_v: { name: 'Strich senkrecht', line: 90, pts: [[0.5, 1], [0.5, 0]] },
  strich_h: { name: 'Strich waagerecht', line: 0, pts: [[0, 0.5], [1, 0.5]] },
  strich_auf: { name: 'Strich schräg hoch', line: 45, pts: [[0, 0], [1, 1]] },
  strich_ab: { name: 'Strich schräg runter', line: -45, pts: [[0, 1], [1, 0]] },
  dach: { name: 'Dach', pts: [[0, 0], [0.5, 1], [1, 0]] },
  winkel: { name: 'Winkel', pts: [[0, 1], [1, 0.5], [0, 0]] },
  keil: { name: 'Keil', pts: [[1, 1], [0, 0.5], [1, 0]] },
  gamma: { name: 'Gamma', pts: [[0, 0], [0, 1], [1, 1]] },
  sieben: { name: 'Sieben', pts: [[0, 1], [1, 1], [1, 0]] },
  schild: { name: 'Schild', closed: true, pts: [[0, 1], [1, 1], [0.5, 0]] },
  kreis: { name: 'Kreis', closed: true, pts: circle() },
  quadrat: { name: 'Quadrat', closed: true, pts: [[0, 0], [1, 0], [1, 1], [0, 1]] },
  dreieck: { name: 'Dreieck', closed: true, pts: [[0.5, 1], [1, 0], [0, 0]] },
  raute: { name: 'Raute', closed: true, pts: [[0.5, 1], [0.85, 0.5], [0.5, 0], [0.15, 0.5]] },
  sechseck: { name: 'Sechseck', closed: true, pts: [[0.25, 1], [0.75, 1], [1, 0.5], [0.75, 0], [0.25, 0], [0, 0.5]] },
  haus: { name: 'Haus', closed: true, pts: [[0, 0], [1, 0], [1, 0.55], [0.5, 1], [0, 0.55]] },
  herz: { name: 'Herz', closed: true, pts: heart() },
  stern: { name: 'Stern', closed: true, pts: star() },
  sanduhr: { name: 'Sanduhr', closed: true, pts: [[0, 1], [1, 1], [0, 0], [1, 0]] },
  pfeil: { name: 'Pfeil nach oben', pts: [[0.5, 0], [0.5, 1], [0.15, 0.6], [0.5, 1], [0.85, 0.6]] },
  zickzack: { name: 'Zickzack', pts: [[0, 1], [1, 1], [0, 0], [1, 0]] },
  nblitz: { name: 'N-Blitz', pts: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  v: { name: 'V', pts: [[0, 1], [0.5, 0], [1, 1]] },
  w: { name: 'W', pts: [[0, 1], [0.25, 0], [0.5, 0.7], [0.75, 0], [1, 1]] },
  krone: { name: 'Krone', pts: [[0, 0], [0.17, 1], [0.33, 0.3], [0.5, 1], [0.67, 0.3], [0.83, 1], [1, 0]] },
  haken: { name: 'Haken', pts: [[0, 0.5], [0.35, 0], [1, 1]] },
  ecke: { name: 'Ecke', pts: [[0, 1], [0, 0], [1, 0]] },
  torbogen: { name: 'Torbogen', pts: [[0, 0], [0, 0.6], [0.15, 0.9], [0.5, 1], [0.85, 0.9], [1, 0.6], [1, 0]] },
  kelch: { name: 'Kelch', pts: [[0, 1], [0, 0.4], [0.15, 0.1], [0.5, 0], [0.85, 0.1], [1, 0.4], [1, 1]] },
  spirale: { name: 'Spirale', pts: spiral(), alt: [spiral(1.5), spiral(2.5)], mirror: true, spin: 10 },   // beide Drehrichtungen, 1,5 bis 2,5 Windungen, Anfang in jeder Richtung
  welle: { name: 'Welle', pts: wave() },
  skurve: { name: 'S-Kurve', pts: scurve() },
  acht: { name: 'Acht', closed: true, pts: eight() },
  halbmond: { name: 'Halbmond', pts: moon() },
  tropfen: { name: 'Tropfen', closed: true, pts: [[0.5, 1], [0.85, 0.4], [0.75, 0.12], [0.5, 0], [0.25, 0.12], [0.15, 0.4]] },
  auge: { name: 'Auge', closed: true, pts: [[0, 0.5], [0.25, 0.8], [0.5, 0.9], [0.75, 0.8], [1, 0.5], [0.75, 0.2], [0.5, 0.1], [0.25, 0.2]] },
  angelhaken: { name: 'Angelhaken', pts: [[0.7, 1], [0.7, 0.3], [0.55, 0.05], [0.3, 0], [0.1, 0.15], [0.05, 0.4]] },
  schleife: { name: 'Schleife', pts: [[1, 0], [0.4, 0.75], [0.2, 1], [0, 0.75], [0.2, 0.5], [0.4, 0.75], [1, 1]] },
  omega: { name: 'Omega', pts: [[0, 0], [0.3, 0], [0.12, 0.35], [0.15, 0.75], [0.5, 1], [0.85, 0.75], [0.88, 0.35], [0.7, 0], [1, 0]] },
  blatt: { name: 'Blatt', pts: [[0, 0], [0.2, 0.7], [0.6, 1], [1, 1], [1, 0.6], [0.7, 0.2], [0, 0], [0.7, 0.7]] },
  // Runen der Basiszauber der zweiten fünf Magier
  stufe: { name: 'Stufe', pts: [[0, 0], [0.5, 0], [0.5, 1], [1, 1]] },
  emm: { name: 'M', pts: [[0, 0], [0.25, 1], [0.5, 0.35], [0.75, 1], [1, 0]] },
  blitz: { name: 'Blitz', pts: [[0.75, 1], [0.15, 0.45], [0.85, 0.55], [0.25, 0]] },
  fisch: { name: 'Fisch', pts: [[1, 1], [0.3, 0.2], [0, 0.5], [0.3, 0.8], [1, 0]] },
  sigma: { name: 'Sigma', pts: [[1, 1], [0, 1], [0.5, 0.5], [0, 0], [1, 0]] },
  drei: { name: 'Drei', pts: [[0, 1], [0.9, 0.8], [0.3, 0.5], [0.9, 0.22], [0, 0]] },
  fuenf: { name: 'Fünf', pts: [[1, 1], [0, 1], [0, 0.5], [1, 0.5], [1, 0], [0, 0]] },
  tee: { name: 'T', pts: [[0, 1], [1, 1], [0.5, 1], [0.5, 0]] },
  ypsilon: { name: 'Ypsilon', pts: [[0, 1], [0.5, 0.5], [1, 1], [0.5, 0.5], [0.5, 0]] },
  pfeil_r: { name: 'Pfeil nach rechts', pts: [[0, 0.5], [1, 0.5], [0.6, 0.85], [1, 0.5], [0.6, 0.15]] },
};

// ---------------------------------------------------------------- Erkennung ($1-Verfahren, angepasst)
const N = 48, SIZE = 250, HALF_DIAG = 0.5 * Math.sqrt(SIZE * SIZE * 2), PHI = 0.5 * (-1 + Math.sqrt(5));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function pathLength(p) { let d = 0; for (let i = 1; i < p.length; i++) d += dist(p[i], p[i - 1]); return d; }
function resample(points, n) {
  const pts = points.map(p => ({ x: p.x, y: p.y }));
  const I = pathLength(pts) / (n - 1); let D = 0; const out = [{ ...pts[0] }];
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i], pts[i - 1]);
    if (D + d >= I && d > 0) { const t = (I - D) / d; const q = { x: pts[i - 1].x + t * (pts[i].x - pts[i - 1].x), y: pts[i - 1].y + t * (pts[i].y - pts[i - 1].y) }; out.push(q); pts.splice(i, 0, q); D = 0; } else D += d;
  }
  while (out.length < n) out.push({ ...pts[pts.length - 1] });
  return out.slice(0, n);
}
function normalize(points) {
  let pts = resample(points, N);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const w = Math.max(maxX - minX, (maxY - minY) * 0.3, 1e-6), h = Math.max(maxY - minY, (maxX - minX) * 0.3, 1e-6);
  pts = pts.map(p => ({ x: (p.x - minX) * SIZE / w, y: (p.y - minY) * SIZE / h }));
  let cx = 0, cy = 0; for (const p of pts) { cx += p.x; cy += p.y; } cx /= pts.length; cy /= pts.length;
  return pts.map(p => ({ x: p.x - cx, y: p.y - cy }));
}
const rotateBy = (pts, a) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(p => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c })); };
function pathDistance(a, b) { let d = 0; for (let i = 0; i < a.length; i++) d += dist(a[i], b[i]); return d / a.length; }
function bestAngle(pts, tpl, a, b, th) {
  let x1 = PHI * a + (1 - PHI) * b, f1 = pathDistance(rotateBy(pts, x1), tpl), x2 = (1 - PHI) * a + PHI * b, f2 = pathDistance(rotateBy(pts, x2), tpl);
  while (Math.abs(b - a) > th) { if (f1 < f2) { b = x2; x2 = x1; f2 = f1; x1 = PHI * a + (1 - PHI) * b; f1 = pathDistance(rotateBy(pts, x1), tpl); } else { a = x1; x1 = x2; f1 = f2; x2 = (1 - PHI) * a + PHI * b; f2 = pathDistance(rotateBy(pts, x2), tpl); } }
  return Math.min(f1, f2);
}
// Beste Übereinstimmung mit einer Vorlagenliste: grob ohne Drehung über alle, fein (±18°) nur für die drei besten
function bestOf(pts, list) {
  if (list.length <= 3) { let b = Infinity; for (const t of list) b = Math.min(b, bestAngle(pts, t, -Math.PI / 10, Math.PI / 10, Math.PI / 90)); return b; }
  const coarse = list.map(t => [pathDistance(pts, t), t]).sort((a, b) => a[0] - b[0]); let b = coarse[0][0];
  for (let i = 0; i < 3; i++) b = Math.min(b, bestAngle(pts, coarse[i][1], -Math.PI / 10, Math.PI / 10, Math.PI / 90));
  return b;
}
function dense(pts, closed) {
  const v = closed ? [...pts, pts[0]] : pts, out = [];
  for (let i = 0; i < v.length - 1; i++) for (let s = 0; s < 12; s++) { const t = s / 12; out.push({ x: v[i][0] + (v[i + 1][0] - v[i][0]) * t, y: v[i][1] + (v[i + 1][1] - v[i][1]) * t }); }
  out.push({ x: v[v.length - 1][0], y: v[v.length - 1][1] });
  return out;
}
// Merkmale eines Strichs: Zahl der Ecken und mittlere Krümmung (unterscheidet Kreis von Vieleck)
function features(points) {
  const raw = resample(points, N);
  const pts = raw.map((p, i) => { let x = 0, y = 0, c = 0; for (let k = Math.max(0, i - 2); k <= Math.min(raw.length - 1, i + 2); k++) { x += raw[k].x; y += raw[k].y; c++; } return { x: x / c, y: y / c }; });
  const W = 3; let n = 0, inC = false; const turns = [];
  for (let i = W; i < pts.length - W; i++) {
    const ax = pts[i].x - pts[i - W].x, ay = pts[i].y - pts[i - W].y, bx = pts[i + W].x - pts[i].x, by = pts[i + W].y - pts[i].y, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    if (la < 1e-9 || lb < 1e-9) continue;
    const ang = Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb))));
    turns.push(ang);
    if (ang > 1.05) { if (!inC) n++; inC = true; } else if (ang < 0.7) inC = false;
  }
  turns.sort((x, y) => x - y);
  return { corners: n, curvy: turns.length ? turns[Math.floor(turns.length * 0.4)] : 0 };
}

// Vorlagen: offene Formen in beide Richtungen, geschlossene mit jedem Eckpunkt als Start
for (const [id, r] of Object.entries(RUNES)) {
  r.id = id; r.tpl = [];
  if (r.line != null) continue;
  const variants = [];
  if (r.closed) {
    const n = r.pts.length, step = n > 16 ? Math.floor(n / 16) : 1;
    for (let s = 0; s < n; s += step) for (const dir of [1, -1]) { const v = []; for (let k = 0; k < n; k++) v.push(r.pts[((s + dir * k) % n + n) % n]); variants.push(dense(v, true)); }
  } else {
    // offene Formen in beide Richtungen; dazu Varianten (alt) und, wo die Drehrichtung frei ist (mirror), gespiegelt
    const forms = [r.pts, ...(r.alt || [])]; if (r.mirror) for (const f of [...forms]) forms.push(f.map(([x, y]) => [1 - x, y]));
    // spin: die Form darf beliebig gedreht beginnen (Spirale) – Vorlagen in n Drehlagen um die Mitte
    if (r.spin) for (const f of forms.splice(0)) for (let k = 0; k < r.spin; k++) { const a = k / r.spin * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); forms.push(f.map(([x, y]) => [0.5 + (x - 0.5) * c - (y - 0.5) * sn, 0.5 + (x - 0.5) * sn + (y - 0.5) * c])); }
    for (const f of forms) { variants.push(dense(f, false)); variants.push(dense([...f].reverse(), false)); }
  }
  r.tpl = variants.map(normalize);
  r.feat = features(variants[0]);
  // Anfangsstücke (35–85 % der Länge): damit ein halb gezeichnetes Zeichen nicht als kürzere Rune einrastet
  r.pre = [];
  const starts = r.closed ? variants.filter((_, i) => i % Math.max(1, Math.floor(variants.length / 8)) === 0) : r.spin ? variants.filter((_, i) => i % 4 < 2 && (i >> 2) % 2 === 0) : variants;
  for (const v of starts) for (const f of [0.35, 0.5, 0.65, 0.8]) { const cut = cutPath(v, f); if (cut.length >= 4) r.pre.push(normalize(cut)); }
}
function cutPath(pts, f) {
  const L = pathLength(pts) * f, out = [pts[0]]; let d = 0;
  for (let i = 1; i < pts.length; i++) { const s = dist(pts[i], pts[i - 1]); if (d + s >= L) { const t = (L - d) / (s || 1); out.push({ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t }); return out; } d += s; out.push(pts[i]); }
  return out;
}
// Wie gut passt der Strich zum Anfang der Rune id? (0..1; Strich-Runen haben keinen Anfang, der sich verwechseln ließe)
export function prefixScore(points, id) {
  const r = RUNES[id]; if (!r?.pre?.length || points.length < 4) return 0;
  return 1 - bestOf(normalize(points), r.pre) / HALF_DIAG;
}

/**
 * Vergleicht einen Strich (Punkte {x,y}, y nach oben) mit den angegebenen Runen.
 * Ergebnis: { id, score (0..1), margin, straight, closed }
 */
export function matchRunes(points, ids) {
  const res = { id: null, score: 0, margin: 0, straight: 0, closed: false };
  if (points.length < 4) return res;
  const len = pathLength(points), a = points[0], b = points[points.length - 1], gap = dist(a, b);
  if (len < 1e-6) return res;
  res.straight = gap / len;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of points) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const size = Math.max(maxX - minX, maxY - minY);
  res.closed = gap < size * 0.32 && len > size * 2.2;
  const scores = [];
  if (res.straight > 0.875) {
    // Gerader Strich: nur die Richtung zählt
    let ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    for (const id of ids) {
      const r = RUNES[id]; if (r.line == null) continue;
      let d = Math.abs(((ang - r.line) % 180 + 180) % 180); d = Math.min(d, 180 - d);
      scores.push([id, Math.max(0, 1 - d / 75) * (0.9 + 0.1 * Math.min(1, (res.straight - 0.875) / 0.1))]);
    }
  } else if (res.straight < 0.875 && points.length >= 8) {
    const pts = normalize(points), f = features(points);
    for (const id of ids) {
      const r = RUNES[id]; if (r.line != null) continue;
      const best = bestOf(pts, r.tpl);
      let score = 1 - best / HALF_DIAG;
      if (r.closed && !res.closed) score -= 0.12;      // geschlossene Form muss geschlossen sein
      if (!r.closed && res.closed) score -= 0.06;
      score -= Math.max(0, Math.abs(f.corners - r.feat.corners) - 1) * 0.04;
      score -= Math.min(0.14, Math.abs(f.curvy - r.feat.curvy) * 0.45);
      scores.push([id, score]);
    }
  }
  scores.sort((x, y) => y[1] - x[1]);
  if (scores.length) { res.id = scores[0][0]; res.score = scores[0][1]; res.margin = scores.length > 1 ? scores[0][1] - scores[1][1] : 1; }
  return res;
}

// Zeichnet eine Rune auf ein Canvas (für Zauberliste und Beute-Anzeige)
export function drawRune(g, id, x, y, size, color, lw = 0.07,engraving=false) {
  if(!engraving)return ss.rune(g,RUNES[id],x,y,size,color,lw);
  const r = RUNES[id]; if (!r) return;
  const m = size * 0.16, s = size - m * 2;
  const pts = r.closed ? [...r.pts, r.pts[0]] : r.pts;
  const P = pts.map(([px, py]) => [x + m + px * s, y + m + (1 - py) * s]);
  g.save(); g.strokeStyle = color; g.lineWidth = size * lw; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); P.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
  if (!r.closed && r.line == null) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(P[0][0], P[0][1], size * 0.06, 0, 6.3); g.fill(); }
  g.restore();
}
