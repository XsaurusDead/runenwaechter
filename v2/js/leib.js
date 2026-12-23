// Leib des Spielers (assets/schatzkammer/Robe, Guertel): zu sehen, wenn man an sich herunterschaut. Robe in den Farben der Verkleidung,
// deren Stoff der Bewegung nachschwingt, Stiefel, die mitlaufen, und ein Gürtel, an dem die Tränke hängen.
import * as THREE from 'three';
import { Fundstueck, werte } from './beute.js';
import { kleidstoff } from './haende.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SEK = 8, HOEHE = 0.62, KOPF = 1.66, E = new THREE.Euler(), Q = new THREE.Quaternion(), d = V(), o = V(), l = V();
const UNTEN = V(0, -1, 0), dreh = (w) => Math.atan2(Math.sin(w), Math.cos(w)), klemm = THREE.MathUtils.clamp;
// Halter am Gürtel: Winkel von vorn und Ringmitte, Maße wie im Modell (1/8 m)
const HALTER = [22, 48, 74].map(w => { const r = w * Math.PI / 180; return { w: r, x: Math.sin(r) * (1.64 + 0.195), y: 0.02, z: Math.cos(r) * (1.40 + 0.195) }; });

export class Leib {
  constructor(scene) {
    this.g = new THREE.Group(); this.g.visible = false; scene.add(this.g); this.u = { ...werte(0xffc040), uTuch: { value: new THREE.Color(0x3a4a8a) }, uZier: { value: new THREE.Color(0xc8a050) } };
    this.yaw = null; this.weg = 0; this.lauf = 0; this.tempo = V(); this.wv = 0; this.hoch = 1; this.pos = V(); this.alt = null;
  }
  // Erst laden, wenn das Spiel beginnt
  lade() {
    if (this.teile) return; this.teile = ['Robe', 'Guertel', 'Oberarm', 'Oberarm'].map((n, i) => { const s = new Fundstueck(n, { farbe: 0xffc040 });
      s.beiFertig = () => { let m = null; for (const o of s.netze) if (!/Licht/.test(o.material.name)) o.material = m ||= kleidstoff(o.material.map, o.material.normalMap, this.u); }; (i < 2 ? this.g : this.g.parent).add(s); return s; });
  }
  kleid(stoff, zier) { this.u.uTuch.value.set(stoff); this.u.uZier.value.set(zier); }
  // Blickrichtung des Leibs; auch beim Blick auf die Füße oder in den Himmel eindeutig
  static blick(cam) { cam.getWorldDirection(d); const y = d.y; o.setFromMatrixColumn(cam.matrixWorld, 1).multiplyScalar(-y); return { w: Math.atan2(d.x + o.x, d.z + o.z), y }; }
  // an: soll er überhaupt zu sehen sein; boden: Höhe des Bodens
  update(dt, cam, boden, an) {
    const h = cam.getWorldPosition(l), b = Leib.blick(cam), hx = h.x, hy = h.y, hz = h.z; dt = Math.max(0.001, Math.min(dt, 0.05));
    if (this.yaw === null) this.yaw = b.w; const ab = dreh(b.w - this.yaw), vor = this.yaw; this.yaw = dreh(this.yaw + ab * Math.min(1, dt * (this.lauf > 0.25 ? 6 : Math.abs(ab) > 0.5 ? 4 : 1.2)));   // der Kopf darf sich etwas drehen, ohne dass der Leib sofort folgt
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), k = klemm((hy - boden) / KOPF, 0.5, 1.2); this.hoch += (k - this.hoch) * Math.min(1, dt * 10);
    const rueck = 0.04 + 0.17 * THREE.MathUtils.smoothstep(-b.y, 0.25, 0.85);   // beim Blick nach unten geht der Kopf vor den Leib
    this.pos.set(hx - s * rueck, hy - HOEHE * this.hoch, hz - c * rueck); this.g.position.copy(this.pos); this.g.rotation.y = this.yaw; this.g.scale.set(1, this.hoch, 1);
    // Tempo im Raum des Leibs; Sprünge (Teleport, Ebenenwechsel) zählen nicht
    if (!this.alt) this.alt = V(hx, hy, hz); d.set(hx, hy, hz).sub(this.alt); this.alt.set(hx, hy, hz); if (d.length() > 1) d.set(0, 0, 0); d.divideScalar(dt); o.set(c * d.x - s * d.z, d.y, s * d.x + c * d.z); this.tempo.lerp(o, Math.min(1, dt * 7)); this.wv += (dreh(this.yaw - vor) / dt - this.wv) * Math.min(1, dt * 7);
    const v = Math.hypot(this.tempo.x, this.tempo.z); this.lauf += (Math.min(1, v / 2.4) - this.lauf) * Math.min(1, dt * 8); this.weg += v * dt * 3.6;
    this.sicht = b.y < (cam.isPerspectiveCamera && cam.fov < 80 ? -0.42 : -0.24); this.g.visible = an && this.sicht && !!this.teile; if (!this.g.visible) { if (this.teile) this.teile[2].visible = this.teile[3].visible = false; return; }
    for (const t of this.teile) t.update(dt); this.stoff(); this.schritt();
  }
  // Oberarme: von der Schulter zum Ende des Ärmels; erst nach dem Umsetzen der Hände aufrufen
  arme(...haende) {
    if (!this.g.visible) return; const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    haende.forEach((H, i) => { const A = this.teile[2 + i], e = H?.visible ? H.ellbogen(d) : null; A.visible = !!e && !!A.fertig; if (!A.visible) return; const x = (i ? 1 : -1) * 1.50 / 8, y = 1.88 / 8 * this.hoch;
      o.set(this.pos.x + c * x, this.pos.y + y, this.pos.z - s * x); A.position.copy(o); d.sub(o); const w = Math.max(0.05, d.length()); A.quaternion.setFromUnitVectors(UNTEN, d.divideScalar(w)); A.scale.set(1, klemm(w / (2.3 / 8), 0.35, 2.2), 1); });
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
