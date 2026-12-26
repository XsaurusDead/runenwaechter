// Horizontlinie des Geländes rund um das Auge. Was ganz im Dunst liegt, hat genau dessen Farbe: Davor oder dahinter liegendes Gelände in derselben Entfernung sieht gleich aus.
// Sichtbar bleibt davon nur, was über die Geländelinie in den Himmel ragt (Gipfel, Türme, Baumkronen). cells.js lässt alles andere weg.
// Hängt am Nebel der Welt (scene.fog.horizont): fehlt es, wird im Dunst nichts weggelassen; null: alles darf entfallen (kein Himmel).
const N = 180, NAH = 9;

export class Horizont {
  // H(x, z): Geländehöhe, mass: Kantenlänge des Geländes in Metern (Mitte im Ursprung), teile: Stützstellen je Kante
  constructor(H, mass, teile = 128) {
    const n = this.n = teile + 1, F = this.feld = new Float32Array(n * n), s = this.s = mass / teile; this.halb = mass / 2;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) F[j * n + i] = H(i * s - this.halb, j * s - this.halb) || 0;
    this.linie = new Float32Array(N); this.x = this.y = this.z = 1e9;
  }
  hoehe(x, z) {
    const n = this.n, u = (x + this.halb) / this.s, v = (z + this.halb) / this.s; if (!(u >= 0 && v >= 0 && u < n - 1 && v < n - 1)) return -1e9;
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, F = this.feld, o = j * n + i; return (F[o] * (1 - a) + F[o + 1] * a) * (1 - b) + (F[o + n] * (1 - a) + F[o + n + 1] * a) * b;
  }
  // Steigung (Höhe je Meter), bis zu der das Gelände in jeder Richtung reicht. Neu erst nach anderthalb Metern Weg
  setze(x, y, z) {
    if (Math.abs(x - this.x) < 1.5 && Math.abs(z - this.z) < 1.5 && Math.abs(y - this.y) < 0.6) return; this.x = x; this.y = y; this.z = z;
    for (let k = 0; k < N; k++) {
      const w = k / N * Math.PI * 2, dx = Math.sin(w), dz = Math.cos(w); let m = -1e9;
      for (let d = NAH; d < 700; d += Math.max(3, d * 0.06)) { const h = this.hoehe(x + dx * d, z + dz * d); if (h < -1e8) break; const t = (h - 0.4 - y) / d; if (t > m) m = t; }
      this.linie[k] = m;
    }
  }
  // Ragt ein Kasten (gegenüber dem Auge: x0…x1, Oberkante y1, z0…z1) über die Linie?
  ragt(x0, x1, y1, z0, z1) {
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, r = Math.hypot(x1 - x0, z1 - z0) / 2, d = Math.hypot(mx, mz); if (d < r + NAH) return true;
    const t = y1 / (y1 > 0 ? d - r : d + r), w = Math.atan2(mx, mz) / (Math.PI * 2) * N, b = Math.asin(r / d) / (Math.PI * 2) * N, L = this.linie;
    for (let k = Math.floor(w - b), e = Math.ceil(w + b); k <= e; k++) if (t > L[((k % N) + N) % N]) return true;
    return false;
  }
}
