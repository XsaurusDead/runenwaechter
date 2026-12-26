// Kollisionen in der Ebene: Kreise (Bäume, Felsen) und Strecken (Hauswände), in einem Raster abgelegt.
// Kreise und Strecken haben dieselbe Bauart (gleiche Felder, gleiche Reihenfolge), sonst liest der Browser sie in den Prüfungen langsam und erzeugt dabei Müll
class Hindernis { constructor(t, x, z, ax, az, bx, bz, r, tag) { this.t = t; this.x = x; this.z = z; this.ax = ax; this.az = az; this.bx = bx; this.bz = bz; this.r = r; this.tag = tag; this.off = false; this.seen = 0; this.niedrig = undefined; this.fern = undefined; this.genau = undefined; this.of = undefined; this.statt = undefined; this.top = 1e9; } }

export class Colliders {
  constructor(cell = 8, R = 112) { this.cell = cell; this.R = R; this.grid = new Map(); this.all = []; this.stamp = 0; }
  _key(cx, cz) { return cx * 4096 + cz; }
  _insert(c, minX, minZ, maxX, maxZ) {
    this.all.push(c);
    for (let cx = Math.floor(minX / this.cell); cx <= Math.floor(maxX / this.cell); cx++) for (let cz = Math.floor(minZ / this.cell); cz <= Math.floor(maxZ / this.cell); cz++) {
      const k = this._key(cx, cz);
      let a = this.grid.get(k); if (!a) { a = []; this.grid.set(k, a); }
      a.push(c);
    }
  }
  // fern: zählt nur für Blicke und Schüsse, Schritte halten die passgenauen Formen auf (umriss.js)
  // niedrig: hält nur Schritte auf, Blicke und Schüsse gehen darüber hinweg (Bett, Tisch, liegende Säule). 2 = zählt auch bei der Wegsuche nicht (enge Räume)
  addCircle(x, z, r, tag) { const c = new Hindernis(0, x, z, undefined, undefined, undefined, undefined, r, tag); this._insert(c, x - r, z - r, x + r, z + r); return c; }
  addSeg(ax, az, bx, bz, r = 0.18, tag) { const c = new Hindernis(1, undefined, undefined, ax, az, bx, bz, r, tag); this._insert(c, Math.min(ax, bx) - r, Math.min(az, bz) - r, Math.max(ax, bx) + r, Math.max(az, bz) + r); return c; }

  // Hindernisse (Menge) ganz herausnehmen
  entferne(M) { this.all = this.all.filter(c => !M.has(c)); for (const [k, a] of this.grid) if (a.some(c => M.has(c))) this.grid.set(k, a.filter(c => !M.has(c))); }

  // Schiebt pos {x,z} aus allen Hindernissen heraus. Gibt true zurück, wenn etwas berührt wurde.
  // y (nur im Flug): Hindernisse, deren Oberkante darunter liegt, zählen nicht (top aus flugkarte.js)
  resolve(pos, radius, y = -1e9) {
    let hit = false;
    const d0 = Math.hypot(pos.x, pos.z);
    if (d0 > this.R - radius && !this.ausser?.(pos.x, pos.z)) { const k = (this.R - radius) / d0; pos.x *= k; pos.z *= k; hit = true; }
    for (let pass = 0; pass < 2; pass++) {
      const cx0 = Math.floor((pos.x - radius) / this.cell), cx1 = Math.floor((pos.x + radius) / this.cell);
      const cz0 = Math.floor((pos.z - radius) / this.cell), cz1 = Math.floor((pos.z + radius) / this.cell);
      for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) {
        const a = this.grid.get(this._key(cx, cz)); if (!a) continue;
        for (const c of a) {
          if (c.off || c.fern || c.top < y) continue;
          let px, pz;
          if (c.t === 0) { px = c.x; pz = c.z; }
          else {
            const dx = c.bx - c.ax, dz = c.bz - c.az, l2 = dx * dx + dz * dz || 1e-9;
            const t = Math.max(0, Math.min(1, ((pos.x - c.ax) * dx + (pos.z - c.az) * dz) / l2));
            px = c.ax + dx * t; pz = c.az + dz * t;
          }
          const ex = pos.x - px, ez = pos.z - pz, d2 = ex * ex + ez * ez, min = c.r + radius;
          if (d2 < min * min && d2 > 1e-12) { const d = Math.sqrt(d2); pos.x = px + ex / d * min; pos.z = pz + ez / d * min; hit = true; }
        }
      }
    }
    return hit;
  }

  // Ist die Strecke a-b durch ein größeres Hindernis verdeckt? (Sichtlinie, Geschosse gegen Wände)
  blocked(ax, az, bx, bz, minR = 0.15) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 1e-6) return false;
    const steps = Math.ceil(len / (this.cell * 0.5));
    const stamp = ++this.stamp;   // jedes Hindernis nur einmal prüfen, auch wenn es in mehreren Feldern liegt
    for (let i = 0; i <= steps; i++) {
      const x = ax + dx * i / steps, z = az + dz * i / steps;
      const a = this.grid.get(this._key(Math.floor(x / this.cell), Math.floor(z / this.cell))); if (!a) continue;
      for (const c of a) {
        if (c.off || c.niedrig || c.seen === stamp) continue; c.seen = stamp;
        if (c.t === 0) {
          if (c.r < 0.6) continue;
          const t = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.z - az) * dz) / (len * len)));
          const ex = ax + dx * t - c.x, ez = az + dz * t - c.z, r = c.r * 0.9; if (ex * ex + ez * ez < r * r && t > 0.02 && t < 0.98) return true;
        } else if (segSeg(ax, az, bx, bz, c.ax, c.az, c.bx, c.bz)) return true;
      }
    }
    return false;
  }

  // Liegt der Punkt näher als r an irgendeinem Hindernis?
  nah(x, z, r) {
    const cx1 = Math.floor((x + r) / this.cell), cz1 = Math.floor((z + r) / this.cell);
    for (let cx = Math.floor((x - r) / this.cell); cx <= cx1; cx++) for (let cz = Math.floor((z - r) / this.cell); cz <= cz1; cz++) {
      const a = this.grid.get(this._key(cx, cz)); if (!a) continue;
      for (const c of a) {
        if (c.off || c.fern || c.niedrig === 2) continue; let ex = x, ez = z; const m = c.r + r;
        if (c.t === 0) { ex -= c.x; ez -= c.z; } else { const dx = c.bx - c.ax, dz = c.bz - c.az, t = Math.max(0, Math.min(1, ((x - c.ax) * dx + (z - c.az) * dz) / (dx * dx + dz * dz || 1e-9))); ex -= c.ax + dx * t; ez -= c.az + dz * t; }
        if (ex * ex + ez * ez < m * m) return true;
      }
    }
    return false;
  }

  // Trifft ein Punkt (Geschoss) ein Hindernis?
  pointHit(x, z, radius = 0.1) {
    const a = this.grid.get(this._key(Math.floor(x / this.cell), Math.floor(z / this.cell))); if (!a) return false;
    for (const c of a) {
      if (c.off || c.niedrig) continue;
      if (c.t === 0) { if (c.r >= 0.4 && Math.hypot(x - c.x, z - c.z) < c.r * 0.85 + radius) return true; }
      else {
        const dx = c.bx - c.ax, dz = c.bz - c.az, l2 = dx * dx + dz * dz || 1e-9;
        const t = Math.max(0, Math.min(1, ((x - c.ax) * dx + (z - c.az) * dz) / l2));
        if (Math.hypot(x - c.ax - dx * t, z - c.az - dz * t) < c.r + radius) return true;
      }
    }
    return false;
  }
}

function segSeg(ax, az, bx, bz, cx, cz, dx, dz) {
  const d1 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), d2 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
  const d3 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx), d4 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
  return d1 * d2 < 0 && d3 * d4 < 0;
}
