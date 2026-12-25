// Sonnentempel in der großen Pyramide (Arena der Ebene 4), was sich bewegt oder leuchtet: gemalte Sternendecke, Sonnenbarke mit Lichtkegel, Sandfälle der Löwenköpfe und
// Sandfäden aus der Decke. Dazu die Pyramide ohne ihr altes Innenleben (Wände, Boden, Decke der Halle), Schacht unter dem Medaillon in der Mitte. Bausteine und Boden: arenen.js
import * as THREE from 'three';
import { lib } from './assets.js';
import { RFT } from './rfmove.js';
import { KAMPF, LICHTTON } from './arenen.js';

// ---------------------------------------------------------------- Pyramide aushöhlen: Dreiecke der Halle weglassen, Gang und Schacht bleiben
// Das Modell hat seinen Schacht bei z = −4, das Medaillon liegt in der Mitte: der Schacht zieht um
export function hohlePyramide(name = 'AR4_Pyramide') {
  const e = lib.SG_Pyramide; if (!e || lib[name]) return !!lib[name];
  const LAGE = new Map();   // gemeinsame Ecken bleiben gemeinsam
  const hohl = (g) => {
    if (!g) return g; const P = g.attributes.position; if (!P?.array) return g; const n = P.count, idx = g.index?.array || Uint32Array.from({ length: n }, (_, i) => i), B = [], schacht = new Set();
    for (let t = 0; t < idx.length; t += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const i = idx[t + k]; x += P.getX(i) / 3; y += P.getY(i) / 3; z += P.getZ(i) / 3; } const m = Math.max(Math.abs(x), Math.abs(z));
      if (m < 10 && y < -0.05) { for (let k = 0; k < 3; k++) { B.push(idx[t + k]); schacht.add(idx[t + k]); } continue; }
      if (y > -0.2 && m < 26.6 - Math.max(0, y - 3.9) * 0.75 && !(z > 25.35 && Math.abs(x) < 3)) continue; B.push(idx[t], idx[t + 1], idx[t + 2]); }
    if (!B.length) return null; const N = new THREE.BufferGeometry(); for (const k in g.attributes) N.setAttribute(k, g.attributes[k]);
    if (schacht.size) { let q = LAGE.get(P); if (!q) { q = P.clone(); LAGE.set(P, q); } const fertig = q.fertig || (q.fertig = new Set()); for (const i of schacht) if (!fertig.has(i)) { fertig.add(i); q.setZ(i, q.getZ(i) + 4); } N.setAttribute('position', q); } else if (LAGE.has(P)) N.setAttribute('position', LAGE.get(P));
    N.setIndex(B); N.computeBoundingBox(); N.computeBoundingSphere(); N.userData = { ...g.userData, shared: true, fern: undefined }; return N;
  };
  const parts = []; for (const p of e.parts) { const geo = hohl(p.geo); if (!geo) continue; const q = { ...p, geo }; if (p.stufen) q.stufen = p.stufen.map(s => s === p.geo ? geo : s ? hohl(s) : s); if (geo.userData.fern) delete geo.userData.fern; parts.push(q); }
  lib[name] = { ...e, parts }; return true;
}

// ---------------------------------------------------------------- Sternendecke: vier Dreiecke, Muster aus Reihen fünfzackiger Goldsterne, dazwischen Himmelsbilder
const HIMMEL = { q0: 26.45, y0: 3.3, hoch: 38.57 };
function decke(uni) {
  const P = [], U = [], { q0, y0, hoch } = HIMMEL, l = Math.hypot(q0, hoch - y0); for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { P.push(ax * q0, y0, az * q0, bx * q0, y0, bz * q0, 0, hoch, 0); U.push(-q0, 0, q0, 0, 0, l); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const m = new THREE.ShaderMaterial({ name: 'Sternendecke', side: THREE.DoubleSide, uniforms: uni, vertexShader: 'varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; varying vec3 vP; uniform float uZeit, uKampf; uniform vec3 uTon;
      float h2(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float rau(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float stern(vec2 p, float r){ float a = atan(p.x, p.y), s = 1.2566371; a = abs(mod(a + s * 0.5, s) - s * 0.5); float l = length(p); vec2 q = l * vec2(sin(a), cos(a)); vec2 A = vec2(0.0, r), B = 0.42 * r * vec2(sin(s * 0.5), cos(s * 0.5)), e = B - A; return (e.x * (q.y - A.y) - e.y * (q.x - A.x)) / length(e); }
      void main(){
        float w = fwidth(vU.y) + fwidth(vU.x) * 0.5, wolke = rau(vU * 0.16) * 0.6 + rau(vU * 0.41 + 7.0) * 0.4, tief = smoothstep(0.0, 34.0, vU.y);
        vec3 c = mix(vec3(0.010, 0.026, 0.110), vec3(0.018, 0.060, 0.230), wolke) * mix(1.25, 0.75, tief);
        float band = exp(-pow((vU.y - 15.0 - 3.0 * sin(vU.x * 0.13)) * 0.21, 2.0)); c += band * wolke * vec3(0.03, 0.12, 0.17);
        c += vec3(0.34, 0.15, 0.05) * exp(-vU.y * 0.26) * (0.55 + 0.25 * sin(vU.x * 0.8)); c *= 0.86 + 0.28 * rau(vU * 3.1);
        // Sternreihen
        float g = 1.72; vec2 z = vec2(vU.x / g, vU.y / (g * 0.86)); z.x += mod(floor(z.y), 2.0) * 0.5; vec2 i = floor(z), f = (fract(z) - 0.5) * vec2(g, g * 0.86); float r = h2(i + 3.0), gr = r > 0.90 ? 0.40 : 0.21 + 0.07 * r;
        float s = stern(f, gr), a = (1.0 - smoothstep(-w, w, s)) * (1.0 - smoothstep(0.16, 0.55, w)); float fun = 0.55 + 0.45 * sin(uZeit * (0.7 + r * 1.9) + r * 40.0); vec3 gold = mix(vec3(0.95, 0.62, 0.20), vec3(1.0, 0.24, 0.07), uKampf * 0.75);
        c = mix(c, gold * (0.42 + 0.62 * fun * fun), a); c += gold * 0.10 * exp(-dot(f, f) * 9.0) * fun; 
        // Funkeln dazwischen
        vec2 k = floor(vU * 1.9), o = fract(vU * 1.9) - 0.5; float q = h2(k + 91.0); if (q > 0.80) { float d = length(o - (vec2(h2(k + 5.0), h2(k + 8.0)) - 0.5) * 0.6); c += vec3(0.55, 0.80, 1.0) * (1.0 - smoothstep(0.0, 0.05 + w, d)) * (0.4 + 0.6 * abs(sin(uZeit * 1.3 + q * 80.0))) * (1.0 - smoothstep(0.1, 0.40, w)); }
        // Vier Löcher, aus denen der Sand in die Ecken rieselt (Orte wie in baueSonnenhalle): abgeplatzter Putz, dunkler Bruch, Risse
        vec2 lo = vec2(abs(vP.z) - 14.78, (vP.y - 6.98) * 1.25); float lr = length(lo); if (lr < 2.6 && abs(vP.x) > abs(vP.z)) { float la = atan(lo.y, lo.x), zack = rau(vec2(la * 2.6 + sign(vP.x) * 7.0, 3.0 + sign(vP.z) * 5.0)) * 0.42 + rau(lo * 5.0 + 9.0) * 0.16, u = lr - zack;
          float riss = (1.0 - smoothstep(0.02, 0.05 + w, abs(rau(vec2(la * 1.9, lr * 1.6)) - 0.5) * lr * 0.55)) * (1.0 - smoothstep(0.9, 2.4, lr)); c = mix(c, c * 0.18, riss * 0.85);
          vec3 stein = vec3(0.30, 0.17, 0.07) * (0.55 + 0.75 * rau(lo * 7.0)); c = mix(c, stein, 1.0 - smoothstep(0.52 - w, 0.52 + w, u)); c = mix(c, vec3(0.014, 0.008, 0.004), 1.0 - smoothstep(0.17 - w, 0.24 + w, u)); }
        // Sonnenkranz an der Spitze
        float sp = length(vP.xz); c += mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.25, 0.08), uKampf) * (0.55 * exp(-sp * 0.42) + 0.10 * exp(-sp * 0.10) * (0.6 + 0.4 * sin(atan(vP.x, vP.z) * 16.0)));
        c = mix(c, c * vec3(1.9, 0.42, 0.62) + vec3(0.035, 0.0, 0.006) * (0.6 + 0.4 * sin(uZeit * 2.1 - vU.y * 0.35)), uKampf * 0.85); gl_FragColor = vec4(c * mix(vec3(1.0), uTon, 0.5), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(g, m); o.name = 'sternendecke'; return o;
}
// ---------------------------------------------------------------- Lichtkegel der Barke: Kegel zum Medaillon, schmaler Strahl zur Spitze
function kegel(uni) {
  const T = [[1.75, 12.4, 4.7, 0.05, 1], [0.35, 37.0, 1.7, 15.2, 0.8]], P = [], N = [], K = [], I = [], S = 28; for (const [r1, y1, r0, y0, k] of T) { const o = P.length / 3; for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (const [r, y, v] of [[r1, y1, 1], [r0, y0, 0]]) { P.push(c * r, y, s * r); N.push(c, 0, s); K.push(v, k, i / S); } } for (let i = 0; i < S; i++) { const a = o + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('kegel', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ name: 'Lichtkegel', side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uni,
    vertexShader: 'attribute vec3 kegel; varying vec3 vK, vN, vS; void main(){ vK = kegel; vec4 w = modelMatrix * vec4(position, 1.0); vN = normal; vS = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vK, vN, vS; uniform float uZeit, uKampf;
      void main(){ vec3 s = normalize(vS); float f = abs(dot(normalize(vN), normalize(vec3(s.x, 0.0, s.z) + 1e-4))); f = f * f * (3.0 - 2.0 * f); float a = vK.z * 6.2831853, st = 0.62 + 0.20 * sin(a * 7.0 + uZeit * 0.21) + 0.18 * sin(a * 12.0 - uZeit * 0.33);
        float h = mix(0.018, 0.085, vK.x * vK.x) * smoothstep(0.0, 0.10, vK.x) * vK.y * mix(1.0, 0.6, uKampf); gl_FragColor = vec4(mix(vec3(1.0, 0.76, 0.40), vec3(1.0, 0.30, 0.12), uKampf) * f * st * h, 1.0);
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(g, m); o.name = 'lichtkegel'; o.renderOrder = 6; return o;
}
// ---------------------------------------------------------------- Sand: Röhren, an denen Körner hinabrieseln
function sandfaelle(l, uni) {
  const P = [], K = [], I = [], S = 9, H = 8; for (const q of l) { const o = P.length / 3; for (let j = 0; j <= H; j++) { const t = j / H, r = q.r0 + (q.r1 - q.r0) * t, y = q.y0 + (q.y1 - q.y0) * t, v = (q.vor || 0) * Math.sqrt(t); for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2; P.push(q.x + Math.cos(a) * r * (q.breit || 1) * Math.cos(q.rot || 0) + Math.sin(q.rot || 0) * (Math.sin(a) * r + v), y, q.z - Math.cos(a) * r * (q.breit || 1) * Math.sin(q.rot || 0) + Math.cos(q.rot || 0) * (Math.sin(a) * r + v)); K.push(i / S * q.n, (q.y0 - y), q.dicht); } } for (let j = 0; j < H; j++) for (let i = 0; i < S; i++) { const a = o + j * (S + 1) + i, b = a + S + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('sand', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ name: 'Sandfall', side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: uni, vertexShader: 'attribute vec3 sand; varying vec3 vK; void main(){ vK = sand; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vK; uniform float uZeit, uKampf; uniform vec3 uTon; float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float r(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float y = sqrt(vK.y + 0.04) * 2.6 - uZeit * 2.1, a = r(vec2(vK.x * 9.0, y * 1.7)) * 0.6 + r(vec2(vK.x * 23.0, y * 4.0 + 5.0)) * 0.4, k = r(vec2(vK.x * 60.0, y * 14.0)); float d = smoothstep(0.22, 0.62, a) * vK.z; if (d < 0.03) discard;
        vec3 c = mix(vec3(0.42, 0.24, 0.09), vec3(0.98, 0.72, 0.36), a * 0.75 + k * 0.35) * mix(vec3(1.0), vec3(1.0, 0.62, 0.45), uKampf) * uTon; gl_FragColor = vec4(c * 0.9, d);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(g, m); o.name = 'sandfall'; o.renderOrder = 4; return o;
}

// Alles in die Welt setzen. sichtbar(cx, cy, cz): sieht man von hier in die Halle?
export function baueSonnenhalle(A, group, y0, { leicht = false, sichtbar = () => true, ton = [1, 1, 1] } = {}) {
  const g = new THREE.Group(); g.name = 'sonnenhalle'; g.position.set(A.x, y0, A.z); group.add(g); LICHTTON.value.setRGB(...ton); const uni = { uZeit: RFT, uKampf: KAMPF, uTon: LICHTTON };
  g.add(decke(uni)); const licht = kegel(uni); g.add(licht);
  const D = (sx, sz, l, d) => [sx * d * Math.SQRT1_2 + l * sz * Math.SQRT1_2, sz * d * Math.SQRT1_2 - l * sx * Math.SQRT1_2], L = A.sand.map(q => ({ x: -Math.sin(q.rot) * q.q, z: -Math.cos(q.rot) * q.q, rot: q.rot, y0: 2.86, y1: 0.62, r0: 0.17, r1: 0.26, breit: 1.35, vor: 0.05, n: 2, dicht: 1.0 }));
  for (const [sx, sz, s] of [[-1, -1, 1], [1, -1, -1], [1, 1, 1], [-1, 1, -1]]) { const [x, z] = D(sx, sz, s * 6.3, 27.2), q = Math.max(Math.abs(x), Math.abs(z)); L.push({ x, z, y0: 3.3 + (26.45 - q) * 35.27 / 26.45, y1: 1.28, r0: 0.05, r1: 0.15, n: 1, dicht: 0.85 }); }
  g.add(sandfaelle(L, uni));
  let barke = null; const b = lib.AR4_Barke; if (b) { barke = new THREE.Group(); for (const p of b.parts) barke.add(new THREE.Mesh(p.geo, p.mat)); barke.name = 'sonnenbarke'; g.add(barke); }
  for (const o of g.children) if (o !== barke) { o.matrixAutoUpdate = false; o.updateMatrix(); }
  return { gruppe: g, update(dt, t, cam) { const an = sichtbar(cam.x, cam.y, cam.z); g.visible = an; if (!an || !barke) return; barke.position.y = A.barke.y + Math.sin(t * 0.55) * 0.32; barke.rotation.set(Math.sin(t * 0.41) * 0.035, t * 0.06, Math.sin(t * 0.47 + 1) * 0.03); } };
}
