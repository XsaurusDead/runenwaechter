// Sterben: Schwung, Stoß und Aufschlag. Die Sterbeclips der Figuren spielen auf der Stelle; hier kommt dazu, was sie mit dem Ort und dem
// Treffer verbindet: Wer rannte, rutscht aus. Der tödliche Treffer drückt den Körper weg und dreht ihn so, dass er mit dem Stoß fällt.
// Beim Aufprall staubt es und der Körper federt kurz nach. Schatten, Staub und Glut folgen dem liegenden Körper, nicht dem alten Standplatz.
// view.js ruft beginne() beim Tod und schritt() in jedem Bild auf; alles läuft nur im Bild, die Simulation weiß davon nichts.

// Aus den Clips gemessen (tools: siehe docs/DESIGN.md, „Sterben“): [Aufschlag im Clip (s), Schwerpunkt am Ende rechts (m), vorn (m), Ausdehnung liegend / stehend]
export const TOD = {
  wolf: [0.7, 0.31, 0.2, 1.08], keiler: [1.2, -0.5, 0.2, 1.1], spider: [0.8, 0.07, 0.01, 0.65], snake: [0.75, -0.05, -0.98, 1.5], rat: [0.75, -0.01, -0.75, 1.35],
  wasp: [0.9, -0.07, 0.92, 1.3], deer: [0.6, 0.06, 0.28, 1.15], stag: [0.6, -0.05, 0.6, 1.25], fox: [0.5, 0.05, 0.11, 1], frog: [0.5, 0, 0.02, 1], orc: [2.1, -0.03, 1.8, 1.2],
  schneegeist: [1, 0.17, 0.03, 1.4], frostritter: [1, 0.13, 1.36, 1.7], frostwolf: [0.75, 0.35, 0.17, 1.1], frostlaterne: [0.65, 0.71, 0.02, 1.5], eisskorpion: [0.8, -0.03, -0.17, 1.3],
  polarfuchs: [0.3, 0.12, 0.1, 1.05], frostriese: [1.55, 0.35, 3, 1.6], koloss: [2.05, 0.03, 3.59, 1.5],
  witwe: [1.6, -0.08, -0.3, 0.8], kumpel: [1.2, -0.01, 1.08, 1.35], fledermaus: [0.8, 0.36, 0.42, 1.1], geist: [1.2, -0.25, 0.48, 1.2], skorpion: [1, -0.25, -0.18, 1.25], mimic: [0.8, 0.01, -0.24, 1.1],
  waechter: [2.05, 0.13, 1.41, 1.5],
  mumie: [1.1, -0.01, 1.34, 1.7], wuestenkobra: [0.8, 0.24, 0.32, 1.3], grabgeist: [1.25, 0.09, 0.57, 0.5], sandskorpion: [1.2, 0.05, -0.25, 1.25], schakal: [0.75, 0.38, 0.28, 1.2],
  fennek: [0.75, 0.18, 0.17, 1.2], skarabaeus_klein: [0.4, 0.04, 0.07, 1], grabwaechter: [0.9, 0.01, -1.59, 1.8], sandgolem: [1.7, 0.01, 0.84, 1.6], skarabaeus: [1.35, 0.23, 1.9, 1.08],
  glutritter: [1.7, -1.44, 0.36, 1.4], imp: [0.7, -0.03, -0.83, 1.3], spitter: [0.75, 0.34, 0.13, 1.3], hound: [0.75, 0.4, 0.26, 1.08], watcher: [0.7, 0.02, 0.04, 1.2], brute: [1.05, 0, -1.41, 1.4],
  azgor: [1.3, 0.74, 0.44, 0.85], phoenix: [1.75, 0.94, -1.14, 1.1],
};
// Geister haben keinen Körper, der aufschlägt: kein Staub, kein Nachfedern; sie lösen sich schon im Sinken auf
const GEIST = new Set(['schneegeist', 'geist', 'grabgeist', 'wasp']);

const winkel = (a) => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI, weich = (x) => x * x * (3 - 2 * x), klemme = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// Ergänzt v.die (d) um alles für Schwung und Aufschlag. clip: Dauer des Sterbeclips in Sekunden oder 0
export function beginne(v, d, clip) {
  const M = TOD[v.key], B = d.boss, gross = B || !!v.def.mini, r = v.def.radius || 0.5;
  // Kleine sterben etwas flotter und nie zwei im selben Takt; Große behalten ihr Gewicht
  d.tempo = clip ? (gross ? 1 : 1.1 + Math.random() * 0.14) : 1; d.geist = GEIST.has(v.key);
  d.auf = clip ? (M ? M[0] : clip * 0.6) / d.tempo : d.fall;
  if (clip) d.dis0 = d.geist ? d.auf * 0.8 : Math.max(d.dis0, clip / d.tempo + (B ? 1 : gross ? 0.9 : 0.55));   // erst liegen, dann vergehen
  if (d.geist) d.dis = 1.15;
  d.mx = clip && M ? M[1] : 0; d.mz = clip && M ? M[2] : v.tall ? -v.h * 0.45 : 0; d.breit = clip && M ? M[3] : v.tall ? 1.3 : 1;
  // Schwung aus dem Lauf und Stoß durch den Treffer (v.stoss: Richtung und Stärke aus der Simulation), beides in m/s
  let sx = v.wx || 0, sz = v.wz || 0; const l = Math.hypot(sx, sz), S = v.stoss, zart = B ? 0 : gross ? 0.18 : klemme(1.25 - r * 0.75, 0.35, 1); if (l > 4.5) { sx *= 4.5 / l; sz *= 4.5 / l; }
  const lauf = v.look.air || v.key === 'azgor' ? 0 : B ? 0.3 : 0.7; d.sx = sx * lauf; d.sz = sz * lauf; d.kipp = 0;
  if (S) {
    d.sx += S[0] * S[2] * 3 * zart; d.sz += S[1] * S[2] * 3 * zart; d.kipp = 0.26 * zart * S[2];
    const ry = v.root.rotation.y, s = Math.sin(ry), c = Math.cos(ry); d.kx = S[0] * c - S[1] * s; d.kz = S[0] * s + S[1] * c;   // Stoß im Raum der Figur
    // Figur so drehen, dass der Clip mit dem Stoß fällt (nur ein Stück, und nur wenn er halbwegs in die Richtung fällt)
    if (!B && Math.hypot(d.mx, d.mz) > 0.3) { const u = winkel(Math.atan2(d.kx, d.kz) - Math.atan2(d.mx, d.mz)); if (Math.abs(u) < 2) d.dreh = klemme(u, -0.8, 0.8); else { d.sx *= 0.55; d.sz *= 0.55; } }
  }
  d.ry = v.root.rotation.y; d.vy = 0; d.ox = d.oz = 0; v.shr = v.shs;
}

// Ein Bild weiter: Rutschen, Drehen, Fallen. L: Karte. Gibt true zurück, wenn der Körper genau jetzt aufschlägt
export function schritt(v, d, dt, L) {
  const p = v.root.position, k = klemme(d.t / Math.max(d.auf, 0.05));
  if (d.sx || d.sz) {
    const col = L.colFor ? L.colFor(p.y) : L.col, q = { x: p.x + d.sx * dt, z: p.z + d.sz * dt }; col?.resolve?.(q, Math.min(0.45, v.def.radius));
    const h0 = L.heightAt(p.x, p.z), h1 = L.heightAt(q.x, q.z), boden = p.y - h0 < 0.2;
    if (Math.abs(h1 - h0) > 0.12 + Math.hypot(q.x - p.x, q.z - p.z) * 1.4) d.sx = d.sz = 0;   // Kante, Grube, Stufe: hier bleibt der Körper liegen
    else { p.x = q.x; p.z = q.z; if (boden) p.y += h1 - h0; }
    const b = Math.exp(-dt * (d.t < d.auf * 0.8 && !boden ? 1.2 : d.t < d.auf ? 3.6 : 8)); d.sx *= b; d.sz *= b; if (Math.hypot(d.sx, d.sz) < 0.03) d.sx = d.sz = 0;
  }
  // Wer in der Luft stirbt und keinen eigenen Sturz mitbringt (look.fall), fällt mit der Schwerkraft
  if (!v.look.fall && !d.boss) { const g = L.heightAt(p.x, p.z); if (p.y > g + 0.04) { d.vy += 9.8 * dt; p.y = Math.max(g, p.y - d.vy * dt); } }
  if (d.dreh) v.root.rotation.y = d.ry + d.dreh * weich(klemme(d.t / Math.min(0.5, d.auf)));
  // Mitte des Körpers gegenüber dem Standplatz, wächst mit dem Fall (Schatten, Staub, Glut)
  const f = weich(klemme((k - 0.25) / 0.75)), s = Math.sin(v.root.rotation.y), c = Math.cos(v.root.rotation.y), mx = d.mx * f, mz = d.mz * f; d.ox = mx * c + mz * s; d.oz = mz * c - mx * s;
  v.shr = v.shs * (1 + (d.breit - 1) * f);
  if (!d.schlag && d.t >= d.auf) { d.schlag = true; return !d.geist; } return false;
}

// Zusätzliche Neigung (Ruck in Stoßrichtung) und Nachfedern nach dem Aufschlag; auf die fertige Haltung des Modells obendrauf
export function ruck(v, d) {
  if (d.kipp) { const a = d.kipp * Math.min(1, d.t / 0.07) * Math.exp(-Math.max(0, d.t - 0.07) * 6.5); v.model.rotation.x += a * d.kz; v.model.rotation.z -= a * d.kx; }
  if (d.schlag && !d.geist) { const t = d.t - d.auf; if (t < 0.17) v.model.position.y += Math.min(0.1, v.h * 0.035) * Math.sin(t / 0.17 * Math.PI); }
}
