// Leib des Spielers (assets/schatzkammer/Robe, Guertel): zu sehen, wenn man an sich herunterschaut. Robe in den Farben der Verkleidung,
// deren Stoff der Bewegung nachschwingt, Stiefel, die mitlaufen, und ein Gürtel, an dem die Tränke hängen.
import * as THREE from 'three';
import { Fundstueck, werte } from './beute.js';
import { kleidstoff } from './haende.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SEK = 8, HOEHE = 0.62, KOPF = 1.66, E = new THREE.Euler(), Q = new THREE.Quaternion(), d = V(), o = V(), l = V();
const UNTEN = V(0, -1, 0), OBENACHSE = V(0, 1, 0), dreh = (w) => Math.atan2(Math.sin(w), Math.cos(w)), klemm = THREE.MathUtils.clamp;
// Halter am Gürtel: Winkel von vorn und Ringmitte, Maße wie im Modell (1/8 m)
// Arme (Meter): Schulter im Raum des Leibs, Länge von Ober- und Unterarm. ARMVOR: Grundrichtung, in der der Ellbogen unten und etwas außen steht
const SCHULTER = [1.50 / 8, 1.88 / 8], OBEN = 2.3 / 8, UNTER = 2.32 / 8, ARMVOR = V(0, -0.35, 1).normalize(), D = V(), N = V(), W = V(), S = V(), H = V(), R = V(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), stufe = THREE.MathUtils.smoothstep;
// Der Oberarm endet im Modell als weite Glocke mit Borte und Futter. Bei gebeugtem Arm schnitt der Unterarm sie durch, und auf der Quest stach das Futter durch den Stoff:
// hier wird daraus ein durchgehender Ärmel. Borte und Futter unten fallen weg, der Stoff läuft auf den Ellbogen zu, und eine Kugel knapp darunter schließt das Gelenk
const GELENK = 0.455;
function oberaermel(g) {
  if (g.userData.neu) return g.userData.neu; const P = g.attributes.position, C = g.attributes.color, fein = P.count > 4000, K = new THREE.SphereGeometry(GELENK - 0.006, fein ? 40 : 28, fein ? 24 : 14), n = P.count, m = K.attributes.position.count, neu = new THREE.BufferGeometry(); let probe = 0;
  const art = new Uint8Array(n); for (let i = 0; i < n; i++) { const r = C.getX(i), b = C.getZ(i), k = Math.max(r, b); art[i] = C.getY(i) < 0.03 * k && k > 0.02 ? (r >= 0.5 * k ? (b >= 0.5 * k ? 1 : 2) : 3) : 0; }   // Schlüsselfarben wie in kleidstoff: 1 Stoff, 2 Borte, 3 Futter, 0 Zierrat
  for (let i = 0, best = 9; i < n; i++) { if (art[i] !== 1) continue; const w = Math.abs(P.getY(i) + 1.42) + Math.abs(Math.hypot(P.getX(i), P.getZ(i)) - 0.47); if (w < best) { best = w; probe = i; } }   // Stoff und Farbe für die Kugel
  for (const k in g.attributes) { const A = g.attributes[k], z = A.itemSize, F = k === 'skinIndex' ? new Uint16Array((n + m) * z) : new Float32Array((n + m) * z); for (let i = 0; i < n + m; i++) for (let j = 0; j < z; j++) F[i * z + j] = A.getComponent(i < n ? i : probe, j); neu.setAttribute(k, new THREE.BufferAttribute(F, z)); }
  const p = neu.attributes.position, no = neu.attributes.normal; for (let i = 0; i < m; i++) { p.setXYZ(n + i, K.attributes.position.getX(i), K.attributes.position.getY(i) - 2.32, K.attributes.position.getZ(i)); no.setXYZ(n + i, K.attributes.normal.getX(i), K.attributes.normal.getY(i), K.attributes.normal.getZ(i)); }
  for (let i = 0; i < n; i++) {
    if (art[i] !== 1) continue; const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), t = stufe(-y, 1.3, 2.0); if (r < 1e-4) continue;
    if (y < -0.68 && y > -1.12) { const f = Math.min(1, 0.503 / r); p.setXYZ(i, x * f, y, z * f); continue; }   // unter der Borte an der Schulter liegt der Stoff an, sonst sticht er hindurch
    if (t <= 0) continue; const f = (r + (GELENK + (r - 0.45) * 0.14 * (1 - stufe(-y, 2.0, 2.3)) - r) * t) / r; p.setXYZ(i, x * f, Math.max(y, -2.32), z * f); N.set(no.getX(i), no.getY(i) * (1 - 0.9 * t), no.getZ(i)).normalize(); no.setXYZ(i, N.x, N.y, N.z);
  }
  const I = [], X = g.index; for (let i = 0; i < X.count; i += 3) { const D3 = [X.getX(i), X.getX(i + 1), X.getX(i + 2)]; if (D3.some(v => art[v] === 3) || D3.some(v => P.getY(v) < -1.85 && art[v] !== 1)) continue; I.push(...D3); }
  for (let i = 0; i < K.index.count; i++) I.push(K.index.getX(i) + n); neu.setIndex(I); neu.boundingSphere = g.boundingSphere; neu.boundingBox = g.boundingBox; return g.userData.neu = neu;
}
const HALTER = [22, 48, 74].map(w => { const r = w * Math.PI / 180; return { w: r, x: Math.sin(r) * (1.64 + 0.195), y: 0.02, z: Math.cos(r) * (1.40 + 0.195) }; });

export class Leib {
  constructor(scene) {
    this.g = new THREE.Group(); this.g.visible = false; scene.add(this.g); this.u = { ...werte(0xffc040), uTuch: { value: new THREE.Color(0x3a4a8a) }, uZier: { value: new THREE.Color(0xc8a050) } };
    this.yaw = null; this.weg = 0; this.lauf = 0; this.tempo = V(); this.wv = 0; this.hoch = 1; this.pos = V(); this.alt = null; this.gestell = null;
    this.arm = [-1, 1].map(s => ({ s, pol: V(0.4 * s, -1, 0).normalize(), schulter: V() }));   // 0 rechts, 1 links
  }
  // Erst laden, wenn das Spiel beginnt
  lade() {
    if (this.teile) return; this.teile = ['Robe', 'Guertel', 'Oberarm', 'Oberarm'].map((n, i) => { const s = new Fundstueck(n, { farbe: 0xffc040 });
      s.beiFertig = () => { let m = null; for (const o of s.netze) if (!/Licht/.test(o.material.name)) o.material = m ||= kleidstoff(o.material.map, o.material.normalMap, this.u); if (i > 1) for (const o of s.netze) o.geometry = oberaermel(o.geometry); }; (i < 2 ? this.g : this.g.parent).add(s); return s; });
  }
  kleid(stoff, zier) { this.u.uTuch.value.set(stoff); this.u.uZier.value.set(zier); }
  // Blickrichtung des Leibs; auch beim Blick auf die Füße oder in den Himmel eindeutig
  static blick(cam) { cam.getWorldDirection(d); const y = d.y; o.setFromMatrixColumn(cam.matrixWorld, 1).multiplyScalar(-y); return { w: Math.atan2(d.x + o.x, d.z + o.z), y }; }
  // an: soll er überhaupt zu sehen sein; boden: Höhe des Bodens; gestell: Drehung der Spielfläche (Snap-Turn dreht den Leib sofort mit);
  // haende: [rechts, links] in der Welt, wenn beide echt sind – der Oberkörper richtet sich nach Kopf und Händen, nicht nur nach dem Kopf
  update(dt, cam, boden, an, gestell = null, haende = null) {
    const h = cam.getWorldPosition(l), b = Leib.blick(cam), hx = h.x, hy = h.y, hz = h.z; dt = this.dt = Math.max(0.001, Math.min(dt, 0.05));
    if (this.yaw === null) this.yaw = b.w; const vor = this.yaw; if (gestell !== null) { if (this.gestell !== null) this.yaw += dreh(gestell - this.gestell); this.gestell = gestell; }
    let ziel = b.w; if (haende) { const mx = (haende[0].x + haende[1].x) / 2 - hx, mz = (haende[0].z + haende[1].z) / 2 - hz, w = dreh(Math.atan2(mx, mz) - b.w); ziel += klemm(w * 0.6, -0.7, 0.7) * stufe(Math.hypot(mx, mz), 0.14, 0.32) * stufe(Math.cos(w), -0.3, 0.3); }
    const ab = dreh(ziel - this.yaw); this.yaw = dreh(this.yaw + ab * Math.min(1, dt * Math.max(6 * this.lauf, 1.4 + 4.6 * stufe(Math.abs(ab), 0.3, 1))));   // der Kopf darf sich etwas drehen, ohne dass der Leib sofort folgt
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), k = klemm((hy - boden) / KOPF, 0.5, 1.2); this.hoch += (k - this.hoch) * Math.min(1, dt * 10);
    const rueck = 0.04 + 0.17 * THREE.MathUtils.smoothstep(-b.y, 0.25, 0.85);   // beim Blick nach unten geht der Kopf vor den Leib
    this.pos.set(hx - s * rueck, hy - HOEHE * this.hoch, hz - c * rueck); this.g.position.copy(this.pos); this.g.rotation.y = this.yaw; this.g.scale.set(1, this.hoch, 1);
    // Tempo im Raum des Leibs; Sprünge (Teleport, Ebenenwechsel) zählen nicht
    if (!this.alt) this.alt = V(hx, hy, hz); d.set(hx, hy, hz).sub(this.alt); this.alt.set(hx, hy, hz); if (d.length() > 1) d.set(0, 0, 0); d.divideScalar(dt); o.set(c * d.x - s * d.z, d.y, s * d.x + c * d.z); this.tempo.lerp(o, Math.min(1, dt * 7)); this.wv += (dreh(this.yaw - vor) / dt - this.wv) * Math.min(1, dt * 7);
    const v = Math.hypot(this.tempo.x, this.tempo.z); this.lauf += (Math.min(1, v / 2.4) - this.lauf) * Math.min(1, dt * 8); this.weg += v * dt * 3.6;
    this.sicht = b.y < (cam.isPerspectiveCamera && cam.fov < 80 ? -0.42 : -0.24); this.an = an && !!this.teile; this.g.visible = this.an && this.sicht; if (this.teile) for (const t of this.teile.slice(this.g.visible ? 0 : 2)) t.update(dt); if (!this.g.visible) return;
    this.stoff(); this.schritt();
  }
  // Ellbogen zur Hand i (0 rechts, 1 links): gelenk und hin (Richtung der Finger) in der Welt. Echter Arm mit Schulter, Ober- und Unterarm; der Ellbogen hängt
  // nach unten außen und weicht dorthin aus, wo das Handgelenk am wenigsten knickt. Gerechnet und geglättet wird im Raum des Leibs, damit beim Laufen, Drehen und Springen nichts nachzieht
  ellbogen(i, gelenk, hin, dt, out) {
    const a = this.arm[i], s = Math.sin(this.yaw ?? 0), c = Math.cos(this.yaw ?? 0), rein = (v, x, y, z) => v.set(c * x - s * z, y, s * x + c * z);
    rein(W, gelenk.x - this.pos.x, gelenk.y - this.pos.y, gelenk.z - this.pos.z); rein(H, hin.x, hin.y, hin.z); S.set(a.s * SCHULTER[0], SCHULTER[1] * this.hoch, 0);
    D.copy(W).sub(S); let l = D.length() || 1e-3; S.y += 0.04 * stufe(D.y, 0, 0.4); S.addScaledVector(D, 0.08 * stufe(l, 0.42, 0.66) / l);   // die Schulter hebt sich mit und streckt sich nach
    D.copy(W).sub(S); l = Math.max(0.12, D.length()); D.normalize(); const o = klemm(l / 0.985 - UNTER, OBEN, OBEN * 1.3), q = klemm((o * o - UNTER * UNTER + l * l) / (2 * l), -o, o), h = Math.sqrt(Math.max(0, o * o - q * q));
    N.set(a.s * 0.42, -1, 0).addScaledVector(ARMVOR, -N.dot(ARMVOR)).normalize().applyQuaternion(Q2.setFromUnitVectors(ARMVOR, R.copy(D).multiplyScalar(l).addScaledVector(ARMVOR, 0.30 * (1 - stufe(l, 0.1, 0.42))).normalize()));   // dicht an der Schulter dreht die Richtung wild, dort zählt die Grundrichtung mit
    N.addScaledVector(D, -N.dot(D)).normalize(); R.copy(S).addScaledVector(D, q).addScaledVector(N, h).sub(W).normalize();   // Unterarm in der natürlichen Haltung; erst wenn das Handgelenk dabei stark knickt, weicht der Ellbogen aus
    const knick = Math.acos(klemm(-R.dot(H), -1, 1)); H.multiplyScalar(-UNTER).add(W).sub(S); H.addScaledVector(D, -H.dot(D)); N.addScaledVector(H, 1.3 * stufe(knick, 0.95, 2) / UNTER); N.x = a.s * Math.max(a.s * N.x, -0.12);   // nicht durch die Brust
    N.addScaledVector(D, -N.dot(D)); if (N.lengthSq() > 1e-4) a.pol.lerp(N.normalize(), 1 - Math.exp(-dt * 12)); N.copy(a.pol).addScaledVector(D, -a.pol.dot(D)).normalize();
    out.copy(S).addScaledVector(D, q).addScaledVector(N, h); if (out.y < S.y - 0.05) out.x = a.s * Math.max(a.s * out.x, 0.20 * (1 - stufe(Math.abs(out.z), 0.12, 0.3)));   // neben dem Leib statt in ihm
    // Kein Gelenk dreht schneller als ein echter Arm
    R.copy(out).sub(W).normalize(); if (a.unter) { const w = a.unter.angleTo(R), g = 10 * dt; if (w > g) R.lerpVectors(a.unter, R, g / w).normalize(); a.unter.copy(R); } else a.unter = R.clone(); out.copy(W).addScaledVector(R, UNTER);
    const raus = (v) => v.set(this.pos.x + c * v.x + s * v.z, this.pos.y + v.y, this.pos.z - s * v.x + c * v.z); raus(a.schulter.copy(S)); return raus(out);
  }
  // Oberarme: vom Ende des Ärmels (dort sitzen sie fest) zur Schulter; erst nach dem Umsetzen der Hände aufrufen
  arme(...haende) {
    if (!this.teile) return; haende.forEach((M, i) => {
      const A = this.teile[2 + i], a = this.arm[i], e = this.an && M?.visible ? M.ellbogen(l) : null; A.visible = !!e && !!A.fertig; if (!A.visible) return;
      D.copy(e).sub(a.schulter); const w = Math.max(0.05, D.length()), f = klemm(w / OBEN, 0.8, 1.35); D.divideScalar(w); A.position.copy(e).addScaledVector(D, -f * OBEN); A.scale.set(1, f, 1);
      // Grundhaltung: hängt schräg nach vorn außen. Von dort auf dem kürzesten Weg gedreht, so kippt der Ärmel nirgends um
      Q2.setFromAxisAngle(OBENACHSE, this.yaw ?? 0); N.set(a.s * 0.45, -0.85, 0.3).normalize(); A.quaternion.setFromUnitVectors(UNTEN, N).premultiply(Q2); N.applyQuaternion(Q2); A.quaternion.premultiply(Q2.setFromUnitVectors(N, D));
      Q3.setFromAxisAngle(OBENACHSE, -(this.yaw ?? 0)); if (a.ober) { a.ober.rotateTowards(Q2.copy(Q3).multiply(A.quaternion), 12 * this.dt); A.quaternion.copy(Q3.invert()).multiply(a.ober); A.position.copy(e).addScaledVector(D.set(0, 1, 0).applyQuaternion(A.quaternion), f * OBEN); } else a.ober = Q3.multiply(A.quaternion).clone();
    });
  }
  neige(K, x, z, y = 0) { if (K) K.quaternion.multiply(Q.setFromEuler(E.set(x, y, z))); }
  stoff() {
    const K = this.teile[0].knochen, T = this.tempo, vx = klemm(T.x, -4, 4), vz = klemm(T.z, -4, 4), t = this.weg;
    for (let i = 0; i < SEK; i++) {
      const w = i / SEK * Math.PI * 2, ox = Math.sin(w), oz = Math.cos(w); let a = -vx * 0.075 * ox - vz * 0.075 * oz, q = -vx * 0.05 * oz + vz * 0.05 * ox;   // nach außen und seitlich
      if (a < 0) a *= 0.22; a += Math.min(0.16, Math.abs(this.wv) * 0.035); q -= klemm(this.wv, -4, 4) * 0.045;                                                       // nach innen halten die Beine dagegen
      const bein = Math.sin(t) * (ox > 0 ? 1 : -1) * (Math.abs(ox) > 0.1 ? 1 : 0); a += this.lauf * (0.13 * Math.max(0, bein * oz) + 0.05 * Math.sin(t * 2 + i * 1.7)); q += this.lauf * 0.05 * Math.sin(t * 2 - i);
      // Ausschlag nach außen: Drehung um die Achse quer dazu
      const dx = ox * a + oz * q, dz = oz * a - ox * q; this.neige(K['RockA' + i], -dz * 0.55, dx * 0.55); this.neige(K['RockB' + i], -dz * 0.75, dx * 0.75);
    }
    const G = this.teile[1].knochen, n = klemm(this.tempo.z, -4, 4) * 0.09, m = klemm(this.tempo.x, -4, 4) * 0.09, f = this.lauf; for (const j of 'ab') for (let i = 0; i < 3; i++) this.neige(G[`Schaerpe${j}${i}`], n * (0.5 + 0.3 * i) + f * 0.08 * Math.sin(t * 2 - i), -m * (0.5 + 0.3 * i) + f * 0.10 * Math.sin(t - i * 0.8));
    this.neige(G.Beutel, n + f * 0.12 * Math.sin(t * 2), -m + f * 0.16 * Math.sin(t)); this.neige(G.Buechlein, n + f * 0.10 * Math.sin(t * 2 + 1), -m + f * 0.12 * Math.sin(t + 1));
  }
  schritt() {
    const K = this.teile[0].knochen, v = Math.max(0.3, Math.hypot(this.tempo.x, this.tempo.z)), rx = this.tempo.x / v, rz = this.tempo.z / v; this.sohle ||= { l: K.Stiefell?.position.clone(), r: K.Stiefelr?.position.clone() };
    for (const [n, ph] of [['l', 0], ['r', Math.PI]]) { const S = K['Stiefel' + n]; if (!S) continue; const s = Math.sin(this.weg + ph) * this.lauf, hb = Math.max(0, Math.cos(this.weg + ph)) * this.lauf; S.position.copy(this.sohle[n]); S.position.x += rx * s * 1.7; S.position.z += rz * s * 2.5; S.position.y += hb * 0.9; this.neige(S, -rz * s * 0.35 + hb * 0.25, 0); }
  }
  // Ringmitte eines Halters in der Welt: seite +1 links, -1 rechts
  halter(seite, i, out) { const H = HALTER[i % 3], x = H.x / 8 * seite, z = H.z / 8, s = Math.sin(this.yaw ?? 0), c = Math.cos(this.yaw ?? 0); return out.set(this.pos.x + c * x + s * z, this.pos.y + H.y / 8 * this.hoch, this.pos.z - s * x + c * z); }
  halterWinkel(seite, i) { return (this.yaw ?? 0) + HALTER[i % 3].w * seite; }
}
