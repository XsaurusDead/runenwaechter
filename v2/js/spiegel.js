// Echte Spiegel im Schloss (Schlafzimmer, Ankleidespiegel der Schneiderei): Der Raum und die eigene Figur werden an der Spiegelebene umgeklappt und noch einmal gezeichnet.
// Alles dahinter liegt flach gedrückt in anderthalb Zentimetern Tiefe vor dem Glas, was außerhalb des Rahmens läge, wird verworfen. Kein Zwischenbild, scharf für beide Augen, gezeichnet nur im selben Raum.
import * as THREE from 'three';
import { MageFigure } from './mages.js';
import { Mitstab } from './mitstab.js';
import { makeCharm } from './wizard.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), kurz = (w) => Math.atan2(Math.sin(w), Math.cos(w));
const U = { uSpiegel: { value: new THREE.Matrix4() }, uForm: { value: new THREE.Vector4(0.8, 0.25, 2.85, 2.85) } };   // halbe Breite, unten, Kämpfer, Spitze
const KOPF = 'uniform mat4 uSpiegel; varying vec4 vSp;\n', TIEFE = '9.0';
// Lage der Ecke aus gl_Position zurückgerechnet: gilt für jeden Shader (Figuren, Flammen, Lichthöfe, Räume)
const ECKE = `
  { float zS = -gl_Position.w; vec3 vS = vec3((gl_Position.x - projectionMatrix[2][0] * zS) / projectionMatrix[0][0], (gl_Position.y - projectionMatrix[2][1] * zS) / projectionMatrix[1][1], zS); mat3 dS = transpose(mat3(viewMatrix));
    vec3 pS = (uSpiegel * vec4(dS * (vS - viewMatrix[3].xyz), 1.0)).xyz, eS = (uSpiegel * vec4(-(dS * viewMatrix[3].xyz), 1.0)).xyz; eS.z = max(eS.z, 0.01);
    vSp = vec4(pS.xy * eS.z - eS.xy * pS.z, eS.z - pS.z, pS.z);
    float kS = 0.7 * 0.02 / (eS.z + 0.02) * (eS.z + ${TIEFE}) / ${TIEFE}; gl_Position.z -= projectionMatrix[3][2] * (1.0 - kS) * pS.z / eS.z; }
`;
const BILD = `
  { vec2 qS = vSp.xy / max(vSp.z, 1e-4); float bS = uForm.x; if (qS.y > uForm.z && uForm.w > uForm.z + 0.01) { float hS = uForm.w - uForm.z, rS = (bS * bS + hS * hS) / (2.0 * bS), yS = qS.y - uForm.z; bS = sqrt(max(0.0, rS * rS - yS * yS)) - (rS - bS); }
    if (vSp.w > -0.004 || vSp.z <= 0.0 || abs(qS.x) > bS || qS.y < uForm.y || qS.y > uForm.w) discard; }
`;
const STOFFE = new WeakMap(); let nr = 1e7;
// Spiegelfassung eines Stoffs: erbt alles vom Original (auch spätere Änderungen und Werte), nur der Shader bekommt Rahmen und Tiefe dazu
function spiegelstoff(mat) {
  let m = STOFFE.get(mat); if (m) return m; m = Object.create(mat); STOFFE.set(mat, m); const vor = mat.onBeforeCompile;
  Object.defineProperty(m, 'id', { value: nr++ }); m.uuid = mat.uuid + 's'; m.version = mat.version;
  m.onBeforeCompile = function (s, r) {
    vor.call(mat, s, r); s.uniforms.uSpiegel = U.uSpiegel; s.uniforms.uForm = U.uForm; const v = s.vertexShader, e = v.lastIndexOf('}'); s.vertexShader = (/uniform mat4 uSpiegel/.test(v) ? '' : KOPF) + v.slice(0, e) + ECKE + v.slice(e);
    s.fragmentShader = 'uniform vec4 uForm; varying vec4 vSp;\n' + s.fragmentShader.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, (a) => a + BILD);
  };
  m.customProgramCacheKey = () => mat.customProgramCacheKey() + '|spiegel'; return m;
}

const KLAPP = new THREE.Matrix4().makeScale(1, 1, -1);
class Zwilling {
  constructor(src, spiegel, fest, grob) {
    const haut = src.isSkinnedMesh, mat = Array.isArray(src.material) ? src.material.map(spiegelstoff) : spiegelstoff(src.material), o = haut ? new THREE.SkinnedMesh(src.geometry, mat) : src.isPoints ? new THREE.Points(src.geometry, mat) : src.isSprite ? new THREE.Sprite(mat) : new THREE.Mesh(src.geometry, mat);
    if (haut) { o.skeleton = src.skeleton; o.bindMatrix = src.bindMatrix; o.bindMode = 'detached'; }   // die Knochen stehen schon in Weltlage
    o.name = 'Spiegelbild'; o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; o.frustumCulled = false; o.renderOrder = src.renderOrder; o.raycast = () => {}; this.o = o; this.src = src; this.fest = fest; const Z = src.userData.zellen; let vorher = null;
    if (Z) {   // Weltnetz in Zellen: eigene Abschnitte (alle Zellen, gröbere Stufe), der Zeichenbereich des Netzes gehört dem Original
      const von = Z.von[grob], zahl = Z.zahl[grob], K = Object.keys(von).map(Number).filter(c => zahl[c]).sort((a, b) => von[a] - von[b]), ab = [], anzahl = []; let ende = -1; for (const c of K) { if (von[c] === ende) anzahl[anzahl.length - 1] += zahl[c]; else { ab.push(von[c] * Z.byte); anzahl.push(zahl[c]); } ende = von[c] + zahl[c]; }
      o.userData.zellen = { n: ab.length, ab: Int32Array.from(ab), anzahl: Int32Array.from(anzahl), typ: Z.typ, byte: Z.byte }; const rest = src.onAfterRender;
      o.onBeforeRender = () => { const g = src.geometry; vorher = [g.drawRange.start, g.drawRange.count]; g.setDrawRange(ab[0] / Z.byte, anzahl[0]); }; o.onAfterRender = (r) => { rest.call(o, r); src.geometry.setDrawRange(...vorher); };
    }
    this.lege(spiegel);
  }
  lege(R) { const o = this.o; if (this.fest) o.matrixWorld.copy(R); else if (this.src.isSkinnedMesh) o.matrixWorld.multiplyMatrices(R, o.bindMatrix); else o.matrixWorld.multiplyMatrices(R, this.src.matrixWorld); o.matrix.copy(o.matrixWorld); }
}

// Das eigene Ebenbild: dieselbe Figur, die Mitspieler sehen, in der echten Haltung des Spielers. Sie steht unsichtbar im Raum, nur der Spiegel zeichnet sie
class Ebenbild {
  constructor(group, leicht) { this.g = new THREE.Group(); this.g.name = 'ebenbild'; this.g.visible = false; group.add(this.g); this.fig = new MageFigure(0.9); this.fig.echt = true; this.fig.root.rotation.order = 'YXZ'; this.g.add(this.fig.root); this.stab = new Mitstab(this.g, leicht); this.fig.stab = this.stab; this.yaw = null; this.dreh = 0; this.x = this.z = 0; this.v = 0; this.look = ''; this.w = 0; }
  setze(look) { const k = look.file + look.stab + look.anh; if (k === this.look) return; this.look = k; this.fig.set(look.file); this.stab.setze(look, makeCharm); }
  // p: Haltung wie im Netz (siehe myPose in main.js), boden: Fußhöhe
  update(dt, t, p, boden, cam) {
    const f = this.fig, x = p[1], y = p[2], z = p[3], yaw = p[4], bits = p[21] || 0, vr = !!p[20], gx = x - this.x, gz = z - this.z, sprung = Math.hypot(gx, gz) > 1.5 || this.yaw == null; dt = Math.max(dt, 1e-3); this.x = x; this.z = z; if (sprung) { this.yaw = yaw; this.dreh = 0; }
    const v = sprung ? 0 : Math.hypot(gx, gz) / dt; this.v += (v - this.v) * Math.min(1, dt * 9); this.lauf = this.v > (this.lauf ? 0.25 : 0.55); let seit = 0, rueck = false; if (this.lauf) { seit = kurz(Math.atan2(gx, gz) - yaw); rueck = Math.abs(seit) > 1.75; if (rueck) seit = kurz(seit + Math.PI); seit = THREE.MathUtils.clamp(seit * 0.5, -0.6, 0.6); }
    const dw = kurz(yaw + seit - this.yaw); if (Math.abs(dw) > 0.75 || this.lauf) this.wendet = true; else if (Math.abs(dw) < 0.06) this.wendet = false; this.dreh += ((this.wendet ? dw * 6.5 : 0) - this.dreh) * Math.min(1, dt * 10); this.yaw += this.dreh * dt;
    f.root.position.set(x, boden, z); f.root.rotation.set(0, this.yaw, 0); f.tempo = THREE.MathUtils.clamp(this.v / 2.7, 0.55, 1.9) * (rueck ? -1 : 1); f.update(dt, this.lauf); f.air(p[14] || 0, dt); if (!f.model) return;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), raum = (o, a, b, d) => o.set(a * c - d * s, b, a * s + d * c), H = this.h ||= [V(), V(), V(), V(), V()];
    f.limbs(dt, { yawRel: THREE.MathUtils.clamp(kurz(yaw - this.yaw), -1.3, 1.3), pitch: p[16] || 0, r: bits & 4 ? raum(H[0], p[5] - x, p[6] - y, p[7] - z) : null, l: vr && bits & 8 ? raum(H[1], p[17] - x, p[18] - y, p[19] - z) : null, ziel: raum(H[2], p[29] || 0, p[30] || 0, p[31] ?? 1), daumen: raum(H[3], p[32] || 0, p[33] ?? 1, p[34] || 0), zeichnet: p[38] ? 1 : 0, haelt: false, frei: this.stab.fertig });
    if ((p[38] || 0) !== this.st || p[11] !== this.w) { this.stab.dazu(performance.now(), p[38] | 0, p[39] | 0, p[11]); this.st = p[38] || 0; this.w = p[11]; } this.stab.schalte(performance.now(), yaw);
    this.stab.update(dt, t, f.arme, H[4].set(p[35] || 0, p[36] ?? 1, p[37] || 0).normalize(), f.root.position, 2); f.schau(dt, cam, true); this.g.updateMatrixWorld(true);
  }
}

// liste: [{ raum, m: Lage der Glasfläche (Mitte unten, +z zeigt in den Raum), form: [halbe Breite, unten, Kämpfer, Spitze] }]
// quellen(raum): weitere Wurzeln, die sich spiegeln (Türen, Mitspieler, Händler)
export function macheSpiegel(liste, { group, raeume, quellen = () => [], leicht = false }) {
  const S = liste.map(q => { const inv = q.m.clone().invert(), R = q.m.clone().multiply(KLAPP).multiply(inv); return { ...q, inv, R, mitte: V(0, (q.form[1] + q.form[3]) / 2, 0).applyMatrix4(q.m), feste: null, beweglich: new Map() }; });
  const buehne = new THREE.Group(); buehne.name = 'spiegelwelt'; buehne.visible = false; group.add(buehne); let aktiv = null, pruef = 0;
  // Hintergrund, falls eine Sichtlinie den Raum verlässt, und der feine Schimmer auf dem Glas
  const grund = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ fog: false, uniforms: { uForm: U.uForm }, vertexShader: 'varying vec3 vP; uniform vec4 uForm; void main(){ vP = vec3(position.x * 2.0 * uForm.x, uForm.y + uv.y * (uForm.w - uForm.y), 0.0); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(vP, 1.0); }',
    fragmentShader: 'varying vec3 vP; uniform vec4 uForm; void main(){ float bS = uForm.x; if (vP.y > uForm.z && uForm.w > uForm.z + 0.01) { float h = uForm.w - uForm.z, r = (bS * bS + h * h) / (2.0 * bS), y = vP.y - uForm.z; bS = sqrt(max(0.0, r * r - y * y)) - (r - bS); } if (abs(vP.x) > bS) discard; gl_FragColor = vec4(mix(vec3(0.035, 0.030, 0.045), vec3(0.07, 0.085, 0.15), (vP.y - uForm.y) / (uForm.w - uForm.y)), 1.0);\n#include <colorspace_fragment>\n}' }));
  const glas = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, uForm: U.uForm }, vertexShader: 'varying vec3 vP, vE; uniform vec4 uForm; void main(){ vec3 p = vec3(position.x * 2.0 * uForm.x, uForm.y + uv.y * (uForm.w - uForm.y), 0.002); vP = p; vec4 w = modelMatrix * vec4(p, 1.0); vE = inverse(mat3(modelMatrix)) * (-(transpose(mat3(viewMatrix)) * viewMatrix[3].xyz) - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 vP, vE; uniform float t; uniform vec4 uForm; void main(){ float bS = uForm.x; if (vP.y > uForm.z && uForm.w > uForm.z + 0.01) { float h = uForm.w - uForm.z, r = (bS * bS + h * h) / (2.0 * bS), y = vP.y - uForm.z; bS = sqrt(max(0.0, r * r - y * y)) - (r - bS); } if (abs(vP.x) > bS) discard; vec3 e = normalize(vE); float f = pow(1.0 - clamp(e.z, 0.0, 1.0), 4.0), s = vP.x * 0.8 + vP.y * 0.45 + e.x * 1.1 - 0.9; float streif = exp(-s * s * 26.0) * 0.55 + exp(-(s - 0.24) * (s - 0.24) * 160.0) * 0.4; float d = min(bS - abs(vP.x), min(vP.y - uForm.y, uForm.w - vP.y)), funkel = smoothstep(0.985, 1.0, sin(vP.y * 41.0 + t * 0.6) * sin(vP.x * 37.0 - t * 0.43)); gl_FragColor = vec4(vec3(0.62, 0.78, 1.0) * (0.014 + f * 0.25 + streif * 0.035 + exp(-d * 26.0) * 0.07 + funkel * 0.10), 1.0); }' }));
  for (const m of [grund, glas]) { m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.frustumCulled = false; m.raycast = () => {}; buehne.add(m); } glas.renderOrder = 30;
  const ich = new Ebenbild(group, leicht), GM = new THREE.Matrix4(), O = V(), D = V();
  const feste = (s) => { const L = []; raeume[s.raum].g.traverse(o => { if ((o.isMesh || o.isPoints) && (o.visible || o.userData.zellen) && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isSprite && !/scheiben|Zauberbild/.test(o.name) && !o.userData.ohneSpiegel) L.push(new Zwilling(o, s.R, !!o.userData.zellen || o.matrixWorld.equals(EINS), leicht ? 2 : 1)); }); return L; };
  const dazu = (s, wurzeln, alle = false) => {   // bewegliche Zwillinge abgleichen: neue anlegen, verschwundene entfernen
    const da = new Set(); for (const w of wurzeln) { if (!w) continue; const geh = (o, wurzel) => { if (!wurzel && !o.visible && !alle) return; if ((o.isMesh || o.isPoints || o.isSprite) && !o.isInstancedMesh && !o.userData.ohneSpiegel && o.material && (o.material.visible ?? true)) { da.add(o); if (!s.beweglich.has(o)) { const z = new Zwilling(o, s.R, false, 1); s.beweglich.set(o, z); buehne.add(z.o); const vor = z.o.onBeforeRender; z.o.onBeforeRender = (...a) => { z.lege(s.R); vor?.apply?.(z.o, a); }; } } for (const c of o.children) geh(c, false); }; geh(w, true); }
    for (const [o, z] of s.beweglich) if (!da.has(o)) { buehne.remove(z.o); s.beweglich.delete(o); }
  };
  const schalte = (s) => { if (aktiv === s) return; if (aktiv) { for (const z of aktiv.feste) buehne.remove(z.o); for (const z of aktiv.beweglich.values()) buehne.remove(z.o); aktiv.beweglich.clear(); } aktiv = s; buehne.visible = !!s; pruef = 0; if (!s) { ich.yaw = null; return; }
    s.feste ||= feste(s); for (const z of s.feste) buehne.add(z.o); U.uSpiegel.value.copy(s.inv); U.uForm.value.set(...s.form); grund.matrixWorld.copy(s.m).multiply(GM.makeTranslation(0, 0, -0.0155)); glas.matrixWorld.copy(s.m); };
  return {
    liste: S, ich, buehne, get aktiv() { return aktiv; }, haltung: null, look: null,
    // im Voraus für alle Räume bauen (Vorwärmen der Shader), danach wieder abbauen
    async probe(fn, mehr = []) { for (let i = 0; i < 240 && !ich.fig.model; i++) await new Promise(r => setTimeout(r, 25)); const s = S[0]; this.probt = true; schalte(s); buehne.visible = true; dazu(s, [ich.fig.root, ich.stab.g, ich.stab.bahn, ...quellen(s.raum), ...mehr], true); try { return await fn(buehne); } finally { this.probt = false; schalte(null); } },
    update(dt, t, cam, sicht, fx, raum, blick) {
      if (this.probt) return;
      let s = null; for (const q of S) if (q.raum === raum) { O.copy(cam).applyMatrix4(q.inv); D.subVectors(q.mitte, cam); const d = D.length(); if (O.z > 0.02 && d < 7 && (d < 1.6 || D.dot(blick) / d > 0.15)) s = q; } schalte(s); if (!s) return; glas.material.uniforms.t.value = t;
      if (this.look) ich.setze(this.look()); const p = this.haltung?.(); if (p) ich.update(dt, t, p, this.boden ? this.boden(p[1], p[3], p[2]) : raeume[s.raum].r.y, O.copy(cam).applyMatrix4(s.R));
      if ((pruef -= dt) <= 0) { pruef = 0.25; dazu(s, [p ? ich.fig.root : null, p ? ich.stab.g : null, p ? ich.stab.bahn : null, ...quellen(s.raum)]); }
    },
  };
}
const EINS = new THREE.Matrix4();
