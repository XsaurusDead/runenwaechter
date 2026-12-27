// Höhennetz: Die Geländeformeln von Frostschloss und Wüste (Hügel, Dünen, ebene Plätze, Wege …) kosten zwei bis drei Mikrosekunden je Punkt, und gefragt wird hundertfach in jedem Bild
// (Gegner, Wegsuche, Ringe und Bodenbilder der Zauber). Hier merkt sich ein Raster von einem halben Meter die Ecken. Jede Zelle prüft sich beim ersten Mal selbst: Weicht ihre Mitte
// um mehr als einen Zentimeter von der Formel ab (Kante, Stufe, Brücke, Spalte), gilt dort weiter die Formel. Angelegt wird erst zum Spielbeginn, wenn die Ebene fertig gebaut ist.
const K = 32, M = 64, W = K * M, E = K + 1;   // Kachel aus 32 × 32 Zellen, 64 × 64 Kacheln = 1024 m
const UM = []; for (let i = -32; i <= 32; i++) for (let j = -32; j <= 32; j++) if (i * i + j * j <= 1024) UM.push([i, j]); UM.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2);

export class Hoehennetz {
  constructor(H) { this.H = H; this.T = new Array(M * M).fill(null); this.i = this.j = -1; this.n = 0; }
  leere() { this.T.fill(null); this.n = 0; }
  kachel(o) { return this.T[o] = { h: new Float32Array(E * E).fill(NaN), z: new Uint8Array(K * K) }; }
  // Zustand einer Zelle: 1 = glatt (Raster gilt), 2 = Kante (Formel gilt)
  zelle(t, gi, gj) {
    const a = gi & 31, b = gj & 31, k = b * E + a, h = t.h, H = this.H, x = (gi - W / 2) / 2, z = (gj - W / 2) / 2; if (h[k] !== h[k]) h[k] = H(x, z); if (h[k + 1] !== h[k + 1]) h[k + 1] = H(x + 0.5, z); if (h[k + E] !== h[k + E]) h[k + E] = H(x, z + 0.5); if (h[k + E + 1] !== h[k + E + 1]) h[k + E + 1] = H(x + 0.5, z + 0.5);
    const p = h[k], q = h[k + 1], r = h[k + E], s = h[k + E + 1]; return t.z[b * K + a] = Math.max(p, q, r, s) - Math.min(p, q, r, s) < 0.7 && Math.abs((p + q + r + s) / 4 - H(x + 0.25, z + 0.25)) < 0.01 ? 1 : 2;
  }
  hole(x, z) {
    const u = x * 2 + W / 2, v = z * 2 + W / 2; if (!(u >= 0 && v >= 0 && u < W && v < W)) return this.H(x, z);
    const gi = Math.floor(u), gj = Math.floor(v), o = (gj >> 5) * M + (gi >> 5), t = this.T[o] || this.kachel(o), a = gi & 31, b = gj & 31; if ((t.z[b * K + a] || this.zelle(t, gi, gj)) === 2) return this.H(x, z);
    const h = t.h, k = b * E + a, p = u - gi, q = v - gj, c = h[k], d = h[k + E]; return (c + (h[k + 1] - c) * p) * (1 - q) + (d + (h[k + E + 1] - d) * p) * q;
  }
  // Rund um den Spieler (16 m) nach und nach vorrechnen, höchstens anzahl neue Zellen je Bild: Dann trifft auch der erste Zauber auf fertige Höhen
  vorab(x, z, anzahl = 24) {
    const gi = Math.floor(x * 2 + W / 2), gj = Math.floor(z * 2 + W / 2); if (Math.abs(gi - this.i) + Math.abs(gj - this.j) > 3) { this.i = gi; this.j = gj; this.n = 0; }
    for (let s = 0; s < 400 && this.n < UM.length; s++) { const q = UM[this.n++], i = this.i + q[0], j = this.j + q[1]; if (i < 0 || j < 0 || i >= W || j >= W) continue; const o = (j >> 5) * M + (i >> 5), t = this.T[o] || this.kachel(o); if (!t.z[(j & 31) * K + (i & 31)]) { this.zelle(t, i, j); if (--anzahl <= 0) return; } }
  }
}
