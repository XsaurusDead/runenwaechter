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
function loops() { const p = []; for (let i = 0; i <= 54; i++) { const t = -0.35 + i / 54 * (Math.PI * 6 + 0.7) - Math.PI * 0; p.push([0.5 + (t / (Math.PI * 6) - 0.5) * 0.72 - Math.sin(t) * 0.14, 0.5 - Math.cos(t) * 0.38]); } return p; }
function clover() { const p = []; for (let i = 0; i < 42; i++) { const a = i / 42 * Math.PI, r = 0.56 * Math.sin(3 * a); p.push([0.5 + Math.cos(a) * r, 0.42 + Math.sin(a) * r]); } return p; }
function ringplanet() { const p = []; for (let i = 0; i <= 30; i++) { const a = Math.PI * 0.25 - i / 30 * Math.PI * 2; p.push([0.5 + Math.cos(a) * 0.36, 0.5 + Math.sin(a) * 0.36]); } p.push([1, 1], [0, 0]); return p; }
function sonnenauge() { const p = []; for (let i = 0; i <= 12; i++) { const u = i / 12; p.push([u, 0.5 + 0.42 * Math.sin(u * Math.PI)]); } for (let i = 1; i <= 12; i++) { const u = 1 - i / 12; p.push([u, 0.5 - 0.42 * Math.sin(u * Math.PI)]); } for (let i = 0; i <= 14; i++) { const a = Math.PI - i / 14 * Math.PI * 2; p.push([0.5 + Math.cos(a) * 0.17, 0.5 + Math.sin(a) * 0.17]); } return p; }
function eightV() { return eight().map(([x, y]) => [0.5 + (y - 0.5) * 1.15, x]); }
function sickle() { const p = []; for (let i = 0; i <= 18; i++) { const a = Math.PI * (0.32 + i / 18 * 1.36); p.push([0.62 + Math.cos(a) * 0.55, 0.5 + Math.sin(a) * 0.52]); } for (let i = 1; i < 12; i++) { const a = Math.PI * (1.62 - i / 12 * 1.24); p.push([0.9 + Math.cos(a) * 0.45, 0.5 + Math.sin(a) * 0.45]); } return p; }
const loopTop = (() => { const p = [[0.5, 0], [0.5, 0.46]]; for (let i = 1; i <= 18; i++) { const a = -Math.PI / 2 + i / 18 * Math.PI * 2; p.push([0.5 + Math.cos(a) * 0.3, 0.73 + Math.sin(a) * 0.27]); } return p; })();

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
  auge: { name: 'Auge mit Träne', pts: [[0, 0.62], [0.22, 0.88], [0.5, 1], [0.78, 0.88], [1, 0.62], [0.78, 0.4], [0.5, 0.32], [0.22, 0.4], [0, 0.62], [0.12, 0.2], [0.4, 0]] },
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
  // Runen der 25 neuen und der fünf mythischen Zauber
  treppe: { name: 'Treppe', pts: [[0, 1], [0, 0.66], [0.33, 0.66], [0.33, 0.33], [0.66, 0.33], [0.66, 0], [1, 0]] },
  fahne: { name: 'Fahne', pts: [[0, 0], [0, 1], [1, 0.74], [0, 0.48]] },
  schluessel: { name: 'Schlüssel', pts: loopTop },
  vier: { name: 'Vier', pts: [[0.7, 0], [0.7, 1], [0, 0.35], [1, 0.35]] },
  raido: { name: 'R-Rune', pts: [[0, 0], [0, 1], [0.8, 0.77], [0, 0.5], [0.9, 0]] },
  kreuz: { name: 'Kreuzband', pts: [[0, 1], [1, 0], [1, 1], [0, 0]] },
  othala: { name: 'Odal', pts: [[0, 0], [0.85, 0.65], [0.5, 1], [0.15, 0.65], [1, 0]] },
  falter: { name: 'Falter', closed: true, pts: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  pilz: { name: 'Pilz', closed: true, pts: [[0.36, 0], [0.36, 0.45], [0, 0.45], [0.12, 0.85], [0.5, 1], [0.88, 0.85], [1, 0.45], [0.64, 0.45], [0.64, 0]] },
  locken: { name: 'Locken', pts: loops() },
  zinne: { name: 'Zinnen', pts: [[0, 0], [0, 1], [0.33, 1], [0.33, 0.35], [0.67, 0.35], [0.67, 1], [1, 1], [1, 0]] },
  natter: { name: 'Natter', pts: [[0, 1], [1, 0.8], [0, 0.6], [1, 0.4], [0, 0.2], [1, 0]] },
  hammer: { name: 'Hammer', pts: [[0.5, 0], [0.5, 0.52], [0, 0.52], [0, 1], [1, 1], [1, 0.52], [0.5, 0.52]] },
  hut: { name: 'Zauberhut', pts: [[0, 0], [0.3, 0], [0.5, 1], [0.7, 0], [1, 0]] },
  trichter: { name: 'Trichter', pts: [[0, 1], [0.3, 1], [0.5, 0], [0.7, 1], [1, 1]] },
  puls: { name: 'Herzschlag', pts: [[0, 0.4], [0.3, 0.4], [0.42, 1], [0.58, 0], [0.7, 0.4], [1, 0.4]] },
  kleeblatt: { name: 'Kleeblatt', closed: true, pts: clover() },
  achter: { name: 'Stehende Acht', closed: true, pts: eightV() },
  berkana: { name: 'B-Rune', closed: true, pts: [[0, 0], [0, 1], [0.85, 0.76], [0, 0.5], [1, 0.25]] },
  schwert: { name: 'Schwert', pts: [[0, 0.68], [1, 0.68], [0.5, 1], [0.5, 0]] },
  labyrinth: { name: 'Labyrinth', pts: [[0, 0], [0, 1], [1, 1], [1, 0], [0.32, 0], [0.32, 0.66], [0.68, 0.66], [0.68, 0.33]] },
  sichelmond: { name: 'Blutsichel', closed: true, pts: sickle() },
  klauen: { name: 'Klauen', pts: [[0, 1], [0.1, 0.35], [0.33, 1], [0.5, 0], [0.67, 1], [0.9, 0.35], [1, 1]] },
  // Runen der fünf göttlichen Zauber
  saturn: { name: 'Ringplanet', pts: ringplanet() },
  weltesche: { name: 'Weltesche', pts: [[0, 0], [0.5, 0.3], [0.5, 0.62], [0, 1], [1, 1], [0.5, 0.62], [0.5, 0.3], [1, 0]] },
  sonnenauge: { name: 'Sonnenauge', pts: sonnenauge() },
  dreizack: { name: 'Dreizack', pts: [[0, 1], [0, 0.55], [1, 0.55], [1, 1], [0.5, 1], [0.5, 0]] },
  ahnenkrone: { name: 'Ahnenkrone', pts: [[0, 0], [0, 1], [0.27, 0.52], [0.5, 1], [0.73, 0.52], [1, 1], [1, 0]] },
  ewig: { name: 'Zeitknoten', pts: [[0, 1], [1, 0.62], [0.5, 0.38], [0, 0.62], [1, 1], [1, 0.5], [0.5, 0], [0, 0.5]] },
};

// ---------------------------------------------------------------- Erkennung
// Zeichnung und Vorlage werden elastisch verglichen (dynamische Zeitnormierung über den Weg): Lage UND Strichrichtung zählen. Ein zu kurzer Schenkel oder
// eine verrutschte Ecke verschiebt die Zuordnung nur, statt die ganze Rune zu verwerfen. Vorher werden Haken am Anfang und Ende sowie das Stück abgeschnitten,
// mit dem man eine geschlossene Form überzeichnet. Geprüft wird mit tools/runen/pruef.mjs (menschlich krumme Zeichnungen in drei Stufen).
const N = 48, BAND = 7, DREH = [-20, -10, 0, 10, 20].map(g => g * Math.PI / 180), DREHKOST = [0.012, 0.003, 0, 0.003, 0.012];
const GL = 0.62, GR = 0.38;   // Gewicht von Lage und Richtung
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function pathLength(p) { let d = 0; for (let i = 1; i < p.length; i++) d += dist(p[i], p[i - 1]); return d; }
function resample(pts, n) {
  const I = pathLength(pts) / (n - 1), out = [{ x: pts[0].x, y: pts[0].y }]; let D = 0, a = pts[0];
  for (let i = 1; i < pts.length && out.length < n; i++) {
    const b = pts[i]; let d = dist(a, b);
    while (D + d >= I && d > 0 && out.length < n) { const t = (I - D) / d; a = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; out.push(a); D = 0; d = dist(a, b); }
    D += d; a = b;
  }
  while (out.length < n) out.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
  return out;
}
const glatt = (p, w = 1) => p.map((_, i) => { let x = 0, y = 0, c = 0; const h = Math.min(w, i, p.length - 1 - i); for (let k = i - h; k <= i + h; k++) { x += p[k].x; y += p[k].y; c++; } return { x: x / c, y: y / c }; });
// Fertige Vergleichsform: auf ein Einheitskästchen gebracht (schmale Formen bleiben schmal), Mitte = Schwerpunkt; dazu die Richtung an jedem Punkt
function form(raw, w = 0) {
  const c = Math.cos(w), s = Math.sin(w), X = new Float32Array(N), Y = new Float32Array(N), U = new Float32Array(N), W = new Float32Array(N);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < N; i++) { const p = raw[i], x = X[i] = p.x * c - p.y * s, y = Y[i] = p.x * s + p.y * c; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const kx = 1 / Math.max(x1 - x0, (y1 - y0) * 0.3, 1e-6), ky = 1 / Math.max(y1 - y0, (x1 - x0) * 0.3, 1e-6); let mx = 0, my = 0;
  for (let i = 0; i < N; i++) { mx += X[i] *= kx; my += Y[i] *= ky; } mx /= N; my /= N;
  for (let i = 0; i < N; i++) { X[i] -= mx; Y[i] -= my; }
  for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy) || 1; U[i] = dx / l; W[i] = dy / l; }
  return { X, Y, U, W };
}
const grob = (a, b) => { let d = 0; for (let i = 0; i < N; i += 2) d += Math.hypot(a.X[i] - b.X[i], a.Y[i] - b.Y[i]) + 0.22 * (1 - a.U[i] * b.U[i] - a.W[i] * b.W[i]); return d * 2 / N; };
let Z0 = new Float32Array(N), Z1 = new Float32Array(N), L0 = new Uint8Array(N), L1 = new Uint8Array(N);
// Elastischer Abstand: 0 = gleich. Die Zuordnung darf höchstens BAND Punkte vor- oder nachlaufen
function abstand(a, b, bis = Infinity) {
  Z0.fill(Infinity);
  for (let i = 0; i < N; i++) {
    Z1.fill(Infinity); let kl = Infinity; const j0 = Math.max(0, i - BAND), j1 = Math.min(N - 1, i + BAND);
    for (let j = j0; j <= j1; j++) {
      const dx = a.X[i] - b.X[j], dy = a.Y[i] - b.Y[j], k = GL * 2 * Math.sqrt(dx * dx + dy * dy) + GR * 0.5 * (1 - a.U[i] * b.U[j] - a.W[i] * b.W[j]);
      let v, l; if (!i && !j) { v = 0; l = 0; } else { v = i && j ? Z0[j - 1] : Infinity; l = i && j ? L0[j - 1] : 0; if (i && Z0[j] + 0.012 < v) { v = Z0[j] + 0.012; l = L0[j]; } if (j && Z1[j - 1] + 0.012 < v) { v = Z1[j - 1] + 0.012; l = L1[j - 1]; } }
      Z1[j] = v + k; L1[j] = Math.min(255, l + 1); if (Z1[j] < kl) kl = Z1[j];
    }
    if (kl / N > bis) return kl / N;
    [Z0, Z1] = [Z1, Z0]; [L0, L1] = [L1, L0];
  }
  return Z0[N - 1] / L0[N - 1];
}
// Bester Abstand der Zeichnung (in fünf Drehlagen) zu einer Vorlagenliste: grob über alle, genau nur für die besten drei Paare
function bestOf(F, list) {
  const best = []; const n = F.length;
  for (const t of list) for (let k = 0; k < n; k++) { const g = grob(F[k], t) + (n > 1 ? DREHKOST[k] : 0); if (best.length < 4 || g < best[best.length - 1][0]) { best.push([g, k, t]); best.sort((x, y) => x[0] - y[0]); if (best.length > 4) best.pop(); } }
  let b = Infinity; for (const [, k, t] of best) b = Math.min(b, abstand(F[k], t, b) + (n > 1 ? DREHKOST[k] : 0)); return b;
}
const lagen = (raw) => DREH.map(w => form(raw, w));
function dense(pts, closed) {
  const v = closed ? [...pts, pts[0]] : pts, out = [];
  for (let i = 0; i < v.length - 1; i++) for (let s = 0; s < 12; s++) { const t = s / 12; out.push({ x: v[i][0] + (v[i + 1][0] - v[i][0]) * t, y: v[i][1] + (v[i + 1][1] - v[i][1]) * t }); }
  out.push({ x: v[v.length - 1][0], y: v[v.length - 1][1] });
  return out;
}
// Merkmale eines Strichs: Zahl der Ecken und mittlere Krümmung (unterscheidet Kreis von Vieleck)
function features(points) {
  const pts = glatt(resample(points, N), 2);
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
// Haken am Anfang und Ende: Der Abzug kommt etwas zu früh, die Hand zuckt beim Loslassen. Ein scharfer Knick innerhalb der ersten oder letzten 9 % des Wegs fällt weg
function ohneHaken(q) {
  const m = q.length, k = Math.max(2, Math.round(m * 0.09)), R = (i, j) => Math.atan2(q[j].y - q[i].y, q[j].x - q[i].x), dw = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  let a = 0, b = m - 1; const s = Math.max(2, Math.round(m * 0.05));
  for (let i = 1; i <= k; i++) if (dw(R(0, i), R(i, i + s)) > 0.95) a = i;
  for (let i = 1; i <= k; i++) if (dw(R(m - 1 - i - s, m - 1 - i), R(m - 1 - i, m - 1)) > 0.95) b = m - 1 - i;
  return a || b < m - 1 ? q.slice(a, b + 1) : null;
}
// Geschlossene Form: Wo kommt der Strich dem Anfang wieder am nächsten? Was darüber hinausgeht, fällt weg; ein kleiner Spalt wird geschlossen
function ring(q, size) {
  const m = q.length; let bi = 0, bj = m - 1, bd = Infinity;
  for (let i = 0; i < m * 0.16; i++) for (let j = Math.floor(m * 0.8); j < m; j++) { const d = dist(q[i], q[j]) + (i + m - 1 - j) * size * 0.002; if (d < bd) { bd = d; bi = i; bj = j; } }
  // Stiel: Wie weit ragt das Abgeschnittene aus der Form heraus? Beim Überzeichnen liegt es auf der Linie, bei Schlüssel, Hammer oder Fahne steht es ab
  let stiel = 0; const ab = (k) => { let d = Infinity; for (let i = bi; i <= bj; i += 2) d = Math.min(d, dist(q[i], q[k])); stiel = Math.max(stiel, d); }; for (let k = 0; k < bi; k += 2) ab(k); for (let k = m - 1; k > bj; k -= 2) ab(k);
  const o = q.slice(bi, bj + 1); o.push(o[0]); return { q: o, spalt: bd / size, stiel: stiel / size };
}

// Vorlagen: offene Formen in beide Richtungen, geschlossene mit jedem Eckpunkt als Start
for (const [id, r] of Object.entries(RUNES)) {
  r.id = id; r.tpl = [];
  if (r.line != null) continue;
  const variants = [];
  if (r.closed) for (const f of [r.pts, ...(r.alt || [])]) {
    const n = f.length, step = n > 12 ? n / 12 : 1;
    for (let s = 0; s < n - 0.01; s += step) for (const dir of [1, -1]) { const v = []; for (let k = 0; k < n; k++) v.push(f[((Math.round(s) + dir * k) % n + n) % n]); variants.push(dense(v, true)); }
  } else {
    // offene Formen in beide Richtungen; dazu Varianten (alt) und, wo die Drehrichtung frei ist (mirror), gespiegelt
    const forms = [r.pts, ...(r.alt || [])]; if (r.mirror) for (const f of [...forms]) forms.push(f.map(([x, y]) => [1 - x, y]));
    // spin: die Form darf beliebig gedreht beginnen (Spirale) – Vorlagen in n Drehlagen um die Mitte
    if (r.spin) for (const f of forms.splice(0)) for (let k = 0; k < r.spin; k++) { const a = k / r.spin * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); forms.push(f.map(([x, y]) => [0.5 + (x - 0.5) * c - (y - 0.5) * sn, 0.5 + (x - 0.5) * sn + (y - 0.5) * c])); }
    for (const f of forms) { variants.push(dense(f, false)); variants.push(dense([...f].reverse(), false)); }
  }
  // Ecken wie von Hand leicht gerundet
  const roh = (v) => glatt(resample(v, N));
  r.tpl = variants.map(v => form(roh(v)));
  r.feat = features(variants[0]);
  // Anfangsstücke (35–85 % der Länge): damit ein halb gezeichnetes Zeichen nicht als kürzere Rune einrastet
  r.pre = [];
  const starts = r.closed ? variants.filter((_, i) => i % Math.max(1, Math.floor(variants.length / 8)) === 0) : r.spin ? variants.filter((_, i) => i % 4 < 2 && (i >> 2) % 2 === 0) : variants;
  for (const v of starts) for (const f of [0.35, 0.5, 0.65, 0.8]) { const cut = cutPath(v, f); if (cut.length >= 4) r.pre.push(form(roh(cut))); }
}
function cutPath(pts, f) {
  const L = pathLength(pts) * f, out = [pts[0]]; let d = 0;
  for (let i = 1; i < pts.length; i++) { const s = dist(pts[i], pts[i - 1]); if (d + s >= L) { const t = (L - d) / (s || 1); out.push({ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t }); return out; } d += s; out.push(pts[i]); }
  return out;
}
const PUNKTE = (d) => Math.max(0, 1 - d * 2.1);   // Abstand -> Güte 0..1
// Wie gut passt der Strich zum Anfang der Rune id? (0..1; Strich-Runen haben keinen Anfang, der sich verwechseln ließe)
export function prefixScore(points, id) {
  const r = RUNES[id]; if (!r?.pre?.length || points.length < 4) return 0;
  return PUNKTE(bestOf([form(glatt(resample(points, N)))], r.pre));
}

/**
 * Vergleicht einen Strich (Punkte {x,y}, y nach oben) mit den angegebenen Runen.
 * Ergebnis: { id, score (0..1), margin, straight, closed }
 */
export function matchRunes(points, ids) {
  const res = { id: null, score: 0, margin: 0, straight: 0, closed: false };
  if (points.length < 4) return res;
  const len = pathLength(points); if (len < 1e-6) return res;
  // Gerade? Ein Haken am Ende zählt nicht mit
  let q = glatt(resample(points, 96)), kurz = ohneHaken(q);
  const gerade = (p) => dist(p[0], p[p.length - 1]) / (pathLength(p) || 1), g0 = gerade(q), g1 = kurz ? gerade(kurz) : 0, Lq = g1 > g0 ? kurz : q;
  res.straight = Math.max(g0, g1);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of q) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const size = Math.max(maxX - minX, maxY - minY), R = ring(q, size);
  res.closed = R.spalt < 0.3 && len > size * 2.1;
  const scores = [];
  if (res.straight > 0.86) {
    // Gerader Strich: nur die Richtung zählt
    const a = Lq[0], b = Lq[Lq.length - 1], ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    for (const id of ids) {
      const r = RUNES[id]; if (r.line == null) continue;
      let d = Math.abs(((ang - r.line) % 180 + 180) % 180); d = Math.min(d, 180 - d);
      scores.push([id, Math.max(0, 1 - d / 75) * (0.9 + 0.1 * Math.min(1, (res.straight - 0.86) / 0.1))]);
    }
  }
  if (res.straight < 0.9) {
    // Offene Runen: die Zeichnung mit und ohne Haken, geschlossene: als Ring
    const offen = [lagen(glatt(resample(q, N)))]; if (kurz) offen.push(lagen(glatt(resample(kurz, N))));
    const zu = R.spalt < 0.42 && len > size * 1.9 ? lagen(glatt(resample(R.q, N))) : null, f = features(points), fr = zu ? features(R.q) : f;
    for (const id of ids) {
      const r = RUNES[id]; if (r.line != null) continue;
      let d = Infinity; for (const F of offen) d = Math.min(d, bestOf(F, r.tpl)); if (r.closed && zu) d = Math.min(d, bestOf(zu, r.tpl) + Math.max(0, R.spalt - 0.12) * 0.12 + Math.max(0, R.stiel - 0.1) * 0.5);
      let score = PUNKTE(d); const F = r.closed && zu ? fr : f;
      if (r.closed && !zu) score -= 0.12;                    // geschlossene Form muss (fast) geschlossen sein
      if (!r.closed && res.closed && R.spalt < 0.12) score -= 0.03;
      score -= Math.max(0, Math.abs(F.corners - r.feat.corners) - 1) * 0.015;
      score -= Math.min(0.08, Math.max(0, Math.abs(F.curvy - r.feat.curvy) - 0.03) * 0.3);
      scores.push([id, score]);
    }
  }
  scores.sort((x, y) => y[1] - x[1]);
  if (scores.length) { res.id = scores[0][0]; res.score = scores[0][1]; res.margin = scores.length > 1 ? scores[0][1] - scores[1][1] : 1; }
  return res;
}
// Reicht das zum Einrasten? Die eigenen Basiszauber des Magiers sind nachsichtiger; je klarer der Abstand zur zweitbesten Rune, desto weniger Formtreue wird verlangt
export function annahme(res, basis) {
  if (!res.id) return false; const strich = RUNES[res.id].line != null;
  const ease = Math.min(0.1, Math.max(0, res.margin - 0.08) * 0.5);
  return res.score >= (strich ? 0.66 : basis ? 0.72 : 0.78) - ease && res.margin >= (basis ? 0.012 : 0.02);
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
