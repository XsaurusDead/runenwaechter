// Lichthöfe: weiche Lichtkreise auf dem Boden unter Laternen, Fackeln, Feuern und Kristallen. Alle Kreise einer Ebene sind ein Netz mit einem Stoff;
// sie folgen dem Gelände (ein kleines Stück zur Kamera gerückt, damit keine Bodenwelle durchstößt) und flackern leise. Echte Lampen beleuchten nur die nächste Umgebung des Spielers, die Lichthöfe sieht man schon von weitem.
import * as THREE from 'three';
import { RFT } from './rfmove.js';
import { kacheln } from './cells.js';

const RINGE = 4, ECKEN = 14;
// quellen: [{ x, z, r (Radius in Metern), c (Farbe), k (Stärke), feuer }] · hoehe(x, z): sichtbarer Boden
export function lichthoefe(parent, quellen, { hoehe, kraft = 0.3, weit = 70, verdeckt = null }) {
  if (!quellen.length || kraft <= 0) return null;
  const P = [], C = [], U = [], I = [], f = new THREE.Color();
  quellen.forEach((q, nr) => {
    const o = P.length / 3; f.set(q.c); const punkt = (x, z, u, v) => { P.push(x, hoehe(x, z) + 0.035, z); C.push(f.r * q.k, f.g * q.k, f.b * q.k); U.push(u, v, nr * 1.7 % 6.28, q.feuer ? 1 : 0.25); };
    punkt(q.x, q.z, 0, 0); for (let j = 1; j <= RINGE; j++) for (let i = 0; i < ECKEN; i++) { const a = (i + (j % 2) * 0.5) / ECKEN * Math.PI * 2, u = Math.cos(a) * j / RINGE, v = Math.sin(a) * j / RINGE; punkt(q.x + u * q.r, q.z + v * q.r, u, v); }
    for (let i = 0; i < ECKEN; i++) { I.push(o, o + 1 + (i + 1) % ECKEN, o + 1 + i); for (let j = 1; j < RINGE; j++) { const a = o + 1 + (j - 1) * ECKEN + i, b = o + 1 + (j - 1) * ECKEN + (i + 1) % ECKEN; I.push(a, b, a + ECKEN, b, b + ECKEN, a + ECKEN); } }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('farbe', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('hof', new THREE.Float32BufferAttribute(U, 4)); g.setIndex(I);
  const m = kacheln(parent, g, new THREE.ShaderMaterial({ uniforms: { t: RFT, kraft: { value: kraft }, weit: { value: weit } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: 'attribute vec3 farbe; attribute vec4 hof; varying vec3 vF; varying vec2 vU; uniform float t, weit; void main(){ vU = hof.xy; vec4 w = modelMatrix * vec4(position, 1.0); float d = distance(w.xyz, cameraPosition); w.xyz += (cameraPosition - w.xyz) / d * min(0.25, d * 0.025); vF = farbe * (1.0 - smoothstep(weit * 0.6, weit, d)) * (1.0 + hof.w * (0.07 * sin(t * 9.0 + hof.z * 3.0) + 0.05 * sin(t * 21.0 + hof.z * 7.0))); gl_Position = d < weit ? projectionMatrix * viewMatrix * w : vec4(2.0, 2.0, 2.0, 1.0); }',
    fragmentShader: 'varying vec3 vF; varying vec2 vU; uniform float kraft; void main(){ float d = min(1.0, length(vU)), a = (1.0 - d * d) * (1.0 - d) * (0.55 + 0.45 * (1.0 - d)); gl_FragColor = vec4(vF * a * kraft, 1.0); }' }), 20, verdeckt, null, weit);
  m.name = 'lichthoefe'; m.renderOrder = -1; return m;
}
