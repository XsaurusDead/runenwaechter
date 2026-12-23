// Blick: Augen, Lider und Kopf der Runenmagier schauen ihr Gegenüber an. Gerechnet wird mit der Mitte zwischen den Augen: beide Augen
// stehen fast gleich (höchstens CONV nach innen), darum schielt niemand, auch nicht aus der Nähe oder von der Seite.
// Ablauf je Bild: vor() – mixer.update() – [Kopf und Arme] – nach(dt, ziel)
import * as THREE from 'three';
const G = Math.PI / 180, CONV = 1.6 * G, AUGE_Y = 27 * G, HOCH = 17 * G, TIEF = 21 * G, KOPF_Y = 58 * G, KOPF_X = 20 * G, ZU = 60 * G;
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), E1 = new THREE.Euler(0, 0, 0, 'YXZ'), klemm = THREE.MathUtils.clamp;
const drehX = (q) => 2 * Math.atan2(q.x, q.w), drehY = (q) => 2 * Math.atan2(q.y, q.w), zufall = (a, b) => a + Math.random() * (b - a);

export class Blick {
  // kopf: Anteil, mit dem der Kopf mitgeht (0 = nur die Augen, 1 = Kopf folgt ganz)
  constructor(modell, { kopf = 0 } = {}) {
    const K = this.K = {}; modell.traverse(o => { if (o.isBone) K[o.name] = o; });
    this.gut = !!(K.Head && K.Auge1 && K['Auge-1']); if (!this.gut) return;
    this.kopf = kopf; this.modell = modell; this.halter = ['Head', 'Body', 'Arm1', 'Arm-1', 'Elbow1', 'Elbow-1', 'Auge1', 'Auge-1', 'Lid1', 'Lid-1'].map(n => K[n]).filter(Boolean); this.ruhe = this.halter.map(b => b.quaternion.clone());
    this.mitte = K.Auge1.position.clone().add(K['Auge-1'].position).multiplyScalar(0.5); this.ab = Math.abs(K.Auge1.position.x - K['Auge-1'].position.x) / 2;
    this.ay = this.ax = this.ky = this.kx = this.w = this.sy = this.sx = 0; this.sT = 1; this.lid = 9; this.lT = zufall(1, 4); this.doppelt = false;
  }
  // Haltung der Bewegung zurückholen: der Mixer schreibt nur, was sich geändert hat
  vor() { if (this.gut) this.halter.forEach((b, i) => b.quaternion.copy(this.ruhe[i])); }
  merke() { if (this.gut) this.halter.forEach((b, i) => this.ruhe[i].copy(b.quaternion)); }
  // ziel: Weltpunkt (Augen des Gegenübers) oder null; fest: der Kopf wird schon von außen geführt
  nach(dt, ziel, fest = false) {
    if (!this.gut) return; const K = this.K, H = K.Head, k = (v) => 1 - Math.exp(-dt * v);
    let ty = 0, tx = 0, an = 0, weit = 9;
    if (ziel) {   // Richtung im Körper messen, damit Kopf und Augen sich nicht gegenseitig nachlaufen
      const B = H.parent; B.updateWorldMatrix(true, false); V2.copy(this.mitte).applyQuaternion(H.quaternion).add(H.position); B.worldToLocal(V1.copy(ziel)).sub(V2); weit = V1.length();
      ty = Math.atan2(V1.x, V1.z); tx = Math.atan2(V1.y, Math.hypot(V1.x, V1.z)); an = Math.abs(ty) < (this.w > 0.5 ? 1.95 : 1.6) ? 1 : 0;   // hinter dem Rücken: wieder geradeaus
    }
    this.w += (an - this.w) * k(3);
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
    this.lid += dt; const zu = this.lid < 0.06 ? this.lid / 0.06 : this.lid < 0.1 ? 1 : Math.max(0, 1 - (this.lid - 0.1) / 0.11);
    for (const s of [1, -1]) {
      const A = K['Auge' + s], L = K['Lid' + s], cx = -drehX(A.quaternion), cy = drehY(A.quaternion), innen = this.w * s * Math.min(CONV, Math.atan2(this.ab, Math.max(0.2, weit)));
      const x = klemm(cx + (this.ax - cx) * this.w + this.jx, -TIEF, HOCH), y = klemm(cy + (this.ay - cy) * this.w + this.jy, -AUGE_Y, AUGE_Y) - innen;
      if (L) { const l = Math.max(0, drehX(L.quaternion) + 0.7 * cx); L.quaternion.setFromEuler(E1.set(klemm(Math.max(l, zu * ZU) - x * 0.65, -12 * G, 62 * G), 0, 0)); }   // Lider gehen mit dem Blick mit
      A.quaternion.setFromEuler(E1.set(-x, y, 0));
    }
  }
}
