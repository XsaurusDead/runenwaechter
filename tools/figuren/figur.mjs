// Figuren neu bewegen: Clips aus einer GLB lesen, Haltungen ändern (Drehungen, Rumpf, Füße am Boden per Zwei-Knochen-IK, Nachschwingen) und zurückschreiben.
// Netze, Bilder und Knochen bleiben Byte für Byte, wie sie sind. In Ruhe sind alle Knochen ungedreht: x = nicken (+ nach unten), y = drehen (+ nach links), z = neigen.
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { lies } from '../assets/glb_lesen.mjs'; import { lesen as lesePackung } from '../assets/packen.mjs';
const lib = process.env.MESHOPT || 'node_modules/meshoptimizer', { MeshoptEncoder: E } = await import(pathToFileURL(path.resolve(lib, 'meshopt_encoder.module.js')).href); await E.ready;
export const FPS = 30, EXT = 'EXT_meshopt_compression';

// ---- Rechnen mit Drehungen [x,y,z,w] und Punkten
export const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qi = (q) => [-q[0], -q[1], -q[2], q[3]], qn = (q) => { const l = Math.hypot(...q) || 1; return q.map(x => x / l); };
export const qv = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
export const aus = (x, y, z) => { const l = Math.hypot(x, y, z); if (l < 1e-9) return [0, 0, 0, 1]; const s = Math.sin(l / 2) / l; return [x * s, y * s, z * s, Math.cos(l / 2)]; };   // Drehvektor -> Drehung
export const log = (q) => { const p = q[3] < 0 ? q.map(x => -x) : q, l = Math.hypot(p[0], p[1], p[2]); if (l < 1e-9) return [0, 0, 0]; const a = 2 * Math.atan2(l, p[3]) / l; return [p[0] * a, p[1] * a, p[2] * a]; };
export const slerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; } if (d > 0.9995) return qn(a.map((x, i) => x + (b[i] * s - x) * t)); const w = Math.acos(d), q = Math.sin(w), u = Math.sin((1 - t) * w) / q, v = Math.sin(t * w) / q * s; return a.map((x, i) => x * u + b[i] * v); };
export const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mal = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lang = (a) => Math.hypot(...a), norm = (a) => mal(a, 1 / (lang(a) || 1));
export const zwischen = (a, b) => { const u = norm(a), v = norm(b), d = dot(u, v); if (d < -0.9999) return aus(...mal(norm(Math.abs(u[0]) < 0.9 ? kreuz(u, [1, 0, 0]) : kreuz(u, [0, 1, 0])), Math.PI)); return qn([...kreuz(u, v), 1 + d]); };
export const klemm = (x, a, b) => Math.min(b, Math.max(a, x)), weich = (x) => { x = klemm(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };

// ---- Figur
export class Figur {
  constructor(datei) {
    const g = this.g = lies(datei), J = this.J = g.J; this.datei = datei; const N = J.nodes, par = {}; N.forEach((n, i) => (n.children || []).forEach(c => par[c] = i));
    const haut = J.skins[0], js = new Set(haut.joints), folge = []; const geh = (i) => { if (js.has(i)) folge.push(i); for (const c of N[i].children || []) geh(c); }; (J.scenes[0].nodes).forEach(geh);
    this.idx = folge; this.B = folge.map(i => N[i].name); this.nr = Object.fromEntries(this.B.map((n, i) => [n, i])); this.par = folge.map(i => folge.indexOf(par[i])); this.T0 = folge.map(i => N[i].translation || [0, 0, 0]); this.Q0 = folge.map(i => N[i].rotation || [0, 0, 0, 1]); this.S0 = folge.map(i => N[i].scale || [1, 1, 1]);
    this.kinder = this.B.map((_, i) => this.par.map((p, k) => p === i ? k : -1).filter(k => k >= 0)); const W = this.W0 = this.fk({ q: this.Q0, t: this.T0, s: this.S0 }).p;
    // Ende jedes Knochens ohne Kind: fernste Ecke, die fest an ihm hängt
    const R0 = this.fk({ q: this.Q0, t: this.T0, s: this.S0 }).q, je = haut.joints.map(i => folge.indexOf(i)), fern = this.B.map(() => [0, 0, 0]); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const m of J.meshes) for (const p of m.primitives) { const a = p.attributes; if (a.JOINTS_0 === undefined) continue; const P = g.komma(g.les(a.POSITION)), I = g.les(a.JOINTS_0).A, w = g.komma(g.les(a.WEIGHTS_0)); for (let v = 0; v < P.length / 3; v++) { let b = 0; for (let k = 1; k < 4; k++) if (w[v * 4 + k] > w[v * 4 + b]) b = k; if (w[v * 4 + b] < 0.5) continue; const i = je[I[v * 4 + b]], o = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], q = qv(qi(R0[i]), minus(o, W[i])), d = lang(q); if (d > lang(fern[i])) fern[i] = q; for (let e = 0; e < 3; e++) { lo[e] = Math.min(lo[e], o[e]); hi[e] = Math.max(hi[e], o[e]); } } }
    this.ende = fern; this.lo = lo; this.hi = hi; this.gross = hi[1] - lo[1];
    // Rollen
    const da = (...n) => n.map(x => this.nr[x]).find(x => x !== undefined), alle = (re) => this.B.map((n, i) => re.test(n) ? i : -1).filter(i => i >= 0);
    this.wurzel = da('Root') ?? 0; this.becken = da('Hip', 'Hips', 'Hinten', 'Becken', 'Body'); this.brust = [da('Chest'), da('Body')].find(i => i !== undefined && i !== this.becken); this.kopf = da('Head'); this.hals = []; for (let p = this.par[this.kopf]; p >= 0; p = this.par[p]) if (/^(Neck|Hals)/.test(this.B[p])) this.hals.unshift(p); this.kiefer = da('Jaw', 'Kiefer');
    this.beine = []; for (const i of alle(/^(Leg|Bug)/)) { const k = this.kinder[i].find(c => /^(Knie|Knee|Shin)/.test(this.B[c])); if (k === undefined) continue; const f = this.kinder[k].find(c => /^(Foot|Huf)/.test(this.B[c])); this.beine.push({ a: i, b: k, c: f, name: this.B[i], x: Math.sign(W[i][0]), z: W[k][2], frei: !this.unter(i, this.becken), ende: f === undefined ? fern[k] : this.T0[f] }); }
    this.beine.sort((p, q) => q.z - p.z || p.x - q.x); this.arme = {}; for (const i of alle(/^(Arm|Claw)/)) { const b = this.kinder[i].find(c => /^(Elbow|Elle|Ellb|Fore|Hand|Schere|Pincer)/.test(this.B[c])); if (b === undefined) continue; const c = this.kinder[b].find(q => /^(Hand|Weapon|Laterne|Pincer)/.test(this.B[q])); const x = Math.sign(W[i][0]) || 1; this.arme[x] ||= { a: i, b, c, x, ende: c === undefined ? fern[b] : this.T0[c] }; }
    const kette = (re) => { const L = []; for (const i of alle(re)) if (!L.some(k => k.includes(i))) { if (this.par[i] >= 0 && re.test(this.B[this.par[i]])) continue; const k = [i]; let c; while ((c = this.kinder[k.at(-1)].find(q => re.test(this.B[q]))) !== undefined) k.push(c); L.push(k); } return L; };
    this.schwanz = kette(/^(Tail|Schwanz|Sting|Stachel)/)[0] || []; this.ohren = alle(/^Ohr/); this.lider = alle(/^Lid(-?\d|U|O)$/); this.brauen = alle(/^Braue/); this.finger = alle(/^(Finger|Daumen)/); this.fluegel = alle(/^Wing/); this.zangen = alle(/^(Finger|Daumen|Fang|Kiefer[LR]?-?\d?$)/);
    this.tuch = kette(/^(Umhang|Um\d|Mantel|Veil|Rock|Schal|Fetzen|Bahn|Schleier|Ruecken|Zopf|Zipfel|Busch|Band|Bart|Maehne|Feder|Fell|Kette|Moos|Schurz|Latz|Tasche|Anh|Amulett|Aermel|Kamm|Helm|Hut|Fuehler|Zapfen|Troepfchen|Laterne|Ranke|Zunge|Schweb|Lohe|Krone|Kerze|Korb)/); this.h = this.beine.length ? Math.max(0.05, W[this.becken][1] - lo[1]) : this.gross * 0.5; this.sx = (i) => Math.sign(W[i][0]) || 1;
    const anim = this.clips = {}; for (const a of J.animations) anim[a.name] = this.nimm(a); this.namen = J.animations.map(a => a.name);
    // Lidschlag: größte Drehung der Lider im Stehen
    this.zu = {}; const idle = anim.Idle || Object.values(anim)[0]; for (const i of this.lider) { let m = [0, 0, 0]; for (const f of idle.F) { const r = log(f.q[i]); if (lang(r) > lang(m)) m = r; } this.zu[i] = lang(m) > 0.15 ? m : null; }
  }
  unter(i, o) { for (let p = i; p >= 0; p = this.par[p]) if (p === o) return true; return false; }
  // Clip auf gleichmäßige Bilder bringen; wahr = Knochen mit eigener Spur
  nimm(a) {
    const g = this.g, K = a.channels.map(c => { const s = a.samplers[c.sampler]; return { i: this.idx.indexOf(c.target.node), p: c.target.path, T: g.les(s.input).A, V: g.komma(g.les(s.output)), st: s.interpolation === 'STEP' }; }).filter(k => k.i >= 0), D = Math.max(...K.map(k => k.T.at(-1))), n = Math.max(2, Math.round(D * FPS) + 1), F = [], spur = { r: new Set(), t: new Set(), s: new Set() };
    for (const k of K) (k.p === 'rotation' ? spur.r : k.p === 'translation' ? spur.t : spur.s).add(k.i);
    for (let f = 0; f < n; f++) { const t = D * f / (n - 1), P = { q: this.Q0.map(q => [...q]), t: this.T0.map(q => [...q]), s: this.S0.map(q => [...q]) }; for (const k of K) { let j = 0; const { T, V } = k, c = k.p === 'rotation' ? 4 : 3; while (j < T.length - 1 && T[j + 1] < t) j++; const e = Math.min(j + 1, T.length - 1), u = e > j && !k.st ? klemm((t - T[j]) / (T[e] - T[j]), 0, 1) : 0, A = [...V.subarray(j * c, j * c + c)], B = [...V.subarray(e * c, e * c + c)]; if (c === 4) P.q[k.i] = slerp(qn(A), qn(B), u); else P[k.p === 'translation' ? 't' : 's'][k.i] = A.map((x, q) => x + (B[q] - x) * u); } F.push(P); }
    return { D, F, spur };
  }
  fk(P) { const p = [], q = [], s = []; for (let i = 0; i < this.B.length; i++) { const o = this.par[i]; if (o < 0) { p[i] = [...P.t[i]]; q[i] = P.q[i]; s[i] = P.s[i]; } else { p[i] = plus(p[o], qv(q[o], [P.t[i][0] * s[o][0], P.t[i][1] * s[o][1], P.t[i][2] * s[o][2]])); q[i] = qm(q[o], P.q[i]); s[i] = [s[o][0] * P.s[i][0], s[o][1] * P.s[i][1], s[o][2] * P.s[i][2]]; } } return { p, q, s }; }
  dreh(P, i, x, y, z) { if (i === undefined || !(x || y || z)) return; P.q[i] = qm(aus(x, y, z), P.q[i]); }
  // Zwei-Knochen-Kette a-b-Ende so stellen, dass das Ende bei Z liegt; Knick bleibt auf der Seite, auf der er ist (oder bei pol). endQ: Weltdrehung des Endknochens
  ik(P, { a, b, c, ende }, Z, endQ, pol) {
    let W = this.fk(P); const A = W.p[a], B = W.p[b], C = plus(B, qv(W.q[b], ende)), la = lang(minus(B, A)), lb = lang(minus(C, B)); let d = minus(Z, A), l = lang(d); const max = (la + lb) * 0.999, min = Math.abs(la - lb) * 1.02 + 1e-4; l = klemm(l, min, max); d = norm(d);
    let k = pol ? minus(pol, A) : minus(B, A); k = minus(k, mal(d, dot(k, d))); if (lang(k) < 1e-5) k = kreuz([1, 0, 0], d); k = norm(k); const x = (la * la - lb * lb + l * l) / (2 * l), y = Math.sqrt(Math.max(0, la * la - x * x)), Bn = plus(A, plus(mal(d, x), mal(k, y))), Cn = plus(A, mal(d, l));
    const welt = (i, r) => { const o = this.par[i]; const po = o < 0 ? [0, 0, 0, 1] : W.q[o]; P.q[i] = qn(qm(qi(po), qm(r, W.q[i]))); W = this.fk(P); };
    welt(a, zwischen(minus(B, A), minus(Bn, A))); const B2 = W.p[b], C2 = plus(B2, qv(W.q[b], ende)); welt(b, zwischen(minus(C2, B2), minus(Cn, B2))); if (c !== undefined && endQ) P.q[c] = qn(qm(qi(W.q[b]), endQ));
  }
  // Füße einer Haltung: Lage und Drehung (Vorlage für stelle)
  knick(W, b) { const A = W.p[b.a], C = plus(W.p[b.b], qv(W.q[b.b], b.ende)), d = norm(minus(C, A)), v = minus(W.p[b.b], A), k = minus(v, mal(d, dot(v, d))); return lang(k) / (lang(v) || 1) > 0.06 ? norm(k) : null; }
  fuesse(P) { const W = this.fk(P); this.K0 ||= this.beine.map(b => this.knick(this.fk({ q: this.Q0, t: this.T0, s: this.S0 }), b) || [0, 0, 1]); return this.beine.map((b, n) => ({ k: this.knick(W, b) || qv(W.q[b.a], this.K0[n]), p: b.c !== undefined ? W.p[b.c] : plus(W.p[b.b], qv(W.q[b.b], b.ende)), q: b.c !== undefined ? W.q[b.c] : null, h: W.p[b.a], rq: W.q[this.becken], rp: W.p[this.becken] })); }
  // Rumpf hat sich bewegt: Hüften mitnehmen, Füße wieder dorthin, wo sie waren (weg[k] = [x,y,z,nicken] Versatz des k-ten Fußes)
  stelle(P, F, weg = {}, spur) {
    this.beine.forEach((b, k) => { let W = this.fk(P); const f = F[k], w = weg[k]; if (b.frei) { const dq = qm(W.q[this.becken], qi(f.rq)), h = plus(W.p[this.becken], qv(dq, minus(f.h, f.rp))), o = this.par[b.a]; if (lang(minus(h, f.h)) > 1e-4) { P.t[b.a] = o < 0 ? h : qv(qi(W.q[o]), minus(h, W.p[o])).map((x, e) => x / W.s[o][e]); spur?.t.add(b.a); } }
      const Z = w ? plus(f.p, w) : f.p; W = this.fk(P); const ist = b.c !== undefined ? W.p[b.c] : plus(W.p[b.b], qv(W.q[b.b], b.ende)); if (lang(minus(ist, Z)) < 1e-5 && !w?.[3]) return; this.ik(P, b, Z, f.q && (w?.[3] ? qm(aus(w[3], 0, 0), f.q) : f.q), plus(W.p[b.a], mal(qv(qm(W.q[this.becken], qi(f.rq)), f.k), 10 * this.h))); if (spur) { spur.r.add(b.a); spur.r.add(b.b); if (b.c !== undefined) spur.r.add(b.c); } });
  }
}

// ---- Bewegungen als Ganzes verändern
const wo = (i, n, schleife) => schleife ? ((i % (n - 1)) + (n - 1)) % (n - 1) : klemm(i, 0, n - 1);   // Schleifen: letztes Bild = erstes
// Glätten einer Reihe (Drehungen als Drehvektor um die Mitte), sig in Bildern
function glatt(R, sig, schleife) { const n = R.length, m = Math.ceil(sig * 3), g = []; let s = 0; for (let k = -m; k <= m; k++) { const w = Math.exp(-k * k / (2 * sig * sig)); g.push(w); s += w; } return R.map((_, i) => { const o = R[0].map(() => 0); for (let k = -m; k <= m; k++) { const v = R[wo(i + k, n, schleife)], w = g[k + m] / s; for (let e = 0; e < o.length; e++) o[e] += v[e] * w; } return o; }); }
// Drehvektoren einer Reihe ohne Sprung: volle Umdrehungen laufen weiter statt umzuschlagen
const stetig = (R) => { for (let j = 1; j < R.length; j++) { const l = lang(R[j]); if (l < 1e-6) continue; let b = R[j], db = lang(minus(b, R[j - 1])); for (const n of [-3, -2, -1, 1, 2, 3]) { const c = mal(R[j], 1 + n * 2 * Math.PI / l), d = lang(minus(c, R[j - 1])); if (d < db - 1e-6) { b = c; db = d; } } R[j] = b; } return R; };
const mitteQ = (Q) => { const o = [0, 0, 0, 0]; for (const q of Q) { const s = q[0] * Q[0][0] + q[1] * Q[0][1] + q[2] * Q[0][2] + q[3] * Q[0][3] < 0 ? -1 : 1; for (let e = 0; e < 4; e++) o[e] += q[e] * s; } return qn(o); };
// Schwung wie im Zeichentrick: Die Bewegung holt vorher weiter aus und schießt danach über (Kurve minus geglättete Kurve wird verstärkt dazugegeben).
// k: Stärke je Knochen, sig: Breite in Sekunden. Die Zeitpunkte der Umkehr bleiben, wo sie sind; Anfang und Ende auch
export function schwungvoll(C, i, k, sig, schleife, feld = 'q') {
  if (schleife && feld === 'q' && offen(C, i)) return; const n = C.F.length, rand = (f) => schleife ? 1 : weich(f / 4) * weich((n - 1 - f) / 4); if (!k) return;
  if (feld === 'q') {   // Abstand zum geglätteten Verlauf, gemessen von jedem Bild aus: hält auch volle Umdrehungen aus
    const Q = C.F.map(f => f.q[i]), s = sig * FPS, m = Math.ceil(s * 2.6), neu = Q.map((q, j) => { const o = [0, 0, 0], iq = qi(q); let g = 1; for (const r of [1, -1]) { let v = [0, 0, 0]; for (let h = 1; h <= m; h++) { const w = Math.exp(-h * h / (2 * s * s)); v = stetig([v, log(qm(iq, Q[wo(j + r * h, n, schleife)]))])[1]; for (let e = 0; e < 3; e++) o[e] += v[e] * w; g += w; } } return qn(qm(q, aus(...mal(o, -k * rand(j) / g)))); }); C.F.forEach((f, j) => { f.q[i] = neu[j]; }); }
  else { const R = C.F.map(f => f.t[i]), G = glatt(R, sig * FPS, schleife); C.F.forEach((f, j) => { f.t[i] = R[j].map((x, e) => x + (x - G[j][e]) * k * rand(j)); }); }
}
// Ausschlag um die Mitte (Schleifen) oder um die erste Haltung (einmalige Bewegungen) vergrößern
export function staerker(C, i, k, schleife, achse = [1, 1, 1]) { const m = schleife ? mitteQ(C.F.map(f => f.q[i])) : C.F[0].q[i]; const R = stetig(C.F.map(f => log(qm(qi(m), f.q[i])))); C.F.forEach((f, j) => { f.q[i] = qm(m, aus(...R[j].map((x, e) => x * (1 + (k - 1) * achse[e])))); }); }
// Später dran: Kettenglieder folgen um s Sekunden
export function spaeter(C, i, s, schleife) { const n = C.F.length, Q = C.F.map(f => f.q[i]); C.F.forEach((f, j) => { const x = j - s * FPS, a = Math.floor(x); f.q[i] = slerp(Q[wo(a, n, schleife)], Q[wo(a + 1, n, schleife)], x - a); }); }
// Nachschwingen: Die Spitze jedes Glieds hängt an einer Feder; die Haltung des Clips ist ihr Ziel. w = Eigenfrequenz (rad/s), z = Dämpfung, max = größter Ausschlag
export function federn(fig, C, ketten, { w = 13, z = 0.35, max = 0.55, schwer = 0 } = {}, schleife) {
  const n = C.F.length, dt = C.D / (n - 1); for (const K of ketten) K.forEach((i, tief) => {
    const k = fig.kinder[i][0], d = k !== undefined && K[tief + 1] === k ? fig.T0[k] : lang(fig.ende[i]) > 0.01 ? fig.ende[i] : fig.T0[k ?? i]; if (lang(d) < 1e-3) return; const ziel = C.F.map(f => { const W = fig.fk(f); return [plus(W.p[i], qv(W.q[i], d)), W.p[i], W.q[fig.par[i]] || [0, 0, 0, 1], W.q[i]]; }), W = w / (1 + tief * 0.22), r = lang(d), u = 6, h = dt / u;
    let p = [...ziel[0][0]], v = [0, 0, 0]; const aus1 = []; for (let lauf = schleife ? 0 : 2; lauf < 3; lauf++) for (let j = 0; j < (schleife ? n - 1 : n); j++) {
      const a = ziel[wo(j - 1, n, schleife)], b = ziel[j]; if (j || lauf && schleife) for (let q = 1; q <= u; q++) { const g = q / u; for (let e = 0; e < 3; e++) { const Z = a[0][e] + (b[0][e] - a[0][e]) * g - (e === 1 ? schwer * r : 0); v[e] += ((Z - p[e]) * W * W - v[e] * 2 * z * W) * h; } p = plus(p, mal(v, h)); const o = [0, 1, 2].map(e => a[1][e] + (b[1][e] - a[1][e]) * g), zi = norm(minus([0, 1, 2].map(e => a[0][e] + (b[0][e] - a[0][e]) * g), o)); let l = norm(minus(p, o)); const w0 = Math.acos(klemm(dot(l, zi), -1, 1)); if (w0 > max * 1.3) { const R = log(zwischen(zi, l)), m = max * 1.3 / (lang(R) || 1); l = qv(aus(...mal(R, m)), zi); v = mal(v, 0.7); } p = plus(o, mal(l, r)); }
      if (lauf === 2) aus1[j] = [...p]; }
    if (schleife) aus1[n - 1] = aus1[0]; C.F.forEach((f, j) => { const [Z, o, pq, wq] = ziel[j]; let R = log(zwischen(minus(Z, o), minus(aus1[j], o))); const l = lang(R); if (l < 1e-5) return; R = mal(R, max * Math.tanh(l / max) / l); f.q[i] = qn(qm(qi(pq), qm(aus(...R), wq))); }); C.spur.r.add(i); });
}
// Dreht sich ein Knochen über das Ende der Schleife hinaus weiter (Ringe, Kränze mit Drehsymmetrie)?
export const offen = (C, i) => lang(log(qm(C.F.at(-1).q[i], qi(C.F[0].q[i])))) > 0.03;
export function schliesse(C, auf) { const a = C.F[0], z = C.F.at(-1); a.q.forEach((q, i) => { if (!auf.has(i)) z.q[i] = [...q]; }); z.t = a.t.map(q => [...q]); z.s = a.s.map(q => [...q]); }
// Clip mehrmals hintereinander (Schleife); offene Drehungen laufen über die Nahtstellen weiter
export function mehrmals(C, n) { const F = []; const k = C.F.length - 1; for (let r = 0; r < n; r++) for (let j = 0; j < k; j++) F.push(C.F[j]); F.push(C.F[0]); const G = F.map(P => ({ q: P.q.map(x => [...x]), t: P.t.map(x => [...x]), s: P.s.map(x => [...x]) })); C.F[0].q.forEach((q, i) => { if (!offen(C, i)) return; const d = qm(C.F[k].q[i], qi(q)); let z = [0, 0, 0, 1]; for (let r = 0; r <= n; r++) { for (let j = 0; j < k && r * k + j < G.length; j++) G[r * k + j].q[i] = qn(qm(z, G[r * k + j].q[i])); z = qm(d, z); } }); return { D: C.D * n, F: G, spur: { r: new Set(C.spur.r), t: new Set(C.spur.t), s: new Set(C.spur.s) } }; }

// ---- Schreiben: nur die Bewegungen werden ersetzt. duenn: Spuren ausdünnen (Schlüsselbilder weglassen, die sich aus den Nachbarn ergeben), Winkel in rad
export function schreibe(fig, ziel, { clips = fig.clips, namen = Object.keys(clips), duenn = 0.0022, voll = /^(Move|Walk|Gallop|Run)$/ } = {}) {
  const src = lesePackung(fig.datei), jl = src.readUInt32LE(12), J = JSON.parse(src.subarray(20, 20 + jl).toString('utf8')), BIN = src.subarray(28 + jl), alt = new Set(); for (const a of J.animations) for (const s of a.samplers) { alt.add(s.input); alt.add(s.output); }
  // übrige Zugriffe behalten; Ansichten der alten Bewegungen fallen weg
  const accs = [], neuA = new Map(), views = [], neuV = new Map(), chunks = []; let len = 0, fall = 0; const put = (u8) => { const o = len; chunks.push(u8); len += u8.length; const p = (4 - len % 4) % 4; if (p) { chunks.push(new Uint8Array(p)); len += p; } return o; };
  const sicht = (i) => { if (neuV.has(i)) return neuV.get(i); const v = structuredClone(J.bufferViews[i]), e = v.extensions?.[EXT], q = e || v, d = BIN.subarray(q.byteOffset || 0, (q.byteOffset || 0) + q.byteLength); q.byteOffset = put(d); if (e) { v.byteOffset = fall; fall += Math.ceil(v.byteLength / 4) * 4; } views.push(v); neuV.set(i, views.length - 1); return views.length - 1; };
  J.accessors.forEach((a, i) => { if (alt.has(i)) return; neuA.set(i, accs.length); accs.push({ ...a, ...(a.bufferView !== undefined ? { bufferView: sicht(a.bufferView) } : {}) }); });
  for (const m of J.meshes || []) for (const p of m.primitives) { for (const k in p.attributes) p.attributes[k] = neuA.get(p.attributes[k]); if (p.indices !== undefined) p.indices = neuA.get(p.indices); for (const t of p.targets || []) for (const k in t) t[k] = neuA.get(t[k]); } for (const s of J.skins || []) if (s.inverseBindMatrices !== undefined) s.inverseBindMatrices = neuA.get(s.inverseBindMatrices); for (const im of J.images || []) if (im.bufferView !== undefined) im.bufferView = sicht(im.bufferView);
  const attr = (A, c, bits, mode, minmax) => { const n = A.length / c, st = c * 4, roh = new Uint8Array(A.buffer, A.byteOffset, A.byteLength), inp = bits ? E.encodeFilterExp(A, n, st, bits, mode) : roh, enc = E.encodeGltfBuffer(inp, n, st, 'ATTRIBUTES'); views.push({ buffer: 1, byteOffset: fall, byteLength: n * st, extensions: { [EXT]: { buffer: 0, byteOffset: put(enc), byteLength: enc.length, byteStride: st, count: n, mode: 'ATTRIBUTES', ...(bits ? { filter: 'EXPONENTIAL' } : {}) } } }); fall += n * st; const a = { bufferView: views.length - 1, componentType: 5126, count: n, type: ['', 'SCALAR', '', 'VEC3', 'VEC4'][c] }; if (minmax) { a.min = [A[0]]; a.max = [A[n - 1]]; } accs.push(a); return accs.length - 1; };
  const zeiten = new Map(), zeit = (T) => { const k = T.join(); if (!zeiten.has(k)) zeiten.set(k, attr(Float32Array.from(T), 1, 0, null, true)); return zeiten.get(k); };
  J.animations = namen.map(name => { const C = clips[name], n = C.F.length, A = { name, channels: [], samplers: [] }, fest = voll.test(name);
    const spur = (i, pfad, V, c, tol) => {
      if (c === 4) for (let j = 1; j < n; j++) if (V[j][0] * V[j - 1][0] + V[j][1] * V[j - 1][1] + V[j][2] * V[j - 1][2] + V[j][3] * V[j - 1][3] < 0) V[j] = V[j].map(x => -x);
      let ruht = true; for (let j = 1; ruht && j < n; j++) for (let e = 0; e < c; e++) if (Math.abs(V[j][e] - V[0][e]) > tol * 0.2) { ruht = false; break; } let K; if (ruht) { const R = pfad === 'rotation' ? fig.Q0[i] : pfad === 'translation' ? fig.T0[i] : fig.S0[i]; if (V[0].every((x, e) => Math.abs(x - R[e]) < tol * 0.2)) return; K = [0, n - 1]; }
      else if (fest) K = V.map((_, j) => j); else { K = [0]; let a = 0; while (a < n - 1) { let b = Math.min(n - 1, a + 2), gut = a + 1; for (; b < n && b - a <= 24; b++) { let ok = true; for (let j = a + 1; ok && j < b; j++) { const u = (j - a) / (b - a); let q = V[a].map((x, e) => x + (V[b][e] - x) * u); if (c === 4) q = qn(q); let d = 0; for (let e = 0; e < c; e++) d += (q[e] - V[j][e]) ** 2; if (d > tol * tol * (c === 4 ? 0.25 : 1)) ok = false; } if (!ok) break; gut = b; } K.push(gut); a = gut; } }
      A.samplers.push({ input: zeit(K.map(j => C.D * j / (n - 1))), output: attr(Float32Array.from(K.flatMap(j => V[j])), c, c === 4 ? 15 : 17, c === 4 ? 'Separate' : 'SharedComponent'), interpolation: 'LINEAR' }); A.channels.push({ sampler: A.samplers.length - 1, target: { node: fig.idx[i], path: pfad } }); };
    for (let i = 0; i < fig.B.length; i++) { spur(i, 'rotation', C.F.map(f => f.q[i]), 4, fig.kinder[i].length ? duenn : duenn * 2.2); spur(i, 'translation', C.F.map(f => f.t[i]), 3, fig.gross * 0.0006); spur(i, 'scale', C.F.map(f => f.s[i]), 3, 0.0008); }
    return A; });
  J.accessors = accs; J.bufferViews = views; J.buffers = [{ byteLength: len }, { byteLength: fall, extensions: { [EXT]: { fallback: true } } }]; let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]); const head = Buffer.alloc(20), bh = Buffer.alloc(8), bin = Buffer.concat(chunks); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bin.length, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16); bh.writeUInt32LE(bin.length, 0); bh.write('BIN\0', 4);
  fs.writeFileSync(ziel, Buffer.concat([head, js, bh, bin])); return [src.length, 28 + js.length + bin.length];
}
