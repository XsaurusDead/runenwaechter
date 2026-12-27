// Horizontlinie des Geländes rund um das Auge, für jede Richtung und jede Entfernung: die größte Steigung, bis zu der das Gelände davor reicht. Zwei Fragen:
// 1. Steht ein Kasten ganz hinter einem Hügel? Dann ist er nicht zu sehen (gilt auch für das Gelände selbst).
//    Große Bauwerke und Felsen verdecken ebenso (bauten).
// 2. Ragt er über die Linie in den Himmel? Was ganz im Dunst liegt, hat genau dessen Farbe und ist nur als Umriss vor dem Himmel zu sehen. cells.js lässt alles andere dort weg.
// Hängt am Nebel der Welt (scene.fog.horizont); fehlt es, wird nichts davon weggelassen. Alles rechnet zur sicheren Seite: Das Höhenfeld liegt nirgends über dem Gelände (constructor),
// dazu kommt der Spielraum der Fernstufen des Geländes (tiefer), und die Linie gilt für jedes Auge im Umkreis von WEG Metern, das höchstens hoeher Meter über dem gerechneten liegt.
const N = globalThis.RW_HN || 360, NAH = 6, WEIT = 700, WEG = 0.6, RUHE = 0.12, FLUG = 0.35, TAKT = 5;
const RINGE = []; for (let d = NAH; d < WEIT; d += Math.max(2.5, d * 0.07)) RINGE.push(d);
const tiefer = (d) => d < 26 ? 0.06 : d < 60 ? 0.14 : 0.32;
const M = RINGE.length, BIS = new Uint8Array(WEIT + 1); for (let d = 0, j = 0; d <= WEIT; d++) { while (j + 1 < M && RINGE[j + 1] <= d) j++; BIS[d] = j; }
const SI = Array.from({ length: N }, (_, k) => Math.sin(k / N * Math.PI * 2)), CO = Array.from({ length: N }, (_, k) => Math.cos(k / N * Math.PI * 2));
const gilt = (q, x, y, z) => Math.abs(x - q.x) < 0.42 && Math.abs(z - q.z) < 0.42 && y < q.y + q.hoeher - 0.02 && y > q.y - 0.6;

export class Horizont {
  // H(x, z): Geländehöhe, mass: Kantenlänge des Geländes in Metern (Mitte im Ursprung), teile: Stützstellen je Kante. zu(x, y, z): true, wenn das Auge in einem Raum steht, in dem das Gelände ein Loch hat
  constructor(H, mass, teile = 128, zu = null) {
    const n = this.n = teile + 1, F = this.feld = new Float32Array(n * n), s = this.s = mass / teile; this.halb = mass / 2; this.zu = zu;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) F[j * n + i] = H(i * s - this.halb, j * s - this.halb) || 0;
    this.roh = F.slice();   // unverändert: ist etwas unter der Erde?
    // Wo das Gelände zwischen den Stützstellen unter dem Feld liegt (Mulden, Kanten, Löcher), senkt es die vier Ecken der Masche: So verdeckt das Feld nie mehr als das Gelände
    { const Q = 4, ab = new Float32Array(n * n); for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const o = j * n + i, h0 = F[o], h1 = F[o + 1], h2 = F[o + n], h3 = F[o + n + 1]; let m = 0;
      for (let b = 0; b <= Q; b++) for (let a = 0; a <= Q; a++) { if (!(a % Q) && !(b % Q)) continue; const u = a / Q, v = b / Q, w = (h0 * (1 - u) + h1 * u) * (1 - v) + (h2 * (1 - u) + h3 * u) * v - (H((i + u) * s - this.halb, (j + v) * s - this.halb) || 0); if (w > m) m = w; }
      if (m > 0) for (const q of [o, o + 1, o + n, o + n + 1]) if (m > ab[q]) ab[q] = m; } for (let q = 0; q < F.length; q++) F[q] -= ab[q]; }
    const leer = () => ({ linie: new Float32Array(N * M), land: new Float32Array(N), dazu: new Float32Array(N * M), x: 1e9, y: 1e9, z: 1e9, frei: false, hoeher: RUHE }); Object.assign(this, leer()); this.vor = { ...leer(), k: 0, da: false }; this.kasten = []; this.nr = 0; this.seit = 99; this.vx = this.vz = 1e9;
  }
  hoehe(x, z, F = this.feld) {
    const n = this.n, u = (x + this.halb) / this.s, v = (z + this.halb) / this.s; if (!(u >= 0 && v >= 0 && u < n - 1 && v < n - 1)) return -1e9;
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * n + i; return (F[o] * (1 - a) + F[o + 1] * a) * (1 - b) + (F[o + n] * (1 - a) + F[o + n + 1] * a) * b;
  }
  // Bauwerke und Felsen als weitere Hügel: blickdichte Kerne (kerne.js) aus der Mitschrift des Weltbaus (GESETZT in assets.js). Kasten: [x, z, cos, sin, x0, x1, z0, z1, Oberkante, Umkreis]
  bauten(liste, kerne) {
    for (const { n, m } of liste) { const K = kerne[n]; if (!K || !m || m.length < 16 || Math.abs(m[1]) + Math.abs(m[9]) + Math.abs(m[4]) + Math.abs(m[6]) > 0.02) continue;   // nur aufrecht Stehendes
      const k = Math.hypot(m[0], m[2]), c = m[0] / k, w = -m[2] / k, ky = m[5], kz = Math.hypot(m[8], m[10]);
      for (const [x0, x1, z0, z1, y1] of K) { const q = [m[12], m[14], c, w, x0 * k, x1 * k, z0 * kz, z1 * kz, m[13] + y1 * ky]; if (Math.hypot(q[5] - q[4], q[7] - q[6]) < 2.5) continue;
        let gut = q[8] > this.hoehe(m[12], m[14], this.roh) + 2; for (const [a, b] of [[4, 6], [4, 7], [5, 6], [5, 7]]) if (this.hoehe(q[0] + q[a] * c + q[b] * w, q[1] - q[a] * w + q[b] * c, this.roh) < m[13] - 0.3) gut = false;   // steht frei über dem Boden: darunter hindurch könnte man sehen
        if (gut) this.kasten.push(q); } }
    this.x = 1e9; this.vor.da = false; return this.kasten.length;
  }
  // Steigung, bis zu der jeder Kasten verdeckt, für alle Richtungen, in denen er ganz im Weg steht; gilt ab seiner Rückseite. Ränder WEG Meter schmaler: So weit darf sich das Auge bewegen, bevor neu gerechnet wird
  haeuser({ x, y, z, dazu, hoeher }) {
    const D = dazu.fill(-1e9), a = y + 0.1 + hoeher, ST = N / (Math.PI * 2); for (const [mx, mz, c, w, x0, x1, z0, z1, y1] of this.kasten) {
      const dx = x - mx, dz = z - mz, ex = dx * c - dz * w, ez = dx * w + dz * c, h = y1 - a; if (ex > x0 - 0.7 && ex < x1 + 0.7 && ez > z0 - 0.7 && ez < z1 + 0.7) continue;   // Auge im Bauwerk
      const qx = (x0 + x1) / 2 - ex, qz = (z0 + z1) / 2 - ez, mitte = Math.atan2(qx * c + qz * w, qz * c - qx * w); let u = 9, v = -9; for (let i = 0; i < 4; i++) { const lx = (i & 1 ? x1 : x0) - ex, lz = (i & 2 ? z1 : z0) - ez; let g = Math.atan2(lx * c + lz * w, lz * c - lx * w) - mitte; if (g > Math.PI) g -= Math.PI * 2; else if (g < -Math.PI) g += Math.PI * 2; const r = 0.6 / Math.max(0.61, Math.hypot(lx, lz)); if (g + r < u) u = g + r; if (g - r > v) v = g - r; }
      for (let k = Math.ceil((mitte + u) * ST), e = Math.floor((mitte + v) * ST); k <= e; k++) { const i = ((k % N) + N) % N, rx = SI[i] * c - CO[i] * w, rz = SI[i] * w + CO[i] * c; let t0 = 0, t1 = 1e9;
        for (const [o, d, lo, hi] of [[ex, rx, x0, x1], [ez, rz, z0, z1]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) t1 = -1; continue; } const p = (lo - o) / d, q = (hi - o) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
        if (t1 <= t0) continue; const t = h > 0 ? h / (t0 + 0.6) : h / (t1 + 0.6), ab = t1 + 0.6; let j = ab <= NAH ? 0 : ab >= WEIT ? M : BIS[Math.floor(ab)]; if (j < M && RINGE[j] < ab) j++; if (j < M && t > D[i * M + j]) D[i * M + j] = t; } }
  }
  // Linie für diesen Augpunkt. Sie gilt, solange das Auge nah genug an ihrem Ort bleibt (gilt); vorher entsteht über ein paar Bilder verteilt schon die nächste, mit Vorhalt in Laufrichtung.
  // Erst ein Sprung oder ein schneller Flug rechnet alles auf einmal. nr zählt mit: Antworten auf frage() gelten, solange sie gleich bleibt (nie 0)
  setze(x, y, z) {
    this.seit++; const vx = x - this.vx, vz = z - this.vz; this.vx = x; this.vz = z; let q = this.vor; if (q.da && !gilt(q, x, y, z)) q.da = false;
    if (gilt(this, x, y, z)) {
      if (!q.da && Math.abs(x - this.x) < 0.14 && Math.abs(z - this.z) < 0.14 && y < this.y + this.hoeher - 0.06) return;
      if (!q.da) { const l = Math.min(1, 0.25 / (Math.hypot(vx, vz) * TAKT + 1e-9)) * TAKT; this.beginne(x + vx * l, y, z + vz * l); return; }
      this.rechne(q, N / (TAKT - 1)); if (q.k < N) return;
    } else { if (!q.da) this.beginne(x, y, z); this.rechne(q, N); }
    for (const e of ['x', 'y', 'z', 'hoeher', 'frei', 'linie', 'land', 'dazu']) { const w = this[e]; this[e] = q[e]; q[e] = w; } q.da = false; this.nr = this.nr % 65535 + 1; this.seit = 0;
  }
  beginne(x, y, z) {
    const q = this.vor; q.hoeher = y > this.y + 0.05 && this.seit < 20 ? FLUG : RUHE; q.x = x; q.y = y; q.z = z; q.da = true;   // wer steigt (Besen), bekommt mehr Spielraum nach oben: Sonst würde in jedem Bild neu gerechnet
    q.frei = y < this.hoehe(x, z, this.roh) - 0.2 || !!this.zu?.(x, y, z); q.k = q.frei ? N : 0;   // unter der Erde oder in einem Raum: nichts weglassen
    if (!q.frei && this.kasten.length) this.haeuser(q);
  }
  rechne(q, zahl) {
    const { x, z, linie: L, dazu: D } = q, haus = this.kasten.length > 0, a = q.y + q.hoeher; for (const bis = Math.min(N, q.k + zahl); q.k < bis; q.k++) { const k = q.k;
      const dx = SI[k], dz = CO[k]; let m = -1e9, g = -1e9;
      for (let j = 0, o = k * M; j < M; j++, o++) { const d = RINGE[j], px = x + dx * d, pz = z + dz * d, h = (d < 30 ? Math.min(this.hoehe(px + dz * WEG, pz - dx * WEG), this.hoehe(px - dz * WEG, pz + dx * WEG)) : this.hoehe(px, pz)) - tiefer(d) - a, t = h / (h > 0 ? d + WEG : d - WEG); if (t > m) m = t; if (t > g) g = t; if (haus && D[o] > m) m = D[o]; L[o] = m; } q.land[k] = g;
    }
  }
  // Kasten gegenüber dem Auge (x0…x1, Oberkante y1, z0…z1). Antwort: 1 = steht hinter einem Hügel, 2 = ragt nicht in den Himmel (3 = beides)
  frage(x0, x1, y1, z0, z1) {
    if (this.frei) return 0; const ax = x0 > 0 ? x0 : x1 < 0 ? x1 : 0, az = z0 > 0 ? z0 : z1 < 0 ? z1 : 0, nah = Math.sqrt(ax * ax + az * az) - WEG; if (nah < NAH) return 0;
    // Richtungen der vier Ecken gegenüber der Mitte (der Kasten liegt ganz auf einer Seite des Auges, also höchstens eine halbe Drehung)
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, fx = Math.max(-x0, x1), fz = Math.max(-z0, z1), t = y1 / (y1 > 0 ? nah : Math.sqrt(fx * fx + fz * fz) + WEG), rand = WEG / nah, ST = N / (Math.PI * 2), L = this.linie, v = BIS[Math.min(WEIT, Math.floor(nah))]; let u = 0, o = 0, q = 3;
    for (let i = 0; i < 4; i++) { const cx = i & 1 ? x1 : x0, cz = i & 2 ? z1 : z0, g = Math.atan2(cx * mz - cz * mx, cx * mx + cz * mz); if (g < u) u = g; if (g > o) o = g; } const w = Math.atan2(mx, mz);
    for (let k = Math.floor((w + u - rand) * ST), e = Math.ceil((w + o + rand) * ST); k <= e && q; k++) { const o = ((k % N) + N) % N * M; if (t > L[o + v]) q &= 2; if (t > this.land[o / M]) q &= 1; }
    if (q & 1 && y1 + this.y < this.hoehe(this.x + mx, this.z + mz, this.roh) - 0.5) q &= 2;   // liegt selbst in der Erde (Höhleneingang, Schacht): Das Gelände davor kann ein Loch haben
    return q;
  }
}
