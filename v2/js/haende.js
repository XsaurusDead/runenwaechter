// Hände des Spielers (assets/schatzkammer/Hand_R, Hand_L): Lederhandschuh mit Ärmel in den Farben der Verkleidung. 15 Fingergelenke, acht Haltungen,
// zwischen denen weich übergeblendet wird. Die rechte hält den Zauberstab, die linke Trank, Buch oder nichts. Die Runenadern folgen dem Zauber.
import * as THREE from 'three';
import { flaeche, licht, ladeStoffe, satt } from './staebe.js';
import { werte } from './beute.js';
import { lader } from './lader.js';

let LEICHT = false; export const haendeLeicht = (l) => { LEICHT = l; };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), c52 = Math.cos(52 * Math.PI / 180), s52 = Math.sin(52 * Math.PI / 180), E = new THREE.Euler(), q1 = new THREE.Quaternion(), qz = new THREE.Quaternion(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), UNTEN = V(0, -1, 0);
const lage = (x, y, z, hand, ort) => { const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); return { q, p: ort.clone().sub(hand.clone().divideScalar(8).applyQuaternion(q)) }; };
// Lage der Hand am Gegenstand: Achsen des Modells (rechts: Daumen, Finger, Handfläche; links zeigt x vom Daumen weg) und der Punkt der Hand (1/8 m), der auf dem Ort liegt
export const SITZ = {
  Stab: lage(V(0, s52, -c52), V(0, -c52, -s52), V(-1, 0, 0), V(-0.02, 0.50, 0.262), V(0, 0, 0.010)),             // rechte Hand im Raum des Zauberstabs
  Griff: lage(V(0, 0, 1), V(0, -1, 0), V(1, 0, 0), V(0.02, 0.56, 0.262), V(0, 0, 0)),                               // linke Hand im Raum des Griffs
};
// Flasche in der linken Hand: Neigung um x und Versatz zur Handfläche
export const FLASCHE = { neig: -1.204, weg: (0.470 - 0.262) / 8 };

// Buch in der linken Hand: Finger hinter dem Einband, Daumen vorn auf dem unteren Rand. root: Gruppe des Buchs im Raum des Griffs (Browser: der Kamera)
const BUCH = { p: V(), q: new THREE.Quaternion() };
export function buchSitz(root) { const s = root.scale.x, BQ = BUCH.q.copy(root.quaternion); BUCH.p.set(0, -0.092 * s, -0.026 * s).applyQuaternion(BQ).add(root.position).sub(v3.set(0, 0.50, 0.145).divideScalar(8).applyQuaternion(BQ)); return BUCH; }

// Stoff mit Kleiderfarben: Schlüsselfarben im Modell (Grün = 0) werden durch Stoff, Borte und Futter der Verkleidung ersetzt
export function kleidstoff(map, rel, u) {
  const m = flaeche(map, rel, u), alt = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    alt(s, r); s.uniforms.uTuch = u.uTuch; s.uniforms.uZier = u.uZier;
    s.fragmentShader = s.fragmentShader.replace('uniform vec3 uFarbe, uGrund;', 'uniform vec3 uFarbe, uGrund, uTuch, uZier;').replace('#include <color_fragment>', `{ vec3 c = vColor.rgb; float k = max(c.r, c.b); if (c.g < 0.03 * k && k > 0.02 && vColor.a > 0.4) { float rot = step(0.5 * k, c.r), blau = step(0.5 * k, c.b); c = k * (rot * blau > 0.5 ? uTuch : rot > 0.5 ? uZier : uTuch * 0.30); } diffuseColor.rgb *= c; }`);
  };
  m.customProgramCacheKey = () => 'stab-hand'; m.name = 'Handschuh'; return m;
}

// Das Ende des Ärmels am Ellbogen etwas schlanker, damit es ganz in der Gelenkkugel des Oberarms steckt (leib.js, oberaermel) und dort keine Zacken zeigt
function schlank(g) {
  if (g.userData.schlank) return; g.userData.schlank = true; const P = g.attributes.position; if (P.normalized || !(P.array instanceof Float32Array)) return;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z); if (y > -1.95) continue; const m = 0.425 + 0.02 * THREE.MathUtils.smoothstep(y, -2.3, -1.95); if (r > m) { P.setX(i, x * m / r); P.setZ(i, z * m / r); } }
}

// Finger mit Eigenleben: Jedes Glied folgt der Haltung an einer Feder, der kleine Finger träge, der Zeigefinger flink. So greift die Hand nacheinander zu, federt nach,
// schwingt bei schnellen Bewegungen mit und zuckt beim Zaubern zurück. [Feder in 1/s, Anteil am Rückstoß]
const FINGER = { Zeige: [27, -0.45], Mittel: [24, 0.5], Ring: [21, 0.8], Klein: [18, 1], Daumen: [23, 0.55] }, GLIED = [0.55, 1, 0.7], GRAD = Math.PI / 180, f1 = V(), f2 = V(), f3 = V(), q2 = new THREE.Quaternion();
const bogen = (q, out) => { const l = Math.hypot(q.x, q.y, q.z); return l < 1e-6 ? out.set(0, 0, 0) : out.set(q.x, q.y, q.z).multiplyScalar(2 * Math.atan2(q.w < 0 ? -l : l, Math.abs(q.w)) / l); };   // Drehung -> Drehvektor

export class Hand extends THREE.Group {
  constructor(seite) {
    super(); this.seite = seite; this.u = { ...werte(0x6ab0ff), uTuch: { value: new THREE.Color(0x3a4a8a) }, uZier: { value: new THREE.Color(0xc8a050) } }; this.knochen = {}; this.akt = {}; this.name_ = 'Ruhe'; this.traeg = V(); this.alt = null;
    this.bereit = Promise.all([lader.loadAsync(`assets/schatzkammer/Hand_${seite}${LEICHT ? '_mobil' : ''}.glb`), ladeStoffe()]).then(([g, [map, rel]]) => {
      const s = this.modell = g.scene, a = kleidstoff(map, rel, this.u), b = licht(this.u); s.traverse(o => { if (o.isMesh) { const li = /Licht/.test(o.material.name); if (!li) schlank(o.geometry); o.material = li ? b : a; o.frustumCulled = false; if (li) o.renderOrder = 6; } if (o.isBone) this.knochen[o.name] = o; });
      s.rotation.x = Math.PI / 2; this.mixer = new THREE.AnimationMixer(s); this.gew = {}; for (const c of g.animations) { const k = this.akt[c.name] = this.mixer.clipAction(c), an = c.name === this.name_ ? 1 : 0; k.play(); k.setEffectiveWeight(an); this.gew[c.name] = an; }
      this.glieder(); this.add(s); this.fertig = true; return true;
    }).catch(e => { console.warn('Hand fehlt, es geht ohne weiter:', e?.message || e); return false; });
  }
  // Beugeachse jedes Glieds aus der Ruhelage (Finger +y, Handfläche +z, Daumen rechts +x, links -x)
  glieder() {
    const K = this.knochen, li = (K.Daumen1?.position.x ?? 1) < 0 ? -1 : 1; this.glied = []; this.druck = { zeige: 0, griff: 0, zeigeAb: 0, daumenAb: 0, sinn: false };
    for (const n in FINGER) { const L = [1, 2, 3].map(i => K[n + i]); if (L.some(b => !b)) continue; const innen = n === 'Daumen' ? V(-0.62 * li, 0.10, 0.78) : V(0, 0, 1); L.forEach((b, i) => { const hin = (L[i + 1] || b).position.clone().normalize(); this.glied.push({ b, n, i, hin, achse: hin.clone().cross(innen).normalize(), w: V(), q: null }); }); }
  }
  heb(k = 1) { this.hebt = Math.max(this.hebt || 0, k); }   // der Daumen gibt den Buchdeckel oder die Seite frei und legt sich wieder auf
  haltung(n) { if (n === this.name_) return; this.name_ = n; if (this.akt[n] && this.gew[n] < 0.05) this.akt[n].time = 0; }   // jede Haltung beginnt ruhig, die Fingerspiele kommen später
  // Tasten des Controllers: Auslöser und Griff beugen die Finger stufenlos. Meldet er Berührung, streckt sich der Zeigefinger, sobald er den Auslöser verlässt, und der Daumen hebt sich
  tasten(gp) {
    const D = this.druck; if (!D) return; const b = gp?.buttons; if (!b?.length) { D.zeige = D.griff = D.zeigeAb = D.daumenAb = 0; return; }
    D.zeige = b[0]?.value || 0; D.griff = b[1]?.value || 0; if (b[0]?.touched && !b[0].pressed) D.sinn = true; let da = false; for (let i = 3; i < b.length; i++) if (b[i]?.touched || b[i]?.pressed) da = true; D.zeigeAb = D.sinn && !b[0]?.touched ? 1 : 0; D.daumenAb = D.sinn && !da ? 1 : 0;
  }
  // nach den Clips: Ziel je Glied, dazu Tasten, Zauber und Trägheit, dann die Feder
  federn(dt) {
    const G = this.gew, frei = Math.max(0, 1 - (G.Stab || 0) - (G.Flasche || 0) - (G.Faust || 0) - (G.Zwicken || 0)), stab = G.Stab || 0, ruhe = G.Ruhe || 0, heb = (G.Buch || 0) * Math.min(1, (this.hebt = Math.max(0, (this.hebt || 0) - dt * 1.5)) * 2.4), D = this.druck, la = this.u.uLade.value, zit = Math.sin((this.zt = (this.zt || 0) + dt) * 58) * la * la; let S = dt > 0.02 ? 2 : 1; const h = dt / S;
    for (const g of this.glied) {
      const [fe] = FINGER[g.n], zeige = g.n === 'Zeige', daumen = g.n === 'Daumen', k = GLIED[g.i]; let x = 0;
      if (stab > 0.01) x += stab * (zeige ? (g.i === 1 ? 0 : -7 * la) + 13 * D.zeige * k : 3.2 * la * k + 0.9 * zit * (g.i ? 1 : 0.4));
      if (ruhe > 0.01) x += ruhe * (-32 * la * k + (zeige ? 58 * D.zeige - 20 * D.zeigeAb * (1 - D.zeige) : daumen ? 12 * D.griff - 16 * D.daumenAb : 62 * D.griff) * k);
      if (heb > 0.01) x += daumen ? -24 * heb * (g.i ? 0.7 : 1) : zeige ? -5 * heb * k : 0;
      q2.copy(g.b.quaternion); if (x) q2.multiply(qz.setFromAxisAngle(g.achse, x * GRAD)); if (!g.q) g.q = q2.clone();
      const w0 = fe * (1.25 - 0.25 * frei), c = 2 * (0.95 - 0.40 * frei) * w0;
      if (this.ruck && frei > 0.05) { f2.copy(g.hin).cross(this.ruck).multiplyScalar(-4.2 * frei * k * h * S); g.w.add(f2); }
      for (let s = 0; s < S; s++) { bogen(qz.copy(g.q).invert().premultiply(q2), f1); g.w.addScaledVector(f1, w0 * w0 * h).multiplyScalar(1 / (1 + c * h)).clampLength(0, 40); const l = g.w.length() * h; if (l > 1e-7) g.q.premultiply(qz.setFromAxisAngle(f3.copy(g.w).multiplyScalar(h / l), l)).normalize(); }
      if (g.q.angleTo(q2) > 1.2) { g.q.rotateTowards(q2, g.q.angleTo(q2) - 1.2); g.w.multiplyScalar(0.5); } g.b.quaternion.copy(g.q);
    }
  }
  kleid(stoff, zier) { this.u.uTuch.value.set(stoff); this.u.uZier.value.set(zier); }
  // stufe: 0 Ruhe, 1 Zeichnen, 2 eingerastet; farbe: Farbe des Zaubers oder null (dann Grundfarbe des Stabs)
  zauber(dt, stufe, farbe, grund) { const u = this.u, k = Math.min(1, dt * 7); u.uLade.value += (stufe * 0.5 - u.uLade.value) * k; u.uStoss.value *= Math.exp(-dt * 6); u.uMisch.value += (1 - u.uMisch.value) * k; const f = farbe ?? grund; if (f != null) satt(u.uFarbe.value, f); }
  // Ende des Ärmels am Ellbogen (Welt)
  ellbogen(out) { return this.fertig && this.knochen.Arm ? this.knochen.Arm.localToWorld(out.set(0, -2.32, 0)) : null; }
  stoss(k = 1) { this.u.uStoss.value = Math.max(this.u.uStoss.value, k); if (this.glied) for (const g of this.glied) g.w.addScaledVector(g.achse, -11 * k * FINGER[g.n][1] * GLIED[g.i]); }   // Finger springen kurz auf und fassen nach
  // ellbogen(Handgelenk, Richtung der Hand): liefert den Ellbogen dazu (alles Welt, siehe Leib.ellbogen), oder null
  update(dt, ellbogen = null) {
    if (!this.fertig || !this.visible) { this.alt = null; this.ruck = null; return; } dt = Math.min(dt, 0.05); const k = 1 - Math.exp(-dt * 20), K = this.knochen;
    for (const n in this.akt) { const g = this.gew[n] += ((n === this.name_ ? 1 : 0) - this.gew[n]) * k; this.akt[n].setEffectiveWeight(g < 0.004 ? 0 : g); }
    this.mixer.update(dt); if (this.glied && dt > 0) this.federn(dt); if (K.Stein) K.Stein.rotation.z += dt * (0.5 + 6 * this.u.uLade.value + 9 * this.u.uStoss.value);
    this.updateWorldMatrix(true, false); this.matrixWorld.decompose(v1, q1, v3); q1.invert();
    // Unterarm: zeigt zum Ellbogen. Ab 45 Grad gibt das Handgelenk weich nach und bleibt unter 72; zeigt die Hand zur eigenen Schulter, läuft er gerade durch
    if (ellbogen && K.Arm) { qz.copy(q1).invert(); v2.copy(ellbogen(v1, v3.set(0, 1, 0).applyQuaternion(qz))).sub(v1).applyQuaternion(q1).normalize(); const w = Math.acos(THREE.MathUtils.clamp(-v2.y, -1, 1)), m = (w < 0.785 ? w : 0.785 + 0.47 * (1 - Math.exp((0.785 - w) / 0.47))) * THREE.MathUtils.smoothstep(Math.PI - w, 0, 0.6);
      v2.y = 0; if (v2.lengthSq() > 1e-8) v2.normalize().multiplyScalar(Math.sin(m)); v2.y = -Math.cos(m); K.Arm.quaternion.setFromUnitVectors(UNTEN, v2); }
    // Der Saum schwingt der Bewegung nach (auch dem Fahrtwind). Die Finger spüren nur, was die Hand selbst tut: Gehen, Dash und Besenflug (traeger, das Gestell des Spielers) zählen nicht
    if (this.alt) { v2.copy(v1).sub(this.alt).divideScalar(Math.max(dt, 0.004)).clampLength(0, 5); if (this.traeger) { v4.copy(v1).sub(this.traeger.position); v3.copy(v4).sub(this.eigen ||= v4.clone()).divideScalar(Math.max(dt, 0.004)).clampLength(0, 5); this.eigen.copy(v4); v4.copy(v3); } else v4.copy(v2); v3.copy(v4).sub(this.tempo ||= v4.clone()).divideScalar(Math.max(dt, 0.004)).clampLength(0, 28).applyQuaternion(q1); this.tempo.copy(v4); (this.ruck ||= V()).lerp(v3, Math.min(1, dt * 30)); this.traeg.lerp(v2, Math.min(1, dt * 9)); } else { this.alt = V(); this.tempo = this.eigen = null; } this.alt.copy(v1); v2.copy(this.traeg).applyQuaternion(q1);
    if (K.Saum1) { this.saum ||= K.Saum1.position.clone(); v3.copy(UNTEN).applyQuaternion(q1).applyQuaternion(qz.copy(K.Arm.quaternion).invert()); v3.y = 0; K.Saum1.position.copy(this.saum).addScaledVector(v3, 0.05); }
    for (const [n, f] of [['Saum1', 0.10], ['Saum2', 0.07]]) if (K[n]) K[n].quaternion.multiply(qz.setFromEuler(E.set(THREE.MathUtils.clamp(v2.z * f, -0.3, 0.3), 0, THREE.MathUtils.clamp(-v2.x * f, -0.3, 0.3))));
  }
}
