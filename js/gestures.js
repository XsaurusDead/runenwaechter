// Gestenerkennung für Zaubersprüche.
// Ein vereinfachter "$1 Unistroke Recognizer": Die gezeichnete Linie wird auf 64 Punkte
// neu abgetastet, auf ein Quadrat skaliert, zentriert und mit Vorlagen verglichen.
// Die Erkennung ist absichtlich NICHT drehungsunabhängig (nur ±20°), weil ein "V" und
// ein umgedrehtes "V" verschiedene Zauber sein könnten.

const N = 64;
const SIZE = 250;
const HALF_DIAG = 0.5 * Math.sqrt(SIZE * SIZE * 2);
const PHI = 0.5 * (-1 + Math.sqrt(5));

function pathLength(pts) {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return d;
}

function resample(points, n) {
  const pts = points.map(p => ({ x: p.x, y: p.y }));
  const I = pathLength(pts) / (n - 1);
  let D = 0;
  const out = [{ ...pts[0] }];
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (D + d >= I && d > 0) {
      const t = (I - D) / d;
      const q = { x: pts[i - 1].x + t * (pts[i].x - pts[i - 1].x), y: pts[i - 1].y + t * (pts[i].y - pts[i - 1].y) };
      out.push(q);
      pts.splice(i, 0, q);
      D = 0;
    } else D += d;
  }
  while (out.length < n) out.push({ ...pts[pts.length - 1] });
  return out.slice(0, n);
}

function centroid(pts) {
  let x = 0, y = 0;
  for (const p of pts) { x += p.x; y += p.y; }
  return { x: x / pts.length, y: y / pts.length };
}

function normalize(points) {
  let pts = resample(points, N);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  // Sehr schmale Formen nicht extrem verzerren
  const w = Math.max(maxX - minX, (maxY - minY) * 0.25, 1e-6);
  const h = Math.max(maxY - minY, (maxX - minX) * 0.25, 1e-6);
  pts = pts.map(p => ({ x: (p.x - minX) * SIZE / w, y: (p.y - minY) * SIZE / h }));
  const c = centroid(pts);
  return pts.map(p => ({ x: p.x - c.x, y: p.y - c.y }));
}

function rotateBy(pts, a) {
  const cos = Math.cos(a), sin = Math.sin(a);
  return pts.map(p => ({ x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos }));
}

function pathDistance(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i++) d += Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y);
  return d / a.length;
}

function distanceAtBestAngle(pts, tpl, a, b, threshold) {
  let x1 = PHI * a + (1 - PHI) * b;
  let f1 = pathDistance(rotateBy(pts, x1), tpl);
  let x2 = (1 - PHI) * a + PHI * b;
  let f2 = pathDistance(rotateBy(pts, x2), tpl);
  while (Math.abs(b - a) > threshold) {
    if (f1 < f2) { b = x2; x2 = x1; f2 = f1; x1 = PHI * a + (1 - PHI) * b; f1 = pathDistance(rotateBy(pts, x1), tpl); }
    else { a = x1; x1 = x2; f1 = f2; x2 = (1 - PHI) * a + PHI * b; f2 = pathDistance(rotateBy(pts, x2), tpl); }
  }
  return Math.min(f1, f2);
}

// --- Vorlagen ---------------------------------------------------------------
function poly(vertices, steps = 16) {
  const out = [];
  for (let i = 0; i < vertices.length - 1; i++) {
    const [ax, ay] = vertices[i], [bx, by] = vertices[i + 1];
    for (let s = 0; s < steps; s++) { const t = s / steps; out.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t }); }
  }
  const last = vertices[vertices.length - 1];
  out.push({ x: last[0], y: last[1] });
  return out;
}

function closedVariants(corners) {
  // Jede Ecke als Startpunkt, beide Richtungen
  const res = [];
  const n = corners.length;
  for (let s = 0; s < n; s++) {
    for (const dir of [1, -1]) {
      const v = [];
      for (let k = 0; k <= n; k++) v.push(corners[((s + dir * k) % n + n) % n]);
      res.push(poly(v));
    }
  }
  return res;
}

function circleVariants() {
  const res = [];
  for (let s = 0; s < 8; s++) {
    for (const dir of [1, -1]) {
      const pts = [];
      const start = s * Math.PI / 4;
      for (let i = 0; i <= 48; i++) {
        const a = start + dir * (i / 48) * Math.PI * 2.05;
        pts.push({ x: Math.cos(a), y: Math.sin(a) });
      }
      res.push(pts);
    }
  }
  return res;
}

const RAW_TEMPLATES = {
  kreis: circleVariants(),
  zickzack: [
    poly([[0, 1], [1, 1], [0, 0], [1, 0]]),           // Z
    poly([[1, 1], [0, 1], [1, 0], [0, 0]]),           // gespiegeltes Z
    poly([[1, 0], [0, 0], [1, 1], [0, 1]]),           // Z rückwärts
    poly([[0.65, 1], [0.2, 0.5], [0.8, 0.5], [0.35, 0]]), // Blitz
    poly([[0.35, 1], [0.8, 0.5], [0.2, 0.5], [0.65, 0]]), // Blitz gespiegelt
    poly([[0, 1], [0.6, 0.6], [0.3, 0.4], [1, 0]]),       // schräger Blitz
    poly([[1, 1], [0.4, 0.6], [0.7, 0.4], [0, 0]]),
  ],
  v: [
    poly([[0, 1], [0.5, 0], [1, 1]]),
    poly([[1, 1], [0.5, 0], [0, 1]]),
  ],
  dreieck: closedVariants([[0.5, 1], [1, 0], [0, 0]]),
  quadrat: closedVariants([[0, 0], [1, 0], [1, 1], [0, 1]]),
};

const TEMPLATES = [];
for (const [name, list] of Object.entries(RAW_TEMPLATES)) {
  for (const pts of list) TEMPLATES.push({ name, pts: normalize(pts) });
}

// Zählt scharfe Richtungswechsel (Ecken) – hilft, Kreis und Quadrat zu unterscheiden.
function countCorners(points) {
  const raw = resample(points, N);
  // Glätten, damit Zittern der Hand nicht als Ecke zählt
  const pts = raw.map((p, i) => {
    let x = 0, y = 0, c = 0;
    for (let k = Math.max(0, i - 2); k <= Math.min(raw.length - 1, i + 2); k++) { x += raw[k].x; y += raw[k].y; c++; }
    return { x: x / c, y: y / c };
  });
  const W = 4;
  let corners = 0, inCorner = false;
  for (let i = W; i < pts.length - W; i++) {
    const ax = pts[i].x - pts[i - W].x, ay = pts[i].y - pts[i - W].y;
    const bx = pts[i + W].x - pts[i].x, by = pts[i + W].y - pts[i].y;
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    if (la < 1e-9 || lb < 1e-9) continue;
    const ang = Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb))));
    if (ang > 1.05) { if (!inCorner) corners++; inCorner = true; }
    else if (ang < 0.7) inCorner = false;
  }
  return corners;
}
const CORNER_RANGE = { kreis: [0, 1], quadrat: [2, 5], dreieck: [1, 4], v: [1, 2], zickzack: [1, 4] };

/**
 * Erkennt eine 2D-Geste. points: [{x,y}] mit y nach oben.
 * Gibt {name, score} zurück (name = null, wenn nichts passt).
 */
export function recognize(points) {
  if (points.length < 8) return { name: null, score: 0 };
  const pts = normalize(points);
  let best = Infinity, bestName = null, second = Infinity;
  const perName = {};
  for (const t of TEMPLATES) {
    const d = distanceAtBestAngle(pts, t.pts, -Math.PI / 9, Math.PI / 9, Math.PI / 90);
    if (!(t.name in perName) || d < perName[t.name]) perName[t.name] = d;
  }
  const corners = countCorners(points);
  for (const name in perName) {
    const [lo, hi] = CORNER_RANGE[name];
    const off = corners < lo ? lo - corners : corners > hi ? corners - hi : 0;
    perName[name] += off * 0.07 * HALF_DIAG;
  }
  for (const [name, d] of Object.entries(perName)) {
    if (d < best) { second = best; best = d; bestName = name; }
    else if (d < second) second = d;
  }
  const score = 1 - best / HALF_DIAG;
  const margin = (second - best) / HALF_DIAG;
  if (score < 0.74 || margin < 0.015) return { name: null, score, guess: bestName };
  return { name: bestName, score, corners };
}

export function strokeLength(points) { return pathLength(points); }

// Kleine Vorschaubilder der Gesten (für Zauberbuch / HUD)
export const ICONS = {
  kreis: circleVariants()[5].map(p => [p.x * 0.5 + 0.5, p.y * 0.5 + 0.5]),
  zickzack: [[0.65, 1], [0.2, 0.5], [0.8, 0.5], [0.35, 0]],
  v: [[0, 1], [0.5, 0], [1, 1]],
  dreieck: [[0.5, 1], [1, 0], [0, 0], [0.5, 1]],
  quadrat: [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]],
  tippen: null,
};
