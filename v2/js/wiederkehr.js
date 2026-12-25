// Wiederkehr: Wer im Koop fällt, liegt in einem Runenkreis, über ihm schwebt seine Seele. Steht ein Mitspieler dabei, ziehen Lichtfäden von ihm zum Körper, der Kreis füllt sich
// golden (3 Sekunden), die Seele sinkt in den Körper, und beim Aufstehen schießt eine Lichtsäule hoch. Bisher standen dort nur zwei Textzeilen.
// Nur Bild: Ob jemand aufsteht, entscheidet weiter der Host (main.js). Jeder Spieler rechnet den Fortschritt für sich aus denselben Abständen.
// Aufruf in main.js (mpUpdate): view.wieder.update(dt, leute) mit { id, x, y (Augen), z, lebt, kx, kz, kw (Ort und Blickrichtung des Körpers), selbst }. Die Netze stehen von Anfang an in der Ebene (Vorwärmen).
import * as THREE from 'three';
import { RFT } from './rfmove.js';
import { istLeicht } from './himmel.js';
import { sfx } from './audio.js';

const PLAETZE = 4, NAH = 2.4, DAUER = 3, R = 1.5, NACH = 1.5, klemm = THREE.MathUtils.clamp, weich = THREE.MathUtils.smoothstep;
const KOPF = 'uniform float uT, uP, uA, uB, uF; uniform vec3 uH, uS; const vec3 KALT = vec3(0.05, 0.36, 1.0), GOLD = vec3(1.0, 0.40, 0.045);\n';
const ENDE = '\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }';
const art = (name, U, vs, fs, o) => new THREE.ShaderMaterial({ name, uniforms: U, vertexShader: KOPF + vs, fragmentShader: KOPF + fs + ENDE, transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false, ...o });
const VOR = 'gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.0); }';

function bausteine(leicht) {
  const n = leicht ? 12 : 20, kreis = new THREE.PlaneGeometry(R * 2, R * 2, n, n).rotateX(-Math.PI / 2);
  const seg = leicht ? 20 : 36, faden = new THREE.InstancedBufferGeometry(), rohr = new THREE.CylinderGeometry(1, 1, 1, leicht ? 4 : 6, seg, true).translate(0, 0.5, 0); faden.index = rohr.index; faden.setAttribute('position', rohr.attributes.position); faden.instanceCount = 3;
  const funken = new THREE.InstancedBufferGeometry(), okta = new THREE.OctahedronGeometry(1, 0), m = leicht ? 34 : 80, a = new Float32Array(m * 4); let z = 23; for (let i = 0; i < m * 4; i++) { z = (z * 16807) % 2147483647; a[i] = z / 2147483647; } funken.setAttribute('position', okta.attributes.position); funken.setAttribute('normal', okta.attributes.normal); funken.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); funken.instanceCount = m;
  return { kreis, faden, funken, seele: new THREE.SphereGeometry(1, leicht ? 14 : 28, leicht ? 14 : 28), saeule: new THREE.CylinderGeometry(1, 1, 1, leicht ? 20 : 40, 6, true).translate(0, 0.5, 0) };
}

export class Wiederkehr {
  constructor(view) {
    this.view = view; this.auge = new THREE.Vector3(); const wo = view.world.group || view.scene, B = bausteine(istLeicht());
    this.L = Array.from({ length: PLAETZE }, () => {
      const g = new THREE.Group(), U = { uT: RFT, uP: { value: 0 }, uA: { value: 0 }, uB: { value: -1 }, uF: { value: 0 }, uH: { value: new THREE.Vector3(0, 1, 1) }, uS: { value: new THREE.Vector3(0, 1, 0) } }; g.name = 'wiederkehr'; g.visible = false; wo.add(g);
      const netz = (geo, mat, r) => { const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.renderOrder = r; g.add(o); return o; };
      // ---- Runenkreis: zwei Ringe, Sechsstern, zwölf Zeichen; das Band dazwischen füllt sich mit dem Fortschritt. 15 cm zum Auge gezogen (gleicher Bildpunkt, nur näher): Dünen und Grasbuckel schneiden ihn nicht an
      const kreis = netz(B.kreis.clone(), art('Wiederkehrkreis', U, 'varying vec2 vU; void main() { vU = position.xz; vec4 q = modelViewMatrix * vec4(position, 1.0); q.xyz *= 1.0 - min(0.15 / max(length(q.xyz), 0.3), 0.3); gl_Position = projectionMatrix * q; }', `varying vec2 vU;
        float strich(float d, float b) { float w = fwidth(d) + 0.002; return 1.0 - smoothstep(b, b + w, abs(d)); }
        float stern(vec2 p, float r) { return max(p.y, max(dot(p, vec2(0.8660254, -0.5)), dot(p, vec2(-0.8660254, -0.5)))) - r; }
        void main() { float r = length(vU), an = smoothstep(0.0, 1.0, uA), nach = max(uB, 0.0), blitz = step(0.0, uB) * exp(-3.0 * nach); float dreh = uF * 0.35 + uT * 0.10; vec2 p = mat2(cos(dreh), -sin(dreh), sin(dreh), cos(dreh)) * vU; float w = atan(p.y, p.x) / 6.2831853 + 0.5, wf = fract(atan(vU.x, vU.y) / 6.2831853 + 0.5);
          float puls = 0.62 + 0.38 * pow(0.5 + 0.5 * sin(uT * 2.6), 3.0); puls = mix(puls, 1.0, uP);
          float ring = strich(r - 1.27, 0.013) + strich(r - 1.04, 0.009) + 0.6 * strich(r - 0.50, 0.007), st = strich(stern(p, 0.505), 0.009) + strich(stern(-p, 0.505), 0.009); st *= step(r, 1.04);
          float feld = w * 12.0, f = floor(feld), h = fract(sin(f * 12.9898 + 4.1) * 43758.5453), h2 = fract(h * 57.3), h3 = fract(h * 131.7); vec2 q = vec2((fract(feld) - 0.5) * 0.605, r - 1.155); float z = strich(q.x + (h - 0.5) * 0.04, 0.0065) * step(abs(q.y), 0.075) + strich(q.y - q.x * (h2 * 2.2 - 1.1) - 0.02, 0.0065) * step(abs(q.x), 0.055) + strich(q.y + q.x * (h3 * 2.6 - 0.6) + 0.035, 0.0065) * step(abs(q.x), 0.045); z = min(z, 1.0);
          float voll = step(wf, uP) * step(0.0005, uP) * step(abs(r - 1.155), 0.108), kante = voll * smoothstep(uP - 0.05, uP, wf) * step(uP, 0.999); if (uB >= 0.0) { voll = step(abs(r - 1.155), 0.108); kante = 0.0; }
          float linie = min(ring + st + z, 1.0), hof = exp(-6.0 * abs(r - 1.15)) * 0.16 + exp(-3.0 * r) * (0.10 + 0.55 * uP * uP); float welle = step(0.0, uB) * exp(-90.0 * (r - nach * 2.6) * (r - nach * 2.6)) * smoothstep(1.48, 1.1, r);
          vec3 F = mix(KALT, GOLD, uB >= 0.0 ? 1.0 : smoothstep(0.004, -0.012, wf - uP) * step(0.0005, uP)); float a = linie * puls * 0.95 + hof * puls + voll * (0.42 + 0.12 * sin(uT * 9.0 + r * 30.0)) + kante * 0.9 + blitz * 0.6 * exp(-1.6 * r) + welle; a *= an * smoothstep(1.49, 1.33, r);
          gl_FragColor = vec4(F * a * 1.05 + vec3(0.35) * linie * a * 0.22, clamp(a * 0.95, 0.0, 0.92));`), 3);
      // ---- Lichtfäden: drei verdrillte Stränge vom Helfer zum Körper, helle Perlen laufen hindurch
      const faden = netz(B.faden, art('Wiederkehrfaden', U, `varying float vL; vec3 bahn(float s, float i) { vec3 E = vec3(0.0, 0.32, 0.0), M = mix(uH, E, s); vec3 d = normalize(E - uH), q = normalize(cross(d, vec3(0.03, 1.0, 0.02))), o = cross(q, d); float b = sin(s * 3.14159), w = s * 9.0 - uT * 3.2 + i * 2.0944; return M + vec3(0.0, 0.34 * b, 0.0) + (q * cos(w) + o * sin(w)) * (0.03 + 0.13 * b); }
        void main() { float s = position.y, i = float(gl_InstanceID), k = smoothstep(0.0, 0.12, uP); vec3 A = bahn(s, i), t = normalize(bahn(s + 0.01, i) - bahn(s - 0.01, i)), n = normalize(cross(t, vec3(0.11, 0.97, 0.2))), b = cross(t, n); float perle = pow(0.5 + 0.5 * sin(s * 26.0 - uT * 13.0 + i * 2.1), 6.0); float d = (0.006 + 0.010 * perle) * smoothstep(0.0, 0.06, s) * smoothstep(1.0, 0.94, s) * step(s, k * 1.01) * step(uB, -0.5); vL = 0.55 + 1.1 * perle; vec3 P = A + (n * position.x + b * position.z) * d; ` + VOR,
        'varying float vL; void main() { float a = uA * smoothstep(0.0, 0.05, uP); gl_FragColor = vec4(mix(GOLD, vec3(1.0, 0.80, 0.50), clamp(vL - 0.6, 0.0, 0.8)) * vL * a * 1.15, 0.85 * a);'), 5);
      // ---- Seelenfunken: steigen als Spirale um den Körper auf, ziehen sich mit dem Fortschritt zusammen und stieben beim Aufstehen auseinander
      const funken = netz(B.funken, art('Wiederkehrfunken', U, `attribute vec4 aS; varying float vL; varying float vG; void main() { float q = fract(uF * (0.10 + 0.12 * aS.z) + aS.y), w = aS.x * 6.28318 + q * 5.0 + uF * 0.5, r = mix(1.18 * (0.75 + 0.25 * aS.w), 0.22, smoothstep(0.0, 1.0, uP) * (0.35 + 0.65 * q)); vec3 P = vec3(cos(w) * r, 0.05 + q * (1.25 + 0.5 * aS.w), sin(w) * r); float gr = (0.008 + 0.013 * aS.w) * sin(q * 3.14159);
          if (uB >= 0.0) { float e = 1.0 - exp(-2.6 * uB); P = vec3(cos(w) * (0.2 + 1.7 * e * (0.4 + aS.y)), 0.4 + 1.9 * e * aS.z - 0.55 * uB * uB, sin(w) * (0.2 + 1.7 * e * (0.4 + aS.y))); gr = (0.012 + 0.016 * aS.w) * (1.0 - smoothstep(0.7, 1.4, uB)); }
          float dr = uT * (1.5 + 2.0 * aS.z) + aS.x * 20.0, c = cos(dr), s = sin(dr); vec3 v = position * vec3(1.0, 1.7, 1.0); v.xz = mat2(c, -s, s, c) * v.xz; vL = 0.65 + 0.6 * abs(dot(normalize(normalMatrix * vec3(c * normal.x + s * normal.z, normal.y, c * normal.z - s * normal.x)), vec3(0.0, 0.0, 1.0))); vG = max(step(aS.y, uP - 0.001), step(0.0, uB)); P += v * gr * uA; ` + VOR,
        'varying float vL; varying float vG; void main() { gl_FragColor = vec4(mix(KALT + 0.12, GOLD + 0.10, vG) * vL * 1.25 * uA, 0.85 * uA);'), 5);
      // ---- Seele: tropfenförmige Flamme, wartet über dem Körper (oder dort, wo der Gefallene umherstreift) und sinkt beim Beleben in die Brust
      const seele = netz(B.seele, art('Wiederkehrseele', U, `varying float vR; varying float vY; void main() { vec3 v = position; float o = max(v.y, 0.0), k = smoothstep(0.0, 1.0, uP); vY = v.y; v.xz *= 1.0 - 0.62 * o * o; v.y *= 1.0 + 1.25 * o; v.xz += vec2(sin(uT * 5.2 + v.y * 3.0), cos(uT * 4.3 + v.y * 2.6)) * 0.13 * o * o; float g = 0.105 * (1.0 + 0.07 * sin(uT * 3.1)) * uA * (1.0 - 0.45 * k) * step(uB, -0.5); vec3 P = mix(uS, vec3(0.0, 0.34, 0.0), k) + vec3(0.0, 0.05 * sin(uT * 2.2) + 0.30 * sin(k * 3.14159), 0.0) + v * g;
          vec3 n = normalize(normalMatrix * vec3(normal.x, normal.y * 0.6, normal.z)), b = normalize((modelViewMatrix * vec4(P, 1.0)).xyz); vR = abs(dot(n, b)); ` + VOR,
        'varying float vR; varying float vY; void main() { float k = pow(vR, 2.2), a = uA * (0.25 + 0.75 * k) * smoothstep(1.02, 0.5, vY); vec3 F = mix(KALT, GOLD, uP * 0.85); gl_FragColor = vec4((F * (0.55 + 0.6 * k) + vec3(0.55) * k * k * k) * a, 0.85 * a);'), 6);
      // ---- Lichtsäule beim Aufstehen
      const saeule = netz(B.saeule, art('Wiederkehrsaeule', U, 'varying vec2 vU; varying float vR; void main() { float z = max(uB, 0.0), an = step(0.0, uB); vU = vec2(atan(position.z, position.x), position.y); float r = (0.34 + 0.30 * (1.0 - exp(-4.0 * z)) + 0.10 * position.y) * an; vec3 P = vec3(position.x * r, position.y * 3.4 * (1.0 - exp(-9.0 * z)), position.z * r); vR = abs(dot(normalize(normalMatrix * vec3(position.x, 0.0, position.z)), normalize((modelViewMatrix * vec4(P, 1.0)).xyz))); ' + VOR,
        'varying vec2 vU; varying float vR; void main() { float z = max(uB, 0.0), s = 0.55 + 0.45 * sin(vU.x * 9.0 + uT * 2.0) * sin(vU.x * 5.0 - uT * 1.3), a = pow(vR, 1.5) * smoothstep(0.0, 0.10, vU.y) * (1.0 - vU.y) * (0.45 + 0.55 * s) * (1.0 - smoothstep(0.25, 1.15, z)) * step(0.0, uB); gl_FragColor = vec4(mix(GOLD, vec3(1.0, 0.86, 0.60), 0.35) * a * 0.75, 0.50 * a);', { side: THREE.DoubleSide }), 6);
      return { g, U, id: null, kreis, faden, funken, seele, saeule };
    });
  }
  boden(x, z, y) { const L = this.view.L; return L.floorNear ? L.floorNear(x, z, y) : L.groundAt ? L.groundAt(x, z, y - 1.4) : L.heightAt(x, z); }
  // Kreis auf den Boden legen, mittig unter den Körper (er fällt nach hinten, w = Blickrichtung): Höhe je Ecke, an Kanten und Abgründen höchstens 35 cm Abstand zur Mitte
  lege(s, w) { const mx = s.x - (w == null ? 0 : Math.sin(w) * 0.62), mz = s.z - (w == null ? 0 : Math.cos(w) * 0.62), e = this.boden(mx, mz, s.y), P = s.kreis.geometry.attributes.position; s.g.position.set(mx, Number.isFinite(e) ? e : s.y - 1.6, mz); for (let i = 0; i < P.count; i++) { const h = this.boden(mx + P.getX(i), mz + P.getZ(i), s.y) - s.g.position.y; P.setY(i, (Number.isFinite(h) ? klemm(h, -0.35, 0.35) : 0) + 0.035); } P.needsUpdate = true; s.liegt = true; s.funken.position.set(0, 0, 0); }
  update(dt, leute) {
    for (const p of leute) if (!p.lebt && !this.L.some(s => s.id === p.id)) { const s = this.L.find(q => q.id === null); if (!s) continue; Object.assign(s, { id: p.id, t: 0, p: 0, nach: -1, x: p.kx ?? p.x, z: p.kz ?? p.z, y: p.y, liegt: false, half: false }); s.U.uA.value = s.U.uP.value = 0; s.U.uB.value = -1; }
    if (this.L.every(s => s.id === null)) return; this.view.ctx.camera.getWorldPosition(this.auge);
    for (const s of this.L) {
      if (s.id === null) continue; const p = leute.find(q => q.id === s.id), U = s.U; s.t += dt;
      if (!p || (p.lebt && s.nach < 0 && s.p < 0.6)) { U.uA.value -= dt * 3; if (U.uA.value <= 0) { s.id = null; s.g.visible = false; } continue; }   // Lobby verlassen oder ohne Hilfe wieder da
      if (p.lebt) { if (s.nach < 0) { s.nach = 0; U.uP.value = 1; if (Math.hypot(p.x - s.x, p.z - s.z) > 0.9) { s.x = p.x; s.z = p.z; s.y = p.y; this.lege(s); } s.saeule.position.set(p.x - s.g.position.x, 0, p.z - s.g.position.z); s.funken.position.copy(s.saeule.position); s.saeule.visible = !p.selbst; s.faden.visible = s.seele.visible = false; if (!p.selbst && this.weit(s) < 16) sfx('heal'); } s.nach += dt; U.uB.value = s.nach; U.uF.value += dt * 1.5; U.uA.value = 1 - weich(s.nach, NACH * 0.55, NACH); if (s.nach >= NACH) { s.id = null; s.g.visible = false; } continue; }
      if (s.nach >= 0) { s.nach = -1; s.p = 0; U.uB.value = -1; s.liegt = false; s.t = 0; s.x = p.kx ?? p.x; s.z = p.kz ?? p.z; s.y = p.y; }   // gleich wieder gefallen
      if (!s.liegt) { if (s.t < 0.7) continue; s.x = p.kx ?? s.x; s.z = p.kz ?? s.z; this.lege(s, p.kw); }   // erst wenn der Körper liegt
      const h = leute.find(q => q !== p && q.lebt && Math.min(Math.hypot(q.x - p.x, q.z - p.z), Math.hypot(q.x - s.x, q.z - s.z)) < NAH);   // wie beim Host in main.js: beim Körper oder bei der Seele
      if (h && !s.half && this.weit(s) < 16) sfx('rune'); s.half = !!h; s.p = klemm(s.p + (h ? dt / DAUER : -dt * 1.6), 0, 1); U.uP.value = s.p; U.uA.value = Math.min(1, U.uA.value + dt * 1.6); U.uF.value += dt * (0.8 + 3.2 * s.p);
      const o = s.g.position; if (h) { const dx = o.x - h.x, dz = o.z - h.z, l = Math.hypot(dx, dz) || 1, v = Math.min(0.28, l * 0.4); U.uH.value.set(h.x + dx / l * v - o.x, h.y - 0.48 - o.y, h.z + dz / l * v - o.z); }
      const fern = Math.hypot(p.x - s.x, p.z - s.z) > 0.9; if (fern) U.uS.value.set(p.x - o.x, p.y - 0.42 - o.y, p.z - o.z); else U.uS.value.lerp(_s.set(0, 1.02, 0), Math.min(1, dt * 5)); s.seele.visible = !p.selbst;   // die eigene Seele säße vor den eigenen Augen
      s.faden.visible = s.p > 0.001; s.saeule.visible = false; s.g.visible = this.weit(s) < 45;
    }
  }
  weit(s) { return Math.hypot(s.x - this.auge.x, s.z - this.auge.z); }
}
const _s = new THREE.Vector3();
