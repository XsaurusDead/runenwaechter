// Himmel für Schloss und Ebenen. Alles Aufwendige ist vorgerechnet (assets/himmel, Werkzeuge: stages/20-himmelszelt/Quelle), im Spiel bleibt je Bildpunkt nur Nachschlagen und Mischen:
//  • Kuppel: Farbverlauf, Sonne mit Strahlenkranz, Halo und Nebensonnen im Frost, Regenbogen am Abend, Federwolken, Wolkendecken von unten, Milchstraße
//  • Wolken: als Volumen gerechnete Haufen, Türme und Linsen auf Karten; jede Karte kennt ihr Licht aus fünf Richtungen und wird von Sonne, Mond und Blitzen richtig beschienen
//  • Gestirne: Mond mit Kratern, fünf Planeten mit Ringen, Monden und Lufthülle, Galaxien, Nebel, Schwarzes Loch mit gekrümmtem Licht, Komet, Sternbilder, Sternschnuppen
//  • Finsternis mit Korona, Fäden und Perlschnur
// Fehlen die Bilder, liefert hatHimmel() false und die Welten zeichnen ihren alten Himmel.
import * as THREE from 'three';
import { weltbilder } from './assets.js';
import { makeRng as zufall } from './rng.js';
import { LUFT, LUFT_GLSL, SCHLEIER, nimmLuft, luftLeicht } from './luft.js';
import { ZELT } from './stimmungen.js';

export const istLeicht = () => LEICHT;
const ORT = 'assets/himmel/', V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), T = {}; let LEICHT = false;
const laeuft = {};
// Bilder holen (je Sitzung einmal). namen: welche; leicht = Quest (halbe Auflösung, eigene Dateien)
export function ladeHimmel(leicht, namen) {
  LEICHT = leicht; if (leicht) luftLeicht();
  return Promise.all(namen.map(n => laeuft[n] ??= new Promise(ok => new THREE.TextureLoader().load(ORT + n + (leicht ? '_m' : '') + (n === 'loch' ? '.png' : '.jpg'), (t) => {
    if (/^(mond|kristalle)$/.test(n)) t.image.rwRoh = true;   // je Farbkanal etwas anderes: packbild.js lässt diese kleinen Bilder ungepackt, sonst bekämen sie Kästchen
    t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = leicht ? 2 : 8; const rund = !/^(wolken|tafel|loch|korona|kristalle)/.test(n); t.wrapS = rund ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = /^(decke|zirrus|dunst)/.test(n) ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.userData.shared = true; weltbilder.add(t); T[n] = t; ok(true); }, undefined, () => { laeuft[n] = null; ok(false); }))));
}
export const hatHimmel = (namen) => namen.every(n => T[n]), bild = (n) => T[n];

const HASH = 'float hz(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n';
// Rundbild nach Richtung abfragen; an der Naht (Länge 0) wechselt die Ableitung, deshalb zwei Wege
const RUND = `vec2 rund(vec3 d){ return vec2(atan(d.z, d.x) / 6.2831853, 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.14159265); }
  vec3 rundbild(sampler2D b, vec3 d){ vec2 u = rund(d); vec2 dx = dFdx(u), dy = dFdy(u); dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5); return textureGrad(b, u, dx, dy).rgb; }\n`;
const VERT = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const dreh = (t, m = new THREE.Matrix3()) => { const a = t * 0.0022, ax = V(0.25, 0.9, 0.36).normalize(), q = new THREE.Matrix4().makeRotationAxis(ax, a); return m.setFromMatrix4(q); };   // Sternenzelt dreht sich sehr langsam um den Himmelspol
const lichtgewicht = (s) => { const l = Math.hypot(s.x, s.z) || 1, w = [0, 1, 2].map(i => Math.max(0, 0.25 + (s.x * Math.cos(i * 2.0944) + s.z * Math.sin(i * 2.0944)) / l)), g = w[0] + w[1] + w[2]; return V(w[0] / g, w[1] / g, w[2] / g); };   // Decken: Licht aus drei Himmelsrichtungen gemischt

// ================================================================ Kuppel
// M: { unten, hor, mitte, zenit (Farben), hm (Höhe der Mitte), sonne: { dir, farbe, r, kranz, hell }, halo, bogen, sterne, zirrus: [Federn, Rippen, Häkchen], zirrusFarbe, schaefchen, decke: 1|2, deckeHell, deckeDunkel, finster, regenschleier }
function kuppel(M, R) {
  const D = {}, S = M.sonne, U = { t: { value: 0 }, luftU: { value: LUFT }, cH: { value: V(...M.hor) }, cM: { value: V(...M.mitte) }, cZ: { value: V(...M.zenit) }, hm: { value: M.hm ?? 0.28 }, sd: { value: S ? V(...S.dir).normalize() : V(0, 1, 0) }, cS: { value: V(...(S?.farbe || [0, 0, 0])) }, sp: { value: new THREE.Vector4(S?.r ?? 0, S?.kranz ?? 1, S?.hell ?? 1, 0) }, dunst: { value: T.dunst }, wind: { value: new THREE.Vector2(...(M.wind || [0.004, 0.002])) }, blitz: { value: [new THREE.Vector4(0, 1, 0, 0), new THREE.Vector4(0, 1, 0, 0)] }, zug: { value: 0 } };
  if (S?.r) D.SONNE = 1; if (M.halo) D.HALO = M.halo.toFixed(2); if (M.bogen) { D.BOGEN = 1; U.bogenK = { value: 0 }; }
  if (M.sterne && T.milch) { D.STERNE = M.sterne.toFixed(2); U.milch = { value: T.milch }; U.dreh = { value: new THREE.Matrix3() }; }
  if (M.zirrus && T.zirrus) { D.ZIRRUS = 1; U.zirrus = { value: T.zirrus }; U.zk = { value: V(...M.zirrus) }; U.zf = { value: V(...(M.zirrusFarbe || [1, 1, 1])) }; }
  const dk = M.schaefchen ? 0 : M.decke; if (dk !== undefined && T['decke_' + dk + '_l']) { D.DECKE = 1; if (dk === 0) D.SCHAEFCHEN = M.schaefchen.toFixed(2); U.dl = { value: T['decke_' + dk + '_l'] }; U.dd = { value: T['decke_' + dk + '_d'] }; U.dw = { value: lichtgewicht(U.sd.value) }; U.dh = { value: V(...M.deckeHell) }; U.du = { value: V(...M.deckeDunkel) }; U.dm = { value: M.deckeMass ?? 0.10 }; }
  const dr = M.deckeRand || [0.02, 0.24]; D.DR0 = dr[0].toFixed(3); D.DR1 = dr[1].toFixed(3); if (M.regenschleier) D.SCHLEIER = M.regenschleier.toFixed(2); if (M.finster) D.FINSTER = 1; if (LEICHT) D.LEICHT = 1;
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, defines: D, uniforms: U, vertexShader: VERT,
    fragmentShader: `uniform float t, hm, zug; uniform vec3 cH, cM, cZ, sd, cS; uniform vec4 sp; uniform sampler2D dunst; uniform vec2 wind; uniform vec4 luftU[7]; uniform vec4 blitz[2]; varying vec3 vP;
      ${HASH}${RUND}${LUFT_GLSL}
      #ifdef STERNE
      uniform sampler2D milch; uniform mat3 dreh;
      #endif
      #ifdef ZIRRUS
      uniform sampler2D zirrus; uniform vec3 zk, zf;
      #endif
      #ifdef DECKE
      uniform sampler2D dl, dd; uniform vec3 dw, dh, du; uniform float dm;
      #endif
      #ifdef BOGEN
      uniform float bogenK; vec3 bogenfarbe(float x){ vec3 c = clamp(vec3(1.0 - abs(x - 0.86) * 3.2, 1.0 - abs(x - 0.52) * 3.4, 1.0 - abs(x - 0.20) * 3.4), 0.0, 1.0); c.r += 0.45 * smoothstep(0.10, 0.0, abs(x - 0.05)); return c * smoothstep(0.0, 0.10, x) * smoothstep(1.0, 0.90, x); }
      #endif
      float weitung(vec3 d, vec4 b){ return b.w * (exp(-(1.0 - dot(d, b.xyz)) * 22.0) + 0.35 * exp(-(1.0 - dot(d, b.xyz)) * 4.0)); }
      void main(){ vec3 d = normalize(vP); float h = max(d.y, 0.0), c = dot(d, sd), s = max(c, 0.0);
        // Grund: vom Dunst am Horizont (gleiche Farbe wie der Nebel der Welt) über die Mitte zum Zenit
        vec3 hor = luftfarbe(cH, d); float a = 1.0 - pow(1.0 - min(h / hm, 1.0), 2.2), b = smoothstep(hm * 0.45, 1.0, h); vec3 col = mix(mix(hor, cM + (hor - cH) * 0.45, a), cZ, b);
        #ifdef FINSTER
        col += vec3(0.62, 0.25, 0.20) * exp(-h * 7.5) * (0.62 + 0.38 * texture2D(dunst, vec2(atan(d.z, d.x) * 0.3183 * 2.0, h * 0.9 + t * 0.001)).r) + vec3(0.20, 0.09, 0.22) * exp(-h * 2.6);   // Dämmerung rund um den ganzen Horizont
        #endif
        #ifdef STERNE
        vec3 st = rundbild(milch, dreh * d); st *= 1.0 - 0.38 * smoothstep(0.35, 1.0, max(st.r, st.b)); col += st * st * 1.25 * STERNE * smoothstep(0.02, 0.35, h) + st * 0.42 * STERNE * smoothstep(0.0, 0.25, h);
        #endif
        #ifdef BOGEN
        { float w = degrees(acos(clamp(-c, -1.0, 1.0))), sch = 0.75 + 0.25 * texture2D(dunst, d.xz * 0.7 + t * 0.002).r; float an = bogenK * sch * smoothstep(-0.02, 0.10, d.y); col += bogenfarbe((w - 40.2) / 2.3) * an * 0.34 + bogenfarbe(1.0 - (w - 50.0) / 3.6) * an * 0.12 + vec3(0.07, 0.065, 0.06) * an * smoothstep(41.0, 30.0, w) - vec3(0.035) * an * smoothstep(42.6, 44.0, w) * smoothstep(50.4, 48.5, w); }
        #endif
        float ang = acos(clamp(c, -1.0, 1.0));
        #ifdef SONNE
        { vec3 u = normalize(cross(sd, vec3(0.0, 1.0, 0.0))), v = cross(u, sd); float w = atan(dot(d, v), dot(d, u)) / 6.2831853;
          float str = texture2D(dunst, vec2(w * 3.0 + t * 0.0022, t * 0.0040)).g * 0.6 + texture2D(dunst, vec2(w * 7.0 - t * 0.0030, 0.37 - t * 0.0052)).b * 0.4; str = smoothstep(0.32, 0.92, str);
          col += cS * (exp(-ang * 26.0) * 0.75 + exp(-ang * 7.0) * 0.26 + str * exp(-ang * 8.5) * 0.34 * sp.y) * sp.z; }
        #ifdef HALO
        { float g = degrees(ang), i = smoothstep(20.6, 21.7, g) * exp(-max(g - 21.7, 0.0) * 0.55), hy = degrees(asin(clamp(d.y, -1.0, 1.0)) - asin(sd.y)), az = degrees(acos(clamp(dot(normalize(d.xz), normalize(sd.xz)), -1.0, 1.0))) * sqrt(max(1.0 - sd.y * sd.y, 0.05)), fl = 0.80 + 0.20 * sin(t * 0.23) * sin(t * 0.31 + 1.0);
          vec3 re = mix(vec3(1.0, 0.34, 0.10), mix(vec3(1.0, 0.86, 0.52), vec3(0.72, 0.88, 1.0), smoothstep(22.2, 24.0, g)), smoothstep(20.9, 22.4, g)); col += re * i * 0.27 * HALO * fl;
          float n = exp(-hy * hy * 0.16), nx = az - 22.8; vec3 nf = mix(vec3(1.0, 0.45, 0.22), mix(vec3(1.0, 0.95, 0.70), vec3(0.75, 0.90, 1.0), smoothstep(0.6, 3.2, nx)), smoothstep(-1.2, 0.5, nx)); col += nf * n * (exp(-nx * nx * 0.55) * 0.75 + step(0.0, nx) * exp(-nx * 0.20) * 0.20) * HALO * fl;
          col += vec3(1.0, 0.94, 0.86) * exp(-pow(degrees(dot(d, u0)) , 2.0) * 0.55) * exp(-abs(hy) * 0.085) * step(0.0, c) * 0.17 * HALO;   // Lichtsäule
          float o = g - 22.3 - pow(abs(degrees(dot(d, u0))) * 0.105, 2.0) * 0.9; col += mix(vec3(1.0, 0.6, 0.4), vec3(0.8, 0.93, 1.0), smoothstep(-0.4, 0.9, o)) * exp(-o * o * 1.5) * step(2.0, hy) * smoothstep(16.0, 4.0, abs(degrees(dot(d, u0)))) * 0.28 * HALO * fl; }
        #endif
        #endif
        #ifdef ZIRRUS
        { vec2 q = d.xz / (d.y + 0.16); vec3 z = texture2D(zirrus, q * 0.115 + wind * t * 0.32 + vec2(zug * 0.10, 0.0)).rgb * zk, z2 = texture2D(zirrus, q.yx * 0.071 + 0.37 - wind * t * 0.19).rgb * zk;
          float m = clamp(z.r + z.g + z.b + (z2.r + z2.b) * 0.55, 0.0, 1.0) * smoothstep(0.03, 0.30, d.y); vec3 zc = zf * (0.80 + 0.20 * m) + cS * (pow(s, 5.0) * 0.30 + pow(s, 40.0) * 0.45); col = mix(col, zc, m * 0.82); }
        #endif
        #ifdef DECKE
        { vec2 q = d.xz / (d.y + 0.17); vec2 w = (texture2D(dunst, q * 0.045 + t * 0.0009).rg - 0.5) * 0.020; vec2 u = q * dm + wind * t + w;
          vec3 l = texture2D(dl, u).rgb, e = texture2D(dd, u).rgb; float li = dot(l, dw);
          #ifdef SCHAEFCHEN
          float fr = texture2D(dunst, q * 0.55 + t * 0.002).b - 0.46, f2 = texture2D(dunst, q * 1.45 - t * 0.003).g - 0.40, oben = smoothstep(0.35, 0.85, d.y), k = clamp(li * 0.95 + e.r * 0.45 + fr * 0.35 + f2 * 0.55, 0.0, 1.0), m = smoothstep(0.14, 1.02 + 0.25 * oben, e.b - (fr * 0.75 + f2 * 0.95) * (1.12 - e.b)) * SCHAEFCHEN * smoothstep(0.05, 0.32, d.y) * (1.0 - 0.30 * oben); vec3 w0 = mix(du, dh, k) + cS * pow(s, 9.0) * (0.25 + 0.6 * (1.0 - e.b)); col = mix(col, w0, m);
          #else
          // zwei Lagen: große Ballen und feine Fetzen, dazu weite helle und dunkle Felder; gegen die Lichtseite reißt die Decke am Horizont auf
          vec2 uw = u + (l.rg - 0.42) * 0.012;
          #ifdef LEICHT
          #define l1 l
          const float gr2 = 0.45;
          #else
          vec3 l1 = texture2D(dl, uw, 1.0).rgb; float gr2 = texture2D(dunst, q * 0.075 - t * 0.0016).g;
          #endif
          vec3 l2 = texture2D(dl, uw * 0.37 + 0.31, 0.8).rgb, e2 = texture2D(dd, uw * 0.37 + 0.31).rgb; float gr = texture2D(dunst, q * 0.030 + t * 0.0012).r;
          float x = (dot(l1, dw) - 0.42) * 3.0 + (li - 0.42) * 1.2 + (dot(l2, dw) - 0.42) * 4.2 + (e.r - 0.42) * 1.6 + (e2.r - 0.42) * 2.4 + (gr - 0.55) * 1.7 + (gr2 - 0.45) * 1.3 - 0.25, k = 0.5 + 0.5 * x / sqrt(1.0 + x * x);
          vec3 w0 = mix(du, dh, k * k * (3.0 - 2.0 * k)); w0 += cS * 0.9 * pow(max(dot(normalize(d.xz), normalize(sd.xz)), 0.0), 3.0) * smoothstep(0.42, 0.05, d.y) * (0.35 + 0.65 * k); float bl = weitung(d, blitz[0]) + weitung(d, blitz[1]); w0 += vec3(0.72, 0.78, 1.0) * bl * (0.20 + 1.25 * e.r + 0.9 * (li - 0.3)) + luftU[6].rgb * 0.30 * e.r;
          col = mix(col, w0, smoothstep(DR0, DR1, d.y + (e2.r - 0.4) * 0.12));
          #endif
          }
        #endif
        #ifdef SCHLEIER
        { float w = atan(d.z, d.x) * 0.3183, f = texture2D(dunst, vec2(w * 2.0 + t * 0.0016, d.y * 0.10 - t * 0.012)).g, g = texture2D(dunst, vec2(w * 1.0 - t * 0.0008, 0.3)).r; col = mix(col, cH * 0.72 + luftU[6].rgb * 0.5, smoothstep(0.42, 0.85, g) * (0.55 + 0.45 * f) * smoothstep(0.36, 0.02, d.y) * SCHLEIER); }   // Regenfahnen unter der Wolke
        #endif
        #ifdef SONNE
        { float r = sp.x, sch = smoothstep(r, r * 0.90, ang), rand = sqrt(max(0.0, 1.0 - pow(min(ang / r, 1.0), 2.0))); col = mix(col, mix(cS * 1.02, vec3(1.0, 1.0, 0.985), 0.35 + 0.65 * rand) + 0.12, sch); }
        #endif
        if (d.y < 0.0) col = mix(col, hor, smoothstep(0.0, -0.03, d.y));
        gl_FragColor = vec4(col + (hz(gl_FragCoord.xy) - 0.5) / 170.0, 1.0); }`.replace(/dot\(d, u0\)/g, 'dot(d, normalize(cross(sd, vec3(0.0, 1.0, 0.0))))') });
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 24), mat); m.renderOrder = 1000; m.frustumCulled = false; m.name = 'Himmelskuppel';   // nach der festen Welt: verdeckter Himmel kostet nichts
  return m;
}

// ================================================================ Haufenwolken auf Karten
const ATLAS = { CB: [0, 0, 0.5, 0.5], T1: [0.5, 0, 0.25, 0.5], T2: [0.75, 0, 0.25, 0.5], M1: [0, 0.5, 0.25, 0.25], M2: [0.25, 0.5, 0.25, 0.25], M3: [0.5, 0.5, 0.25, 0.25], M4: [0.75, 0.5, 0.25, 0.25], H1: [0, 0.75, 0.25, 0.25], H2: [0.25, 0.75, 0.25, 0.25], L1: [0.5, 0.75, 0.25, 0.25], L2: [0.75, 0.75, 0.25, 0.25] };
const VERHAELTNIS = (n) => n[0] === 'T' ? 1 : 0.5;
// W: { liste: [[Art, x, z (−1..1), Höhe m, Breite m, gespiegelt]], hell, schatten, saum, zug: [x, z] m/s, dunst (Schleier in der Ferne), deck }
function wolkenkarten(W, sonne, hor) {
  const n = W.liste.length, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const A = new Float32Array(n * 4), B = new Float32Array(n * 4), Cc = new Float32Array(n * 4); const at = (a) => new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage);
  const L = W.liste.map(([art, x, z, h, b, sp], i) => ({ a: [x * 0.5 + 0.5, z * 0.5 + 0.5, h, b], b: ATLAS[art], c: [VERHAELTNIS(art), sp ? -1 : 1, (i * 0.377) % 1, art === 'CB' || art[0] === 'T' ? 1 : 0] }));
  const aA = at(A), aB = at(B), aC = at(Cc); g.setAttribute('iA', aA); g.setAttribute('iB', aB); g.setAttribute('iC', aC); const FELD = W.feld ?? 560;
  const U = { t: { value: 0 }, zug: { value: new THREE.Vector2() }, A: { value: T.wolken_a }, B: { value: T.wolken_b }, dunst: { value: T.dunst }, sd: { value: sonne }, hell: { value: V(...W.hell) }, schatten: { value: V(...W.schatten) }, saum: { value: V(...(W.saum || W.hell)) }, cH: { value: V(...hor) }, luftU: { value: LUFT }, weit: { value: W.dunst ?? 0.5 }, blitz: { value: [new THREE.Vector4(0, 1, 0, 0), new THREE.Vector4(0, 1, 0, 0)] }, deck: { value: W.deck ?? 1 } };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, uniforms: U,
    vertexShader: `attribute vec4 iA, iB, iC; uniform vec2 zug; uniform vec3 sd; varying vec2 vU; varying vec4 vR; varying vec4 vC; varying vec3 vL; varying vec3 vD; varying float vA; varying float vF;
      void main(){ vec2 p = (fract(iA.xy + zug) - 0.5) * ${(2 * FELD).toFixed(1)}; float w = length(p); vec3 z = vec3(p.x, iA.z, p.y); float l = length(z), k = min(1.0, 440.0 / l); vec3 c = z * k; float g = iA.w * k;
        vec3 zu = -normalize(c), re = normalize(cross(vec3(0.0, 1.0, 0.0), zu)), ob = cross(zu, re); vec3 q = c + re * position.x * g + ob * position.y * g * iC.x;
        vU = vec2(position.x * iC.y + 0.5, 1.0 - position.y); vR = iB; vC = iC; vL = vec3(dot(sd, re) * iC.y, dot(sd, ob), dot(sd, zu)); vD = q; float rand = max(abs(p.x), abs(p.y));
        vA = smoothstep(95.0, 175.0, w) * smoothstep(${FELD.toFixed(1)}, ${(FELD * 0.86).toFixed(1)}, rand); vF = smoothstep(180.0, ${(FELD * 1.15).toFixed(1)}, w);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0); if (vA <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `uniform float t, weit, deck; uniform sampler2D A, B, dunst; uniform vec3 hell, schatten, saum, cH, sd; uniform vec4 luftU[7]; uniform vec4 blitz[2]; varying vec2 vU; varying vec4 vR; varying vec4 vC; varying vec3 vL; varying vec3 vD; varying float vA; varying float vF; ${LUFT_GLSL}
      void main(){ // Quellen: die Oberfläche wallt langsam, oben stärker als an der flachen Unterseite
        vec2 s = vec2(vU.x, vU.y * vC.x); vec2 w = texture2D(dunst, s * 0.9 + vC.z + vec2(t * 0.0016, t * 0.0030)).rb - 0.5, w2 = texture2D(dunst, s * 2.6 - vC.z + vec2(-t * 0.0030, t * 0.0052)).br - 0.5; vec2 u = vU + (w * 0.020 + w2 * 0.0065) * smoothstep(1.0, 0.45, vU.y) * vec2(1.0, 1.0 / vC.x);
        u = clamp(u, 0.004, 0.996); vec2 q = vR.xy + u * vR.zw; vec3 b = texture2D(B, q).rgb; float e = 1.0 - vA, al = smoothstep(0.035 + e * 1.05, 0.90 + e * 0.75, b.b + (w2.x + w.y) * e * 0.5); if (al < 0.004) discard; vec3 a = texture2D(A, q).rgb;
        vec3 L = abs(vL); float li = L.x * (vL.x > 0.0 ? a.r : a.g) + L.y * (vL.y > 0.0 ? a.b : (a.r + a.g) * 0.35) + L.z * (vL.z > 0.0 ? b.r : b.g); li /= L.x + L.y + L.z;
        float um = a.b * 0.55 + (a.r + a.g + b.r) * 0.15, k = clamp(li * 1.22 + um * 0.24 - 0.07, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k); vec3 d = normalize(vD); float s0 = max(dot(d, sd), 0.0);
        vec3 col = mix(schatten, hell, k); col = mix(col, schatten * 0.88, smoothstep(0.55, 1.0, vU.y) * 0.35 * (1.0 - k));   // Unterseite satter
        col += saum * b.g * (pow(s0, 5.0) * 0.55 + pow(s0, 28.0) * 0.9) * (1.15 - 0.8 * al);   // Silberrand, wenn die Sonne dahintersteht
        for (int i = 0; i < 2; i++) { float f = blitz[i].w; if (f > 0.0) { float e = 1.0 - dot(d, blitz[i].xyz); col += vec3(0.80, 0.84, 1.0) * f * (exp(-e * 60.0) * 1.3 + exp(-e * 9.0) * 0.5) * (0.35 + b.g * 1.2 + a.b * 0.4); } }
        vec3 hz = luftfarbe(cH, d); col = mix(col, hz, clamp(vF * weit + smoothstep(0.22, 0.02, d.y) * weit * 0.8, 0.0, 0.93)); gl_FragColor = vec4(col, al * deck); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -12; m.name = 'Wolken'; m.userData.himmel = true;
  let uhr = 0, alt = ''; const zug = V(), zeit = W.zug || [1.1, 0.5];
  const sortiere = () => { const e = L.map((q, i) => { const f = (v) => v - Math.floor(v) - 0.5, x = f(q.a[0] + zug.x), z = f(q.a[1] + zug.y); return [x * x + z * z, i]; }).sort((p, q) => q[0] - p[0]), s = e.map(q => q[1]).join(); if (s === alt) return; alt = s; e.forEach(([, i], k) => { A.set(L[i].a, k * 4); B.set(L[i].b, k * 4); Cc.set(L[i].c, k * 4); }); aA.needsUpdate = aB.needsUpdate = aC.needsUpdate = true; };   // ferne zuerst
  sortiere();
  return { mesh: m, U, update(dt, t) { zug.set(t * zeit[0] / (2 * FELD), t * zeit[1] / (2 * FELD)); U.t.value = t; U.zug.value.set(zug.x, zug.y); if ((uhr -= dt) < 0) { uhr = 1.5; sortiere(); } } };
}

// ================================================================ Gestirne
const zuMitte = new THREE.Matrix4(), NULL = V();
const richtung = (az, el) => V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
// Karte am Himmel: steht senkrecht zur Blickrichtung, g = halbe Breite als Winkel (rad)
// Was seine Lage am Himmel über die Matrix bekommt (Planeten, Monde, Nebel, Komet), darf außerhalb des Blickfelds entfallen: auf der Quest rund 20 Zeichenaufrufe weniger
function karte(geo, mat, az, el, R, g, roll = 0, ordnung = -18) { const m = new THREE.Mesh(geo, mat), d = richtung(az, el); m.position.copy(d).multiplyScalar(R); m.lookAt(NULL); m.rotateZ(roll); m.scale.setScalar(R * Math.tan(g)); m.frustumCulled = true; m.renderOrder = ordnung; m.userData.himmel = true; return m; }
const Q1 = new THREE.PlaneGeometry(2, 2), ADD = { transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
const UVV = 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

// Einzelsterne: Karten (in der Brille gleich groß wie am Bildschirm), funkeln, am Horizont stärker und farbig; die hellsten mit Strahlenkreuz
function sterne(R, n, Z, D, hell = 1) {
  const r = zufall(7), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const P = new Float32Array(n * 4), F = new Float32Array(n * 4), band = V(0.42, 0.55, 0.72).normalize(), v = V();
  for (let i = 0; i < n; i++) { do { v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); } while (v.lengthSq() > 1 || v.lengthSq() < 0.01 || (r() > 0.35 + 0.65 * Math.exp(-((v.clone().normalize().dot(band) / 0.3) ** 2)))); v.normalize(); const m = Math.min(1, 0.10 / Math.pow(1 - r() * 0.992, 0.52)), w = r(), c = w < 0.52 ? [0.74, 0.84, 1] : w < 0.8 ? [1, 0.98, 0.93] : w < 0.95 ? [1, 0.84, 0.62] : [1, 0.62, 0.48]; P.set([v.x, v.y, v.z, m], i * 4); F.set([...c, r()], i * 4); }
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iF', new THREE.InstancedBufferAttribute(F, 4));
  const mat = new THREE.ShaderMaterial({ ...ADD, uniforms: { t: Z, dreh: D, hell: { value: hell } },
    vertexShader: `attribute vec4 iP, iF; uniform float t; uniform mat3 dreh; varying vec2 vQ; varying vec4 vF; varying float vM;
      void main(){ vec3 d = iP.xyz * dreh; vec3 re = normalize(cross(d, vec3(0.0, 1.0, 0.0))), ob = cross(re, d); float m = iP.w, g = 0.0024 + 0.0105 * m * m + (m > 0.62 ? 0.016 * (m - 0.55) : 0.0); vQ = position.xy; vM = m; float tief = smoothstep(0.55, 0.05, d.y), f = 0.5 + 0.5 * sin(t * (1.2 + iF.w * 3.4) + iF.w * 60.0) * sin(t * (0.7 + iF.w * 1.9) + iF.w * 23.0);
        vF = vec4(iF.rgb + tief * 0.25 * vec3(sin(t * 5.1 + iF.w * 90.0), sin(t * 6.3 + iF.w * 70.0), sin(t * 7.7 + iF.w * 50.0)), (1.0 - (0.34 + 0.34 * tief) * f) * smoothstep(0.0, 0.12, d.y) * (0.34 + 0.66 * sqrt(m)));
        gl_Position = projectionMatrix * modelViewMatrix * vec4((d + (re * position.x + ob * position.y) * g) * ${(R * 0.985).toFixed(1)}, 1.0); if (d.y < -0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `uniform float hell; varying vec2 vQ; varying vec4 vF; varying float vM; void main(){ float r = length(vQ); float k = exp(-r * r * (vM > 0.62 ? 46.0 : 7.0)), hof = vM > 0.62 ? exp(-r * 7.0) * 0.22 : 0.0; vec2 a = abs(vQ); float kr = vM > 0.62 ? (exp(-a.x * 60.0) * exp(-a.y * 4.6) + exp(-a.y * 60.0) * exp(-a.x * 4.6)) * 0.62 * (vM - 0.45) : 0.0; float f = (k + hof + kr) * smoothstep(1.0, 0.8, r); gl_FragColor = vec4(mix(vF.rgb, vec3(1.0), k * 0.55) * f * vF.a * hell, 1.0); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -20; m.name = 'Sterne'; m.userData.himmel = true; return m;
}

// Mond: Kugel mit Kratern (Bild: Helligkeit und Neigung), Erdschein auf der Schattenseite, Hof mit farbigen Ringen
function mond(R, dir, g, Z, farbe = [1, 0.97, 0.90]) {
  const G = new THREE.Group(), d = V(...dir).normalize(), wo = d.clone().multiplyScalar(R), fein = LEICHT ? [48, 32] : [128, 80];
  const licht = V(-0.62, 0.30, 0.72).normalize();   // im Bild des Betrachters: gut zu drei Vierteln beleuchtet
  const k = new THREE.Mesh(new THREE.SphereGeometry(1, ...fein), new THREE.ShaderMaterial({ fog: false, depthWrite: false, transparent: true, uniforms: { b: { value: T.mond }, l: { value: licht }, farbe: { value: V(...farbe) } },
    vertexShader: 'varying vec3 vN; void main(){ vN = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D b; uniform vec3 l, farbe; varying vec3 vN; ${RUND}
      void main(){ vec3 n = normalize(vN), a = rundbild(b, n), e = normalize(vec3(-n.z, 0.0001, n.x)), o = cross(e, n); vec3 m = normalize(n + e * (0.5 - a.g) * 2.6 - o * (0.5 - a.b) * 2.6); float r = dot(m, l), q = dot(n, l), i = smoothstep(-0.02, 0.85, r) * smoothstep(-0.12, 0.10, q);
        vec3 c = farbe * (0.34 + 0.80 * a.r) * (0.22 + 0.86 * i); c = mix(vec3(0.045, 0.060, 0.115) * (0.5 + a.r), c, smoothstep(-0.10, 0.22, q * 0.7 + r * 0.3)); float rand = 1.0 - n.z; c += vec3(0.50, 0.62, 0.95) * pow(rand, 3.0) * 0.30 * smoothstep(-0.3, 0.6, q); gl_FragColor = vec4(c, smoothstep(0.0, 0.10, n.z)); }` }));
  k.position.copy(wo); k.lookAt(NULL); k.scale.setScalar(R * Math.tan(g)); k.frustumCulled = true; k.renderOrder = -15; k.userData.himmel = true;
  const hof = new THREE.Mesh(Q1, new THREE.ShaderMaterial({ ...ADD, uniforms: { t: Z, dunst: { value: T.dunst } }, vertexShader: UVV,
    fragmentShader: `uniform float t; uniform sampler2D dunst; varying vec2 vU; void main(){ vec2 q = vU * 2.0 - 1.0; float r = length(q) * 7.0; float n = texture2D(dunst, vU * 0.45 + t * 0.0012).r; vec3 c = vec3(0.62, 0.74, 1.0) * (exp(-max(r - 0.95, 0.0) * 2.1) * 0.40 + exp(-r * 0.62) * 0.16);
      c += vec3(0.95, 0.85, 0.66) * exp(-pow((r - 1.75) * 2.0, 2.0)) * 0.085 * (0.6 + 0.8 * n) + vec3(0.80, 0.42, 0.34) * exp(-pow((r - 2.35) * 2.6, 2.0)) * 0.060 * (0.6 + 0.8 * n) + vec3(0.32, 0.52, 0.95) * exp(-pow((r - 2.95) * 2.4, 2.0)) * 0.050 * (0.6 + 0.8 * n); gl_FragColor = vec4(c * smoothstep(7.0, 4.4, r), 1.0); }` }));
  hof.position.copy(wo).multiplyScalar(1.004); hof.lookAt(NULL); hof.scale.setScalar(R * Math.tan(g) * 7.0); hof.frustumCulled = true; hof.renderOrder = -16; hof.userData.himmel = true; G.add(hof, k); return G;
}

// Planeten: Bildstreifen je Welt (planeten.jpg, 2 × 3 Felder); eigene Drehung, Schattenseite, Lufthülle; Gasriesen: Bänder strömen verschieden schnell
const FELDER = { gas1: [0, 0], gas2: [0.5, 0], gestein: [0, 1 / 3], ozean: [0.5, 1 / 3], lava: [0, 2 / 3] }, HUELLE = { gas1: [1.0, 0.80, 0.55], gas2: [0.72, 0.55, 1.0], gestein: [1.0, 0.62, 0.42], ozean: [0.45, 0.72, 1.0], lava: [1.0, 0.38, 0.14] };
function planetStoff(art, Z, dreh_, ring) {
  return new THREE.ShaderMaterial({ fog: false, depthWrite: false, transparent: true, defines: { ...(art.startsWith('gas') ? { GAS: 1 } : {}), ...(art === 'lava' ? { LAVA: 1 } : {}), ...(art === 'ozean' ? { MEER: 1 } : {}), ...(ring ? { RING: 1 } : {}) },
    uniforms: { t: Z, b: { value: T.planeten }, ringe: { value: T.ringe }, o: { value: new THREE.Vector2(...FELDER[art]) }, w: { value: dreh_ }, sonne: { value: V(0, 0, 1) }, blick: { value: V(0, 0, 1) }, luft: { value: V(...HUELLE[art]) }, dunst: { value: T.dunst } },
    vertexShader: 'varying vec3 vN; void main(){ vN = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t, w; uniform sampler2D b, ringe, dunst; uniform vec2 o; uniform vec3 sonne, blick, luft; varying vec3 vN; ${RUND}
      vec3 hol(float la, float lo){ vec2 u = vec2(lo / 6.2831853, 0.5 - la / 3.14159265), dx = dFdx(u), dy = dFdy(u); dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5); u.x = fract(u.x) * 0.998 + 0.001; u.y = clamp(u.y, 0.004, 0.996); return textureGrad(b, o + u * vec2(0.5, 0.3333), dx * vec2(0.5, 0.3333), dy * vec2(0.5, 0.3333)).rgb; }
      void main(){ vec3 n = normalize(vN); float la = asin(clamp(n.y, -1.0, 1.0)), lo = atan(n.z, n.x) + t * w; vec3 c;
        #ifdef GAS
        float f = fract(t * 0.025), g = fract(f + 0.5), v = sin(n.y * 21.0) * 0.16 + sin(n.y * 9.0 + 1.0) * 0.10; c = mix(hol(la, lo + v * (f - 0.5)), hol(la, lo + v * (g - 0.5)), abs(f * 2.0 - 1.0));
        #else
        c = hol(la, lo);
        #endif
        float l = dot(n, sonne), tag = smoothstep(-0.12, 0.42, l); float rand = 1.0 - max(dot(n, blick), 0.0); vec3 a = c * (0.035 + 1.12 * tag * (0.45 + 0.55 * max(l, 0.0)));
        #ifdef RING   // Schatten der Ringe auf der Kugel
        { float s = -n.y / (abs(sonne.y) < 0.02 ? 0.02 : sonne.y); if (s > 0.0) { float r = (length(n.xz + sonne.xz * s) - 1.32) / 0.98; if (r > 0.0 && r < 1.0) a *= 1.0 - 0.62 * texture2D(ringe, vec2(r, 0.75)).r; } }
        #endif
        #ifdef LAVA
        { float gl = smoothstep(0.22, 0.75, c.r - c.b); a += vec3(1.35, 0.62, 0.20) * c * gl * (0.75 + 0.45 * sin(t * 0.9 + n.x * 9.0 + n.y * 7.0)) * (1.25 - 0.55 * tag); }
        #endif
        #ifdef MEER
        { vec3 h = normalize(sonne + blick); float m = smoothstep(0.12, 0.35, c.b - c.r); a += vec3(1.0, 0.95, 0.85) * pow(max(dot(n, h), 0.0), 60.0) * 0.55 * m; float pol = smoothstep(0.80, 0.90, abs(n.y)) * smoothstep(0.985, 0.93, abs(n.y)); a += vec3(0.20, 1.0, 0.60) * pol * (1.0 - tag) * (0.4 + 0.6 * texture2D(dunst, vec2(lo * 0.6, t * 0.02)).g) * 0.8; }
        #endif
        a = mix(a, luft * (0.10 + 1.0 * tag), pow(rand, 2.4) * 0.72 * smoothstep(-0.35, 0.25, l)); gl_FragColor = vec4(a, smoothstep(1.0, 0.90, rand)); }` });
}
const GRUND = V(-0.55, 0.42, 0.55).normalize();   // Licht der Planeten, vom Betrachter aus gesehen (links oben, etwas von vorn)
function planet(art, R, az, el, g, { speed = 0, w = 0.05, neig = 0.4, ring = false, mond = 0 } = {}, Z) {
  const G = new THREE.Group(), achse = new THREE.Group(), ku = new THREE.Mesh(KUGEL[LEICHT ? 1 : 0] ||= new THREE.SphereGeometry(1, LEICHT ? 40 : 96, LEICHT ? 24 : 60), planetStoff(art, Z, w, ring)); achse.rotation.set(0.30, 0, neig); achse.add(ku); G.add(achse); ku.renderOrder = -16; ku.frustumCulled = true; ku.userData.himmel = true;
  const hu = new THREE.Mesh(Q1, new THREE.ShaderMaterial({ ...ADD, uniforms: { c: { value: V(...HUELLE[art]) } }, vertexShader: UVV, fragmentShader: 'uniform vec3 c; varying vec2 vU; void main(){ vec2 q = (vU * 2.0 - 1.0) * 1.5; float r = length(q), s = 0.55 + 0.45 * dot(normalize(q + 1e-5), normalize(vec2(-0.55, 0.42))); gl_FragColor = vec4(c * exp(-max(r - 0.985, 0.0) * 13.0) * smoothstep(1.5, 1.2, r) * step(0.5, r) * s * 0.34, 1.0); }' })); hu.renderOrder = -17; hu.frustumCulled = true; hu.scale.setScalar(1.5); hu.userData.himmel = true; G.add(hu);
  let ri = null; if (ring) { const S = LEICHT ? 96 : 192; ri = [0, 1].map(vorn => { const m = new THREE.Mesh(new THREE.RingGeometry(1.32, 2.30, S, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false, uniforms: { t: Z, ringe: { value: T.ringe }, sonne: { value: V(0, 0, 1) }, blick: { value: V(0, 0, 1) }, vorn: { value: vorn ? 1 : -1 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t, vorn; uniform sampler2D ringe; uniform vec3 sonne, blick; varying vec3 vP; void main(){ if (dot(vP, blick) * vorn < 0.0) discard; float l = length(vP.xz), r = (l - 1.32) / 0.98; vec3 c = texture2D(ringe, vec2(r, 0.25)).rgb; float d = texture2D(ringe, vec2(r, 0.75)).r; float s = dot(vP, sonne), q = length(vP - sonne * s), sch = s < 0.0 ? smoothstep(0.93, 1.05, q) : 1.0; float a = atan(vP.z, vP.x) + t * 0.10 / (l * sqrt(l)); float fl = 0.90 + 0.10 * sin(a * 60.0 + r * 40.0) * sin(a * 23.0); gl_FragColor = vec4(c * (0.16 + 0.95 * sch) * fl, d * 0.94); }` })); m.renderOrder = vorn ? -15 : -17; m.frustumCulled = true; m.userData.himmel = true; achse.add(m); return m; }); }
  let mo = null; if (mond) { mo = new THREE.Mesh(ku.geometry, new THREE.ShaderMaterial({ fog: false, depthWrite: false, transparent: true, uniforms: { b: { value: T.mond }, sonne: { value: V(0, 0, 1) }, blick: { value: V(0, 0, 1) } }, vertexShader: 'varying vec3 vN; void main(){ vN = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D b; uniform vec3 sonne, blick; varying vec3 vN; ${RUND} void main(){ vec3 n = normalize(vN); float a = rundbild(b, n).r, l = smoothstep(-0.1, 0.6, dot(n, sonne)); gl_FragColor = vec4(vec3(0.86, 0.84, 0.88) * (0.35 + 0.8 * a) * (0.05 + l), smoothstep(0.0, 0.15, dot(n, blick))); }` })); mo.scale.setScalar(mond); mo.frustumCulled = true; mo.renderOrder = -16; mo.userData.himmel = true; G.add(mo); }
  const gr = R * Math.tan(g), M4 = new THREE.Matrix4(), M3 = new THREE.Matrix3(), a = V(), b = V();
  return { G, update(t) { const d = richtung(az + speed * t, el); G.position.copy(d).multiplyScalar(R); G.lookAt(NULL); G.scale.setScalar(gr); achse.updateMatrix(); // Licht und Blick in die Lage der Kugel drehen
      M4.copy(achse.matrix).invert(); M3.setFromMatrix4(M4); a.copy(GRUND).applyMatrix3(M3); b.set(0, 0, 1).applyMatrix3(M3); for (const m of [ku, ...(ri || [])]) { m.material.uniforms.sonne.value.copy(a); m.material.uniforms.blick.value.copy(b); }
      if (mo) { const p = t * 0.10 + az; mo.position.set(Math.cos(p) * 2.1, Math.sin(p) * 0.45, Math.sin(p) * 2.1); mo.renderOrder = mo.position.z > 0 ? -14 : -17; mo.material.uniforms.sonne.value.copy(GRUND); } } };
}
const KUGEL = [];

// Ferne: Galaxien, Nebel, Sternhaufen (tafel.jpg, 4 × 2 Felder), additiv; schimmern, Spiralen drehen sich
function ferne(feld, R, az, el, g, { kipp = 0, roll = 0, dreht = 0, k = 1, wallt = 0 } = {}, Z) {
  const m = karte(Q1, new THREE.ShaderMaterial({ ...ADD, uniforms: { t: Z, b: { value: T.tafel }, dunst: { value: T.dunst }, o: { value: new THREE.Vector2((feld % 4) / 4, (feld >> 2) / 2) }, k: { value: k }, w: { value: dreht }, wa: { value: wallt } }, vertexShader: UVV,
    fragmentShader: `uniform float t, k, w, wa; uniform sampler2D b, dunst; uniform vec2 o; varying vec2 vU; void main(){ vec2 q = vU - 0.5; float a = t * w, c = cos(a), s = sin(a); q = mat2(c, s, -s, c) * q; if (max(abs(q.x), abs(q.y)) > 0.495) discard; vec3 n = texture2D(dunst, vU * 0.8 + vec2(t * 0.004, -t * 0.003)).rgb; q += (n.rg - 0.5) * wa * 0.03; q = clamp(q, -0.495, 0.495) + 0.5; q.y = 1.0 - q.y; vec3 f = texture2D(b, o + q * vec2(0.25, 0.5)).rgb; if (wa > 0.0) f *= smoothstep(0.50, 0.16, length(vU - 0.5) + (texture2D(dunst, vU * 0.55 + o).r - 0.5) * 0.42 + (texture2D(dunst, vU * 1.7 - o).g - 0.5) * 0.16); f *= 1.0 + (n.g - 0.5) * wa * 0.8; gl_FragColor = vec4(f * k, 1.0); }` }), az, el, R, g, roll, -19); m.rotateX(kipp); return m;
}

// Schwarzes Loch: loch.png hält je Bildpunkt fest, wo der gekrümmte Lichtstrahl die Scheibe trifft (links erster, rechts zweiter Treffer: Abstand, cos, sin); hier strömt das Gas
function schwarzesLoch(R, az, el, g, roll, Z) {
  return karte(Q1, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: Z, b: { value: T.loch }, dunst: { value: T.dunst } }, vertexShader: UVV,
    fragmentShader: `uniform float t; uniform sampler2D b, dunst; varying vec2 vU;
      vec4 gas(vec3 h){ vec2 e = h.gb * 2.0 - 1.0; float da = smoothstep(0.30, 0.80, length(e)); if (da < 0.01) return vec4(0.0); e = normalize(e); float r = h.r, a = atan(e.y, e.x), R0 = 2.2 + 6.8 * r, w = 2.4 / (R0 * sqrt(R0)); float f = fract(t * 0.05), g = fract(f + 0.5);   // innen schneller; zwei versetzte Durchgänge halten die Schlieren fein
        float A = (a + w * (f - 0.5) * 20.0) / 6.2831853, B = (a + w * (g - 0.5) * 20.0) / 6.2831853; float n = mix(texture2D(dunst, vec2(A * 2.0, r * 1.7)).g * 0.6 + texture2D(dunst, vec2(A * 4.0, r * 5.0)).g * 0.4, texture2D(dunst, vec2(B * 2.0, r * 1.7)).g * 0.6 + texture2D(dunst, vec2(B * 4.0, r * 5.0)).g * 0.4, abs(f * 2.0 - 1.0));
        float be = min(0.62, sqrt(0.5 / (R0 - 1.0))), dop = sqrt(1.0 - be * be) / (1.0 - be * e.x * 0.98); float hell = da * pow(1.0 - r, 1.5) * smoothstep(0.0, 0.045, r) * (0.30 + 1.35 * n * n + 0.25 * sin(r * 70.0) * n) * dop * dop * dop * 1.65; vec3 c = mix(vec3(1.0, 0.34, 0.09), vec3(1.0, 0.80, 0.52), clamp(hell * 0.9, 0.0, 1.0)); c = mix(c, vec3(0.86, 0.92, 1.0), clamp(hell * 0.55 - 0.45, 0.0, 0.8)); return vec4(c * hell, clamp(hell * 1.6, 0.0, 1.0) * 0.85); }
      void main(){ vec2 q = vU * 2.0 - 1.0; float r = length(q) * 11.0; vec2 u = vec2(vU.x, 1.0 - vU.y); vec4 v = gas(texture2D(b, vec2(u.x * 0.5, u.y)).rgb), h = gas(texture2D(b, vec2(u.x * 0.5 + 0.5, u.y)).rgb); vec3 c = v.rgb + h.rgb * (1.0 - v.a); float al = max(v.a, h.a);
        float sch = smoothstep(2.75, 2.45, r); al = max(al, sch); c += vec3(1.0, 0.82, 0.58) * exp(-pow((r - 2.62) * 9.0, 2.0)) * 0.55 * (1.0 - v.a) + vec3(1.0, 0.45, 0.18) * exp(-r * 0.42) * 0.12 * (1.0 - sch); al = max(al, 0.75 * smoothstep(4.4, 2.6, r)); float e = smoothstep(11.0, 9.0, r); gl_FragColor = vec4((1.0 - exp(-c * 1.5)) * e, al * e); }` }), az, el, R, g, roll, -18);
}

// Komet: Kopf mit grüner Hülle, gerader blauer Gasschweif und gebogener goldener Staubschweif
function komet(R, az, el, g, roll, Z) {
  return karte(Q1, new THREE.ShaderMaterial({ ...ADD, uniforms: { t: Z, dunst: { value: T.dunst } }, vertexShader: UVV,
    fragmentShader: `uniform float t; uniform sampler2D dunst; varying vec2 vU; void main(){ vec2 q = vU - vec2(0.14, 0.50); float x = q.x, r = length(q); vec3 c = vec3(0.60, 1.0, 0.80) * (exp(-r * 95.0) * 1.5 + exp(-r * 26.0) * 0.38) + vec3(1.0) * exp(-r * r * 26000.0);
      if (x > 0.0) { float b1 = 0.006 + x * 0.055, y1 = q.y + x * 0.03; float s = texture2D(dunst, vec2(x * 0.9 - t * 0.030, y1 / b1 * 0.10 + 0.2)).g; c += vec3(0.36, 0.62, 1.0) * exp(-pow(y1 / b1, 2.0)) * exp(-x * 3.4) * (0.35 + 1.0 * s) * 0.80 * smoothstep(0.0, 0.03, x);
        float b2 = 0.010 + x * 0.20, y2 = q.y - x * x * 0.62 - x * 0.05, m = texture2D(dunst, vec2(x * 0.35 - t * 0.006, y2 / b2 * 0.22 + 0.6)).g; c += vec3(1.0, 0.82, 0.56) * exp(-pow(y2 / b2 * (y2 > 0.0 ? 0.9 : 1.6), 2.0)) * exp(-x * 2.6) * (0.55 + 0.7 * m) * 0.50 * smoothstep(0.0, 0.04, x); }
      vec2 e = abs(vU - 0.5) * 2.0; gl_FragColor = vec4(c * smoothstep(1.0, 0.80, max(e.x, e.y)), 1.0); }` }), az, el, R, g, roll, -18);
}

// Sternbilder: zeichnen sich nacheinander selbst an den Himmel und verblassen wieder. Punkte in −1..1, Linienzüge aus Punktnummern
const BILDER = {
  hirsch: [[[-0.62, -0.55], [-0.50, -0.10], [-0.40, 0.18], [0.20, 0.16], [0.42, 0.20], [0.50, -0.12], [0.58, -0.58], [0.10, -0.55], [-0.62, 0.42], [-0.80, 0.36], [-0.60, 0.66], [-0.86, 0.80], [-0.44, 0.84], [-0.40, 0.60], [-0.16, 0.80]], [[0, 1, 2, 3, 4, 5, 6], [3, 7], [2, 8, 9], [8, 10, 11], [10, 12], [8, 13, 14]]],
  drache: [[[-0.95, 0.10], [-0.72, 0.30], [-0.46, 0.20], [-0.20, -0.02], [0.08, -0.06], [0.34, 0.08], [0.58, -0.10], [0.80, -0.34], [0.94, -0.20], [-0.30, 0.52], [0.02, 0.74], [0.16, 0.42], [-0.84, 0.44], [-0.10, -0.40], [0.42, -0.30]], [[0, 1, 2, 3, 4, 5, 6, 7, 8], [2, 9, 10, 11, 4], [9, 3], [1, 12], [3, 13], [5, 14]]],
  krone: [[[-0.70, -0.40], [-0.82, 0.30], [-0.42, -0.02], [-0.36, 0.52], [0, 0.06], [0, 0.72], [0.36, 0.52], [0.42, -0.02], [0.82, 0.30], [0.70, -0.40], [0, -0.48]], [[0, 1, 2, 3, 4, 5], [5, 4, 6, 7, 8, 9, 10, 0]]],
  schluessel: [[[-0.80, -0.62], [-0.45, -0.28], [-0.10, 0.06], [0.22, 0.38], [0.30, 0.70], [0.62, 0.78], [0.78, 0.48], [0.55, 0.26], [-0.64, -0.82], [-0.28, -0.46]], [[0, 1, 2, 3, 4, 5, 6, 7, 3], [0, 8], [1, 9]]],
  zauberer: [[[0, 0.90], [-0.18, 0.46], [0.20, 0.46], [-0.42, 0.38], [0.44, 0.38], [0, 0.20], [-0.34, -0.10], [0.34, -0.10], [-0.44, -0.78], [0.40, -0.78], [0.66, 0.02], [0.74, 0.62], [0.68, -0.72], [0, -0.70]], [[3, 1, 0, 2, 4], [1, 5, 2], [5, 6, 8, 13, 9, 7, 5], [7, 10], [11, 10, 12]]],
  phoenix: [[[0, 0.62], [0.14, 0.82], [0, 0.22], [-0.40, 0.44], [-0.90, 0.70], [-0.62, 0.10], [0.40, 0.44], [0.90, 0.70], [0.62, 0.10], [0, -0.22], [-0.26, -0.80], [0, -0.92], [0.26, -0.80]], [[1, 0, 2, 9, 11], [2, 3, 4, 5, 9], [2, 6, 7, 8, 9], [10, 9, 12]]],
};
function sternbilder(R, orte, Z) {
  const P = [], A = [], B = [], I = []; const setz = (p, a, b) => { P.push(p.x, p.y, p.z); A.push(...a); B.push(...b); return P.length / 3 - 1; };
  orte.forEach(([name, az, el, g, roll], nr) => { const [pt, zuege] = BILDER[name], d = richtung(az, el), re = V().crossVectors(V(0, 1, 0), d).negate().normalize(), ob = V().crossVectors(re, d).negate(); if (ob.y < 0) ob.negate(); const c = Math.cos(roll || 0), s = Math.sin(roll || 0), wo = pt.map(([x, y]) => d.clone().addScaledVector(re, (x * c - y * s) * g).addScaledVector(ob, (x * s + y * c) * g).normalize().multiplyScalar(R * 0.98)); let l = 0;
    const lang = zuege.reduce((q, z) => q + z.slice(1).reduce((u, p, i) => u + wo[p].distanceTo(wo[z[i]]), 0), 0);
    for (const z of zuege) for (let i = 1; i < z.length; i++) { const a = wo[z[i - 1]], b = wo[z[i]], n = V().subVectors(b, a).cross(d).normalize().multiplyScalar(R * 0.0042), w = a.distanceTo(b), k0 = l / lang, k1 = (l + w) / lang; l += w; const o = [[a, -1, 0, k0], [a, 1, 0, k0], [b, 1, 1, k1], [b, -1, 1, k1]].map(([p, sd, u, k]) => setz(p.clone().addScaledVector(n, sd), [sd, u, k, nr], [w / R, 0, 0, 0])); I.push(o[0], o[1], o[2], o[0], o[2], o[3]); }
    pt.forEach((_, i) => { const p = wo[i], e = R * (0.010 + (i * 7 % 5) * 0.0016), o = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => setz(p.clone().addScaledVector(re, x * e).addScaledVector(ob, y * e), [x, y, i / pt.length, nr], [0, 1, i, 0])); I.push(o[0], o[1], o[2], o[0], o[2], o[3]); }); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('b', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I); const N = orte.length;
  const mat = new THREE.ShaderMaterial({ ...ADD, uniforms: { t: Z }, vertexShader: 'attribute vec4 a, b; varying vec4 vA; varying vec4 vB; void main(){ vA = a; vB = b; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t; varying vec4 vA; varying vec4 vB; void main(){ float p = fract(t / ${(N * 15).toFixed(1)} + 0.02 - floor(vA.w + 0.5) / ${N.toFixed(1)}) * ${(N * 15).toFixed(1)};   // jedes Bild 15 s an der Reihe, Nachglühen reicht in das nächste
      float an = smoothstep(0.0, 1.0, p) * smoothstep(17.5, 13.0, p); vec3 c = vec3(0.0);
      if (vB.y > 0.5) { float r = length(vA.xy); c = vec3(0.80, 0.90, 1.0) * (exp(-r * r * 26.0) + exp(-r * 4.5) * 0.30) * smoothstep(1.0, 0.7, r) * (0.34 + an * (0.75 + 0.25 * sin(t * 2.2 + vB.z))); }
      else { float z = p * 0.30 - vA.z, d = vA.y * vB.x, rand = smoothstep(0.0, 0.016, min(d, vB.x - d)), q = exp(-vA.x * vA.x * 9.0); c = vec3(0.50, 0.70, 1.0) * q * rand * an * smoothstep(0.0, 0.03, z) * (0.34 + 1.3 * exp(-z * 14.0)); }
      gl_FragColor = vec4(c, 1.0); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -19; m.userData.himmel = true; return m;
}

// Sternschnuppen: Bögen über den Himmel, Kopf voraus, Schweif verglüht; ab und zu ein ganzer Schauer aus einem Punkt oder eine Feuerkugel, die zerspringt
function schnuppen(R) {
  const N = 10, S = 28, g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let i = 0; i <= S; i++) P.push(i / S, -1, 0, i / S, 1, 0); for (let i = 0; i < S; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.instanceCount = N;
  const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), f = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); for (const q of [a, b, f]) q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', a); g.setAttribute('iB', b); g.setAttribute('iF', f); for (let i = 0; i < N; i++) { a.setXYZW(i, 0, 1, 0, -1e4); b.setXYZW(i, 1, 0, 0, 1); }
  const mat = new THREE.ShaderMaterial({ ...ADD, uniforms: { t: { value: 0 } },
    vertexShader: `attribute vec4 iA, iB, iF; uniform float t; varying vec2 vQ; varying vec4 vF; varying float vK; void main(){ float k = (t - iA.w) / iB.w; vQ = vec2(position.x, position.y); vF = iF; vK = k; float kopf = min(k, 1.0) , u = max(kopf - (1.0 - position.x) * 0.42, 0.0); vec3 d = normalize(mix(iA.xyz, iB.xyz, u)), r = normalize(iB.xyz - iA.xyz), n = normalize(cross(d, r)); float w = (0.0016 + 0.0052 * pow(position.x, 6.0)) * iF.a; gl_Position = projectionMatrix * modelViewMatrix * vec4((d + n * position.y * w) * ${(R * 0.97).toFixed(1)}, 1.0); if (k < 0.0 || k > 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying vec2 vQ; varying vec4 vF; varying float vK; float h(float x){ return fract(sin(x * 91.7) * 437.5); } void main(){ float x = vQ.x, y = vQ.y, an = smoothstep(0.0, 0.08, vK) * smoothstep(1.45, 0.85, vK), kern = exp(-y * y * 14.0), s = pow(x, 2.2); vec3 c = mix(vF.rgb, vec3(1.0), pow(x, 9.0)) * kern * s * (0.55 + 0.5 * h(floor(x * 60.0) + floor(vK * 26.0))); c += vec3(1.0) * exp(-pow((x - 0.965) * 34.0, 2.0)) * exp(-y * y * 3.0) * 1.5 * smoothstep(1.05, 0.9, vK); gl_FragColor = vec4(c * an, 1.0); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -14; m.userData.himmel = true; let nr = 0, naechste = 5 + Math.random() * 6; const plan = [];
  const FARBEN = [[0.62, 0.82, 1], [0.70, 1, 0.82], [1, 0.84, 0.60], [0.86, 0.76, 1]];
  const los = (t, az, el, da, de, dauer, br, c) => { const i = nr++ % N, p = richtung(az, el), q = richtung(az + da, Math.max(0.12, el + de)); a.setXYZW(i, p.x, p.y, p.z, t); b.setXYZW(i, q.x, q.y, q.z, dauer); f.setXYZW(i, ...c, br); a.needsUpdate = b.needsUpdate = f.needsUpdate = true; };
  return { mesh: m, update(dt, t) { mat.uniforms.t.value = t; naechste -= dt;
    if (naechste <= 0) { const az = Math.random() * 6.283, el = 0.55 + Math.random() * 0.55, w = Math.random(); naechste = 6 + Math.random() * 11;
      if (w < 0.16) { naechste += 8; for (let i = 0; i < 8; i++) plan.push([t + i * 0.55 + Math.random() * 0.5, az, el, (Math.random() - 0.5) * 1.2, -0.15 - Math.random() * 0.45, 0.6 + Math.random() * 0.5, 0.8 + Math.random() * 0.6]); }   // Schauer
      else if (w < 0.30) { const s = Math.random() < 0.5 ? -1 : 1; los(t, az, el, s * 0.7, -0.30, 1.6, 2.6, [0.62, 1, 0.74]); for (let i = 0; i < 4; i++) plan.push([t + 1.25 + i * 0.05, az + s * 0.62, el - 0.265, s * (0.10 + Math.random() * 0.14), -0.05 - Math.random() * 0.12, 0.7 + Math.random() * 0.4, 0.8]); }   // Feuerkugel zerspringt
      else los(t, az, el, (Math.random() < 0.5 ? -1 : 1) * (0.30 + Math.random() * 0.35), -0.10 - Math.random() * 0.20, 0.7 + Math.random() * 0.5, 0.9 + Math.random() * 0.8, FARBEN[Math.random() * 4 | 0]); }
    for (let i = plan.length; i--;) if (plan[i][0] <= t) { const [, ...q] = plan.splice(i, 1)[0]; los(t, ...q, FARBEN[Math.random() * 4 | 0]); } } };
}

// Polarlicht: gefaltete Vorhänge, Strahlen aus dem Schlierenbild; grüner Saum, darüber Blaugrün, oben Violett bis Rot. Wellen laufen hindurch, Bänder kommen und gehen
function polarlicht(R, Z) {
  const G = [], N = LEICHT ? 150 : 320, Mz = LEICHT ? 8 : 14, P = [], A = [], I = []; let o = 0;
  for (const [a0, len, r, y0, h, kr, sd] of [[-2.75, 2.5, 0.78, 0.26, 0.34, 0.16, 0.13], [-0.9, 2.1, 0.70, 0.34, 0.42, 0.22, 0.41], [1.1, 2.3, 0.82, 0.24, 0.30, 0.14, 0.67], [2.6, 1.7, 0.62, 0.46, 0.44, 0.26, 0.29]]) for (const s of LEICHT ? [0] : [0, 1]) {
    for (let i = 0; i <= N; i++) { const u = i / N, a = a0 + u * len + Math.sin(u * 5.3 + sd * 9) * kr, rr = (r + Math.sin(u * 3.1 + sd * 5) * 0.08 + s * 0.035) * R; for (let j = 0; j <= Mz; j++) { const v = j / Mz; P.push(Math.cos(a) * rr, (y0 + v * h * 1.35) * R, Math.sin(a) * rr); A.push(u * len, v, sd, s + (u < 0.5 ? u : 1 - u) * 0.98); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < Mz; j++) { const q = o + i * (Mz + 1) + j; I.push(q, q + Mz + 1, q + 1, q + 1, q + Mz + 1, q + Mz + 2); } o += (N + 1) * (Mz + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I);
  const mat = new THREE.ShaderMaterial({ ...ADD, uniforms: { t: Z, dunst: { value: T.dunst } },
    vertexShader: `attribute vec4 a; uniform float t; varying vec4 vA; varying float vF; void main(){ vA = a; vec3 p = position; float u = a.x, v = a.y, q = a.z * 40.0; vec2 n = -normalize(p.xz); float f = sin(u * 3.1 - t * 0.050 + q) * 0.085 + sin(u * 7.7 + t * 0.085 + q * 2.0) * 0.040 + sin(u * 19.0 - t * 0.16 + q) * 0.0085 + sin(u * 43.0 + t * 0.31) * 0.0024; f *= 0.55 + 0.45 * v; vF = f; p.xz += n * f * ${R.toFixed(1)}; p.y += ((sin(u * 5.0 + t * 0.07 + q) * 0.045 + sin(u * 11.0 - t * 0.12 + q * 3.0) * 0.016) * (1.0 - v) + v * v * 0.05 * sin(t * 0.11 + u * 2.0 + q)) * ${R.toFixed(1)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float t; uniform sampler2D dunst; varying vec4 vA; varying float vF; void main(){ float u = vA.x, v = vA.y, q = vA.z * 7.0, s = step(1.0, vA.w), e = fract(vA.w) * 2.04;
      float w = u + vF * 3.0, r1 = texture2D(dunst, vec2(w * 1.15 - t * 0.0065, 0.21 + q + v * 0.018 + t * 0.0035)).g, r2 = texture2D(dunst, vec2(w * 3.6 + t * 0.011, 0.63 + q + v * 0.030 - t * 0.006)).b, r3 = texture2D(dunst, vec2(w * 9.0 - t * 0.02, 0.37 + v * 0.02)).b; float str = mix(0.25 + 1.0 * r1 * r1 + 0.9 * r1 * r2 * r2 + 0.40 * r3 * r2, 0.55 + 0.4 * r1, s);
      float wel = 0.34 + 0.95 * smoothstep(0.30, 0.80, texture2D(dunst, vec2(u * 0.16 - t * 0.0045, q + t * 0.0016)).r), hoch = 0.55 + 0.55 * texture2D(dunst, vec2(u * 0.55 + t * 0.004, q * 1.7)).g, x = v / hoch;
      float saum = smoothstep(0.0, 0.030, v) * exp(-v * 9.0), leib = smoothstep(0.0, 0.07, v) * exp(-x * x * 3.4), kopf = smoothstep(0.25, 0.70, x) * exp(-x * x * 1.5);
      vec3 c = vec3(0.46, 1.0, 0.62) * saum * 1.15 + mix(vec3(0.16, 0.95, 0.50), vec3(0.10, 0.62, 0.78), smoothstep(0.10, 0.55, x)) * leib * 0.88 + mix(vec3(0.46, 0.24, 0.95), vec3(0.95, 0.20, 0.52), smoothstep(0.6, 1.3, x)) * kopf * 0.74 + vec3(0.95, 0.35, 0.70) * smoothstep(0.022, 0.0, abs(v - 0.012)) * wel * 0.35;
      gl_FragColor = vec4(c * str * wel * smoothstep(0.0, 0.42, e) * smoothstep(1.0, 0.72, v) * (s > 0.5 ? 0.42 : 0.92) * (0.80 + 0.20 * sin(t * 0.33 + q * 9.0)), 1.0); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -13; m.name = 'Polarlicht'; m.userData.himmel = true; return m;
}

// Verfinsterte Sonne: Korona aus Strahlen und Helmstreifen, feine Fäden, rote Protuberanzen, schwarze Mondscheibe, wandernde Perlschnur
function finsternis(R, dir, g, Z) {
  const G = new THREE.Group(), d = V(...dir).normalize(), k = 4.0;   // Bild: Sonnenrand bei einem Viertel
  const m = new THREE.Mesh(Q1, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: Z, b: { value: T.korona }, dunst: { value: T.dunst } }, vertexShader: UVV,
    fragmentShader: `uniform float t; uniform sampler2D b, dunst; varying vec2 vU; vec2 dr(vec2 q, float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c) * q; }
      void main(){ vec2 q = vU - 0.5; float r = length(q) * 2.0, x = r / 0.25, a = atan(q.y, q.x); float w = texture2D(dunst, vec2(a / 6.2831853 * 3.0, x * 0.10 - t * 0.010)).g, w2 = texture2D(dunst, vec2(a / 6.2831853 * 8.0, x * 0.16 - t * 0.017)).g; vec2 p = q * (1.0 - (w - 0.5) * 0.035 * smoothstep(1.0, 1.8, x));
        vec3 A = texture2D(b, dr(p, 0.035 * sin(t * 0.05)) + 0.5).rgb, B = texture2D(b, dr(p, 2.4 - t * 0.004) * 0.93 + 0.5).rgb; float puls = 0.90 + 0.10 * sin(t * 0.6) * sin(t * 0.37 + 1.0);
        vec3 c = mix(vec3(0.80, 0.76, 1.0), vec3(1.0, 0.98, 0.96), exp(-(x - 1.0) * 1.6)) * (A.r * 1.10 + B.r * 0.42) * puls + vec3(0.82, 0.80, 1.0) * (A.g * 0.85 + B.g * 0.30) * (0.55 + 0.9 * w2) + vec3(1.0, 0.24, 0.40) * A.b * (0.75 + 0.45 * sin(t * 1.3 + a * 5.0));
        c += vec3(0.42, 0.30, 0.80) * exp(-max(x - 1.0, 0.0) * 0.95) * 0.20;
        float pa = 0.9 + 0.25 * sin(t * 0.021), pe = exp(-pow(atan(sin(a - pa), cos(a - pa)) * 9.0, 2.0)), au = pow(0.5 + 0.5 * sin(t * 0.14), 6.0); c += vec3(1.0, 0.97, 0.92) * (exp(-pow((x - 1.0) * 26.0, 2.0)) * pe * (0.7 + 1.6 * au) + exp(-length(q - vec2(cos(pa), sin(pa)) * 0.125) * 34.0) * 1.25 * au);   // Diamantring blitzt langsam auf
        float s = smoothstep(1.0, 0.985, x); c *= 1.0 - s; c += vec3(0.012, 0.010, 0.030) * s; float e = smoothstep(1.0, 0.80, r); c = 1.0 - exp(-c * 1.25); gl_FragColor = vec4(c * e, max(s, 0.35 * e * exp(-(x - 1.0)))); }` }));
  m.position.copy(d).multiplyScalar(R); m.lookAt(NULL); m.scale.setScalar(R * Math.tan(g) * k); m.frustumCulled = true; m.renderOrder = -15; m.userData.himmel = true; G.add(m); return G;
}

// ================================================================ Zusammensetzen
// S: Stimmung { himmel (siehe kuppel), wolken (siehe wolkenkarten), nacht: { mond: [Richtung], mondG, planeten, ferne, loch, komet, bilder, schnuppen, sterne }, polarlicht, finster: { dir, g } }
export class Himmelszelt {
  constructor(S, R = 470) {
    this.group = new THREE.Group(); this.group.name = 'Himmelszelt'; this.S = S; this.Z = { value: 0 }; this.D = { value: new THREE.Matrix3() }; this.dinge = [];
    this.kuppel = kuppel(S.himmel, R); this.group.add(this.kuppel); this.U = this.kuppel.material.uniforms; if (this.U.dreh) this.U.dreh = this.kuppel.material.uniforms.dreh = this.D;
    const N = S.nacht, r = R * 0.9, Z = this.Z; if (N) {
      this.group.add(sterne(R * 0.99, Math.round((N.sterne ?? 3000) * (LEICHT ? 0.5 : 1)), Z, this.D, N.hell ?? 1));
      for (const [f, az, el, g, o] of N.ferne || []) this.group.add(ferne(f, r, az, el, g, o, Z));
      for (const [art, az, el, g, o] of N.planeten || []) { const p = planet(art, r * 0.9, az, el, g, o, Z); this.group.add(p.G); this.dinge.push(p); }
      if (N.loch) this.group.add(schwarzesLoch(r, ...N.loch, Z)); if (N.komet) this.group.add(komet(r, ...N.komet, Z)); if (N.bilder) this.group.add(sternbilder(r, N.bilder, Z)); if (N.schnuppen) { this.schn = schnuppen(R * 0.9); this.group.add(this.schn.mesh); }
      if (N.mond) this.group.add(mond(r * 0.86, N.mond, N.mondG ?? 0.055, Z, N.mondFarbe)); }
    if (S.polarlicht) this.group.add(polarlicht(R * 0.93, Z)); if (S.finster) this.group.add(finsternis(r, S.finster.dir, S.finster.g, Z));
    if (S.wolken) { const so = S.himmel.sonne?.dir || S.nacht?.mond || [0, 1, 0]; this.wolken = wolkenkarten(S.wolken, V(...so).normalize(), S.himmel.hor); this.group.add(this.wolken.mesh); }
    // Schleier: im Todesnebel verschwindet der ganze Himmel dahinter
    this.schleier = new THREE.Mesh(new THREE.SphereGeometry(R * 0.5, 16, 8), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, uniforms: { f: { value: SCHLEIER } }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }', fragmentShader: 'uniform vec4 f; void main(){ gl_FragColor = f; }' })); this.schleier.renderOrder = -11; this.schleier.frustumCulled = false; this.group.add(this.schleier);
    // Der Himmel liegt immer hinter der Landschaft: Kuppel, Nordlicht und Planeten sind nur Hunderte Meter weit weg gebaut, ferne Berge stehen teils dahinter
    this.group.traverse(o => { const m = o.material; if (m?.vertexShader && !m.userData.fern) { m.userData.fern = true; m.vertexShader = m.vertexShader.replace(/\}\s*$/, ' gl_Position.z = gl_Position.w * 0.99999; }'); } });
    this.update(0, 0);
  }
  // blitze: bis zu zwei { dir: Vector3, k }
  blitz(i, dir, k) { for (const U of [this.U, this.wolken?.U]) if (U?.blitz) { if (dir) U.blitz.value[i].set(dir.x, dir.y, dir.z, k); else U.blitz.value[i].w = k; } }
  update(dt, t, cam) {
    this.Z.value = t; this.U.t.value = t; dreh(t, this.D.value); for (const d of this.dinge) d.update(t); this.schn?.update(dt, t); this.wolken?.update(dt, t);
    if (this.U.bogenK) this.U.bogenK.value = Math.max(0, Math.sin(t * 0.045 + 0.35)) ** 1.5;
    this.schleier.visible = SCHLEIER.w > 0.004; if (cam) this.group.position.set(cam.x, 0, cam.z);
  }
}
const JE = { 0: ['schloss'], 1: ['tag', 'nacht', 'herbst', 'gewitter'], 2: ['frosttag', 'polarnacht', 'schneesturm', 'finsternis'], 3: [], 4: [], 5: [] };
const DAZU = { 2: ['kristalle', 'decke_1_l', 'decke_1_d'], 3: ['dunst', 'decke_1_l', 'decke_1_d'], 4: ['dunst', 'milch', 'decke_1_l', 'decke_1_d'], 5: ['dunst', 'decke_1_l', 'decke_1_d'] };   // Wetter und Nebel (wetter.js)
export const bilderFuer = (ebene) => [...new Set([...JE[ebene].flatMap(v => ZELT[v].bilder), ...(DAZU[ebene] || [])])];   // alle Stimmungen einer Ebene; auf die Grafikkarte kommt nur, was gerade zu sehen ist
// Himmel einer Ebene nach ihrer Stimmung (stimmungen.js); null, wenn Bilder fehlen. H: Bodenhöhe, r: Umkreis, in dem der tiefste Boden für den Bodennebel gesucht wird
export function baueZelt(art, { group, H = null, r = 90, R = 470 }) {
  const S = ZELT[art]; if (!S || !hatHimmel(S.bilder)) return null; const z = new Himmelszelt(S, R), M = S.luft && { ...S.luft }; group.add(z.group);
  if (M?.boden && H) { const h = []; for (let i = 0; i < 400; i++) { const a = i * 2.39996, d = Math.sqrt(i / 400) * r; h.push(H(Math.cos(a) * d, Math.sin(a) * d)); } h.sort((a, b) => a - b); M.boden = { ...M.boden, y: h[60] + M.boden.ueber }; }
  return { zelt: z, S, licht: S.licht, luft: M, update(dt, t, cam, blitz = 0) { z.update(dt, t, cam); nimmLuft(M, t, 1, blitz); } };
}

// ================================================================ Schlossfenster: Nachtlandschaft mit Bergen, See, Dörfern und Mond, unendlich fern (Blickrichtung zählt, darum stimmt sie auch in der Brille)
export const FENSTERBILDER = ['tal', 'milch', 'mond', 'dunst'];
// netz: viele Scheiben in einem Netz (Ecken in Weltlage, Normale zeigt in den Raum); alle Fenster einer Wand zeigen dann dieselbe Landschaft. sprossen: gemaltes Fensterkreuz
export function fensterStoff({ arch = true, netz = false, sprossen = true } = {}) {
  return new THREE.ShaderMaterial({ fog: false, uniforms: { t: { value: 0 }, tal: { value: T.tal }, milch: { value: T.milch }, mond: { value: T.mond }, dunst: { value: T.dunst } }, defines: { ...(arch ? { BOGEN: 1 } : {}), ...(netz ? { NETZ: 1 } : {}), ...(sprossen ? { SPROSSEN: 1 } : {}) },
    vertexShader: `varying vec2 vU; varying vec3 vW; varying float vO; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
      #ifdef NETZ
      vO = floor(atan(-normal.z, -normal.x) / 1.5707963 + 0.5) * 1.5707963;
      #else
      vec3 n = mat3(modelMatrix) * vec3(0.0, 0.0, -1.0); vO = atan(n.z, n.x);
      #endif
      gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float t; uniform sampler2D tal, milch, mond, dunst; varying vec2 vU; varying vec3 vW; varying float vO; ${HASH}${RUND}
      void main(){ vec2 u = vU;
        #ifdef BOGEN
        if (u.y > 0.78) { vec2 q = vec2((u.x - 0.5) / 0.5, (u.y - 0.78) / 0.22); if (dot(q, q) > 1.0) discard; }
        #endif
        vec3 d = normalize(vW - cameraPosition); float el = asin(clamp(d.y, -1.0, 1.0)), lo = atan(d.z, d.x) - vO;   // Länge gemessen von der Mitte des Fensters
        lo -= floor(lo / 6.2831853 + 0.5) * 6.2831853; float mo = 0.16, me = 0.235;   // Mond rechts der Mitte, darunter seine Spur im See (Bild: Länge 126.6°)
        vec2 p = vec2((lo - mo) / 6.2831853 + 0.3517, (0.4538 - el) / 1.0472);
        // Himmel
        float h = max(el, 0.0); vec3 col = mix(vec3(0.135, 0.150, 0.335), vec3(0.020, 0.034, 0.110), smoothstep(-0.05, 0.75, el)); vec3 st = rundbild(milch, normalize(vec3(cos(lo + 2.2) * cos(el), sin(el), sin(lo + 2.2) * cos(el)))); col += st * st * 0.9 + st * 0.35;
        vec2 g = vec2(lo * 34.0, el * 34.0), id = floor(g), f = fract(g) - 0.5; float z = hz(id), z2 = hz(id + 7.3); f -= (vec2(z2, hz(id + 3.1)) - 0.5) * 0.7; float r2 = dot(f, f); col += vec3(0.88, 0.93, 1.0) * step(0.62, z) * (exp(-r2 * 520.0) * 1.3 + exp(-r2 * 60.0) * 0.10) * (0.62 + 0.38 * sin(t * (0.8 + z2 * 2.4) + z * 40.0));
        vec2 m = vec2((lo - mo) * cos(me), el - me); float a = length(m) / 0.052; col += vec3(0.55, 0.68, 1.0) * (exp(-max(a - 0.95, 0.0) * 1.7) * 0.42 + exp(-a * 0.36) * 0.17); 
        if (a < 1.0) { vec3 n = vec3(m / 0.052, sqrt(1.0 - a * a)); float c = texture2D(mond, vec2(0.25 + atan(n.x, n.z) / 6.2831853, 0.5 - asin(n.y) / 3.14159265)).r; col = mix(col, vec3(1.0, 0.97, 0.90) * (0.36 + 0.82 * c) * smoothstep(-0.35, 0.75, dot(n, vec3(-0.5, 0.25, 0.8))), smoothstep(1.0, 0.96, a)); }
        vec2 w = vec2(lo * 0.9 + t * 0.0030, el * 2.6); float cl = smoothstep(0.46, 0.86, texture2D(dunst, w).r * 0.65 + texture2D(dunst, w * 2.1 - t * 0.0020).g * 0.45) * smoothstep(-0.05, 0.12, el) * smoothstep(0.75, 0.30, el); col = mix(col, vec3(0.125, 0.150, 0.290) + vec3(0.52, 0.60, 0.80) * exp(-a * 0.22) * 0.85, cl * 0.62);
        // Land
        vec2 q = vec2(p.x, clamp(p.y, 0.002, 0.998)); vec2 dx = dFdx(q), dy = dFdy(q); dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5); vec2 hb = vec2(1.0, 0.5); vec3 P = textureGrad(tal, q * hb + vec2(0.0, 0.5), dx * hb, dy * hb).rgb;
        if (p.y > 0.0 && P.r > 0.01) { float wa = smoothstep(0.4, 0.8, P.b); vec2 we = (texture2D(dunst, vec2(lo * 9.0, el * 60.0 / (0.12 - el) + t * 0.05)).rg - vec2(0.48, 0.40)) * wa * vec2(0.0035, 0.018) * smoothstep(-0.02, -0.30, el); vec3 O = textureGrad(tal, clamp(q + we, vec2(-9.0, 0.002), vec2(9.0, 0.997)) * hb, dx * hb, dy * hb).rgb; O = pow(O, vec3(1.18)) * vec3(1.55, 1.60, 1.75);
          float gl = pow(texture2D(dunst, vec2(lo * 14.0 + t * 0.012, el * 90.0 - t * 0.06)).b, 3.0); O += O * wa * gl * 2.2 * smoothstep(0.18, 0.55, O.b);   // Funkeln auf dem Wasser
          O += vec3(1.0, 0.62, 0.22) * P.g * (0.55 + 0.35 * sin(t * (1.1 + 2.0 * hz(floor(q * 900.0))) + 40.0 * hz(floor(q * 900.0) + 3.0)));   // Lichter in den Häusern
          float ne = texture2D(dunst, vec2(lo * 1.6 + t * 0.0035, el * 5.0 + 0.2)).r * smoothstep(0.03, -0.03, el) * smoothstep(-0.24, -0.06, el); O = mix(O, vec3(0.235, 0.285, 0.480), ne * 0.62 + 0.10); col = mix(col, O, smoothstep(0.2, 0.8, P.r)); }
        // Scheibe: Eisblumen in den Ecken, warmer Widerschein des Zimmers, Sprossen mit Kante
        vec2 e = abs(u - vec2(0.5, 0.42)) * vec2(2.0, 1.9); float eis = smoothstep(0.92, 1.30, length(e) + texture2D(dunst, u * vec2(1.0, 1.5)).g * 0.42); col = mix(col, vec3(0.62, 0.74, 0.95) * (0.45 + 0.55 * texture2D(dunst, u * vec2(3.1, 4.6)).b), eis * 0.40);
        col += vec3(1.0, 0.58, 0.24) * 0.045 * smoothstep(0.75, 0.0, u.y) * (0.9 + 0.1 * sin(t * 3.1) * sin(t * 1.7));
        #ifdef SPROSSEN
        vec2 s = abs(fract(u * vec2(3.0, 5.0)) - 0.5), s2 = fract(u * vec2(3.0, 5.0)); float bar = max(smoothstep(0.462, 0.470, s.x), smoothstep(0.468, 0.476, s.y)), li = max(smoothstep(0.030, 0.012, s2.x) * step(s2.x, 0.04), smoothstep(0.026, 0.010, s2.y) * step(s2.y, 0.04)); col = mix(col, mix(vec3(0.085, 0.055, 0.036), vec3(0.24, 0.165, 0.110), li), bar);
        #endif
        gl_FragColor = vec4(col + (hz(gl_FragCoord.xy) - 0.5) / 170.0, 1.0); }` });
}
// Ziehende Wolken für die Weltkugel im Schloss (Kugelbild aus Ballen und Schlieren, von drei Seiten aufgelegt)
export const globusWolken = (zeit) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: zeit, dunst: { value: T.dunst } },
  vertexShader: 'varying vec3 vO; varying vec3 vN; varying vec3 vV; void main(){ vO = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float t; uniform sampler2D dunst; varying vec3 vO; varying vec3 vN; varying vec3 vV; vec3 b3(vec3 p, vec3 g){ return texture2D(dunst, p.zy).rgb * g.x + texture2D(dunst, p.xz).rgb * g.y + texture2D(dunst, p.xy).rgb * g.z; }
    void main(){ vec3 o = normalize(vO), g = pow(abs(o), vec3(4.0)); g /= g.x + g.y + g.z; float a = t * 0.012, br = sin(o.y * 9.0) * 0.12; mat2 m = mat2(cos(a + br), -sin(a + br), sin(a + br), cos(a + br)); vec3 p = o; p.xz = m * p.xz; vec3 w = b3(p * 0.42 + t * 0.0012, g); vec3 q = b3(p * 0.62 + (w - 0.45) * 0.22, g), f = b3(p * 1.9 + (w - 0.45) * 0.4, g);
      float d = q.r * 0.52 + q.g * 0.40 + f.b * 0.26 + 0.05 * cos(o.y * 12.0), al = smoothstep(0.55, 0.80, d); vec3 n = normalize(vN); float l = 0.72 + 0.28 * max(dot(n, normalize(vV)), 0.0) + (d - 0.62) * 0.9; gl_FragColor = vec4(vec3(1.0, 0.985, 0.955) * min(l, 1.1), al * 0.62); }` });
