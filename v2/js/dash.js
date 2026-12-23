// Dash: kurzer Satz in Laufrichtung, während dessen kein Treffer zählt (B am rechten Controller, im Browser C). Die Bewegung rechnet rig.js, hier ist das Bild dazu:
// ein Rohr aus Windstreifen, das an einem vorbeizieht (die Mitte bleibt frei, das hilft auch gegen Schwindel). Bei Mitspielern liegt dasselbe Rohr eng um die Figur und zieht als Schweif nach.
import * as THREE from 'three';

export const DASH = { weg: 4.6, dauer: 0.27, schutz: 0.16, pause: 1.1, kraft: 15 };   // Meter, Sekunden, Nachsicht nach dem Dash, Sekunden bis zum nächsten, Ausdauer
const LEBEN = 0.52, tmp = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
let GEO = null;
const stoff = () => new THREE.ShaderMaterial({ name: 'Dash', transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 }, uC: { value: new THREE.Color(0x9fe8ff) } },
  vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vU; uniform float uA; uniform vec3 uC; float h(float n) { return fract(sin(n * 91.7) * 43758.5); }
void main() { float s = vU.x * 84.0, i = floor(s), f = fract(s), a = h(i + 3.0), an = step(0.42, a), y = fract(vU.y * (0.55 + 0.5 * h(i + 9.0)) + a * 7.0 + uA * (2.2 + a)); float strich = smoothstep(0.0, 0.5, y) * smoothstep(1.0, 0.86, y), breit = smoothstep(0.5, 0.12, abs(f - 0.5) / (0.35 + 0.65 * h(i + 5.0)));
float rand = smoothstep(0.0, 0.22, vU.y) * smoothstep(1.0, 0.70, vU.y), k = an * strich * breit * rand * smoothstep(0.0, 0.10, uA) * smoothstep(1.0, 0.35, uA); gl_FragColor = vec4(mix(uC, vec3(1.0), 0.35 * strich) * k * 0.5, 1.0); }` });

class Wind {
  constructor(scene) { GEO ||= new THREE.CylinderGeometry(1, 1, 1, 44, 1, true).rotateX(Math.PI / 2); const m = this.mesh = new THREE.Mesh(GEO, stoff()); m.name = 'Dash'; m.visible = false; m.frustumCulled = false; m.renderOrder = 12; m.raycast = () => {}; scene.add(m); this.t = 9; }
  los(farbe) { this.t = 0; this.mesh.material.uniforms.uC.value.set(farbe); }
  // Mitte des Rohrs, Richtung in der Ebene, Halbmesser, Länge
  update(dt, x, y, z, dx, dz, r, l) { this.t += dt; const m = this.mesh; if (!(m.visible = this.t < LEBEN)) return; m.material.uniforms.uA.value = this.t / LEBEN; m.position.set(x, y, z); m.quaternion.setFromUnitVectors(Z, tmp.set(dx, 0, dz).normalize()); m.scale.set(r, r, l); }
}
export class Dashbild {
  constructor(scene, fx) { this.scene = scene; this.fx = fx; this.ich = new Wind(scene); this.andere = new Map(); }
  // eigener Dash: Rohr um den Kopf
  los(d, farbe) { this.d = d; this.farbe = farbe; this.ich.los(farbe); }
  update(dt, kopf, boden) { if (this.ich.t > LEBEN) { this.ich.mesh.visible = false; return; } this.ich.update(dt, kopf.x, kopf.y - 0.25, kopf.z, this.d.x, this.d.z, 1.15, 5.5); if (this.ich.t < DASH.dauer) for (let i = 0; i < 2; i++) this.fx.emit(tmp.set(kopf.x + (Math.random() - 0.5) * 0.5, boden + 0.08 + Math.random() * 0.3, kopf.z + (Math.random() - 0.5) * 0.5), 1, this.farbe, { speed: 0.5, life: 0.55, gravity: -0.4 }); }
  // Mitspieler: an = Dash läuft (Bit in der Haltung), sonst klingt der Schweif aus
  mit(slot, an, dt, x, y, z, farbe) { let w = this.andere.get(slot); if (!w) { if (!an) return false; w = new Wind(this.scene); w.p = null; w.r = { x: 0, z: 1 }; this.andere.set(slot, w); } const neu = an && !w.an; w.an = an; if (neu) w.los(farbe); if (w.p) { const dx = x - w.p.x, dz = z - w.p.z, l = Math.hypot(dx, dz); if (l > 0.02 && an) { w.r = { x: dx / l, z: dz / l }; } } w.p = { x, z };
    if (an) for (let i = 0; i < 3; i++) this.fx.emit(tmp.set(x + (Math.random() - 0.5) * 0.4, y - Math.random() * 1.5, z + (Math.random() - 0.5) * 0.4), 1, farbe, { speed: 0.4, life: 0.6 }); w.update(dt, x - w.r.x * 1.2, y - 0.75, z - w.r.z * 1.2, w.r.x, w.r.z, 0.62, 3.4); return neu; }
  weg(slot) { const w = this.andere.get(slot); if (w) { this.scene.remove(w.mesh); w.mesh.material.dispose(); this.andere.delete(slot); } }
}
