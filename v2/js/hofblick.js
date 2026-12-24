// Burghof der Ebene 2: Ringmauer und Schaufassade verdecken vom Hof aus fast das ganze Tal (es liegt tiefer) und vom Tal aus den Hofboden.
// Solche Zellen werden gar nicht erst gezeichnet. Durch das Tor kann man hindurchsehen: was in diesem Keil liegt, bleibt immer stehen.
export function hofblick(L) {
  const C = L.castle, X = C.x, Z = C.z, WAND = C.wallR + 0.5, INNEN = C.wallR - 0.8, KRONE = C.h + 5.0, gz = C.gate.z, g0 = C.gate.x - C.gate.w / 2 - 0.5, g1 = C.gate.x + C.gate.w / 2 + 0.5;   // KRONE: geschlossene Höhe der Mauer unter den Zinnen
  // Liegt ein Rechteck ganz links oder ganz rechts des Keils von der Kamera durch das Tor?
  const neben = (cx, cz, x0, z0, x1, z1) => {
    const ax = g0 - cx, bx = g1 - cx, dz = gz - cz; if (Math.abs(dz) < 1.5) return false; const s = dz > 0 ? 1 : -1; let l = true, r = true;
    for (let k = 0; k < 4; k++) { const x = (k & 1 ? x1 : x0) - cx, z = (k & 2 ? z1 : z0) - cz; if (z * s <= 0) continue; if (x * dz * s >= ax * z * s) l = false; if (x * dz * s <= bx * z * s) r = false; }
    return l || r;
  };
  const zu = (cx, cy, cz, x0, z0, x1, z1, top) => {
    if (cy >= KRONE - 0.5) return false; const rc = Math.hypot(cx - X, cz - Z);
    if (rc < C.r + 0.3) {
      if (cy < C.h) return false; const nx = Math.max(x0, Math.min(X, x1)) - X, nz = Math.max(z0, Math.min(Z, z1)) - Z; if (nx * nx + nz * nz < WAND * WAND) return false;
      const dx = Math.max(x0 - cx, cx - x1, 0), dz = Math.max(z0 - cz, cz - z1, 0); if ((top - cy) * (WAND + rc) > (KRONE - cy) * Math.hypot(dx, dz)) return false;
    } else {
      if (rc < WAND + 1.5) return false; const fx = Math.max(X - x0, x1 - X), fz = Math.max(Z - z0, z1 - Z); if (fx * fx + fz * fz > (C.wallR - 0.4) ** 2) return false;
      // Höheres (Säulen, Bögen der Arena) verschwindet von unten gesehen, wenn der Blick über die Mauerkrone darüber hinweggeht. Die Mauer steht als
      // Vieleck, ihre Innenseite also etwas näher an der Mitte: weitester Weg bis zu ihr über alle Ecken des Rechtecks, kürzester Weg bis zum Rechteck
      if (top > KRONE) {
        let mauer = 0; for (let k = 0; k < 4; k++) { const x = (k & 1 ? x1 : x0) - cx, z = (k & 2 ? z1 : z0) - cz, l = Math.hypot(x, z), a = ((X - cx) * x + (Z - cz) * z) / l, q = INNEN * INNEN - (rc * rc - a * a); if (q <= 0) return false; mauer = Math.max(mauer, a - Math.sqrt(q)); }
        const dx = Math.max(x0 - cx, cx - x1, 0), dz = Math.max(z0 - cz, cz - z1, 0); if ((top - cy) * mauer > (KRONE - cy) * Math.hypot(dx, dz)) return false;
      }
    }
    return neben(cx, cz, x0, z0, x1, z1);
  };
  return { zelle: (cx, cy, cz, B, b) => zu(cx, cy, cz, B[b], B[b + 2], B[b + 3], B[b + 5], B[b + 4]), kugel: (cx, cy, cz, x, z, r, y) => zu(cx, cy, cz, x - r, z - r, x + r, z + r, y + r) };
}
