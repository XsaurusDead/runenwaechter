// Raumlicht des Schlosses: Das Licht aller Lampen eines Raums wird beim Laden einmal in die Ecken der festen Netze gerechnet (mit weichen Schatten der Möbel).
// So darf jeder Raum viele Lampen haben, ohne dass die Brille sie Bild für Bild rechnen muss, und durch eine offene Tür sieht man den Nachbarraum in seinem eigenen Licht.
// Dazu die Sichtprüfung: Was hinter einer geschlossenen Tür oder außerhalb des Türausschnitts liegt, wird nicht gezeichnet.
import * as THREE from 'three';
import { eigenesMat } from './assets.js';
import { NAH, nahkorn } from './nahbild.js';

const STOFF = new Map(), OHNE = new Map(), HELL = 3.2;   // HELL: hellster Wert, den eine Ecke tragen kann
export const FLACKER = { value: 0 };
export const LICHTZEIT = { value: 0 };
function schreibe(s) {
  s.uniforms.uFlacker = FLACKER;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 licht; attribute vec4 richt; varying vec4 vRL; varying vec3 vRD;')
    .replace('#include <project_vertex>', `#include <project_vertex>\nvRL = vec4(licht.rgb * licht.rgb * ${HELL.toFixed(1)}, licht.a); vRD = mat3(viewMatrix) * mat3(modelMatrix) * richt.xyz;`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlacker; varying vec4 vRL; varying vec3 vRD;')
    .replace('#include <lights_fragment_begin>', `
      { float rl = length(vRD); vec3 rd = vRD / max(rl, 1e-3), rv = normalize(vViewPosition), rh = normalize(rd + rv); float rk = min(1.0, rl);
        float rg = 0.55 + 0.45 * dot(nonPerturbedNormal, rd), rn = 0.55 + 0.45 * dot(normal, rd); vec3 rL = vRL.rgb * (1.0 + vRL.a * uFlacker);
        float relief = mix(1.0, clamp(rn / max(rg, 0.12), 0.35, 1.7), rk);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * rL * relief;
        // Gold und lackiertes Holz glänzen im Lampenlicht
        float gold = smoothstep(0.16, 0.40, diffuseColor.r - diffuseColor.b) * smoothstep(0.24, 0.5, diffuseColor.r), h = max(dot(normal, rh), 0.0), fr = pow(1.0 - max(dot(normal, rv), 0.0), 4.0);
        reflectedLight.indirectDiffuse += rL * rk * (gold * vec3(1.0, 0.80, 0.46) * (pow(h, 26.0) * 0.95 + 0.10) + vec3(0.9, 0.85, 0.8) * pow(max(dot(mix(nonPerturbedNormal, normal, 0.6), rh), 0.0), 48.0) * 0.13) + rL * fr * 0.05; }`)
    .replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '');
  if (NAH.brille) nahkorn(s, '', 0.55);   // Brille: feine Körnung aus der Nähe
}
// Stoff eines Bausteins für das Raumlicht (gemeinsam für alle Räume). farbig: mit Eckfarbe, damit das Spiel Tapeten und Tücher einfärben kann
export function raumstoff(mat, farbig = false) {
  const k = mat.uuid + (farbig ? '|f' : ''); let m = STOFF.get(k); if (m) return m;
  if (!mat.isMeshLambertMaterial || mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile && mat.userData.sippe !== 'nahkorn') { STOFF.set(k, mat); return mat; }   // bewegte Teile behalten ihren Stoff und bekommen die beweglichen Lichter
  m = eigenesMat(mat); m.userData = { shared: true, sippe: 'raum' }; if (farbig) m.vertexColors = true; m.onBeforeCompile = schreibe; m.customProgramCacheKey = () => 'raumlicht' + NAH.brille; m.name = mat.name + '_raum';
  STOFF.set(k, m); if (farbig) OHNE.set(m, mat); return m;
}
export const istRaumstoff = (m) => m.onBeforeCompile === schreibe;
// Einfärbung (Tapeten, Polster, Tücher) in das Licht der Ecken rechnen: dann genügt je Bausatz ein Stoff ohne Eckfarben
export function falteFarbe(mesh) {
  const roh = OHNE.get(mesh.material), C = mesh.geometry.attributes.color; if (!roh) return;
  if (C) { const L = mesh.geometry.attributes.licht.array; for (let i = 0, o = 0; i < C.count; i++, o += 4) { const r = C.getX(i), g = C.getY(i), b = C.getZ(i); if (r > 0.999 && g > 0.999 && b > 0.999) continue; L[o] = L[o] * Math.sqrt(r) + 0.5; L[o + 1] = L[o + 1] * Math.sqrt(g) + 0.5; L[o + 2] = L[o + 2] * Math.sqrt(b) + 0.5; } mesh.geometry.deleteAttribute('color'); }
  mesh.material = raumstoff(roh);
}

// ---------------------------------------------------------------- Licht in die Ecken rechnen
// lampen: [{ x, y, z, c: [r, g, b], k: Kraft, r: Größe der Lichtquelle, feuer: 0…1 }], raum: { oben: [r, g, b], unten: [r, g, b], kasten: [x0, y0, z0, x1, y1, z1] }
// sperren: Kästen [x0, y0, z0, x1, y1, z1] oder ein Gitter aus gitterAus() gegen Durchscheinen
export function gitterAus(netze, zelle = 0.25) {   // welche Raumwürfel gefüllt sind (aus den Dreiecken der Möbel)
  const B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const n of netze) { const P = n.pos; for (let i = 0; i < P.length; i += 3) for (let q = 0; q < 3; q++) { if (P[i + q] < B[q]) B[q] = P[i + q]; if (P[i + q] > B[q + 3]) B[q + 3] = P[i + q]; } }
  const N = [0, 1, 2].map(q => Math.max(1, Math.ceil((B[q + 3] - B[q]) / zelle) + 1)); if (!netze.length || N[0] * N[1] * N[2] > 6e6) return null;
  const D = new Uint8Array(N[0] * N[1] * N[2]), setz = (x, y, z) => { D[(Math.floor((z - B[2]) / zelle) * N[1] + Math.floor((y - B[1]) / zelle)) * N[0] + Math.floor((x - B[0]) / zelle)] = 1; };
  for (const { pos: P, idx: I, von = 0, zahl } of netze) for (let t = von; t < von + (zahl ?? I.length); t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, l = Math.max(Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), Math.hypot(P[a] - P[c], P[a + 1] - P[c + 1], P[a + 2] - P[c + 2]), Math.hypot(P[c] - P[b], P[c + 1] - P[b + 1], P[c + 2] - P[b + 2])), n = Math.min(24, Math.ceil(l / (zelle * 0.8)));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = n ? i / n : 0, v = n ? j / n : 0, w = 1 - u - v; setz(P[a] * w + P[b] * u + P[c] * v, P[a + 1] * w + P[b + 1] * u + P[c + 1] * v, P[a + 2] * w + P[b + 2] * u + P[c + 2] * v); }
  }
  return { B, N, D, zelle };
}
function durch(g, ax, ay, az, bx, by, bz) {   // wie viel Licht kommt von b nach a (1 = frei)
  const { B, N, D, zelle } = g, dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz), n = Math.min(40, Math.floor((l - 0.45) / (zelle * 0.9))); if (n < 1) return 1; let t = 0;
  const s = zelle * 0.9 / l, sx = dx * s / zelle, sy = dy * s / zelle, sz = dz * s / zelle; let x = (ax - B[0]) / zelle, y = (ay - B[1]) / zelle, z = (az - B[2]) / zelle;
  for (let i = 0; i < n; i++) { x += sx; y += sy; z += sz; if (x < 0 || y < 0 || z < 0 || x >= N[0] || y >= N[1] || z >= N[2]) continue; if (D[((z | 0) * N[1] + (y | 0)) * N[0] + (x | 0)] && ++t > 2) return 0.2; }
  return t === 0 ? 1 : t === 1 ? 0.62 : 0.36;
}
// Netz mit fertiger Weltlage beleuchten. geo braucht position und normal; lage: Matrix eines beweglichen Teils in Ruhe (Türblatt), sonst null
export function belichte(geo, lampen, raum, gitter = null, lage = null, ton = null) {
  const P = geo.attributes.position, NO = geo.attributes.normal, n = P.count, L = new Uint8Array(n * 4), R = new Int8Array(n * 4), m = lage?.elements, dreh = lage ? new THREE.Matrix3().getNormalMatrix(lage).elements : null, zur = lage ? new THREE.Matrix3().setFromMatrix4(lage).invert().elements : null;
  const [ur, ug, ub] = raum.unten, [or, og, ob] = raum.oben, M = lampen.length, y0 = raum.boden ?? 0;
  for (let i = 0; i < n; i++) {
    let x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = NO.getX(i), b = NO.getY(i), c = NO.getZ(i);
    if (m) { const X = x, Y = y, Z = z, A = a, E = b, C = c; x = m[0] * X + m[4] * Y + m[8] * Z + m[12]; y = m[1] * X + m[5] * Y + m[9] * Z + m[13]; z = m[2] * X + m[6] * Y + m[10] * Z + m[14]; a = dreh[0] * A + dreh[3] * E + dreh[6] * C; b = dreh[1] * A + dreh[4] * E + dreh[7] * C; c = dreh[2] * A + dreh[5] * E + dreh[8] * C; }
    const nl = Math.hypot(a, b, c) || 1; a /= nl; b /= nl; c /= nl;
    const q = 0.5 + 0.5 * b, bod = 0.82 + 0.18 * Math.min(1, Math.max(0, (y - y0) * 1.6 + (b > 0.6 ? 0.55 : 0))); let r = ur + (or - ur) * q, g = ug + (og - ug) * q, bl = ub + (ob - ub) * q, dx = 0, dy = 0.0, dz = 0, w = 0, fe = 0;
    r *= bod; g *= bod; bl *= bod;
    for (let k = 0; k < M; k++) {
      const l = lampen[k], ex = l.x - x, ey = l.y - y, ez = l.z - z, d2 = ex * ex + ey * ey + ez * ez; if (d2 > l.w2) continue; const d = Math.sqrt(d2) || 1e-3, nl2 = (a * ex + b * ey + c * ez) / d; let f = Math.max(0, nl2 * 0.82 + 0.18); if (f <= 0) continue;
      const rand = 1 - d2 / l.w2; f *= l.k * rand * rand / (l.r + d2); if (f < 0.004) continue; if (gitter && f > 0.02) f *= durch(gitter, x + a * 0.34, y + b * 0.34, z + c * 0.34, l.x, l.y, l.z);
      r += l.c[0] * f; g += l.c[1] * f; bl += l.c[2] * f; dx += ex / d * f; dy += ey / d * f; dz += ez / d * f; w += f; fe += f * (l.feuer || 0);
    }
    if (ton) { r *= ton[0]; g *= ton[1]; bl *= ton[2]; }
    const o = i * 4, S = (v) => Math.min(255, Math.sqrt(Math.max(0, v) / HELL) * 255 + 0.5); L[o] = S(r); L[o + 1] = S(g); L[o + 2] = S(bl); const ges = w + 0.35; L[o + 3] = Math.min(255, fe / ges * 255);
    if (zur) { const X = dx, Y = dy, Z = dz; dx = zur[0] * X + zur[3] * Y + zur[6] * Z; dy = zur[1] * X + zur[4] * Y + zur[7] * Z; dz = zur[2] * X + zur[5] * Y + zur[8] * Z; }
    R[o] = dx / ges * 127; R[o + 1] = dy / ges * 127; R[o + 2] = dz / ges * 127;
  }
  geo.setAttribute('licht', new THREE.BufferAttribute(L, 4, true)); geo.setAttribute('richt', new THREE.BufferAttribute(R, 4, true)); return geo;
}
// Flache Böden und Decken feiner unterteilen, damit Licht und Schatten darauf nicht in großen Dreiecken stehen
export function teile(geo, kante) {
  let G = geo.index ? geo.toNonIndexed() : geo.clone(); const namen = Object.keys(G.attributes), E = {}; for (const n of namen) E[n] = []; const A = namen.map(n => G.attributes[n]), pos = G.attributes.position;
  const v = (i) => A.map(a => { const o = []; for (let k = 0; k < a.itemSize; k++) o.push(a.getComponent(i, k)); return o; }), pi = namen.indexOf('position'), mitte = (a, b) => a.map((q, k) => q.map((w, j) => (w + b[k][j]) / 2)), d2 = (a, b) => (a[pi][0] - b[pi][0]) ** 2 + (a[pi][1] - b[pi][1]) ** 2 + (a[pi][2] - b[pi][2]) ** 2, K = kante * kante;
  const aus = (a) => a.forEach((q, k) => E[namen[k]].push(...q)), rek = (a, b, c, t) => { const p = d2(a, b), q = d2(b, c), r = d2(c, a), m = Math.max(p, q, r); if (m <= K || t > 9) { aus(a); aus(b); aus(c); return; } if (m === p) { const e = mitte(a, b); rek(a, e, c, t + 1); rek(e, b, c, t + 1); } else if (m === q) { const e = mitte(b, c); rek(a, b, e, t + 1); rek(a, e, c, t + 1); } else { const e = mitte(c, a); rek(a, b, e, t + 1); rek(e, b, c, t + 1); } };
  for (let i = 0; i < pos.count; i += 3) rek(v(i), v(i + 1), v(i + 2), 0);
  const O = new THREE.BufferGeometry(); namen.forEach((n, k) => O.setAttribute(n, new THREE.Float32BufferAttribute(E[n], A[k].itemSize))); O.userData.shared = true; return verschweisst(O);
}
function verschweisst(g) {   // gleiche Ecken zusammenlegen
  const N = Object.keys(g.attributes), n = g.attributes.position.count, M = new Map(), I = [], neu = []; for (let i = 0; i < n; i++) { let k = ''; for (const a of N) { const A = g.attributes[a]; for (let q = 0; q < A.itemSize; q++) k += Math.round(A.getComponent(i, q) * 4096) + ','; } let j = M.get(k); if (j === undefined) { j = neu.length; M.set(k, j); neu.push(i); } I.push(j); }
  const O = new THREE.BufferGeometry(); for (const a of N) { const A = g.attributes[a], F = new Float32Array(neu.length * A.itemSize); neu.forEach((i, j) => { for (let q = 0; q < A.itemSize; q++) F[j * A.itemSize + q] = A.getComponent(i, q); }); O.setAttribute(a, new THREE.BufferAttribute(F, A.itemSize)); } O.setIndex(I); O.userData = g.userData; return O;
}

// ---------------------------------------------------------------- Welche Räume sieht man?
// tueren: [{ von, nach, x, y, z, ry, halb, h, offen (0…1) }]. Ein Raum ist sichtbar, wenn man durch eine Kette offener Türen hineinschauen kann; geprüft wird der Ausschnitt im Winkel.
const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Dazu merkt sich jeder Raum hinter einer Tür die Keile, durch die man ihn sieht (KEILE: Raum -> [[nx, nz, mx, mz], …], zwei senkrechte Ebenen durch das Auge): Zellen, die ganz hinter der
// Wand neben der Tür liegen, zeichnet hinterWand nicht. Vom Laden aus ist das drei Viertel der Halle.
const KEILE = new Map(), AUGE = { x: 1e9, z: 1e9 };
export const hinterWand = (raum) => (cx, cy, cz, B, b) => {
  const K = KEILE.get(raum); if (!K || Math.abs(cx - AUGE.x) + Math.abs(cz - AUGE.z) > 0.4) return false;   // andere Kamera (Spiegel) oder ganz offener Raum: alles zeichnen
  for (const k of K) if (k[0] * (B[k[0] > 0 ? b + 3 : b] - cx) + k[1] * (B[k[1] > 0 ? b + 5 : b + 2] - cz) > 0 && k[2] * (B[k[2] > 0 ? b + 3 : b] - cx) + k[3] * (B[k[3] > 0 ? b + 5 : b + 2] - cz) > 0) return false;
  return true;
};
// Winkel der Türöffnung (alle vier Pfostenkanten, dazu etwas Luft für beide Augen), null: man steht in oder dicht an ihr
function oeffnung(t, cam) {
  const c = Math.cos(t.ry), s = Math.sin(t.ry), dx = cam.x - t.x, dz = cam.z - t.z, v = s * dx + c * dz; if (v > -t.tief - 0.7 && v < 0.7) return null;
  const m = Math.atan2(-dx - s * t.tief / 2, -dz - c * t.tief / 2); let a = 9, b = -9; for (const u of [-t.halb - 0.12, t.halb + 0.12]) for (const w of [0.12, -t.tief - 0.12]) { const q = norm(Math.atan2(c * u + s * w - dx, -s * u + c * w - dz) - m); a = Math.min(a, q); b = Math.max(b, q); } return [m + a - 0.02, m + b + 0.02];
}
export function sichtbareRaeume(start, cam, fx, fz, tueren, weit = 1.25) {
  KEILE.clear(); AUGE.x = cam.x; AUGE.z = cam.z; const offen = new Set([start]);
  const S = new Set([start]), blick = Math.atan2(fx, fz), nah = Math.hypot(fx, fz) < 0.35;   // steil nach oben oder unten: alles gilt
  const geh = (raum, lo, hi, tiefe, keil) => {   // lo, hi: sichtbarer Winkelbereich gegen die Blickrichtung
    for (const t of tueren) { if (t.offen <= 0.004 || (t.von !== raum && t.nach !== raum)) continue; const ziel = t.von === raum ? t.nach : t.von; if (S.has(ziel) && ziel === start) continue;
      const dx = t.x - cam.x, dz = t.z - cam.z, d = Math.hypot(dx, dz); let a = lo, b = hi;
      if (d > 1.9) { const c = Math.cos(t.ry) * t.halb, s = -Math.sin(t.ry) * t.halb, w0 = norm(Math.atan2(dx, dz) - blick), w1 = norm(Math.atan2(dx - c, dz - s) - blick - w0), w2 = norm(Math.atan2(dx + c, dz + s) - blick - w0); a = Math.max(lo, w0 + Math.min(w1, w2) - 0.05); b = Math.min(hi, w0 + Math.max(w1, w2) + 0.05); if (a > b) continue; }
      let k = oeffnung(t, cam); if (!k) k = keil; else if (keil) { const m = (keil[0] + keil[1]) / 2, w = (k[0] + k[1]) / 2, d = norm(w - m) + m - w; k = [Math.max(keil[0], k[0] + d), Math.min(keil[1], k[1] + d)]; if (k[0] >= k[1]) continue; }   // Keil durch alle Türen bis hierher
      S.add(ziel); if (!k || k[1] - k[0] > 3) offen.add(ziel); else { if (!KEILE.has(ziel)) KEILE.set(ziel, []); KEILE.get(ziel).push([Math.cos(k[0]), -Math.sin(k[0]), -Math.cos(k[1]), Math.sin(k[1])]); }
      if (tiefe < 3) geh(ziel, a, b, tiefe + 1, k); }
  };
  geh(start, nah ? -4 : -weit, nah ? 4 : weit, 0, null); for (const r of offen) KEILE.delete(r); return S;
}
