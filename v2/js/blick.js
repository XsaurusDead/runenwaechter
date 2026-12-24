// Blick: Augen, Lider und Kopf der Runenmagier schauen ihr Gegenüber an. Gerechnet wird mit der Mitte zwischen den Augen: beide Augen
// stehen fast gleich (höchstens CONV nach innen), darum schielt niemand, auch nicht aus der Nähe oder von der Seite.
// Dazu die Mimik: Wer angesehen wird, hebt kurz die Brauen und lächelt; laut (0…1, Stimme des Mitspielers) bewegt Kiefer und Lippen.
// Ablauf je Bild: vor() – mixer.update() – [Kopf und Arme] – nach(dt, ziel)
import * as THREE from 'three';
const G = Math.PI / 180, CONV = 1.6 * G, AUGE_Y = 27 * G, HOCH = 17 * G, TIEF = 21 * G, KOPF_Y = 58 * G, KOPF_X = 20 * G, ZU = 66 * G;
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), E1 = new THREE.Euler(0, 0, 0, 'YXZ'), M1 = new THREE.Matrix4(), EINS = new THREE.Vector3(1, 1, 1), klemm = THREE.MathUtils.clamp;
const drehX = (q) => 2 * Math.atan2(q.x, q.w), drehY = (q) => 2 * Math.atan2(q.y, q.w), zufall = (a, b) => a + Math.random() * (b - a);

// Glanzpunkte: zwei helle Scheibchen vor jedem Auge. Sie wandern nur mit halbem Blickwinkel mit, wie eine echte Spiegelung auf einer Kugel; die Lider liegen
// davor. Die Größe des Augapfels kommt aus den Ecken, die an seinem Knochen hängen (einmal je Modell gemessen). Ein Zeichenaufruf je Figur, nur in der Nähe.
const GLANZ = new WeakMap(), HELL = new THREE.MeshBasicMaterial({ color: 0xf4f8ff, name: 'Augenglanz' }), PUNKTE = [[0.23, 0.21, 0.135], [-0.21, -0.21, 0.06]];   // Seite, Höhe, Größe gegenüber dem Augapfel
function glanz(modell, K) {
  let haut = null; modell.traverse(o => { if (o.isSkinnedMesh && (!haut || o.geometry.attributes.position.count > haut.geometry.attributes.position.count)) haut = o; }); if (!haut) return null;
  if (!GLANZ.has(haut.geometry)) {
    const { position: P, skinIndex: I, skinWeight: W } = haut.geometry.attributes, S = haut.skeleton, n = S.bones.indexOf(K.Auge1), v = new THREE.Vector3(), P3 = [], ix = []; GLANZ.set(haut.geometry, null); if (n < 0) return null;
    const M = new THREE.Matrix4().multiplyMatrices(S.boneInverses[n], haut.bindMatrix); let R = 0;
    for (let i = 0; i < P.count; i++) for (let k = 0; k < 4; k++) if (I.getComponent(i, k) === n && W.getComponent(i, k) > 0.6) { v.fromBufferAttribute(P, i).applyMatrix4(M); if (v.z > 0) R = Math.max(R, v.length()); break; }
    if (R < 0.01 || R > 0.2) return null;
    for (const [x, y, g] of PUNKTE) {
      const d = new THREE.Vector3(x, y, Math.sqrt(1 - x * x - y * y)), a = new THREE.Vector3(0, 1, 0).cross(d).normalize(), b = d.clone().cross(a), o = P3.length / 3, N = 12, setze = (r, w, h) => { v.copy(d).multiplyScalar(R * h).addScaledVector(a, Math.cos(w) * r * R).addScaledVector(b, Math.sin(w) * r * R); P3.push(v.x, v.y, v.z); };
      setze(0, 0, 1.012); for (let j = 0; j < N; j++) { setze(g, j / N * Math.PI * 2, 1.012 - g * g * 0.5); ix.push(o, o + 1 + j, o + 1 + (j + 1) % N); }
    }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); G.setIndex(ix); GLANZ.set(haut.geometry, G);
  }
  const G = GLANZ.get(haut.geometry); if (!G) return null; const m = new THREE.InstancedMesh(G, HELL, 2); m.name = 'Augenglanz'; m.frustumCulled = false; m.raycast = () => {}; K.Head.add(m); return m;
}

export class Blick {
  // kopf: Anteil, mit dem der Kopf mitgeht (0 = nur die Augen, 1 = Kopf folgt ganz)
  constructor(modell, { kopf = 0 } = {}) {
    const K = this.K = {}; modell.traverse(o => { if (o.isBone) K[o.name] = o; });
    this.gut = !!(K.Head && K.Auge1 && K['Auge-1']); if (!this.gut) return;
    this.kopf = kopf; this.modell = modell; this.halter = ['Head', 'Body', 'Arm1', 'Arm-1', 'Elbow1', 'Elbow-1', 'Auge1', 'Auge-1', 'Lid1', 'Lid-1'].map(n => K[n]).filter(Boolean); this.ruhe = this.halter.map(b => b.quaternion.clone());
    this.mitte = K.Auge1.position.clone().add(K['Auge-1'].position).multiplyScalar(0.5); this.ab = Math.abs(K.Auge1.position.x - K['Auge-1'].position.x) / 2;
    // Gesichtsknochen (fehlen bei älteren Modellen): Lage und Drehung in Ruhe, Maß des Kopfs
    this.ge = ['Kiefer', 'Mund', 'Winkel1', 'Winkel-1', 'Braue1', 'Braue-1'].map(n => K[n]).filter(Boolean); this.geP = this.ge.map(b => b.position.clone()); this.geQ = this.ge.map(b => b.quaternion.clone()); this.kk = this.ab / 0.094; this.wy = K.Winkel1?.position.y ?? 0; this.froh = this.auf = this.spitz = this.laut = this.nah = this.hebt = this.tt = 0;
    this.ay = this.ax = this.ky = this.kx = this.w = this.sy = this.sx = 0; this.sT = 1; this.lid = 9; this.lT = zufall(1, 4); this.doppelt = false;
    this.glanz = glanz(modell, K);
  }
  // Haltung der Bewegung zurückholen: der Mixer schreibt nur, was sich geändert hat
  vor() { if (!this.gut) return; this.halter.forEach((b, i) => b.quaternion.copy(this.ruhe[i])); this.ge.forEach((b, i) => { b.position.copy(this.geP[i]); b.quaternion.copy(this.geQ[i]); }); }
  merke() { if (!this.gut) return; this.halter.forEach((b, i) => this.ruhe[i].copy(b.quaternion)); this.ge.forEach((b, i) => { this.geP[i].copy(b.position); this.geQ[i].copy(b.quaternion); }); }
  // Lächeln, Brauen und Sprechen kommen zur Bewegung dazu; an: schaut gerade jemanden an, weit: Abstand in Metern
  mimik(dt, an, weit) {
    const K = this.K, k = (v) => 1 - Math.exp(-dt * v), m = this.kk, nah = an > 0.5 && weit < 4.2; if (!K.Winkel1 && !K.Kiefer) return 0; this.tt += dt;
    if (nah) { if (!this.nah) this.hebt = 0.5; this.nah += dt; } else this.nah = 0;   // erster Blickkontakt: Brauen kurz hoch
    this.hebt = Math.max(0, this.hebt - dt); this.froh += ((nah ? (this.nah < 3.5 ? 0.95 : 0.45 + 0.25 * Math.sin(this.tt * 0.4)) : 0) - this.froh) * k(4.5);
    const l = klemm(this.laut * 1.5 - 0.06, 0, 1); this.auf += (l - this.auf) * k(l > this.auf ? 30 : 13); this.spitz += (this.auf * Math.max(0, Math.sin(this.tt * 7.3) * Math.sin(this.tt * 3.1 + 1)) - this.spitz) * k(12);
    const W = K.Winkel1, c = W ? (W.position.y - this.wy) / (0.0092 * m) : 0, f = klemm(Math.min(this.froh * (c < -0.05 ? 0.25 : 1), 1.05 - c), 0, 1), a = this.auf, o = this.spitz;
    if (K.Kiefer && a > 0.002) K.Kiefer.quaternion.multiply(Q1.setFromEuler(E1.set(11 * G * a, 0, 0)));
    if (K.Mund) { K.Mund.position.y += 0.0034 * a * m; K.Mund.position.z += 0.003 * o * m; }
    const h = (0.012 * Math.sin(Math.PI * klemm(this.hebt / 0.5, 0, 1)) + 0.006 * a) * m;
    for (const s of [1, -1]) { const w = K['Winkel' + s], b = K['Braue' + s]; if (w) { w.position.x += s * (0.0068 * f - 0.0125 * o - 0.0022 * a) * m; w.position.y += (0.0092 * f - 0.0034 * a) * m; w.position.z += (0.004 * o - 0.0036 * f) * m; } if (b) b.position.y += h; }
    return f * 3.5 * G;   // die Wangen schieben die Lider ein wenig zu
  }
  // ziel: Weltpunkt (Augen des Gegenübers) oder null; fest: der Kopf wird schon von außen geführt
  nach(dt, ziel, fest = false) {
    if (!this.gut) return; const K = this.K, H = K.Head, k = (v) => 1 - Math.exp(-dt * v);
    let ty = 0, tx = 0, an = 0, weit = 9;
    if (ziel) {   // Richtung im Körper messen, damit Kopf und Augen sich nicht gegenseitig nachlaufen
      const B = H.parent; B.updateWorldMatrix(true, false); V2.copy(this.mitte).applyQuaternion(H.quaternion).add(H.position); B.worldToLocal(V1.copy(ziel)).sub(V2); weit = V1.length();
      ty = Math.atan2(V1.x, V1.z); tx = Math.atan2(V1.y, Math.hypot(V1.x, V1.z)); an = Math.abs(ty) < (this.w > 0.5 ? 1.95 : 1.6) ? 1 : 0;   // hinter dem Rücken: wieder geradeaus
    }
    this.w += (an - this.w) * k(3); if (this.glanz) this.glanz.visible = !ziel || weit < 9;
    // Kopf: langsamer als die Augen, nimmt den größeren Teil der Drehung
    if (this.kopf && !fest) {
      const ky = klemm(ty * 0.72, -KOPF_Y, KOPF_Y) * an * this.kopf, kx = klemm(tx * 0.6, -KOPF_X, KOPF_X) * an * this.kopf; this.ky += (ky - this.ky) * k(3.6); this.kx += (kx - this.kx) * k(3.6);
      H.quaternion.premultiply(Q1.setFromEuler(E1.set(-this.kx, this.ky, -this.ky * 0.08)));
      if (K.Body && Math.abs(this.ky) > 0.5) { const m = (Math.abs(this.ky) - 0.5) * 0.45 * Math.sign(this.ky); K.Body.quaternion.multiply(Q1.setFromEuler(E1.set(0, m, 0))); }
    }
    // Augen: was nach der Kopfdrehung übrig bleibt, gemessen im Kopf
    let ey = 0, ex = 0; if (ziel) { H.updateWorldMatrix(true, false); H.worldToLocal(V1.copy(ziel)).sub(this.mitte); weit = V1.length(); ey = klemm(Math.atan2(V1.x, V1.z), -AUGE_Y, AUGE_Y); ex = klemm(Math.atan2(V1.y, Math.hypot(V1.x, V1.z)), -TIEF, HOCH); }
    this.ay += (ey - this.ay) * k(16); this.ax += (ex - this.ax) * k(16);
    // Kleine Blicksprünge: ohne Gegenüber wandert der Blick durch den Raum
    this.sT -= dt; if (this.sT <= 0) { const n = this.w < 0.4; this.sT = n ? zufall(0.8, 2.6) : zufall(0.5, 1.7); this.sy = (n ? zufall(-13, 13) : zufall(-1.6, 1.6)) * G; this.sx = (n ? zufall(-7, 5) : zufall(-1.1, 1.1)) * G; }
    this.jy = (this.jy ?? 0) + (this.sy - (this.jy ?? 0)) * k(28); this.jx = (this.jx ?? 0) + (this.sx - (this.jx ?? 0)) * k(28);
    // Blinzeln alle paar Sekunden, manchmal doppelt
    this.lT -= dt; if (this.lT <= 0) { this.lid = 0; this.doppelt = !this.doppelt && Math.random() < 0.18; this.lT = this.doppelt ? 0.26 : zufall(2.2, 6); }
    const wange = this.mimik(dt, an, weit); this.lid += dt; const zu = this.lid < 0.06 ? this.lid / 0.06 : this.lid < 0.1 ? 1 : Math.max(0, 1 - (this.lid - 0.1) / 0.11);
    for (const s of [1, -1]) {
      const A = K['Auge' + s], L = K['Lid' + s], cx = -drehX(A.quaternion), cy = drehY(A.quaternion), innen = this.w * s * Math.min(CONV, Math.atan2(this.ab, Math.max(0.2, weit)));
      const x = klemm(cx + (this.ax - cx) * this.w + this.jx, -TIEF, HOCH), y = klemm(cy + (this.ay - cy) * this.w + this.jy, -AUGE_Y, AUGE_Y) - innen;
      if (L) { const l = Math.max(0, drehX(L.quaternion) + 0.7 * cx); L.quaternion.setFromEuler(E1.set(klemm(Math.max(l + wange, zu * ZU) - x * 0.65, -12 * G, 68 * G), 0, 0)); }   // Lider gehen mit dem Blick mit
      A.quaternion.setFromEuler(E1.set(-x, y, 0)); if (this.glanz?.visible) { this.glanz.setMatrixAt(s > 0 ? 0 : 1, M1.compose(A.position, Q1.setFromEuler(E1.set(-x * 0.5, y * 0.5, 0)), EINS)); this.glanz.instanceMatrix.needsUpdate = true; }
    }
  }
}
