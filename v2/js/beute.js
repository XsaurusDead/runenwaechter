// Fundstücke (assets/schatzkammer): Heil- und Manatrank, vier Schriftrollen nach Seltenheit, Münzen, Schlüssel und Seele.
// Lichtsäule für Rollen und Schlüssel. Gleiche Technik, gleiche Farbbilder und gleicher Leuchtstoff wie bei den Zauberstäben (staebe.js). Jedes Modell wird einmal geladen;
// alle Stücke einer Art teilen sich Netz und Stoffe, nur Skelett und Bewegung sind eigen.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { flaeche, licht, ladeStoffe, satt, ZEIT } from './staebe.js';
import { lader } from './lader.js';

let LEICHT = false; export const beuteLeicht = (l) => { LEICHT = l; };
const ORT = 'assets/schatzkammer/', arten = new Map(), Q = new THREE.Quaternion();
export const FUND = { Heiltrank: 0xff3a50, Manatrank: 0x3a8aff, Rolle_0: 0xc8d0dc, Rolle_1: 0x4a9aff, Rolle_2: 0xb060ff, Rolle_3: 0xffc030, Muenzen: 0xffc83a, Schluessel: 0xffd040, Seele: 0x8affc0, Huelle_Schild: 0x8fe4ff, Huelle_Schleier: 0x8a4ae0, Huelle_Stein: 0xffb050 };
const da = new Set(); export const fundDa = (n) => da.has(n);   // schon geladen: dann braucht es kein altes Modell als Ersatz
const farbig = (n) => n === 'Strahl';   // eigener Stoffsatz je Farbe
export const werte = (farbe) => ({ zeit: ZEIT, uLade: { value: 0 }, uStoss: { value: 0 }, uMisch: { value: 0 }, uWelle: { value: 9 }, uFarbe: { value: satt(new THREE.Color(), farbe) }, uGrund: { value: satt(new THREE.Color(), farbe) } });
// Modell und Stoffe einer Art; ein Fehlschlag darf später erneut versucht werden
const datei = new Map(), hole = (n) => { if (!datei.has(n)) datei.set(n, lader.loadAsync(`${ORT}${n}${LEICHT ? '_mobil' : ''}.glb`).then(g => { g.scene.traverse(o => { if (o.isMesh) o.geometry.userData.shared = true; }); return g; }).catch(e => { datei.delete(n); throw e; })); return datei.get(n); };
// Hüllkugel je Netz in der Ruhelage (aus jedem 9. Punkt), mit Luft für die Bewegung: so zeichnet die Karte nur Stücke, die im Bild sind
function huellen(szene) { szene.updateMatrixWorld(true); const v = new THREE.Vector3(); szene.traverse(o => { if (!o.isMesh || o.userData.kugel) return; const b = new THREE.Box3(), n = o.geometry.attributes.position.count; for (let i = 0; i < n; i += 9) b.expandByPoint(o.getVertexPosition(i, v)); const k = b.getBoundingSphere(new THREE.Sphere()); k.radius *= 1.6; o.userData.kugel = [k.center.x, k.center.y, k.center.z, k.radius]; }); }
export function art(name, farbe) {
  const key = farbig(name) ? name + farbe : name;
  if (!arten.has(key)) arten.set(key, Promise.all([hole(name), ladeStoffe()]).then(([g, [map, rel]]) => { huellen(g.scene); const u = werte(farbe), a = { g, u, map, rel, fest: flaeche(map, rel, u), licht: licht(u) }; if (farbig(name)) { u.uMisch.value = 1; u.uLade.value = 0.3; u.uFarbe.value.multiplyScalar(0.5); u.uGrund.value.multiplyScalar(0.5); } a.fest.userData.shared = a.licht.userData.shared = true; da.add(name); return a; }).catch(e => { arten.delete(key); throw e; }));
  return arten.get(key);
}
export const ladeBeute = () => Promise.all([...Object.entries(FUND), ['Strahl', 0xffd040]].map(([n, f]) => art(n, f).catch(e => console.warn('Fundstück fehlt, es bleibt beim bisherigen Modell:', n, e?.message || e))));

export class Fundstueck extends THREE.Group {
  // alt: bisheriges Modell, das bis zum Laden (oder statt des fehlenden) zu sehen ist; eigen: eigene Leuchtwerte (this.u), sonst teilen sich alle Stücke einer Art dieselben
  constructor(name, { alt = null, farbe = FUND[name] ?? 0xffffff, eigen = false } = {}) {
    super(); this.name_ = name; if (alt) this.add(this.alt = alt); this.knochen = {}; this.dreher = [];
    this.bereit = art(name, farbe).then(a => { if (this.weg) return false; if (eigen) { const u = this.u = werte(farbe); this.stoffe = [flaeche(a.map, a.rel, u), licht(u)]; a = { ...a, u, fest: this.stoffe[0], licht: this.stoffe[1] }; } this.setze(a); return true; }).catch(() => false);
  }
  setze(a) {
    const s = this.modell = SkeletonUtils.clone(a.g.scene); this.netze = [];
    s.traverse(o => { if (o.isMesh) { const li = /Licht/.test(o.material.name); o.material = li ? a.licht : a.fest; const k = o.userData.kugel; if (o.isSkinnedMesh) o.boundingSphere = new THREE.Sphere(new THREE.Vector3(k[0], k[1], k[2]), k[3]); else o.frustumCulled = false; if (li) o.renderOrder = 6; this.netze.push(o); } if (o.isBone) { this.knochen[o.name] = o; const d = o.userData.dreh; if (d) this.dreher.push({ o, ax: new THREE.Vector3(d[0], d[1], d[2]), v: d[3], w: Math.random(), q: o.quaternion.clone() }); } });
    s.rotation.x = Math.PI / 2; this.mixer = new THREE.AnimationMixer(s); for (const c of a.g.animations) { const k = this.mixer.clipAction(c); k.play(); k.time = Math.random() * c.duration; }
    if (this.alt) { this.remove(this.alt); this.alt = null; } this.add(s); this.fertig = true; this.beiFertig?.();
  }
  update(dt) {
    if (!this.fertig) return; for (const d of this.dreher) d.o.quaternion.copy(d.q); this.mixer.update(dt);
    for (const d of this.dreher) { d.q.copy(d.o.quaternion); d.w = (d.w + d.v * dt) % 1; d.o.quaternion.multiply(Q.setFromAxisAngle(d.ax, d.w * Math.PI * 2)); }
  }
  dispose() { this.weg = true; this.removeFromParent(); this.mixer?.stopAllAction(); for (const n of this.netze || []) if (n.isSkinnedMesh) n.skeleton.dispose(); for (const m of this.stoffe || []) m.dispose(); }
}

// ================================================================ Beute in der Welt: springt heraus, schwebt, fliegt beim Einsammeln zum Spieler
export const PICK_ART = { trank: ['Heiltrank', 1.75], mana: ['Manatrank', 1.75], rolle: ['Rolle_', 1.7], schluessel: ['Schluessel', 2.7], muenzen: ['Muenzen', 1.45], seele: ['Seele', 1.45] }, V = new THREE.Vector3();
export class Beutestueck extends THREE.Group {
  constructor(kind, q, farbe, alt) {
    super(); const [n, s] = PICK_ART[kind]; this.kind = kind; this.gr = s; this.t = 0; this.ph = Math.random() * 6.28; this.dreh = new THREE.Group(); this.add(this.dreh);
    this.stueck = new Fundstueck(kind === 'rolle' ? n + Math.min(3, q) : n, { alt, ...(q > 3 ? { farbe, eigen: true } : {}) });   // mythisch: die legendäre Rolle, aber blutrot glühend
     this.dreh.add(this.stueck); this.stueck.beiFertig = () => { this.stueck.scale.setScalar(s); this.stueck.position.y = kind === 'trank' || kind === 'mana' ? -0.07 * s : 0; this.children.forEach(o => { if (o.isSprite) o.visible = false; }); };
    if (kind === 'rolle' && q > 0 || kind === 'schluessel') { this.strahl = new Fundstueck('Strahl', { farbe }); this.strahl.position.y = kind === 'rolle' ? -0.55 : -0.8; const h = kind === 'schluessel' ? 9 : q > 3 ? 14 : 1.6 + q * 0.7; this.breit = kind === 'schluessel' ? 4.5 : 2.6 + q * 0.5; this.strahl.scale.set(this.breit, h, this.breit); this.add(this.strahl); }
  }
  // auge: Kopf des Spielers. Weit entfernte Stücke bewegen nur noch ihre Lage, nicht mehr jeden Knochen.
  update(dt, auge) {
    this.t += dt; const t = this.t, auf = Math.min(1, t / 0.55), f = auf < 1 ? 1 + 2.7 * (auf - 1) ** 3 + 1.7 * (auf - 1) ** 2 : 1, nah = !auge || this.position.distanceToSquared(auge) < 500; this.dreh.scale.setScalar(Math.max(0.01, f)); this.dreh.position.y = Math.sin(Math.min(1, t / 0.55) * Math.PI) * 0.35;
    if (this.kind === 'rolle' || this.kind === 'schluessel' || this.kind === 'seele') { if (auge) { const w = Math.atan2(auge.x - this.position.x, auge.z - this.position.z) + 0.35 * Math.sin(t * 0.9 + this.ph); let d = w - this.dreh.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.dreh.rotation.y += d * Math.min(1, dt * 2.5) + (1 - auf) * dt * 14; } } else this.dreh.rotation.y += dt * (1.1 + (1 - auf) * 12);
    if (nah) { this.stueck.update(dt); if (this.strahl) { const w = auge ? THREE.MathUtils.smoothstep(Math.hypot(auge.x - this.position.x, auge.z - this.position.z), 0.5, 2.2) : 1; this.strahl.visible = w > 0.03; this.strahl.scale.x = this.strahl.scale.z = this.breit * w; this.strahl.update(dt); } }   // wer herantritt, steht nicht mitten im Licht
  }
  // Einsammeln: in einem Bogen zur Brust des Spielers, dabei schneller, kleiner und wirbelnd. Gibt true zurück, solange es fliegt.
  fliege(dt, ziel, fx, farbe) {
    this.ft = (this.ft || 0) + dt; this.von ||= this.position.clone(); const q = Math.min(1, this.ft / 0.42), e = q * q * (3 - 2 * q); if (this.strahl) { this.strahl.scale.multiplyScalar(Math.max(0, 1 - dt * 14)); this.strahl.visible = q < 0.4; }
    if (ziel) { V.copy(ziel); this.position.lerpVectors(this.von, V, e * e); this.position.y += Math.sin(q * Math.PI) * 0.35; } else this.position.y += dt * 1.2;
    this.dreh.rotation.y += dt * (6 + 22 * q); this.dreh.scale.setScalar(Math.max(0.01, 1 + 0.25 * Math.sin(q * Math.PI) - 0.85 * e)); this.stueck.update(dt * 2); fx?.emit(this.position, 1, farbe, { speed: 0.35, life: 0.45, spread: 0.06, gravity: 0 }); return q < 1;
  }
  dispose() { this.removeFromParent(); this.stueck.dispose(); this.strahl?.dispose(); }
}

// ================================================================ Rubin: fällt ganz selten von Bossen. Geschliffener Stein aus eigener Form, ohne Datei
const SCHLIFF = () => {
  const n = 12, R = (r, y, d = 0) => Array.from({ length: n }, (_, i) => { const a = (i + d) / n * Math.PI * 2, k = 1 - 0.10 * Math.cos(a * 4); return new THREE.Vector3(Math.sin(a) * r * k, y, Math.cos(a) * r * k); }), tafel = R(0.30, 0.26), stern = R(0.43, 0.19, 0.5), rand = R(0.56, 0.04), kante = R(0.56, -0.02), unten = R(0.36, -0.28, 0.5), oben = new THREE.Vector3(0, 0.26, 0), spitze = new THREE.Vector3(0, -0.60, 0), P = [], t = (a, b, c) => P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, h = (i + n - 1) % n; t(oben, tafel[i], tafel[j]); t(tafel[i], stern[i], tafel[j]); t(tafel[i], stern[h], stern[i]); t(stern[h], rand[i], stern[i]); t(stern[i], rand[i], rand[j]); t(rand[i], kante[i], kante[j]); t(rand[i], kante[j], rand[j]); t(kante[i], unten[i], kante[j]); t(kante[i], unten[h], unten[i]); t(unten[i], spitze, unten[j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); g.userData.shared = true; return g;
};
let STEIN = null;
export const rubinnetz = () => {
  STEIN ||= [SCHLIFF(), new THREE.ShaderMaterial({ uniforms: { t: ZEIT }, vertexShader: 'varying vec3 vN, vE, vO; void main() { vO = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * normal; vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    // jede Facette wirft ihr eigenes Licht: gespiegelte und zweimal gebrochene Richtung lesen ein gemaltes Funkelmuster aus
    fragmentShader: `uniform float t; varying vec3 vN, vE, vO; float fu(vec3 d) { vec3 q = floor(d * 4.5 + 0.5); return fract(sin(dot(q, vec3(12.98, 78.23, 37.72))) * 43758.5453); }
      void main() { vec3 n = normalize(vN), e = normalize(vE); float f = pow(1.0 - max(dot(n, e), 0.0), 3.0); vec3 r = reflect(-e, n), i1 = refract(-e, n, 0.57), i2 = reflect(i1, normalize(vec3(-vO.x, 0.7, -vO.z))); float a = fu(r), b = fu(i1 * 1.6 + 0.3), c = fu(i2 * 1.9), g = 0.5 + 0.5 * n.y; float tief = smoothstep(0.62, 0.0, length(vO.xz)) * 0.6 + 0.4;
        vec3 C = mix(vec3(0.16, 0.0, 0.02), vec3(0.95, 0.03, 0.10), b * 0.55 + c * 0.45) * (0.45 + 0.75 * tief) + vec3(1.0, 0.18, 0.22) * pow(c, 5.0) * 0.9 + vec3(1.0, 0.80, 0.78) * pow(a, 9.0) * 1.3 + vec3(1.0, 0.45, 0.50) * f * (0.4 + 0.5 * g); C += vec3(1.0, 0.7, 0.7) * pow(max(0.0, sin(dot(r, vec3(3.1, 5.3, 4.1)) * 3.0 + t * 1.7)), 40.0) * 1.2; C *= vec3(0.86, 0.52, 0.56);
        gl_FragColor = vec4(C, 1.0);
        #include <colorspace_fragment>
      }` })]; STEIN[1].userData.shared = true; const m = new THREE.Mesh(STEIN[0], STEIN[1]); m.castShadow = !LEICHT; return m;
};
export class Rubinstueck extends THREE.Group {
  constructor(schein) {
    super(); this.kind = 'rubin'; this.t = 0; this.ph = 0; this.dreh = new THREE.Group(); this.add(this.dreh); const m = rubinnetz(); m.scale.setScalar(0.55); m.rotation.z = 0.16; this.dreh.add(m); this.stueck = { update() {}, dispose() {} };
    this.strahl = new Fundstueck('Strahl', { farbe: 0xff2a48 }); this.strahl.position.y = -0.5; this.breit = 2.6; this.strahl.scale.set(2.6, 16, 2.6); this.add(this.strahl); if (schein) { schein.scale.setScalar(1.5); schein.material.opacity = 0.35; this.dreh.add(schein); }
  }
  update(dt, auge) { this.t += dt; const auf = Math.min(1, this.t / 0.7); this.dreh.scale.setScalar(Math.max(0.01, auf < 1 ? 1 + 2.7 * (auf - 1) ** 3 + 1.7 * (auf - 1) ** 2 : 1)); this.dreh.rotation.y += dt * (1.3 + (1 - auf) * 16); this.dreh.position.y = 0.45 + 0.10 * Math.sin(this.t * 1.9); const w = auge ? THREE.MathUtils.smoothstep(Math.hypot(auge.x - this.position.x, auge.z - this.position.z), 0.5, 2.2) : 1; this.strahl.visible = w > 0.03; this.strahl.scale.x = this.strahl.scale.z = this.breit * w; this.strahl.update(dt); }
}
Rubinstueck.prototype.fliege = Beutestueck.prototype.fliege; Rubinstueck.prototype.dispose = Beutestueck.prototype.dispose;
