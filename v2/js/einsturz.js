// Wenn etwas zusammenbricht: morsche Bohlen über dem Schacht, die durchhängen, zersplittern und in die Tiefe fallen, die Lore, die aus dem Gleis springt und Räder und Erz verliert, der Luftzug des Pendelbeils (Ebene 3)
// und die Sternenplatte im Sonnentempel, durch deren Fugen Glut bricht, bevor sie einstürzt (Ebene 4). Nur Bild und Klang: ausgelöst wird in der Simulation.
import * as THREE from 'three';
import { instantiate } from './assets.js';
import { lese, einzeln, kasten, splittere, Truemmer } from './bruch.js';
import { schwarm, DUNST, DUNSTBILD } from './fallen.js';
import { V, klemm, sm, zz, pm, still, RUNENSCHRIFT } from './tore.js';
import { GLUT } from './ziele.js';

const PI = Math.PI, Y = V(0, 1, 0), _p = V(), _v = V(), _w = V(), _n = V(), _m = new THREE.Matrix4(), _i = new THREE.Matrix4(), _q = new THREE.Quaternion();
// Trümmer in einem Schacht: Der Boden hängt davon ab, ob das Stück schon unter der Kante ist (jetzt = Stück, das gerade gerechnet wird)
class Schacht extends Truemmer { schritt(k, h) { this.jetzt = k; return super.schritt(k, h); } }
// Staubwolken zum Wiederverwenden
function staub(parent, anzahl, n, farbe, hell, o = {}) {
  const L = Array.from({ length: anzahl }, () => { const U = { uA: { value: 9 }, uDauer: { value: o.dauer ?? 0.3 }, uV: { value: o.v ?? 0.5 }, uR: { value: o.r ?? 0.8 }, uH: { value: hell }, uD: { value: o.dicht ?? 0.6 }, uC: { value: new THREE.Color().setRGB(...farbe, THREE.LinearSRGBColorSpace) } }, m = schwarm(n, 'Dunst', U, DUNST, DUNSTBILD, 5); parent.add(m); return { m, U }; }); let i = 0;
  return { los(x, y, z, r, v, dauer) { const q = L[i++ % L.length]; q.m.position.set(x, y, z); if (r != null) q.U.uR.value = r; if (v != null) q.U.uV.value = v; if (dauer != null) q.U.uDauer.value = dauer; q.U.uA.value = 0; q.m.visible = true; return q; }, zu() { for (const q of L) q.m.visible = false; }, update(dt) { for (const q of L) if (q.m.visible) { q.U.uA.value += dt; if (q.U.uA.value > 3 + q.U.uDauer.value) q.m.visible = false; } } };
}

// ================================================================ Ebene 3: morsche Bohlen. covers: Einträge aus world3.js { p: Schacht, planks: [{ m, home, rot, delay }], st, t }. st 1: knarren, 2: brechen
export function schachtbohlen(parent, covers, { tiefe, leicht = false, hell = 0.6, klang = () => {} } = {}) {
  const wolke = staub(parent, 4, leicht ? 14 : 30, [0.50, 0.43, 0.35], hell, { dauer: 0.35, v: 0.6 }), L = [...covers.values()].map(c => ({ c, T: null, an: false }));
  parent.updateWorldMatrix(true, false); _i.copy(parent.matrixWorld).invert(); const zurueck = _i.clone();
  function* baue(e) {   // in Häppchen: nach jeder Bohle darf das nächste Bild kommen
    const { p, planks } = e.c, u = p.horiz ? 'x' : 'z', lang = p.horiz ? V(1, 0, 0) : V(0, 0, 1), quer = p.horiz ? V(0, 0, 1) : V(1, 0, 0), e0 = p.horiz ? p.x0 : p.z0, e1 = p.horiz ? p.x1 : p.z1, koerper = [];
    for (let i = 0; i < planks.length; i++) { const k = planks[i], lage = k.m.position.clone(), dreh = k.m.rotation.clone(), da = k.m.visible; k.m.position.copy(k.home); k.m.rotation.copy(k.rot); k.m.updateWorldMatrix(true, true); const teile = [];
      if (k.m.isMesh) teile.push([lese(k.m.geometry, _m.multiplyMatrices(zurueck, k.m.matrixWorld)), k.m.material]); else for (const eh of k.m.children) for (const q of instantiate(eh.name, { still: true }).children) teile.push([lese(q.geometry, _m.multiplyMatrices(zurueck, eh.matrixWorld)), q.material]);
      k.m.position.copy(lage); k.m.rotation.copy(dreh); k.m.visible = da; k.m.updateWorldMatrix(true, true);
      const b = kasten(...teile.map(t => t[0])), a0 = b.min[u], a1 = b.max[u], q0 = b.getCenter(V()), mitte = THREE.MathUtils.lerp(Math.max(a0, e0), Math.min(a1, e1), 0.5 + pm() * 0.17), D = []; if (a0 < e0 && Math.random() < 0.75) D.push(e0 + zz(0.34, 0.08)); D.push(mitte - zz(0.10, 0.03)); if (Math.random() < 0.7) D.push(mitte + zz(0.14, 0.06)); if (a1 > e1 && Math.random() < 0.75) D.push(e1 - zz(0.34, 0.08));
      const schnitte = D.map(d => { const n = lang.clone().addScaledVector(quer, pm() * 0.75).addScaledVector(Y, pm() * 0.6).normalize(); _p.copy(q0); _p[u] = d; return { n, d: n.dot(_p) }; });
      for (const [S, mat] of teile) for (const s of splittere(S, schnitte, 1.35)) { const g = kasten(s), c = g.getCenter(V())[u]; if (g.getSize(V()).length() < 0.03) continue; const stumpf = g.min[u] < e0 - 0.02 && g.max[u] < e0 + 0.5 || g.max[u] > e1 + 0.02 && g.min[u] > e1 - 0.5; koerper.push({ teile: [{ S: s, mat }], dichte: 520, prall: 0.3, daten: { i, stumpf, innen: c < mitte ? 1 : -1, wann: k.delay * 0.9 + Math.random() * 0.12, tief: false } }); } yield; }
    const T = e.T = new Schacht(parent, koerper, { boden: (x, z) => T.jetzt && T.jetzt.p.y < -0.10 || x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 ? -tiefe + 0.05 : 0.01, reibung: 0.6, aufprall: (k, v) => { if (k.p.y < -tiefe + 1.2 && !k.daten.tief) { k.daten.tief = true; if (e.unten < 3) { wolke.los(k.p.x, -tiefe, k.p.z, 0.5, 0.35, 0.2); klang('unten', k.p.x, k.p.z, 0.8 - e.unten * 0.2); e.unten++; } } } }); e.lang = lang; e.werk = null;
  }
  const fertig = (e) => { if (!e.T) { e.werk ||= baue(e); while (!e.T) e.werk.next(); } };
  return {
    los(id) { const e = L.find(q => q.c === covers.get(id)); if (!e) return; fertig(e); const T = e.T, p = e.c.p; T.heil(); T.zeige(true); T.laeuft = true; e.an = true; e.t = 0; e.unten = 0; for (const k of T.K) k.daten.tief = false; for (const k of e.c.planks) k.m.visible = false; wolke.los(p.cx, 0.02, p.cz, Math.min(p.x1 - p.x0, p.z1 - p.z0) * 0.42, 0.75, 0.4); },
    zu() { for (const e of L) { e.an = false; e.T?.heil(); } wolke.zu(); },
    update(dt, zeit, kam, fx) { let dran = false;
      for (const e of L) { const c = e.c, p = c.p, da = Math.hypot(p.cx - kam.x, p.cz - kam.z);
        if (!e.T && da < 24 && !dran) { dran = true; e.werk ||= baue(e); const t0 = performance.now(); while (!e.T && performance.now() - t0 < 1) e.werk.next(); }   // schon beim Näherkommen zerlegen, je Bild höchstens eine Millisekunde
        if (c.st === 1) { c.t += dt; const last = klemm(c.t / 0.9), quer = p.horiz ? 'z' : 'x', dreh = p.horiz ? 'x' : 'z';   // knarren: Bohlen sacken durch, rucken einzeln, Staub rieselt in den Schacht
          c.planks.forEach((k, i) => { const h = Math.abs(Math.sin(i * 12.99) * 437.58) % 1, ruck = Math.max(0, Math.sin(c.t * (9 + 5 * h) + h * 20)) ** 14, sack = last * (0.025 + 0.055 * h); k.m.position.copy(k.home); k.m.position.y -= sack + ruck * 0.022; k.m.position[quer] += Math.sin(c.t * 41 + h * 30) * 0.004 * last; k.m.rotation.copy(k.rot); k.m.rotation[dreh] += (h - 0.5) * 0.16 * last + ruck * 0.05 * (i % 2 ? 1 : -1); if (fx && ruck > 0.6 && Math.random() < 0.35) { _p.copy(k.m.position); _p[p.horiz ? 'x' : 'z'] += pm() * p.w * 0.35; fx.emit(_p, leicht ? 1 : 3, i % 2 ? 0xb09a78 : 0x8a7658, { speed: 0.7, life: 0.7, gravity: 4 }); } }); }
        if (!e.an) continue; e.t += dt; const T = e.T; T.root.visible = da < 34; if (e.t > 7) continue;
        for (const k of T.K) if (!k.frei && !k.daten.stumpf && e.t >= k.daten.wann) { _v.set(pm() * 0.35, -zz(0.9, 0.1), pm() * 0.35); _w.copy(e.lang).multiplyScalar(k.daten.innen).cross(Y).multiplyScalar(-zz(3.4, 1.2)).add(_n.set(pm(), pm(), pm()).multiplyScalar(0.9)); T.los(k, _v, _w); }
        T.update(dt); for (const k of T.K) if (k.frei && !k.ruht && k.p.y < -0.35) { const r = 0.12; if (k.p.x < p.x0 + r || k.p.x > p.x1 - r) { k.p.x = klemm(k.p.x, p.x0 + r, p.x1 - r); k.v.x *= -0.35; k.w.z += pm() * 3; } if (k.p.z < p.z0 + r || k.p.z > p.z1 - r) { k.p.z = klemm(k.p.z, p.z0 + r, p.z1 - r); k.v.z *= -0.35; k.w.x += pm() * 3; } } }
      wolke.update(dt); } };
}

// ================================================================ Ebene 3: Lorenunfall. karren: Einträge aus world3.js { c: Strecke, g: Gruppe, stop, yaw, raeder }. frei(q, r): schiebt { x, z } aus Wänden
export function lorenbruch(parent, karren, { leicht = false, hell = 0.6, frei = () => {}, klang = () => {} } = {}) {
  const wolke = staub(parent, 3, leicht ? 12 : 26, [0.46, 0.41, 0.36], hell, { v: 0.6, r: 0.6 }); let T = null, wem = null;
  const L = karren.map(f => ({ f, raeder: [], t: 9 }));
  function erz(f) {   // die Ladung zerfällt in ihre Brocken; ein Satz reicht für alle Loren, der letzte Unfall behält ihn
    if (!T) { const K = []; for (const q of instantiate('EH_Lore_Ladung', { still: true }).children) { const E = einzeln(lese(q.geometry)); for (const s of E) { const b = kasten(s), g = b.getSize(V()), c = b.getCenter(V()); if (Math.min(g.x, g.y, g.z) < 0.03 || g.length() > 0.9 && (s.I.length < 90 || E.length > 12)) continue;   // die Unterlage des Haufens
         const l = g.length(), n = l > 0.9 ? 5 : l > 0.42 && leicht ? 2 : 0, F = Array.from({ length: n }, (_, i) => { const a = V(pm(), pm() * 0.5, pm() + (i % 2 ? 1.5 : 0)).normalize(); return { n: a, d: a.dot(c) + pm() * l * 0.16 }; }); for (const u of n ? splittere(s, F, 0.8) : [s]) K.push({ teile: [{ S: u, mat: q.material }], dichte: 2400, prall: 0.25, daten: {} }); } }
      T = new Truemmer(parent, K, { boden: () => 0.01, reibung: 0.75, aufprall: (k, v) => { if (v > 1.6 && T.zeit - (T.ton ?? -1) > 0.09) { T.ton = T.zeit; klang('erz', k.p.x, k.p.z, 0.35); } } }); }
    wem = f; T.heil(); T.zeige(true); T.laeuft = true; f.g.updateWorldMatrix(true, false); _m.multiplyMatrices(_i.copy(parent.matrixWorld).invert(), f.g.matrixWorld); _q.setFromRotationMatrix(_m); const c = f.c;
    for (const k of T.K) { k.p.copy(k.c0).applyMatrix4(_m); k.q.copy(_q); _v.set(c.ux * zz(3.4, 1.0) + pm() * 1.3, zz(3.0, 1.1), c.uz * zz(3.4, 1.0) + pm() * 1.3).addScaledVector(_n.copy(f.stop).sub(_p.set(c.x1, f.stop.y, c.z1)), zz(1.6, 0.4)); T.los(k, _v, _w.set(pm() * 9, pm() * 5, pm() * 9)); }
  }
  function rad(e, o, i) {   // ein Rad springt ab, rollt davon und kippt taumelnd um wie eine Münze
    const f = e.f, q = e.raeder[i] ||= { g: new THREE.Group(), k: new THREE.Group() }; if (!q.g.parent) { const m = new THREE.Mesh(o.geometry, o.material); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); q.k.add(m); q.g.add(q.k); parent.add(q.g); }
    q.p ||= V(); _p.copy(o.userData.achse.position); f.g.localToWorld(_p); parent.worldToLocal(_p); q.p.set(_p.x, 0, _p.z); q.y = Math.max(0.17, _p.y); q.vy = 1.6; q.w = Math.atan2(f.c.ux, f.c.uz) + (i ? -1 : 1) * zz(0.75, 0.25); q.v = zz(3.6, 2.6); q.roll = 0; q.t = 0; q.kipp = 0; q.seite = i ? 1 : -1; q.an = true; q.g.visible = true; o.visible = false; q.o = o;
  }
  return {
    // Beginn des Unfalls: Die Lore springt vom Gleisende
    springt(f) { const e = L.find(q => q.f === f); e.t = 0; e.auf = false; },
    // Bewegung aus dem Gleis; liefert true, sobald sie am Ende liegt
    lauf(f, dt, fx) {
      const e = L.find(q => q.f === f), c = f.c; e.t += dt; const t = e.t, A = 0.40, roll = c.horiz ? -1.35 : 1.35, k = klemm(t / A), r = klemm((t - A) / 0.75), zu = 1 - (1 - r) ** 3; _p.set(c.x1, 0.15, c.z1); _v.copy(f.stop).add(_w.set(c.ux * 0.55, 0, c.uz * 0.55)); f.g.position.lerpVectors(_p, _v, k); f.g.position.y = THREE.MathUtils.lerp(0.15, f.stop.y, k) + Math.sin(k * PI) * 0.55 + Math.abs(Math.sin(r * PI * 2)) * 0.16 * (1 - r); f.g.position.x -= c.ux * 0.55 * zu; f.g.position.z -= c.uz * 0.55 * zu;
      const federn = Math.exp(-(t - A) * 5) * Math.sin((t - A) * 15) * 0.22 * (t > A); f.g.rotation.set(-0.35 * Math.sin(k * PI) + 0.10 * federn, f.yaw + 0.5 * sm(0, 1, k) + 0.12 * federn, roll * (k * k * (1 + 0.12 * k) - 0.12 * zu * (k >= 1)) + Math.sign(roll) * federn, 'YXZ');
      if (k >= 1 && !e.auf) { e.auf = true; f.burst = true; f.ladung && (f.ladung.visible = false); f.g.updateWorldMatrix(true, true); wolke.los(f.g.position.x, 0, f.g.position.z, 0.8, 0.8, 0.35); if (f.ladung) erz(f); [f.raeder[0], f.raeder[3]].forEach((o, i) => o && rad(e, o, i)); klang('krach', f.stop.x, f.stop.z, 1); }
      if (e.auf && t < 1.0 && fx) fx.emit(_p.set(f.g.position.x + pm() * 0.4, 0.06, f.g.position.z + pm() * 0.4), leicht ? 1 : 3, Math.random() < 0.6 ? 0xffb040 : 0xff6a20, { speed: 2.6, dir: _v.set(c.ux, 0.7, c.uz).clone(), spread: 0.8, life: 0.4, gravity: 6 });
      return t > 1.45;
    },
    zu() { for (const e of L) { e.t = 9; for (const q of e.raeder) { q.an = false; q.g.visible = false; if (q.o) q.o.visible = true; } if (e.f.ladung) e.f.ladung.visible = true; } T?.heil(); wem = null; wolke.zu(); },
    update(dt, kam) {
      wolke.update(dt); if (T && wem) { T.root.visible = Math.hypot(wem.stop.x - kam.x, wem.stop.z - kam.z) < 30; if (T.laeuft) { T.update(dt); for (const k of T.K) if (k.frei && !k.ruht) { const q = { x: k.p.x, z: k.p.z }; frei(q, 0.1); if (Math.abs(q.x - k.p.x) + Math.abs(q.z - k.p.z) > 0.004) { _n.set(q.x - k.p.x, 0, q.z - k.p.z).normalize(); const s = k.v.dot(_n); if (s < 0) k.v.addScaledVector(_n, -1.3 * s); k.p.x = q.x; k.p.z = q.z; } } } }
      for (const e of L) for (const q of e.raeder) { if (!q.an) continue; q.t += dt; const R = 0.175; q.vy -= 9.8 * dt; q.y += q.vy * dt; if (q.y < R) { if (q.vy < -1.2) klang('rad', q.p.x, q.p.z, 0.4); q.y = R; q.vy = q.vy < -0.8 ? -q.vy * 0.35 : 0; } q.v *= Math.exp(-dt * (q.t < 1.3 ? 0.55 : 2.6)); const s = q.v * dt, x = q.p.x + Math.sin(q.w) * s, z = q.p.z + Math.cos(q.w) * s, w = { x, z }; frei(w, 0.16); const dx = w.x - x, dz = w.z - z; if (Math.abs(dx) + Math.abs(dz) > 0.002) { const l = Math.hypot(dx, dz), a = Math.sin(q.w), b = Math.cos(q.w), n = (a * dx + b * dz) / l; q.w = Math.atan2(a - 2 * n * dx / l, b - 2 * n * dz / l); q.v *= 0.55; } q.p.x = w.x; q.p.z = w.z; q.roll += s / R;
        q.w += q.seite * dt * 0.5 * sm(0.4, 1.6, q.t); const kt = q.t - 1.35, kipp = kt <= 0 ? 0.10 * Math.sin(q.t * 7) * sm(0.2, 1.3, q.t) : 1.40 * sm(0, 0.55, kt) + 0.17 * sm(0.5, 0.6, kt) * (1 - Math.exp(-(kt - 0.5) * 2.2)), taumel = kt > 0.4 ? Math.exp(-(kt - 0.4) * 2.0) * 0.16 : 0;
        q.g.position.set(q.p.x, q.y * Math.cos(kipp) + 0.055 * Math.sin(kipp) + taumel * 0.10, q.p.z); q.g.rotation.set(0, q.w, 0, 'YXZ'); q.g.rotation.z = q.seite * (kipp + taumel * Math.cos(kt * 17)); q.g.rotation.x = taumel * Math.sin(kt * 17); q.k.rotation.x = q.roll; if (kt > 3.2) q.an = false; }
    } };
}

// ================================================================ Ebene 3: Luftzug des Pendelbeils: eine Sichel aus Wind hinter der Schneide, Glanz auf der Klinge, Staub am Boden und am Balken
let FAECHER = null;
export function beilwind(pend, { leicht = false, hell = 1 } = {}) {
  if (!FAECHER) { const n = 18, m = 5, P = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) P.push(i / n, j / m, 0); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; I.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } FAECHER = new THREE.BufferGeometry(); FAECHER.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); FAECHER.setIndex(I); FAECHER.userData.shared = true; }
  const L = pend.map(p => { const U = { uW: { value: 0 }, uV: { value: 0 }, uL: { value: p.q.len }, uT: { value: 0 }, uH: { value: hell } }, m = still(new THREE.Mesh(FAECHER, new THREE.ShaderMaterial({ ...GLUT, name: 'Beilwind', uniforms: U, vertexShader: 'uniform float uW, uV, uL; varying vec2 vU; void main() { vU = position.xy; float r = uL * mix(0.66, 0.975, position.y), z = sign(uV), a = uW - z * (0.24 * position.y + position.x * (0.18 + 0.42 * abs(uV))); gl_Position = projectionMatrix * modelViewMatrix * vec4(sin(a) * r, -cos(a) * r, 0.0, 1.0); }',
    fragmentShader: `uniform float uV, uT, uH; varying vec2 vU; ${RUNENSCHRIFT} void main() { float s = vU.x, k = min(1.0, abs(uV) * 1.35), st = n2(vec2(s * 2.2 + uT * 1.3 * sign(uV), vU.y * 15.0)), a = pow(1.0 - s, 1.7) * smoothstep(0.0, 0.05, s) * k * k; a *= 0.10 + 0.75 * smoothstep(0.42, 0.86, st) + 0.9 * exp(-pow((vU.y - 0.93) / 0.045, 2.0)); a *= smoothstep(0.0, 0.25, vU.y) * smoothstep(1.0, 0.96, vU.y); gl_FragColor = vec4(vec3(0.72, 0.86, 1.0) * a * 0.95 * uH, a * 0.10); }` })), 5); p.swing.parent.add(m); return { p, U, m, w: 0, v: 0, letzte: 0 }; });
  return { update(dt, zeit, kam, fx) { for (const e of L) { const q = e.p.q, d = Math.hypot(q.x - kam.x, q.z - kam.z), w = e.p.swing.rotation.z, v = dt > 0 ? (w - e.w) / dt : 0; e.w = w; e.m.visible = d < 18 && Math.abs(v) < 20; if (!e.m.visible) continue; e.v += (v - e.v) * Math.min(1, dt * 14); e.U.uW.value = w; e.U.uV.value = e.v; e.U.uT.value = zeit; if (!fx || d > 13) continue; const P = e.p.swing.parent;
      if (Math.sign(v) !== Math.sign(e.letzte)) { for (let i = 0; i < (leicht ? 2 : 5); i++) fx.emit(P.localToWorld(_p.set(pm() * 0.12, -0.12, pm() * q.w * 0.3)), 1, 0x3a3128, { speed: 0.2, life: 1.1, gravity: 4.5 }); }   // im Umkehrpunkt ächzt der Balken und rieselt
      e.letzte = v; if (Math.abs(w) < 0.22 && Math.random() < dt * (leicht ? 10 : 26)) fx.emit(P.localToWorld(_p.set(Math.sin(w) * q.len, -Math.cos(w) * q.len - 0.12, pm() * 0.1)), 1, 0x342b22, { speed: 0.7, dir: _v.set(Math.sign(v), 0.25, 0).transformDirection(P.matrixWorld).clone(), spread: 0.4, life: 0.8, gravity: 0.4, drag: 1.5 }); } } };
}

// ================================================================ Ebene 4: Die Sternenplatte im Sonnentempel bricht ein. platten: Ergebnis von scherben() aus arenen.js, halter: Gruppe, in der sie liegen
// Vorher Beben (Glut in den Fugen, Sand springt), dann kippt jede Platte an ihrer Außenkante weg, zerbricht in Brocken, die an der Schachtwand aufschlagen; aus der Tiefe steigen Licht und Staub
export function sternensturz(parent, platten, mat, { r0 = 4.6, tiefe = 15.5, leicht = false, hell = 0.7, klang = () => {} } = {}) {
  const g = new THREE.Group(); g.name = 'sternensturz'; parent.add(g); const UF = { uA: { value: 0 }, uT: { value: 0 }, uH: { value: 1 }, uS: { value: -1 } }, P = [], S = [], I = [];
  for (const q of platten) for (const [[x0, y0], [x1, y1]] of q.kanten) { const o = P.length / 3, l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l; for (const [x, y, s] of [[x0, y0, -1], [x1, y1, -1], [x1, y1, 1], [x0, y0, 1]]) { P.push(x + nx * s * 0.26, 0.012, y + ny * s * 0.26); S.push(s, q.spaet); } I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('fuge', new THREE.Float32BufferAttribute(S, 2)); geo.setIndex(I);
  const fugen = still(new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...GLUT, name: 'Sternfugen', polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: UF, vertexShader: 'attribute vec2 fuge; varying vec2 vF; varying vec3 vP; void main() { vF = fuge; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uA, uT, uH, uS; varying vec2 vF; varying vec3 vP; ${RUNENSCHRIFT} void main() { if (uS > vF.y) discard; float n = n2(vP.xz * 1.7 + 7.0), w = n2(vP.xz * 7.0), an = smoothstep(0.0, 0.30, uA * 1.6 - n * 0.8 - length(vP.xz) * 0.03), d = abs(vF.x + (w - 0.5) * 0.55), puls = 0.72 + 0.28 * sin(uT * 19.0 + n * 11.0) * sin(uT * 7.3 + w * 5.0); float riss = 1.0 - smoothstep(0.05, 0.13, d), kern = exp(-d * d * 260.0), hof = max(0.0, exp(-d * 4.2) - exp(-4.2)); vec3 c = vec3(1.0, 0.86, 0.48) * kern * 1.6 + vec3(1.0, 0.36, 0.05) * hof * 1.15; gl_FragColor = vec4(c * an * puls * uH, an * max(riss * 0.85, hof * 0.55)); }` })), 4); g.add(fugen);
  // Lichtsäule aus dem Schacht: Mantel eines Kegels, von oben nach unten heller, mit treibenden Streifen
  const UL = { uA: { value: 0 }, uT: { value: 0 } }, licht = still(new THREE.Mesh(new THREE.CylinderGeometry(1.55, 0.86, 1, leicht ? 28 : 48, 6, true).translate(0, 0.5, 0).scale(r0, 7, r0), new THREE.ShaderMaterial({ ...GLUT, side: THREE.DoubleSide, name: 'Schachtlicht', uniforms: UL, vertexShader: 'varying vec2 vU; varying float vN; void main() { vU = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform float uA, uT; varying vec2 vU; varying float vN; ${RUNENSCHRIFT} void main() { vec2 k = vec2(cos(vU.x * 6.28319), sin(vU.x * 6.28319)); float s = n2(k * 5.4 + uT * 0.24) * n2(k * 1.75 + vec2(5.0, vU.y * 1.4 - uT * 0.5)), a = pow(1.0 - vU.y, 1.5) * smoothstep(0.02, 0.45, vN) * (0.10 + 1.5 * s * s) * uA; gl_FragColor = vec4(vec3(1.0, 0.62, 0.24) * a, a * 0.12); }` })), 6); g.add(licht);
  const wolke = staub(g, 5, leicht ? 14 : 30, [0.62, 0.50, 0.34], hell, { v: 0.7 }); let T = null, t = -1, bebt = 0, ton = 0;
  function baue() {
    const K = []; platten.forEach((q, i) => { const S0 = lese(q.geo), b = kasten(S0), c = b.getCenter(V()), gr = b.getSize(V()), R = [], w = Math.atan2(q.piv[1], q.piv[0]), n = leicht ? 1 : 2; for (let k = 0; k < n; k++) { const a = w + (k ? 0 : PI / 2) + pm() * 0.5, m = V(Math.cos(a), pm() * 0.45, Math.sin(a)).normalize(); R.push({ n: m, d: m.dot(c) + pm() * 0.1 * gr.length() }); }
      for (const s of splittere(S0, R, 0.9)) { const A = s.A.position.v; for (let e = 0; e < A.length; e += 3) { A[e] += q.piv[0]; A[e + 2] += q.piv[1]; } K.push({ teile: [{ S: s, mat }], dichte: 2300, prall: 0.18, daten: { i, r: Math.hypot(...q.piv), ax: V(-Math.sin(w), 0, Math.cos(w)), aus: V(Math.cos(w), 0, Math.sin(w)), wann: q.spaet, bruch: 0.32 + Math.random() * 0.16, schlag: 0 } }); } });
    T = new Truemmer(g, K, { boden: () => -tiefe, reibung: 0.7 }); for (const m of T.netze || []) m.receiveShadow = true;
  }
  return {
    vor() { if (!T) baue(); },   // bei offenem Tor schon zerlegen, damit der Einsturz nicht ruckelt
    beben(d) { if (!T) baue(); bebt = d; this.nach = 0; UF.uS.value = -1; UF.uA.value = 0; fugen.visible = true; this.d = d; },
    los() { if (!T) baue(); T.heil(); for (const k of T.K) { k.daten.schlag = 0; k.s = 1; } T.zeige(true); T.laeuft = true; t = 0; ton = 0; UF.uA.value = 1; fugen.visible = true; for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; wolke.los(Math.cos(a) * r0 * 0.6, 0.02, Math.sin(a) * r0 * 0.6, 1.5, 1.0, 0.7); } },
    zu() { t = -1; bebt = 0; T?.heil(); T?.zeige(false); fugen.visible = licht.visible = false; wolke.zu(); },
    get laeuft() { return t >= 0; },
    update(dt, zeit, fx) {
      UF.uT.value = UL.uT.value = zeit; wolke.update(dt); const welt = (x, y, z) => g.localToWorld(_p.set(x, y, z));
      if (bebt > 0) { bebt -= dt; UF.uA.value = klemm(1 - bebt / this.d); if (fx && Math.random() < dt * (leicht ? 26 : 60)) { const a = Math.random() * PI * 2, r = Math.sqrt(Math.random()) * r0; fx.emit(welt(Math.cos(a) * r, 0.03, Math.sin(a) * r), 1, Math.random() < 0.35 ? 0xffb050 : 0xc8ac7c, { speed: 1.8, dir: Y, spread: 0.35, life: 0.6, gravity: 7 }); } if (bebt <= 0 && t < 0) { bebt = 0.001; if ((this.nach = (this.nach || 0) + dt) > 3) { bebt = 0; this.nach = 0; fugen.visible = false; } } }
      if (t < 0) return; t += dt; UF.uA.value = 1; UF.uH.value = 1 + 0.6 * klemm(t * 4) * klemm(1 - t); UF.uS.value = t; fugen.visible = t < 1.0; licht.visible = t < 6.5; UL.uA.value = sm(0.15, 0.9, t) * (1 - sm(3.2, 6.5, t)) * 1.35; if (t > 9) { if (T.root.visible) T.zeige(false); if (t > 9.5) t = 9.2; return; }
      for (const k of T.K) { const d = k.daten; if (k.frei) continue; const u = t - d.wann; if (u <= 0) { k.p.copy(k.c0); k.p.y += Math.sin(t * 60 + d.i * 7) * 0.012; k.q.identity(); continue; }
        const w = 0.5 * 9 * u * u * 0.55, rand = d.r + 0.75; if (u < d.bruch) { _q.setFromAxisAngle(d.ax, w); _v.copy(d.aus).multiplyScalar(rand); k.p.copy(k.c0).sub(_v).applyQuaternion(_q).add(_v); k.p.y -= w * 0.35; k.q.copy(_q); }   // die Platte klappt um ihre Außenkante in den Schacht
        else { const om = 9 * d.bruch * 0.55, arm = rand - (k.c0.x * d.aus.x + k.c0.z * d.aus.z); T.los(k, _v.copy(d.aus).multiplyScalar(pm() * 0.5).add(_n.set(pm() * 0.5, -om * arm - 0.35 * om, pm() * 0.5)), _w.copy(d.ax).multiplyScalar(om).add(_n.set(pm(), pm(), pm()).multiplyScalar(1.4))); if (t - ton > 0.11) { ton = t; klang(0.5); const [x, z] = platten[d.i].piv; if (Math.random() < 0.4) wolke.los(x, -0.6, z, 0.8, 0.5, 0.3); if (fx) { fx.emit(welt(x, 0.05, z), leicht ? 4 : 10, 0xc8ac7c, { speed: 1.8, life: 0.8, gravity: 5 }); fx.emit(welt(x, -0.3, z), leicht ? 2 : 6, 0xffa040, { speed: 2.4, dir: Y, spread: 0.6, life: 1.0, gravity: 1.5 }); } } } }
      T.laeuft = true; T.update(dt); for (const k of T.K) if (k.frei && k.p.y < -0.4) { const r = Math.hypot(k.p.x, k.p.z), M = r0 - 0.35; if (r > M) { _n.set(k.p.x / r, 0, k.p.z / r); const s = k.v.dot(_n); k.p.x = _n.x * M; k.p.z = _n.z * M; if (s > 0) { k.v.addScaledVector(_n, -1.35 * s); k.w.set(pm() * 5, pm() * 3, pm() * 5); if (s > 0.8 && !k.daten.schlag && fx) { k.daten.schlag = 1; fx.emit(welt(k.p.x, k.p.y, k.p.z), leicht ? 3 : 8, 0xffb060, { speed: 2.2, life: 0.5, gravity: 5 }); } } } }
    } };
}
