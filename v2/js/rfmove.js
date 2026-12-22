// Bewegte Teile der Raureif-Bausteine (Fahnen, Flammen, Kristalle, Siegelringe, Bäume im Wind, Dampf, Funken …).
// Das Kit bringt je Teil die Art der Bewegung (extras.bewegung) und den Drehpunkt (extras.drehpunkt) mit. Wie weit und wie
// schnell sich ein Teil bewegt, stammt aus den Idle-Clips der Einzelmodelle des Pakets (Tabelle unten, daraus ausgelesen).
// Bewegt wird im Vertex-Shader: kein Animations-Mixer, die Teile lassen sich weiter zusammenfassen und instanziieren.
import * as THREE from 'three';

export const RFT = { value: 0 };   // laufende Zeit (setzt die Welt jedes Bild)

// Name -> [Drehung rad/s, Achse x, y, z, Schwingen rad, Schwingen Hz, Heben m, Heben Hz, Skala min, Skala max, Höhe/Breite, Skala Hz, Gleiten m]
const MOV = {"RF_Brunnen_Teil0":[0,0,1,0,0,0,0.12,0.25,0.88,1.12,1.0,0.0625,0],"RF_Eisader_Teil0":[0,0,1,0,0,0,0,0,0.98,1.02,1.0,0.0625,0],"RF_Eisangel_Teil0":[0,0.0,0.0,1.0,0.0524,0.5,0,0,1,1,1,0,0],"RF_Eisblume_Teil0":[0.7854,0.0,1.0,0.0,0,0,0,0,0.88,1.12,1.0,0.0625,0],"RF_Eisscholle_Teil0":[0,0.826,-0.002,0.563,0.0636,0.25,0.05,0.1875,1,1,1,0,0],"RF_Eisspiegel_Teil0":[0,0,1,0,0,0,0,0,1,1,1,0,0.6],"RF_Eiszapfen_Teil0":[0,0,1,0,0,0,0.5042,0.5,0.294,1.0,1.0,0.5,0],"RF_Frostaltar_Teil0":[0.7854,0.0,1.0,0.0,0,0,0.12,0.25,1,1,1,0,0],"RF_Frostfackel_Teil0":[0,0,1,0,0,0,0,0,0.876,1.124,1.667,0.75,0],"RF_Frostfackel_Teil1":[0,0,1,0,0,0,0,0,0.891,1.149,1.667,1.5,0],"RF_Frostrad_Teil0":[0.5236,0.0,0.0,1.0,0,0,0,0,1,1,1,0,0],"RF_Geysir_Teil0":[0,0,1,0,0,0,0,0,0.019,1.05,0.951,0.125,0],"RF_Glocke_Teil0":[0,0.0,0.0,1.0,0.1547,0.25,0,0,1,1,1,0,0],"RF_Herzkristall_Teil0":[0.7854,0.0,1.0,0.0,0,0,0,0,1.0,1.06,1.0,0.5,0],"RF_Herzkristall_Teil1":[0.7854,0.0,-1.0,0.0,0,0,0,0,1,1,1,0,0],"RF_Hoehle_Teil0":[0,0,1,0,0,0,0,0,0.94,1.06,1.0,0.5,0],"RF_Kandelaber_Teil0":[0,0,1,0,0,0,0,0,0.857,1.143,1.111,0.8333,0],"RF_Kandelaber_Teil1":[0,0,1,0,0,0,0,0,0.876,1.124,1.111,0.8333,0],"RF_Kandelaber_Teil2":[0,0,1,0,0,0,0,0,0.874,1.126,1.111,0.8333,0],"RF_Kandelaber_Teil3":[0,0,1,0,0,0,0,0,0.861,1.139,1.111,0.8333,0],"RF_Kandelaber_Teil4":[0,0,1,0,0,0,0,0,0.877,1.123,1.111,0.8333,0],"RF_Kerzen_Teil0":[0,0,1,0,0,0,0,0,0.792,1.208,1.667,1.75,0],"RF_Kerzen_Teil1":[0,0,1,0,0,0,0,0,0.801,1.216,1.667,1.75,0],"RF_Kerzen_Teil2":[0,0,1,0,0,0,0,0,0.761,1.212,1.667,1.75,0],"RF_Kerzen_Teil3":[0,0,1,0,0,0,0,0,0.777,1.204,1.667,1.75,0],"RF_Kette_Teil0":[0,0.201,0.004,0.98,0.1312,0.3333,0,0,1,1,1,0,0],"RF_Kochtopf_Teil0":[0,0,1,0,0,0,0.425,0.3333,0.05,1.65,1.0,0.3333,0.08],"RF_Kochtopf_Teil1":[0,0,1,0,0,0,0.425,0.3333,0.05,1.65,1.0,0.3333,0.08],"RF_Kochtopf_Teil2":[0,0,1,0,0,0,0.425,0.3333,0.05,1.65,1.0,0.3333,0.08],"RF_KristallGross_Teil0":[0,0,1,0,0,0,0,0,0.96,1.04,1.0,0.5,0],"RF_KristallMittel_Teil0":[0,0,1,0,0,0,0,0,0.95,1.05,1.0,0.5,0],"RF_Kronleuchter_Teil0":[0,0.0,1.0,0.0,0.1047,0.05,0,0,1,1,1,0,0],"RF_Lagerfeuer_Teil0":[1.5708,0.0,1.0,0.0,0,0,0,0,0.817,1.183,1.176,1.25,0],"RF_Lagerfeuer_Teil1":[1.5708,0.0,-1.0,0.0,0,0,0,0,0.839,1.176,1.176,1.25,0],"RF_Lagerfeuer_Teil2":[1.5708,0.0,1.0,0.0,0,0,0,0,0.802,1.172,1.176,1.5,0],"RF_Lagerfeuer_Teil3":[0,0,1,0,0,0,0.6417,0.5,0.083,1.0,1.0,0.5,0.1],"RF_Lagerfeuer_Teil4":[0,0,1,0,0,0,0.7,0.5,0.0,1.0,1.0,0.5,0.1],"RF_Lagerfeuer_Teil5":[0,0,1,0,0,0,0.6417,0.5,0.083,1.0,1.0,0.5,0.1],"RF_Laterne_Teil0":[0,0.59,0.011,0.808,0.2149,0.4167,0,0,1,1,1,0,0],"RF_Leuchtpilze_Teil0":[0,0,1,0,0,0,0,0,0.97,1.03,1.0,0.5,0],"RF_Portal_Teil0":[2.0944,0.0,0.0,-1.0,0,0,0,0,1,1,1,0,0],"RF_Quelle_Teil0":[0,0,1,0,0,0,0.7556,0.3333,0.05,1.25,1.0,0.3333,0],"RF_Quelle_Teil1":[0,0,1,0,0,0,0.7556,0.3333,0.05,1.25,1.0,0.3333,0],"RF_Quelle_Teil2":[0,0,1,0,0,0,0.7556,0.3333,0.05,1.25,1.0,0.3333,0],"RF_Riesenschaedel_Teil0":[0,0,1,0,0,0,0,0,0.75,1.25,1.0,0.25,0],"RF_Rosette_Teil0":[0.7854,0.0,0.0,1.0,0,0,0,0,1,1,1,0,0],"RF_Runenkreis_Teil0":[0.5236,0.0,1.0,0.0,0,0,0,0,1,1,1,0,0],"RF_Runenkreis_Teil1":[1.0472,0.0,-1.0,0.0,0,0,0,0,1,1,1,0,0],"RF_Runenstein_Teil0":[0,0,1,0,0,0,0,0,0.94,1.06,1.0,0.5,0],"RF_Schatzhaufen_Teil0":[0,0,1,0,0,0,0,0,0.96,1.04,1.0,0.5,0],"RF_Schluessel_Teil0":[1.0472,0.0,1.0,0.0,0,0,0.0591,0.0833,1,1,1,0,0],"RF_Schwebekristall_Teil0":[0.7854,0.0,1.0,0.0,0,0,0.15,0.25,1,1,1,0,0],"RF_Schwebekristall_Teil1":[1.5708,0.0,-1.0,0.0,0,0,0,0,1,1,1,0,0],"RF_Siegel_Teil0":[0.7854,0.0,1.0,0.0,0,0,0,0,1,1,1,0,0],"RF_Siegel_Teil1":[1.5708,0.0,-1.0,0.0,0,0,0,0,1,1,1,0,0],"RF_Siegel_Teil2":[0.7854,0.0,1.0,0.0,0,0,0.12,0.25,1,1,1,0,0],"RF_Thron_Teil0":[0.7854,0.0,1.0,0.0,0,0,0.05,0.0625,1,1,1,0,0],"RF_Tor_Teil0":[0,0,1,0,0,0,0,0,0.9,1.1,1.0,0.5,0],"RF_Trank_Teil0":[0,0,1,0,0,0,0,0,0.95,1.05,1.0,0.5,0],"RF_Truhe_Teil0":[0,-1.0,0.0,0.0,0.0154,0.3333,0,0,1,1,1,0,0],"RF_Zauberbuch_Teil0":[0,0.0,0.342,0.94,1.5708,0.25,0,0,1,1,1,0,0],"RF_Zauberbuch_Teil1":[1.5708,0.0,1.0,0.0,0,0,0.05,0.5,1,1,1,0,0],"RF_Zelt_Teil0":[0,0.0,1.0,0.0,0.1745,0.4167,0,0,1,1,1,0,0]};

// Art -> Nummer im Shader
const KIND = { starr: 1, flackern: 2, wind: 3, fahne: 4, dampf: 5, funken: 5, fontaene: 6, tropfen: 7, schimmern: 8, blaettern: 9, tuch: 10 };
const kindOf = (b) => KIND[b] ?? KIND.starr;

// Bewegungsdaten eines Teils: name = Knotenname (z. B. RF_Siegel_Teil1), bew = Art, piv = Drehpunkt, box = Umriss des Teils,
// mov = Werte aus dem Kit selbst (extras.mov, z. B. Sonnengrab; gleiches Format wie die Tabelle oben), sonst aus der Tabelle
export function moveInfo(name, bew, piv, box, mov = null) {
  const m = (Array.isArray(mov) && mov.length >= 13 ? mov : null) || MOV[name], k = kindOf(bew), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const idx = +(name.match(/(\d+)$/)?.[1] ?? 0);
  const info = { name, bew, k, piv: piv ? new THREE.Vector3(...piv) : new THREE.Vector3(c.x, 0, c.z),
    ax: new THREE.Vector3(0, 1, 0), spin: 0, osc: 0, of: 0, bob: 0, bf: 0, sa: 0, sf: 0, sy: 1, ph: idx * 0.37, rise: 0, smax: 1, slide: 0 };
  if (m) {
    const [spin, ax, ay, az, osc, of, bob, bf, smin, smax, sy, sf, sx] = m;
    info.spin = spin; info.ax.set(ax, ay, az).normalize(); info.osc = osc; info.of = of; info.bob = bob; info.bf = bf;
    info.sa = (smax - smin) / 2; info.sf = sf; info.sy = sy; info.slide = sx;
    if (k === KIND.tuch) { info.of = of; info.osc = sx || 0.03; info.rise = sy || 1; info.sy = 1; info.sa = 0; info.slide = 0; }   // hängender Stoff: Weg am Saum, Höhe des Tuchs
    if (k === KIND.dampf) { info.rise = bob * 2; info.smax = smax; info.sa = 0; info.bob = 0; info.ph = idx / 3; }
    if (k === KIND.tropfen) { info.rise = -bob * 2; info.smax = 1 - smin; info.bob = 0; info.sa = 0; }
    if (k === KIND.fontaene) { info.smax = smax; info.sa = 0; info.bf = 1 / 8; }
    if (k === KIND.schimmern) { info.bf = 1 / 6; info.ax.set(1, 0, 0); info.sa = sx || 0.6; }
  }
  // Kits mit 14. Wert: Taktversatz (0…1) statt der Nummer im Namen, damit Paare (Flügel, Propeller) im Gleichtakt laufen
  if (m && m.length > 13) { const f = info.of || info.bf || info.sf || Math.abs(info.spin) / 6.2831853; info.ph = k === KIND.dampf ? m[13] / (3 * info.bf + 1) : f ? m[13] / (3 * f) : 0; }
  info.fest = !!(m && m[14]);   // 15. Wert: reine Weltzeit ohne Ortsversatz (Zahnräder, die ineinandergreifen)
  if (k === KIND.wind) { info.piv.set(c.x, 0, c.z); info.rise = Math.max(0.4, box.max.y); }
  if (k === KIND.fahne) {
    // Wandbanner hängen (Wellen nach unten stärker), Turmfahnen wehen von der Stange weg
    const hang = size.y > size.x * 1.2; info.osc = hang ? 1 : 0;
    info.piv.set(hang ? c.x : (Math.abs(box.min.x) < Math.abs(box.max.x) ? box.min.x : box.max.x), hang ? box.max.y : c.y, c.z);
    info.ax.set(0, 0, 1); info.rise = Math.max(size.x, size.y);
  }
  return info;
}

// Geometrie eines Teils mit Bewegungsdaten je Ecke (lokal; zusammengefasst werden Drehpunkt, Achse und Maßstab mit umgerechnet)
export function moveGeo(geo, info) {
  const n = geo.attributes.position.count, P = new Float32Array(n * 3), A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 4), D = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    P.set([info.piv.x, info.piv.y, info.piv.z], i * 3);
    A.set([info.ax.x, info.ax.y, info.ax.z, info.spin], i * 4);
    B.set([info.osc, info.of, info.bob, info.bf], i * 4);
    C.set([info.sa, info.sf, info.sy, info.k], i * 4);
    D.set([info.ph, info.rise, info.smax, info.fest ? -1 : 1], i * 4);
  }
  geo.setAttribute('rfPiv', new THREE.BufferAttribute(P, 3)); geo.setAttribute('rfA', new THREE.BufferAttribute(A, 4));
  geo.setAttribute('rfB', new THREE.BufferAttribute(B, 4)); geo.setAttribute('rfC', new THREE.BufferAttribute(C, 4)); geo.setAttribute('rfD', new THREE.BufferAttribute(D, 4));
  return geo;
}

const VERT = `
  {
    vec3 rp = rfPiv; vec3 d = transformed - rp; float sc = abs(rfD.w);
    #ifdef USE_INSTANCING
      vec3 rW = (modelMatrix * instanceMatrix * vec4(rp, 1.0)).xyz;
    #else
      vec3 rW = (modelMatrix * vec4(rp, 1.0)).xyz;
    #endif
    float hsh = rfD.w < 0.0 ? 0.0 : fract(sin(dot(floor(rW.xz * 3.1) + floor(rW.y * 2.0), vec2(12.9898, 78.233))) * 43758.5453);   // negativ: das Teil wandert, der Takt darf nicht springen
    float t = uRfT + hsh * 17.0 + rfD.x * 3.0;
    int k = int(rfC.w + 0.5);
    float TAU = 6.2831853;
    if (k == 3) {
      // Wind: Krone wiegt sich, je höher desto mehr; feines Zittern im Laub
      float H = rfD.y * sc, hr = clamp(d.y / max(0.1, H), 0.0, 1.2), amp = (0.05 + 0.022 * H) * hr * hr;
      float w = sin(t * 0.9 + rW.x * 0.11) * 0.7 + sin(t * 2.1 + rW.z * 0.13) * 0.3;
      transformed.x += w * amp + sin(t * 6.3 + transformed.y * 2.0 + rW.x) * 0.012 * hr;
      transformed.z += (sin(t * 0.73 + rW.z * 0.1) * 0.6) * amp * 0.7 + cos(t * 5.7 + transformed.x * 2.0) * 0.01 * hr;
      vRfGlow = 1.0;
    } else if (k == 4) {
      // Fahne: Welle läuft von der Stange (bzw. Aufhängung) weg
      float L = max(0.2, rfD.y * sc), u = rfB.x > 0.5 ? clamp((rp.y - transformed.y) / L, 0.0, 1.0) : clamp(length(d.xz) / L, 0.0, 1.0);
      transformed += rfA.xyz * sin(t * 3.4 - u * 7.0 + d.y * 1.3) * (0.02 + 0.14 * u) * sc;
      vRfGlow = 1.0;
    } else if (k == 10) {
      // Tuch: hängt oben fest, eine Welle läuft zum Saum
      float u = clamp((rp.y - transformed.y) / max(0.05, rfD.y * sc), 0.0, 1.0);
      transformed += rfA.xyz * cos(TAU * rfB.y * t - 4.2 * u + 3.1 * (transformed.x + transformed.z)) * rfB.x * pow(u, 1.3) * sc;
      vRfGlow = 1.0;
    } else if (k == 5) {
      // Dampf und Funken: steigen auf, wachsen und vergehen, dann von vorn
      float f = fract(t * rfB.w + rfD.x);
      float s = rfD.y > 0.0 && rfD.z > 1.2 ? rfD.z * pow(sin(3.14159 * f), 0.7) : (1.0 - f * 0.92) * smoothstep(0.0, 0.08, f);
      transformed = rp + d * s + vec3(sin(t * 1.7 + rfD.x * 6.0) * 0.06, f * rfD.y, 0.0) * sc;
      vRfGlow = 1.0 + (1.0 - f) * 0.6;
    } else if (k == 6) {
      // Fontäne: schießt hoch, steht kurz, sinkt zusammen
      float f = fract(uRfT * rfB.w + hsh), s = smoothstep(0.0, 0.07, f) * (1.0 - smoothstep(0.32, 0.5, f));
      s = max(0.02, s * rfD.z); transformed = rp + d * vec3(s, max(0.02, s * rfC.z), s);
      vRfGlow = 1.0 + s * 0.4;
    } else if (k == 7) {
      // Tropfen löst sich von der Spitze und fällt
      float f = fract(t * rfB.w);
      transformed = rp + d * (1.0 - rfD.z * f) + vec3(0.0, rfD.y * f * sc, 0.0);
      vRfGlow = 1.0;
    } else if (k == 8) {
      // Schimmer gleitet über den Spiegel
      float f = fract(t * rfB.w);
      transformed += rfA.xyz * (f * 2.0 - 1.0) * rfC.x * sc;
      vRfGlow = 1.0 + 0.5 * sin(f * 3.14159);
    } else {
      // starre Teile: Drehen, Schwingen, Heben, Pulsieren (k == 9: Seite blättert um)
      float ang = rfA.w * t + (k == 9 ? rfB.x * (1.0 - cos(TAU * rfB.y * t)) : rfB.x * sin(TAU * rfB.y * t));
      float p = k == 2 ? sin(TAU * rfC.y * t) * 0.62 + sin(TAU * rfC.y * 2.37 * t + 1.3) * 0.38 : sin(TAU * rfC.y * t);
      float s = 1.0 + rfC.x * p;
      d *= vec3(s, 1.0 + (s - 1.0) * rfC.z, s);
      if (abs(ang) > 1e-5) { vec3 a = normalize(rfA.xyz); float c = cos(ang), sn = sin(ang); d = d * c + cross(a, d) * sn + a * dot(a, d) * (1.0 - c); }
      transformed = rp + d + vec3(0.0, rfB.z * sin(TAU * rfB.w * t) * sc, 0.0);
      vRfGlow = 1.0 + (s - 1.0) * (k == 2 ? 2.2 : 3.5);
    }
  }`;

const cache = new Map();
// Material, das die Bewegung ausführt (verkettet sich mit einem vorhandenen onBeforeCompile)
export function moveMaterial(mat) {
  if (cache.has(mat.uuid)) return cache.get(mat.uuid);
  const m = mat.clone(), prev = mat.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev.call(m, sh, r);
    sh.uniforms.uRfT = RFT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uRfT; attribute vec3 rfPiv; attribute vec4 rfA; attribute vec4 rfB; attribute vec4 rfC; attribute vec4 rfD; varying float vRfGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + VERT);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRfGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vRfGlow;');
  };
  m.customProgramCacheKey = () => 'rfmove' + (mat.customProgramCacheKey?.() || '');
  m.userData = { ...mat.userData, shared: true, rfmove: true };
  cache.set(mat.uuid, m);
  return m;
}
