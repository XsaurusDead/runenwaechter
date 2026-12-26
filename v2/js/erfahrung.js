// Erfahrung im Run: gemeinsamer Topf der Gruppe, eigene Punkte und eigener Baum. Dazu das Bild: goldene Funken fliegen vom besiegten Gegner zum Spieler, eine schmale Leiste erscheint kurz, beim Aufstieg steigt eine Lichtsäule auf.
import * as THREE from 'three';
import * as art from '../../sternensiegel/atelier.js';
import { CanvasPanel } from './ui.js';
import { SK, setzeBaum, summe, stand, ausgegeben, kannLernen, NACH_ID, fuerNetz, ausNetz } from './faehigkeiten.js';
import { Skilltree, BAUMMASS } from './skilltree.js';
import { sfx } from './audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), MAXF = 96;

// Funken: fliegen erst vom Fundort weg, dann in einem Bogen zur Brust des Spielers
class Funken {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = MAXF;
    this.A = g.a = new THREE.InstancedBufferAttribute(new Float32Array(MAXF * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.A); this.B = new THREE.InstancedBufferAttribute(new Float32Array(MAXF * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aW', this.B);
    this.U = { uT: { value: 0 }, uZ: { value: V() } };
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'Erfahrungsfunken', uniforms: this.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
      vertexShader: `attribute vec4 aP, aW; uniform float uT; uniform vec3 uZ; varying vec2 vU; varying float vA; void main() { vU = position.xy; float t = (uT - aP.w) / aW.w, k = smoothstep(0.22, 1.0, t), a = min(1.0, t / 0.22); vec3 weg = aP.xyz + aW.xyz * (1.0 - (1.0 - a) * (1.0 - a)), p = mix(weg, uZ, k * k) + aW.xyz * 0.5 * sin(k * 3.14159) + vec3(0.0, 0.25 * sin(k * 3.14159), 0.0); vA = step(0.0, t) * step(t, 1.0) * smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.9, t);
  vec4 q = viewMatrix * vec4(p, 1.0); q.xy += position.xy * (0.055 - 0.03 * k) * step(0.001, vA) * (0.8 + 0.3 * sin(uT * 22.0 + aP.w * 90.0 + aW.x * 40.0)); gl_Position = projectionMatrix * q; }`,
      fragmentShader: `varying vec2 vU; varying float vA; void main() { float r = length(vU), h = max(0.0, 1.0 - r), s = max(0.0, 1.0 - abs(vU.x * vU.y) * 16.0) * h; gl_FragColor = vec4((vec3(1.0, 0.66, 0.20) * h * h + vec3(1.0, 0.93, 0.7) * (smoothstep(0.30, 0.0, r) + 0.45 * s * s)) * vA, 1.0);
  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.0), vec3(2.2));
  #include <colorspace_fragment>
}` })); m.frustumCulled = false; m.visible = false; m.raycast = () => {}; m.renderOrder = 14; m.matrixAutoUpdate = false; scene.add(m); this.n = 0; this.ende = 0; this.t = 0;
  }
  los(p, anzahl) { for (let i = 0; i < anzahl; i++) { const k = this.n++ % MAXF, a = Math.random() * 6.28, r = 0.5 + Math.random() * 0.7, d = 0.75 + Math.random() * 0.5; this.A.setXYZW(k, p[0], p[1], p[2], this.t + i * 0.018); this.B.setXYZW(k, Math.cos(a) * r, 0.5 + Math.random() * 0.8, Math.sin(a) * r, d); this.ende = Math.max(this.ende, this.t + i * 0.018 + d); } this.A.needsUpdate = this.B.needsUpdate = true; }
  update(dt, ziel) { if (!(this.mesh.visible = this.t < this.ende)) { this.t = this.ende = 0; return; } this.t += dt; this.U.uT.value = this.t; this.U.uZ.value.copy(ziel); }
}

// Aufstieg: Säule aus steigenden Lichtfäden mit Runenring am Boden, um den Spieler und jeden Mitspieler
class Saeule {
  constructor(scene) {
    const P = [], U = [], I = [], seg = 40, T = Math.PI * 2; for (let j = 0; j < 2; j++) for (let i = 0; i <= seg; i++) { const a = i / seg * T; P.push(Math.cos(a), j, Math.sin(a)); U.push(i / seg, j); } for (let i = 0; i < seg; i++) I.push(i, i + seg + 1, i + 1, i + 1, i + seg + 1, i + seg + 2);
    const n = P.length / 3; for (let j = 0; j < 2; j++) for (let i = 0; i <= seg; i++) { const a = i / seg * T, r = j ? 1.45 : 0.55; P.push(Math.cos(a) * r, 0.012, Math.sin(a) * r); U.push(i / seg, 2 + j); } for (let i = 0; i < seg; i++) I.push(n + i, n + i + 1, n + i + seg + 1, n + i + 1, n + i + seg + 2, n + i + seg + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    this.U = { uK: { value: 0 } }; const m = this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ name: 'Aufstieg', uniforms: this.U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
      vertexShader: 'uniform float uK; varying vec2 vU; void main() { vU = uv; vec3 p = position; if (uv.y < 1.5) { p.xz *= 0.95 + 0.35 * uK; p.y *= 2.6 * smoothstep(0.0, 0.35, uK); } else p.xz *= 0.4 + 1.3 * smoothstep(0.0, 0.6, uK); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }',
      fragmentShader: `uniform float uK; varying vec2 vU; float h(float n) { return fract(sin(n * 91.7) * 43758.5); }
void main() { float aus = smoothstep(1.0, 0.55, uK) * smoothstep(0.0, 0.08, uK); vec3 gold = vec3(1.0, 0.68, 0.22); if (vU.y < 1.5) { float s = vU.x * 110.0, i = floor(s), f = abs(fract(s) - 0.5), a = h(i), y = fract(vU.y * (0.7 + 0.5 * a) - uK * (2.2 + 2.0 * h(i + 7.0)) + a * 5.0), faden = step(0.55, a) * smoothstep(0.26, 0.02, f) * smoothstep(0.0, 0.12, y) * smoothstep(0.75, 0.1, y); float k = (faden * 0.62 + 0.05) * smoothstep(0.92, 0.10, vU.y) * smoothstep(0.0, 0.05, vU.y); gl_FragColor = vec4(mix(gold, vec3(1.0, 0.95, 0.8), faden * 0.5) * k * aus, 1.0); }
  else { float r = vU.y - 2.0, w = vU.x * 24.0, z = abs(fract(w) - 0.5), ring = smoothstep(0.05, 0.0, abs(r - 0.88)) + smoothstep(0.03, 0.0, abs(r - 0.55)) + step(h(floor(w) + 3.0), 0.7) * smoothstep(0.10, 0.04, abs(z - 0.2 * h(floor(w)))) * smoothstep(0.10, 0.06, abs(r - 0.71)); gl_FragColor = vec4(gold * (ring * 1.3 + 0.35 * smoothstep(1.0, 0.0, r)) * aus, 1.0); }
  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.0), vec3(2.2));
  #include <colorspace_fragment>
}` }), 4); m.frustumCulled = false; m.visible = false; m.raycast = () => {}; m.renderOrder = 13; scene.add(m); this.t = 9; this.M = new THREE.Matrix4();
  }
  los() { this.t = 0; }
  update(dt, orte) { this.t += dt; const m = this.mesh; if (!(m.visible = this.t < 1.9)) return; this.U.uK.value = this.t / 1.9; m.count = Math.min(4, orte.length); for (let i = 0; i < m.count; i++) m.setMatrixAt(i, this.M.makeTranslation(orte[i].x, orte[i].y, orte[i].z)); m.instanceMatrix.needsUpdate = true; }
}

export class Erfahrung {
  // c: { scene, rig, camera, LP, me, texts, announce, online(), melde(sk), state(), boden() }
  constructor(c) {
    this.c = c; this.xp = 0; this.stufe = 1; this.baum = {}; this.kampf = this.leereWerte(); this.gezeigt = 0; this.barT = 0;
    this.funken = new Funken(c.scene); this.saeule = new Saeule(c.scene); this.bar = new CanvasPanel(640, 84, 0.42, { onTop: true }); this.bar.mesh.visible = false; this.bar.mesh.renderOrder = 2090; c.scene.add(this.bar.mesh);
    this.tree = new Skilltree(c.scene, { baum: () => this.baum, frei: () => this.frei, xp: () => this.xp, lerne: (k) => this.lerne(k), rig: c.rig, vr: () => c.rig.mode === 'vr', imRun: () => c.state() !== 'hub' });
    this.Z = { p: V(), q: new THREE.Quaternion() }; this.brust = V(); this.anwenden();
  }
  leereWerte() { return { rausch: 0, rauschT: 0, rache: 0, weich: 0, haut: 0, schild: 0, welle: 0, luft: 0, phoenix: true, zahl: 0 }; }
  get frei() { return this.c.state() === 'hub' ? 0 : Math.max(0, this.stufe - ausgegeben(this.baum)); }
  // Neuer Run: alles auf Anfang. Neue Ebene im selben Run: nur die Zähler der Ebene
  neu() { this.xp = 0; this.stufe = 1; this.baum = {}; this.kampf = this.leereWerte(); this.gezeigt = 0; this.barT = 0; this.anwenden(); }
  ebene() { this.kampf = this.leereWerte(); this.gemeldet = false; }
  lade(s) { if (!s) return; this.xp = +s.xp || 0; this.stufe = stand(this.xp).stufe; this.baum = {}; for (const id in s.baum || {}) if (NACH_ID[id]) this.baum[id] = Math.max(0, Math.min(NACH_ID[id].max, s.baum[id] | 0)); this.gezeigt = this.xp; this.anwenden(); }
  sichern() { return { xp: this.xp, baum: { ...this.baum } }; }

  lerne(k) { if (!kannLernen(this.baum, k, this.frei)) return false; this.baum[k.id] = (this.baum[k.id] || 0) + 1; this.anwenden(); return true; }
  // Summe aller Punkte in die eigenen Werte. Mehr Höchstwert füllt sich sofort um den Zuwachs
  anwenden() {
    setzeBaum(this.baum); const L = this.c.LP, setz = (k, max, neu) => { const d = neu - L[max]; L[max] = neu; if (d > 0 && L.alive) L[k] = Math.min(neu, L[k] + d); else L[k] = Math.min(L[k], neu); };
    setz('hp', 'maxHp', Math.round((100 + SK.hp) * (1 + SK.hpP))); setz('mana', 'maxMana', 100 + SK.mana); setz('stamina', 'maxStamina', 100 + SK.aus); this.c.me.sk = ausNetz(fuerNetz(SK)); this.c.melde(fuerNetz(SK));
  }

  // Meldung aus der Simulation: v gewonnen, s Summe der Gruppe, p Ort
  dazu(ev) {
    const alt = this.stufe; this.xp = Math.max(this.xp, ev.s); this.stufe = stand(this.xp).stufe; if (ev.p) this.funken.los(ev.p, Math.min(22, 4 + Math.round(Math.sqrt(ev.v) * 1.2))); this.barT = 2.6; this.barNeu = true;
    if (this.stufe > alt) { if (!this.tree.open) this.saeule.los(); sfx('levelUp'); this.c.rig.pulse('left', 0.8, 220); this.c.rig.pulse('right', 0.8, 220); const n = this.frei; if (!this.tree.open) this.c.announce([{ t: `Stufe ${this.stufe}`, c: '#ffd24a' }, { t: `${n === 1 ? '1 Fähigkeitspunkt' : n + ' Fähigkeitspunkte'} · ${this.c.rig.mode === 'vr' ? 'Y links öffnet' : 'Tab öffnet'} den Skilltree`, c: '#fff1cc' }], 3); this.barT = 3.6; }
    this.tree.aktuell(); this.tree.schild();
  }
  // Schnappschuss des Hosts: gleicht nur ab (wer später dazukommt, hat sofort denselben Stand)
  gleich(xp) { if (!(xp > this.xp)) return; this.xp = xp; this.stufe = stand(xp).stufe; this.gezeigt = xp; this.tree.aktuell(); this.tree.schild(); }

  // ---- Kampf: alles, was nur der Spieler selbst weiß
  erlitten(ev) {   // Schaden nach allen Schutzwirkungen, 0 = abgefangen
    const L = this.c.LP, K = this.kampf; let a = ev.a; if (ev.fog) return a * (1 - SK.nebel);
    if (SK.schild && K.schild <= 0 && a >= 4) { K.schild = SK.schild; this.blase = 0.6; sfx('glas'); return 0; }
    a *= (1 - SK.schutz) * (1 - (ev.m ? SK.nahS : SK.fernS)); if (SK.letzte && L.hp < L.maxHp * 0.3) a *= 1 - SK.letzte; if (K.haut > 0) a *= 1 - SK.haut; if (this.sprint) a *= 1 - SK.sprintD; if (this.c.me.flug) a *= 1 - SK.luftS; else if (K.luft > 0) a *= 1 - SK.luftA;
    if (SK.rache) K.rache = 4; return Math.max(1, a);
  }
  phoenix() { const L = this.c.LP, K = this.kampf; if (!SK.rette || !K.phoenix) return false; K.phoenix = false; L.hp = Math.round(L.maxHp * 0.5); L.invuln = 2.5; this.saeule.los(); return true; }
  gewichen() { const L = this.c.LP; if (!SK.weich) return; L.stamina = Math.min(L.maxStamina, L.stamina + 25); this.kampf.weich = 5; }
  sieg() { const L = this.c.LP, K = this.kampf; if (!L.alive) return; if (SK.killHp) L.hp = Math.min(L.maxHp, L.hp + SK.killHp); if (SK.killMana) L.mana = Math.min(L.maxMana, L.mana + SK.killMana); if (SK.rausch) { K.rausch = Math.min(5, K.rausch + 1); K.rauschT = 8; } if (SK.echo && Math.random() < SK.echo) { for (const k in this.c.cds()) this.c.cds()[k] = 0; this.c.hinweis('Alle Zauber bereit!', '#9fe8ff'); sfx('rune'); } }
  // Zuschlag auf den Schaden eines Zaubers, geht mit dem Zauber zum Host
  zuschlag() { const L = this.c.LP, K = this.kampf; let k = 0; if (L.hp > L.maxHp * 0.8) k += SK.voll; if (L.hp < L.maxHp * 0.4) k += SK.wut; if (L.mana > L.maxMana * 0.8) k += SK.ueber; if (K.rache > 0) k += SK.rache; if (K.rauschT > 0) k += SK.rausch * K.rausch; if (K.weich > 0) k += SK.weich; if (this.c.me.flug) k += SK.luftD; if (SK.ladung && ++K.zahl % 5 === 0) { k += SK.ladung; this.c.hinweis('Überladen!', '#9fd0ff'); } return Math.round(k * 100) / 100; }

  oeffne() { if (this.tree.open) { this.tree.verberge(); sfx('draw'); } else this.tree.zeige(); }
  zu(sofort) { this.tree.verberge(sofort); }
  get offen() { return this.tree.open; }

  // Lage des Baums: über der linken Hand, dem Kopf zugewandt; im Browser fest vor der Kamera
  lage() {
    const { rig, camera } = this.c, h = camera.getWorldPosition(this.K ||= V()), Z = this.Z, M = this.M ||= new THREE.Matrix4(), d = this.D ||= V();
    if (rig.mode === 'vr') { d.set(h.x - rig.leftPos.x, 0, h.z - rig.leftPos.z); const l = d.length() || 1; d.divideScalar(l); Z.p.copy(rig.leftPos); Z.p.y += BAUMMASS.unten + 0.05; const fehlt = 0.60 - l; if (fehlt > 0) Z.p.addScaledVector(d, -fehlt); }
    else { camera.getWorldDirection(d); Z.p.copy(h).addScaledVector(d, 0.86); this.O ||= V(); Z.p.addScaledVector(this.O.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(this.Q ||= new THREE.Quaternion())), 0.055); }
    M.lookAt(h, Z.p, UP); Z.q.setFromRotationMatrix(M); return Z;
  }
  update(dt, orte) {
    const K = this.kampf, h = this.c.rig.headPos(), s = this.c.state(); for (const k of ['rauschT', 'rache', 'weich', 'haut', 'schild', 'welle', 'luft']) if (K[k] > 0) K[k] -= dt; if (K.rauschT <= 0) K.rausch = 0; this.blase = Math.max(0, (this.blase || 0) - dt);
    this.brust.set(h.x, h.y - 0.42, h.z); this.funken.update(dt, this.brust); this.saeule.update(dt, orte);
    if (this.tree.open && (s === 'menu' || s === 'end')) this.zu(true); if (this.tree.da && this.tree.G.visible) this.tree.update(dt, this.lage());
    // Leiste: erscheint nur kurz nach neuer Erfahrung, unten im Blick
    const b = this.bar.mesh; if (this.barT > 0 && s === 'play') { this.barT -= dt; const vor = this.gezeigt; this.gezeigt += (this.xp - this.gezeigt) * Math.min(1, dt * 5); if (this.xp - this.gezeigt < 0.4) this.gezeigt = this.xp; if (this.barNeu || Math.abs(this.gezeigt - vor) > 0.02) { this.barNeu = false; this.maleLeiste(); }
      const vr = this.c.rig.mode === 'vr', d = (this.L ||= V()).set(0, vr ? -0.40 : -0.36, -1.05).applyMatrix4(this.c.camera.matrixWorld); if (!b.visible) b.position.copy(d); b.visible = true; b.position.lerp(d, vr ? 1 - Math.exp(-dt * 9) : 1); b.lookAt(h); b.material.opacity = Math.min(1, this.barT / 0.45); } else if (b.visible) { b.visible = false; this.gezeigt = this.xp; }
  }
  maleLeiste() {
    const st = stand(this.gezeigt), k = Math.min(1, st.hat / st.braucht); this.bar.draw((g, W, H) => { const x = 74, w = W - 148, y = H / 2; g.fillStyle = 'rgba(6,10,24,0.72)'; g.strokeStyle = '#b98f55'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x, y - 11, w, 22, 11); g.fill(); g.stroke();
      if (k > 0.02) { const f = g.createLinearGradient(x, 0, x + w, 0); f.addColorStop(0, '#c67a22'); f.addColorStop(1, '#fff0b0'); g.fillStyle = f; g.beginPath(); g.roundRect(x + 3, y - 8, (w - 6) * k, 16, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.roundRect(x + 6, y - 6, Math.max(2, (w - 12) * k), 4, 2); g.fill(); }
      for (const [q, n, c] of [[40, st.stufe, '#ffe2a0'], [W - 40, st.stufe + 1, '#aebfd2']]) { g.fillStyle = 'rgba(6,10,24,0.82)'; g.beginPath(); g.arc(q, y, 29, 0, 7); g.fill(); g.strokeStyle = c; g.lineWidth = 3; g.stroke(); art.label(g, n, q, y + 2, n > 9 ? 28 : 32, c, 'center', 60, true, true); } });
  }
}
export { SK, summe };
