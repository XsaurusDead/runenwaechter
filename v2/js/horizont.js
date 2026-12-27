// Horizontlinie des Geländes rund um das Auge, für jede Richtung und jede Entfernung: die größte Steigung, bis zu der das Gelände davor reicht. Zwei Fragen:
// 1. Steht ein Kasten ganz hinter einem Hügel? Dann ist er nicht zu sehen (gilt auch für das Gelände selbst).
//    Große Bauwerke und Felsen verdecken ebenso (bauten).
// 2. Ragt er über die Linie in den Himmel? Was ganz im Dunst liegt, hat genau dessen Farbe und ist nur als Umriss vor dem Himmel zu sehen. cells.js lässt alles andere dort weg.
// Hängt am Nebel der Welt (scene.fog.horizont); fehlt es, wird nichts davon weggelassen. Alles rechnet zur sicheren Seite: Gelände 0,4 m tiefer, Auge 0,35 m höher, als es ist.
const N = 160, NAH = 9, WEIT = 700, TIEFER = 0.4, HOEHER = 0.35;
const RINGE = []; for (let d = NAH; d < WEIT; d += Math.max(4, d * 0.08)) RINGE.push(d);
const M = RINGE.length, BIS = new Uint8Array(WEIT + 1); for (let d = 0, j = 0; d <= WEIT; d++) { while (j + 1 < M && RINGE[j + 1] <= d) j++; BIS[d] = j; }
const SI = Array.from({ length: N }, (_, k) => Math.sin(k / N * Math.PI * 2)), CO = Array.from({ length: N }, (_, k) => Math.cos(k / N * Math.PI * 2));

export class Horizont {
  // H(x, z): Geländehöhe, mass: Kantenlänge des Geländes in Metern (Mitte im Ursprung), teile: Stützstellen je Kante. zu(x, y, z): true, wenn das Auge in einem Raum steht, in dem das Gelände ein Loch hat
  constructor(H, mass, teile = 128, zu = null) {
    const n = this.n = teile + 1, F = this.feld = new Float32Array(n * n), s = this.s = mass / teile; this.halb = mass / 2; this.zu = zu;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) F[j * n + i] = H(i * s - this.halb, j * s - this.halb) || 0;
    this.linie = new Float32Array(N * M); this.land = new Float32Array(N); this.dazu = new Float32Array(N * M); this.kasten = []; this.x = this.y = this.z = 1e9; this.nr = 0; this.frei = false;
  }
  hoehe(x, z) {
    const n = this.n, u = (x + this.halb) / this.s, v = (z + this.halb) / this.s; if (!(u >= 0 && v >= 0 && u < n - 1 && v < n - 1)) return -1e9;
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, F = this.feld, o = j * n + i; return (F[o] * (1 - a) + F[o + 1] * a) * (1 - b) + (F[o + n] * (1 - a) + F[o + n + 1] * a) * b;
  }
  // Bauwerke und Felsen als weitere Hügel: blickdichte Kerne (kerne.js) aus der Mitschrift des Weltbaus (GESETZT in assets.js). Kasten: [x, z, cos, sin, x0, x1, z0, z1, Oberkante, Umkreis]
  bauten(liste, kerne) {
    for (const { n, m } of liste) { const K = kerne[n]; if (!K || !m || m.length < 16 || Math.abs(m[1]) + Math.abs(m[9]) + Math.abs(m[4]) + Math.abs(m[6]) > 0.02) continue;   // nur aufrecht Stehendes
      const k = Math.hypot(m[0], m[2]), c = m[0] / k, w = -m[2] / k, ky = m[5], kz = Math.hypot(m[8], m[10]);
      for (const [x0, x1, z0, z1, y1] of K) { const q = [m[12], m[14], c, w, x0 * k, x1 * k, z0 * kz, z1 * kz, m[13] + y1 * ky]; if (Math.hypot(q[5] - q[4], q[7] - q[6]) < 2.5) continue;
        let gut = q[8] > this.hoehe(m[12], m[14]) + 2; for (const [a, b] of [[4, 6], [4, 7], [5, 6], [5, 7]]) if (this.hoehe(q[0] + q[a] * c + q[b] * w, q[1] - q[a] * w + q[b] * c) < m[13] - 0.3) gut = false;   // steht frei über dem Boden: darunter hindurch könnte man sehen
        if (gut) this.kasten.push(q); } }
    this.x = 1e9; return this.kasten.length;
  }
  // Steigung, bis zu der jeder Kasten verdeckt, für alle Richtungen, in denen er ganz im Weg steht; gilt ab seiner Rückseite. Ränder 0,6 m schmaler: So weit darf sich das Auge bewegen, bevor neu gerechnet wird
  haeuser(x, y, z) {
    const D = this.dazu.fill(-1e9), a = y + TIEFER + HOEHER, ST = N / (Math.PI * 2); for (const [mx, mz, c, w, x0, x1, z0, z1, y1] of this.kasten) {
      const dx = x - mx, dz = z - mz, ex = dx * c - dz * w, ez = dx * w + dz * c, h = y1 - a; if (ex > x0 - 0.7 && ex < x1 + 0.7 && ez > z0 - 0.7 && ez < z1 + 0.7) continue;   // Auge im Bauwerk
      const qx = (x0 + x1) / 2 - ex, qz = (z0 + z1) / 2 - ez, mitte = Math.atan2(qx * c + qz * w, qz * c - qx * w); let u = 9, v = -9; for (let i = 0; i < 4; i++) { const lx = (i & 1 ? x1 : x0) - ex, lz = (i & 2 ? z1 : z0) - ez; let g = Math.atan2(lx * c + lz * w, lz * c - lx * w) - mitte; if (g > Math.PI) g -= Math.PI * 2; else if (g < -Math.PI) g += Math.PI * 2; const r = 0.6 / Math.max(0.61, Math.hypot(lx, lz)); if (g + r < u) u = g + r; if (g - r > v) v = g - r; }
      for (let k = Math.ceil((mitte + u) * ST), e = Math.floor((mitte + v) * ST); k <= e; k++) { const i = ((k % N) + N) % N, rx = SI[i] * c - CO[i] * w, rz = SI[i] * w + CO[i] * c; let t0 = 0, t1 = 1e9;
        for (const [o, d, lo, hi] of [[ex, rx, x0, x1], [ez, rz, z0, z1]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) t1 = -1; continue; } const p = (lo - o) / d, q = (hi - o) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
        if (t1 <= t0) continue; const t = h > 0 ? h / (t0 + 0.6) : h / (t1 + 0.6), ab = t1 + 0.6; let j = ab <= NAH ? 0 : ab >= WEIT ? M : BIS[Math.floor(ab)]; if (j < M && RINGE[j] < ab) j++; if (j < M && t > D[i * M + j]) D[i * M + j] = t; } }
  }
  // Linie für diesen Augpunkt, neu nach einem halben Meter Weg. nr zählt mit: Antworten auf frage() gelten, solange sie gleich bleibt (nie 0)
  setze(x, y, z) {
    if (Math.abs(x - this.x) < 0.5 && Math.abs(z - this.z) < 0.5 && y < this.y + 0.3 && y > this.y - 0.6) return; this.x = x; this.y = y; this.z = z; this.nr = this.nr % 65535 + 1;
    this.frei = y < this.hoehe(x, z) - 0.2 || !!this.zu?.(x, y, z); if (this.frei) return;   // unter der Erde oder in einem Raum: nichts weglassen
    const L = this.linie, D = this.dazu, haus = this.kasten.length > 0, a = y + TIEFER + HOEHER; if (haus) this.haeuser(x, y, z); for (let k = 0; k < N; k++) {
      const dx = SI[k], dz = CO[k]; let m = -1e9, g = -1e9;
      for (let j = 0, o = k * M; j < M; j++, o++) { const d = RINGE[j], h = this.hoehe(x + dx * d, z + dz * d), t = (h - a) / d; if (t > m) m = t; if (t > g) g = t; if (haus && D[o] > m) m = D[o]; L[o] = m; } this.land[k] = g;
    }
  }
  // Kasten gegenüber dem Auge (x0…x1, Oberkante y1, z0…z1). Antwort: 1 = steht hinter einem Hügel, 2 = ragt nicht in den Himmel (3 = beides)
  frage(x0, x1, y1, z0, z1) {
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, r = Math.hypot(x1 - x0, z1 - z0) / 2, d = Math.hypot(mx, mz); if (this.frei || d < r + NAH) return 0;
    const t = y1 / (y1 > 0 ? d - r : d + r), w = Math.atan2(mx, mz) / (Math.PI * 2) * N, b = Math.asin(r / d) / (Math.PI * 2) * N, L = this.linie, v = BIS[Math.min(WEIT, Math.floor(d - r))]; let q = 3;
    for (let k = Math.floor(w - b), e = Math.ceil(w + b); k <= e && q; k++) { const o = ((k % N) + N) % N * M; if (t > L[o + v]) q &= 2; if (t > this.land[o / M]) q &= 1; }
    if (q & 1 && y1 + this.y < this.hoehe(this.x + mx, this.z + mz) + 0.3) q &= 2;   // liegt selbst in der Erde (Höhleneingang, Schacht): Das Gelände davor kann ein Loch haben
    return q;
  }
}
