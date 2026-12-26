// Weltenkarte: Eine kleine lebendige Fassung der Ebene schwebt auf einem Felssockel in einem goldenen Himmelsinstrument vor dem Spieler. Sie bleibt dort, egal wohin er
// läuft oder sich dreht, und ist wie die echte Welt ausgerichtet (was auf der Karte links vom eigenen Pfeil liegt, liegt auch in der Welt links).
// Beim Öffnen entfaltet sich der Ring, Licht steigt aus dem Kristall, das Land wächst in Waben von innen nach außen, dann springen Häuser und Bäume auf.
// Du = Magenta (Pfeil mit Lichtsäule und Radarpuls), Mitspieler = Hellgrün, ungeöffnete Truhen = Gold, Ziel = weißer Stern, Boss = Schädel.
// Nebel-Timer: 60 Edelsteine rund um den Ring erlöschen im Uhrzeigersinn (türkis, ab 5 Minuten bernstein, in der letzten Minute rot), das Schild am fernen Rand zählt mit;
// zieht der Nebel auf, steht er als rote Wand um die sichere Zone. Auf dem Ring zeigen ein Magenta-Stein die Blickrichtung und ein weißer Stein die Richtung zum Ziel.
// Zeigt der Zauberstab auf einen Ort, nennt das Schild Namen und Entfernung. Fehlen die Kits, zeichnet holomap_alt.js die einfache Karte.
import * as THREE from 'three';
import { WerkStueck, Satz, gemein, werkDa, werkStueck } from './sternenwerk.js';
import { RK, karteninhalt, hoehleninhalt, inHoehle, rauschen } from './karteninhalt.js';
import { makeHoloMap as einfach } from './holomap_alt.js';
import { wegmale, naechstesMal, Malsatz } from './wegmale.js';

const TAU = Math.PI * 2, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, schwung = (x) => { x = Math.min(1, Math.max(0, x)) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };
// Die Karte steht immer vor der Welt (sonst steckt sie in Wänden und Büschen): Ihre Tiefe wird in die vordersten zwei Hundertstel gedrückt, wie bei den Tafeln des Sternenwerks.
const vor = (r) => { r.getContext().depthRange(0, 0.02); }, nach = (r) => { r.getContext().depthRange(0, 1); };
export function nachVorn(wurzel, an) {   // auch der Zauberstab und das Buch rücken so lange nach vorn, damit sie die Karte richtig verdecken
  wurzel?.traverse(o => { if (!o.isMesh && !o.isSprite && !o.isPoints && !o.isLine) return; const u = o.userData; if (an && !u.vorn_) { const a = o.onBeforeRender, b = o.onAfterRender; u.vorn_ = [a, b]; o.onBeforeRender = function (r, ...x) { vor(r); a.call(this, r, ...x); }; o.onAfterRender = function (r, ...x) { b.call(this, r, ...x); nach(r); }; } else if (!an && u.vorn_) { [o.onBeforeRender, o.onAfterRender] = u.vorn_; u.vorn_ = null; } });
}

// ---- Shader. Gemeinsames: Licht der Ebene, Lampenbild, Radarpuls, Nebelzone, Hologramm beim Aufbau
const KOPF = `
uniform float uT, uB, uLichtK, uWind, uBlitz, uMond; uniform vec3 uSonne, uSDir, uHimmel, uBoden; uniform vec4 uIch, uNebel; uniform sampler2D uLicht, uR;
const vec3 HOLO = vec3(0.10, 0.62, 1.0);
vec3 licht(vec3 n, vec3 p, float wolke) { return mix(uBoden, uHimmel, n.y * 0.5 + 0.5) + uSonne * max(0.0, dot(n, uSDir)) * wolke + uBlitz * vec3(0.5, 0.6, 0.8) * max(0.0, n.y); }
float puls(vec2 p) { float d = distance(p, uIch.xy), r = uIch.z; return smoothstep(0.030, 0.0, abs(d - r)) * uIch.w; }`;
const NEBEL = `
vec3 zone(vec3 c, vec2 p) { if (uNebel.z <= 0.0) return c; float d = distance(p, uNebel.xy) - uNebel.z, k = smoothstep(-0.004, 0.02, d); return mix(c, dot(c, vec3(0.3, 0.5, 0.2)) * vec3(0.62, 0.10, 0.22) + vec3(0.06, 0.0, 0.03), k * 0.85) + vec3(1.0, 0.16, 0.08) * smoothstep(0.007, 0.0, abs(d)) * (0.7 + 0.3 * sin(uT * 6.0)); }`;
const mini = (U, leicht) => new THREE.ShaderMaterial({ name: 'Weltenkarte Miniaturen', uniforms: U, defines: leicht ? { LEICHT: 1 } : {}, fog: false, toneMapped: false,
  vertexShader: `attribute vec4 aF; attribute vec4 aM; varying vec3 vC; varying vec2 vB; varying vec3 vP; uniform vec2 uSchild; ${KOPF}
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 m = aM.xyz / 65534.0, p = position, n = normal; float art = floor(aM.w / 4000.0), ho = mod(aM.w, 4000.0) / 20000.0, h = h21(m.xz), d = length(m.xz) / ${RK}, a = 1.0;
  if (art < 1.5) {            // Bausteine und Bäume: springen auf, sobald das Land unter ihnen steht; was höher sitzt, kommt später (Mauern zuerst, dann Dächer)
    a = clamp((uB - 0.34 - d * 0.42 - h * 0.13 - ho * 3.0) / 0.26, 0.0, 1.0); float q = a - 1.0, g = 1.0 + 2.7 * q * q * q + 1.7 * q * q; p = m + (p - m) * vec3(mix(0.55, 1.0, min(1.0, a * 2.0)), g, mix(0.55, 1.0, min(1.0, a * 2.0))) * step(0.001, a); p.y += (1.0 - a) * ho * 0.8;
    if (art > 0.5) { float w = (p.y - m.y) * uWind; p.x += w * (sin(uT * 1.7 + m.x * 34.0 + m.z * 21.0) + 0.5 * sin(uT * 4.3 + h * 40.0)) * 0.10; p.z += w * cos(uT * 1.3 + m.z * 30.0 + h * 9.0) * 0.07; }
  } else if (art < 2.5) {     // Wolken ziehen um die Mitte
    float w = uT * (0.018 + 0.012 * h), c = cos(w), s = sin(w); a = clamp((uB - 0.9 - h * 0.3) / 0.5, 0.0, 1.0); vec3 l = p - m; l *= a * (1.0 + 0.05 * sin(uT * 0.8 + h * 20.0)); vec2 wo2 = mat2(c, s, -s, c) * m.xz; float nah = smoothstep(0.05, 0.13, distance(wo2, uIch.xy)) * smoothstep(0.15, 0.24, distance(wo2, uSchild)); p = m + l * nah; p.xz = mat2(c, s, -s, c) * p.xz; n.xz = mat2(c, s, -s, c) * n.xz; p.y += 0.004 * sin(uT * 0.6 + h * 30.0);
  } else if (art < 3.5) {     // Vogelschwarm kreist, die Flügel schlagen
    vec3 l = (p - m) * clamp((uB - 1.0) / 0.4, 0.0, 1.0); l.y += abs(l.x) * 0.75 * sin(uT * 9.0 + h * 40.0 + 2.0 * sin(uT * 0.6 + h * 9.0)); float w = -uT * 0.24, r = 0.23 + 0.05 * sin(uT * 0.17); vec2 o = vec2(cos(w), sin(w)) * r + m.xz; float b = atan(sin(w), -cos(w)); float c = cos(b), s = sin(b); l.xz = mat2(c, s, -s, c) * l.xz; p = vec3(o.x, m.y + 0.012 * sin(uT * 0.5), o.y) + l;
  } else { p *= clamp((uB - 0.16) / 0.50, 0.0, 1.0);   // der Sockel wächst unter dem Land mit, nie darüber hinaus
    a = clamp((uB - 0.15 + p.y * 1.2) / 0.5, 0.0, 1.0); }
  vec3 c = aF.rgb * aF.rgb; vec2 lu = p.xz / ${(RK * 2).toFixed(2)} + 0.5; lu.y = 1.0 - lu.y; vec3 la = texture2D(uLicht, lu).rgb; float wo = 1.0; if (uWind > 0.0) wo = 0.62 + 0.38 * smoothstep(0.36, 0.56, texture2D(uR, p.xz * 1.1 + vec2(uT * 0.012, uT * 0.006)).r); if (art > 3.5) la *= smoothstep(-0.03, 0.0, p.y);
  float k = art > 3.5 ? 0.85 : art > 0.5 ? 1.15 : 1.0; vC = c * (licht(n, p, wo) * k + la * uLichtK * (0.45 + 0.55 * max(0.0, 0.4 + 0.6 * n.y))); vC += c * aF.a * (1.4 + 0.9 * uMond) * (0.86 + 0.14 * sin(uT * 3.1 + h * 40.0)); if (art > 1.5 && art < 2.5) vC = mix(vC, c * (uHimmel + uSonne * 0.55), 0.4);
  vC += vec3(1.0, 0.25, 0.85) * puls(p.xz) * 0.42 * step(art, 1.5); vB = vec2(smoothstep(0.25, 1.0, a), art); vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,
  fragmentShader: `varying vec3 vC; varying vec2 vB; varying vec3 vP; ${KOPF} ${NEBEL}
void main() { vec3 c = vC; if (vB.y < 3.5) c = zone(c, vP.xz); if (vB.x < 0.995) { float z = 0.5 + 0.5 * sin(vP.y * 2600.0 - uT * 20.0); c = mix(HOLO * (0.35 + 0.65 * z) * (0.5 + dot(c, vec3(0.6))), c, vB.x) + HOLO * 1.4 * vB.x * (1.0 - vB.x) * 2.0; } gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` });
const land = (U, L, leicht) => new THREE.ShaderMaterial({ name: 'Weltenkarte Land', uniforms: U, side: THREE.DoubleSide, defines: { E: L.level, ...(leicht ? { LEICHT: 1 } : {}) }, fog: false, toneMapped: false,
  vertexShader: `attribute vec4 aA; varying vec3 vN, vP, vA; ${KOPF} uniform vec4 uSee, uSee2; uniform float uSeeY;
void main() { vec3 p = position; vA = vec3(aA.x, aA.yz / 255.0); vN = normal; float d = length(p.xz) / ${RK}; if (uSee.z > 0.0 && distance(p.xz, uSee.xy) < uSee.z) p.y = max(p.y, uSeeY); if (uSee2.z > 0.0 && distance(p.xz, uSee2.xy) < uSee2.z) p.y = max(p.y, uSee2.w); float a = clamp((uB - 0.10 - d * 0.45) / 0.42, 0.0, 1.0), q = a - 1.0; p.y = mix(-0.004, p.y, clamp(1.0 + 2.2 * q * q * q + 1.2 * q * q, 0.0, 1.2));
  if (aA.x > 2.5 && aA.x < 3.5) p.y += 0.0011 * sin(uT * 1.1 + p.x * 40.0) * cos(uT * 0.9 + p.z * 34.0); vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
  fragmentShader: `varying vec3 vN, vP, vA; uniform sampler2D uGrund; uniform vec4 uWelt, uSee, uSee2; uniform float uSeeY; ${KOPF} ${NEBEL}
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 lava(vec2 q) { vec2 f = vec2(uT * 0.010, uT * 0.006); vec4 a = texture2D(uR, q * 1.5 + f + 0.03 * vec2(sin(uT * 0.3 + q.y * 20.0), cos(uT * 0.26 + q.x * 18.0))), b = texture2D(uR, q * 4.1 - f * 1.7); float r = smoothstep(0.30, 0.02, a.b) + 0.45 * smoothstep(0.22, 0.0, b.b), g = 0.55 + 0.45 * sin(uT * 0.9 + a.r * 14.0); float h = clamp(r * 0.8 + smoothstep(0.50, 0.70, a.r) * 0.6 * g, 0.0, 1.3); return mix(vec3(0.085, 0.014, 0.012), mix(vec3(0.80, 0.115, 0.012), vec3(1.35, 0.66, 0.18), smoothstep(0.55, 1.2, h)), smoothstep(0.05, 0.75, h)); }
void main() {
  float r = length(vP.xz); if (r > ${(RK + 0.0005).toFixed(4)}) discard; int art = int(vA.x + 0.5); vec2 w = vP.xz / uWelt.z + uWelt.xy; vec3 n = normalize(vN); vec4 ra = texture2D(uR, vP.xz * 3.1), rb = texture2D(uR, vP.xz * 11.0 + 0.37); vec3 c; float glanz = 0.0, glut = 0.0, wo = 1.0; vec3 eigen = vec3(0.0);
  if (uWind > 0.0) wo = 0.62 + 0.38 * smoothstep(0.36, 0.56, texture2D(uR, vP.xz * 1.1 + vec2(uT * 0.012, uT * 0.006)).r);
  #if E == 1 || E == 2 || E == 4
    c = texture2D(uGrund, vec2(w.x, -w.y) / uWelt.w + 0.5).rgb; c *= 0.80 + 0.34 * rb.a + 0.14 * ra.r; n = normalize(n + vec3(rb.a - 0.5, 0.0, rb.r - 0.5) * 0.35);
    #if E == 2
      { float st2 = smoothstep(0.90, 0.62, normalize(vN).y) * float(art == 0); vec4 wz = texture2D(uR, vec2(atan(vP.z, vP.x) * 2.4, vP.y * 7.0)), wy = texture2D(uR, vec2(vP.x + vP.z, vP.y * 2.0) * 5.0); c = mix(c, mix(vec3(0.34, 0.52, 0.76), vec3(0.80, 0.91, 1.0), smoothstep(0.35, 0.65, wy.r)) * (0.7 + 0.4 * wz.a), st2 * 0.85); }
      float fu = step(0.985, h21(floor(vP.xz * 1500.0))); glanz = fu * max(0.0, sin(uT * 2.0 + h21(floor(vP.xz * 1500.0) + 3.0) * 60.0)) * 0.8;
    #elif E == 4
      float ri = sin((vP.x * 0.8 + vP.z + ra.r * 0.05) * 620.0); n = normalize(n + vec3(ri, 0.0, ri) * 0.10); c *= 1.0 + 0.05 * ri;
    #endif
    if (art == 5) {   // Anschnitt des Landes: Grasnarbe, Erde, Steine
      float w5 = atan(vP.z, vP.x) * 1.4, tief = (1.0 - vA.y), nr = texture2D(uR, vec2(w5 * 3.0, vP.y * 22.0)).a, st = texture2D(uR, vec2(w5 * 1.6, vP.y * 5.0)).g, kante = 0.16 + 0.22 * texture2D(uR, vec2(w5 * 6.0, 0.3)).a;
      #if E == 1
        vec3 e1 = vec3(0.30, 0.185, 0.095), e2 = vec3(0.17, 0.105, 0.060), e3 = vec3(0.42, 0.36, 0.29);
      #elif E == 2
        vec3 e1 = vec3(0.62, 0.80, 0.96), e2 = vec3(0.26, 0.50, 0.78), e3 = vec3(0.90, 0.97, 1.0);
      #else
        vec3 e1 = vec3(0.80, 0.55, 0.26), e2 = vec3(0.56, 0.31, 0.13), e3 = vec3(0.92, 0.74, 0.44);
      #endif
      vec3 er = mix(e1, e2, smoothstep(0.30, 0.95, tief + (nr - 0.5) * 0.4)); er = mix(er, e3, smoothstep(0.26, 0.16, st) * step(0.35, tief)); c = mix(c * 0.9, er * (0.75 + 0.5 * nr), smoothstep(kante - 0.03, kante + 0.03, tief)) * (1.0 - 0.35 * tief); eigen = c * 0.30; }
    vec4 wS = uSee; float wY = uSeeY; if (uSee2.z > 0.0 && distance(vP.xz, uSee2.xy) < uSee2.z) { wS = vec4(uSee2.xyz, 1.0); wY = uSee2.w; }   // zweiter See
    if (wS.z > 0.0 && art == 0 && distance(vP.xz, wS.xy) < wS.z && vP.y < wY + 0.0004) {   // Wasser oder Eis
      vec2 q = (vP.xz - wS.xy) * 9.0; float ti = smoothstep(wS.z, wS.z * 0.45, distance(vP.xz, wS.xy));
      if (wS.w > 1.5) { vec4 e = texture2D(uR, q * 0.9); c = mix(vec3(0.42, 0.68, 0.86), vec3(0.16, 0.42, 0.66), ti) + vec3(0.55) * smoothstep(0.10, 0.0, e.b); n = vec3(0.0, 1.0, 0.0); glanz = 0.10 + 0.4 * smoothstep(0.94, 1.0, sin((vP.x + vP.z) * 26.0 + uT * 0.6)); }
      else { float a = texture2D(uR, q + uT * 0.02).b, b = texture2D(uR, q * 1.3 - uT * 0.016 + 0.4).b; c = mix(vec3(0.10, 0.44, 0.46), vec3(0.015, 0.16, 0.30), ti); glanz = pow(smoothstep(0.20, 0.0, abs(a - b)), 2.0) * 0.20 + 0.03; eigen = vec3(0.012, 0.060, 0.080); } }
  #elif E == 3
    if (art == 0) { c = mix(vec3(0.115, 0.088, 0.066), vec3(0.260, 0.205, 0.150), ra.r) * (0.75 + 0.5 * rb.a) * (0.62 + 0.38 * smoothstep(0.02, 0.22, rb.b)); c *= 1.0 - 0.35 * vA.y; }
    else if (art == 4) { vec2 e = min(vA.yz, 1.0 - vA.yz); float k = smoothstep(0.0, 0.28, min(e.x, e.y)); c = mix(vec3(0.10, 0.06, 0.04), vec3(0.004), k); eigen = vec3(0.9, 0.16, 0.04) * k * (0.10 + 0.06 * sin(uT * 2.0)); }
    else { vec4 g = texture2D(uR, vP.xz * 2.2 + 0.2); c = mix(vec3(0.040, 0.042, 0.052), vec3(0.120, 0.115, 0.120), g.r) * (0.7 + 0.6 * rb.a); float fu = smoothstep(0.12, 0.0, g.b); c *= 1.0 - 0.5 * fu; if (art == 1) { n = normalize(vec3((g.g - 0.5) * 0.5 + (rb.r - 0.5) * 0.8, 1.0, (rb.a - 0.5) * 0.7 + (ra.g - 0.5) * 0.5)); float ad = smoothstep(0.60, 0.68, texture2D(uR, vP.xz * 0.9 + 0.6).r) * smoothstep(0.07, 0.0, g.b); eigen = vec3(1.0, 0.62, 0.18) * ad * (0.45 + 0.3 * sin(uT * 1.4 + g.g * 20.0)); eigen += vec3(0.16, 0.66, 1.0) * smoothstep(0.45, 1.0, vA.y) * 0.40; }
      else if (art == 2) { vec4 q2 = texture2D(uR, vec2(vP.x + vP.z * 0.7, vP.y * 1.3) * 6.0), q3 = texture2D(uR, vec2(vP.x + vP.z * 0.7, vP.y * 1.6) * 19.0); c = mix(vec3(0.050, 0.046, 0.050), vec3(0.150, 0.130, 0.115), q2.r) * (0.55 + 0.9 * q3.a) * (0.55 + 0.45 * smoothstep(0.0, 0.2, q2.b)); c *= 0.8 + 0.5 * vA.y; eigen = vec3(0.16, 0.66, 1.0) * smoothstep(0.86, 1.0, vA.y) * 0.45; } }
  #else
    if (art == 3) { eigen = lava(vP.xz * 1.3); c = vec3(0.0); } else { c = mix(vec3(0.050, 0.038, 0.044), vec3(0.185, 0.150, 0.150), ra.r) * (0.75 + 0.5 * rb.a); float fu = smoothstep(0.10, 0.0, ra.b); c *= 1.0 - 0.55 * fu; eigen = vec3(1.0, 0.24, 0.03) * fu * smoothstep(0.45, 0.65, ra.r) * (0.35 + 0.25 * sin(uT * 1.6 + ra.g * 12.0));
      if (art == 2) { c *= 0.7; eigen += vec3(1.0, 0.30, 0.05) * pow(1.0 - vA.y, 2.5) * 0.9; } else if (art == 0) { eigen += vec3(1.0, 0.36, 0.08) * smoothstep(0.35, 1.0, vA.y) * 0.45; } if (art == 5) { c = vec3(0.05, 0.03, 0.035); eigen = lava(vec2(atan(vP.z, vP.x) * 0.5, vP.y * 2.0)) * smoothstep(0.2, 1.0, vA.y); } }
  #endif
  vec3 la = texture2D(uLicht, vec2(vP.x, -vP.z) / ${(RK * 2).toFixed(2)} + 0.5).rgb; if (dot(n, vec3(0.0, 1.0, 0.0)) < -0.5) n = -n;
  c *= licht(n, vP, wo) + la * uLichtK * 0.9;
  #if E == 2
    c = vec3(0.90, 0.96, 1.02) * (1.0 - exp(-1.2 * c));   // Schnee überstrahlt nicht: sonst verschwinden Weg und Gelände im Weiß
  #endif
  c += eigen + glanz * (uSonne * 0.8 + uHimmel * 0.6);
  c += vec3(1.0, 0.25, 0.85) * puls(vP.xz) * 0.55; c = zone(c, vP.xz);
  float rand = smoothstep(${(RK - 0.006).toFixed(4)}, ${RK.toFixed(4)}, r); c += vec3(0.30, 0.85, 1.0) * rand * 0.35 * float(art != 5);
  if (uB < 1.25) {   // Aufbau in Waben: Kante glüht, dahinter wird aus dem Hologramm das echte Land
    vec2 q = vP.xz * 46.0, s = vec2(1.0, 1.7320508), a = mod(q, s) - s * 0.5, b = mod(q - s * 0.5, s) - s * 0.5, g = dot(a, a) < dot(b, b) ? a : b, z = (q - g) / 46.0; float e = uB - 0.08 - length(z) / ${RK} * 0.50 - h21(z) * 0.09; if (e < 0.0) discard; g = abs(g); float k = max(g.x, dot(g, s * 0.5)), net = smoothstep(0.40, 0.49, k), f = smoothstep(0.03, 0.42, e); c = mix(HOLO * (0.10 + 0.55 * net + 0.30 * dot(c, vec3(0.8))), c, f) + HOLO * (net * 1.3 + 0.5) * exp(-e * 11.0); }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` });
const staub = (U) => new THREE.ShaderMaterial({ name: 'Weltenkarte Teilchen', uniforms: U, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `attribute vec4 aO, aV, aC, aG; varying vec2 vU; varying vec4 vC; uniform float uT, uB; uniform vec3 uHell;
void main() { float f = fract(uT / aV.w + aO.w), z = aO.w * 97.0; vec3 v = aV.xyz, p = aO.xyz + v * f * aV.w + aG.y * vec3(sin(uT * 1.3 + z), 0.5 * sin(uT * 1.7 + z * 1.3), cos(uT * 1.1 + z * 0.7)); float r = length(p.xz), al = aC.a * smoothstep(0.0, 0.16, f) * smoothstep(1.0, 0.72, f) * smoothstep(${(RK + 0.02).toFixed(2)}, ${(RK - 0.03).toFixed(2)}, r) * smoothstep(0.9, 1.3, uB) * step(-0.002, p.y), gr = aG.x * (aG.x > 0.004 ? 0.45 + 0.9 * f : 1.0);
  if (aG.z > 0.9 && aG.x < 0.004) al *= 0.65 + 0.35 * sin(uT * 6.0 + z); vec4 e = viewMatrix * modelMatrix * vec4(p, 1.0); vec3 ev = mat3(viewMatrix) * v; float s = length(v); vec2 a = vec2(0.0, 1.0); float l = 1.0; if (s > 0.09 && gr < 0.01) { a = normalize(ev.xy + 1e-5); l = 1.0 + s * 26.0; } e.xy += (vec2(a.y, -a.x) * position.x + a * position.y * l) * gr; vU = position.xy; vC = vec4(aC.rgb * aC.rgb * mix(uHell, vec3(1.25), aG.z) * al, al * (1.0 - aG.z)); if (al < 0.004) e = vec4(0.0, 0.0, 2.0, 1.0); gl_Position = projectionMatrix * e; }`,
  fragmentShader: 'varying vec2 vU; varying vec4 vC; void main() { float d = dot(vU, vU); if (d > 1.0) discard; float a = (1.0 - d) * (1.0 - d); gl_FragColor = vC * a;\n #include <colorspace_fragment>\n }' });
const strahl = (U, frag, doppelt = true) => new THREE.ShaderMaterial({ name: 'Weltenkarte Licht', uniforms: U, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: doppelt ? THREE.DoubleSide : THREE.FrontSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vP, vN, vE; varying vec2 vU; void main() { vP = position; vU = uv; vN = normalMatrix * normal; vec4 e = modelViewMatrix * vec4(position, 1.0); vE = -e.xyz; gl_Position = projectionMatrix * e; }', fragmentShader: `varying vec3 vP, vN, vE; varying vec2 vU; uniform float uT, uA; uniform vec3 uC; uniform sampler2D uR; void main() { float k = abs(dot(normalize(vN), normalize(vE))); ${frag} gl_FragColor = vec4(uC * a * uA, 1.0); }` });

// ---- Schild: Schrift auf einer kleinen Zeichenfläche, nur neu gemalt, wenn sich der Text ändert
class Schrift {
  constructor() { const c = this.c = document.createElement('canvas'); c.width = 768; c.height = 270; this.g = c.getContext('2d'); this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4; this.sig = ''; this.m = new THREE.Mesh(new THREE.PlaneGeometry(0.232, 0.232 * 270 / 768), new THREE.MeshBasicMaterial({ map: this.t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); }
  male(oben, gross, unten, farbe, name) {
    const s = oben + '|' + gross + '|' + unten + farbe; if (s === this.sig) return; this.sig = s; const g = this.g, W = 768, H = 270; g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const z = (t, y, f, max) => { g.font = f; let b = g.measureText(t).width; if (b > max) g.font = f.replace(/(\d+)px/, (_, p) => Math.floor(p * max / b) + 'px'); g.fillText(t, W / 2, y); };
    g.fillStyle = '#e9cf95'; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 6; z(oben, 60, '700 42px Cinzel, Georgia, serif', 690);
    g.fillStyle = farbe; g.shadowColor = farbe; g.shadowBlur = 20; if (name) z(gross, 160, '700 78px Cinzel, Georgia, serif', 700); else { g.font = '700 118px "Alegreya Sans", system-ui, sans-serif'; const zf = gross.split(''), bz = g.measureText('0').width, bp = bz * 0.52; let b = zf.reduce((a, c) => a + (c === ':' || c === ' ' ? bp : /\d/.test(c) ? bz : g.measureText(c).width), 0), x = W / 2 - b / 2; for (const c of zf) { const q = c === ':' || c === ' ' ? bp : /\d/.test(c) ? bz : g.measureText(c).width; g.fillText(c, x + q / 2, 168); x += q; } }
    g.shadowBlur = 5; g.shadowColor = 'rgba(0,0,0,0.7)'; g.fillStyle = '#dcecff'; if (unten) z(unten, 232, '500 48px "Alegreya Sans", system-ui, sans-serif', 690); g.shadowBlur = 0; this.t.needsUpdate = true;
  }
  weg() { this.t.dispose(); this.m.geometry.dispose(); this.m.material.dispose(); }
}
const FARBE = { ich: [1, 0.05, 0.68], mit: [0.22, 1, 0.10], gold: [1, 0.62, 0.10], ziel: [0.82, 0.93, 1], boss: [1, 1, 1] }, V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion();

const kern = (I) => { const st = I.stil, F = (c, k) => new THREE.Color(c).multiplyScalar(k), U = { uT: { value: 0 }, uB: { value: 0 }, uLichtK: { value: st.licht }, uWind: { value: I.L.level === 3 || I.L.level === 5 ? 0 : /sturm|gewitter/.test(I.L.variant) ? 2.2 : 1 }, uBlitz: { value: 0 }, uMond: { value: st.licht > 1 ? 1 : 0 }, uSonne: { value: F(st.sonne, st.k) }, uSDir: { value: new THREE.Vector3(...st.dir).normalize() }, uHimmel: { value: F(st.himmel, st.hk * 1.25) }, uBoden: { value: F(st.boden, st.hk * 0.8) }, uIch: { value: new THREE.Vector4() }, uSchild: { value: new THREE.Vector2(9, 9) }, uNebel: { value: new THREE.Vector4() }, uLicht: { value: I.licht }, uR: { value: rauschen() }, uHell: { value: F(st.himmel, 1.1) } }; const g = I.karte, UL = { ...U, uGrund: { value: g?.tex || null }, uWelt: { value: new THREE.Vector4(...I.mitte, I.s, g?.size || 300) }, uSee: { value: new THREE.Vector4(I.sees[0] || 0, I.sees[1] || 0, I.sees[2] || 0, I.sees[4] || 0) }, uSeeY: { value: I.sees[3] || 0 }, uSee2: { value: new THREE.Vector4(...(I.see2 || [0, 0, 0, 0])) } }; return { U, UL }; };

class Karte {
  constructor(I) {
    this.I = I; const G = this.group = new THREE.Group(); G.name = 'Weltenkarte'; this.zeit = 0; this.zu = false; this.erst = true; this.puls = 0; this.blitz = 4; this.wort = null; this.wortZ = 0;
    const { U, UL } = kern(I); this.U = U;
    const netz = (geo, mat, o) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = o; m.frustumCulled = false; m.matrixAutoUpdate = true; m.raycast = () => {}; G.add(m); return m; };
    this.mini = netz(I.mini, mini(U, I.leicht), 2040); this.land = netz(I.grund, land(UL, I.L, I.leicht), 2041); this.staub = netz(I.staub, staub(U), 2060);
    // Goldenes Instrument: liegt in der Ebene der Karte (seine z-Achse zeigt nach oben)
    const liegt = this.liegt = new THREE.Group(); liegt.rotation.x = -Math.PI / 2; G.add(liegt); this.blick = 0; this.zielW = 0;
    const dreh = (o, w) => { o[5] = w; }, bahn = (o, w, an) => { const c = Math.cos(w) * 0.535, r = this.seite || 0; o[0] = c * Math.cos(r); o[1] = c * Math.sin(r); o[2] = Math.sin(w) * 0.26 + 0.02; o[5] = this.uhr * 0.4; o[6] = an * (0.6 + 0.4 * sm(-0.6, 0.2, Math.sin(w))); };
    this.uhr = 0; this.ring = new WerkStueck('Kartenring', { welt: true, order: 2042, karte: true, teil: (i, n, t, o) => { const a = this.auf || 0; if (n === 'Gradring') { o[5] += (1 - a) * 2.4; o[2] = -(1 - a) * 0.09; } else if (n === 'Korb1') { o[6] = 0.35 + 0.65 * sm(0.0, 0.8, a); o[5] -= (1 - a) * 3; } else if (n === 'Korb2') { o[6] = 0.2 + 0.8 * sm(0.1, 1, a); o[5] += (1 - a) * 4; } else if (n === 'Kristall') o[6] = 0.4 + 0.6 * a; else if (n === 'Blick') dreh(o, this.blick + Math.PI); else if (n === 'Ziel') { dreh(o, this.zielW + Math.PI); if (!this.I.ziel && !this.I.boss) o[6] = 0; } else if (n === 'Sonne' || n === 'Mond') { const m = n === 'Mond' ? Math.PI : 0, sf = this.I.stil.stern, w = sf === 0 ? this.uhr * 0.07 + m : (sf > 0) === (n === "Sonne") ? 0.62 + Math.sin(this.uhr * 0.09) * 0.32 : Math.PI + 0.62 + Math.sin(this.uhr * 0.09) * 0.32; bahn(o, w, sm(0.5, 1, a)); } } });
    this.ich = new WerkStueck('Kartenich', { welt: true, order: 2045, karte: true, teil: (i, n, t, o) => { if (n === 'Pfeil') o[5] = this.blick + Math.PI; else if (n === 'Kreis') o[6] = 1 + 0.10 * Math.sin(this.uhr * 3); } }); liegt.add(this.ring.mesh, this.ich.mesh);
    const UM = this.UM = gemein(); UM.uWelt.value = 1; const satz = (n, max) => { const s = new Satz(n, 2, max, UM, false, 2044, true); liegt.add(s.mesh); return s; }; this.truhen = satz('Kartentruhe', 40); this.freunde = satz('Kartenfreund', 6); this.stern = satz('Kartenstern', 1); this.boss = satz('Kartenboss', 1);
    this.M = wegmale(I.L); this.male = this.M ? new Malsatz(this.M, U) : null; if (this.male) G.add(this.male.mesh);   // Frostsiegel und Sonnensteine
    // Licht: Kegel aus dem Kristall, Säule über dem eigenen Pfeil, Nebelwand um die sichere Zone
    const licht = (geo, c, f, o) => { const u = { uT: U.uT, uA: { value: 1 }, uC: { value: new THREE.Color(...c) }, uR: U.uR }, m = netz(geo, strahl(u, f), o); m.userData.u = u; return m; };
    this.kegel = licht(new THREE.CylinderGeometry(0.40, 0.012, 0.300, 40, 1, true).translate(0, -0.158, 0), [0.10, 0.55, 0.85], 'float s = texture2D(uR, vec2(vU.x * 3.0 + uT * 0.01, vU.y * 0.25 - uT * 0.05)).r; float a = (1.0 - vU.y) * (1.0 - vU.y) * k * (0.35 + 1.3 * smoothstep(0.35, 0.7, s)) * 0.6;', 2055);
    this.saeule = licht(new THREE.CylinderGeometry(0.0042, 0.0042, 0.13, 10, 1, true).translate(0, 0.065, 0), FARBE.ich, 'float a = (1.0 - vU.y) * k * (0.7 + 0.3 * sin(vP.y * 220.0 - uT * 9.0)) * 1.2;', 2056);
    this.wand = licht(new THREE.CylinderGeometry(1, 1, 0.055, 96, 1, true).translate(0, 0.0275, 0), [1.0, 0.13, 0.08], 'float s = texture2D(uR, vec2(vU.x * 6.0 + uT * 0.015, vU.y * 0.4 - uT * 0.06)).r; float a = pow(1.0 - vU.y, 1.6) * (0.35 + 1.1 * smoothstep(0.35, 0.65, s));', 2057); this.wand.visible = false;
    if (I.L.variant === 'polarnacht') { const b = new THREE.PlaneGeometry(1, 1, 60, 1), P = b.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) * 2.6 - 1.57, y = P.getY(i) + 0.5, r = 0.33 + 0.028 * Math.sin(u * 5.0) + 0.012 * Math.sin(u * 13.0); P.setXYZ(i, Math.cos(u) * r, 0.105 + y * 0.085 + 0.012 * Math.sin(u * 3.0), Math.sin(u) * r); } b.computeVertexNormals();
      this.polar = licht(b, [1, 1, 1], 'float s = texture2D(uR, vec2(vU.x * 1.6 + uT * 0.012, uT * 0.008)).r, q = texture2D(uR, vec2(vU.x * 9.0 - uT * 0.03, vU.y * 0.10)).r; float a = 1.0; vec3 f = mix(vec3(0.10, 1.0, 0.45), vec3(0.42, 0.25, 1.0), smoothstep(0.15, 0.95, vU.y)); a = smoothstep(0.0, 0.10, vU.y) * pow(1.0 - vU.y, 1.3) * smoothstep(0.32, 0.66, s) * (0.35 + 1.1 * q) * smoothstep(0.0, 0.12, vU.x) * smoothstep(1.0, 0.88, vU.x) * 0.9; gl_FragColor = vec4(uC * f * a * uA, 1.0); return;', 2058); }
    // Schild am fernen Rand
    this.schild = new THREE.Group(); G.add(this.schild); this.tafel = new WerkStueck('Kartenschild', { welt: true, order: 2046, karte: true }); this.text = new Schrift(); this.text.m.position.z = 0.0035; this.text.m.renderOrder = 2047; this.schild.add(this.tafel.mesh, this.text.m);
    G.traverse(o => { if (o.isMesh) { o.frustumCulled = false; const a = o.onBeforeRender; o.onBeforeRender = a === THREE.Object3D.prototype.onBeforeRender ? vor : function (r, ...x) { vor(r); a.call(this, r, ...x); }; o.onAfterRender = nach; } }); this.stelle(0);
  }
  stelle(t) { this.ring.stelle(t); this.ich.stelle(t); this.tafel.stelle(t); }
  // self = { x, y, z (Kopf), yaw, fx, fz (Blick in der Ebene), zeig: { o, d } (Zauberstab) oder null }
  update(dt, t, self, others, chests, fog) {
    const I = this.I, U = this.U, G = this.group; this.uhr = t % 3600; this.zeit = this.zu ? Math.min(this.zeit, 1.35) - dt * 4.6 : Math.min(9, this.zeit + dt); if (this.zu && this.zeit <= 0) return false;
    const z = Math.max(0, this.zeit), B = Math.min(3, z * 1.12), a = this.auf = z < 0.55 ? schwung(z / 0.55) : 1; U.uT.value = this.uhr; U.uB.value = B; const o = V.set(self.x + self.fx * 0.62, self.y - 0.46 + Math.sin(t * 1.3) * 0.004, self.z + self.fz * 0.62); if (this.erst) { G.position.copy(o); this.erst = false; } else G.position.lerp(o, 1 - Math.exp(-dt * 9));
    this.liegt.scale.setScalar(Math.max(0.001, 0.25 + 0.75 * a)); this.kegel.userData.u.uA.value = sm(0.1, 0.5, z) * (1 + 1.6 * Math.exp(-Math.pow((z - 0.5) * 4, 2))); this.blick = self.yaw; { let d = self.yaw + Math.PI - (this.seite ?? self.yaw + Math.PI); d = Math.atan2(Math.sin(d), Math.cos(d)); this.seite = (this.seite ?? self.yaw + Math.PI) + d * Math.min(1, dt * 1.5); }
    // du: Pfeil, Säule, alle 3,2 s ein Radarpuls
    const p = I.P(self.x, self.z, V2), rr = Math.hypot(p.x, p.z), kl = rr > RK ? RK / rr : 1; p.x *= kl; p.z *= kl; const da = sm(0.55, 0.9, z); this.ich.mesh.position.set(p.x, -p.z, p.y + 0.004); this.ich.mesh.scale.setScalar(Math.max(0.001, da)); this.saeule.position.set(p.x, p.y, p.z); this.saeule.scale.set(1, Math.max(0.001, da), 1); this.puls = (this.puls + dt / 3.2) % 1; U.uIch.value.set(p.x, p.z, this.puls * 0.62, (1 - this.puls) * da);
    if (I.ziele?.length > 1) I.ziel = I.ziele.reduce((a, b) => Math.hypot(b.x - self.x, b.z - self.z) < Math.hypot(a.x - self.x, a.z - self.z) ? b : a);   // in der Höhle: der nächste Ausgang
    const mal = this.M && naechstesMal(this.M, self.x, self.z), Zp = mal || I.ziel || I.boss; if (Zp) { const w = Math.atan2(Zp.x - self.x, Zp.z - self.z); let d = w - this.zielW; d = Math.atan2(Math.sin(d), Math.cos(d)); this.zielW += d * Math.min(1, dt * 8); }
    // Zeichen: springen nacheinander auf
    const zeichen = (s, i, x, zz, f, gr, hoch = 0.004) => { const q = I.P(x, zz, V2), e = Math.hypot(q.x, q.z), k = e > RK ? RK / e : 1, w = Math.max(0.001, schwung((z - 0.75 - i * 0.03) / 0.35)); s.setze(i, [q.x * k, -q.z * k, gr * w, 0], [q.y + hoch + 0.002 * Math.sin(t * 2.4 + i * 1.7), 0, 0, 1], [...f, 0]); };
    let n = 0; for (const c of chests) if (!c.opened && n < 40 && (!I.gilt || I.gilt(c))) zeichen(this.truhen, n++, c.x, c.z, FARBE.gold, 0.58 + 0.04 * Math.sin(t * 3.2 + n * 1.7)); this.truhen.fertig(n); n = 0; for (const m of others) if (n < 6) zeichen(this.freunde, n++, m.x, m.z, FARBE.mit, 1); this.freunde.fertig(n);
    if (I.ziel) { zeichen(this.stern, 0, I.ziel.x, I.ziel.z, FARBE.ziel, 0.95, 0.010); this.stern.fertig(1); } if (I.boss) { zeichen(this.boss, 0, I.boss.x, I.boss.z, FARBE.boss, 1 + 0.04 * Math.sin(t * 2), I.hoch); this.boss.fertig(1); } this.UM.uTon.value.set(1, 1, 1);
    this.male?.stelle((x, zz) => { const q = I.P(x, zz, V2), e = Math.hypot(q.x, q.z); if (e > RK) { q.x *= RK / e; q.z *= RK / e; } return q; }, 0.025, i => schwung((z - 0.95 - i * 0.12) / 0.4), t, I.s);
    // Gewitter: ab und zu ein Blitz über der Karte
    if (I.L.variant === 'gewitter') { this.blitz -= dt; if (this.blitz < 0) this.blitz = 3 + Math.random() * 6; U.uBlitz.value = this.blitz < 0.28 ? (this.blitz > 0.18 || this.blitz < 0.10 ? 1.7 : 0.3) * (globalThis.RW_FLASH ?? 1) : 0; }
    // Nebel-Timer und Schild
    const an = !!fog && !fog.aus, R = this.ring.U; let oben = I.L.name || 'Karte', gross = '', unten = '', farbe = '#7fe4ff', name = false; this.wand.visible = false; U.uNebel.value.z = 0; const entf = Zp ? Math.round(Math.hypot(Zp.x - self.x, Zp.z - self.z)) : 0, wohin = mal ? `${this.M.name} ${entf} m · ${this.M.liste.filter(q => q.st === 2).length}/${this.M.liste.length}` : I.ziel ? `${I.zielName || 'Ziel'} ${entf} m` : `Boss ${entf} m`;
    if (an && fog.left > 0) { const l = Math.max(0, fog.left); farbe = l <= 60 ? '#ff5a4a' : l <= 300 ? '#ffc45a' : '#7fe4ff'; R.uStand.value.set(l / fog.total, l <= 60 ? 1 : 0, 0, 1); oben = 'NEBEL IN'; gross = `${Math.floor(l / 60)}:${String(Math.floor(l % 60)).padStart(2, '0')}`; unten = l <= 60 ? 'Zum Boss – der Nebel kommt!' : l <= 300 ? 'Beeil dich · ' + wohin : wohin; }
    else if (an) { farbe = '#ff5a4a'; R.uStand.value.set(1, 1, 0, 1); oben = 'NEBEL ZIEHT ZUM BOSS'; gross = fog.r > 0 ? `${Math.round(fog.r)} m` : '—'; unten = 'Bleib im roten Ring'; if (fog.r > 0 && fog.x != null) { const x = I.X(fog.x), zz = I.Z(fog.z), r = fog.r * I.s; U.uNebel.value.set(x, zz, r, 0); this.wand.visible = r < RK * 1.6; this.wand.position.set(x, 0.003, zz); this.wand.scale.set(r, 1, r); this.wand.userData.u.uA.value = sm(0.8, 1.3, z) * (0.9 + 0.2 * Math.sin(t * 5)); } }
    else { R.uStand.value.set(1, 0, 0, 1); gross = I.L.variantName || 'Weltenkarte'; name = true; unten = wohin; } R.uFA.value.set(farbe);
    this.zeige(self.zeig, dt); if (this.wort) { oben = this.wort.n === 'Truhe' ? 'UNGEÖFFNET' : 'ORT'; gross = this.wort.n; name = true; unten = `${Math.round(Math.hypot(this.wort.x - self.x, this.wort.z - self.z))} m entfernt`; farbe = this.wort.n === 'Truhe' ? '#ffd46a' : '#ffffff'; }
    this.text.male(oben, gross, unten, farbe, name); const fl = Math.hypot(self.fx, self.fz) || 1, fx = self.fx / fl, fz = self.fz / fl, k = sm(0.35, 0.8, z); if (this.polar) this.polar.userData.u.uA.value = sm(1.0, 2.0, z); U.uSchild.value.set(fx * 0.43, fz * 0.43); this.schild.position.set(fx * 0.455, (I.hoch > 0.05 ? 0.212 : 0.172) + Math.sin(t * 1.7) * 0.003 - (1 - k) * 0.12, fz * 0.455); this.schild.rotation.set(0, 0, 0); this.schild.rotation.y = Math.atan2(-fx, -fz); this.schild.rotateX(-0.42 - (1 - k) * 1.2); this.schild.scale.setScalar(Math.max(0.001, k * 1.15)); this.schild.visible = k > 0.01; this.text.m.material.opacity = sm(0.6, 1, k);
    this.stelle(t % 3600); return true;
  }
  // Zauberstab zeigt auf die Karte: nächster Ort unter dem Strahl
  zeige(s, dt) {
    let b = null; if (s && this.zeit > 1) { const h = this.group.position, k = (h.y + 0.012 - s.o.y) / s.d.y; if (k > 0 && k < 2.2) { const x = s.o.x + s.d.x * k - h.x, z = s.o.z + s.d.z * k - h.z; if (Math.hypot(x, z) < RK) { let best = 1e9; for (const o of this.I.orte) { const d = Math.hypot(this.I.X(o.x) - x, this.I.Z(o.z) - z), r = Math.max(0.018, o.r * this.I.s * 1.1); if (d < r && d / r < best) { best = d / r; b = o; } } } } }
    if (b) { this.wort = b; this.wortZ = 0.5; } else if ((this.wortZ -= dt) < 0) this.wort = null;
  }
  weg() { this.group.removeFromParent(); this.male?.weg(); for (const w of [this.ring, this.ich, this.tafel]) w.weg(); for (const s of [this.truhen, this.freunde, this.stern, this.boss]) { s.weg(); s.sgeo?.dispose(); s.schein?.material.dispose(); } this.text.weg(); for (const m of [this.mini, this.land, this.staub]) m.material.dispose(); for (const m of [this.kegel, this.saeule, this.wand, this.polar]) if (m) { m.geometry.dispose(); m.material.dispose(); } }
}

const kann = () => werkDa() && ['Kartenring', 'Kartenschild', 'Kartenich', 'Kartentruhe', 'Kartenfreund', 'Kartenstern', 'Kartenboss'].every(n => werkStueck(n));
// Nur die Landschaft, ohne Instrument: klappt im Zauberbuch aus den Seiten auf (kodex.js). Teilt sich die Daten mit der großen Karte.
export function kleineWelt(L, leicht) {
  if (!L?.heightAt || !kann()) return null; const oben = welt(L, karteninhalt(L, leicht)); if (!oben || !L.grotte || !L.drin) return oben;
  let tief = null, unten = false; return { group: oben.group, update(t, auf, self) { if (self?.x != null) unten = inHoehle(L, self.x, self.z, unten); if (unten && !tief) { tief = welt(L, hoehleninhalt(L, leicht)); if (tief) oben.group.add(tief.group); else unten = false; } if (tief) for (const c of oben.group.children) if (c === tief.group) c.visible = unten; else if (c.userData.obenAn ??= true) c.visible = !unten; (unten ? tief : oben).update(t, auf, self); }, weg() { tief?.weg(); oben.weg(); } };
}
function welt(L, I) {
  if (!I) return null; const { U, UL } = kern(I), G = new THREE.Group(), M = [[I.mini, mini(U, I.leicht), 0], [I.grund, land(UL, I.L, I.leicht), 1], [I.staub, staub(U), 5]].map(([g, m, o]) => { const q = new THREE.Mesh(g, m); q.renderOrder = o; q.frustumCulled = false; q.raycast = () => {}; G.add(q); return m; });
  const liegt = new THREE.Group(); liegt.rotation.x = -Math.PI / 2; G.add(liegt); const dreh = [0, 0], ich = new WerkStueck('Kartenich', { welt: true, order: 2, karte: true, teil: (i, n, t, o) => { if (n === 'Pfeil') o[5] = dreh[0] + Math.PI; else if (n === 'Kreis') o[6] = 1.2; } }), ziel = I.ziel || I.boss ? new WerkStueck(I.ziel ? 'Kartenstern' : 'Kartenboss', { welt: true, order: 2, karte: true }) : null; liegt.add(ich.mesh); if (ziel) liegt.add(ziel.mesh); const MM = wegmale(I.L), male = MM ? new Malsatz(MM, null, 3) : null; if (male) G.add(male.mesh);
  const an = (w, x, z, k, hoch) => { const p = I.P(x, z, V2), r = Math.hypot(p.x, p.z), q = r > RK ? RK / r : 1; w.mesh.position.set(p.x * q, -p.z * q, p.y + hoch); w.mesh.scale.setScalar(Math.max(0.001, k)); return p; };
  return { group: G, update(t, auf, self) { U.uT.value = t % 3600; U.uB.value = Math.min(3, auf * 1.12); const k = sm(0.9, 1.3, auf); if (self?.x != null) { dreh[0] = self.yaw || 0; const p = an(ich, self.x, self.z, 1.5 * k, 0.004); U.uIch.value.set(p.x, p.z, (t / 3.2 % 1) * 0.62, (1 - t / 3.2 % 1) * k); ich.stelle(t); } if (ziel) { const q = I.ziel || I.boss; an(ziel, q.x, q.z, 1.5 * k, I.ziel ? 0.010 : I.hoch); } male?.stelle((x, z) => { const p = I.P(x, z, V2), r = Math.hypot(p.x, p.z); if (r > RK) { p.x *= RK / r; p.z *= RK / r; } return p; }, 0.030, () => k, t, I.s); },
    weg() { ich.weg(); ziel?.weg(); male?.weg(); M.forEach(m => m.dispose()); G.removeFromParent(); } };
}
export function makeHoloMap(leicht) {
  const group = new THREE.Group(); group.visible = false; let K = null, alt = null, L0 = null, ruht = null, unten = false;   // ruht: die andere Karte (Landschaft oder Höhle), die gerade nicht gilt
  const kl = () => typeof leicht === 'function' ? leicht() : !!leicht;
  // In der Höhle zeigt das Instrument die Höhle, draußen die Landschaft
  const wechsle = (u) => { if (u === unten || !K) return; if (!ruht) { const I = u ? hoehleninhalt(L0, kl()) : null; if (!I) return; ruht = new Karte(I); group.add(ruht.group); } const n = ruht; ruht = K; K = n; unten = u; ruht.group.visible = false; K.group.visible = true; K.zu = ruht.zu; K.zeit = Math.min(ruht.zeit, 0.45); K.erst = false; K.puls = 0; K.group.position.copy(ruht.group.position); ruht.zu = false; ruht.zeit = 0; };
  const hole = (L) => { if (L0 === L && (K || alt)) return; aus(); L0 = L; const I = kann() ? karteninhalt(L, typeof leicht === 'function' ? leicht() : !!leicht) : null; if (I) { K = new Karte(I); group.add(K.group); if (L.grotte && L.drin) { const U = hoehleninhalt(L, kl()); if (U) { ruht = new Karte(U); ruht.group.visible = false; group.add(ruht.group); } } } else { alt = einfach(); group.add(alt.group); } };
  const aus = () => { K?.weg(); K = null; ruht?.weg(); ruht = null; unten = false; if (alt) { alt.forget(); alt.group.removeFromParent(); alt = null; } L0 = null; };
  return {
    group, get open() { return K ? group.visible && !K.zu : !!alt?.open; }, get karte() { return K; },
    // hinter der Schwarzblende: Karte schon bauen, damit sie mit vorgewärmt wird
    bereite(L) { if (L?.heightAt) hole(L); },
    show(L, pos, fwd) { if (!L?.heightAt) return false; hole(L); if (alt) { const r = alt.show(L, pos, fwd); group.visible = alt.group.visible; return r; } wechsle(inHoehle(L, pos.x, pos.z, unten)); K.zeit = Math.max(0, K.zu ? K.zeit : 0); K.zu = false; K.erst = true; K.puls = 0; group.visible = true; K.group.position.set(pos.x + fwd.x * 0.62, pos.y - 0.46, pos.z + fwd.z * 0.62); return true; },
    hide(now) { if (alt) { alt.hide(now); group.visible = alt.group.visible; } else if (now) { group.visible = false; if (K) { K.zu = false; K.zeit = 0; } } else if (group.visible && K) K.zu = true; },
    forget() { aus(); group.visible = false; },
    update(dt, t, self, others, chests, fog = null) { if (!group.visible) return; if (alt) { alt.update(dt, t, self, others, chests, fog); group.visible = alt.group.visible; } else if (wechsle(inHoehle(L0, self.x, self.z, unten)), !K?.update(dt, t, self, others, chests, fog)) { group.visible = false; if (K) K.zu = false; } },
  };
}
