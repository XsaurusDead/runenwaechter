// Gemalte Bodenkarten natürlicher machen: Farbflecken laufen ineinander, Wege fransen aus und enden nicht in einer runden Kappe.
// Alles arbeitet auf dem Zeichenbrett der Ebene (2048 × 2048), zur Laufzeit kostet es nichts.
export function verwischen(g, n) { if (!('filter' in g)) return; g.save(); g.filter = `blur(${n}px)`; g.drawImage(g.canvas, 0, 0); g.restore(); }

const abstand = (x, z, P) => { let d = 1e9; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], l = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); d = Math.min(d, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t)); } return d; };
// Enden, die in keinen anderen Weg münden
export const wegenden = (paths) => paths.flatMap(p => [p[0], p.at(-1)].filter(([x, z]) => !paths.some(q => q !== p && abstand(x, z, q) < 1.6)));

// Ränder eines Wegs P (Breite breit) ausfransen: Büschel in Bodenfarbe (boden: Liste) ragen herein, Wegfarbe (weg) tritt über den Rand.
// w: eigener Zufall · dicht: Abstand der Büschel in Metern
export function fransen(g, P, { px, pm, breit, dicht = 0.34, w, boden, weg }) {
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / l, uz = (bz - az) / l;
    for (let t = 0; t < l; t += dicht) for (const sd of [-1, 1]) {
      const rein = w() < 0.55, d = sd * (breit / 2 + (rein ? 0.12 + w() * 0.3 : -0.25 + w() * 0.45)), x = ax + ux * t - uz * d, z = az + uz * t + ux * d, k = 0.16 + w() * 0.36;
      g.fillStyle = rein ? boden[Math.floor(w() * boden.length)] : weg; g.beginPath(); g.ellipse(px(x), px(z), k * pm * 1.5, k * pm, Math.atan2(uz, ux) + (w() - 0.5), 0, 6.3); g.fill(); if (rein) g.fill();
    }
  }
}
