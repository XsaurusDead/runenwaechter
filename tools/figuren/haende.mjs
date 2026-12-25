// Hände des Spielers: acht Haltungen, je zwölf Sekunden mit eigenen Fingerspielen. node tools/figuren/haende.mjs <alt.glb> <neu.glb> …
// Die Haltungen kommen aus dem ersten Bild der alten Clips. Beugen geht um die Achse jedes Glieds (+ = zur Handfläche), spreizen um die Achse der Handfläche (+ = zum Daumen).
import { Figur, schreibe, qm, qi, aus, log, slerp, kreuz, norm, minus, plus, mal, klemm, weich } from './figur.mjs';
const T2 = Math.PI * 2, G = Math.PI / 180, N = 361, D = 12, FINGER = ['Zeige', 'Mittel', 'Ring', 'Klein', 'Daumen'], [Z, M, R, K, Dm] = FINGER;
const halt = (u, a, b, c, d) => weich((u - a) / (b - a)) * (1 - weich((u - c) / (d - c))), stoss = (u, a, b) => u <= a || u >= b ? 0 : Math.sin(Math.PI * (u - a) / (b - a)) ** 2;
// klopfen: heben, schlagen, kurz nachfedern (x: Zeit seit Beginn in s)
const klopf = (x, d = 0.34) => x < 0 || x > d * 1.9 ? 0 : x < d * 0.62 ? -weich(x / (d * 0.62)) : x < d ? -1 + 1.25 * weich((x - d * 0.62) / (d * 0.38)) : 0.25 * Math.exp(-(x - d) * 14) * Math.cos((x - d) * 30);

// b: Bühne eines Bildes. zu(Finger, Haltung, w), beuge(Finger, Grad, Verteilung), spreiz(Finger, Grad), roll(x, y, z) Handgelenk in Grad
const SPIEL = {
  // Finger öffnen sich nacheinander und legen sich wieder an
  umgreifen: (b, t, d, k = 1, reihe = [K, R, M, Z, Dm]) => reihe.forEach((f, i) => { const u = t / d - i * 0.13, v = halt(u, 0, 0.16, 0.24, 0.46); b.zu(f, 'Offen', (f === Dm ? 0.13 : 0.20) * v * k); b.beuge(f, 2.2 * k * stoss(u, 0.40, 0.62)); }),
  trommeln: (b, t, d, k = 1, n = 3, reihe = [K, R, M, Z]) => { for (let r = 0; r < n; r++) reihe.forEach((f, i) => b.beuge(f, 11 * k * klopf(t - r * d / n - i * 0.085), [1, 0.35, 0.1])); },
  tippen: (b, t, d, k = 1, f = Z, n = 2) => { for (let r = 0; r < n; r++) b.beuge(f, 15 * k * klopf(t - 0.05 - r * 0.42), [1, 0.5, 0.2]); },
  streichen: (b, t, d, k = 1) => { const v = halt(t / d, 0, 0.14, 0.82, 1), y = Math.sin(T2 * t * 0.85); b.spreiz(Dm, 7.5 * y * v * k); b.beuge(Dm, (2.0 * Math.cos(T2 * t * 1.7) - 3.0) * v * k, [0.4, 0.6, 1]); b.beuge(Z, 1.2 * y * v * k); },
  pressen: (b, t, d, k = 1) => { const v = halt(t / d, 0, 0.2, 0.62, 1), z = Math.sin(T2 * 9 * t) * halt(t / d, 0.25, 0.4, 0.58, 0.7); [Z, M, R, K, Dm].forEach((f, i) => b.beuge(f, (2.6 * v + 0.35 * z * (i % 2 ? 1 : -1)) * k)); b.roll(-1.2 * v * k, 0, 0); },
  // Daumen reibt an Zeige- und Mittelfinger
  reiben: (b, t, d, k = 1) => { const v = halt(t / d, 0, 0.22, 0.76, 1), a = T2 * 1.35 * t; b.zu(Z, 'Zwicken', 0.90 * v); b.zu(M, 'Zwicken', 0.62 * v); b.zu(Dm, 'Zwicken', 0.92 * v); b.zu(R, 'Zwicken', 0.25 * v); b.zu(K, 'Zwicken', 0.15 * v); b.spreiz(Dm, 5.5 * Math.sin(a) * v * k); b.beuge(Dm, 4 * Math.cos(a) * v * k, [0.2, 0.7, 1]); b.beuge(Z, 4.5 * Math.sin(a + 0.8) * v * k, [0.3, 1, 0.8]); b.beuge(M, 3 * Math.sin(a - 0.6) * v * k, [0.3, 1, 0.8]); b.roll(4 * v, 0, 6 * v); },
  // Faust ballen, dann alle Finger weit strecken
  recken: (b, t, d, k = 1) => { const u = t / d; [K, R, M, Z, Dm].forEach((f, i) => { b.zu(f, 'Faust', (f === Dm ? 0.55 : 0.72) * halt(u - i * 0.018, 0, 0.26, 0.38, 0.52) * k); const w = halt(u - (4 - i) * 0.012, 0.42, 0.60, 0.74, 1); b.zu(f, 'Offen', w); b.beuge(f, -5 * w); b.spreiz(f, [-9, -4, 1, 5, 9][i] * w * k + 0.6 * Math.sin(T2 * 8 * t + i) * halt(u, 0.55, 0.62, 0.70, 0.76)); }); b.roll(7 * halt(u, 0, 0.26, 0.38, 0.52) - 13 * halt(u, 0.42, 0.60, 0.74, 1), 0, 0); },
  // Welle durch die Finger, als liefe Wasser darüber
  welle: (b, t, d, k = 1, n = 2) => { const v = halt(t / d, 0, 0.18, 0.80, 1); [K, R, M, Z].forEach((f, i) => { const a = T2 * (n * t / d - i * 0.13); b.beuge(f, (13 - 13 * Math.cos(a)) * v * k, [0.8, 1, 0.7]); b.spreiz(f, [-3, -1, 1, 3][i] * v); }); b.beuge(Dm, (5 - 5 * Math.cos(T2 * (n * t / d - 0.5))) * v * k); b.roll(0, 5 * Math.sin(T2 * n * t / d) * v * k, 4 * Math.sin(T2 * n * t / d - 0.7) * v * k); },
  flattern: (b, t, d, k = 1) => { const v = halt(t / d, 0, 0.2, 0.75, 1); FINGER.forEach((f, i) => { b.beuge(f, 6 * Math.sin(T2 * (1.7 + i * 0.23) * t + i * 1.9) * v * k, [1, 0.8, 0.6]); b.spreiz(f, 2.5 * Math.sin(T2 * 0.9 * t + i * 2.2) * v * k); }); },
  // Komm her
  winken: (b, t, d, k = 1, n = 2) => { const p = (t / d * n) % 1, v = halt(t / d, 0, 0.08, 0.92, 1); b.beuge(Z, 46 * stoss(p, 0.05, 0.85) * v * k, [0.55, 1, 0.75]); b.roll(-3 * stoss(p, 0.05, 0.85) * v, 0, 0); b.beuge(M, 2 * stoss(p, 0.1, 0.9) * v); },
  weisen: (b, t, d, k = 1) => { const u = t / d, v = stoss(u, 0.05, 0.4) - 0.8 * Math.exp(-Math.max(0, u - 0.42) * 9) * weich((u - 0.36) / 0.08); b.beuge(Z, 13 * v * k, [1, 0.8, 0.4]); b.roll(-4 * v * k, 0, 0); },
  kreisen: (b, t, d, k = 1) => { const v = halt(t / d, 0, 0.16, 0.84, 1), a = T2 * 1.1 * t; b.beuge(Z, (6 + 6 * Math.sin(a)) * v * k, [1, 0.5, 0.2]); b.spreiz(Z, 6 * Math.cos(a) * v * k); b.roll(1.5 * Math.sin(a) * v, 0, 1.5 * Math.cos(a) * v); },
  zupfen: (b, t, d, k = 1) => { const v = halt(t / d, 0, 0.3, 0.5, 0.8); b.zu(Z, 'Offen', 0.35 * v * k); b.zu(Dm, 'Offen', 0.30 * v * k); b.beuge(Z, 2 * stoss(t / d, 0.78, 1)); },
  rollen: (b, t, d, k = 1) => { const v = halt(t / d, 0, 0.15, 0.85, 1), a = T2 * 1.2 * t; b.beuge(Dm, 3.2 * Math.sin(a) * v * k, [0.2, 0.6, 1]); b.spreiz(Dm, 3.6 * Math.cos(a) * v * k); b.beuge(Z, 3.2 * Math.sin(a + 1) * v * k, [0.4, 1, 0.8]); b.beuge(M, 2 * Math.sin(a) * v, [0.5, 1, 0.5]); },
};
// Haltung: [Atem, Spiele [Name, ab, Dauer, Stärke, …]]. Die erste Sekunde bleibt ruhig: Das Spiel fängt einen Clip beim Wechsel der Haltung vorn an
const PLAN = {
  Ruhe: [1, [['welle', 1.5, 2.6, 0.8, 2], ['reiben', 5.0, 2.5], ['recken', 8.4, 3.0]]],
  Offen: [1, [['welle', 1.2, 3.4, 1, 3], ['flattern', 5.4, 2.4], ['recken', 8.6, 2.9, 0.85]]],
  Stab: [0.35, [['umgreifen', 1.6, 2.2], ['tippen', 4.7, 1.2], ['streichen', 6.7, 2.2], ['pressen', 9.7, 1.8]]],
  Flasche: [0.35, [['trommeln', 1.5, 1.5, 0.9, 2], ['umgreifen', 4.4, 2.0, 0.8], ['streichen', 7.2, 2.1, 0.8], ['tippen', 10.2, 1.2, 0.8, Z, 2]]],
  Faust: [0.35, [['umgreifen', 1.6, 2.1, 1.2], ['pressen', 5.2, 2.0, 1.1], ['streichen', 8.6, 2.0, 0.7]]],
  Zeigen: [0.7, [['winken', 1.5, 1.7], ['weisen', 4.6, 1.5], ['kreisen', 7.4, 2.9]]],
  Buch: [0.8, [['tippen', 1.5, 1.2, 0.9, Dm, 2], ['trommeln', 4.0, 1.9, 0.8, 3], ['streichen', 7.2, 2.3, 1.1], ['tippen', 10.3, 0.9, 0.7, Dm, 1]]],
  Zwicken: [0.35, [['rollen', 1.3, 2.6], ['zupfen', 5.0, 1.6], ['rollen', 7.6, 2.4, 1.2], ['zupfen', 10.4, 1.3, 0.6]]],
};
export function haende(datei) {
  const f = new Figur(datei), nr = f.nr, alt = f.clips, HALT = Object.fromEntries(Object.keys(alt).map(n => [n, alt[n].F[0].q])), L = {}, clips = {};
  const li = f.W0[nr.Daumen1][0] < 0 ? -1 : 1, st = f.par[nr.Hand], hoch = (v) => { let q = [0, 0, 0, 1]; for (let i = nr.Hand; i >= 0; i = f.par[i] ?? -1) q = qm(f.Q0[i], q); const p = qi(q), [x, y, z, w] = p; const t = mal(kreuz([x, y, z], v), 2); return plus(plus(v, mal(t, w)), kreuz([x, y, z], t)); };
  for (const n of FINGER) { const P = [1, 2, 3].map(i => hoch(f.W0[nr[n + i]])); P.push(plus(P[2], minus(P[2], P[1]))); const innen = n === Dm ? norm([-0.62 * li, 0.10, 0.78]) : [0, 0, 1]; L[n] = [0, 1, 2].map(i => ({ i: nr[n + (i + 1)], achse: norm(kreuz(norm(minus(P[i + 1], P[i])), innen)), spreiz: mal(innen, -li) })); }
  for (const name of Object.keys(alt)) {
    const [atem, spiele] = PLAN[name], F = [], basis = HALT[name];
    for (let j = 0; j < N; j++) {
      const t = D * (j % (N - 1)) / (N - 1), p = t / 4, bg = {}, sp = {}, zu = {}, ro = [0, 0, 0];
      const b = { zu: (n, h, w) => (zu[n] ||= []).push([h, klemm(w, 0, 1)]), beuge: (n, g, v = [0.8, 1, 0.65]) => { const q = bg[n] ||= [0, 0, 0]; v.forEach((x, i) => q[i] += g * x); }, spreiz: (n, g) => sp[n] = (sp[n] || 0) + g, roll: (x, y, z) => { ro[0] += x; ro[1] += y * li; ro[2] += z * li; } };
      FINGER.forEach((n, i) => { b.beuge(n, atem * (3.4 * Math.sin(T2 * (p - 0.07 * i)) + (atem > 0.5 ? 1.5 * Math.sin(T2 * (p * 5 / 3 + 0.13 * i)) : 0.4 * Math.sin(T2 * (p * 2 + 0.2 * i)))), [0.5, 0.75, 0.5]); }); if (atem > 0.5) b.roll(1.1 * Math.sin(T2 * (p - 0.1)), 0.8 * Math.sin(T2 * p * 2 / 3), 1.2 * Math.sin(T2 * (p / 3 + 0.2)));
      for (const [g, t0, d, k, ...rest] of spiele) if (t > t0 && t < t0 + d + 0.6) SPIEL[g](b, t - t0, d, k, ...rest);
      const P = { q: basis.map(q => [...q]), t: f.T0.map(x => [...x]), s: f.S0.map(x => [...x]) };
      for (const n of FINGER) L[n].forEach((g, i) => { let q = basis[g.i]; for (const [h, w] of zu[n] || []) q = slerp(q, HALT[h][g.i], w); q = qm(q, aus(...mal(g.achse, (bg[n]?.[i] || 0) * G))); if (!i && sp[n]) q = qm(aus(...mal(g.spreiz, sp[n] * G)), q); P.q[g.i] = q; });
      if (name !== 'Stab' && name !== 'Flasche' && name !== 'Buch') P.q[nr.Hand] = qm(basis[nr.Hand], aus(ro[0] * G, ro[1] * G, ro[2] * G));
      for (const [k, g, ph] of [['Saum1', 2.6, 0.1], ['Saum2', 1.9, 0.35]]) P.q[nr[k]] = qm(aus(g * G * (Math.sin(T2 * (p + ph)) + 0.35 * Math.sin(T2 * (p * 7 / 3 + ph))), 0, 0), aus(0, 0, g * 0.8 * G * (Math.sin(T2 * (p * 4 / 3 + ph)) + 0.4 * Math.sin(T2 * (p * 3 + ph)))));
      F.push(P);
    }
    clips[name] = { D, F, spur: { r: new Set(), t: new Set(), s: new Set() } };
  }
  return [f, clips];
}
const A = process.argv.slice(2); for (let i = 0; i + 1 < A.length; i += 2) { const [f, clips] = haende(A[i]), g = schreibe(f, A[i + 1], { clips, duenn: 0.0016 }); console.log(A[i + 1].split('/').pop(), g.map(x => x >> 10).join(' -> '), 'kB'); }
