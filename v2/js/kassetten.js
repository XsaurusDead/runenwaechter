// Bemalte Kassettendecke unter der Empore des Schlosses: zwischen je zwei Balken ein vertieftes Feld mit Holzrahmen, Perlstab und einem Sternbild auf Lapisblau.
// Das Licht der Laternen ist in die Ecken gerechnet (die Decke liegt im Schatten der Hallenlichter), flackert je Laterne für sich, und das Blattgold glitzert, wenn man den Kopf bewegt.
// Ein Netz, ein Zeichenaufruf. Bilder: stages/26-feinschliff-2/Quelle/kassetten.py
import * as THREE from 'three';
const W = 2048, H = 2240, FELD = 1024, HOLZ = [2048, 2208], PERL = [2209, 2239];   // Aufteilung der Bildtafel in Pixeln (PC-Fassung)

// r0, r1: Innen- und Außenrand · y: Unterkante · n: Felder rundum · balken: halbe Balkenbreite · lampen: [[x, y, z], …] · zeit: { value } in Sekunden
export function kassettendecke({ r0, r1, y, n = 32, balken = 0.12, lampen, zeit, leicht }) {
  const P = [], N = [], T = [], L = [], F = [], I = [], ku = leicht ? 5 : 10, kv = leicht ? 6 : 12, q = new THREE.Vector3(), m = new THREE.Vector3();
  // Querschnitt des Rahmens von der Balkenkante nach innen: [Abstand vom Rand, Höhe über der Unterkante, Normale (nach innen, nach unten), Streifen, Lage im Streifen]
  const O = [[0, 0, 0, 1, 0, 0], [0.095, 0, 0, 1, 0, 0.52]], bogen = leicht ? 3 : 6;
  O.push([0.095, 0, 1, 0, 0, 0.52], [0.095, 0.022, 1, 0, 0, 0.62]);   // Stufe
  for (let i = 0; i <= bogen; i++) { const w = i / bogen * Math.PI / 2; O.push([0.095 + 0.052 * Math.sin(w), 0.022 + 0.052 * (1 - Math.cos(w)), Math.sin(Math.PI / 2 - w) * 0.35 + Math.sin(w) * 0.9, Math.cos(w) * 0.9 + 0.25, 0, 0.62 + 0.38 * i / bogen]); }   // Hohlkehle
  const pb = leicht ? 2 : 4; for (let i = 0; i <= pb; i++) { const w = i / pb * Math.PI; O.push([0.147 + 0.013 * (1 - Math.cos(w)), 0.074 - 0.013 * Math.sin(w), -Math.cos(w), Math.sin(w), 1, i / pb]); }   // Perlstab
  const TIEF = 0.074, INNEN = 0.171;
  const punkt = (am, s, t, hoch, nx, nz, ny, u, v, ph) => {   // s: Bogenlage in Metern von der Feldmitte, t: Radius; nx/nz: Normale im Feld (Bogen, Radius), ny: nach unten
    const a = am + s / t, ca = Math.cos(a), sa = Math.sin(a), l = Math.hypot(nx, nz, ny) || 1; P.push(ca * t, y + hoch, sa * t); N.push((-sa * nx + ca * nz) / l, -ny / l, (ca * nx + sa * nz) / l); T.push(u, v);
    let h = 0; q.set(P.at(-3), P.at(-2), P.at(-1)); let weit = 9, pf = ph; for (const [x, yy, z, f] of lampen) { m.set(x, yy, z).sub(q); const d = m.length(); if (d > 4) continue; h += Math.max(0.10, (m.x * N.at(-3) + m.y * N.at(-2) + m.z * N.at(-1)) / d) / (0.28 + d * d) * Math.min(1, 1.6 - 0.4 * d); if (d < weit) { weit = d; pf = f; } }
    L.push(h, pf); return P.length / 3 - 1;
  };
  for (let i = 0; i < n; i++) {
    const am = i / n * Math.PI * 2, halb = (t) => Math.PI / n * t - balken, bild = [0, 2, 1, 3][i % 4], bu = (bild % 2) * FELD, bv = (bild >> 1) * FELD;
    // vier Seiten des Rahmens, auf Gehrung
    const ecke = (d, k) => { const t = k === 0 || k === 3 ? r0 + d : r1 - d; return [(k === 0 || k === 1 ? -1 : 1) * (halb(t) - d), t]; };
    for (let k = 0; k < 4; k++) {
      const kn = [[1, 0], [0, -1], [-1, 0], [0, 1]][k], teile = leicht ? 3 : 6; let vor = null;
      for (const [d, h, ni, nu, art, lage] of O) {
        const [s0, t0] = ecke(d, k), [s1, t1] = ecke(d, (k + 1) % 4), reihe = [], len = Math.hypot(s1 - s0, t1 - t0), [v0, v1] = art ? PERL : HOLZ;
        for (let j = 0; j <= teile; j++) { const f = j / teile; reihe.push(punkt(am, s0 + (s1 - s0) * f, t0 + (t1 - t0) * f, h, kn[0] * ni, kn[1] * ni, nu, (len * f / (art ? 1.25 : 1.6) + i * 0.37 + k * 0.21), 1 - (v0 + (v1 - v0) * (0.06 + 0.88 * lage)) / H, i)); }
        if (vor && vor.art === art) for (let j = 0; j < teile; j++) { const a = vor.reihe[j], b = vor.reihe[j + 1], c = reihe[j], e = reihe[j + 1]; I.push(a, b, c, b, e, c); }
        vor = { reihe, art };
      }
    }
    // das bemalte Feld
    const nr = []; for (let b = 0; b <= kv; b++) for (let a = 0; a <= ku; a++) { const t = r0 + INNEN + (r1 - r0 - 2 * INNEN) * b / kv, s = (a / ku * 2 - 1) * (halb(t) - INNEN); nr.push(punkt(am, s, t, TIEF, 0, 0, 1, (bu + 6 + (FELD - 12) * a / ku) / W, 1 - (bv + 6 + (FELD - 12) * b / kv) / H, i)); }
    for (let b = 0; b < kv; b++) for (let a = 0; a < ku; a++) { const e = nr[b * (ku + 1) + a], f = nr[b * (ku + 1) + a + 1], g = nr[(b + 1) * (ku + 1) + a], h = nr[(b + 1) * (ku + 1) + a + 1]; I.push(e, f, g, f, h, g); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); geo.setAttribute('aLicht', new THREE.Float32BufferAttribute(L, 2)); geo.setIndex(I);
  const mat = new THREE.MeshBasicMaterial({ color: 0x3a2618, fog: false, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.kZeit = zeit;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aLicht; varying vec2 vLicht; varying vec3 vOrt; varying vec3 vNor;').replace('#include <project_vertex>', '#include <project_vertex>\n  vLicht = aLicht; vOrt = (modelMatrix * vec4(position, 1.0)).xyz; vNor = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float kZeit; varying vec2 vLicht; varying vec3 vOrt; varying vec3 vNor;\nfloat kWurf(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }')
      .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
  { vec3 kB = diffuseColor.rgb; float kP = vLicht.y * 2.4, kF = 0.93 + 0.045 * sin(kZeit * 7.3 + kP) + 0.035 * sin(kZeit * 11.9 + kP * 1.7) + 0.02 * sin(kZeit * 2.1 + kP * 0.6);
    float kGold = smoothstep(0.03, 0.16, kB.r - kB.b * 1.15) * smoothstep(0.10, 0.30, kB.r) * (1.0 - step(0.0139, vMapUv.y) * step(vMapUv.y, 0.0862)); vec3 kV = normalize(cameraPosition - vOrt);
    vec3 kL = vec3(0.165, 0.142, 0.135) + vec3(1.0, 0.66, 0.34) * vLicht.x * 2.0 * kF; diffuseColor.rgb = kB * kL;
    // Blattgold: Glanz der Halle, der mit dem Blick wandert, und einzelne Körner, die aufblitzen
    float kS = pow(0.5 + 0.5 * sin(dot(vOrt.xz, vec2(3.1, 2.3)) + kV.x * 9.0 + kV.z * 7.0 + kZeit * 0.35), 6.0); vec2 kQ = vOrt.xz * 42.0, kZ = floor(kQ); float kW = kWurf(kZ), kK = pow(max(0.0, sin(kW * 6.283 + kZeit * (0.5 + kW * 1.3) + kV.x * 14.0 + kV.z * 11.0)), 24.0) * step(0.72, kWurf(kZ + 7.0)) * smoothstep(0.5, 0.1, length(fract(kQ) - 0.5));
    diffuseColor.rgb += kGold * kB * vec3(1.0, 0.80, 0.50) * (0.10 + 0.55 * kS + 1.6 * kK); }
#endif`);
  };
  new THREE.TextureLoader().load('assets/mondschloss/Kassetten' + (leicht ? '_mobil' : '') + '.webp', t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; mat.map = t; mat.color.set(0xffffff); mat.needsUpdate = true; }, undefined, () => console.warn('Kassetten fehlen'));
  const netz = new THREE.Mesh(geo, mat); netz.matrixAutoUpdate = false; netz.name = 'Kassettendecke'; return netz;
}
