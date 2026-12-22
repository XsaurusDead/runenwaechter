// Platzierungshilfe für die Karten (reine Daten, auf jedem Gerät gleich): Grundflächen als gedrehte Rechtecke.
// Damit stehen feste Bausteine nebeneinander statt ineinander. Ein belegter Platz wird in kleinen Schritten umgangen,
// ohne den Würfel zu benutzen: der Rest der Karte bleibt je Seed gleich.
export class Footprints {
  // table: Name -> [x0, x1, z0, z1] in Metern (lokale Grundfläche bei Größe 1)
  constructor(table, cell = 6) { this.table = table; this.cell = cell; this.grid = new Map(); this.seen = 0; }
  // Rechteck eines Bausteins: Mitte, halbe Maße, Achsen (lokale x-Achse = (c, -s), lokale z-Achse = (s, c))
  of(n, x, z, rot = 0, k = 1) {
    const f = this.table[n]; if (!f) return null;
    const c = Math.cos(rot), s = Math.sin(rot), mx = (f[0] + f[1]) / 2 * k, mz = (f[2] + f[3]) / 2 * k;
    return this.rect(x + mx * c + mz * s, z - mx * s + mz * c, (f[1] - f[0]) / 2 * k, (f[3] - f[2]) / 2 * k, rot);
  }
  rect(x, z, hx, hz, rot = 0) { return { x, z, hx, hz, c: Math.cos(rot), s: Math.sin(rot), r: Math.hypot(hx, hz) }; }
  add(q, tag) {
    if (!q) return null;
    q.tag = tag; const C = this.cell;
    for (let ix = Math.floor((q.x - q.r) / C); ix <= Math.floor((q.x + q.r) / C); ix++) for (let iz = Math.floor((q.z - q.r) / C); iz <= Math.floor((q.z + q.r) / C); iz++) {
      const k = ix * 4096 + iz; let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(q); }
    return q;
  }
  // Übernimmt neue Kollisionsformen (Mauern, Zäune, Truhen, Bäume …) als belegte Flächen; skip = Schildchen, die schon als Baustein eingetragen sind
  sync(col, skip) {
    for (; this.seen < col.all.length; this.seen++) { const c = col.all[this.seen]; if (c.off || skip?.test(c.tag || '')) continue;
      if (c.t === 0) this.add(this.rect(c.x, c.z, c.r * 0.9, c.r * 0.9), c.tag);
      else { const dx = c.bx - c.ax, dz = c.bz - c.az; this.add(this.rect((c.ax + c.bx) / 2, (c.az + c.bz) / 2, Math.hypot(dx, dz) / 2, c.r, Math.atan2(-dz, dx)), c.tag); } }
  }
  // Trennachsen-Test zweier Rechtecke; gap = gewünschter Abstand
  static touch(a, b, gap = 0) {
    const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > (a.r + b.r + gap) ** 2) return false;
    for (const [ux, uz] of [[a.c, -a.s], [a.s, a.c], [b.c, -b.s], [b.s, b.c]]) {
      const ra = a.hx * Math.abs(ux * a.c - uz * a.s) + a.hz * Math.abs(ux * a.s + uz * a.c), rb = b.hx * Math.abs(ux * b.c - uz * b.s) + b.hz * Math.abs(ux * b.s + uz * b.c);
      if (Math.abs(dx * ux + dz * uz) > ra + rb + gap) return false; }
    return true;
  }
  hit(q, gap = 0) {
    const C = this.cell, R = q.r + gap;
    for (let ix = Math.floor((q.x - R) / C); ix <= Math.floor((q.x + R) / C); ix++) for (let iz = Math.floor((q.z - R) / C); iz <= Math.floor((q.z + R) / C); iz++) {
      const a = this.grid.get(ix * 4096 + iz); if (a) for (const b of a) if (Footprints.touch(q, b, gap)) return b; }
    return null;
  }
  // Liegt der Punkt (mit Rand) in einer belegten Fläche?
  at(x, z, m = 0, want) {
    const a = this.grid.get(Math.floor(x / this.cell) * 4096 + Math.floor(z / this.cell)); if (!a) return null;
    for (const q of a) { if (want && !want(q)) continue; const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.c - dz * q.s) < q.hx + m && Math.abs(dx * q.s + dz * q.c) < q.hz + m) return q; }
    return null;
  }
  // Sucht für den Baustein e = { n, x, z, rot, s } einen freien Platz, höchstens reach Meter entfernt; ändert e.x/e.z. false = kein Platz
  // ok = zusätzliche Bedingung für Ausweichplätze, also = weitere belegte Flächen
  fit(e, reach = 3, gap = 0.05, ok = null, also = null) {
    const x0 = e.x, z0 = e.z;
    for (let d = 0; d <= reach + 1e-6; d += 0.3) for (let k = 0, n = d ? Math.max(8, Math.round(d * 10)) : 1; k < n; k++) {
      const a = k / n * 6.283185 + d, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d, q = this.of(e.n, x, z, e.rot, e.s);
      if (!q) return true;
      if ((d && ok && !ok(x, z)) || this.hit(q, gap) || also?.hit(q, gap)) continue;
      e.x = x; e.z = z; return true; }
    return false;
  }
}

// Höhen genau wie das sichtbare Gelände: ein Raster aus seg × seg Feldern (wie THREE.PlaneGeometry, in die Ebene gedreht) über size Metern,
// dazwischen auf denselben Dreiecken wie im Netz. So steht nichts in der Luft oder im Boden, und die Abfrage kostet nur noch einen Tabellenzugriff.
export function gridHeights(exact, size, seg) {
  const N = seg + 1, st = size / seg, h0 = size / 2, H = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = exact(-h0 + i * st, -h0 + j * st);
  const at = (x, z) => {
    const u = (x + h0) / st, v = (z + h0) / st; if (!(u >= 0 && v >= 0 && u < seg && v < seg)) return exact(x, z);
    const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * N + i, a = H[k], d = H[k + 1], b = H[k + N], c = H[k + N + 1];
    return f + g <= 1 ? a + (d - a) * f + (b - a) * g : c + (b - c) * (1 - f) + (d - c) * (1 - g);
  };
  at.data = H; return at;   // data: Höhen in der Reihenfolge der Netzpunkte
}
