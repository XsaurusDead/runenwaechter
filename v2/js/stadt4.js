// Oasenstadt der Ebene 4: setzt die Bausteine aus bauplan4.js in die Welt und bewegt, was sich in der Stadt bewegt – Schöpfrad, Wasserstrahl am Wasserturm,
// Springbrunnen, Segelboot, Tauben über dem Taubenturm, Feuer auf Türmen und Toren. Dazu der festgetretene Grund mit Rasen am See (Bodenbild in world4.js).
import * as THREE from 'three';
import { lib, StaticBatch, instantiate } from './assets.js';
import { bautenDa, lichtstimmung } from './bauten.js';
import { feuer, feuerMesh, feuerDa } from './feuer.js';
import { wasserstoff } from './stadt3.js';
import { makeRng } from './rng.js';
import { STADT } from './bauplan4.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const stadtDa = () => bautenDa('b4') && bautenDa('b4d');
// Licht der Fenster, Lampen und Fliesen je Stimmung der Höhle
const SCHEIN = { sonnengrotte: { warm: 0.6, kalt: 0.5 }, sternenhoehle: { warm: 1.35, kalt: 1.25, flackern: 0.8 }, sandsturm: { warm: 1.1, kalt: 0.8, flackern: 1 }, glutsand: { warm: 1.2, kalt: 0.7, flackern: 0.8 } };

// ---------------------------------------------------------------- Bodenbild: festgetretener Grund, Trampelpfade ums Wasser, Rasen am Ufer. sc(k, a): Sandton
export function stadtgrund(g, L, { px, pm, sc, nacht }) {
  const C = L.stadt, w = makeRng(L.seed ^ 0x4b17), c = Math.cos(C.rot), n = Math.sin(C.rot); g.save();
  g.setTransform(C.s * c * pm, -C.s * n * pm, n * pm, c * pm, px(C.x), px(C.z));   // ab hier in Stadtmetern (u, v)
  const fleck = (u, v, a, b, f, dr = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(u, v, a, b, dr, 0, 6.3); g.fill(); };
  for (let i = 0; i < 900; i++) { const u = (w() * 2 - 1) * 34, v = (w() * 2 - 1) * 35, q = 1.2 + w() * 3.4; fleck(u, v, q, q * (0.5 + w() * 0.5), sc(0.70 + w() * 0.16, 0.13), w() * 3); }
  // Pfade: Rundweg um den See, zum Palast, zum Markt, zum Garten
  g.lineCap = g.lineJoin = 'round'; const pfad = (P, b, f) => { g.strokeStyle = f; g.lineWidth = b; g.beginPath(); P.forEach(([u, v], i) => i ? g.lineTo(u, v) : g.moveTo(u, v)); g.stroke(); }, rund = Array.from({ length: 40 }, (_, i) => { const a = i / 39 * 6.2832, d = 14.6 + 0.5 * Math.sin(a * 3 + 1); return [Math.cos(a) * d, Math.sin(a) * d]; });
  for (const [b, k, a] of [[3.4, 0.80, 0.35], [2.2, 0.74, 0.5], [1.2, 0.70, 0.35]]) { pfad(rund, b, sc(k, a)); for (const P of [[[-4, 14], [-3.6, 21], [-9, 26], [-20, 30]], [[-13, 8], [-19, 14], [-28, 15]], [[13, 17], [4, 20], [-4, 21]], [[-5, -14], [-5.4, -18]], [[5, -14], [5, -19]], [[14, -27], [4, -29], [-9, -29], [-17, -25]], [[14, 27], [8, 30], [-6, 30]], [[-13, -9], [-19, -15], [-30, -16]]]) pfad(P, b * 0.9, sc(k, a)); }
  // Rasen und Moos: dicht am See, in Flecken zwischen den Häusern
  const gruen = (a) => nacht ? `rgba(66,104,96,${a})` : `rgba(${118 + w() * 30 | 0},${132 + w() * 26 | 0},${62 + w() * 18 | 0},${a})`;
  for (let i = 0; i < 520; i++) { const a = w() * 6.2832, d = 11.2 + Math.abs(w() + w() - 1) * 4.4, u = Math.cos(a) * d, v = Math.sin(a) * d; if (Math.abs(u - STADT.weg) < 3.5) continue; fleck(u, v, 0.5 + w() * 1.1, 0.35 + w() * 0.7, gruen(0.20 + w() * 0.16), w() * 3); }
  for (const [u0, v0, R] of [[-5.4, -17.6, 4.5], [6, 17, 3.5], [-12, 13, 4], [-17, 27, 4.5], [27, -3, 3.6], [-14, -27, 4], [1, -14.5, 3], [9.5, 30, 2.6], [-28, 14, 4], [-29, -13, 4]]) for (let i = 0; i < 46; i++) { const a = w() * 6.2832, d = R * Math.sqrt(w()); fleck(u0 + Math.cos(a) * d, v0 + Math.sin(a) * d, 0.35 + w() * 0.8, 0.25 + w() * 0.5, gruen(0.16 + w() * 0.14), w() * 3); }
  g.restore();
}

// ---------------------------------------------------------------- Tauben: ein Schwarm kreist um den Turm, die Flügel schlagen im Shader
function tauben(x, y, z, zahl, hell) {
  const p = [], art = [], dreieck = (...P) => P.forEach(([a, b, c, f]) => { p.push(a, b, c); art.push(f); });
  for (const s of [-1, 1]) { dreieck([s * 0.03, 0, 0.09, 0], [s * 0.30, 0, 0.03, 1], [s * 0.03, 0, -0.07, 0]); dreieck([s * 0.30, 0, 0.03, 1], [s * 0.42, 0, -0.10, 1.4], [s * 0.03, 0, -0.07, 0]); }
  dreieck([0, 0.01, 0.20, 0], [0.045, 0.02, 0.02, 0], [0, -0.045, 0.03, 0]); dreieck([0, 0.01, 0.20, 0], [0, -0.045, 0.03, 0], [-0.045, 0.02, 0.02, 0]); dreieck([0.045, 0.02, 0.02, 0], [0.07, 0, -0.26, 0], [-0.07, 0, -0.26, 0]); dreieck([0.045, 0.02, 0.02, 0], [-0.07, 0, -0.26, 0], [-0.045, 0.02, 0.02, 0]);
  const g = new THREE.InstancedBufferGeometry(), q = new Float32Array(zahl * 4); for (let i = 0; i < zahl; i++) q.set([(i * 0.618) % 1, (i * 0.377) % 1, (i * 0.731) % 1, (i * 0.913) % 1], i * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('fl', new THREE.Float32BufferAttribute(art, 1)); g.setAttribute('q', new THREE.InstancedBufferAttribute(q, 4)); g.instanceCount = zahl; g.boundingSphere = new THREE.Sphere(V(0, 0, 0), 14);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: true, uniforms: { ...THREE.UniformsLib.fog, t: { value: 0 }, hell: { value: new THREE.Color(...hell) } },
    vertexShader: `attribute float fl; attribute vec4 q; uniform float t; varying float vH;
      #include <fog_pars_vertex>
      void main(){ float r = 4.6 + 4.2 * q.y, w = (q.x + q.w * 0.2) * 6.2832 + t * (0.42 + 0.12 * q.z), gleit = smoothstep(-0.2, 0.5, sin(t * 0.7 + q.x * 17.0)), s = sin(t * (13.0 + 3.0 * q.w) + q.x * 40.0) * gleit;
        vec3 P = position * 1.15; P.y += fl * (0.05 + 0.17 * s); float roll = 0.42; P = vec3(P.x * cos(roll) - P.y * sin(roll), P.x * sin(roll) + P.y * cos(roll), P.z);
        vec2 mitte = vec2(cos(w), sin(w)) * r, vorn = vec2(-sin(w), cos(w)); vec3 W = vec3(mitte.x - vorn.y * P.x + vorn.x * P.z, 1.6 * sin(w * 2.0 + q.z * 6.0) + 2.6 * q.z + P.y, mitte.y + vorn.x * P.x + vorn.y * P.z);
        vH = 0.72 + 0.28 * abs(s) + 0.25 * step(0.5, fl) * q.w; vec4 mvPosition = modelViewMatrix * vec4(W, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 hell; varying float vH;
      #include <fog_pars_fragment>
      void main(){ gl_FragColor = vec4(hell * vH, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` }));
  m.position.set(x, y, z); m.name = 'tauben'; return m;
}

// ---------------------------------------------------------------- Aufbau. see: Höhe des Wasserspiegels
export function baueStadt4(L, group, { verdeckt, leicht, nacht, see }) {
  if (!stadtDa() || !L.bauten?.length) return null;
  lichtstimmung(SCHEIN[L.variant] || SCHEIN.sonnengrotte);
  const C = L.stadt, g = new THREE.Group(); g.name = 'stadt'; group.add(g);
  const bau = new StaticBatch({ stufen: leicht ? [8, 21, 42, 75, 130] : [18, 48, 100], verdeckt }), M = (o) => new THREE.Matrix4().compose(V(o.x, o.y, o.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.rot, o.rz || 0, 'YXZ')), V(o.s, o.s, o.s));
  // Häuser und Mauern einzeln, Laternen und Pflaster in Feldern: so wird jedes für sich gröber oder verschwindet hinter anderem
  L.bauten.forEach((o, i) => { if (!lib[o.n]) { console.warn('Baustein fehlt:', o.n); return; } const [u, v] = C.uv(o.x, o.z); bau.add(o.n, M(o), o.flach ? 'f' + Math.floor(v / 13) : /Laterne|Stand/.test(o.n) ? `k${Math.floor(u / 12)},${Math.floor(v / 12)}` : 's' + i); }); bau.build(g);
  let rad = null; if (L.schoepfrad && lib.B4_Rad) { const q = L.schoepfrad, a = new THREE.Group(); rad = instantiate('B4_Rad'); a.position.set(q.x, q.y, q.z); a.rotation.y = q.rot; a.add(rad); g.add(a); }
  let boot = null; if (L.boot && lib.B4_Boot) { boot = instantiate('B4_Boot'); g.add(boot); }
  let flammen = null; if (feuerDa() && L.stadtfeuer.length) { flammen = feuerMesh(L.stadtfeuer.flatMap(f => feuer({ x: f.x, y: f.y, z: f.z, bx: f.b, h: f.h }))); flammen.name = 'stadtfeuer'; g.add(flammen); }
  // Wasser in der Luft: Strahl aus dem Löwenkopf des Wasserturms, acht Bögen des Springbrunnens (ein Netz)
  const stoff = wasserstoff(), pos = [], uv = [], idx = [], bogen = (A, B, hoch, breit, qx, qz, n = 9) => { const o = pos.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, x = A[0] + (B[0] - A[0]) * t, z = A[2] + (B[2] - A[2]) * t, y = A[1] + (B[1] - A[1]) * t + hoch * 4 * t * (1 - t), b = breit * (0.7 + 0.5 * t); for (const s of [-1, 1]) { pos.push(x + qx * s * b / 2, y, z + qz * s * b / 2); uv.push(s < 0 ? 0 : 1, 1 - t); } if (i) { const k = o + i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } } };
  stoff.uniforms.hell.value = nacht ? 0.62 : 0.85; const gischt = [];
  if (L.wasserturm) { const [a, b] = L.wasserturm.P, l = Math.hypot(b[0] - a[0], b[1] - a[1]), qx = (b[1] - a[1]) / l, qz = -(b[0] - a[0]) / l; bogen([a[0], C.y + 4.78, a[1]], [b[0], C.y + 0.62, b[1]], 0.62, 0.42, qx, qz, 12); bogen([a[0], C.y + 4.78, a[1]], [b[0], C.y + 0.62, b[1]], 0.66, 0.30, qx * 0.5 + (b[0] - a[0]) / l * 0.5, qz * 0.5 + (b[1] - a[1]) / l * 0.5, 12); gischt.push({ x: b[0], y: C.y + 0.7, z: b[1], k: 1 }); }
  for (const { x, z, y } of L.brunnen || []) { for (let i = 0; i < 8; i++) { const w = i / 8 * 6.2832 + 0.39, c = Math.cos(w), s = Math.sin(w); bogen([x + c * 0.2, y + 2.5, z + s * 0.2], [x + c * 1.75, y + 0.5, z + s * 1.75], 0.75, 0.10, -s, c, 8); } gischt.push({ x, y: y + 0.6, z, k: 0.6, r: 1.7 }); }
  let wasser = null; if (pos.length) { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); wasser = new THREE.Mesh(G, stoff); wasser.name = 'stadtwasser'; wasser.renderOrder = 2; g.add(wasser); }
  let schwarm = null; if (L.tauben) { const f = { sonnengrotte: [0.96, 0.92, 0.86], sternenhoehle: [0.46, 0.52, 0.74], sandsturm: [0.80, 0.70, 0.58], glutsand: [0.80, 0.56, 0.46] }[L.variant] || [0.9, 0.86, 0.8]; schwarm = tauben(L.tauben.x, C.y + 9.6, L.tauben.z, leicht ? 14 : 26, f); g.add(schwarm); }
  let spritz = 0; const tmp = V(), bootLicht = V();
  return { gruppe: g, update(dt, t, cam, fx) {
    const d = Math.hypot(cam.x - C.x, cam.z - C.z), nah = d < 58 || (L.brunnen || []).some(q => Math.hypot(q.x - cam.x, q.z - cam.z) < 48);
    if (rad) rad.rotation.x = (rad.rotation.x + dt * 0.32) % 6.2832;
    if (boot) { const w = t * 0.035, u = 1.6 + Math.cos(w) * 3.2, v = -1.4 + Math.sin(w) * 4.0, [x, z] = C.W(u, v), [x2, z2] = C.W(1.6 + Math.cos(w + 0.02) * 3.2, -1.4 + Math.sin(w + 0.02) * 4.0); boot.position.set(x, see + 0.02 + Math.sin(t * 1.1) * 0.03, z); boot.rotation.set(Math.sin(t * 0.9) * 0.03, Math.atan2(x2 - x, z2 - z) - Math.PI / 2, Math.sin(t * 0.7 + 1) * 0.02, 'YXZ'); bootLicht.copy(boot.position); }
    if (wasser) { wasser.visible = nah; wasser.material.uniforms.t.value = t; }
    if (schwarm) { schwarm.visible = d < 95; schwarm.material.uniforms.t.value = t; }
    if (!fx || !nah) return;
    for (const q of gischt) { if (Math.hypot(q.x - cam.x, q.z - cam.z) > 24) continue; spritz += dt * (leicht ? 9 : 22) * q.k; while (spritz > 1) { spritz--; const w = Math.random() * 6.283, r = q.r ? q.r : Math.random() * 0.35; fx.emit(tmp.set(q.x + Math.cos(w) * r, q.y, q.z + Math.sin(w) * r), 1, Math.random() < 0.5 ? 0xbfeef6 : 0x7ed2e2, { speed: 0.9, life: 0.5, gravity: 4.5 }); } }
  } };
}
