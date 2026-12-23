// Bewuchs ordnen (reine Daten, gleicher Seed = gleiches Ergebnis): Halme und Blumen stehen nicht gleichmäßig verstreut, sondern in Nestern,
// an Stämmen, Felsen, Zäunen und Mauern. Dazwischen bleibt ruhiger Rasen. Die Zahl der Pflanzen ändert sich nicht, nur ihr Platz.
import { makeRng } from './rng.js';

// anker: Dinge, an deren Fuß etwas wächst → [{ x, z, r } | { ax, az, bx, bz, r }]; frei(x, z, was): darf dort etwas stehen?
export class Wiese {
  constructor(seed, anker, frei, feld = 9) {
    this.w = makeRng((seed ^ 0x3c6ef3) >>> 0); this.seed = seed; this.frei = frei; this.feld = feld; this.A = new Map();
    for (const a of anker) { const x = a.x ?? (a.ax + a.bx) / 2, z = a.z ?? (a.az + a.bz) / 2, k = this.key(x, z), lang = a.ax == null ? 6.283 * a.r : 2 * Math.hypot(a.bx - a.ax, a.bz - a.az); (this.A.get(k) || this.A.set(k, []).get(k)).push([a, lang]); }
  }
  key(x, z, f = this.feld) { return Math.floor(x / f) * 4096 + Math.floor(z / f); }
  // Ein fester Punkt je Rasterfeld (Mitte eines Nests), unabhängig von der Reihenfolge
  mitte(x, z, f, salz = 0) { const cx = Math.floor(x / f), cz = Math.floor(z / f), h = makeRng((Math.imul(cx + 911, 73856093) ^ Math.imul(cz + 577, 19349663) ^ this.seed ^ salz) >>> 0); return { x: (cx + 0.18 + 0.64 * h()) * f, z: (cz + 0.18 + 0.64 * h()) * f, r: 0.6 + 0.8 * h(), w: h() }; }
  normal() { return (this.w() + this.w() + this.w() - 1.5) * 0.94; }
  // Punkt am Fuß eines Ankers in der Nähe, ab bis ab + breit Meter vor seiner Kante
  amFuss(x, z, ab = 0.06, breit = 0.4) {
    const l = this.A.get(this.key(x, z)); if (!l) return null; let s = 0; for (const [, g] of l) s += g; let u = this.w() * s, a = null; for (const [q, g] of l) { a = q; if ((u -= g) <= 0) break; }
    const d = a.r + ab + breit * this.w() * this.w(); if (a.ax == null) { const w = this.w() * 6.283; return { x: a.x + Math.cos(w) * d, z: a.z + Math.sin(w) * d }; }
    const t = this.w(), l2 = Math.hypot(a.bx - a.ax, a.bz - a.az) || 1, s2 = a.seite || (this.w() < 0.5 ? -1 : 1), nx = -(a.bz - a.az) / l2 * s2, nz = (a.bx - a.ax) / l2 * s2; return { x: a.ax + (a.bx - a.ax) * t + nx * d, z: a.az + (a.bz - a.az) * t + nz * d };
  }
  // Säume anpflanzen: entlang der Strecken (und Kreise) je Meter etwa dichte Pflanzen; neu(x, z, w) legt eine an
  saum(anker, dichte, neu, { ab = 0.06, breit = 0.4, was = 1 } = {}) {
    const vor = this.A; for (const a of anker) { const seiten = a.ax != null && !a.seite ? 2 : 1, l = a.ax == null ? 6.283 * a.r : seiten * Math.hypot(a.bx - a.ax, a.bz - a.az); this.A = new Map([[this.key(0, 0), [[a, 1]]]]);
      for (let n = l * dichte; n > 0; n--) { if (n < 1 && this.w() > n) break; const p = this.amFuss(0, 0, ab, breit); if (this.frei(p.x, p.z, was)) neu(p.x, p.z, this.w); } }
    this.A = vor;
  }
  // liste: Pflanzen { x, z, s }; fuss: Anteil an Ankern, nest: Anteil in Nestern (Feldgröße feld, Weite weit in Metern), Rest bleibt
  ordne(liste, { fuss = 0.3, nest = 0.45, feld = 7, weit = 1.3, salz = 0, gross = 0.22, ab = 0.06, breit = 0.4, was = 0 } = {}) {
    for (const o of liste) {
      const u = this.w(); let p = null, k = 0;
      if (u < fuss) p = this.amFuss(o.x, o.z, ab, breit);
      if (!p && u < fuss + nest) { const m = this.mitte(o.x, o.z, feld, salz), a = this.normal(), b = this.normal(); p = { x: m.x + a * weit * m.r, z: m.z + b * weit * m.r }; k = Math.max(-1, 1 - Math.hypot(a, b) * 1.6); }
      if (p && this.frei(p.x, p.z, was)) { o.x = p.x; o.z = p.z; o.s *= 1 + gross * k; }   // in der Mitte eines Nests höher, am Rand niedriger
    }
  }
}
