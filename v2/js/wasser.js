// Wasser für alle Ebenen: Teiche, Oasen, Becken, Pfützen, offene Stellen im Eis.
//  • Wellen: eine in sich geschlossene Bewegung aus 32 berechneten Bildern (wasser/wellen.jpg: Neigung und Lichtnetz), in zwei Größen übereinander
//  • Tiefe je Ecke aus dem Gelände: durchsichtig am Ufer, satt in der Mitte; der Grund (Kiesel, Sand) bricht sich in den Wellen, darauf tanzen Lichtnetze
//  • Spiegelung: die echte Umgebung, einmal rundum aufgenommen (eine Seite je Bild) und auf den Ort bezogen; dazu Sonne, Mond, Laternen und Irrlichter
//  • Zugefrorene Seen (Eis): Risse und Luftblasen in mehreren Tiefen, darunter Lichtnetze und Fischschatten, darüber Reif und wehender Schnee
//  • Uferschaum schwappt, Ringe von Regen, springenden Fischen und watenden Spielern laufen auseinander
// Ein Zeichenaufruf je Wasser-Objekt, beliebig viele Flächen darin.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lib, weltbilder } from './assets.js';
import { ladeHD } from './hd.js';
import { ZELLEN } from './cells.js';

const ORT = 'assets/wasser/', BILDER = 32, DAUER = 6.4, RINGE = 8, LICHTER = 8;
let TEX = null, laedt = null;
const laden = (url) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });

// Einmal je Sitzung; leicht = Quest (halbe Auflösung). Fehlen die Bilder, bleibt hatWasser() false und die Welten zeichnen ihr altes Wasser.
export function ladeWasser(leicht = false) {
  return laedt ??= (async () => {
    const bild = (n) => new THREE.TextureLoader().loadAsync(ORT + n).catch(() => null), [w, g, e] = await Promise.all([laden(ORT + 'wellen.jpg'), bild('grund.jpg'), bild('eis.jpg')]); if (!w || !g) { laedt = null; return false; }
    const N = leicht ? 128 : 256, c = document.createElement('canvas'); c.width = N * 8; c.height = N * 4; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(w, 0, 0, c.width, c.height);
    const D = new Uint8Array(N * N * 4 * BILDER); for (let i = 0; i < BILDER; i++) D.set(x.getImageData(i % 8 * N, (i >> 3) * N, N, N).data, i * N * N * 4);
    const wellen = new THREE.DataArrayTexture(D, N, N, BILDER); wellen.wrapS = wellen.wrapT = THREE.RepeatWrapping; wellen.minFilter = THREE.LinearMipmapLinearFilter; wellen.magFilter = THREE.LinearFilter; wellen.generateMipmaps = true; wellen.anisotropy = leicht ? 2 : 8; wellen.needsUpdate = true;
    g.wrapS = g.wrapT = THREE.RepeatWrapping; g.colorSpace = THREE.SRGBColorSpace; g.anisotropy = leicht ? 2 : 8; wellen.userData = { shared: true }; g.userData.shared = true; if (e) { e.wrapS = e.wrapT = THREE.RepeatWrapping; e.anisotropy = leicht ? 2 : 8; e.userData.shared = true; } TEX = { wellen, grund: g, eis: e, leicht }; for (const t of [wellen, g, e]) if (t) weltbilder.add(t); return true;
  })();
}
export const hatWasser = () => !!TEX, hatEis = () => !!TEX?.eis;
// Kleine Becken und Brunnen, deren Wasser ein Teil des Modells ist: Der Stoff bekommt dieselben Wellenbilder wie die Teiche – Lichtnetz am Grund, Spiegelung des
// Himmels je nach Blickwinkel und Glitzern. zeit: { value } in Sekunden. Ohne geladene Bilder bleibt der Stoff, wie er ist.
export function beckenstoff(m, zeit, { oben = [0.95, 0.80, 0.52], glanz = 1 } = {}) {
  if (m.userData.becken) return; m.userData.becken = true; const vor = m.onBeforeCompile, u = { oben: { value: new THREE.Color(...oben) }, glanz: { value: glanz } };
  m.onBeforeCompile = (sh, r) => {
    vor.call(m, sh, r); if (!TEX) return; Object.assign(sh.uniforms, { bWellen: { value: TEX.wellen }, bZeit: zeit, bOben: u.oben, bGlanz: u.glanz });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBeck;').replace('#include <project_vertex>', '#include <project_vertex>\n  vBeck = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray bWellen; uniform float bZeit, bGlanz; uniform vec3 bOben; varying vec3 vBeck;
vec3 bWelle(vec2 p, float ab){ float f = fract(bZeit / ${DAUER.toFixed(1)} + ab) * ${BILDER.toFixed(1)}, i = floor(f); return mix(texture(bWellen, vec3(p, i)).xyz, texture(bWellen, vec3(p, mod(i + 1.0, ${BILDER.toFixed(1)}))).xyz, f - i); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 bA = bWelle(vBeck.xz * 0.62, 0.0), bB = bWelle(vec2(vBeck.x * 0.6 - vBeck.z * 0.8, vBeck.x * 0.8 + vBeck.z * 0.6) * 0.27 + 0.3, 0.4); vec2 bS = (bA.xy - 0.5) * 0.55 + (bB.xy - 0.5) * 0.45;
    vec3 bV = normalize(cameraPosition - vBeck), bN = normalize(vec3(-bS.x, 1.0, -bS.y)), bR = reflect(-bV, bN); float bF = 0.03 + 0.72 * pow(1.0 - max(dot(bN, bV), 0.0), 3.6);
    float bNetz = bWelle(vBeck.xz * 0.45 + bS * 0.22 - bV.xz * 0.10, 0.2).z, bK = smoothstep(0.35, 0.95, bNetz);
    diffuseColor.rgb *= 0.62 + 0.42 * bNetz + 1.10 * bK; diffuseColor.rgb = mix(diffuseColor.rgb, bOben * 0.55, bF); totalEmissiveRadiance *= 0.55 + 1.5 * bK;
    totalEmissiveRadiance += bGlanz * bOben * (bF * 0.16 + pow(max(dot(bR, normalize(vec3(0.35, 0.80, 0.28))), 0.0), 90.0) * 0.9 + pow(max(dot(bR, normalize(vec3(-0.55, 0.62, -0.40))), 0.0), 140.0) * 0.7); }`);
  };
  m.customProgramCacheKey = () => 'becken' + (TEX ? 1 : 0); m.needsUpdate = true;
}
// Himmelslicht und Sonne einer fertigen Welt
export const lichtAus = (g) => ({ hemi: g.children.find(o => o.isHemisphereLight), sonne: g.children.find(o => o.isDirectionalLight) });

// Hebung der Oberfläche (PC); Seerosen und Enten nehmen dieselbe Formel
const HEBUNG = `float hebung(vec2 p, float t){ return 0.011 * sin(p.x * 1.7 + p.y * 0.9 + t * 1.55) + 0.008 * sin(p.x * -1.1 + p.y * 2.1 + t * 1.9) + 0.005 * sin(p.x * 3.3 + p.y * 2.6 - t * 2.6); }\n`;
const VERT = HEBUNG + `attribute float tiefe; attribute float rand; attribute float nr; uniform float offen[8]; varying float vT; varying float vR; varying vec3 vW; uniform float t;
  #include <fog_pars_vertex>
  void main(){ vT = tiefe; vR = rand * offen[int(nr)]; vec4 w = modelMatrix * vec4(position, 1.0);
    #if defined(HOCH) && !defined(EIS)
    float k = smoothstep(0.02, 0.5, tiefe); w.y += k * hebung(w.xz, t);
    #endif
    vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const FRAG = `precision highp sampler2DArray;
  uniform sampler2DArray wellen; uniform sampler2D grund; uniform samplerCube spiegel; uniform float spiegelAn, spiegelR, t, regen, blitz, hub, klar, sonnenGlanz, saum, lichtGlanz; uniform vec3 spiegelM, tief, flach, grundTon, oben, seite, sonne, sonnenFarbe, umgebung, schaumTon;
  uniform vec4 ringe[${RINGE}]; uniform vec4 lichtPos[${LICHTER}]; uniform vec3 lichtFarbe[${LICHTER}];
  varying float vT; varying float vR; varying vec3 vW;
  #include <fog_pars_fragment>
  vec3 welle(vec2 p, float ab){ float f = fract(t / ${DAUER.toFixed(1)} + ab) * ${BILDER.toFixed(1)}, i = floor(f); return mix(texture(wellen, vec3(p, i)).xyz, texture(wellen, vec3(p, mod(i + 1.0, ${BILDER.toFixed(1)}))).xyz, f - i); }
  float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec2 tropfen(vec2 p, float ab){ vec2 g = p * 1.9 + ab * 7.3, id = floor(g), f = fract(g) - 0.5; float n = t * 0.9 + h21(id + ab) * 7.0, r = floor(n), ph = n - r; vec2 o = (vec2(h21(id + r * 1.7 + ab), h21(id.yx + r * 2.3 + ab)) - 0.5) * 0.55, d = f - o; float l = length(d), x = l - ph * 0.42; return d / max(l, 0.02) * sin(x * 52.0) * exp(-x * x * 260.0) * (1.0 - ph) * (1.0 - ph); }
  void main(){
    vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; vec2 p = vW.xz;
    // Wellen in zwei Größen und Richtungen, in der Ferne ruhiger
    vec3 a = welle(p * 0.29, 0.0), b = welle(vec2(p.x * 0.80 - p.y * 0.60, p.x * 0.60 + p.y * 0.80) * 0.107 + 0.37, 0.41);
    vec2 s = (a.xy - 0.5) * 0.50 + vec2(b.x * 0.80 + b.y * 0.60 - 0.70, -b.x * 0.60 + b.y * 0.80 - 0.10) * 0.42;
    vec2 sg = s * 0.42 * hub * smoothstep(-0.02, saum * 3.5, vT);
    #ifdef HOCH
    float fein = exp(-dist * 0.07); vec3 c0 = welle(vec2(p.x * 0.45 + p.y * 0.89, -p.x * 0.89 + p.y * 0.45) * 0.93 + 0.13, 0.23); s += (c0.xy - 0.5) * 0.42 * fein;
    #endif
    s *= hub * smoothstep(-0.02, saum * 3.5, vT) / (1.0 + dist * 0.018);
    for (int i = 0; i < ${RINGE}; i++) { float w = ringe[i].w; if (w <= 0.0) continue; vec2 d = p - ringe[i].xy; float l = length(d), alt = t - ringe[i].z, x = l - alt * 0.62; s += d / max(l, 0.05) * sin(x * 21.0) * exp(-x * x * 16.0 - alt * 0.75) * w / (0.6 + l * 0.7); }
    if (regen > 0.0) s += (tropfen(p, 0.0) + tropfen(p * 1.37 + 4.1, 3.0)) * 0.42 * regen * exp(-dist * 0.05);
    vec3 N = normalize(vec3(-s.x, 1.0, -s.y));
    // Blick unter Wasser: gebrochener Strahl bis zum Grund
    float T = max(vT, 0.0); vec3 U = refract(-V, normalize(vec3(-sg.x, 1.0, -sg.y)), 0.752); float weg = T / max(-U.y, 0.42); vec2 pg = p + U.xz * weg;
    vec3 boden = texture2D(grund, pg * 0.42).rgb * grundTon;
    float netz = welle(pg * 0.26 + sonne.xz * T * 0.2, 0.0).z;
    #ifdef HOCH
    netz = netz * 0.75 + 0.55 * welle(pg.yx * 0.17 + 0.21, 0.63).z;
    #endif
    float hell = max(sonne.y, 0.0); vec3 licht = umgebung + sonnenFarbe * hell * (0.26 + (2.6 * netz * netz + 1.5 * netz) * smoothstep(0.0, 0.30, T) * exp(-T * 0.12)) + blitz;
    vec3 durch = exp(-weg * (vec3(1.05) - flach / max(max(flach.r, max(flach.g, flach.b)), 0.05)) * 0.80 / klar - weg * 0.16 / klar);
    vec3 streu = mix(flach, tief, 1.0 - exp(-T * 1.6)) * (umgebung + sonnenFarbe * (0.35 + 0.45 * hell) + blitz);
    streu *= 1.0 + 0.55 * dot(s, sonne.xz);   // Licht fällt durch die Wellenkämme
    vec3 wasser = boden * licht * durch + streu * (1.0 - dot(durch, vec3(0.333)));
    // Spiegelung
    float kos = max(dot(N, V), 0.0), F = 0.025 + 0.90 * pow(1.0 - kos, 4.2); vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02; R = normalize(R);
    vec3 q = vW - spiegelM; float bb = dot(q, R), cc = dot(q, q) - spiegelR * spiegelR; vec3 rr = q + R * (sqrt(max(bb * bb - cc, 0.0)) - bb);
    vec3 bild = mix(mix(seite, oben, pow(clamp(R.y, 0.0, 1.0), 0.55)), texture(spiegel, rr, 0.5 + min(dist * 0.07, 2.2)).rgb, spiegelAn) + blitz * 0.5;
    float so = max(dot(R, sonne), 0.0); vec3 glanz = sonnenFarbe * sonnenGlanz * (pow(so, 1800.0) * 9.0 + pow(so, 220.0) * 0.16 + pow(so, 14.0) * 0.05);
    for (int i = 0; i < ${LICHTER}; i++) { float k = lichtPos[i].w; if (k <= 0.0) continue; vec3 l = lichtPos[i].xyz - vW; float d2 = dot(l, l), c = max(dot(R, l) / sqrt(d2), 0.0), nah = k / (1.0 + d2 * 0.012); glanz += lichtFarbe[i] * nah * lichtGlanz * (pow(c, 700.0) * 7.0 + pow(c, 50.0) * 0.45); wasser += lichtFarbe[i] * nah * 0.10 / (1.0 + d2 * 0.35) * (0.4 + netz * min(hub, 1.0)); }
    vec3 col = mix(wasser, bild, F) + glanz * (0.09 + 1.5 * F);
    // Uferschaum: schmale Kante, die schwappt, und ein Streifen, der hinausläuft
    float muster = 0.5, schaum = 0.0;
    if (T < 0.36 && schaumTon.r > 0.0) {   // nur am Ufer rechnen
      float sp = 0.5 + 0.5 * sin(t * 0.75 + b.x * 9.0 + p.x * 0.6), e = T - 0.018 - 0.030 * sp, l2 = fract(t * 0.085 + b.y * 1.6), st = smoothstep(0.035, 0.0, abs(T - 0.05 - l2 * 0.24)) * (1.0 - l2) * l2 * 3.0; muster = a.z * 0.75 + welle(p * 0.83, 0.2).z * 0.6;
      schaum = clamp(smoothstep(0.055, 0.0, e) * smoothstep(-0.03, 0.0, vT) * (0.45 + 1.2 * muster) + st * smoothstep(0.25, 0.8, muster), 0.0, 1.0) * schaumTon.r;
      col = mix(col, vec3(0.92, 0.97, 1.0) * (umgebung * 1.25 + sonnenFarbe * (0.25 + 0.5 * hell) + blitz), schaum * 0.8);
    }
    float nass = smoothstep(-0.75 * saum, -0.004, vT) * smoothstep(0.03, -0.004, vT) * (0.75 + 0.25 * muster);
    float al = max(max(smoothstep(0.0, saum, T), F * smoothstep(0.0, saum * 0.3, T)), schaum) * vR; if (vT < 0.004) { col = mix(vec3(0.030, 0.026, 0.016) * umgebung, col, al); al = max(al, nass * 0.52 * vR); }
    gl_FragColor = vec4(col, al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
// Eisdecke: loecher = Dünneisstellen (x, z, r, Zustand: -1 keine, 0 dünn, 1 offen), mitte = x, z, r des Sees
const FRAG_EIS = `precision highp sampler2DArray;
  uniform sampler2DArray wellen; uniform sampler2D eis; uniform samplerCube spiegel; uniform float spiegelAn, spiegelR, t, blitz, sonnenGlanz, schnee, lichtGlanz; uniform vec3 spiegelM, tief, flach, oben, seite, sonne, sonnenFarbe, umgebung, mitte;
  uniform vec4 loecher[6]; uniform vec4 lichtPos[${LICHTER}]; uniform vec3 lichtFarbe[${LICHTER}];
  varying float vT; varying float vR; varying vec3 vW;
  #include <fog_pars_fragment>
  vec3 welle(vec2 p, float ab){ float f = fract(t / ${DAUER.toFixed(1)} * 0.5 + ab) * ${BILDER.toFixed(1)}, i = floor(f); return mix(texture(wellen, vec3(p, i)).xyz, texture(wellen, vec3(p, mod(i + 1.0, ${BILDER.toFixed(1)}))).xyz, f - i); }
  // Schatten eines Fisches, der unter dem Eis seine Runde zieht
  float fisch(vec2 p, float n){ float w = t * (0.16 + 0.05 * n) + n * 2.1, rr = mitte.z * (0.30 + 0.17 * n) * (1.0 + 0.16 * sin(w * 1.7 + n)); vec2 o = mitte.xy + rr * vec2(cos(w), sin(w * (n > 0.5 ? 1.0 : 1.35))), v = normalize(vec2(-sin(w), cos(w * (n > 0.5 ? 1.0 : 1.35)))), d = p - o; float u = dot(d, v), q = dot(d, vec2(-v.y, v.x)) + 0.07 * sin(u * 5.0 - t * 5.0) * (0.5 - u); float g = 0.62 - 0.1 * n; u /= g; q /= g;
    float leib = length(vec2(u * 0.85, q * (3.3 + 1.6 * smoothstep(0.1, -0.7, u)))) - 0.62, flosse = max(abs(q) - 0.36 * clamp(-(u + 0.55) * 1.9, 0.0, 1.0), abs(u + 0.82) - 0.24); return smoothstep(0.14, -0.08, min(leib, flosse)); }
  void main(){
    vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; vec2 p = vW.xz; float d = length(p - mitte.xy) / mitte.z;
    vec3 U = refract(-V, vec3(0.0, 1.0, 0.0), 0.763); vec2 k = U.xz / max(-U.y, 0.3); const float M = 0.155;   // je Meter Tiefe wandert das Bild um k
    vec3 e = texture2D(eis, p * M).rgb, e2 = texture2D(eis, vec2(p.y, -p.x) * 0.043 + 0.31).rgb; float nah = exp(-dist * 0.055);
    // Risse stehen als Wände im Eis: dieselbe Zeichnung in mehreren Tiefen, nach unten schwächer
    float risse = e.r, wand = 0.0;
    #ifdef HOCH
    for (int i = 1; i <= 7; i++) { float h = float(i) * 0.045; wand += texture2D(eis, (p + k * h) * M, 0.6 + float(i) * 0.32).r * (1.0 - float(i) * 0.11); } wand *= 0.42;
    float blasen = texture2D(eis, (p + k * 0.10) * M * 1.15 + 0.2).g * 0.85 + texture2D(eis, (p.yx + k.yx * 0.24) * M * 0.9 + 0.55).g * 0.6 + texture2D(eis, (p + k * 0.42) * M * 0.7 + 0.8).g * 0.38;
    #else
    for (int i = 1; i <= 3; i++) wand += texture2D(eis, (p + k * float(i) * 0.09) * M, 0.8 + float(i) * 0.6).r * (1.0 - float(i) * 0.24); wand *= 0.66;
    float blasen = texture2D(eis, (p + k * 0.14) * M * 1.15 + 0.2).g * 0.9;
    #endif
    blasen = max(blasen - 0.07, 0.0) * 1.08;
    // dünne und offene Stellen
    float duenn = 0.0, offen = 0.0, rand = 0.0;
    for (int i = 0; i < 6; i++) { vec4 l = loecher[i]; if (l.w < -0.5) continue; vec2 q = p - l.xy; float w = atan(q.y, q.x) * 3.0 + float(i), r = length(q) / l.z; if (r > 1.7) continue; r += 0.05 * sin(w) + 0.04 * sin(w * 2.3); if (l.w > 0.5) { offen = max(offen, smoothstep(1.03, 0.99, r)); rand = max(rand, smoothstep(1.32, 1.0, r)); } else duenn = max(duenn, smoothstep(1.15, 0.55, r)); }
    // Tiefe: klares, dunkles Eis in der Mitte, milchig am Ufer; darunter bewegtes Wasser mit Lichtnetz und Fischen
    vec2 pg = p + k * 0.9; float netz = welle(pg * 0.12 + e2.b * 0.05, 0.0).z, milch = clamp(smoothstep(0.35, 1.02, d + (e2.b - 0.4) * 0.7) * 0.75 + 0.10 + (e.b - 0.4) * 0.35, 0.0, 1.0); float hell = max(sonne.y, 0.0);
    vec3 licht = umgebung + sonnenFarbe * (0.30 + 0.60 * hell) + blitz, col = mix(tief * (0.75 + 1.5 * netz), flach, milch * 0.62) * licht;
    float f = max(fisch(pg, 0.0), max(fisch(pg, 1.0), fisch(pg, 2.0))); col *= 1.0 - 0.72 * f * (1.0 - milch * 0.8);
    col = mix(col, tief * licht * 0.55, duenn * 0.55); wand *= 1.0 + duenn * 0.8;
    vec3 weiss = vec3(0.80, 0.93, 1.0) * licht; col += flach * licht * (wand * 0.85 + blasen * 0.10) * (0.35 + 0.65 * nah); col = mix(col, weiss * 0.92, clamp(blasen * 0.62 + wand * 0.22, 0.0, 0.85) * (0.25 + 0.75 * nah)); col = mix(col, weiss, clamp(risse * 0.95 + texture2D(eis, p * 0.052 + 0.17).r * 0.8, 0.0, 1.0) * 0.85);
    for (int i = 0; i < ${LICHTER}; i++) { float w = lichtPos[i].w; if (w <= 0.0) continue; vec3 l = lichtPos[i].xyz - vW; float d2 = dot(l, l); col += (flach + 0.1) * lichtFarbe[i] * w * 0.5 / (1.0 + d2 * 0.25) * (0.5 + wand + blasen); }
    // Reif, Schneewehen und Schnee, der über das Eis zieht
    float wehe = e2.b * 0.62 + e.b * 0.38 + smoothstep(0.60, 1.04, d) * 0.42 + rand * 0.10, reif = smoothstep(0.62 - 0.10 * schnee, 0.80 - 0.10 * schnee, wehe) * (1.0 - duenn * 0.9), hauch = smoothstep(0.34, 0.62, wehe) * 0.16;
    vec2 wi = vec2(0.94, 0.34); float s1 = texture2D(eis, vec2(dot(p, wi) * 0.045 - t * 0.075, dot(p, vec2(-wi.y, wi.x)) * 0.21 + 0.06 * sin(t * 0.3 + p.x * 0.3))).b, s2 = texture2D(eis, vec2(dot(p, wi) * 0.09 - t * 0.17, dot(p, vec2(-wi.y, wi.x)) * 0.43 + 0.4)).b; float zug = smoothstep(0.42, 0.78, s1 * 0.62 + s2 * 0.45) * (0.13 + 0.60 * schnee);
    float decke = clamp(max(reif, hauch) + zug * (1.0 - reif * 0.6), 0.0, 1.0); vec3 schneeTon = vec3(0.90, 0.95, 1.0) * (umgebung * 1.12 + sonnenFarbe * (0.18 + 0.72 * hell) + blitz) * (0.90 + 0.20 * e.b);
    // Glätte: Eis spiegelt, Reif streut
    vec2 sn = (texture(wellen, vec3(p * 0.37, 3.0)).xy - 0.5) * 0.10 + (texture(wellen, vec3(p.yx * 1.7, 9.0)).xy - 0.5) * 0.07 * nah + (e.b - 0.5) * 0.02; vec3 N = normalize(vec3(-sn.x - risse * 0.10, 1.0, -sn.y));
    float F = (0.03 + 0.72 * pow(1.0 - max(dot(N, V), 0.0), 4.0)) * (1.0 - decke * 0.9); vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02; R = normalize(R);
    vec3 q = vW - spiegelM; float bb = dot(q, R), cc = dot(q, q) - spiegelR * spiegelR; vec3 rr = q + R * (sqrt(max(bb * bb - cc, 0.0)) - bb);
    vec3 bild = mix(mix(seite, oben, pow(clamp(R.y, 0.0, 1.0), 0.55)), texture(spiegel, rr, 1.0 + e.b * 2.0 + min(dist * 0.05, 1.5)).rgb, spiegelAn) + blitz * 0.5; bild = mix(vec3(dot(bild, vec3(0.25, 0.6, 0.15))) * vec3(0.92, 1.04, 1.08), bild, 0.42);   // Eis nimmt dem Himmel die Farbe
    float so = max(dot(R, sonne), 0.0); vec3 glanz = sonnenFarbe * sonnenGlanz * (pow(so, 700.0) * 5.0 + pow(so, 60.0) * 0.22); for (int i = 0; i < ${LICHTER}; i++) { float w = lichtPos[i].w; if (w <= 0.0) continue; vec3 l = lichtPos[i].xyz - vW; float d2 = dot(l, l), c = max(dot(R, l) / sqrt(d2), 0.0); glanz += lichtFarbe[i] * w / (1.0 + d2 * 0.012) * lichtGlanz * (pow(c, 500.0) * 5.0 + pow(c, 40.0) * 0.4); }
    col = mix(col, bild, F) + glanz * (0.10 + 1.4 * F) * (1.0 - decke * 0.85); col = mix(col, schneeTon, decke * 0.94);
    #ifdef HOCH
    { vec2 z = floor(p * 46.0); float h = fract(sin(dot(z, vec2(12.9898, 78.233))) * 43758.5453), fk = step(0.988, h) * pow(0.5 + 0.5 * sin(dot(V, vec3(37.0, 11.0, 29.0)) + h * 900.0), 10.0) * exp(-dist * 0.13); col += (sonnenFarbe * hell + umgebung * 0.5) * fk * 1.6 * smoothstep(0.35, 0.2, length(fract(p * 46.0) - 0.5)); }   // Reif funkelt beim Gehen
    #endif
    col = mix(col, weiss * 1.05, rand * (1.0 - offen) * smoothstep(0.55, 1.0, rand) * 0.8);
    gl_FragColor = vec4(col, smoothstep(0.0, 0.035, vT) * vR * (1.0 - offen));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
// Himmelskuppeln schreiben Bildschirmfarben; für die Spiegelaufnahme zurück ins Lineare (Umkehrung der Tonwertkurve)
const RUECK = `vec3 zurueck(vec3 c){ vec3 y = clamp(mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)), 0.0, 0.96); y = clamp(mat3(0.64304, 0.05927, 0.00596, 0.31119, 0.93144, 0.06393, 0.04578, 0.00929, 0.93012) * y, 0.0, 0.97); vec3 A = 1.0 - 0.983729 * y, B = 0.0245786 - 0.432951 * y, C = 0.000090537 + 0.238081 * y; return max(mat3(1.76474, -0.14703, -0.03634, -0.67578, 1.16025, -0.16244, -0.08896, -0.01322, 1.19877) * ((sqrt(B * B + 4.0 * A * C) - B) / (2.0 * A)), 0.0) * 0.571; }\n`;
// Die Aufnahme entsteht in Bildschirmfarben (mit denselben Shadern wie das Bild selbst, sonst müsste jeder Stoff mitten im Spiel neu übersetzt werden)
// und wandert von dort umgerechnet in die Würfelseite
let ABZUG = null;
const abzug = (N) => ABZUG ??= (() => {
  const ziel = new THREE.WebGLRenderTarget(N, N, { colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8', minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); ziel.isXRRenderTarget = true;   // so behandelt three es wie den Bildschirm
  const mat = new THREE.ShaderMaterial({ uniforms: { bild: { value: ziel.texture }, ton: { value: new THREE.Vector2(1, 1) } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: RUECK + 'uniform sampler2D bild; uniform vec2 ton; varying vec2 vU; void main(){ vec3 c = texture2D(bild, vU).rgb; gl_FragColor = vec4(ton.y > 0.5 ? zurueck(c) / ton.x : pow(c, vec3(2.2)) * 0.95 / ton.x, 1.0); }' });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); const o = new THREE.Mesh(g, mat); o.frustumCulled = false; const szene = new THREE.Scene(); szene.add(o);
  return { ziel, mat, szene, cam: new THREE.Camera(), bereit: false };
})();
// Vor dem Betreten einer Ebene: die Umrechnung jetzt übersetzen, nicht erst am Ufer
export function wasserVorbereiten(r) {
  if (!TEX || ABZUG?.bereit) return; const Z = abzug(TEX.leicht ? 128 : 256), alt = r.getRenderTarget(), xr = r.xr.enabled, p = new THREE.WebGLRenderTarget(1, 1);
  r.xr.enabled = false; r.setRenderTarget(p); r.render(Z.szene, Z.cam); r.setRenderTarget(alt); r.xr.enabled = xr; p.dispose(); Z.bereit = true;
}

const lin = (a) => new THREE.Vector3(...a.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)), leer = () => new THREE.Vector4(0, 0, 0, 0);
const farbe = (hex) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };
const V0 = new THREE.Vector3(), V1 = new THREE.Vector3();

// flaechen: [{ x, z, r, y, tiefe? (x, z) => m, frei? }] – y = Wasserspiegel. Ohne tiefe wird das Gelände H gefragt; das Wasser reicht genau bis ans Ufer
//   (gesucht vom Rand r nach außen, höchstens frei Meter weiter; ist dort kein Ufer, blendet der Rand aus).
// farben: { tief, flach } in Bildschirmfarben 0..1, grund (Ton des Bodens), klar (Sichttiefe, 1 = Teich) · licht: { hemi, sonne } three-Lichter der Welt
export class Wasser {
  constructor(parent, { flaechen, H, farben = {}, licht = {}, regen = 0, hub = 1, lichter = [], himmel = null, spiegel = true, schaum = 1, sonnenGlanz = 1, spiegelR = 30, nah = 48, saum = 0.1, fein = 1, folgt = 0, lichtGlanz = 1, eis = null }) {
    const L = TEX.leicht, S = Math.round((L ? 48 : 96) * fein), P = [], T = [], R = [], I = [], NR = [];
    flaechen.forEach((f, nr) => {
      const tf = f.tiefe || ((x, z) => f.y - H(x, z)), mitte = P.length / 3, stufen = (fein < 0.5 ? [0.45, 0.8, 1] : L ? [0.3, 0.6, 0.8, 0.9, 0.97, 1] : [0.12, 0.25, 0.38, 0.5, 0.61, 0.71, 0.79, 0.86, 0.91, 0.95, 0.98, 1]); P.push(f.x, f.y, f.z); T.push(tf(f.x, f.z)); R.push(1);
      for (let s = 0; s < S; s++) {
        const a = s / S * 6.28318, ca = Math.cos(a), sa = Math.sin(a), max = f.r + (f.frei ?? 4.2); let d = f.r * (f.tiefe ? 0.3 : 0.55), ufer = false; for (; d < max; d += Math.min(0.08, f.r * 0.05)) if (tf(f.x + ca * d, f.z + sa * d) < -0.75 * saum) { ufer = true; break; } d = Math.min(d, max) + (ufer ? saum * 0.5 : 0);
        for (let k = 0; k < stufen.length; k++) { const q = d * stufen[k], x = f.x + ca * q, z = f.z + sa * q; P.push(x, f.y, z); T.push(tf(x, z)); R.push(ufer ? 1 : Math.min(1, Math.max(0, (d - q) / Math.min(0.9, f.r * 0.3)))); }
      }
      const n = stufen.length; for (let s = 0; s < S; s++) { const u = mitte + 1 + s * n, v = mitte + 1 + (s + 1) % S * n; I.push(mitte, v, u); for (let k = 0; k < n - 1; k++) I.push(u + k, v + k, u + k + 1, v + k, v + k + 1, u + k + 1); }
      while (NR.length < P.length / 3) NR.push(f.teil ?? 0);   // teil: 0–7, einzeln auf- und zuzudecken (oeffnen)
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('tiefe', new THREE.Float32BufferAttribute(T, 1)); geo.setAttribute('rand', new THREE.Float32BufferAttribute(R, 1)); geo.setAttribute('nr', new THREE.Float32BufferAttribute(NR, 1)); geo.setIndex(I); geo.computeBoundingSphere(); geo.boundingSphere.radius += 0.1;
    const f0 = this.haupt = flaechen[0], m = new THREE.Vector3(f0.x, f0.y + 1.1, f0.z), U = this.u = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), wellen: { value: TEX.wellen }, grund: { value: TEX.grund }, spiegel: { value: null }, spiegelAn: { value: 0 }, spiegelR: { value: spiegelR }, spiegelM: { value: m }, t: { value: 0 }, regen: { value: regen }, blitz: { value: 0 }, hub: { value: hub }, sonnenGlanz: { value: sonnenGlanz }, saum: { value: saum }, lichtGlanz: { value: lichtGlanz }, offen: { value: new Array(8).fill(1) }, klar: { value: farben.klar ?? 1 },
      tief: { value: lin(farben.tief || [0.05, 0.24, 0.32]) }, flach: { value: lin(farben.flach || [0.35, 0.68, 0.66]) }, grundTon: { value: new THREE.Vector3(...(farben.grund || [1, 1, 1])) }, oben: { value: farbe(himmel?.[1] ?? 0x3378db) }, seite: { value: farbe(himmel?.[0] ?? 0xc7e3f7) }, schaumTon: { value: new THREE.Vector3(schaum, 0, 0) },
      sonne: { value: new THREE.Vector3(0, 1, 0) }, sonnenFarbe: { value: new THREE.Vector3() }, umgebung: { value: new THREE.Vector3(0.3, 0.3, 0.3) }, ringe: { value: Array.from({ length: RINGE }, leer) }, lichtPos: { value: Array.from({ length: LICHTER }, leer) }, lichtFarbe: { value: Array.from({ length: LICHTER }, () => new THREE.Vector3()) } };
    if (eis) { U.eis = { value: TEX.eis }; U.loecher = { value: eis.loecher }; U.schnee = { value: eis.schnee ?? 0.4 }; U.mitte = { value: new THREE.Vector3(f0.x, f0.z, f0.r) }; }   // eis: { loecher: [Vector4 × 6], schnee }
    const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: eis ? FRAG_EIS : FRAG, transparent: true, depthWrite: false, fog: true, defines: { ...(L ? {} : { HOCH: 1 }), ...(eis ? { EIS: 1 } : {}) } }); this.eis = eis;
    this.mesh = new THREE.Mesh(geo, mat); this.mesh.renderOrder = 1; this.mesh.name = 'Wasser'; parent.add(this.mesh); this.mesh.onBeforeRender = (r) => { this.renderer = r; }; geo.addEventListener('dispose', () => this.dispose());   // räumt mit der Ebene auf (disposeGroup)
    this.flaechen = flaechen; this.licht = licht; this.n = 0; this.t = 0; this.zeit = 2; this.schritt = 0; this.px = this.pz = 0; this.nah = nah; this.seiten = spiegel ? 0 : 99; this.parent = parent;
    this.folgt = L ? 0 : folgt; this.lichter = lichter.map(l => { const c = new THREE.Color(l.c ?? 0xffffff); return { x: l.x, y: l.y, z: l.z, k: l.k ?? 1, r: c.r, g: c.g, b: c.b, d: Math.hypot(l.x - f0.x, l.z - f0.z) }; }); this.wahl = 0; this.waehlen(f0.x, f0.z); this.beleuchten();
  }
  beleuchten() { const { hemi, sonne } = this.licht, U = this.u; if (hemi) { const c = hemi.color, g = hemi.groundColor, k = hemi.intensity / Math.PI; U.umgebung.value.set((c.r * 0.8 + g.r * 0.2) * k, (c.g * 0.8 + g.g * 0.2) * k, (c.b * 0.8 + g.b * 0.2) * k); } if (sonne) { const c = sonne.color, k = sonne.intensity / Math.PI; U.sonnenFarbe.value.set(c.r * k, c.g * k, c.b * k); U.sonne.value.copy(sonne.position).normalize(); } }
  // die acht nächsten Lichter spiegeln sich
  waehlen(x, z) { const l = this.lichter, U = this.u; if (l.length > LICHTER || !this.gewaehlt) { for (const q of l) q.d = (q.x - x) ** 2 + (q.z - z) ** 2; l.sort((a, b) => a.d - b.d); this.gewaehlt = true; for (let i = 0; i < LICHTER; i++) { const q = l[i]; if (q) { U.lichtPos.value[i].set(q.x, q.y, q.z, Math.min(1.5, q.k)); U.lichtFarbe.value[i].set(q.r, q.g, q.b); } else U.lichtPos.value[i].w = 0; } } }
  oeffnen(teil, k) { this.u.offen.value[teil] = k; this.mesh.visible = this.u.offen.value.some(v => v > 0); }
  // Kreise auf dem Wasser: Ort und Stärke (0.05 zart … 0.5 kräftig)
  ring(x, z, k = 0.2) { this.u.ringe.value[this.n++ % RINGE].set(x, z, this.t, k); }
  in(x, z, spiel = 0) { for (const f of this.flaechen) if (Math.hypot(x - f.x, z - f.z) < f.r + spiel) return f; return null; }
  // Rundum-Aufnahme für die Spiegelung: eine Seite je Bild, ohne Wasser, Glühpunkte und Wesen
  aufnehmen() {
    const r = this.renderer, N = TEX.leicht ? 128 : 256; let sz = this.parent; while (sz.parent) sz = sz.parent; if (!r || !sz.isScene) return;
    if (this.seiten === 0) this.ort = (this.orte ||= [new THREE.Vector3(), new THREE.Vector3()])[this.nrZiel = this.nrZiel ? 0 : 1].copy(this.neuOrt || this.u.spiegelM.value); const ziele = this.ziele ||= []; this.ziel = ziele[this.nrZiel];
    if (!this.ziel) { this.ziel = ziele[this.nrZiel] = new THREE.WebGLCubeRenderTarget(N, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); }
    if (!this.kamera) { this.kamera = new THREE.CubeCamera(0.25, 420, this.ziel); this.kamera.coordinateSystem = r.coordinateSystem; this.kamera.updateCoordinateSystem(); } this.kamera.position.copy(this.ort); this.kamera.updateMatrixWorld(true);
    const weg = []; sz.traverseVisible(o => { const m = o.material; if (o.userData.himmel || !m || Array.isArray(m) || m.isShaderMaterial && m.side === THREE.BackSide) return; if (o === this.mesh || o.isPoints || o.isSprite || o.isSkinnedMesh || m.isShaderMaterial || m.blending === THREE.AdditiveBlending) weg.push(o); });
    const Z = abzug(N), alt = r.getRenderTarget(), xr = r.xr.enabled, sch = r.shadowMap.autoUpdate, an = this.seiten; r.xr.enabled = false; r.shadowMap.autoUpdate = false; this.ziel.texture.generateMipmaps = an === 5; Z.mat.uniforms.ton.value.set(r.toneMappingExposure / 1.05, r.toneMapping === THREE.ACESFilmicToneMapping ? 1 : 0);
    for (const o of weg) o.visible = false; const eng = ZELLEN.enger; ZELLEN.grob = TEX.leicht ? 4 : 2; ZELLEN.enger = 0.5;   // im kleinen Rundumbild genügt die gröbste Fassung ohne fernen Kleinkram
    try { r.setRenderTarget(Z.ziel); r.clear(); r.render(sz, this.kamera.children[an]); r.setRenderTarget(this.ziel, an); r.render(Z.szene, Z.cam); } finally { ZELLEN.grob = 0; ZELLEN.enger = eng; r.setRenderTarget(alt); r.xr.enabled = xr; r.shadowMap.autoUpdate = sch; for (const o of weg) o.visible = true; }
    if (++this.seiten === 6) { this.u.spiegel.value = this.ziel.texture; this.u.spiegelM.value.copy(this.ort); }
  }
  vorab() { if (this.seiten === 0 && !this.folgt && this.renderer && !ZELLEN.alles) while (this.seiten < 6) this.aufnehmen(); }
  update(dt, t, cam, fx) {
    const U = this.u, f = this.haupt; this.t = U.t.value = t; const d = Math.hypot(cam.x - f.x, cam.z - f.z) - f.r;
    if (this.folgt) { const o = this.u.spiegelM.value; if (this.seiten === 0 && !this.neuOrt) this.neuOrt = new THREE.Vector3(cam.x, f.y + 1.1, cam.z); if (this.seiten === 6 && Math.hypot(cam.x - o.x, cam.z - o.z) > this.folgt) { this.neuOrt.set(cam.x, f.y + 1.1, cam.z); this.seiten = 0; } }
    if ((this.wahl -= dt) < 0) { this.wahl = 0.4; this.waehlen(cam.x, cam.z); }
    this.vorab();   // Seen: alle sechs Seiten im ersten Bild, hinter der Schwarzblende. Später gäbe es beim Näherkommen sechs lange Bilder
    if (this.seiten < 6 && d < this.nah && this.renderer) { if (!TEX.leicht || (this.takt = !this.takt)) this.aufnehmen(); }   // Quest: jedes zweite Bild eine Seite
    else if (this.seiten === 6 && U.spiegelAn.value < 1) U.spiegelAn.value = Math.min(1, U.spiegelAn.value + dt * 3);
    this.beleuchten(); if (d > this.nah || this.eis) return;
    // springende Fische und steigende Blasen
    if (f.r > 3 && !U.regen.value && (this.zeit -= dt) < 0) { this.zeit = 2.5 + Math.random() * 5; const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * f.r * 0.75, x = f.x + Math.cos(a) * q, z = f.z + Math.sin(a) * q, k = Math.random() < 0.3 ? 0.42 : 0.16; this.ring(x, z, k); if (fx && k > 0.3) fx.emit(V0.set(x, f.y + 0.05, z), 9, 0xdff6ff, { speed: 1.3, life: 0.5, gravity: 5, spread: 0.6 }); }
    // wer durchs Wasser watet, zieht Ringe
    const w = this.in(cam.x, cam.z, 1.2); if (w && cam.y - w.y < 2.4) { this.schritt += Math.hypot(cam.x - this.px, cam.z - this.pz); if (this.schritt > 0.5 && (w.tiefe ? w.tiefe(cam.x, cam.z) : 1) > 0) { this.schritt = 0; this.ring(cam.x, cam.z, 0.24); if (fx) fx.emit(V0.set(cam.x, w.y + 0.04, cam.z), 3, 0xdff6ff, { speed: 0.7, life: 0.4, gravity: 4, spread: 0.7 }); } } this.px = cam.x; this.pz = cam.z;
  }
  dispose() { for (const z of this.ziele || []) z?.dispose(); this.ziele = null; this.seiten = 99; }
}

// Höhe eines gerasterten Geländes (PlaneGeometry SIZE × SIZE mit n Feldern) genau so, wie es gezeichnet wird: Ufer und Wasserrand passen dann auf den Zentimeter
export const rasterH = (H, SIZE, n) => { const s = SIZE / n, o = SIZE / 2, C = new Map(), h = (i, j) => { const k = i * 4096 + j; let v = C.get(k); if (v === undefined) C.set(k, v = H(i * s - o, j * s - o)); return v; };
  return (x, z) => { const u = (x + o) / s, v = (z + o) / s, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, D = h(i + 1, j), B = h(i, j + 1); return a + b <= 1 ? h(i, j) + (D - h(i, j)) * a + (B - h(i, j)) * b : h(i + 1, j + 1) + (B - h(i + 1, j + 1)) * (1 - a) + (D - h(i + 1, j + 1)) * (1 - b); }; };

// Moor- und Schlammlöcher: schmiegen sich ans Gelände, der Rand ist ausgefranst, Blasen wölben sich auf und platzen, Entengrütze treibt
export function moor(parent, liste, H, licht) {
  const P = [], Q = [], R = [], I = [], S = 28, K = [0.3, 0.55, 0.78, 1];
  liste.forEach((b, nr) => { const m = P.length / 3; P.push(b.x, H(b.x, b.z) + 0.03, b.z); Q.push(0, 0); R.push(b.r, nr);
    for (let s = 0; s < S; s++) for (const k of K) { const a = s / S * 6.28318, q = b.r * 1.12 * k, x = b.x + Math.cos(a) * q, z = b.z + Math.sin(a) * q; P.push(x, H(x, z) + 0.03 - 0.02 * k, z); Q.push(Math.cos(a) * k * 1.12, Math.sin(a) * k * 1.12); R.push(b.r, nr); }
    for (let s = 0; s < S; s++) { const u = m + 1 + s * 4, v = m + 1 + (s + 1) % S * 4; I.push(m, v, u); for (let k = 0; k < 3; k++) I.push(u + k, v + k, u + k + 1, v + k, v + k + 1, u + k + 1); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('ort', new THREE.Float32BufferAttribute(Q, 2)); geo.setAttribute('art', new THREE.Float32BufferAttribute(R, 2)); geo.setIndex(I); geo.computeBoundingSphere();
  const U = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: { value: 0 }, wellen: { value: TEX.wellen }, umgebung: { value: new THREE.Vector3(0.4, 0.4, 0.4) }, sonnenFarbe: { value: new THREE.Vector3() }, sonne: { value: new THREE.Vector3(0, 1, 0) }, himmel: { value: new THREE.Vector3(0.4, 0.5, 0.6) } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: `attribute vec2 ort; attribute vec2 art; varying vec2 vO; varying vec2 vA; varying vec3 vW;
      #include <fog_pars_vertex>
      void main(){ vO = ort; vA = art; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray wellen; uniform float t; uniform vec3 umgebung, sonnenFarbe, sonne, himmel; varying vec2 vO; varying vec2 vA; varying vec3 vW;
      #include <fog_pars_fragment>
      float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float rausch(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + 1.0), f.x), f.y); }
      void main(){ vec2 p = vW.xz; float d = length(vO) + (rausch(p * 2.3) - 0.5) * 0.22 + (rausch(p * 7.0) - 0.5) * 0.07, bild = floor(fract(t / 19.0) * 32.0), f = fract(fract(t / 19.0) * 32.0);
        vec2 s = (mix(texture(wellen, vec3(p * 0.21, bild)).xy, texture(wellen, vec3(p * 0.21, mod(bild + 1.0, 32.0))).xy, f) - 0.5) * 0.35; float blase = 0.0, haut = 0.0;
        for (int i = 0; i < 6; i++) { float fi = float(i), n = t * (0.22 + 0.05 * fi) + fi * 0.37, r = floor(n), ph = n - r; vec2 o = (vec2(h21(vec2(r, fi + vA.y * 7.0)), h21(vec2(fi + 3.0, r + vA.y * 5.0))) - 0.5) * 1.25 * vA.x, q = vO * vA.x - o; float l = length(q), g = (0.05 + 0.09 * h21(vec2(fi, r))) * smoothstep(0.0, 0.7, ph);
          if (ph < 0.8) { float k = l / g; if (k < 1.0) { s -= q / g * 0.95 * k; blase = max(blase, 1.0 - k * k); haut = max(haut, smoothstep(0.75, 1.0, k)); } } else { float x = l - g - (ph - 0.8) * 1.1; s += q / max(l, 0.02) * exp(-x * x * 900.0) * (1.0 - ph) * 3.5; } }
        vec3 N = normalize(vec3(-s.x, 1.0, -s.y)), V = normalize(cameraPosition - vW), R = reflect(-V, N); float F = 0.03 + 0.75 * pow(1.0 - max(dot(N, V), 0.0), 4.5);
        float w1 = rausch(p * 1.7 + vec2(t * 0.05, -t * 0.03)), w2 = rausch(p * 4.1 - vec2(t * 0.04, t * 0.06)); vec3 c = mix(vec3(0.030, 0.021, 0.010), vec3(0.085, 0.066, 0.026), w1 * 0.7 + w2 * 0.4); c = mix(c, vec3(0.13, 0.11, 0.05), blase * 0.6 + haut * 0.3);
        float dicht = smoothstep(0.42, 0.74, rausch(p * 1.9 + 9.0) * 0.7 + rausch(p * 5.3) * 0.38), gr = 0.0, ton = 0.0; for (int i = 0; i < 3; i++) { float fi = float(i), wi = 0.6 + fi * 1.1; vec2 gz = mat2(cos(wi), sin(wi), -sin(wi), cos(wi)) * p * (15.0 + fi * 7.0) + vec2(sin(t * 0.13 + fi), cos(t * 0.11 + fi)) * 0.8, gi = floor(gz), gf = fract(gz) - 0.5; float zu = h21(gi + fi * 7.0), ra = 0.12 + 0.16 * h21(gi + 4.0); vec2 o = (vec2(h21(gi + 2.0), h21(gi + 5.0)) - 0.5) * (1.0 - 2.0 * ra); float k = step(zu, dicht * 0.85) * smoothstep(ra, ra - 0.05, length(gf - o)); if (k > gr) { gr = k; ton = zu; } } gr *= 1.0 - blase;
        vec3 L = umgebung + sonnenFarbe * max(dot(N, sonne), 0.0) * 0.8; c = c * L * 2.0; c = mix(c, vec3(0.10, 0.20, 0.035) * (0.6 + 0.9 * ton) * L * 1.6, gr);
        c = mix(c, himmel * (umgebung + 0.35 * sonnenFarbe) * 1.3, F * (1.0 - gr * 0.8)) + sonnenFarbe * pow(max(dot(R, sonne), 0.0), 160.0) * 1.6 * (1.0 - gr);
        gl_FragColor = vec4(c, smoothstep(1.02, 0.86, d) * 0.97);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'Moor'; parent.add(mesh); const w = { u: U, licht, beleuchten: Wasser.prototype.beleuchten };
  return { mesh, update(t) { U.t.value = t; w.beleuchten(); } };
}

// ---- Leben im Wasser: Fische, Seerosen. ladeWasserleben(loadKit, leicht) holt das Kit (wasser.glb, Bausteine WA_…)
export async function ladeWasserleben(loadKit, leicht) { return ladeHD(loadKit, 'wasser', 'WA', leicht); }
export const hatWA = (name) => !!lib['WA_' + name];
const EIGEN = (m) => { const n = m.clone(); n.userData = {}; return n; };

// Teile eines Bausteins ohne eigene Bewegung, je Stoff ein Netz (spart Zeichenaufrufe)
const RUHIG = new Map(); function ruhig(e) {
  let l = RUHIG.get(e); if (l) return l; const je = new Map(); for (const p of e.parts) { const m = p.still || p.mat; if (!je.has(m)) je.set(m, []); je.get(m).push(p.geo); }
  l = []; for (const [mat, g] of je) { const eins = g.length > 1 ? mergeGeometries(g.map(q => { const c = q.clone(); for (const k of Object.keys(c.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) c.deleteAttribute(k); return c; })) : g[0]; if (eins) { eins.userData.shared = true; l.push({ geo: eins, mat }); } else for (const q of g) l.push({ geo: q, mat }); }
  RUHIG.set(e, l); return l;
}
// Zerbrochenes Eis: kantige Platten mit gebrochener Kante, oben verschneit, unten blau; vier Formen, einmal erzeugt
let SCHOLLEN = null;
export function schollen() {
  return SCHOLLEN ||= [5, 6, 5, 7].map((n, j) => {
    const L = TEX?.leicht, S = L ? 20 : 44, rr = (k) => { const x = Math.sin(k * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); }, E = [];
    for (let i = 0; i < n; i++) { const a = (i + 0.7 * (rr(i) - 0.5)) / n * 6.283, q = 0.33 + 0.15 * rr(i + 20); E.push([Math.cos(a) * q * 1.25, Math.sin(a) * q]); }
    const U = []; for (let k = 0; k < S; k++) { const t = k / S * n, i = Math.floor(t), f = t - i, A = E[i], B = E[(i + 1) % n], z = 1 + 0.05 * (rr(k + 50) - 0.5) - 0.05 * Math.sin(f * Math.PI) * rr(i + 9); U.push([(A[0] + (B[0] - A[0]) * f) * z, (A[1] + (B[1] - A[1]) * f) * z]); }
    // Ringe von außen nach innen: Fuß unter Wasser, Bruchkante, verschneite Kuppe · [Größe, Höhe, Farbe]
    const RI = [[1.20, 0.002, [0.10, 0.42, 0.52]], [1.05, 0.006, [0.30, 0.68, 0.76]], [1.0, 0.004, [0.34, 0.72, 0.82]], [0.99, 0.034, [0.56, 0.83, 0.92]], [0.955, 0.052, [0.86, 0.95, 1.0]], [0.90, 0.060, [0.93, 0.97, 1.0]], ...(L ? [[0.45, 0.068, [0.95, 0.98, 1.0]]] : [[0.72, 0.064, [0.90, 0.95, 0.99]], [0.5, 0.070, [0.95, 0.98, 1.0]], [0.26, 0.068, [0.93, 0.97, 1.0]]])], P = [], C = [], I = [];
    const huegel = (x, z) => 0.012 * Math.sin(x * 11 + j * 2) * Math.cos(z * 9 - j) + 0.006 * Math.sin(x * 31 + z * 23 + j);
    RI.forEach(([q, y, c], r) => { for (let k = 0; k < S; k++) { const x = U[k][0] * q, z = U[k][1] * q, w = r > 4 ? huegel(x, z) : r > 2 ? 0.010 * (rr(k + r * 60) - 0.5) : 0, h = 0.94 + 0.10 * rr(k * 3 + r * 17); P.push(x, y + w, z); C.push(c[0] * h, c[1] * h, Math.min(1, c[2] * h)); } });
    P.push(0, 0.068 + huegel(0, 0), 0); C.push(0.95, 0.98, 1.0); const R = RI.length, M = R * S;
    for (let r = 0; r < R - 1; r++) for (let k = 0; k < S; k++) { const a = r * S + k, b = r * S + (k + 1) % S; I.push(a, a + S, b, b, a + S, b + S); } for (let k = 0; k < S; k++) I.push((R - 1) * S + k, M, (R - 1) * S + (k + 1) % S);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); g.userData.shared = true;
    return { parts: [{ geo: g, mat: new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0x0c2430, roughness: 0.55 }) }] };
  });
}
// Seerosen und andere treibende Dinge: liste [{ n, x, z, rot, s }], wippen im Shader mit der Oberfläche und schaukeln leicht
export function treibend(parent, see, liste, y) {
  const je = new Map(), M = new THREE.Matrix4(); for (const o of liste) { if (typeof o.n === 'string' && !hatWA(o.n) && !lib[o.n]) continue; if (!je.has(o.n)) je.set(o.n, []); je.get(o.n).push(o); }
  for (const [n, l] of je) for (const p of ruhig(n.parts ? n : lib['WA_' + n] || lib[n])) {
    const m = EIGEN(p.mat); m.side = THREE.DoubleSide; m.onBeforeCompile = (sh) => { sh.uniforms.t = see.u.t; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float t;\n' + HEBUNG).replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 oM = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float gr = length(instanceMatrix[0].xyz), ph = oM.x * 3.1 + oM.z * 1.7; transformed.y += (hebung(oM.xz, t) + transformed.x * gr * (0.012 * sin(t * 1.1 + ph)) + transformed.z * gr * (0.012 * cos(t * 0.93 + ph))) / gr;`); };
    m.customProgramCacheKey = () => 'wasser-treibend'; const im = new THREE.InstancedMesh(p.geo, m, l.length); l.forEach((o, i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(o.x, (o.y ?? y) + 0.012, o.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.rot || 0), new THREE.Vector3().setScalar(o.s || 1)))); im.computeBoundingSphere(); im.renderOrder = 2; parent.add(im);
  }
}

// Fischschwarm: zieht Bögen, weicht dem Ufer und dem Spieler aus, kommt zum Schnappen an die Oberfläche. Der Leib schlängelt im Shader (attribut schwung);
// gezeichnet nach dem Wasser, dabei mit Tiefe in dessen Farbe getaucht und von den Lichtnetzen überlaufen.
export class Fische {
  constructor(parent, see, arten, { x, z, r, y, H }) {
    this.see = see; this.o = { x, z, r, y, H }; this.gruppen = [];
    for (const { n, zahl, s = 1, tempo = 0.5, tiefe = 0.35, schwarm = false } of arten) {
      if (!hatWA(n) || !zahl) continue; const b = lib['WA_' + n].box, L = b.max.z - b.min.z, tier = Array.from({ length: zahl }, (_, i) => { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r * 0.7; return { x: x + Math.cos(a) * q, z: z + Math.sin(a) * q, y: y - tiefe * (0.7 + Math.random() * 0.7), w: Math.random() * 6.283, dw: 0, v: tempo, ph: Math.random() * 6.283, zeit: Math.random() * 4, hast: 0, s: s * (0.75 + Math.random() * 0.5), steig: 0 }; });
      const schwung = new THREE.InstancedBufferAttribute(new Float32Array(zahl * 3), 3).setUsage(THREE.DynamicDrawUsage), netze = lib['WA_' + n].parts.map(p => {
        const geo = p.geo.clone(); geo.userData = {}; geo.setAttribute('schwung', schwung); const m = EIGEN(p.still || p.mat); m.transparent = true; m.depthWrite = true;
        m.onBeforeCompile = (sh) => { for (const k of ['t', 'tief', 'flach', 'umgebung', 'sonnenFarbe', 'wellen', 'klar']) sh.uniforms['w_' + k] = see.u[k]; sh.uniforms.w_y = { value: y };
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 schwung; varying vec3 vWas;').replace('#include <begin_vertex>', `#include <begin_vertex>
            float sT = clamp(0.5 - position.z / ${L.toFixed(4)}, 0.0, 1.0), sA = 0.16 + 0.10 * exp(-sT / 0.08) + pow(sT, 2.2); transformed.x += ${(L * 0.105).toFixed(5)} * sA * schwung.y * sin(5.4636 * sT - schwung.x) + schwung.z * sT * sT * ${L.toFixed(4)};`).replace('#include <project_vertex>', '#include <project_vertex>\n vWas = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray w_wellen; uniform float w_t, w_y, w_klar; uniform vec3 w_tief, w_flach, w_umgebung, w_sonnenFarbe; varying vec3 vWas;').replace('#include <opaque_fragment>', `float wT = max(w_y - vWas.y, 0.0); vec3 wV = normalize(cameraPosition - vWas); float wW = wT / max(sqrt(1.0 - (1.0 - wV.y * wV.y) * 0.5655), 0.42), wF = fract(w_t / ${DAUER.toFixed(1)}) * ${BILDER.toFixed(1)}; float wN = texture(w_wellen, vec3(vWas.xz * 0.31, floor(wF))).z;
            outgoingLight *= 0.75 + 1.6 * wN * smoothstep(0.02, 0.3, wT); vec3 wD = exp(-wW * (vec3(1.05) - w_flach / max(max(w_flach.r, max(w_flach.g, w_flach.b)), 0.05)) * 0.55 / w_klar - wW * 0.30 / w_klar); outgoingLight = outgoingLight * wD + mix(w_flach, w_tief, 0.6) * (w_umgebung + w_sonnenFarbe * 0.6) * (1.0 - dot(wD, vec3(0.333)));
            diffuseColor.a *= (1.0 - 0.95 * pow(1.0 - max(wV.y, 0.0), 4.2)) * smoothstep(2.4, 0.9, wW);\n#include <opaque_fragment>`); };
        m.customProgramCacheKey = () => 'wasser-fisch' + n; const im = new THREE.InstancedMesh(geo, m, zahl); im.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r + 2); im.renderOrder = 2; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(im); return im; });
      this.gruppen.push({ tier, netze, schwung, tempo, tiefe, schwarm, L, ziel: { x, z, zeit: 0 } });
    }
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.P = new THREE.Vector3(); this.S = new THREE.Vector3();
  }
  update(dt, t, cam) {
    const { x: X, z: Z, r: RR, y: Y, H } = this.o, fern = Math.hypot(cam.x - X, cam.z - Z) > RR + 26; for (const g of this.gruppen) for (const m of g.netze) m.visible = !fern; if (fern) return;
    const imWasser = cam.y - Y < 2.4;
    for (const g of this.gruppen) {
      if ((g.ziel.zeit -= dt) < 0) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * RR * 0.62; g.ziel.x = X + Math.cos(a) * q; g.ziel.z = Z + Math.sin(a) * q; g.ziel.zeit = 5 + Math.random() * 6; }
      g.tier.forEach((f, i) => {
        if ((f.zeit -= dt) < 0) { f.zeit = 1.5 + Math.random() * 4; f.dreh = (Math.random() - 0.5) * 1.1; f.soll = g.tempo * (0.5 + Math.random() * 0.9); if (!g.schwarm && Math.random() < 0.13 && !this.see.u.regen.value) f.steig = 1; }
        // Kurs: Zufallsbogen, zurück vom Ufer, im Schwarm zum gemeinsamen Ziel, weg vom Spieler
        let wx = Math.sin(f.w), wz = Math.cos(f.w); const rx = f.x - X, rz = f.z - Z, rr = Math.hypot(rx, rz); let dx = Math.sin(f.w + (f.dreh || 0)), dz = Math.cos(f.w + (f.dreh || 0));
        if (g.schwarm) { dx = dx * 0.6 + (g.ziel.x - f.x) * 0.5; dz = dz * 0.6 + (g.ziel.z - f.z) * 0.5; } const nahUfer = Y - H(f.x + wx * 0.7, f.z + wz * 0.7) < 0.42 || rr > RR * 0.86; if (nahUfer) { dx -= rx / rr * 2.6; dz -= rz / rr * 2.6; }
        const px = f.x - cam.x, pz = f.z - cam.z, pd = Math.hypot(px, pz); if (imWasser && pd < 1.9) { dx += px / pd * 4; dz += pz / pd * 4; f.hast = 1; }
        const w = Math.atan2(dx, dz), d = Math.atan2(Math.sin(w - f.w), Math.cos(w - f.w)), rate = 1.1 + f.hast * 5; const dreh = Math.max(-rate, Math.min(rate, d * 1.8)); f.dw += (dreh - f.dw) * Math.min(1, dt * 4); f.w += f.dw * dt; f.hast = Math.max(0, f.hast - dt * 0.8);
        f.v += ((f.soll || g.tempo) * (1 + f.hast * 3.5) - f.v) * Math.min(1, dt * 2.5); f.x += Math.sin(f.w) * f.v * dt; f.z += Math.cos(f.w) * f.v * dt;
        const boden = H(f.x, f.z) + 0.10 + g.L * 0.2; let ty = Math.max(boden, Y - g.tiefe * (0.8 + 0.35 * Math.sin(t * 0.23 + f.ph))); if (f.steig) { ty = Y - g.L * 0.10; if (f.y > Y - g.L * 0.22) { f.steig = 0; this.see.ring(f.x + Math.sin(f.w) * g.L * 0.5, f.z + Math.cos(f.w) * g.L * 0.5, 0.2); } } const alt = f.y; f.y += (Math.min(ty, Y - g.L * 0.10) - f.y) * Math.min(1, dt * 1.1);
        f.ph2 = (f.ph2 || f.ph) + dt * (3.2 + f.v * 9 + f.hast * 8); g.schwung.setXYZ(i, f.ph2, 0.55 + Math.min(1, f.v * 0.9 + f.hast), -f.dw * 0.16);
        this.E.set(-Math.max(-0.5, Math.min(0.5, (f.y - alt) / Math.max(dt, 0.004) * 0.9)), f.w, -f.dw * 0.12); this.M.compose(this.P.set(f.x, f.y, f.z), this.Q.setFromEuler(this.E), this.S.setScalar(f.s)); for (const m of g.netze) m.setMatrixAt(i, this.M);
      });
      g.schwung.needsUpdate = true; for (const m of g.netze) m.instanceMatrix.needsUpdate = true;
    }
  }
}

// Ein Fisch schnellt aus offenem Wasser: ein Bogen, Ringe und Tropfen beim Auf- und Eintauchen. stellen() nennt die offenen Stellen [{ x, z, r }]
export class Springfisch {
  constructor(parent, see, name, y, stellen, s = 1) {
    this.g = new THREE.Group(); for (const p of ruhig(lib['WA_' + name])) this.g.add(new THREE.Mesh(p.geo, p.mat)); const B = lib['WA_' + name].box; this.L = (B.max.z - B.min.z) * s;
    this.g.scale.setScalar(s); this.g.rotation.order = 'YXZ'; this.g.visible = false; parent.add(this.g); Object.assign(this, { see, y, stellen, t: -1, warte: 2 });
  }
  platsch(x, z, k, fx) { this.see.ring(x, z, k); if (fx) fx.emit(V0.set(x, this.y + 0.05, z), 7, 0xcfeeff, { speed: 1.1, dir: V1.set(0, 1, 0), spread: 0.6, life: 0.45, gravity: 5 }); }
  aus() { this.t = -1; this.g.visible = false; }
  update(dt, t, cam, fx) {
    if (this.t < 0) {
      if ((this.warte -= dt) > 0) return; this.warte = 2.5 + Math.random() * 5; const l = this.stellen().filter(q => Math.hypot(q.x - cam.x, q.z - cam.z) < 22); if (!l.length) return;
      const q = l[Math.floor(Math.random() * l.length)], w = Math.random() * 6.283, a = Math.random() * 6.283, v = q.r * 0.25 * Math.random(); this.w = w; this.weit = q.r * (0.55 + Math.random() * 0.4); this.hoch = 0.45 + Math.random() * 0.4; this.dauer = 0.62 + this.hoch * 0.4;
      this.x = q.x + Math.cos(a) * v - Math.sin(w) * this.weit / 2; this.z = q.z + Math.sin(a) * v - Math.cos(w) * this.weit / 2; this.t = 0; this.g.visible = true; this.platsch(this.x, this.z, 0.3, fx);
    }
    this.t += dt / this.dauer; const u = this.t; if (u >= 1) { this.platsch(this.x + Math.sin(this.w) * this.weit, this.z + Math.cos(this.w) * this.weit, 0.42, fx); this.aus(); return; }
    this.g.position.set(this.x + Math.sin(this.w) * this.weit * u, this.y - this.L * 0.35 + 4 * this.hoch * u * (1 - u), this.z + Math.cos(this.w) * this.weit * u); this.g.rotation.set(-Math.atan2(4 * this.hoch * (1 - 2 * u), this.weit), this.w + Math.sin(u * 26) * 0.16, 0);
  }
}

// Pfützen und Lachen: liste [{ x, z, r, y }] auf ebenem Boden, ausgefranster Rand, in Tropfsteinhöhlen fallen Tropfen hinein
export function pfuetzen(parent, liste, { licht, lichter, farben, himmel, folgt = 9, regen = 0 }) {
  if (!TEX || !liste.length) return null; const T = 0.05;
  const see = new Wasser(parent, { flaechen: liste.map((p, i) => { const a = p.x * 3.7 + p.z * 1.9; return { x: p.x, z: p.z, r: p.r, y: p.y + 0.014, frei: p.r * 0.35, tiefe: (x, z) => { const dx = x - p.x, dz = z - p.z, w = Math.atan2(dz, dx), q = Math.hypot(dx, dz) / p.r; return T * (0.95 - q * q * (1 + 0.24 * Math.sin(w * 2 + a) + 0.17 * Math.sin(w * 3 + a * 2.3) + 0.09 * Math.sin(w * 6 + a * 1.7))); } }; }),
    licht, lichter, farben, himmel, regen, hub: 0.3, lichtGlanz: 0.6, schaum: 0, saum: 0.016, fein: TEX.leicht ? 0.49 : 0.42, folgt, spiegelR: 5, nah: 1e6, spiegel: folgt > 0 && !TEX.leicht });
  see.haupt = { ...see.haupt, r: 0 }; see.mesh.frustumCulled = false; const tropf = [];
  return { see, update(dt, t, cam, fx) { see.update(dt, t, cam, fx); if (Math.random() < dt * 1.6) { const n = liste.filter(p => Math.abs(p.x - cam.x) < 9 && Math.abs(p.z - cam.z) < 9); if (n.length) { const p = n[Math.floor(Math.random() * n.length)], a = Math.random() * 6.283, q = Math.random() * p.r * 0.5; see.ring(p.x + Math.cos(a) * q, p.z + Math.sin(a) * q, 0.13); } } } };
}

// Leuchtende Seen in den großen Hallen der Mine: liste [{ x, z, r, art: 'pilz' | 'kristall' }], flaches klares Wasser mit unregelmäßigem Ufer. Jeder See hat seine eigene Spiegelung (alle gleich zu Beginn aufgenommen, hinter der Schwarzblende)
const SEEART = { pilz: { tief: [0.01, 0.26, 0.30], flach: [0.10, 0.78, 0.70], hemi: [0xa8fff2, 0x46c8ba, 3.6], himmel: [0x2c8f88, 0x0b2f33] }, kristall: { tief: [0.07, 0.13, 0.46], flach: [0.40, 0.66, 1.0], hemi: [0xbfe4ff, 0x6a58c8, 2.0], himmel: [0x5a78c8, 0x1a1c48] } };
export function hallenseen(parent, liste, lichter) {
  if (!TEX || !liste.length) return null;
  const seen = liste.map(o => { const A = SEEART[o.art] || SEEART.pilz, a = o.x * 1.7 + o.z * 0.9, rand = (w) => 1 + 0.09 * Math.sin(w * 2 + a) + 0.07 * Math.sin(w * 3 + a * 2.3) + 0.04 * Math.sin(w * 7 + a * 1.7);
    return new Wasser(parent, { flaechen: [{ x: o.x, z: o.z, r: o.r, y: 0.022, frei: o.r * 0.3, tiefe: (x, z) => { const dx = x - o.x, dz = z - o.z, q = Math.hypot(dx, dz) / (o.r * rand(Math.atan2(dz, dx))); return 0.95 * Math.min(1, (1 - q) * 2.4); } }],
      licht: { hemi: new THREE.HemisphereLight(...A.hemi) }, lichter: lichter.filter(l => Math.hypot(l.x - o.x, l.z - o.z) < 18), farben: { tief: A.tief, flach: A.flach, grund: [0.7, 0.8, 0.8], klar: 1.2 }, himmel: A.himmel, hub: 0.45, schaum: 0.35, saum: 0.05, spiegelR: 13, nah: 13, fein: TEX.leicht ? 1 : 0.7, lichtGlanz: 0.9 }); });
  return { seen, update(dt, t, cam, fx) { for (const s of seen) { const f = s.haupt; s.vorab(); s.mesh.visible = Math.hypot(cam.x - f.x, cam.z - f.z) < 46; if (s.mesh.visible) s.update(dt, t, cam, fx); } } };
}

// Tier aus mehreren Gliedern, n-mal: je Glied ein Netz. glied(i, name, x, y, z) dreht ein Glied um seinen Drehpunkt, setze(i, lage) stellt das Tier hin
class Glieder {
  constructor(parent, name, n, kreis, beidseitig = false) {   // kreis: Kugel, in der sich alle bewegen
    this.n = n; this.teile = lib['WA_' + name].parts.map(p => { const m = EIGEN(p.still || p.mat); if (beidseitig) m.side = THREE.DoubleSide; const im = new THREE.InstancedMesh(p.geo, m, n); im.boundingSphere = kreis; im.renderOrder = 2; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(im); const v = p.mov?.piv || new THREE.Vector3(); return { im, k: String(p.node || '').replace(`WA_${name}_`, '').replace(/_\d+$/, ''), hin: new THREE.Matrix4().makeTranslation(v.x, v.y, v.z), zur: new THREE.Matrix4().makeTranslation(-v.x, -v.y, -v.z), w: Array.from({ length: n }, () => null) }; });
    this.A = new THREE.Matrix4(); this.B = new THREE.Matrix4(); this.E = new THREE.Euler();
  }
  glied(i, k, x, y, z) { for (const p of this.teile) if (p.k === k) (p.w[i] ||= new THREE.Vector3()).set(x, y, z); }
  setze(i, M) { for (const p of this.teile) { const w = p.w[i]; if (w) p.im.setMatrixAt(i, this.B.multiplyMatrices(M, this.A.multiplyMatrices(p.hin, this.B.makeRotationFromEuler(this.E.set(w.x, w.y, w.z)))).multiply(p.zur)); else p.im.setMatrixAt(i, M); } }
  fertig(da, nah = true) { for (const p of this.teile) { p.im.visible = da && (nah || !/^(Fuss|Schwanz)/.test(p.k)); p.im.instanceMatrix.needsUpdate = true; } }
}
const hebe = (x, z, t) => TEX?.leicht ? 0 : 0.011 * Math.sin(x * 1.7 + z * 0.9 + t * 1.55) + 0.008 * Math.sin(x * -1.1 + z * 2.1 + t * 1.9) + 0.005 * Math.sin(x * 3.3 + z * 2.6 - t * 2.6);

// Entenfamilie: die Ente zieht ihre Bahn, die Küken folgen in ihrer Spur; ab und zu gründeln sie. Kommt jemand ins Wasser, paddeln sie schneller davon.
export class Enten {
  constructor(parent, see, { x, z, r, y, H, kueken = 3, frei = null }) {
    this.see = see; this.o = { x, z, r, y, H, frei }; this.da = hatWA('Ente') && hatWA('Entlein'); if (!this.da) return; const kreis = new THREE.Sphere(new THREE.Vector3(x, y, z), r + 2); this.ente = new Glieder(parent, 'Ente', 1, kreis); this.kind = new Glieder(parent, 'Entlein', kueken, kreis);
    const a = Math.random() * 6.283; this.p = { x: x + Math.cos(a) * r * 0.4, z: z + Math.sin(a) * r * 0.4, w: a, v: 0.25, dw: 0, zeit: 0, dreh: 0, ph: 0, gr: 0, rast: 0 }; this.k = Array.from({ length: kueken }, (_, i) => ({ x: this.p.x - (i + 1) * 0.35, z: this.p.z, w: a, v: 0.2, ph: i * 2.1, gr: 0 })); this.spur = 0; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.V = new THREE.Vector3(); this.S = new THREE.Vector3(1, 1, 1);
  }
  stell(g, i, f, t, dt, gross) {
    f.ph += dt * (2.2 + f.v * 14); f.gr = Math.max(0, f.gr - dt); const T = 4, u = f.gr > 0 ? Math.sin(Math.min(1, Math.min(f.gr, T - f.gr) / 0.7) * 1.571) : 0;   // Gründeln: Kopf hinab, Schwanz in die Höhe
    this.E.set(u * 1.25 + 0.03 * Math.sin(t * 1.3 + i), f.w, 0.05 * Math.sin(f.ph * 0.5 + i) * (1 - u)); this.M.compose(this.V.set(f.x, this.o.y + hebe(f.x, f.z, t) - u * 0.03 * gross, f.z), this.Q.setFromEuler(this.E), this.S);
    g.glied(i, 'Kopf', 0.10 * Math.sin(f.ph * 0.5) * (1 - u), 0.35 * Math.sin(t * 0.45 + i * 2) * Math.max(0, Math.sin(t * 0.21 + i)) * (1 - u) - (f.dw || 0) * 0.25, 0); g.glied(i, 'Schwanz', 0, 0.35 * Math.sin(t * 9 + i) * Math.max(0, Math.sin(t * 0.37 + i * 1.3) - 0.6) * 2.5, 0); g.glied(i, 'FussLinks', 0.7 * Math.sin(f.ph), 0, 0); g.glied(i, 'FussRechts', -0.7 * Math.sin(f.ph), 0, 0); g.setze(i, this.M);
  }
  update(dt, t, cam) {
    if (!this.da) return; const o = this.o, p = this.p, fern = Math.hypot(cam.x - o.x, cam.z - o.z) - o.r, da = fern < 45, nah = fern < 14; this.ente.fertig(da, nah); this.kind.fertig(da, nah); if (!da) return;
    if ((p.zeit -= dt) < 0) { p.zeit = 2 + Math.random() * 4; p.dreh = (Math.random() - 0.5) * 1.6; p.soll = Math.random() < 0.25 ? 0.04 : 0.16 + Math.random() * 0.2; if (p.soll < 0.05 && Math.random() < 0.6) { p.gr = 4; this.see.ring(p.x, p.z, 0.3); } }
    let dx = Math.sin(p.w + p.dreh), dz = Math.cos(p.w + p.dreh), hast = 0; const rx = p.x - o.x, rz = p.z - o.z, rr = Math.hypot(rx, rz); if (rr > o.r * 0.78 || o.y - o.H(p.x + dx * 0.8, p.z + dz * 0.8) < 0.2) { dx -= rx / rr * 2.4; dz -= rz / rr * 2.4; } for (const q of o.frei || []) { const ax = p.x - q.x, az = p.z - q.z, d = Math.hypot(ax, az); if (d < q.r + 0.8) { dx += ax / d * 3; dz += az / d * 3; } }
    const cx = p.x - cam.x, cz = p.z - cam.z, cd = Math.hypot(cx, cz); if (cd < 3.2) { dx += cx / cd * 3; dz += cz / cd * 3; hast = 1; p.gr = 0; } const d = Math.atan2(dx, dz) - p.w, dd = Math.atan2(Math.sin(d), Math.cos(d)); p.dw += (Math.max(-1.1, Math.min(1.1, dd * 0.9)) - p.dw) * Math.min(1, dt * 2); p.w += p.dw * dt; p.v += (((p.soll || 0.2) + hast * 0.7) * (p.gr > 0 ? 0.1 : 1) - p.v) * Math.min(1, dt * 1.6); p.x += Math.sin(p.w) * p.v * dt; p.z += Math.cos(p.w) * p.v * dt; this.stell(this.ente, 0, p, t, dt, 1);
    let vor = p, ab = 0.42; this.k.forEach((f, i) => { const ex = vor.x - f.x, ez = vor.z - f.z, e = Math.hypot(ex, ez), dw = Math.atan2(ex, ez) - f.w; f.dw = Math.max(-3, Math.min(3, Math.atan2(Math.sin(dw), Math.cos(dw)) * 2.5)); if (e > ab * 0.8) f.w += f.dw * dt; f.v += (Math.max(0, Math.min(1.4, (e - ab) * 1.6)) - f.v) * Math.min(1, dt * 3); f.x += Math.sin(f.w) * f.v * dt; f.z += Math.cos(f.w) * f.v * dt; if (f.v < 0.04 && f.gr <= 0 && Math.random() < dt * 0.05) f.gr = 4; this.stell(this.kind, i, f, t, dt, 0.4); vor = f; ab = 0.26; });
    if ((this.spur += p.v * dt) > 0.55) { this.spur = 0; this.see.ring(p.x - Math.sin(p.w) * 0.2, p.z - Math.cos(p.w) * 0.2, 0.09); }
  }
}

// Libellen: stehen schwirrend in der Luft, schießen zum nächsten Halt, ruhen auch einmal auf einem Seerosenblatt. halte: [{ x, y, z }]
export class Libellen {
  constructor(parent, halte, n = 4) {
    this.da = hatWA('Libelle') && halte.length > 0; if (!this.da) return; const kreis = new THREE.Box3().setFromPoints(halte).getBoundingSphere(new THREE.Sphere()); kreis.radius += 3.5; this.g = new Glieder(parent, 'Libelle', n, kreis, true); this.halte = halte; this.l = Array.from({ length: n }, (_, i) => { const h = halte[i % halte.length]; return { x: h.x, y: h.y + 0.5, z: h.z, zx: h.x, zy: h.y + 0.5, zz: h.z, w: i, zeit: i * 0.7, sitzt: false, s: 1.15 + (i % 3) * 0.2 }; }); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.V = new THREE.Vector3(); this.S = new THREE.Vector3();
  }
  update(dt, t, cam) {
    if (!this.da) return; const h0 = this.halte[0], da = Math.hypot(cam.x - h0.x, cam.z - h0.z) < 26; this.g.fertig(da); if (!da) return;
    this.l.forEach((l, i) => {
      if ((l.zeit -= dt) < 0) { const h = this.halte[Math.floor(Math.random() * this.halte.length)]; l.sitzt = Math.random() < 0.3; l.zeit = l.sitzt ? 3 + Math.random() * 4 : 0.8 + Math.random() * 2.2; l.zx = h.x + (l.sitzt ? 0 : (Math.random() - 0.5) * 2.4); l.zz = h.z + (l.sitzt ? 0 : (Math.random() - 0.5) * 2.4); l.zy = h.y + (l.sitzt ? 0.05 : 0.25 + Math.random() * 0.8); }
      const dx = l.zx - l.x, dy = l.zy - l.y, dz = l.zz - l.z, d = Math.hypot(dx, dz), k = Math.min(1, dt * 4.5); l.x += dx * k; l.y += dy * k; l.z += dz * k; if (d > 0.12) { const w = Math.atan2(dx, dz) - l.w; l.w += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 9); } const steht = l.sitzt && d < 0.05, b = steht ? 0 : 1;
      this.E.set(Math.min(0.5, d * 0.5) * b, l.w + 0.2 * Math.sin(t * 1.7 + i) * b, 0.12 * Math.sin(t * 2.3 + i) * b); this.M.compose(this.V.set(l.x + 0.03 * Math.sin(t * 5.1 + i) * b, l.y + 0.03 * Math.sin(t * 6.3 + i * 2) * b, l.z), this.Q.setFromEuler(this.E), this.S.setScalar(l.s)); const f = steht ? -0.12 : 0.62 * Math.sin(t * 74 + i), g = steht ? -0.12 : 0.62 * Math.sin(t * 74 + i + 1.9);
      this.g.glied(i, 'FluegelVornLinks', 0, 0, f); this.g.glied(i, 'FluegelVornRechts', 0, 0, -f); this.g.glied(i, 'FluegelHintenLinks', 0, 0, g); this.g.glied(i, 'FluegelHintenRechts', 0, 0, -g); this.g.setze(i, this.M);
    });
  }
}
