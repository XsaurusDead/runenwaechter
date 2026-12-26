// Ebene 5: zeichnet den Weg vom Startraum zum Schwarzen Tor nach dem Plan aus gang5.js. Säulenwände in zwei bis drei Reihen übereinander, eine geschlossene
// Felsschale dahinter, hängende Säulen an der Decke, Lava unter Damm und Brücke, Lavafälle mit Drachenköpfen, Einrichtung und Augen, die aus dem Fels starren.
import * as THREE from 'three';
import { lib, StaticBatch } from './assets.js';
import { TEILE5, umriss, imRaum, imOffen, imGang, deckenhoehe } from './gang5.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), eu = new THREE.Euler(), qu = new THREE.Quaternion();
const mat = (x, y, z, kipp, yaw, roll, s) => new THREE.Matrix4().compose(V(x, y, z), qu.setFromEuler(eu.set(kipp, yaw, roll, 'YXZ')).clone(), Array.isArray(s) ? V(...s) : V(s, s, s));
const netz = (g, m, o = {}) => { const n = new THREE.Mesh(g, m); n.matrixAutoUpdate = false; n.frustumCulled = o.sicht ?? true; n.renderOrder = o.ordnung || 0; return n; };

// Felsschale: Raster von 1 m über allen Räumen; der vordere Rand (z = 84) bleibt offen, dort führt der Hals in die große Halle. Decke mit gemeinsamen Ecken (weich), Wände an jeder Rasterkante, Stufe zwischen Lavaschlucht und festem Boden
function schale(y0, LAVA_Y, stoff) {
  const X0 = -34, Z0 = 84, W = 74, H = 121, P = 1.1, da = new Uint8Array(W * H), tief = new Uint8Array(W * H), pos = [], idx = [], ecke = new Map();
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X0 + i + 0.5, z = Z0 + j + 0.5; if (!imRaum(x, z, P)) continue; da[j * W + i] = 1; if (imOffen(x, z) || [[P, 0], [-P, 0], [0, P], [0, -P]].some(([a, b]) => imOffen(x + a, z + b))) tief[j * W + i] = 1; }
  const at = (F, i, j) => i >= 0 && j >= 0 && i < W && j < H ? F[j * W + i] : 0, hoch = (i, j) => { const x = X0 + i, z = Z0 + j; return y0 + deckenhoehe(x, z, 2.6) + 1.25 + 0.55 * Math.sin(x * 0.9 + z * 0.4) * Math.sin(z * 0.8 - x * 0.3) + 0.35 * Math.sin(x * 2.1 + z * 1.7); };
  const v = (i, j) => { const k = j * (W + 1) + i; let n = ecke.get(k); if (n === undefined) { n = pos.length / 3; pos.push(X0 + i, hoch(i, j), Z0 + j); ecke.set(k, n); } return n; }, wand = (i, j, a, b, u, o) => { const n = pos.length / 3; pos.push(X0 + i, u, Z0 + j, X0 + a, u, Z0 + b, X0 + a, o ?? hoch(a, b), Z0 + b, X0 + i, o ?? hoch(i, j), Z0 + j); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (!at(da, i, j)) continue; const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1), t = at(tief, i, j), u = t ? LAVA_Y - 0.6 : y0 - 0.3; idx.push(a, b, c, b, d, c);
    for (const [p, q, x0, z0, x1, z1] of [[-1, 0, i, j + 1, i, j], [1, 0, i + 1, j, i + 1, j + 1], [0, -1, i, j, i + 1, j], [0, 1, i + 1, j + 1, i, j + 1]]) { if (j + q < 0) continue; if (!at(da, i + p, j + q)) wand(x0, z0, x1, z1, u); else if (t && !at(tief, i + p, j + q)) wand(x0, z0, x1, z1, LAVA_Y - 0.6, y0 - 0.03); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return netz(g, stoff);
}
// Lava unter Damm, Kessel und Brücke: Raster von 1,5 m, ufer = Nähe zur Wand (dort glüht sie heller)
function lavaboden(LAVA_Y, stoff) {
  const C = 1.5, X0 = -11, Z0 = 127, pos = [], ufer = [], idx = [], ecke = new Map(), v = (i, j) => { const k = j * 200 + i; let n = ecke.get(k); if (n === undefined) { const x = X0 + i * C, z = Z0 + j * C; n = ufer.length; pos.push(x, LAVA_Y, z); ufer.push(imRaum(x, z, -1.4) ? 0 : 0.7); ecke.set(k, n); } return n; };
  for (let j = 0; j < 27; j++) for (let i = 0; i < 35; i++) { const x = X0 + (i + 0.5) * C, z = Z0 + (j + 0.5) * C; if (![[0, 0], [C, 0], [-C, 0], [0, C], [0, -C]].some(([a, b]) => imOffen(x + a, z + b))) continue; const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('ufer', new THREE.Float32BufferAttribute(ufer, 1)); g.setIndex(idx); return netz(g, stoff);
}
// Glutschein: weiche Lichtvorhänge steigen an den Kanten über der Lava auf
function glutschein(y0, LAVA_Y, U) {
  const P = [], O = []; let v = null; umriss(false, 1.3, 0.55, (x, z, nx, nz, t, neu) => { if (!imOffen(x, z)) { v = null; return; } if (!neu && v && Math.hypot(v[0] - x, v[1] - z) < 2.4) for (const [q, k] of [[v, 0], [[x, z], 0], [[x, z], 1], [v, 0], [[x, z], 1], [v, 1]]) { P.push(q[0], k ? y0 + 3.4 : LAVA_Y, q[1]); O.push(q[0] + q[1], k); } v = [x, z]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(O, 2));
  return netz(g, new THREE.ShaderMaterial({ name: 'Glutschein', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: U.t, uFeld: U.feld }, vertexShader: 'varying vec2 vU; varying float vD; void main(){ vU = uv; vec4 q = modelViewMatrix * vec4(position, 1.0); vD = -q.z; gl_Position = projectionMatrix * q; }',
    fragmentShader: 'uniform float t; uniform sampler2D uFeld; varying vec2 vU; varying float vD; void main(){ float n = texture2D(uFeld, vec2(vU.x * 0.045, vU.y * 0.22 - t * 0.035)).g * 0.7 + texture2D(uFeld, vec2(vU.x * 0.11 + 0.3, vU.y * 0.4 - t * 0.07)).b * 0.5, a = pow(1.0 - vU.y, 1.6) * (0.25 + n * n * 1.5) * smoothstep(0.6, 3.0, vD); gl_FragColor = vec4(vec3(1.0, 0.30, 0.05) * a * 0.42, 1.0); }' }), { ordnung: 3 });
}
// Augen im Fels: schmale Schlitze, die aufgehen, blinzeln und verschwinden, wenn man ihnen nahe kommt. Ein Zeichenbefehl
function augen(L, t) {
  const P = [], O = [], S = []; L.forEach(([x, y, z, nx, nz], i) => { const r = 0.62 + (i * 0.37 % 1) * 0.4, tx = -nz, tz = nx, w = [i * 0.618 % 1, i * 0.377 % 1]; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(x + nx * 0.42 + tx * a * r, y + b * r * 0.42, z + nz * 0.42 + tz * a * r); O.push(a, b); S.push(...w); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(O, 2)); g.setAttribute('sa', new THREE.Float32BufferAttribute(S, 2));
  const m = new THREE.ShaderMaterial({ name: 'Felsaugen', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t }, vertexShader: 'attribute vec2 sa; varying vec2 vU, vS; varying float vN; void main(){ vU = uv; vS = sa; vec4 q = modelViewMatrix * vec4(position, 1.0); vN = -q.z; gl_Position = projectionMatrix * q; }',
    fragmentShader: `uniform float t; varying vec2 vU, vS; varying float vN; void main(){ float da = smoothstep(4.0, 7.5, vN) * smoothstep(34.0, 22.0, vN), wach = smoothstep(-0.35, 0.15, sin(t * 0.21 + vS.x * 40.0)), lid = wach * (1.0 - smoothstep(0.985, 1.0, sin(t * 1.7 + vS.y * 60.0)));
      vec2 p = vec2(abs(vU.x) - 0.46, vU.y); p.y -= p.x * 0.42; float weit = 0.30 * lid * (1.0 - smoothstep(0.0, 0.34, abs(p.x)) * 0.9), schlitz = smoothstep(weit, weit * 0.35, abs(p.y)) * step(0.01, lid) * smoothstep(0.36, 0.26, abs(p.x)); vec2 b = vec2(sin(t * 0.33 + vS.y * 20.0) * 0.10, 0.0); float iris = exp(-dot((p - b) * vec2(5.5, 3.0), (p - b) * vec2(5.5, 3.0))), pup = smoothstep(0.018, 0.045, abs(p.x - b.x));
      float hof = exp(-dot(p * vec2(3.2, 4.5), p * vec2(3.2, 4.5))) * 0.20 * lid; vec3 c = vec3(1.0, 0.20, 0.03) * schlitz * (0.55 + 0.5 * iris) + vec3(1.0, 0.72, 0.20) * schlitz * iris * pup * 1.2 + vec3(0.9, 0.12, 0.02) * hof; gl_FragColor = vec4(c * da, 1.0); }` });
  return netz(g, m, { ordnung: 4 });
}

const GROSS = /^(Rippen|DammTor|Seelenorgel|Hoellenglocke|Dornenranke|Knochenbaum|Rad|Rippenbogen|Rueckgrat|Schaedelportal|Gebeinhaufen|Kettenpfeiler|Kettenanker|Kettenvorhang|Seelenkaefig|Dornenbogen|Klauenfackel|Klauenbecken|Hoellenwaechter|Titan|Speier|Runenobelisk|Hoellenwand|Lavafenster|Feuerauge|Hoellenorgel|Fallgittertor|Lavaspeier|Lavarinne)$/;   // große Stücke: bleiben länger fein

export function baueGang(L, c) {
  const { F, group, licht, y0, LAVA_Y, fein, wurf, U } = c, G = L.gangplan, g = new THREE.Group(); g.name = 'gang5'; g.matrixAutoUpdate = false; group.add(g);
  const stein = (n, x, y, z, yaw, s, zelle = '') => { if (lib['GT_' + n]) F.add('GT_' + n, mat(x, y, z, 0, yaw, 0, s), zelle); };
  // Wände: Säulen in Reihen übereinander, jede obere etwas zurückgesetzt. Über Lava beginnt die unterste am Lavaspiegel
  let nr = 0; umriss(true, 1.7, 0, (x, z, nx, nz, t) => {
    if (z < 80) return; const hals = t.n === 'hals', yaw = Math.atan2(-nx, -nz), h = deckenhoehe(x - nx * 0.4, z - nz * 0.4, 0.1), art = () => 'Wand' + (nr++ % 7 === 3 ? 3 : 1 + nr % 2); let u = t.offen ? LAVA_Y - y0 - 0.35 : -0.06, k = 0;
    while (u < h - 0.6 && k < 4) { const s = hals ? 1.0 : 1.12 + 0.22 * wurf(), w = 0.12 + Math.min(k, 2) * 0.28 + (hals ? 0 : (wurf() - 0.5) * 0.22); stein(art(), x + nx * w, y0 + u, z + nz * w, yaw, [1.12, s, 1.05], 'gang' + k); u += 5.4 * s; k++; }
  });
  // Sturz: wo ein hoher Raum in einen niedrigeren Gang übergeht, hängen Säulen über der Öffnung wie Zähne
  for (const t of TEILE5) if (t.k === 'k') { const n = Math.round(2 * Math.PI * t.ar / 1.5); for (let i = 0; i < n; i++) { const a = i / n * 6.283, nx = Math.sin(a), nz = Math.cos(a), x = t.x + nx * t.ar, z = t.z + nz * t.ar; if (!imRaum(x + nx * 0.6, z + nz * 0.6, 0.3)) continue; const u = deckenhoehe(x + nx * 1.4, z + nz * 1.4, 0.3), o = deckenhoehe(x - nx * 0.8, z - nz * 0.8, 0); if (!u || o - u < 0.9) continue; const l = o - u + 1.6 + wurf() * 0.9; stein('Wand' + (1 + (nr++ % 3)), x + nx * 0.5, y0 + o + 0.6, z + nz * 0.5, Math.atan2(-nx, -nz), [1.0, -l / 5.7, 1.0], 'sturz'); } }
  // Decke: hängende Säulen, in den Kuppeln der Kammern höher
  for (let z = 80.9; z < 203; z += 2.35) for (let x = -31; x < 39; x += 2.35) { const h = deckenhoehe(x, z, 0.5); if (!h) continue; const eng = h < 7, s = eng ? 1.05 : 1.42 + 0.34 * wurf(); if (eng) { for (const a of [-1.55, 0, 1.55]) if (imRaum(a, z, 1.2)) for (const b of [-0.6, 0.6]) stein(wurf() < 0.5 ? 'Decke1' : 'Decke2', a, y0 + h - 0.05 + wurf() * 0.25, z + b, Math.floor(wurf() * 2) * Math.PI, 1, 'gang'); x = 2.6; continue; } stein(wurf() < 0.5 ? 'Decke1' : 'Decke2', x + (wurf() - 0.5) * 0.5, y0 + h + 0.55 + wurf() * 0.9, z + (wurf() - 0.5) * 0.5, wurf() * 6, [s, s * (0.9 + wurf() * 0.5), s], 'decke'); }
  g.add(schale(y0, LAVA_Y, c.felsstoff(0x7d7170, 0.17)), lavaboden(LAVA_Y, c.lava));

  // Lavafälle: Auslass, bei den großen ein Drachenkopf, Felsen am Fuß
  const faelle = G.faelle.map(f => ({ a: Math.atan2(-f.nx, -f.nz), rad: -0.25, mx: f.x, mz: f.z, w: f.w, top: f.top, seed: f.seed, nx: f.nx, nz: f.nz, nurMaul: true }));
  for (const f of faelle) { const big = f.w > 4, k = f.w / 2, yaw = f.a + Math.PI, an = (d, q = 0) => [f.mx - f.nx * d - f.nz * q, f.mz - f.nz * d + f.nx * q]; { const [x, z] = an(0.62); stein('Falllippe', x, f.top + 0.45, z, yaw, [k, big ? k * 0.8 : 1.2, big ? k * 0.8 : 1.1]); } if (big) { const m = c.maul(f), [x, z] = an(m.rad + 0.02); stein('FallMaul', x, m.y, z, yaw, m.s); }
    for (const s of [-1, 1]) { const [x, z] = an(0.1, (f.w * 0.5 + (big ? 1.2 : 0.7)) * s); stein('Fels' + (1 + ((f.seed * 3 + s + 6) | 0) % 3), x, LAVA_Y + 0.4, z, f.seed + s, big ? 1.35 : 0.8); } licht.push({ x: f.mx + f.nx * 1.2, y: LAVA_Y + 6, z: f.mz + f.nz * 1.2, r: 8 + f.w * 1.5, c: big ? [1.7, 0.66, 0.18] : [0.95, 0.36, 0.09] }); }
  g.add(c.faelle(faelle, (a, rad) => V(Math.sin(a) * rad, 0, Math.cos(a) * rad), fein));
  { const O = []; for (let i = 0; i < 400 && O.length < (fein ? 46 : 24); i++) { const x = -10 + wurf() * 50, z = 128 + wurf() * 36; if (imOffen(x, z) && !imGang(x, z, 0.9) && imRaum(x, z, -0.8)) O.push([x, LAVA_Y - 0.02, z, 0.3 + wurf() * 0.7]); } g.add(c.blasen(O, wurf)); }
  c.leuchten(faelle.flatMap(f => [f.mx + f.nx * 0.8, LAVA_Y + 1.0, f.mz + f.nz * 0.8, ...(f.w > 4 ? [f.mx + f.nx * 1.4, f.top, f.mz + f.nz * 1.4] : [])]), 0xff5a14, 10, 0.26, g);

  // Einrichtung: kipp lehnt an der Wand, hoch hängt an der Decke, um steht auf dem Kopf, tief steht in der Lava
  const gross = new StaticBatch({ stufen: fein ? [18, 48, 100] : [13, 26, 46, 84], verdeckt: c.verdeckt, grob: !fein }), unten = V(0, -1, 0);
  for (const o of G.schmuck) { const y = (o.tief ? LAVA_Y : y0) + (o.y || 0) + (o.hoch || 0); if (o.von) { const a = V(...o.von), d = V(...o.bis).sub(a), l = d.length(); if (lib['GT_' + o.n]) gross.add('GT_' + o.n, new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(unten, d.divideScalar(l)), V(o.s, l / 21.6, o.s)), 'k' + o.von[2]); continue; }
    if (GROSS.test(o.n)) { if (lib['GT_' + o.n]) gross.add('GT_' + o.n, mat(o.x, y, o.z, 0, o.rot, o.um || 0, o.s), o.n + Math.round(o.x) + '_' + Math.round(o.z)); continue; }
    if (o.kipp || Array.isArray(o.s)) { if (lib['GT_' + o.n]) F.add('GT_' + o.n, mat(o.x, y, o.z, o.kipp || 0, o.rot, 0, o.s)); } else c.fest(o.n, o.x, y, o.z, o.rot, o.s); }
  for (const [x, y, z, r, f] of G.licht) licht.push({ x, y, z, r, c: f });
  gross.build(g);
  const B = new StaticBatch({ stufen: fein ? [17, 44, 90] : [7, 18, 36, 62], verdeckt: c.verdeckt, grob: !fein }); G.bauten.forEach((o, i) => { if (lib[o.n]) B.add(o.n, mat(o.x, o.y + (/Medaillon/.test(o.n) ? 0.012 : 0), o.z, 0, o.rot, o.kipp || 0, o.s), o.kipp !== undefined ? 's' + i : 'g' + Math.floor(o.x / 9) + '_' + Math.floor(o.z / 9)); }); B.build(g);
  const blick = augen(G.augen, U.t); g.add(blick, glutschein(y0, LAVA_Y, U));

  // Grollen im Berg: alle halbe Minute bebt es leise, Staub und Steinchen rieseln von der Decke
  let wann = 14, bebt = 0; const p = V();
  return { gruppe: g, update(dt, cam, fx) {
    const da = cam.z > 86; blick.visible = da; if (!da) return; wann -= dt; if (wann < 0) { wann = 24 + Math.random() * 22; bebt = 1.7; c.ton('grollen', 0.5); }
    if (bebt > 0) { bebt -= dt; if (fx && Math.random() < dt * 26) for (let i = 0; i < 6; i++) { const x = cam.x + (Math.random() - 0.5) * 13, z = cam.z + (Math.random() - 0.5) * 13; if (!imRaum(x, z, -0.6)) continue; fx.emit(p.set(x, y0 + deckenhoehe(x, z) - 1.2, z), 5, Math.random() < 0.4 ? 0x8a6a58 : 0x5a4a44, { speed: 0.5, life: 1.5, gravity: 6, spread: 0.5 }); break; } }
  } };
}
