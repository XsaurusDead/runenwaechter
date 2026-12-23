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

// Acker: Erde mit Furchen zwischen den Reihen, Stoppeln und einem Rand, in den die Wiese hineinwächst. F: Feld (x0, z0, x1, z1) · reihe: Abstand der Reihen, erste Reihe 1 m hinter z0
export function acker(g, F, { px, pm, reihe = 1.7, w, boden }) {
  const rand = [], n = 14; for (const [ax, az, bx, bz] of [[F.x0, F.z0, F.x1, F.z0], [F.x1, F.z0, F.x1, F.z1], [F.x1, F.z1, F.x0, F.z1], [F.x0, F.z1, F.x0, F.z0]]) for (let i = 0; i < n; i++) { const t = i / n, ecke = Math.min(t, 1 - t) < 0.05 ? -0.45 : 0, d = ecke + (w() - 0.5) * 0.5, mx = (F.x0 + F.x1) / 2, mz = (F.z0 + F.z1) / 2, x = ax + (bx - ax) * t, z = az + (bz - az) * t, l = Math.hypot(x - mx, z - mz); rand.push([px(x + (x - mx) / l * d), px(z + (z - mz) / l * d)]); }
  const umriss = () => { g.beginPath(); rand.forEach(([x, y], i) => { const [a, b] = rand[(i + 1) % rand.length]; g[i ? 'quadraticCurveTo' : 'moveTo'](x, y, (x + a) / 2, (y + b) / 2); }); g.closePath(); };
  g.save(); umriss(); g.lineWidth = 0.9 * pm; g.strokeStyle = 'rgba(140,128,74,0.3)'; g.stroke(); g.fillStyle = 'rgba(146,112,66,0.72)'; g.fill(); g.clip(); g.lineCap = 'round';
  const zeile = (z, breit, col) => { const ph = w() * 6; g.strokeStyle = col; g.lineWidth = breit * pm; g.beginPath(); for (let x = F.x0; x <= F.x1; x += 0.8) g[x > F.x0 ? 'lineTo' : 'moveTo'](px(x), px(z + Math.sin(x * 0.7 + ph) * 0.07)); g.stroke(); };
  for (let z = F.z0 + 1; z < F.z1 + 1; z += reihe) { zeile(z, 0.85, 'rgba(186,150,88,0.38)'); zeile(z, 0.4, 'rgba(206,172,104,0.3)'); zeile(z - reihe / 2, 0.6, 'rgba(92,64,36,0.42)'); zeile(z - reihe / 2 + 0.06, 0.26, 'rgba(66,44,26,0.4)'); }
  for (let i = 0; i < 900; i++) { const x = F.x0 + w() * (F.x1 - F.x0), z = F.z0 + w() * (F.z1 - F.z0), l = 0.1 + w() * 0.22, a = w() * 3.2; g.strokeStyle = w() < 0.6 ? 'rgba(220,190,116,0.4)' : 'rgba(84,60,36,0.35)'; g.lineWidth = 0.07 * pm; g.beginPath(); g.moveTo(px(x), px(z)); g.lineTo(px(x + Math.cos(a) * l), px(z + Math.sin(a) * l)); g.stroke(); }
  g.restore();
  for (const [x, y] of rand) for (let i = 0; i < 3; i++) { const k = (0.12 + w() * 0.3) * pm; g.fillStyle = boden[Math.floor(w() * boden.length)]; g.beginPath(); g.ellipse(x + (w() - 0.5) * 1.1 * pm, y + (w() - 0.5) * 1.1 * pm, k * 1.5, k, w() * 3, 0, 6.3); g.fill(); g.fill(); }
}
