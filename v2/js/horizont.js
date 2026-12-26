// Horizontlinie des Geländes rund um das Auge, für jede Richtung und jede Entfernung: die größte Steigung, bis zu der das Gelände davor reicht. Zwei Fragen:
// 1. Steht ein Kasten ganz hinter einem Hügel? Dann ist er nicht zu sehen (gilt auch für das Gelände selbst).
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
    this.linie = new Float32Array(N * M); this.x = this.y = this.z = 1e9; this.nr = 0; this.frei = false;
  }
  hoehe(x, z) {
    const n = this.n, u = (x + this.halb) / this.s, v = (z + this.halb) / this.s; if (!(u >= 0 && v >= 0 && u < n - 1 && v < n - 1)) return -1e9;
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, F = this.feld, o = j * n + i; return (F[o] * (1 - a) + F[o + 1] * a) * (1 - b) + (F[o + n] * (1 - a) + F[o + n + 1] * a) * b;
  }
  // Linie für diesen Augpunkt, neu nach einem halben Meter Weg. nr zählt mit: Antworten auf frage() gelten, solange sie gleich bleibt (nie 0)
  setze(x, y, z) {
    if (Math.abs(x - this.x) < 0.5 && Math.abs(z - this.z) < 0.5 && y < this.y + 0.3 && y > this.y - 0.6) return; this.x = x; this.y = y; this.z = z; this.nr = this.nr % 65535 + 1;
    this.frei = y < this.hoehe(x, z) - 0.2 || !!this.zu?.(x, y, z); if (this.frei) return;   // unter der Erde oder in einem Raum: nichts weglassen
    const L = this.linie, a = y + TIEFER + HOEHER; for (let k = 0; k < N; k++) {
      const dx = SI[k], dz = CO[k]; let m = -1e9;
      for (let j = 0, o = k * M; j < M; j++, o++) { const d = RINGE[j], h = this.hoehe(x + dx * d, z + dz * d), t = (h - a) / d; if (t > m) m = t; L[o] = m; }
    }
  }
  // Kasten gegenüber dem Auge (x0…x1, Oberkante y1, z0…z1). Antwort: 1 = steht hinter einem Hügel, 2 = ragt nicht in den Himmel (3 = beides)
  frage(x0, x1, y1, z0, z1) {
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, r = Math.hypot(x1 - x0, z1 - z0) / 2, d = Math.hypot(mx, mz); if (this.frei || d < r + NAH) return 0;
    const t = y1 / (y1 > 0 ? d - r : d + r), w = Math.atan2(mx, mz) / (Math.PI * 2) * N, b = Math.asin(r / d) / (Math.PI * 2) * N, L = this.linie, v = BIS[Math.min(WEIT, Math.floor(d - r))]; let q = 3;
    for (let k = Math.floor(w - b), e = Math.ceil(w + b); k <= e && q; k++) { const o = ((k % N) + N) % N * M; if (t > L[o + v]) q &= 2; if (t > L[o + M - 1]) q = 0; }
    if (q & 1 && y1 + this.y < this.hoehe(this.x + mx, this.z + mz) + 0.3) q &= 2;   // liegt selbst in der Erde (Höhleneingang, Schacht): Das Gelände davor kann ein Loch haben
    return q;
  }
}
