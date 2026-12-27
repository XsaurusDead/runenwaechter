// Truhen: Auftritt beim Öffnen und Leben davor.
//   zu:     Die Truhe rüttelt ab und zu, der Deckel hüpft einen Spalt auf und Licht dringt heraus; je näher jemand kommt, desto ungeduldiger wird sie. Verschlossene Boss-Truhen poltern dumpf und glimmen rot.
//   öffnen: Sie duckt sich, der Deckel fliegt auf, schwingt über und federt aus, der Kasten macht einen Satz. Lichtsäule, Leuchten über dem Gold, Welle am Boden, Goldregen (Münzen prallen ab, kreiseln aus und bleiben liegen),
//           Edelsteine in der Farbe der Ebene, eine Spirale aus Funken. Danach glimmt der Schatz noch eine Weile nach.
// Alles gemeinsam für die Karte: höchstens zwei Auftritte zugleich, je sechs Zeichenaufrufe für rund vier Sekunden, dazu ein Aufruf für den Lichtspalt der nächsten Truhe.
import * as THREE from 'three';
import { Stufenwerk } from './cells.js';
import { instanzMat } from './assets.js';
import { GLOW } from './fx.js';

const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = klemm((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const zufall = (a, b) => a + Math.random() * (b - a), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = V(), S = V(), X = V(1, 0, 0), Y = V(0, 1, 0), FARBE = new THREE.Color();
const AUF = -1.95, GROSS = 1.08, STEINE = [0x6affa0, 0x4aff8a, 0x6ad8ff, 0xb070ff, 0x3affe0, 0xff4030];   // Winkel des offenen Deckels, Maßstab der Truhe, Edelsteine je Ebene
const LICHT = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false };
const RAUSCH = 'float h1(float n) { return fract(sin(n) * 43758.5453); } float r1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }';

// Deckel nach dem Aufspringen: Anlauf, Flug, Überschwingen am Anschlag, zwei kleine Nachschwinger
export function deckel(t) {
  if (t < 0.09) return 0.035 * Math.sin(t / 0.09 * Math.PI * 0.5); if (t < 0.12) return 0.035 * (1 - (t - 0.09) / 0.03);
  const u = t - 0.12, a = 1 - Math.exp(-6.2 * u) * (Math.cos(11.5 * u) + 0.54 * Math.sin(11.5 * u)); return AUF * a + 0.012 * Math.exp(-2.2 * u) * Math.sin(31 * u) * sm(0.25, 0.4, u);
}

// ---------------------------------------------------------------- Netze und Stoffe, einmal für alle Ebenen
let TEILE = null;
function teile(leicht) {
  if (TEILE) return TEILE;
  // Münze: Lathe-Profil mit erhabenem Rand; Prägung (Stern) im Shader
  const muenze = new THREE.LatheGeometry([[0, 0.0034], [0.0205, 0.0034], [0.0225, 0.0050], [0.0275, 0.0050], [0.0300, 0.0030], [0.0300, -0.0030], [0.0275, -0.0050], [0.0225, -0.0050], [0.0205, -0.0034], [0, -0.0034]].map(p => new THREE.Vector2(...p)), leicht ? 12 : 26);
  const stein = new THREE.CylinderGeometry(0.013, 0.024, 0.010, leicht ? 6 : 8, 1).translate(0, 0.013, 0).toNonIndexed(), spitze = new THREE.ConeGeometry(0.024, 0.026, leicht ? 6 : 8, 1).rotateX(Math.PI).translate(0, -0.005, 0).toNonIndexed(), n = stein.attributes.position.count, m = spitze.attributes.position.count, pos = new Float32Array((n + m) * 3); pos.set(stein.attributes.position.array); pos.set(spitze.attributes.position.array, n * 3); stein.dispose(); spitze.dispose();
  const schliff = new THREE.BufferGeometry(); schliff.setAttribute('position', new THREE.BufferAttribute(pos, 3)); schliff.computeVertexNormals(); schliff.boundingSphere = muenze.boundingSphere = new THREE.Sphere(V(), 4);
  const saeule = new THREE.CylinderGeometry(1, 0.62, 1, leicht ? 20 : 40, 1, true).translate(0, 0.5, 0), flaeche = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const z = leicht ? 34 : 84, saat = new Float32Array(z * 4); for (let i = 0; i < z; i++) saat.set([i / z, Math.random(), Math.random(), Math.random()], i * 4); const funken = new THREE.BufferGeometry(); funken.setAttribute('position', new THREE.BufferAttribute(new Float32Array(z * 3), 3)); funken.setAttribute('aS', new THREE.BufferAttribute(saat, 4)); funken.boundingSphere = new THREE.Sphere(V(0, 1, 0), 3);
  // Spalt: vier Wände rund um den Rand, uv.x läuft außen herum
  const p = [], uv = [], ix = [], E = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; for (let k = 0; k < 4; k++) { const a = E[k], b = E[(k + 1) % 4], o = k * 4; p.push(a[0], -1, a[1], b[0], -1, b[1], b[0] * 1.12, 1, b[1] * 1.12, a[0] * 1.12, 1, a[1] * 1.12); uv.push(k, 0, k + 1, 0, k + 1, 1, k, 1); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } const spalt = new THREE.BufferGeometry(); spalt.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); spalt.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); spalt.setIndex(ix); spalt.boundingSphere = new THREE.Sphere(V(), 2);
  return TEILE = { muenze, schliff, saeule, flaeche, funken, spalt };
}
const metall = () => new THREE.ShaderMaterial({ name: 'Truhengold', fog: false, uniforms: { uHell: { value: 1 } }, vertexShader: 'varying vec3 vN, vE, vC; varying vec2 vP; void main() { vC = instanceColor; vP = position.xz / 0.03; vec4 q = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vE = cameraPosition - q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }'.replace('vC = instanceColor', '\n#ifdef USE_INSTANCING_COLOR\nvC = instanceColor;\n#else\nvC = vec3(1.0);\n#endif\n'),
  fragmentShader: `uniform float uHell; varying vec3 vN, vE, vC; varying vec2 vP;
void main() { vec3 n = normalize(vN), e = normalize(vE); if (dot(n, e) < 0.0) n = -n; float r = length(vP), a = atan(vP.y, vP.x);
#ifndef STEIN
  float st = smoothstep(0.06, 0.0, abs(r - 0.34 - 0.16 * cos(a * 5.0))); n = normalize(n + vec3(cos(a), 0.0, sin(a)) * st * 0.35);
#endif
  vec3 h = reflect(-e, n); float oben = 0.5 + 0.5 * n.y, g = pow(max(0.0, dot(h, normalize(vec3(0.3, 0.9, 0.25)))), 14.0) + 0.55 * pow(max(0.0, dot(h, normalize(vec3(-0.7, 0.35, -0.5)))), 9.0), rand = pow(1.0 - max(0.0, dot(n, e)), 3.0);
  vec3 c = vC * (0.26 + 0.62 * oben) + mix(vC, vec3(1.0, 0.90, 0.62), 0.45) * (1.05 * g + 0.35 * rand);
#ifdef STEIN
  c = vC * (0.22 + 0.5 * oben + 0.35 * max(0.0, -h.y)) + mix(vC, vec3(1.0), 0.6) * (0.75 * g + 0.22 * rand) + vC * 0.6 * pow(max(0.0, dot(n, e)), 6.0);
#endif
  gl_FragColor = vec4(c * uHell, 1.0);\n#include <colorspace_fragment>\n}` });

// Ein Auftritt: alle bewegten Teile einer sich öffnenden Truhe
class Auftritt {
  constructor(szene, leicht) {
    const T = teile(leicht), g = this.g = new THREE.Group(); g.name = 'truhenauftritt'; this.leicht = leicht; this.t = -1; const U = this.U = { uT: { value: 0 }, uA: { value: 0 }, uF: { value: new THREE.Color(1, 0.72, 0.28) }, uB: { value: new THREE.Vector2(0.4, 0.25) } };
    this.saeule = new THREE.Mesh(T.saeule, new THREE.ShaderMaterial({ ...LICHT, name: 'Truhensaeule', side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec3 vN, vE; varying vec2 vU; void main() { vU = vec2(atan(position.z, position.x), position.y); vec4 q = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vE = cameraPosition - q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      fragmentShader: `uniform float uT, uA; uniform vec3 uF; varying vec3 vN, vE; varying vec2 vU; ${RAUSCH} void main() { float k = abs(dot(normalize(vN), normalize(vE))), a = vU.x * 2.2, st = r1(a * 2.0 + uT * 0.9 + 20.0) * r1(a * 3.7 - uT * 1.3 + 40.0) * 2.2, h = pow(1.0 - vU.y, 1.8) * smoothstep(0.0, 0.05, vU.y); gl_FragColor = vec4(mix(uF, vec3(1.0, 0.95, 0.8), 0.35 * h) * pow(k, 1.6) * h * (0.22 + st) * uA, 1.0); }` }));
    this.schein = new THREE.Mesh(T.flaeche, new THREE.ShaderMaterial({ ...LICHT, name: 'Truhenschein', side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec2 vU; void main() { vU = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uT, uA; uniform vec3 uF; varying vec2 vU; void main() { vec2 p = abs(vU); float r = 1.0 - max(p.x, p.y), k = smoothstep(0.0, 0.45, r), w = 0.72 + 0.28 * sin(vU.x * 9.0 + uT * 3.1 + 2.0 * sin(vU.y * 7.0 - uT * 2.3)); gl_FragColor = vec4(uF * k * w * uA, 1.0); }' }));
    this.schein.material.uniforms = { ...U, uA: { value: 0 } };
    this.welle = new THREE.Mesh(T.flaeche, new THREE.ShaderMaterial({ ...LICHT, name: 'Truhenwelle', polygonOffset: true, polygonOffsetFactor: -2, uniforms: { uT: U.uT, uF: U.uF, uW: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uT, uW; uniform vec3 uF; varying vec2 vU; void main() { float r = length(vU), a = atan(vU.y, vU.x), R = 0.95 * (1.0 - pow(1.0 - uW, 2.6)), d = r - R, ring = exp(-d * d * 900.0) + 0.45 * exp(-abs(d + 0.05) * 26.0) * step(d, 0.0), z = 0.6 + 0.4 * step(0.35, fract(a * 3.8197 + 0.5 * sin(r * 9.0))); float strahl = pow(0.5 + 0.5 * cos(a * 12.0 + uT * 0.6), 8.0) * smoothstep(R, R * 0.3, r) * 0.22; gl_FragColor = vec4(uF * (ring * z + strahl) * (1.0 - uW) * (1.0 - uW) * smoothstep(1.0, 0.9, r) * 1.1, 1.0); }' }));
    const gn = leicht ? 16 : 36, sn = leicht ? 5 : 10, gold = metall(), glanz = metall(); glanz.defines = { STEIN: 1 }; glanz.name = 'Truhenstein';
    this.gold = new THREE.InstancedMesh(T.muenze, gold, gn); this.steine = new THREE.InstancedMesh(T.schliff, glanz, sn); this.stueck = [];
    for (const [m, n] of [[this.gold, gn], [this.steine, sn]]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < n; i++) { m.setColorAt(i, FARBE.setRGB(1, 1, 1)); m.setMatrixAt(i, M.makeScale(0, 0, 0)); this.stueck.push({ m, i, p: V(), v: V(), ax: V(), w: 0, q: new THREE.Quaternion(), st: 0 }); } }
    this.funken = new THREE.Points(T.funken, new THREE.ShaderMaterial({ ...LICHT, name: 'Truhenfunken', uniforms: { ...U, uPx: { value: leicht ? 26 : 30 } }, vertexShader: `attribute vec4 aS; uniform float uT, uPx; uniform vec2 uB; varying float vA, vM; void main() { float ab = aS.y * 0.9, l = 1.5 + aS.z * 1.1, u = (uT - 0.14 - ab) / l, k = clamp(u, 0.0, 1.0), arm = floor(aS.x * 3.0) / 3.0; float a = 6.2832 * (arm + aS.w * 0.09) + ab * 5.0 + k * (5.5 + aS.z * 2.0), r = mix(0.55, 1.6 + aS.w * 0.7, sqrt(k)); vec3 p = vec3(cos(a) * r * uB.x, 0.10 + 1.55 * k * (1.0 + 0.5 * aS.z), sin(a) * r * max(uB.y, uB.x * mix(0.6, 1.0, k))); vA = u < 0.0 || u > 1.0 ? 0.0 : smoothstep(0.0, 0.12, u) * pow(1.0 - u, 1.3) * (0.65 + 0.35 * sin(uT * (9.0 + aS.z * 14.0) + aS.w * 40.0)); vM = aS.z; vec4 q = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = vA <= 0.0 ? 0.0 : uPx * projectionMatrix[1][1] * (0.6 + aS.w) / max(0.25, -q.z); }`,
      fragmentShader: 'uniform vec3 uF; varying float vA, vM; void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float r = length(p), s = exp(-r * r * 9.0) + 0.5 * exp(-abs(p.x * p.y) * 60.0) * max(0.0, 1.0 - r); gl_FragColor = vec4(mix(uF, vec3(1.0, 0.95, 0.80), 0.10 + 0.75 * s * vM) * s * vA * 0.85, 1.0); }' }));
    for (const m of [this.gold, this.steine]) { m.frustumCulled = false; m.count = 0; szene.add(m); } g.add(this.saeule, this.schein, this.welle, this.funken); g.traverse(o => { o.raycast = () => {}; o.frustumCulled = false; }); this.saeule.renderOrder = 3; this.schein.renderOrder = 2; this.funken.renderOrder = 4; this.zeige(false); szene.add(g);
  }
  zeige(an) { for (const o of this.g.children) o.visible = an; this.gold.visible = this.steine.visible = an; }
  start(c, s, ebene, H) {
    this.c = c; this.s = s; this.t = 0; this.H = H; this.da = this.stueck.length; this.g.position.copy(c.g.position).setY(s.y0); this.g.rotation.set(0, c.g.rotation.y, 0); this.zeige(true); const boss = s.boss, f = this.U.uF.value; f.set(boss ? 0xffa040 : 0xffbe50); this.U.uB.value.set(s.bx, s.bz);
    this.saeule.position.set(0, s.rand - 0.04, 0); this.saeule.scale.set(s.bx * 1.75, boss ? 3.4 : 2.3, s.bz * 1.75); this.schein.position.set(0, s.rand - 0.05, 0); this.schein.scale.set(s.bx * 0.92, 1, s.bz * 0.92); this.welle.position.y = 0.035; this.welle.scale.setScalar(boss ? 2.6 : 1.9); this.funken.position.y = s.rand - 0.12;
    this.gold.count = this.gold.instanceMatrix.count; this.steine.count = this.steine.instanceMatrix.count; const co = Math.cos(c.g.rotation.y), si = Math.sin(c.g.rotation.y);
    this.stueck.forEach((o, k) => { const u = zufall(-0.7, 0.7) * s.bx, v = zufall(-0.5, 0.6) * s.bz, a = Math.random() * TAU, w = zufall(0.35, 1.5) * (boss ? 1.25 : 1); o.p.set(c.g.position.x + co * u + si * v, s.y0 + s.rand - 0.05, c.g.position.z - si * u + co * v);
      const vx = Math.cos(a) * w + u * 1.2, vz = Math.abs(Math.sin(a)) * w * 1.05 + 0.15; o.v.set(co * vx + si * vz, zufall(2.5, 4.3) * (boss ? 1.12 : 1), -si * vx + co * vz); o.ax.set(zufall(-1, 1), zufall(-0.3, 0.3), zufall(-1, 1)).normalize(); o.w = zufall(9, 24); o.q.setFromAxisAngle(o.ax, Math.random() * TAU); o.warte = 0.13 + Math.random() * 0.34; o.st = 0; o.n = 0; o.gr = o.m === this.gold ? zufall(0.85, 1.15) : zufall(0.8, 1.35); o.ruhe = zufall(1.7, 3.0); o.t = 0;
      if (o.m === this.gold) FARBE.setRGB(1, zufall(0.40, 0.50), zufall(0.045, 0.085)); else FARBE.set(o.i % 5 === 4 ? 0xfff0ff : STEINE[ebene] || STEINE[0]).offsetHSL(zufall(-0.03, 0.03), 0, 0); o.m.setColorAt(o.i, FARBE); });
    this.gold.instanceColor.needsUpdate = this.steine.instanceColor.needsUpdate = true;
  }
  // Goldregen: Flug, Aufprall, Auskreiseln wie eine Münze auf dem Tisch, liegen bleiben, verglimmen
  regen(dt, fx) {
    const c = this.c, s = this.s, co = Math.cos(c.g.rotation.y), si = Math.sin(c.g.rotation.y); let da = 0;
    for (const o of this.stueck) {
      if (o.st === 4) continue; da++; o.t += dt; let gr = o.gr; const flach = o.m === this.gold ? 0.006 : 0.012, r = 0.03 * gr;
      if (o.st === 0) { if (o.t < o.warte) { o.m.setMatrixAt(o.i, M.makeScale(0, 0, 0)); continue; } o.st = 1; }
      if (o.st === 1) {
        o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); o.q.premultiply(Q.setFromAxisAngle(o.ax, o.w * dt)); const x = o.p.x - c.g.position.x, z = o.p.z - c.g.position.z, u = co * x - si * z, v = si * x + co * z, in_ = Math.abs(u) < s.bx && Math.abs(v) < s.bz;
        if (in_ && o.v.y < 0 && o.p.y < s.y0 + s.rand - 0.10) { o.st = 4; o.m.setMatrixAt(o.i, M.makeScale(0, 0, 0)); continue; }   // zurück in die Truhe gefallen
        if (!in_ && Math.abs(u) < s.bx + 0.05 && Math.abs(v) < s.bz + 0.05 && o.p.y < s.y0 + s.rand) { const n = Math.sign(v) || 1; o.v.x += si * n * dt * 14; o.v.z += co * n * dt * 14; }
        const b = this.H(o.p.x, o.p.z, s) + flach; if (o.p.y <= b + 0.012 && o.v.y < 0) { o.p.y = b + 0.012; o.n++; const h = -o.v.y; if (h > 1.0 && o.n < 4) { o.v.y = h * zufall(0.28, 0.44); o.v.x *= 0.62; o.v.z *= 0.62; o.w *= -0.6; o.ax.set(zufall(-1, 1), zufall(-1, 1), zufall(-1, 1)).normalize(); if (o.n === 1 && o.i % 3 === 0) fx?.emit(o.p, 1, 0xffe8a0, { speed: 0.7, life: 0.3, gravity: 1 }); } else { o.st = 2; o.t = 0; o.dreh = Math.random() * TAU; o.kipp = zufall(0.35, 0.95); o.lauf = zufall(-1, 1) > 0 ? 1 : -1; o.dauer = o.m === this.gold ? zufall(0.55, 1.15) : 0.18; o.qa = o.q.clone(); } }
      } else if (o.st >= 2) {
        const k = Math.min(1, o.t / o.dauer), w = o.st === 2 ? o.kipp * (1 - k) ** 0.7 : 0; o.v.x *= Math.exp(-dt * 7); o.v.z *= Math.exp(-dt * 7); o.p.x += o.v.x * dt; o.p.z += o.v.z * dt; o.dreh += o.lauf * dt * (7 + 34 * k * k) * (o.st === 2 ? 1 : 0); o.p.y = this.H(o.p.x, o.p.z, s) + flach + r * Math.sin(w);
        Q.setFromAxisAngle(Y, o.dreh).multiply(Q2.setFromAxisAngle(X, w)).multiply(Q2.setFromAxisAngle(Y, -o.dreh * 0.93)); o.q.copy(o.qa).slerp(Q, sm(0, 0.12, o.st === 2 ? o.t : 1)); if (o.st === 2 && k >= 1) { o.st = 3; o.t = 0; o.qa.copy(Q); }
        if (o.st === 3 && o.t > o.ruhe) { const e = (o.t - o.ruhe) / 0.35; gr *= Math.max(0, 1 - e * e); if (e >= 1) { o.st = 4; if (o.i % 2 === 0) fx?.emit(o.p, 2, 0xffd880, { speed: 0.35, life: 0.6, gravity: -0.6 }); } }
      }
      o.m.setMatrixAt(o.i, M.compose(o.p, o.q, S.setScalar(Math.max(0, gr))));
    }
    this.gold.instanceMatrix.needsUpdate = this.steine.instanceMatrix.needsUpdate = true; if (!da) this.gold.visible = this.steine.visible = false; return da;
  }
  update(dt, fx) {
    if (this.t < 0) return false; const t = this.t += dt, U = this.U; U.uT.value = t; const an = sm(0.10, 0.24, t), boss = this.s.boss, fl = 0.92 + 0.08 * Math.sin(t * 23) * Math.sin(t * 9);
    U.uA.value = an * (0.25 + 0.95 * Math.exp(-Math.max(0, t - 0.3) * 1.5)) * (1 - sm(2.2, 3.6, t)) * fl; this.saeule.scale.y = (boss ? 3.4 : 2.3) * (0.35 + 0.65 * (1 - Math.exp(-Math.max(0, t - 0.1) * 7))); this.saeule.visible = U.uA.value > 0.004 && t < 3.6;
    this.schein.material.uniforms.uA.value = an * (0.16 + 0.75 * Math.exp(-Math.max(0, t - 0.25) * 1.3)) * (1 - sm(5.0, 9.0, t)) * (0.85 + 0.15 * Math.sin(t * 3.3)); this.schein.visible = t < 9; const w = klemm((t - 0.12) / 0.85); this.welle.material.uniforms.uW.value = w; this.welle.visible = w > 0 && w < 1; this.funken.visible = t < 3.9; if (this.gold.visible) this.regen(dt, fx);
    if (t > 9 && !this.gold.visible) { this.t = -1; this.zeige(false); this.c = null; return false; } return true;
  }
  weg() { for (const m of [this.gold, this.steine]) { m.removeFromParent(); m.material.dispose(); m.dispose(); } this.g.removeFromParent(); for (const o of this.g.children) o.material.dispose(); }
}

// Ruhende Truhen in der Ferne (Deckel zu oder ganz offen): alle einer Karte in wenigen Aufrufen statt fünf je Truhe. Jede wird für sich auf Blickfeld und Verdeckung geprüft (Stufenwerk).
// liste: [{ g, body, lid, gl, stufe, opened, openT, schau }], gleiche Bauart; ferne(geo): das Netz der Fernstufe
class Truhenferne {
  constructor(szene, liste, ferne) {
    const g = this.g = new THREE.Group(); g.name = 'truhenferne'; this.T = liste; const n = liste.length; this.werke = [];
    const netze = (c) => { const l = []; for (const w of [c.body, c.lid]) w.traverse(o => { if (o.isMesh) l.push(o); }); return l; }, vorn = netze(liste[0]);
    for (const offen of [1, 2]) {   // Zustand c.fern: 0 nah oder unsichtbar, 1 zu, 2 offen
      const L = liste.map(c => { const w = c.lid.rotation.x; c.lid.rotation.x = offen > 1 ? AUF : 0; c.g.updateMatrixWorld(true); const m = netze(c).map(o => o.matrixWorld.clone()); c.lid.rotation.x = w; c.g.updateMatrixWorld(true); return m; });
      const W = new Stufenwerk(g, { verdeckt: (x, y, z, B, b) => liste[b / 6].fern !== offen }); vorn.forEach((o, k) => { const geo = ferne(o.geometry), I = geo.index?.array; W.art(geo, instanzMat(o.material), [I, I, I, I, I, I], L.map(m => m[k])); }); this.werke.push(W);
    }
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('aP', this.P = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); q.setAttribute('aF', this.F = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); q.instanceCount = 0;
    this.schein = new THREE.Mesh(q, new THREE.ShaderMaterial({ name: 'Truhenferne', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), bild: { value: GLOW } },
      vertexShader: '#include <fog_pars_vertex>\nattribute vec4 aP, aF; varying vec2 vU; varying vec4 vF; void main() { vU = position.xy + 0.5; vF = aF; vec4 mvPosition = viewMatrix * vec4(aP.xyz, 1.0); mvPosition.xy += position.xy * aP.w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: '#include <common>\n#include <fog_pars_fragment>\nuniform sampler2D bild; varying vec2 vU; varying vec4 vF; void main() { vec4 t = texture2D(bild, vU); gl_FragColor = vec4(vF.rgb * t.rgb, vF.a * t.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}' })); this.schein.frustumCulled = false; this.schein.matrixAutoUpdate = false; this.schein.raycast = () => {}; this.schein.visible = false; g.add(this.schein); szene.add(g);
  }
  // auge: Ort der Kamera, blick: ihre Richtung (Scheine hinter dem Rücken entfallen)
  update(auge, blick) {
    const A = this.P.array, C = this.F.array; let n = 0, neu = false; const setze = (F, i, v) => { if (F[i] !== v && Math.abs(F[i] - v) > 1e-6) { F[i] = v; neu = true; } };
    for (const c of this.T) {
      const da = c.g.visible && c.stufe === 2 && (c.opened ? c.openT > 2.4 : c.schau.weit === 1), f = da ? (c.opened ? 2 : 1) : 0; if (f !== c.fern) { c.fern = f; c.body.visible = c.lid.visible = !f; } if (!c.opened) c.gl.visible = !f;
      if (f !== 1) continue; const p = c.g.position, dx = p.x - auge.x, dz = p.z - auge.z; if (dx * blick.x + dz * blick.z + (p.y - auge.y) * blick.y < 0) continue;
      const m = c.gl.material, k = m.color; setze(A, n * 4, p.x); setze(A, n * 4 + 1, p.y + c.gl.position.y * GROSS); setze(A, n * 4 + 2, p.z); setze(A, n * 4 + 3, c.gl.scale.x * GROSS); setze(C, n * 4, k.r); setze(C, n * 4 + 1, k.g); setze(C, n * 4 + 2, k.b); setze(C, n * 4 + 3, m.opacity); n++;
    }
    this.schein.geometry.instanceCount = n; this.schein.visible = n > 0; if (neu) this.P.needsUpdate = this.F.needsUpdate = true;
  }
  weg() { for (const W of this.werke) { W.weg(); for (const a of W.arten) for (const N of a.netze) { N.im.geometry.dispose(); N.im.dispose(); } } this.schein.geometry.dispose(); this.schein.material.dispose(); this.g.removeFromParent(); }
}

// Verwaltung aller Truhen einer Karte (view.js): chests = { id: { g, lid, gl, locked, opened, openT } }
export class Truhen {
  constructor(szene, { leicht = false, ebene = 1, hoehe = () => 0 } = {}) {
    this.szene = szene; this.leicht = leicht; this.ebene = ebene; this.hoehe = hoehe; this.T = []; this.H = (x, z, s) => s.fest ? s.y0 : Math.max(s.y0 - 0.6, Math.min(s.y0 + 0.6, hoehe(x, z))); this.auftritte = [new Auftritt(szene, leicht), new Auftritt(szene, leicht)];
    this.spalt = new THREE.Mesh(teile(leicht).spalt, new THREE.ShaderMaterial({ ...LICHT, name: 'Truhenspalt', side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uF: { value: new THREE.Color(0xffbe50) } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uT, uA; uniform vec3 uF; varying vec2 vU; ${RAUSCH} void main() { float y = vU.y * 2.0 - 1.0, st = r1(vU.x * 9.0 + uT * 0.8 + 10.0) * r1(vU.x * 17.0 - uT * 1.1 + 50.0) * 2.2, rand = exp(-y * y * 90.0), hoch = smoothstep(-0.12, 0.05, y) * pow(max(0.0, 1.0 - y), 2.2), e = min(fract(vU.x), 1.0 - fract(vU.x)); gl_FragColor = vec4(uF * (rand * 0.9 + hoch * st * 0.75) * smoothstep(0.0, 0.10, e) * uA, 1.0); }` })); this.spalt.visible = false; this.spalt.frustumCulled = false; this.spalt.raycast = () => {}; this.spalt.renderOrder = 3; szene.add(this.spalt);
  }
  // Truhe anmelden; fest: steht auf einem Fußboden (Münzen fallen auf dessen Höhe, sonst aufs Gelände)
  neu(c, { boss = false, fest = false } = {}) {
    const g = c.g; g.rotation.order = 'YXZ'; g.updateMatrixWorld(true); const b = new THREE.Box3(), inv = g.matrixWorld.clone().invert(); for (const k of g.children) if (k !== c.gl && k !== c.lid) k.traverse(o => { if (!o.isMesh) return; o.geometry.boundingBox || o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld))); });
    if (b.isEmpty()) b.set(V(-0.5, 0, -0.3), V(0.5, 0.45, 0.3)); const tief = Math.min(Math.abs(c.lid.position.z) || 0.28, Math.max(-b.min.z, b.max.z));
    const s = c.schau = { boss, fest, y0: g.position.y, x0: g.position.x, z0: g.position.z, rand: (c.lid.position.y || 0.4) * GROSS, bx: Math.min(0.9, (b.max.x - b.min.x) / 2 * 0.88) * GROSS, bz: tief * 0.92 * GROSS, vorn: Math.max(tief, b.max.z) * GROSS * 1.015, naechst: zufall(1, 5), r: -1, dauer: 1, zu: !!c.locked, ph: Math.random() * TAU, tr: 0, frei: 0 }; this.T.push(c); return s;
  }
  lege(c, y, kx, kz, w, quer = 0) { const g = c.g, s = c.schau; g.position.y = s.y0 + y; g.rotation.x = kx; g.rotation.z = kz; c.lid.rotation.x = w; g.position.x = s.x0 + quer * Math.cos(g.rotation.y); g.position.z = s.z0 - quer * Math.sin(g.rotation.y); }
  // zu: Rütteln in Abständen, in der Nähe dazu ein unruhiges Zittern. Gibt zurück, wie weit der Deckel klafft
  unruhe(c, dt, t, d) {
    const s = c.schau, zu = c.locked, nah = 1 - sm(1.6, 5.5, d); s.tr += (nah - s.tr) * Math.min(1, dt * 4);
    if (s.zu && !zu) { s.zu = false; s.frei = 1; s.r = 0; s.dauer = 1.7; } s.frei = Math.max(0, s.frei - dt / 1.7);
    if (s.r < 0) { if ((s.naechst -= dt * (1 + 1.2 * s.tr)) <= 0) { s.r = 0; s.dauer = zu ? 0.55 : zufall(0.7, 1.15); s.naechst = zu ? zufall(2.2, 3.6) : zufall(3.0, 6.5); } } else if ((s.r += dt / s.dauer) >= 1) s.r = -1;
    const u = s.r, k = u < 0 ? 0 : Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 2 * (s.frei > 0 ? 1.6 : 1), z = u * s.dauer; let y = 0, kx = 0, kz = 0, w = 0, q = 0;
    if (zu) { if (u >= 0) { const st = Math.exp(-z * 9) * Math.sin(z * 34) + (z > 0.22 ? 0.7 * Math.exp(-(z - 0.22) * 9) * Math.sin((z - 0.22) * 34) : 0); y = 0.012 * Math.max(0, st); kz = 0.016 * st; q = 0.006 * st; } }
    else { const h = Math.abs(Math.sin(z * 9.5)); y = 0.020 * h * k; kz = 0.022 * Math.sin(z * 47 + s.ph) * k; kx = -0.012 * h * k; w = -0.13 * h * k; q = 0.005 * Math.sin(z * 61) * k; const zi = s.tr * (0.5 + 0.5 * Math.sin(t * 1.7 + s.ph)); w -= 0.022 * zi * (0.6 + 0.4 * Math.sin(t * 13 + s.ph)); kz += 0.0022 * Math.sin(t * 43 + s.ph) * zi; }
    this.lege(c, y, kx, kz, w, q); return zu ? 0.30 * (u < 0 ? 0 : 1 - u) + 0.14 : -w * 7;
  }
  // öffnen: Kasten duckt sich, springt und wippt aus
  auf(c, dt) {
    const s = c.schau, t0 = c.openT, t = c.openT += dt; let y = 0, kx = 0, kz = 0; const duck = Math.sin(klemm(t / 0.11) * Math.PI), u = t - 0.11;
    if (u > 0) { y = u < 0.26 ? 0.075 * Math.sin(u / 0.26 * Math.PI) : u < 0.40 ? 0.016 * Math.sin((u - 0.26) / 0.14 * Math.PI) : 0; const e = Math.exp(-u * 6.5); kx = -0.075 * e * Math.sin(u * 15); kz = 0.030 * e * Math.sin(u * 21 + s.ph); }
    this.lege(c, y, kx, kz, deckel(t)); c.g.scale.set(GROSS * (1 + 0.035 * duck), GROSS * (1 - 0.07 * duck + (u > 0 ? 0.05 * Math.exp(-u * 9) * Math.cos(u * 24) * sm(0, 0.05, u) : 0)), GROSS * (1 + 0.035 * duck)); if (t > 2.4) { this.lege(c, 0, 0, 0, AUF); c.g.scale.setScalar(GROSS); } return [t0, t];
  }
  update(dt, t, auge, { fx, blitz } = {}) {
    dt = Math.min(dt, 0.05); let best = null, bd = 11, klaff = 0;
    for (const c of this.T) {
      const s = c.schau, d = auge ? Math.hypot(s.x0 - auge.x, s.z0 - auge.z) + Math.abs(s.y0 + 1 - auge.y) * 0.6 : 99;
      if (!c.opened) { if (d > 26) { if (s.weit !== 1) { this.lege(c, 0, 0, 0, 0); s.weit = 1; } if (s.zu !== c.locked) s.zu = c.locked; continue; } s.weit = 0; const w = this.unruhe(c, dt, t, d); c.gl.material.opacity = 0.42 + 0.16 * Math.sin(t * 3 + s.ph) + 0.35 * klemm(w) + 0.4 * s.frei; if (s.frei > 0 && fx && Math.random() < dt * 60) fx.emit(P.set(s.x0 + zufall(-1, 1) * s.bx, s.y0 + s.rand, s.z0 + zufall(-1, 1) * s.bz), 1, s.frei > 0.5 ? 0xff6040 : 0xffd060, { speed: 1.6, life: 0.7, gravity: 2 });
        else if (klemm(w) > 0.35 && !c.locked && fx && Math.random() < dt * 14) fx.emit(P.set(s.x0 + zufall(-1, 1) * s.bx, s.y0 + s.rand + 0.02, s.z0 + zufall(-1, 1) * s.bz), 1, 0xffd878, { speed: 0.5, life: 0.8, gravity: -0.7 }); if (d < bd) { bd = d; best = c; klaff = w; } continue; }
      if (c.openT < 0 || c.openT > 2.4) continue;
      if (c.openT === 0) { if (d > 40) { this.lege(c, 0, 0, 0, AUF); c.g.scale.setScalar(GROSS); c.openT = 9; continue; } const a = this.auftritte.find(q => q.t < 0) || this.auftritte.reduce((p, q) => q.t > p.t ? q : p); a.start(c, s, this.ebene, this.H); }
      const [t0, t1] = this.auf(c, dt), jetzt = (q) => t0 < q && t1 >= q; P.set(s.x0, s.y0 + s.rand + 0.05, s.z0);
      if (jetzt(0.12)) { fx?.emit(P, this.leicht ? 26 : 54, 0xffd060, { speed: 3.8, life: 1.1, gravity: 4.2, spread: 0.55, dir: Y }); fx?.emit(P.setY(s.y0 + 0.06), this.leicht ? 8 : 18, 0xcbb89a, { speed: 1.7, life: 0.55, gravity: 0.4, drag: 3 }); blitz?.(P.set(s.x0, s.y0 + s.rand + 0.55, s.z0), s.boss ? 0xff9a40 : 0xffb850, 0.36); }
      if (jetzt(0.37)) fx?.emit(P.setY(s.y0 + 0.05), this.leicht ? 6 : 14, 0xcbb89a, { speed: 1.3, life: 0.5, gravity: 0.3, drag: 3 });
    }
    for (const a of this.auftritte) a.update(dt, fx);
    const m = this.spalt, U = m.material.uniforms, ziel = best ? klemm(klaff) * (1 - sm(7, 11, bd)) : 0; U.uT.value = t; U.uA.value += (ziel - U.uA.value) * Math.min(1, dt * 18); m.visible = !!best && U.uA.value > 0.01;
    if (m.visible) { const s = best.schau, g = best.g; m.position.copy(g.position).setY(g.position.y + s.rand); m.rotation.copy(g.rotation); m.scale.set(s.bx * 1.17, 0.30, s.vorn); U.uF.value.set(best.locked ? 0xff3018 : 0xffbe50); }
  }
  // nach dem letzten neu(): ferne Truhen gemeinsam zeichnen
  sammle(ferne) { if (this.T.length) this.ferne = new Truhenferne(this.szene, this.T, ferne); }
  weg() { this.ferne?.weg(); this.ferne = null; for (const a of this.auftritte) a.weg(); this.spalt.removeFromParent(); this.spalt.material.dispose(); this.T.length = 0; }
}
