// Schwarze Festung der Ebene 5: setzt die Kits b5 (Torhaus, Kettenbrücken, Schmiede, Kerker) und b5f (Ringmauer, Türme, Zitadelle) nach dem Plan aus
// bauplan5.js in die Lavahalle und bewegt, was sich in ihr bewegt: Fallhammer, Zahnräder, Gusstiegel, Seelen, Kettenglut und Nachtmahre um den Turm.
import * as THREE from 'three';
import { lib, StaticBatch, instantiate } from './assets.js';
import { bautenDa, lichtstimmung } from './bauten.js';
import { feuer, feuerMesh, feuerDa } from './feuer.js';
import { sfx } from './audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const festungDa = () => bautenDa('b5');   // fehlt nur die Kulisse (b5f), steht die Festung ohne sie

// Seelen: Lichtfäden steigen aus dem Brunnen und kreisen um den Turm hinauf zum Seelenstein. Ein Punktenetz, alles im Shader
function seelen(brunnen, turm, n) {
  const P = new Float32Array(n * 3), A = new Float32Array(n * 4); let h = 7; const wurf = () => ((h = Math.imul(h ^ h >>> 15, 2246822519) + 1013904223 | 0) >>> 8) / 16777216; for (let i = 0; i < n * 4; i++) A[i] = wurf();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('sa', new THREE.BufferAttribute(A, 4)); g.boundingSphere = new THREE.Sphere(V(turm.x, turm.y - 3, turm.z), 16);
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, B: { value: V(brunnen.x, brunnen.y, brunnen.z) }, T: { value: V(turm.x, turm.y, turm.z) } },
    vertexShader: `uniform float t; uniform vec3 B, T; attribute vec4 sa; varying float vA;
      void main(){ float faden = floor(sa.x * 7.0), k = fract(faden / 7.0 + t * 0.052 + sa.y * 0.13), w = faden * 0.9 + k * 13.0; vec3 a = B + vec3(sin(w) * 0.8, k * 5.0, cos(w) * 0.8), c = vec3(T.x, B.y + 1.5 + k * (T.y - B.y - 1.0), T.z) + vec3(sin(w), 0.0, cos(w)) * mix(5.6, 1.1, smoothstep(0.55, 1.0, k));
        vec3 p = mix(a, c, smoothstep(0.05, 0.34, k)) + (sa.wzy - 0.5) * (0.10 + 0.5 * sa.y); vA = smoothstep(0.0, 0.05, k) * smoothstep(1.0, 0.93, k) * (1.0 - sa.y * 0.8); vec4 q = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = clamp((0.34 - 0.24 * sa.y) * projectionMatrix[1][1] * 520.0 / -q.z, 1.5, 34.0); }`,
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0, a = exp(-d * d * 4.5) * vA; gl_FragColor = vec4(mix(vec3(0.42, 0.20, 1.0), vec3(0.92, 0.84, 1.0), a) * a, a); }' }));
  m.name = 'seelen'; m.renderOrder = 4; return m;
}
// Nachtmahre: kleine Flugdrachen, die um die Zitadelle kreisen (Schattenrisse vor der Glut). Rumpf mit Pfeilschwanz, Schwingen mit drei Fingern
function mahre(x, y, z, n) {
  const k = (...q) => q, sp = (q) => [-q[0], q[1], q[2]], S0 = k(0.09, 0, 0.28), W = k(0.72, 0.05, 0.48), T = k(1.6, 0, -0.02), A = k(1.05, 0, -0.03), B = k(0.98, 0, -0.44), C = k(0.56, 0, -0.10), D = k(0.44, 0, -0.52), H = k(0.08, 0, -0.18);
  const halb = [S0, W, C, W, T, A, W, A, B, W, B, C, S0, C, D, S0, D, H, k(0, 0.04, 0.98), k(0.08, 0, 0.62), k(0, 0, 0.5), k(0, 0, 0.74), S0, k(0, 0, -1.3), S0, H, k(0, 0, -1.3), k(0, 0, -1.14), k(0.13, 0, -1.2), k(0, 0, -1.5)];
  const f = [...halb, ...halb.map(sp), k(0, 0.1, 0.4), k(0, -0.15, 0.22), k(0, 0, -0.9), k(0, 0.1, 0.4), k(0, -0.15, 0.22), k(0, 0.02, 1.0)], P = [], S = [];
  for (let i = 0; i < n; i++) { const s = [Math.sin(i * 7.7) * 0.5 + 0.5, Math.sin(i * 3.1 + 2) * 0.5 + 0.5, Math.sin(i * 5.3 + 1) * 0.5 + 0.5, i / n]; for (const p of f) { P.push(...p); S.push(...s); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('sa', new THREE.Float32BufferAttribute(S, 4)); g.boundingSphere = new THREE.Sphere(V(x, y, z), 34);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 }, M: { value: V(x, y, z) } },
    vertexShader: `uniform float t; uniform vec3 M; attribute vec4 sa; varying float vF;
      void main(){ float w = sa.w * 6.2832 + t * (0.16 + 0.07 * sa.x), R = 10.0 + sa.y * 12.0, ph = t * (4.0 + sa.x * 2.0) + sa.w * 40.0, kraft = 0.25 + 0.75 * smoothstep(-0.5, 0.4, sin(t * 0.45 + sa.y * 20.0)), a = abs(position.x);
        vec3 q = position; q.y += (min(a, 0.72) * sin(ph) * 0.75 + max(a - 0.72, 0.0) * sin(ph - 0.9) * 1.1 - 0.12 * sin(ph)) * kraft + (1.0 - kraft) * a * 0.16 + position.x * 0.32; q *= 1.5 + sa.z * 1.2;
        float c = cos(w), s = sin(w); vec3 p = M + vec3(s * R, (sa.z - 0.5) * 8.0 + sin(t * 0.5 + sa.y * 9.0) * 1.4, c * R) + vec3(c * q.z + s * q.x, q.y, -s * q.z + c * q.x); vF = a * 0.7; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'varying float vF; void main(){ gl_FragColor = vec4(mix(vec3(0.035, 0.014, 0.022), vec3(0.20, 0.05, 0.03), vF), 1.0); }' })); m.name = 'mahre'; return m;
}

export function baueStadt5(L, group, { verdeckt, nurHalle, leicht }) {
  if (!festungDa() || !L.festbauten) return null;
  lichtstimmung({ warm: 1.0, kalt: 1.0, ton: [1.0, 0.86, 0.80], flackern: 0.8, grund: [0.085, 0.072, 0.088] });
  const g = new THREE.Group(); g.name = 'festung'; group.add(g); const T = L.festteile, eu = new THREE.Euler();
  const M = (o) => new THREE.Matrix4().compose(V(o.x, o.y, o.z), new THREE.Quaternion().setFromEuler(eu.set(0, o.rot, o.kipp || 0, 'YXZ')), V(o.s, o.s, o.s)), nah = new StaticBatch({ stufen: leicht ? [7, 18, 36, 62] : [17, 44, 90], verdeckt }), weit = new StaticBatch({ stufen: leicht ? [7, 15, 24, 40] : [22, 48, 110], verdeckt: nurHalle });
  // Große Bauten und Brücken einzeln, Laternen, Statuen und Bodenbilder je Insel zusammen; die Kulisse in fünf Feldern
  const insel = (o) => o.z > 65 && Math.abs(o.x) < 16 ? 'v' : o.x < -14 ? 'w' : o.x > 14 ? 'o' : 'm';
  L.festbauten.forEach((o, i) => { if (!lib[o.n]) return console.warn('Baustein fehlt:', o.n); nah.add(o.n, M(o), o.gross || o.kipp !== undefined || /Wachhaus/.test(o.n) ? 's' + i : (o.flach ? 'f' : 'k') + insel(o)); }); nah.build(g);
  for (const o of L.festfern) if (lib[o.n]) weit.add(o.n, M(o), o.z < -30 && Math.abs(o.x) < 40 ? 'n' : (o.x < 0 ? 'w' : 'o') + (o.z < 8 ? 0 : 1)); weit.build(g);
  // Bewegte Teile
  const teil = (n, q) => { if (!lib['B5_' + n] || !q) return null; const a = new THREE.Group(), m = instantiate('B5_' + n); a.position.set(q.x, q.y, q.z); a.rotation.y = q.rot || 0; if (q.s) a.scale.setScalar(q.s); a.add(m); g.add(a); return m; };
  const hammer = teil('Hammer', T.hammer), rad = teil('Zahnrad', T.zahnrad), rad2 = teil('Zahnrad', T.zahnrad2), tiegel = teil('Tiegel', T.tiegel);
  let flammen = null; if (feuerDa() && L.festfeuer.length) { flammen = feuerMesh(L.festfeuer.flatMap(f => feuer({ x: f.x, y: f.y, z: f.z, bx: f.b, h: f.h, funken: f.funken }))); flammen.name = 'festfeuer'; g.add(flammen); }
  const geister = seelen(T.brunnen, T.turm, leicht ? 260 : 620), schwarm = mahre(0, 28.5, -58, leicht ? 14 : 26); g.add(geister, schwarm);
  // Takt der Schmiede: der Hammer fährt in 2,2 s hoch, hängt kurz und fällt; bei jedem Schlag drehen die Räder einen Zahn weiter
  const TAKT = 3.4, HUB = 1.75, tmp = V(), I = L.festung.inseln[0]; let schlag = -1, spritz = 0;
  return { gruppe: g, hammerort: T.hammer, update(dt, t, cam, fx) {
    const k = (t / TAKT) % 1, hoch = k < 0.66 ? (1 - Math.cos(k / 0.66 * Math.PI)) / 2 : k < 0.86 ? 1 : k < 0.93 ? 1 - ((k - 0.86) / 0.07) ** 2 : 0, d = Math.hypot(cam.x - I.x, cam.z - I.z), da = d < 70;
    if (hammer) hammer.position.y = hoch * HUB; const w = Math.floor(t / TAKT) * 0.4488 + 0.4488 * Math.min(1, k / 0.66); if (rad) rad.rotation.z = w; if (rad2) rad2.rotation.z = -w * 1.6 + 0.2;
    if (tiegel) { tiegel.rotation.z = Math.sin(t * 0.9) * 0.05; tiegel.rotation.x = Math.sin(t * 0.7 + 1) * 0.035; }
    geister.material.uniforms.t.value = t; geister.visible = Math.hypot(cam.x - T.turm.x, cam.z - T.turm.z) < 75; schwarm.material.uniforms.t.value = t;
    if (!da || !fx) return; const n = Math.floor(t / TAKT) + (k > 0.93 ? 1 : 0);
    if (n !== schlag) { if (schlag >= 0 && d < 46) { fx.emit(tmp.set(T.hammer.x, T.hammer.y + 0.06, T.hammer.z), leicht ? 14 : 34, 0xffb040, { speed: 4.2, life: 0.7, gravity: 9, spread: 1.4 }); fx.emit(tmp, 6, 0xff5a18, { speed: 1.4, life: 0.9, gravity: 1.5 }); const l = Math.hypot(cam.x - T.hammer.x, cam.z - T.hammer.z); if (l < 40) sfx('hammer', Math.min(1, 1.1 * (1 - l / 40) ** 2)); } schlag = n; }
    spritz += dt * 5; if (spritz > 1 && d < 34 && T.tiegel) { spritz = 0; fx.emit(tmp.set(T.tiegel.x, T.tiegel.y - 1.7, T.tiegel.z), 1, 0xff9a30, { speed: 0.8, life: 0.7, gravity: 5 }); }
  } };
}
